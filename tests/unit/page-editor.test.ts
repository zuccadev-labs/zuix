// Editor de páginas (editor/): el archivo no se pisa, el servidor solo atiende a su página y los bloques caen donde deben.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import {
  createDocument,
  type ElementNode,
  idGenerator,
  type PageDocument,
  validateDocument,
  withNewIds,
} from "../../zui/src/editor/index.ts";
import { readPage, savePage } from "../../editor/src/page-file.ts";
import { readBrand, saveBrand } from "../../editor/src/brand-file.ts";
import {
  brandProblems,
  brandSheet,
  colorValue,
  isChanged,
  problemLines,
  resetToken,
  setToken,
  sourceOf,
  specOf,
  startFrom,
} from "../../editor/src/ui/brand.ts";
import { compileBrand } from "../../tokens/src/brand.mjs";
import { serve } from "../../editor/src/server.ts";
import {
  type Box,
  blockOf,
  catalog,
  dropLocation,
  dropTarget,
  emptyZones,
  insertionPoint,
  palette,
  staysPut,
  structure,
  textFields,
} from "../../editor/src/ui/model.ts";
import { namedBlocks } from "../../editor/src/ui/names.ts";
import { NO_COLOR, withAccent } from "../../editor/src/ui/accent.ts";
import { freshNode, STRUCTURES, TEMPLATES, zoneNeeds, zoneNode } from "../../editor/src/ui/starters.ts";
import { follow, opened, record } from "../../editor/src/ui/timeline.ts";

const dir = mkdtempSync(join(tmpdir(), "zuix-editor-"));
after(() => rmSync(dir, { recursive: true, force: true }));
const page = (...body: PageDocument["body"]) => createDocument({ body });
const text = (id: string, value: string) => ({ id, type: "#text" as const, text: value });
const button = { id: "b", type: "Button", children: [text("bt", "Save")] };

describe("archivo de la página", () => {
  it("un archivo que no existe es una página vacía y se crea al guardar", () => {
    const file = join(dir, "nueva.json");
    const state = readPage(file);
    assert.deepEqual([state.hash, state.document?.body], ["", []]);
    const saved = savePage(file, page(button), "");
    assert.ok(saved.ok);
    assert.equal(readPage(file).hash, saved.hash);
    assert.deepEqual(JSON.parse(readFileSync(file, "utf8")).body, [button]);
  });

  it("no pisa lo que otro guardó, ni un archivo que apareció entretanto", () => {
    const file = join(dir, "choque.json");
    writeFileSync(file, JSON.stringify(page(button)));
    const { hash } = readPage(file);
    const other = JSON.stringify(page());
    writeFileSync(file, other);
    assert.equal((savePage(file, page(button), hash) as { reason: string }).reason, "conflict");
    assert.equal((savePage(file, page(button), "") as { reason: string }).reason, "conflict");
    assert.equal(readFileSync(file, "utf8"), other);
  });

  it("no guarda una página inválida y avisa sin bloquear por accesibilidad", () => {
    const file = join(dir, "invalida.json");
    const saved = savePage(file, page({ id: "x", type: "Nope" }), "");
    assert.equal((saved as { reason: string }).reason, "invalid");
    assert.ok(savePage(file, page({ id: "i", type: "Image", props: { src: "/a.png" } }), "").ok);
    const state = readPage(file);
    assert.ok(state.document && state.issues.some((i) => i.code === "a11y.alt"));
    assert.deepEqual(
      readdirSync(dir).filter((f) => f.endsWith(".tmp")),
      [],
    );
  });

  it("un JSON a medias o un bloque desconocido se explican; la forma suelta de un agente se sube de versión", () => {
    const file = join(dir, "agente.json");
    writeFileSync(file, '{ "format": ');
    assert.ok(readPage(file).document === null && readPage(file).error);
    writeFileSync(file, JSON.stringify(page({ id: "x", type: "Nope" })));
    assert.match(readPage(file).error ?? "", /Nope/);
    writeFileSync(file, JSON.stringify([{ type: "Heading", props: { level: 1 }, children: ["Hi"] }]));
    assert.equal(readPage(file).document?.body[0]?.type, "Heading");
  });
});

