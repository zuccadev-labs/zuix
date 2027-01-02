// Conector de editores visuales (zui/src/editor): validación, migraciones, salidas HTML, DOM y React, lectura de HTML,
// operaciones del árbol, protocolo y marca. Las propiedades con fast-check generan documentos (también hostiles) y
// comprueban lo que debe cumplirse siempre: la validación no lanza, el HTML no deja pasar marcado ni esquemas
// peligrosos, documento → HTML → documento conserva el contenido y las migraciones dan documentos válidos.
import "./helpers/dom.mjs";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import fc from "fast-check";
import { React, renderToStaticMarkup } from "./helpers/react.mjs";
import { createUndoStack } from "../../zui/src/core/undo.ts";
import {
  type Catalog,
  type ElementNode,
  type PageDocument,
  type PageNode,
  type SizeClass,
  DOCUMENT_JSON_SCHEMA,
  SIZE_CLASS_NAMES,
  normalizeVariant,
  resolveAdaptive,
  resolveTemplate,
  sizeClassFor,
  templateAreas,
  templateProblems,
  updateAdaptive,
  accepts,
  checkContrast,
  createBrandEditor,
  createDocument,
  envelope,
  envelopeProblem,
  findNode,
  fromHTML,
  idGenerator,
  insertNode,
  migrateDocument,
  moveNode,
  originAllowed,
  pathTo,
  removeNode,
  safeUrl,
  textOf,
  toHTML,
  toTrustedHTML,
  updateNode,
  updateProps,
  updateStyle,
  updateText,
  validateDocument,
  validateSchema,
  versionOf,
  visibleNodes,
  walk,
  withNewIds,
} from "../../zui/src/editor/index.ts";
import { safeTokenValue } from "../../zui/src/editor/brand.ts";
import { WIDGET_BLOCKS } from "../../zui/src/editor/blocks/widgets.ts";
import { toDOM } from "../../zui/src/editor/dom.ts";
import { toReact } from "../../zui/src/editor/react.ts";

fc.configureGlobal({ seed: Number(process.env.ZUIX_FC_SEED ?? 20261125), numRuns: Number(process.env.ZUIX_FC_RUNS ?? 200) });

const catalog = JSON.parse(readFileSync(new URL("../../zui/editor/catalog.json", import.meta.url), "utf8")) as Catalog;
const doc = (body: PageNode[]): PageDocument => ({ format: "zuix.page", schemaVersion: 1, body });
const t = (id: string, text: string): PageNode => ({ id, type: "#text", text });
const codes = (d: unknown) => validateDocument(d, catalog).errors.map((e) => e.code);

/** Atributos `style` sin espacios: cada vía (cadena, DOM, React) los separa a su manera. */
const flatStyle = (html: string) => html.replace(/style="([^"]*)"/g, (_, x: string) => `style="${x.replace(/\s+|;$/g, "")}"`);

/** Sin ids: para comparar documentos que solo difieren en ellos. */
function strip(list: PageNode[]): unknown[] {
  return list.map((n) => {
    if (n.type === "#text") return { text: (n as { text: string }).text };
    const e = n as ElementNode;
    return { type: e.type, props: e.props ?? {}, children: strip(e.children ?? []) };
  });
}

// ── Generadores de documentos con los bloques del conector ───────────────────────────────────────────────────
const words = fc.stringMatching(/^[A-Za-zÀ-ÿ0-9][A-Za-zÀ-ÿ0-9 ,.!?-]{0,30}$/).filter((s) => s.trim() === s && s.length > 0);
const hostile = fc.oneof(
  words,
  fc
    .array(fc.constantFrom("<", ">", '"', "'", "&", "/", "=", " ", "script", "onload", "javascript:", "&quot;", "a"), {
      minLength: 1,
      maxLength: 16,
    })
    .map((p) => p.join("")),
);
const counter = () => {
  let n = 0;
  return () => `n${n++}`;
};
type Gen = (id: () => string) => PageNode;
/** Contenido en línea sin textos contiguos (en HTML se fundirían en uno). */
const TEXT = Symbol("text");
const isTextGen = (g: Gen) => (g as unknown as { [TEXT]?: true })[TEXT] === true;
const markText = (g: Gen): Gen => Object.assign(g, { [TEXT]: true as const });
const phr = (depth: number) =>
  fc
    .array(
      fc.oneof(
        words.map((s) => markText((id) => t(id(), s))),
        ...(depth > 0
          ? [
              fc.tuple(fc.constantFrom("strong", "em", "code", "mark", "small"), fc.constant(depth)).chain(([tag, d]) =>
                phr(d - 1).map(
                  (kids): Gen =>
                    (id) => ({ id: id(), type: "InlineText", props: { tag }, children: kids.map((k) => k(id)) }),
                ),
              ),
            ]
          : []),
      ),
      { minLength: 1, maxLength: 4 },
    )
    .map((list) => list.filter((g, i) => i === 0 || !(isTextGen(g) && isTextGen(list[i - 1] as Gen))));
const block = (depth: number): fc.Arbitrary<Gen> =>
  fc.oneof(
    fc.tuple(fc.integer({ min: 1, max: 6 }), phr(1)).map(
      ([level, kids]): Gen =>
        (id) => ({ id: id(), type: "Heading", props: { level }, children: kids.map((k) => k(id)) }),
    ),
    phr(2).map(
      (kids): Gen =>
        (id) => ({ id: id(), type: "Paragraph", children: kids.map((k) => k(id)) }),
    ),
    fc.tuple(fc.boolean(), fc.array(phr(1), { minLength: 1, maxLength: 3 })).map(
      ([ordered, items]): Gen =>
        (id) => ({
          id: id(),
          type: "List",
          ...(ordered ? { props: { ordered } } : {}),
          children: items.map((kids) => ({ id: id(), type: "ListItem", children: kids.map((k) => k(id)) })),
        }),
    ),
    fc.tuple(fc.constantFrom("/a", "https://example.com/x", "#top", "mailto:a@b.c"), words).map(
      ([alt, s]): Gen =>
        (id) => ({ id: id(), type: "Image", props: { src: alt, alt: s } }),
    ),
    ...(depth > 0
      ? [
          fc.tuple(fc.constantFrom("section", "div", "article", "aside"), fc.array(block(depth - 1), { minLength: 1, maxLength: 3 })).map(
            ([tag, kids]): Gen =>
              (id) => ({ id: id(), type: "Section", props: { tag }, children: kids.map((k) => k(id)) }),
          ),
        ]
      : []),
  );
