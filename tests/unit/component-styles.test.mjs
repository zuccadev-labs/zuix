// Hojas por componente (tools/component-styles.mjs): el reparto de reglas y las hojas reales, generadas aquí mismo
// desde zui/src/styles/ y el manifiesto.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { block, generate, kebab, parse, route, splitList, stripComments } from "../../tools/component-styles.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));

/** Selectores de todas las reglas de estilo de un texto CSS, sin espacios. */
const selectors = (css) => {
  const out = [];
  const visit = (nodes) => {
    for (const n of nodes) {
      if (n.kind === "group") visit(n.children);
      else if (n.kind === "rule") for (const s of splitList(n.prelude)) out.push(s.replace(/\s+/g, " "));
    }
  };
  visit(parse(stripComments(css)));
  return out;
};

describe("piezas", () => {
  test("kebab-case del nombre y bloque BEM de una clase", () => {
    assert.equal(kebab("DatePicker"), "date-picker");
    assert.equal(kebab("OTPInput"), "otp-input");
    assert.equal(kebab("QRCode"), "qr-code");
    assert.equal(kebab("Button"), "button");
    assert.equal(block("z-btn--primary"), "z-btn");
    assert.equal(block("z-btn__spinner"), "z-btn");
    assert.equal(block("z-btn-group"), "z-btn-group");
  });

  test("lee comentarios, cadenas, grupos, reglas anidadas y reglas-arroba opacas", () => {
    const css = `/* a { } */ @layer x { .a { content: "}"; } @media (min-width: 1px) { .b, .c { color: red; } } }
      .d { @starting-style { opacity: 0; } } @keyframes k { to { opacity: 1; } } @layer a, b;`;
    const tree = parse(stripComments(css));
    assert.deepEqual(
      tree.map((n) => n.kind),
      ["group", "rule", "at", "statement"],
    );
    assert.equal(tree[0].children[0].body.trim(), 'content: "}";');
    assert.deepEqual(splitList(tree[0].children[1].children[0].prelude), [".b", ".c"]);
    assert.match(tree[1].body, /@starting-style/);
    assert.equal(tree[3].text, "@layer a, b;");
    assert.deepEqual(splitList(':is(.a, .b) .c, [data-x="1,2"]'), [":is(.a, .b) .c", '[data-x="1,2"]']);
    assert.throws(() => parse(".a { color: red;"), /llave sin cerrar/);
    assert.throws(() => stripComments("/* sin cerrar"), /comentario sin cerrar/);
  });

  test("cada selector va con su primera clase obligatoria; sin ella, con cada alternativa", () => {
    const owner = new Map([
      ["z-a", { sheet: "a" }],
      ["z-b", { sheet: "b" }],
      ["z-c", { sheet: "c" }],
    ]);
    const r = (s) => Object.fromEntries([...route(s, owner)].map(([k, v]) => [k, v]));
    assert.deepEqual(r(".z-a .z-b"), { a: [".z-a .z-b"] });
    assert.deepEqual(r(".z-x .z-b--on"), { b: [".z-x .z-b--on"] }, "una clase sin dueño no cuenta");
    assert.deepEqual(r(":is(.z-a, .z-b) .z-c"), { c: [":is(.z-a, .z-b) .z-c"] });
    assert.deepEqual(r(".z-a:not(.z-b)"), { a: [".z-a:not(.z-b)"] });
    assert.deepEqual(r(".z-b:has(.z-a)"), { b: [".z-b:has(.z-a)"] });
    assert.deepEqual(r(":is(.z-a, .z-b)"), { a: [":is(.z-a, .z-b)"], b: [":is(.z-a, .z-b)"] });
    assert.deepEqual(r(":where(.z-a):not(.z-c)"), { a: [":where(.z-a):not(.z-c)"] });
    assert.deepEqual(r("dialog, .z-c"), { base: ["dialog"], c: [".z-c"] });
  });
});