describe("marca del proyecto", () => {
  const spec = (name: string) => specOf.get(name) as NonNullable<ReturnType<typeof specOf.get>>;
  const start = () => readBrand(join(dir, "Mi Tienda.brand.json")).document as NonNullable<ReturnType<typeof readBrand>["document"]>;

  it("un archivo que no existe parte de la marca por defecto, con su nombre; no pisa lo de otro", () => {
    const file = join(dir, "acme.brand.json");
    const { hash, document } = readBrand(file);
    assert.deepEqual([hash, document?.name, start().name], ["", "acme", "mi-tienda"]);
    assert.ok(document && saveBrand(file, document, "").ok);
    assert.equal(readBrand(file).document?.name, "acme");
    assert.equal((saveBrand(file, document, "") as { reason: string }).reason, "conflict");
  });

  it("un archivo mal formado no se abre ni se guarda; un contraste bajo, sí", () => {
    const file = join(dir, "rota.brand.json");
    writeFileSync(file, '{ "name": "rota" }');
    assert.ok(readBrand(file).document === null && readBrand(file).error);
    const broken = { ...start(), themes: { dark: {}, light: {} } };
    assert.equal((saveBrand(join(dir, "x.json"), broken, "") as { reason: string }).reason, "invalid");
    const dim = setToken(start(), "fg", "#333333", "dark");
    assert.ok("brand" in dim && brandProblems(dim.brand).some((p) => p.code === "contrast"));
    const lines = "brand" in dim ? problemLines(brandProblems(dim.brand)) : [];
    assert.equal(lines.filter((l) => l.startsWith("Tema oscuro: fg sobre")).length, 1, lines.join("\n"));
    assert.ok("brand" in dim && saveBrand(join(dir, "dim.json"), dim.brand, "").ok);
  });

  it("la hoja del lienzo es la de zuix-brand", () => {
    const rules = (css: string) =>
      css.replace(/\/\*[^*]*\*\//g, "").replaceAll(/:root(:not\(\[data-brand\]\)|\[data-brand(="[^"]*")?\])/g, ":root");
    const brand = start();
    assert.equal(rules(brandSheet(brand)).trim(), rules(compileBrand(brand).css ?? "").trim());
  });

  it("volver atrás deja un token como estaba: con su valor o sin él", () => {
    const base = start();
    for (const [name, value] of [
      ["accent", "#123456"],
      ["button-radius", "2px"],
      ["radius-md", "4px"],
      ["font-sans", "Georgia, serif"],
    ] as const) {
      const next = setToken(base, name, value, "light");
      assert.ok("brand" in next, name);
      assert.ok(isChanged(next.brand, base, spec(name), "light"), name);
      assert.deepEqual(resetToken(next.brand, base, spec(name), "light"), base, name);
    }
    assert.ok("problem" in setToken(base, "button-radius", "2", "dark"), "una medida sin unidad no vale");
  });

  it("un color de la paleta se escribe como referencia", () => {
    const brand = start();
    assert.equal(colorValue(brand, "#e74327"), "{p.red-500}");
    assert.equal(colorValue(brand, "#e74328"), "#e74328");
    assert.deepEqual(
      [sourceOf("{p.red-500}"), sourceOf("color-mix(in srgb, {fg} 5%, transparent)"), sourceOf("#fff")],
      ["red-500", "calculado", undefined],
    );
    assert.equal(startFrom(brand, "zenith").name, brand.name);
  });

  it("se sirve con sus fuentes y solo se escribe desde su origen", async (t) => {
    const root = mkdtempSync(join(tmpdir(), "zuix-marca-"));
    const fonts = fileURLToPath(new URL("../../tokens/dist/fonts", import.meta.url));
    const app = await serve({ file: join(root, "p.json"), assets: root, brand: join(root, "acme.json"), fonts });
    // También si algo falla: con el servidor abierto, el proceso de pruebas no terminaría nunca.
    t.after(async () => {
      await app.close();
      rmSync(root, { recursive: true, force: true });
    });
    const {
      document,
      hash,
      fonts: sheet,
    } = (await (await fetch(`${app.url}api/brand`)).json()) as Record<string, never> & { fonts: { css: string } };
    const url = /url\("\.\/(fonts\/[^"]+)"\)/.exec(sheet.css)?.[1];
    assert.equal((await fetch(`${app.url}${url}`)).headers.get("content-type"), "font/woff2");
    assert.equal((await fetch(`${app.url}fonts/licenses/dm-sans.txt`)).status, 404);
    const put = (origin: string) =>
      fetch(`${app.url}api/brand`, { method: "PUT", headers: { origin }, body: JSON.stringify({ document, base: hash }) });
    assert.equal((await put("https://example.com")).status, 403);
    assert.equal((await put(app.url.slice(0, -1))).status, 200);
    assert.equal((await put(app.url.slice(0, -1))).status, 409);
  });
});