const coreDoc = fc.array(block(2), { minLength: 1, maxLength: 5 }).map((gens) => {
  const id = counter();
  return doc(gens.map((g) => g(id)));
});

describe("catálogo", () => {
  test("cumple su esquema y trae bloques, presets y tokens", () => {
    const schema = JSON.parse(readFileSync(new URL("../../zui/editor/catalog.schema.json", import.meta.url), "utf8"));
    assert.deepEqual(validateSchema(catalog, schema), []);
    assert.equal(catalog.schemaVersion, 1);
    assert.ok(catalog.blocks.length > 250);
    const button = catalog.blocks.find((b) => b.type === "Button");
    assert.equal(button?.html, "template");
    assert.equal(button?.props.properties.variant?.["x-control"], "select");
    assert.ok(button?.variants.some((v) => v.prop === "variant" && v.value === "primary"));
    const iconButton = catalog.blocks.find((b) => b.type === "IconButton");
    assert.equal(iconButton?.a11y[0]?.rule, "name");
    assert.ok(catalog.blocks.find((b) => b.type === "Grid")?.layout);
    assert.ok(catalog.blocks.find((b) => b.type === "Toast")?.presets.every((p) => p.html));
    assert.ok(catalog.tokens.tokens.some((tk) => tk.name === "accent" && tk.type === "color" && tk.scope === "theme"));
    assert.ok(catalog.tokens.tokens.some((tk) => tk.name === "space-4" && tk.type === "length" && tk.max === 256));
  });

  test("cada tipo dice cuándo usarlo y, en un bloque por preset, cuál insertar", () => {
    const toolbar = catalog.blocks.find((b) => b.type === "Toolbar");
    assert.deepEqual(
      toolbar?.variants.find((v) => v.value === "plain"),
      {
        prop: "variant",
        value: "plain",
        label: "Sin fondo",
        description: "Dentro de un panel que ya tiene fondo",
      },
    );
    for (const b of catalog.blocks.filter((x) => x.html === "preset"))
      for (const v of b.variants)
        assert.ok(
          b.presets.some((p) => p.id === v.preset),
          `${b.type} ${v.prop}=${String(v.value)}`,
        );
  });

  test("los presets con nodo validan y salen en HTML", () => {
    let n = 0;
    for (const b of catalog.blocks) {
      for (const p of b.presets) {
        if (!p.node) continue;
        const node = b.parents ? { id: "wrap", type: b.parents[0] as string, children: [p.node] } : p.node;
        // Los avisos sobre el padre no son del ejemplo: aquí va vacío de nombre.
        const wrong = validateDocument(doc([node]), catalog).errors.filter((e) => e.nodeId !== "wrap");
        assert.deepEqual(wrong, [], `${b.type}/${p.id}`);
        if (b.html !== "none") assert.ok(toHTML(doc([node]), { catalog }).length > 0);
        n++;
      }
    }
    assert.ok(n > 300);
  });
});

describe("validación", () => {
  test("errores legibles con código, nodo y ruta", () => {
    const r = validateDocument(
      doc([
        {
          id: "s",
          type: "Section",
          children: [
            { id: "b", type: "IconButton", props: { icon: "plus" } },
            { id: "x", type: "Nope" },
          ],
        },
      ]),
      catalog,
    );
    assert.equal(r.valid, false);
    const a11y = r.errors.find((e) => e.code === "a11y.name");
    assert.equal(a11y?.nodeId, "b");
    assert.deepEqual(a11y?.path, ["s", "b"]);
    assert.equal(a11y?.pointer, "/body/0/children/0");
    assert.match(a11y?.message ?? "", /IconButton «b» \(en s\).*label/);
    assert.ok(r.errors.some((e) => e.code === "node.unknown-type" && e.nodeId === "x"));
  });

  test("props, iconos, estilo, anidado, ids y versión", () => {
    assert.deepEqual(codes(doc([{ id: "b", type: "Button", props: { variant: "huge" }, children: [t("t", "Go")] }])), ["prop.invalid"]);
    assert.deepEqual(codes(doc([{ id: "b", type: "Button", props: { icon: "no-such-icon" }, children: [t("t", "Go")] }])), ["prop.icon"]);
    assert.deepEqual(codes(doc([{ id: "b", type: "Button", props: { onClick: "x" }, children: [t("t", "Go")] }])), ["prop.invalid"]);
    assert.deepEqual(codes(doc([{ id: "p", type: "Paragraph", style: { padding: "space-99" }, children: [t("t", "x")] }])), [
      "style.invalid",
    ]);
    assert.deepEqual(codes(doc([{ id: "p", type: "Paragraph", style: { color: "#f00" }, children: [t("t", "x")] }])), ["document.shape"]);
    assert.deepEqual(
      codes(doc([{ id: "p", type: "Paragraph", style: { padding: "space-4", textAlign: "center" }, children: [t("t", "x")] }])),
      [],
    );
    assert.deepEqual(codes(doc([{ id: "b", type: "Button", children: [{ id: "c", type: "Button", children: [t("t", "x")] }] }])), [
      "nesting.not-allowed",
      "nesting.interactive",
    ]);
    assert.deepEqual(
      codes(
        doc([
          {
            id: "b",
            type: "Button",
            children: [
              { id: "i", type: "InlineText", children: [{ id: "l", type: "Link", props: { href: "/" }, children: [t("t", "x")] }] },
            ],
          },
        ]),
      ),
      ["nesting.interactive"],
    );
    assert.deepEqual(codes(doc([{ id: "li", type: "ListItem" }])), ["nesting.not-allowed", "nesting.parent"]);
    assert.deepEqual(codes(doc([t("t", "suelto")])), ["nesting.not-allowed"]);
    assert.deepEqual(codes(doc([{ id: "g", type: "Grid", children: [t("t", "x")] }])), ["nesting.not-allowed"]);
    assert.deepEqual(
      codes(
        doc([
          { id: "a", type: "Paragraph" },
          { id: "a", type: "Paragraph" },
        ]),
      ),
      ["node.duplicate-id"],
    );
    assert.deepEqual(codes(doc([{ id: "i", type: "Image", props: { src: "/a.png" } }])), ["a11y.alt"]);
    assert.deepEqual(codes(doc([{ id: "c", type: "CardHeader", slots: {} }])), ["nesting.required", "a11y.text"]);
    assert.deepEqual(codes(doc([{ id: "c", type: "Toast", preset: "nope" }])), ["node.preset"]);
    assert.deepEqual(codes(doc([{ id: "c", type: "Card", slots: { footer: [{ id: "p", type: "Paragraph" }] } }])), [
      "nesting.unknown-slot",
    ]);
    assert.deepEqual(codes({ ...doc([]), schemaVersion: 7 }), ["document.version"]);
    assert.deepEqual(codes({ format: "zuix.page", schemaVersion: 1 }), ["document.shape"]);
  });

  test("avisos de títulos: un solo h1 y sin saltos", () => {
    const r = validateDocument(
      doc([
        { id: "a", type: "Heading", props: { level: 1 }, children: [t("t1", "A")] },
        { id: "b", type: "Heading", props: { level: 3 }, children: [t("t2", "B")] },
        { id: "c", type: "Heading", props: { level: 1 }, children: [t("t3", "C")] },
      ]),
      catalog,
    );
    assert.ok(r.valid);
    assert.deepEqual(
      r.warnings.map((w) => w.code),
      ["a11y.heading-order", "a11y.multiple-h1"],
    );
  });

  test("la forma da el error de la variante más cercana", () => {
    const r = validateDocument(doc([{ id: "p", type: "Paragraph", children: [t("1x", "A")] }]), catalog);
    assert.equal(r.errors[0]?.pointer, "/body/0/children/0/id");
  });

  test("propiedad: no lanza con cualquier entrada", () => {
    fc.assert(
      fc.property(fc.jsonValue(), (value) => {
        const r = validateDocument(value, catalog);
        assert.equal(typeof r.valid, "boolean");
        assert.ok(r.valid === false || (value as PageDocument).format === "zuix.page");
      }),
    );
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            id: fc.string(),
            type: fc.oneof(fc.constantFrom("Button", "Paragraph", "#text", "Grid"), fc.string()),
            props: fc.dictionary(fc.string(), fc.jsonValue()),
          }),
        ),
        (body) => {
          validateDocument(doc(body as PageNode[]), catalog);
        },
      ),
    );
  });

  test("propiedad: los documentos del conector son válidos", () => {
    fc.assert(fc.property(coreDoc, (d) => assert.deepEqual(validateDocument(d, catalog).errors, [])));
  });
});