describe("hojas de zui", () => {
  const { sheets, list, shared } = generate();
  const importsOf = (css) => [...css.matchAll(/@import "\.\/([^"]+)"/g)].map((m) => m[1]);

  test("una hoja por componente, con base.css primero y cada @import a una hoja que existe", () => {
    for (const c of list) assert.ok(sheets.has(`${kebab(c.name)}.css`), c.name);
    for (const s of shared) assert.ok(sheets.has(`${s}.css`), s);
    for (const [file, css] of sheets) {
      const imports = importsOf(css);
      if (file === "base.css") assert.deepEqual(imports, []);
      else assert.equal(imports[0], "base.css", file);
      for (const i of imports) assert.ok(sheets.has(i), `${file} → ${i}`);
    }
  });

  test("base.css declara las capas en el orden de styles.css", () => {
    const families = [...readFileSync(join(root, "zui/src/styles/index.css"), "utf8").matchAll(/@import "\.\/([^"]+)"/g)].map((m) => m[1]);
    const order = [];
    for (const f of families)
      for (const m of stripComments(readFileSync(join(root, "zui/src/styles", f), "utf8")).matchAll(/@layer\s+([\w.-]+)\s*\{/g))
        if (!order.includes(m[1])) order.push(m[1]);
    assert.ok(
      sheets
        .get("base.css")
        .split("\n")
        .includes(`@layer ${order.join(", ")};`),
    );
  });

  test("no se pierde ningún selector de las hojas por familia", () => {
    const families = [...readFileSync(join(root, "zui/src/styles/index.css"), "utf8").matchAll(/@import "\.\/([^"]+)"/g)].map((m) => m[1]);
    const out = new Set([...sheets.values()].flatMap(selectors));
    const lost = families.flatMap((f) => selectors(readFileSync(join(root, "zui/src/styles", f), "utf8"))).filter((s) => !out.has(s));
    assert.deepEqual(lost, []);
  });

  test("dependencias: DatePicker trae Calendar y Popover; Button solo la base; las gráficas, su hoja compartida", () => {
    const closure = (file, seen = new Set()) => {
      if (seen.has(file)) return seen;
      seen.add(file);
      for (const i of importsOf(sheets.get(file))) closure(i, seen);
      return seen;
    };
    const dp = closure("date-picker.css");
    for (const f of ["calendar.css", "popover.css", "select.css", "button.css"]) assert.ok(dp.has(f), f);
    assert.deepEqual([...closure("button.css")], ["button.css", "base.css"]);
    assert.ok(closure("bar-chart.css").has("chart.css"));
    assert.ok(!closure("badge.css").has("chart.css"));
    assert.match(sheets.get("button.css"), /\.z-btn\b/);
    assert.doesNotMatch(sheets.get("badge.css"), /\.z-btn\b/);
  });

  test("Modal, Drawer, Palette y Toast no pisan el color ni la letra de otro componente", () => {
    // Su capa va detrás de la de los botones: solo pueden tocar controles sin clase `z-*` o sus propias piezas.
    const inherit = selectors(sheets.get("modal.css")).filter((s) => s.includes(":where(button"));
    assert.ok(inherit.length > 0);
    for (const s of inherit) assert.match(s, /:not\(\[class\*="z-"\]\)/, s);
  });

  test("dependencias por lo que pinta src/core/: markdown trae citation, sin ciclos nuevos ni consultas", () => {
    // El modo sin framework de Markdown, con fuentes, escribe citas desde core/ai-widgets (citationNode).
    assert.ok(importsOf(sheets.get("markdown.css")).includes("citation.css"));
    // citationNode pinta `z-markdown__cite` sin fuente: una pieza de Markdown, no el bloque. No vuelve a markdown.
    assert.ok(!importsOf(sheets.get("citation.css")).includes("markdown.css"));
    // Quien pinta solo piezas de otro bloque también trae su hoja: sin ella salían sin estilo.
    assert.ok(importsOf(sheets.get("free-busy.css")).includes("timeline-view.css"));
    assert.ok(importsOf(sheets.get("habit-calendar.css")).includes("event-calendar.css"));
    assert.ok(importsOf(sheets.get("quarter-picker.css")).includes("date-picker.css"));
    for (const sheet of ["cascader.css", "tree-select.css"])
      for (const dep of ["checkbox.css", "tags-input.css"]) assert.ok(importsOf(sheets.get(sheet)).includes(dep), `${sheet} → ${dep}`);
    // Composer y PromptInput se pintan uno al otro: prompt-input ya trae composer y composer no vuelve.
    assert.ok(importsOf(sheets.get("prompt-input.css")).includes("composer.css"));
    assert.ok(!importsOf(sheets.get("composer.css")).includes("prompt-input.css"));
    // core/edges solo consulta `z-table-wrap` (classList.contains): no es pintarla.
    assert.ok(!importsOf(sheets.get("tabs.css")).includes("table.css"));
  });
});