describe("servidor del editor", () => {
  const file = join(dir, "servida.json");
  let app: Awaited<ReturnType<typeof serve>>;
  before(async () => {
    writeFileSync(join(dir, "editor.html"), "<!doctype html>");
    writeFileSync(join(dir, "cli.mjs"), "secreto");
    app = await serve({ file, assets: dir });
  });
  after(() => app.close());
  const put = (headers: Record<string, string>, body: unknown) =>
    fetch(`${app.url}api/page`, { method: "PUT", headers, body: JSON.stringify(body) });
  const own = () => ({ origin: new URL(app.url).origin });

  it("guarda con su origen y devuelve 409 sobre una versión vieja", async () => {
    assert.equal((await put(own(), { document: page(button), base: "" })).status, 200);
    assert.equal((await put(own(), { document: page(), base: "" })).status, 409);
    assert.equal((await put(own(), { document: page({ id: "x", type: "Nope" }), base: "" })).status, 422);
  });

  it("no escribe desde otro origen, ni desde el lienzo, ni sin origen", async () => {
    for (const headers of [{ origin: "https://example.com" }, { origin: "null" }, {}])
      assert.equal((await put(headers as Record<string, string>, { document: page(), base: "" })).status, 403);
  });

  it("rechaza un host ajeno que resuelva a esta máquina", async () => {
    const { port } = new URL(app.url);
    const status = await new Promise((resolve, reject) => {
      request({ host: "127.0.0.1", port, path: "/api/page", headers: { host: `example.com:${port}` } }, (r) => {
        r.resume();
        resolve(r.statusCode);
      })
        .on("error", reject)
        .end();
    });
    assert.equal(status, 403);
  });

  it("dice qué hay elegido y solo deja apuntarlo a su página", async () => {
    const put = (origin: string) =>
      fetch(`${app.url}api/state`, { method: "PUT", headers: { origin }, body: JSON.stringify({ selected: "a", sizeClass: 7 }) });
    assert.equal((await put("http://evil.test")).status, 403);
    assert.equal((await put(app.url.slice(0, -1))).status, 200);
    assert.deepEqual(await (await fetch(`${app.url}api/state`)).json(), { selected: "a", sizeClass: null });
  });

  it("de la carpeta pública sirve imágenes y nada más", async () => {
    const root = mkdtempSync(join(tmpdir(), "zuix-publica-"));
    mkdirSync(join(root, "public/img"), { recursive: true });
    for (const name of ["public/img/foto uno.png", "public/logo.svg", "public/.oculta.png", "public/notas.txt", "fuera.png"])
      writeFileSync(join(root, name), "x");
    symlinkSync(join(root, "fuera.png"), join(root, "public/enlace.png"));
    const own = await serve({ file, assets: root, publicDir: join(root, "public") });
    const status = async (path: string) => {
      const response = await fetch(own.url + path);
      await response.body?.cancel();
      return response.status;
    };
    try {
      assert.deepEqual(await (await fetch(`${own.url}api/media`)).json(), { files: ["/img/foto%20uno.png", "/logo.svg"] });
      const svg = await fetch(`${own.url}logo.svg`);
      assert.deepEqual([svg.status, svg.headers.get("content-type")], [200, "image/svg+xml"]);
      assert.match(svg.headers.get("content-security-policy") ?? "", /default-src 'none'.*sandbox/);
      assert.equal(await status("img/foto%20uno.png"), 200);
      for (const path of ["notas.txt", "enlace.png", "..%2ffuera.png", "%2e%2e/fuera.png", "%ff.png", "img"])
        assert.equal(await status(path), 404, path);
      assert.deepEqual(await (await fetch(`${app.url}api/media`)).json(), { files: null });
    } finally {
      await own.close();
      rmSync(root, { recursive: true });
    }
  });

  it("sube imágenes a img/ sin escribir encima de otra ni salir de la carpeta", async () => {
    const root = mkdtempSync(join(tmpdir(), "zuix-subida-"));
    mkdirSync(join(root, "public"));
    mkdirSync(join(root, "fuera"));
    const own = await serve({ file, assets: root, publicDir: join(root, "public") });
    const post = async (name: string, data: string | Uint8Array<ArrayBuffer>, origin = own.url.slice(0, -1), url = own.url) => {
      const response = await fetch(`${url}api/media?name=${encodeURIComponent(name)}`, { method: "POST", headers: { origin }, body: data });
      return [response.status, ((await response.json()) as { path?: string }).path];
    };
    try {
      assert.deepEqual(await post("Foto de Año Nuevo.PNG", "a"), [201, "/img/foto-de-ano-nuevo.png"]);
      assert.deepEqual(await post("Foto de Año Nuevo.PNG", "a"), [201, "/img/foto-de-ano-nuevo.png"], "la misma no se repite");
      assert.deepEqual(await post("foto de ano nuevo.png", "b"), [201, "/img/foto-de-ano-nuevo-2.png"]);
      assert.equal(readFileSync(join(root, "public/img/foto-de-ano-nuevo.png"), "utf8"), "a");
      assert.deepEqual(await post("../../fuera/x.png", "c"), [201, "/img/x.png"]);
      assert.deepEqual(await post("写真.webp", "d"), [201, "/img/imagen.webp"]);
      for (const name of ["page.html", "sin-extension", ".png", ""]) assert.deepEqual(await post(name, "x"), [415, undefined], name);
      assert.deepEqual(await post("vacia.png", ""), [415, undefined]);
      assert.deepEqual(await post("x.png", "x", "https://example.com"), [403, undefined]);
      assert.deepEqual(await post("x.png", "x", app.url.slice(0, -1), app.url), [404, undefined], "sin carpeta pública");
      rmSync(join(root, "public/img"), { recursive: true });
      symlinkSync(join(root, "fuera"), join(root, "public/img"));
      assert.deepEqual(await post("x.png", "x"), [500, undefined]);
      assert.deepEqual(readdirSync(join(root, "fuera")), []);
    } finally {
      await own.close();
      rmSync(root, { recursive: true });
    }
  });

  it("solo sirve sus páginas, con política de seguridad", async () => {
    assert.match((await fetch(app.url)).headers.get("content-security-policy") ?? "", /frame-ancestors 'none'/);
    for (const path of ["cli.mjs", "servida.json", "..%2fservida.json", "nada.js"]) {
      const response = await fetch(app.url + path);
      await response.body?.cancel();
      assert.equal(response.status, 404, path);
    }
  });

  it("avisa cuando el archivo cambia", async () => {
    const response = await fetch(`${app.url}api/events`);
    const reader = (response.body as ReadableStream<Uint8Array>).getReader();
    await reader.read();
    writeFileSync(file, JSON.stringify(page()));
    assert.match(new TextDecoder().decode((await reader.read()).value), /event: change/);
    await reader.cancel();
  });
});