describe("migraciones", () => {
  test("de la forma suelta (0) a la 1", () => {
    const r = migrateDocument([
      { type: "Heading", props: { level: 1 }, children: ["Hola"] },
      { type: "Paragraph", children: ["Texto ", { type: "InlineText", props: { tag: "strong" }, children: ["fuerte"] }] },
    ]);
    assert.equal(r.from, 0);
    assert.deepEqual(r.applied, ["0→1"]);
    assert.equal(r.document.schemaVersion, 1);
    assert.ok(validateDocument(r.document, catalog).valid);
    assert.equal(textOf(r.document.body[1] as PageNode), "Texto fuerte");
    const wrapped = migrateDocument({ title: "T", lang: "es", body: [{ type: "Paragraph", children: ["x"] }] });
    assert.equal(wrapped.document.title, "T");
    assert.equal(wrapped.document.lang, "es");
  });

  test("un documento actual vuelve tal cual; uno del futuro lanza", () => {
    const d = createDocument({ body: [{ id: "a", type: "Paragraph", children: [t("b", "x")] }] });
    assert.equal(migrateDocument(d).document, d);
    assert.deepEqual(migrateDocument(d).applied, []);
    assert.throws(() => migrateDocument({ ...d, schemaVersion: 99 }), /actualiza el paquete/);
    assert.throws(() => versionOf({ schemaVersion: -1 }), /no válido/);
    assert.throws(() => migrateDocument([{ props: {} }]), /sin tipo/);
  });

  test("propiedad: la migración es determinista y da documentos con forma válida", () => {
    const loose: fc.Arbitrary<unknown> = fc.letrec((tie) => ({
      node: fc.oneof(
        { depthSize: "small", withCrossShrink: true },
        words,
        fc.record({
          type: fc.constantFrom("Paragraph", "Section", "InlineText", "Heading"),
          children: fc.array(tie("node"), { maxLength: 3 }),
        }),
      ),
    })).node;
    fc.assert(
      fc.property(fc.array(loose, { maxLength: 5 }), (body) => {
        const a = migrateDocument(body).document;
        assert.deepEqual(migrateDocument(body).document, a);
        assert.deepEqual(validateSchema(a, DOCUMENT_JSON_SCHEMA), []);
        const ids = new Set<string>();
        walk(a.body, (n) => {
          assert.ok(!ids.has(n.id));
          ids.add(n.id);
        });
      }),
    );
  });
});