describe("lógica de la interfaz", () => {
  const block = (type: string) => blockOf(type) ?? assert.fail(type);
  const doc = page(
    { id: "s", type: "Section", children: [{ id: "p", type: "Paragraph", children: [text("t", "Hello")] }] },
    { id: "c", type: "Callout", slots: { title: [text("ct", "Tip")] } },
  );

  it("inserta dentro si cabe, detrás del antecesor que lo admita o al final", () => {
    assert.deepEqual(insertionPoint(doc, "s", block("Paragraph")), { parent: "s", slot: "children", index: 1 });
    assert.deepEqual(insertionPoint(doc, "t", block("Paragraph")), { parent: "s", slot: "children", index: 1 });
    assert.deepEqual(insertionPoint(doc, null, block("Paragraph")), { parent: null, slot: "children", index: 2 });
  });

  it("la paleta agrupa, busca y deja fuera lo que solo existe en React", () => {
    const types = palette().flatMap((g) => g.blocks.map((b) => b.type));
    assert.ok(types.includes("Button") && types.length > 200);
    assert.ok(palette().every((g) => g.blocks.every((b) => b.html !== "none")));
    assert.deepEqual(palette("zzzz"), []);
    assert.deepEqual(palette("boton")[0]?.blocks[0]?.type, "Button");
    const all = palette().flatMap((g) => g.blocks);
    assert.equal(new Set(all).size, all.length, "un bloque sale en dos grupos");
    const has = (within: string[]) => palette("list item", within).some((g) => g.blocks.some((b) => b.type === "ListItem"));
    assert.deepEqual([has([]), has(["List"])], [false, true]);
  });

  it("estructura, destinos de soltar y textos editables", () => {
    const [section, callout] = structure(doc.body);
    assert.deepEqual(
      [section?.label, section?.children?.[0]?.label, section?.children?.[0]?.children],
      ["Sección", "Texto «Hello»", undefined],
    );
    assert.equal(callout?.label, "Nota destacada «Tip»");
    assert.deepEqual(dropLocation(doc, "c", "after"), { parent: null, slot: "children", index: 2 });
    assert.deepEqual(dropLocation(doc, "s", "inside"), { parent: "s", slot: "children", index: 1 });
    assert.equal(dropLocation(doc, "t", "inside"), null);
    assert.deepEqual(textFields(doc.body[1] as never), [
      { slot: "title", id: "ct", text: "Tip" },
      { slot: "children", id: null, text: "" },
    ]);
  });

  it("los nombres propios son de bloques que existen, con iconos que existen", () => {
    for (const [type, { title, icon }] of namedBlocks) {
      assert.ok(blockOf(type), `${type} no está en el catálogo`);
      assert.ok(title && catalog.icons.includes(icon), `${type}: icono ${icon}`);
    }
  });

  it("las estructuras, las plantillas y los bloques recién puestos son páginas válidas", () => {
    const nodes = [...STRUCTURES, ...TEMPLATES].map((s) => [s.id, s.node] as const);
    for (const { blocks } of palette()) for (const b of blocks) if (!b.parents) nodes.push([b.type, freshNode(b) as never]);
    for (const [id, node] of nodes) {
      const { errors } = validateDocument(page(withNewIds(node, idGenerator("x"))), catalog);
      // Una imagen sin dirección o un botón de icono sin nombre avisan al ponerlos: se rellenan después.
      assert.deepEqual(
        errors.filter((e) => !e.code.startsWith("a11y.")).map((e) => e.message),
        [],
        id,
      );
    }
  });
});