describe("HTML", () => {
  test("bloques del contrato y escapado", () => {
    const html = toHTML(
      doc([
        { id: "b", type: "Button", props: { variant: "primary", icon: "plus" }, children: [t("t", 'New <b>project</b> & "más"')] },
        { id: "l", type: "Link", props: { href: "javascript:alert(1)" }, children: [t("u", "x")] },
        { id: "a", type: "Anchor", props: { href: " JaVa\tScRiPt:alert(1)" }, children: [t("v", "y")] },
        { id: "i", type: "Image", props: { src: "data:text/html,<script>", alt: '"><script>' } },
      ]),
    );
    assert.match(
      html,
      /<button type="button" class="z-btn z-btn--primary" data-size="md"><z-icon name="plus" size="16"><\/z-icon>New &lt;b&gt;project&lt;\/b&gt; &amp; "más"<\/button>/,
    );
    assert.doesNotMatch(html, /javascript|<script|data:text/i);
    assert.match(html, /<a class="z-link z-link--inline">x<\/a>/);
    assert.match(html, /alt="&quot;&gt;&lt;script&gt;"/);
  });

  test("estilo limitado a tokens, como variables", () => {
    const d = doc([
      {
        id: "p",
        type: "Paragraph",
        style: { padding: "space-4", background: "surface-2", textAlign: "center", color: "x;}" },
        children: [t("t", "x")],
      },
    ]);
    assert.equal(toHTML(d, { catalog }), '<p style="padding: var(--z-space-4); background: var(--z-surface-2); text-align: center">x</p>');
    assert.match(toHTML(d, { ids: true }), /data-z-node="p"/);
  });

  test("bloques preset y sin contrato", () => {
    const cal = catalog.blocks.find((b) => b.type === "Toast");
    const preset = cal?.presets[0];
    assert.ok(preset?.html);
    assert.equal(toHTML(doc([{ id: "c", type: "Toast", preset: preset.id }]), { catalog }), preset.html);
    assert.throws(() => toHTML(doc([{ id: "c", type: "Toast", preset: preset.id }])), /no existe en el catálogo/);
    const reactOnly = catalog.blocks.find((b) => b.html === "none");
    assert.throws(() => toHTML(doc([{ id: "r", type: reactOnly?.type ?? "" }]), { catalog }), /toReact/);
    assert.equal(toTrustedHTML(doc([{ id: "p", type: "Paragraph", children: [t("t", "x")] }])), "<p>x</p>");
  });

  test("propiedad: el texto hostil nunca sale como marcado", () => {
    fc.assert(
      fc.property(hostile, hostile, (text, href) => {
        const html = toHTML(
          doc([{ id: "p", type: "Paragraph", children: [{ id: "a", type: "Anchor", props: { href }, children: [t("t", text)] }] }]),
        );
        const body = html.replace(/^<p><a(?: href="[^"]*")?>/, "").replace(/<\/a><\/p>$/, "");
        assert.doesNotMatch(body, /[<>]/);
        assert.doesNotMatch(html, /href="\s*javascript:/i);
      }),
    );
  });

  test("comentarios: se saltan, y muchos «<!--» sin cerrar no son cuadráticos", () => {
    assert.deepEqual(fromHTML("<p>a<!-- nota --></p>").skipped, []);
    const t0 = performance.now();
    fromHTML("<!--".repeat(50_000));
    assert.ok(performance.now() - t0 < 500, `${Math.round(performance.now() - t0)} ms`);
  });

  test("propiedad: documento → HTML → documento conserva el contenido", () => {
    fc.assert(
      fc.property(coreDoc, (d) => {
        const back = fromHTML(toHTML(d));
        assert.deepEqual(back.skipped, []);
        assert.deepEqual(strip(back.document.body), strip(d.body));
      }),
    );
  });

  test("no depende de la configuración regional ni de la zona horaria", () => {
    // Un reloj o una agenda sin `timeZone` enseñan la hora local: es lo que hacen. El idioma no les cambia nada.
    const ZONED = "AnalogClock,CalendarHeatmap,Clock,Countdown,FreeBusy,HabitCalendar,PerpetualYear,SlotPicker,TimelineView,WorldClock";
    const script = `import { readFileSync } from "node:fs"; import { toHTML } from "./zui/src/editor/index.ts";
const c = JSON.parse(readFileSync("zui/editor/catalog.json", "utf8"));
const now = Date.UTC(2026, 10, 19, 9, 42);
globalThis.Date = class extends Date { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } };
const local = new Set(process.env.ZONED?.split(","));
const out = c.blocks.filter((b) => !local.has(b.type)).flatMap((b) => b.presets.filter((p) => p.node && b.html === "template" && !b.parents).map((p) => toHTML({ format: "zuix.page", schemaVersion: 1, body: [p.node] }, { catalog: c })));
process.stdout.write(out.join("\\n"));`;
    const run = (env: Record<string, string>) =>
      spawnSync(process.execPath, ["--import", "tsx", "--input-type=module", "-e", script], {
        encoding: "utf8",
        env: { ...process.env, ...env },
      }).stdout;
    const a = run({ LANG: "en_US.UTF-8", LC_ALL: "en_US.UTF-8", TZ: "UTC", ZONED });
    const b = run({ LANG: "de_DE.UTF-8", LC_ALL: "de_DE.UTF-8", TZ: "Asia/Tokyo", ZONED });
    assert.ok(a.length > 1000);
    assert.equal(a, b);
    assert.equal(
      run({ LANG: "en_US.UTF-8", LC_ALL: "en_US.UTF-8", TZ: "UTC" }),
      run({ LANG: "de_DE.UTF-8", LC_ALL: "de_DE.UTF-8", TZ: "UTC" }),
    );
  });

  test("safeUrl", () => {
    for (const bad of [
      "javascript:alert(1)",
      " javascript:x",
      "java\nscript:x",
      "JAVASCRIPT:x",
      "vbscript:x",
      "data:text/html,x",
      "//evil.example",
      "\\\\evil",
    ])
      assert.equal(safeUrl(bad), undefined, bad);
    for (const ok of ["/a", "a/b", "#x", "?q=1", "https://x.dev", "http://x.dev", "mailto:a@b.c", "tel:+34"]) assert.equal(safeUrl(ok), ok);
    assert.equal(safeUrl("data:image/png;base64,AAAA", "image"), "data:image/png;base64,AAAA");
    assert.equal(safeUrl("data:image/svg+xml;base64,AAAA", "image"), undefined);
    assert.equal(safeUrl(3), undefined);
  });
});

describe("DOM y React", () => {
  // Las fichas las compara en un navegador tests/html/cases/37-editor-widgets: happy-dom no trata igual los SVG.
  test("toDOM da el mismo marcado que toHTML", () => {
    for (const b of catalog.blocks.filter((x) => x.html === "template" && !x.parents && !WIDGET_BLOCKS.some((w) => w.type === x.type))) {
      for (const p of b.presets.filter((x) => x.node)) {
        const d = doc([p.node as PageNode]);
        const frag = toDOM(d, document, { catalog });
        const div = document.createElement("div");
        div.append(frag);
        // happy-dom no conoce la unidad `dvh` y descarta el alto del Shell; en los navegadores lo prueba tests/html.
        const expected = flatStyle(toHTML(d, { catalog })).replaceAll(' style="height:100dvh"', "");
        const got = div.innerHTML.replace(/ ([a-z-]+)=""/g, " $1").replaceAll("&nbsp;", "\u00a0");
        assert.equal(flatStyle(got), expected, `${b.type}/${p.id}`);
      }
    }
  });

  test("toReact: el marcado de servidor coincide con toHTML; con componentes usa el binding", async (ctx) => {
    ctx.mock.timers.enable({ apis: ["Date"], now: Date.UTC(2026, 10, 19, 9, 42) });
    const norm = (s: string) =>
      s
        // React adelanta la carga de las imágenes con un <link> que no es del bloque.
        .replace(/<link rel="preload"[^>]*>/g, "")
        .replace(/\s*\/>/g, ">")
        .replace(/ ([a-z-]+)=""/g, " $1")
        .replace(/style="([^"]*)"/g, (_, x: string) => `style="${x.replace(/\s+|;$/g, "")}"`)
        .replace(/&#x27;/g, "'")
        .replace(/&quot;/g, '"')
        // El orden de los atributos y las mayúsculas de su nombre dan igual en HTML.
        .replace(/<([a-z-]+) ([^>]*)>/g, (_, tag: string, attrs: string) => {
          const list = attrs.match(/[\w-]+(="[^"]*")?/g) ?? [];
          return `<${tag} ${list.map((attr) => attr.replace(/=""$/, "").replace(/^[\w-]+/, (name) => name.toLowerCase())).sort()}>`;
        });
    for (const b of catalog.blocks.filter((x) => x.html === "template" && !x.parents)) {
      for (const p of b.presets.filter((x) => x.node)) {
        const d = doc([p.node as PageNode]);
        // Una ficha va en un envoltorio sin caja, porque React no inserta marcado suelto.
        const html = renderToStaticMarkup(toReact(d, { catalog })).replace(/^<div class="z-editor-preset"[^>]*>(.*)<\/div>$/s, "$1");
        // Dentro de otro bloque, el envoltorio se quita en el documento.
        const flat = (markup: string) => {
          if (!html.includes("z-editor-preset")) return markup;
          const host = document.createElement("div");
          host.innerHTML = markup;
          for (const wrap of host.querySelectorAll(".z-editor-preset")) wrap.replaceWith(...wrap.childNodes);
          return host.innerHTML;
        };
        assert.equal(norm(flat(html)), norm(flat(toHTML(d, { catalog }))), `${b.type}/${p.id}`);
      }
    }
    const zui = await import("../../zui/src/index.ts");
    const d = doc([{ id: "b", type: "Button", props: { variant: "primary" }, style: { margin: "space-2" }, children: [t("t", "Go")] }]);
    const html = renderToStaticMarkup(toReact(d, { catalog, components: zui as unknown as Record<string, unknown> }));
    assert.match(html, /class="z-btn z-btn--primary"/);
    assert.match(html, /margin:var\(--z-space-2\)/);
    assert.throws(() => toReact(doc([{ id: "r", type: "Chart" }]), { catalog }), /sin componente/);
    void React;
  });
});

describe("árbol e historial", () => {
  const base = () =>
    doc([
      {
        id: "s",
        type: "Section",
        children: [
          { id: "a", type: "Paragraph", children: [t("at", "A")] },
          { id: "b", type: "Paragraph", children: [t("bt", "B")] },
        ],
      },
      { id: "c", type: "Paragraph", children: [t("ct", "C")] },
    ]);

  test("un parche con __proto__ no cambia el prototipo de props, estilo ni adaptativo", () => {
    const evil = <T>(v: T) => JSON.parse(`{"__proto__":${JSON.stringify(v)},"ok":1}`) as Record<string, never>;
    let d = updateProps(base(), "c", evil({ href: "javascript:alert(1)" }));
    let node = findNode(d, "c") as ElementNode;
    assert.equal(Object.getPrototypeOf(node.props), Object.prototype);
    assert.equal((node.props as Record<string, unknown>).href, undefined);
    assert.deepEqual(node.props, { ok: 1 });
    d = updateStyle(d, "c", evil({ padding: "x" }));
    node = findNode(d, "c") as ElementNode;
    assert.equal(Object.getPrototypeOf(node.style), Object.prototype);
    d = updateAdaptive(d, "c", "compact", evil({ hidden: true }));
    node = findNode(d, "c") as ElementNode;
    assert.equal(Object.getPrototypeOf(node.adaptive?.compact), Object.prototype);
    assert.equal(({} as Record<string, unknown>).href, undefined, "no contamina Object.prototype");
  });

  test("insertar, mover, quitar, props, estilo y texto", () => {
    const original = base();
    const snapshot = JSON.stringify(original);
    insertNode(original, { id: "top", type: "Paragraph" }, { parent: null, index: 0 });
    moveNode(original, "c", { parent: null, index: 0 });
    removeNode(original, "c");
    assert.equal(JSON.stringify(original), snapshot, "las operaciones no deben mutar el documento");
    let d = insertNode(base(), { id: "n", type: "Paragraph", children: [t("nt", "N")] }, { parent: "s", index: 1 });
    assert.deepEqual(pathTo(d, "n"), ["s", "n"]);
    assert.throws(() => insertNode(d, { id: "a", type: "Paragraph" }, { parent: null, index: 0 }), /ya existe/);
    d = moveNode(d, "a", { parent: "s", index: 3 });
    assert.deepEqual(
      (findNode(d, "s") as ElementNode).children?.map((n) => n.id),
      ["n", "b", "a"],
    );
    assert.throws(() => moveNode(d, "s", { parent: "a", index: 0 }), /dentro de sí mismo/);
    d = moveNode(d, "c", { parent: "s", index: 0 });
    assert.equal(d.body.length, 1);
    d = updateProps(d, "c", { foo: 1 });
    d = updateProps(d, "c", { foo: undefined });
    assert.equal((findNode(d, "c") as ElementNode).props, undefined);
    d = updateStyle(d, "c", { padding: "space-2" });
    assert.deepEqual((findNode(d, "c") as ElementNode).style, { padding: "space-2" });
    d = updateText(d, "ct", "Nuevo");
    assert.equal(textOf(findNode(d, "c") as PageNode), "Nuevo");
    assert.throws(() => updateText(d, "c", "x"), /no es un nodo de texto/);
    assert.equal(removeNode(d, "zz"), d);
    d = removeNode(d, "s");
    assert.equal(d.body.length, 0);
    const copy = withNewIds(base().body[0] as PageNode, idGenerator("k"));
    assert.deepEqual(strip([copy]), strip([base().body[0] as PageNode]));
    assert.equal(copy.id, "k0");
  });

  test("propiedad: mover conserva los nodos; deshacer vuelve al estado exacto", () => {
    fc.assert(
      fc.property(coreDoc, fc.nat(), fc.nat(), (d, from, to) => {
        const before = JSON.stringify(d);
        const ids: string[] = [];
        walk(d.body, (n) => {
          if (n.type !== "#text") ids.push(n.id);
        });
        const id = ids[from % ids.length] as string;
        const undo = createUndoStack<PageDocument>({ merge: 0 });
        let next = d;
        try {
          next = moveNode(d, id, { parent: null, index: to % (d.body.length + 1) });
          undo.record(d);
        } catch {
          return;
        }
        const count = (x: PageDocument) => {
          let n = 0;
          walk(x.body, () => n++);
          return n;
        };
        assert.equal(count(next), count(d));
        assert.equal(JSON.stringify(d), before, "la operación cambió el documento de partida");
        assert.equal(undo.undo(next), d);
      }),
    );
  });
});

describe("protocolo", () => {
  test("sobres y orígenes", () => {
    assert.equal(envelopeProblem(envelope("load", { document: doc([]) }), "editor"), null);
    assert.match(envelopeProblem({ ...envelope("load", {}), version: 2 }, "editor") ?? "", /versión/);
    assert.match(envelopeProblem(envelope("ready", {}), "editor") ?? "", /desconocido/);
    assert.match(envelopeProblem("hola", "editor") ?? "", /objeto/);
    assert.match(envelopeProblem({ ...envelope("load", {}), id: 1.5 }, "editor") ?? "", /id/);
    const allowed = ["https://editor.example.com"];
    assert.ok(originAllowed("https://editor.example.com", allowed));
    assert.ok(originAllowed("https://editor.example.com", ["https://editor.example.com:443/path"]));
    for (const bad of [
      "null",
      "",
      "https://editor.example.com.evil.dev",
      "http://editor.example.com",
      "https://sub.editor.example.com",
      "https://editor.example.com:8443",
    ])
      assert.equal(originAllowed(bad, allowed), false, bad);
    assert.equal(originAllowed("https://a.dev", ["no es una url"]), false);
  });

  test("accepts", () => {
    assert.ok(accepts({ text: true }, { type: "#text", categories: [] }));
    assert.ok(!accepts(undefined, { type: "Button", categories: ["flow"] }));
    assert.ok(accepts({ types: ["ListItem"] }, { type: "ListItem", categories: [] }));
  });
});

describe("marca", () => {
  test("la marca de serie pasa el contraste de tokens", () => {
    for (const name of catalog.tokens.brands) assert.ok(checkContrast(catalog.tokens.brandFiles[name] as never, catalog.tokens).ok, name);
  });

  test("mide también los acentos con nombre y vuelve a medir tras un cambio", () => {
    const from = structuredClone(catalog.tokens.brandFiles.zuccadev) as { accents?: unknown };
    from.accents = { app: { dark: "#22C55E", light: "#15803D" } };
    const report = createBrandEditor(catalog.tokens, from as never).contrast();
    assert.equal(report.ok, false);
    assert.ok(report.failures.every((f) => f.accent === "app" && f.theme === "dark"));
    from.accents = { app: { dark: "#22C55E", light: "#15803D", solid: { dark: "#15803D" } } };
    assert.ok(createBrandEditor(catalog.tokens, from as never).contrast().ok);
    from.accents = { app: { dark: "hsl(0 0% 50%)", light: "#15803D" } };
    assert.throws(() => createBrandEditor(catalog.tokens, from as never).contrast(), /acento "app"/);
  });

  test("leer, escribir con tipo y rango, CSS en vivo, contraste y exportar", () => {
    const brand = createBrandEditor(catalog.tokens);
    assert.ok(brand.get("accent", "dark"));
    assert.match(brand.resolve("accent-text", "dark") ?? "", /color-mix/);
    assert.equal(brand.spec("space-4")?.type, "length");
    assert.deepEqual(brand.set("accent", "#3366ff", "dark"), []);
    assert.equal(brand.cssVariables("dark").accent, "#3366ff");
    assert.match(brand.set("accent", "not-a-color", "dark")[0]?.message ?? "", /color/);
    assert.match(brand.set("space-4", "9999px")[0]?.message ?? "", /como mucho 256/);
    assert.match(brand.set("accent", "red; background: url(x)", "dark")[0]?.message ?? "", /caracteres/);
    assert.match(brand.set("nope", "1px")[0]?.message ?? "", /no existe/);
    assert.match(brand.set("__proto__", "1px")[0]?.message ?? "", /no existe/, "el prototipo no es un token");
    brand.reset("__proto__");
    assert.match(brand.set("accent", "#3366ff", "__proto__" as "dark")[0]?.message ?? "", /el tema no existe/);
    brand.reset("accent", "__proto__" as "dark");
    assert.equal(({} as Record<string, unknown>).polluted, undefined);
    assert.deepEqual(brand.set("space-4", "18px"), []);
    assert.equal(brand.cssVariables("light")["space-4"], "18px");
    assert.deepEqual(brand.set("fg-on-accent", "{accent}"), []);
    assert.equal(brand.cssVariables("dark")["fg-on-accent"], "var(--z-accent)");
    const report = brand.contrast();
    assert.equal(report.ok, false);
    assert.ok(report.failures.some((f) => f.what.startsWith("fg-on-accent sobre")));
    brand.reset("fg-on-accent");
    // Un acento oscuro sobre el tema oscuro no llega a 3:1 como indicador: lo dice la misma medida que pnpm tokens.
    assert.ok(brand.contrast().failures.some((f) => f.what.startsWith("accent (no texto)")));
    brand.reset("accent");
    assert.ok(brand.contrast().ok);
    assert.deepEqual(brand.set("accent", "#3366ff", "dark"), []);
    const file = brand.export();
    assert.equal(file.themes.dark.accent, "#3366ff");
    assert.equal(file.scale?.["space-4"], "18px");
    assert.throws(() => createBrandEditor(catalog.tokens, "nope"), /no existe la marca/);
  });

  test("marca: la tipografía se guarda en `fonts` y el archivo exportado cumple el esquema", () => {
    const brand = createBrandEditor(catalog.tokens);
    const before = brand.get("font-sans");
    const stack = '"Acme Sans", ui-sans-serif, sans-serif';
    assert.deepEqual(brand.set("font-sans", stack), []);
    assert.equal(brand.get("font-sans"), stack);
    assert.equal(brand.cssVariables("dark")["font-sans"], stack);
    const file = brand.export();
    assert.equal(file.fonts.sans, stack);
    assert.equal(file.scale?.["font-sans"], undefined);
    assert.match(brand.set("font-mono", '"x"; } body { color: red')[0]?.message ?? "", /caracteres/);
    brand.reset("font-sans");
    assert.equal(brand.get("font-sans"), before);
    assert.deepEqual(brand.cssVariables("dark"), {});
  });

  test("marca: ningún valor cierra la declaración ni pide un archivo, ni al editar ni en una marca importada", () => {
    const attacks = [
      "red; } body { background: red",
      "\\75rl(https://example.com/a)",
      "url(https://example.com/a)",
      "image-set('https://example.com/a' 1x)",
      "paint(x)",
      "src(x)",
      "calc(1px",
      "1px)",
      "red /* x",
      "@import x",
    ];
    for (const value of attacks) {
      const brand = createBrandEditor(catalog.tokens);
      assert.match(brand.set("canvas-gradient", value)[0]?.message ?? "", /caracteres/, value);
      const file = brand.export();
      file.primitives.evil = value;
      assert.throws(() => createBrandEditor(catalog.tokens, file), /no admitidos/, value);
    }
    const file = createBrandEditor(catalog.tokens).export();
    file.primitives["x: red; } a {"] = "red";
    assert.throws(() => createBrandEditor(catalog.tokens, file), /no admitidos/);
    // El puente pasa por el mismo filtro lo que manda el editor: ningún token de serie puede quedarse fuera.
    for (const name of catalog.tokens.brands) {
      const brand = createBrandEditor(catalog.tokens, name);
      for (const spec of brand.specs)
        for (const theme of ["dark", "light"] as const) {
          const value = brand.resolve(spec.name, theme);
          if (value !== null) assert.ok(safeTokenValue(spec.type, value), `${name}/${theme} ${spec.name}: ${value}`);
        }
    }
  });
});

describe("adaptativo", () => {
  const layout = (children: PageNode[], templates?: Record<string, unknown>): PageDocument =>
    doc([{ id: "al", type: "AdaptiveLayout", ...(templates ? { props: { templates: templates as never } } : {}), children }]);
  const section = (id: string, adaptive: Record<string, unknown>): PageNode =>
    ({ id, type: "Section", adaptive, children: [{ id: `${id}-p`, type: "Paragraph", children: [t(`${id}-t`, id)] }] }) as PageNode;

  test("clases de tamaño y fusión de móvil hacia arriba", () => {
    assert.deepEqual([0, 599, 600, 839, 840, 1199, 1200, 1599, 1600, 4000].map(sizeClassFor), [
      "compact",
      "compact",
      "medium",
      "medium",
      "expanded",
      "expanded",
      "large",
      "large",
      "xlarge",
      "xlarge",
    ]);
    const spec = { compact: { area: "main", order: 1, props: { a: 1 } }, expanded: { order: 3, hidden: true, props: { b: 2 } } };
    assert.deepEqual(resolveAdaptive(spec, "compact"), { area: "main", order: 1, props: { a: 1 } });
    assert.deepEqual(resolveAdaptive(spec, "medium"), resolveAdaptive(spec, "compact"));
    assert.deepEqual(resolveAdaptive(spec, "xlarge"), { area: "main", order: 3, hidden: true, props: { a: 1, b: 2 } });
    const templates = { compact: { areas: ["a"] }, large: { areas: ["a b"] } };
    assert.deepEqual(resolveTemplate(templates, "expanded"), { areas: ["a"] });
    assert.deepEqual(templateAreas(resolveTemplate(templates, "xlarge")), ["a", "b"]);
  });

  test("propiedad: una clase mayor solo cambia lo que declara", () => {
    const override = fc.record(
      { order: fc.integer({ min: -9, max: 9 }), hidden: fc.boolean(), area: fc.constantFrom("a", "b") },
      { requiredKeys: [] },
    );
    fc.assert(
      fc.property(fc.dictionary(fc.constantFrom(...SIZE_CLASS_NAMES), override), (spec) => {
        for (const [i, cls] of SIZE_CLASS_NAMES.entries()) {
          const here = resolveAdaptive(spec, cls);
          const below = i ? resolveAdaptive(spec, SIZE_CLASS_NAMES[i - 1] as SizeClass) : {};
          for (const key of ["order", "hidden", "area"] as const) assert.equal(here[key], spec[cls]?.[key] ?? below[key]);
        }
      }),
    );
  });

  test("plantillas: áreas rectangulares y filas iguales", () => {
    assert.deepEqual(templateProblems({ areas: ["a a", "b c"] }), []);
    assert.deepEqual(templateProblems({ areas: ["a . b", "a . b"] }), []);
    assert.match(templateProblems({ areas: ["a b", "b a"] }).join(), /«a» no es rectangular/);
    assert.match(templateProblems({ areas: ["a b", "c"] }).join(), /mismo número/);
    assert.match(templateProblems({ areas: ["a b a"] }).join(), /«a» no es rectangular/);
    assert.match(templateProblems({ areas: ["9x"] }).join(), /no es un nombre/);
  });

  test("validación: área de la plantilla del padre, variante, props y plantilla", () => {
    const ok = layout([
      section("m", { compact: { area: "main" } }),
      section("s", { compact: { area: "aside", order: 2 }, expanded: { order: 1 } }),
    ]);
    assert.deepEqual(codes(ok), []);
    // `nav` solo existe desde large: en compact es un error, y se hereda hasta xlarge.
    const templates = { compact: { areas: ["main"] }, large: { areas: ["nav main"] } };
    assert.deepEqual(codes(layout([section("n", { large: { area: "nav" } })], templates)), []);
    const bad = validateDocument(layout([section("n", { compact: { area: "nav" } })], templates), catalog);
    assert.deepEqual(
      bad.errors.map((e) => [e.code, e.pointer]),
      [
        ["adaptive.area", "/body/0/children/0/adaptive/compact"],
        ["adaptive.area", "/body/0/children/0/adaptive/medium"],
        ["adaptive.area", "/body/0/children/0/adaptive/expanded"],
      ],
    );
    assert.match(bad.errors[0]?.message ?? "", /área «nav», que la plantilla de AdaptiveLayout «al» no tiene \(main\)/);
    assert.deepEqual(codes(doc([section("x", { compact: { area: "main" } })])), ["adaptive.area"]);
    assert.deepEqual(codes(layout([], { compact: { areas: ["a b", "b a"] } })), ["adaptive.template", "adaptive.template"]);
    // Variantes de las piezas adaptativas de zout, con sus alias (bottom-navigation = bottom-nav).
    const tabs = (variant: string): PageDocument =>
      doc([
        {
          id: "t",
          type: "AdaptiveTabs",
          props: { label: "Work", items: [{ value: "a", label: "A", content: "A" }] as never },
          adaptive: { compact: { variant } },
        },
      ]);
    const variantCodes = (variant: string) => codes(tabs(variant)).filter((c) => c === "adaptive.variant");
    assert.deepEqual(variantCodes("select"), []);
    assert.deepEqual(variantCodes("bottom-navigation"), []);
    assert.deepEqual(variantCodes("accordion"), ["adaptive.variant"]);
    assert.equal(normalizeVariant("sidebar"), "docked");
    assert.equal(normalizeVariant("bottom-navigation"), "bottom-nav");
    assert.deepEqual(
      codes(doc([{ id: "b", type: "Button", adaptive: { compact: { props: { size: "lg" } } }, children: [t("bt", "x")] }])),
      [],
    );
    assert.deepEqual(
      codes(doc([{ id: "b", type: "Button", adaptive: { compact: { props: { size: "huge" } } }, children: [t("bt", "x")] }])),
      ["adaptive.props"],
    );
    assert.deepEqual(codes(doc([{ id: "b", type: "Button", adaptive: { tiny: {} } as never, children: [t("bt", "x")] }])), [
      "document.shape",
    ]);
  });

  test("HTML: el marcado de zout (rejilla, piezas y variables de las cinco clases)", () => {
    const html = toHTML(layout([section("m", { compact: { area: "main" }, expanded: { order: 2, hidden: false, variant: "x" } })]), {
      catalog,
    });
    assert.match(
      html,
      /^<div class="z-adaptive" data-reorder="dom"><div class="z-adaptive__grid" style="--z-areas-compact: &quot;main&quot; &quot;aside&quot;; --z-columns-compact: minmax\(0, 1fr\);/,
    );
    assert.match(html, /--z-areas-expanded: &quot;main aside&quot;; --z-columns-expanded: 1fr 18rem;/);
    assert.match(
      html,
      /<section data-item="m" data-z-adaptive="\{&quot;compact&quot;:\{&quot;area&quot;:&quot;main&quot;\}[^>]*class="z-adaptive__item"/,
    );
    assert.match(html, /--z-place-compact: main; --z-order-compact: 0; [^"]*--z-place-expanded: main; --z-order-expanded: 2/);
    // Oculta en compact y medium: data-hidden-in, como AdaptiveItem.
    const hidden = toHTML(layout([section("n", { compact: { hidden: true }, expanded: { hidden: false, area: "aside" } })]), { catalog });
    assert.match(hidden, /data-hidden-in="compact medium"/);
    const viewport = toHTML(doc([{ id: "al", type: "AdaptiveLayout", props: { measure: "viewport" }, children: [] } as PageNode]), {
      catalog,
    });
    assert.match(viewport, /data-measure="window"/);
  });

  test("árbol: updateAdaptive por clase", () => {
    let d = layout([section("m", { compact: { area: "main" } })]);
    d = updateAdaptive(d, "m", "expanded", { area: "aside", order: 2 });
    assert.deepEqual((findNode(d, "m") as ElementNode).adaptive, { compact: { area: "main" }, expanded: { area: "aside", order: 2 } });
    d = updateAdaptive(d, "m", "expanded", { area: null, order: null });
    d = updateAdaptive(d, "m", "compact", { area: null });
    assert.equal((findNode(d, "m") as ElementNode).adaptive, undefined);
    assert.throws(() => updateAdaptive(d, "m", "huge" as SizeClass, {}), /clase de tamaño/);
  });
});

describe("nombre y visibilidad de un bloque", () => {
  const page = doc([
    { id: "s", type: "Section", name: "Pricing", children: [{ id: "h", type: "Heading", hidden: true, children: [t("ht", "Soon")] }] },
    { id: "c", type: "Callout", slots: { title: [t("ct", "Tip")] }, children: [t("cb", "Body")] },
    { id: "p", type: "Paragraph", hidden: true, children: [t("pt", "Draft")] },
  ]);

  test("lo oculto no sale en ninguna salida, y el nombre tampoco", () => {
    const bare = doc([{ id: "s", type: "Section", children: [] }, page.body[1] as PageNode]);
    assert.deepEqual(codes(page), []);
    assert.equal(toHTML(page, { catalog }), toHTML(bare, { catalog }));
    assert.equal(renderToStaticMarkup(toReact(page, { catalog })), renderToStaticMarkup(toReact(bare, { catalog })));
    assert.doesNotMatch(toHTML(page, { catalog, ids: true }), /Pricing|Soon|Draft|hidden/);
    assert.equal(visibleNodes(bare.body)[1], bare.body[1], "sin nada oculto se comparten los nodos");
  });

  test("updateNode pone y quita los dos campos, sin dejar rastro", () => {
    const named = updateNode(page, "c", { name: " Note ", hidden: true });
    assert.deepEqual(Object.keys(findNode(named, "c") as ElementNode).slice(0, 4), ["id", "type", "name", "hidden"]);
    assert.equal((findNode(named, "c") as ElementNode).name, "Note");
    assert.equal((findNode(updateNode(named, "c", { hidden: false }), "c") as ElementNode).name, "Note");
    assert.deepEqual(findNode(updateNode(named, "c", { name: "", hidden: false }), "c"), page.body[1]);
    assert.throws(() => updateNode(page, "ct", { hidden: true }), /nodo de texto/);
  });

  test("la validación mira lo que se ve: un título oculto no cuenta, y un hueco obligatorio oculto falta", () => {
    const h1 = (id: string, hidden?: boolean): PageNode => ({
      id,
      type: "Heading",
      ...(hidden ? { hidden } : {}),
      props: { level: 1 },
      children: [t(`${id}t`, "Title")],
    });
    const warnings = (body: PageNode[]) => validateDocument(doc(body), catalog).warnings.map((w) => w.code);
    assert.deepEqual(warnings([h1("a"), h1("b")]), ["a11y.multiple-h1"]);
    assert.deepEqual(warnings([h1("a"), h1("b", true)]), []);
    const field = (hidden: boolean) =>
      doc([{ id: "b", type: "Button", children: [{ id: "x", type: "Icon", hidden, props: { name: "check", label: "Save" } }] }]);
    assert.ok(codes(field(true)).includes("a11y.name"));
    assert.ok(codes(doc([{ ...(page.body[1] as ElementNode), name: "" }])).includes("document.shape"));
  });
});