describe("zonas de un layout", () => {
  it("cada zona vacía se llena con algo que admite, y deja de estar en la lista", () => {
    let seen = 0;
    for (const { blocks } of palette())
      for (const b of blocks) {
        const node = freshNode(b) as ElementNode;
        if (b.parents || b.html !== "template") continue;
        for (const zone of emptyZones(node)) {
          const fill = zoneNode(b.type, zone);
          assert.ok(fill, `${b.type}.${zone.slot}`);
          const full = {
            ...node,
            props: { ...node.props, ...zoneNeeds(b.type, zone.slot) },
            slots: { ...node.slots, [zone.slot]: [fill] },
          };
          const { errors } = validateDocument(page(withNewIds(full, idGenerator("x"))), catalog);
          assert.deepEqual(
            errors.filter((e) => !e.code.startsWith("a11y.")).map((e) => e.message),
            [],
            `${b.type}.${zone.slot}`,
          );
          assert.ok(!emptyZones(full).some((z) => z.slot === zone.slot));
          seen++;
        }
      }
    assert.ok(seen > 20);
  });

  it("lo que se suelta o se inserta en una zona se queda en ella", () => {
    const shell = {
      id: "shell",
      type: "Shell",
      children: [{ id: "main", type: "Paragraph", children: [text("m", "Main")] }],
      slots: { sidebar: [{ id: "nav", type: "Divider" }] },
    };
    const box = { x: 0, y: 0, width: 800, height: 600 };
    const boxes: Record<string, Box> = {
      "": box,
      shell: box,
      nav: { ...box, width: 200, height: 40 },
      main: { ...box, x: 220, width: 580, height: 40 },
    };
    const drop = (slot: string | undefined, type = "Paragraph") =>
      dropTarget(page(shell), { over: "shell", slot, block: blockOf(type) as never, x: 60, y: 400, boxOf: (id) => boxes[id ?? ""] ?? null })
        ?.at;
    assert.deepEqual(drop("sidebar"), { parent: "shell", slot: "sidebar", index: 1 });
    assert.deepEqual(drop("inspector"), { parent: "shell", slot: "inspector", index: 0 });
    assert.equal(drop(undefined)?.slot, "children");
    // Una entrada de la barra lateral no va suelta en el Shell, esté donde esté el puntero.
    assert.equal(drop("sidebar", "SidebarItem"), undefined);
    const at = (slot?: string) => insertionPoint(page(shell), "shell", blockOf("Paragraph") as never, slot);
    assert.deepEqual([at("rail").slot, at().slot], ["rail", "children"]);
  });
});

describe("plantillas y color", () => {
  it("todo lo que trae una plantilla se puede editar", () => {
    const visit = (node: PageDocument["body"][number]) => {
      if (node.type === "#text") return;
      assert.equal(blockOf(node.type)?.html, "template", `${node.type} se inserta ya montado`);
      const { children = [], slots = {} } = node as { children?: PageDocument["body"]; slots?: Record<string, PageDocument["body"]> };
      for (const kid of [children, ...Object.values(slots)].flat()) visit(kid);
    };
    for (const { node } of [...STRUCTURES, ...TEMPLATES]) visit(node);
  });

  it("el color principal elige el texto que se lee encima y se quita sin tocar lo demás", () => {
    const own = { "radius-md": "4px" };
    assert.equal(withAccent(own, "#d9bd87")?.["fg-on-accent"], "#000000");
    assert.equal(withAccent(undefined, "#1a3a6b")?.["fg-on-accent"], "#FFFFFF");
    assert.deepEqual(withAccent(withAccent(own, "#1a3a6b"), null), own);
    assert.equal(withAccent(withAccent(undefined, "#1a3a6b"), null), undefined);
    const names = new Set(catalog.tokens.tokens.map((t) => t.name));
    for (const name of Object.keys(NO_COLOR)) assert.ok(names.has(name), name);
  });
});

describe("soltar en el lienzo", () => {
  // Una sección con dos tarjetas en fila y, debajo, un título suelto.
  const doc = page(
    {
      id: "grid",
      type: "Grid",
      children: [
        { id: "a", type: "Card", children: [] },
        { id: "b", type: "Card", children: [{ id: "bp", type: "Paragraph" }] },
      ],
    },
    { id: "h", type: "Heading", children: [text("ht", "Hello")] },
    {
      id: "hero",
      type: "LandingHero",
      slots: { title: [text("lt", "Hi")], actions: [{ id: "act", type: "Button", children: [text("at", "Go")] }] },
    },
  );
  const boxes: Record<string, Box> = {
    grid: { x: 0, y: 0, width: 200, height: 100 },
    a: { x: 0, y: 0, width: 90, height: 100 },
    b: { x: 110, y: 0, width: 90, height: 100 },
    bp: { x: 120, y: 40, width: 70, height: 20 },
    h: { x: 0, y: 120, width: 200, height: 40 },
    hero: { x: 0, y: 180, width: 200, height: 100 },
    act: { x: 10, y: 240, width: 50, height: 20 },
  };
  const drop = (over: string | null, type: string, x: number, y: number, more: object = {}) =>
    dropTarget(doc, { over, block: blockOf(type) as never, x, y, boxOf: (id) => boxes[id ?? ""] ?? null, ...more });

  it("dentro de un contenedor, vacío o no, y a su lado si se apunta al borde", () => {
    assert.deepEqual(drop("a", "Paragraph", 45, 50)?.at, { parent: "a", slot: "children", index: 0 });
    assert.deepEqual(drop("b", "Paragraph", 150, 80)?.at, { parent: "b", slot: "children", index: 1 });
    assert.deepEqual(drop("a", "Card", 80, 2)?.at, { parent: "grid", slot: "children", index: 1 });
  });

  it("entre hermanos: delante o detrás según la mitad, en fila y en columna", () => {
    assert.deepEqual(drop("h", "Paragraph", 50, 125)?.at, { parent: null, slot: "children", index: 1 });
    const below = drop("h", "Paragraph", 50, 155);
    assert.deepEqual([below?.at.index, below?.line], [2, { x: 0, y: 160, width: 200, height: 0 }]);
    // En fila la línea es vertical, y de derecha a izquierda «delante» es la otra mitad.
    assert.deepEqual(drop("a", "Card", 10, 2)?.line, { x: 0, y: 0, width: 0, height: 100 });
    assert.equal(drop("a", "Card", 10, 2, { rtl: true })?.at.index, 1);
  });

  it("un botón sobre un título va a su lado y no dentro; junto a otro botón, a su hueco", () => {
    assert.deepEqual(drop("h", "Button", 50, 125)?.at, { parent: null, slot: "children", index: 1 });
    assert.deepEqual(insertionPoint(doc, "h", blockOf("Button") as never), { parent: null, slot: "children", index: 2 });
    assert.deepEqual(drop("act", "Button", 50, 250)?.at, { parent: "hero", slot: "actions", index: 1 });
  });

  it("nada cae dentro de sí mismo, ni una pieza fuera de su bloque; soltar donde estaba no es mover", () => {
    assert.equal(drop("bp", "Card", 150, 50, { moving: "b" }), null);
    assert.equal(drop("h", "ListItem", 50, 125), null);
    assert.deepEqual(
      [1, 2, 3].map((index) => staysPut(doc, "h", { parent: null, index })),
      [true, true, false],
    );
  });
});

describe("historial", () => {
  const at = (value: string) => page({ id: "h", type: "Heading", children: [text("t", value)] });

  it("funde lo seguido, tira lo rehacible y se coloca al deshacer", () => {
    let line = opened(at("a"), 0);
    line = record(line, { label: "x", key: "k", document: at("b") }, 100);
    line = record(line, { label: "x", key: "k", document: at("c") }, 900);
    assert.deepEqual([line.steps.length, line.index], [2, 1]);
    line = record(line, { label: "y", key: "k", document: at("d") }, 9000);
    line = follow(line, at("c"), "undo");
    assert.deepEqual([line.steps.length, line.index], [3, 1]);
    // Un punto intermedio que aquí no tiene nombre no mueve la marca.
    assert.equal(follow(line, at("b"), "undo").index, 1);
    assert.equal(record(line, { label: "z", document: at("e") }, 9999).steps.length, 3);
  });
});
