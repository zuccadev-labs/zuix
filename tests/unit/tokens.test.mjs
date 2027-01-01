// @zuccadev-labs/zuix-tokens: lectura y composición de color, contraste WCAG, validador de esquemas, lector de
// reglas CSS, resolución de referencias, acentos con nombre, hojas de fuentes y determinismo de la generación.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { accentBlocks, assets, build, expandToken, loadAll, resolveAccents } from "../../tokens/src/build.mjs";
import { canvasCandidates, contrast, flatten, luminance, over, parseColor, splitTop, toHex } from "../../tokens/src/color.mjs";
import { mdCode, scan } from "../../tokens/src/compat.mjs";
import { brandFonts, firstFamily, fontFaces, fontSlug } from "../../tokens/src/fonts.mjs";
import { parseRules } from "../../tokens/src/pairs.mjs";
import { unbalanced, validate } from "../../tokens/src/schema.mjs";

const tokensDir = fileURLToPath(new URL("../../tokens/", import.meta.url));
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} ≉ ${b}`);
const nearColor = (actual, expected, eps = 1e-6) => {
  assert.ok(actual, "se esperaba un color");
  for (const [i, v] of expected.entries()) near(actual[i], v, eps);
};

describe("parseColor", () => {
  test("hex de 3, 4, 6 y 8 cifras, sin distinguir mayúsculas", () => {
    assert.deepEqual(parseColor("#fff"), [255, 255, 255, 1]);
    assert.deepEqual(parseColor("#F00"), [255, 0, 0, 1]);
    nearColor(parseColor("#0008"), [0, 0, 0, 136 / 255]);
    assert.deepEqual(parseColor("#A1b2C3"), [161, 178, 195, 1]);
    nearColor(parseColor("#a1b2c380"), [161, 178, 195, 128 / 255]);
    assert.deepEqual(parseColor("  #000  "), [0, 0, 0, 1]);
  });
  test("un nombre heredado de Object.prototype o un número que no lo es no es un color", () => {
    for (const bad of ["__proto__", "constructor", "toString", "rgb(0 0 1e999)", "color-mix(in srgb, white ..%, black)"])
      assert.equal(parseColor(bad), null, bad);
  });
  test("hex con longitud o cifras inválidas no es un color", () => {
    for (const bad of ["#ff", "#fffff", "#fffffff", "#ggg", "#", "fff", "#fffffffff"]) assert.equal(parseColor(bad), null, bad);
  });
  test("rgb() y rgba(): comas, espacios, barra, porcentajes", () => {
    assert.deepEqual(parseColor("rgb(255, 0, 10)"), [255, 0, 10, 1]);
    assert.deepEqual(parseColor("rgb(255 0 10)"), [255, 0, 10, 1]);
    assert.deepEqual(parseColor("rgba(0,0,0,.5)"), [0, 0, 0, 0.5]);
    assert.deepEqual(parseColor("rgb(0 0 0 / 25%)"), [0, 0, 0, 0.25]);
    nearColor(parseColor("rgb(100% 50% 0%)"), [255, 127.5, 0, 1]);
    assert.deepEqual(parseColor("RGB(1 2 3)"), [1, 2, 3, 1]);
  });
  test("rgb() incompleto o con tokens sin resolver no es un color", () => {
    for (const bad of ["rgb(1 2)", "rgb()", "rgb(a b c)", "rgb(var(--x) 0 0)"]) assert.equal(parseColor(bad), null, bad);
  });
  test("palabras clave admitidas y valores que no son color", () => {
    assert.deepEqual(parseColor("transparent"), [0, 0, 0, 0]);
    assert.deepEqual(parseColor("White"), [255, 255, 255, 1]);
    for (const bad of ["red", "none", "", "12px", "var(--z-accent)", "hsl(0 0% 0%)", null, undefined, 0])
      assert.equal(parseColor(bad), null, String(bad));
  });
  test("color-mix(in srgb): porcentajes explícitos, omitidos y uno solo", () => {
    nearColor(parseColor("color-mix(in srgb, white 30%, black)"), [76.5, 76.5, 76.5, 1]);
    nearColor(parseColor("color-mix(in srgb, white, black)"), [127.5, 127.5, 127.5, 1]);
    nearColor(parseColor("color-mix(in srgb, white, black 25%)"), [191.25, 191.25, 191.25, 1]);
    nearColor(parseColor("color-mix(in srgb, #ff0000 50%, #0000ff 50%)"), [127.5, 0, 127.5, 1]);
  });
  test("color-mix: si suman menos de 100 % baja el alfa; si suman más, se normalizan", () => {
    nearColor(parseColor("color-mix(in srgb, white 20%, black 20%)"), [127.5, 127.5, 127.5, 0.4]);
    nearColor(parseColor("color-mix(in srgb, white 150%, black 50%)"), [191.25, 191.25, 191.25, 1]);
  });
  test("color-mix con transparente mezcla en alfa premultiplicado (no oscurece)", () => {
    nearColor(parseColor("color-mix(in srgb, #ffffff 40%, transparent)"), [255, 255, 255, 0.4]);
    nearColor(parseColor("color-mix(in srgb, transparent, transparent)"), [0, 0, 0, 0]);
  });
  test("color-mix anidado y con rgb() dentro (comas de segundo nivel)", () => {
    nearColor(parseColor("color-mix(in srgb, color-mix(in srgb, white, black) 50%, rgb(0, 0, 0))"), [63.75, 63.75, 63.75, 1]);
  });
  test("color-mix que no se puede leer: otro espacio, 0 %, un lado sin resolver", () => {
    for (const bad of [
      "color-mix(in oklch, white, black)",
      "color-mix(in srgb, white 0%, black 0%)",
      "color-mix(in srgb, var(--x), black)",
      "color-mix(in srgb, white)",
      "color-mix(white, black)",
    ])
      assert.equal(parseColor(bad), null, bad);
  });
  test("splitTop respeta los paréntesis", () => {
    assert.deepEqual(splitTop("a, f(b, c), d"), ["a", "f(b, c)", "d"]);
    assert.deepEqual(splitTop(""), [""]);
    assert.deepEqual(splitTop("a b / c", "/"), ["a b", "c"]);
  });
});

describe("composición y contraste", () => {
  const white = [255, 255, 255, 1];
  const black = [0, 0, 0, 1];
  test("over: opaco tapa, transparente deja ver, 50 % promedia", () => {
    assert.deepEqual(over([10, 20, 30, 1], white), [10, 20, 30, 1]);
    assert.deepEqual(over([10, 20, 30, 0], white), white);
    nearColor(over([0, 0, 0, 0.5], white), [127.5, 127.5, 127.5, 1]);
  });
  test("over: dos capas translúcidas acumulan alfa; dos transparentes no dividen por cero", () => {
    nearColor(over([255, 0, 0, 0.5], [0, 0, 255, 0.5]), [170, 0, 85, 0.75]);
    assert.deepEqual(over([9, 9, 9, 0], [7, 7, 7, 0]), [0, 0, 0, 0]);
  });
  test("flatten compone de abajo arriba", () => {
    nearColor(flatten([white, [0, 0, 0, 0.5], [255, 255, 255, 0.5]]), [191.25, 191.25, 191.25, 1]);
    assert.deepEqual(flatten([black]), black);
  });
  test("luminancia: extremos y coeficientes de WCAG", () => {
    assert.equal(luminance(black), 0);
    near(luminance(white), 1);
    near(luminance([255, 0, 0, 1]), 0.2126);
    near(luminance([0, 255, 0, 1]), 0.7152);
    near(luminance([0, 0, 255, 1]), 0.0722);
  });
  test("contraste: 21:1 negro/blanco, 1:1 consigo mismo, simétrico", () => {
    near(contrast(black, white), 21);
    near(contrast(white, black), 21);
    near(contrast([120, 130, 140, 1], [120, 130, 140, 1]), 1);
  });
  test("contraste: valores de referencia en el umbral AA", () => {
    // #767676 sobre blanco es el gris más claro que pasa 4.5:1; #777777 ya no llega.
    assert.ok(contrast(parseColor("#767676"), white) >= 4.5);
    assert.ok(contrast(parseColor("#777777"), white) < 4.5);
    near(contrast(parseColor("#767676"), white), 4.54, 0.01);
    // #949494 es el límite de 3:1 (1.4.11).
    assert.ok(contrast(parseColor("#949494"), white) >= 3);
    assert.ok(contrast(parseColor("#959595"), white) < 3);
  });
  test("toHex redondea y acota", () => {
    assert.equal(toHex([255, 127.5, 0, 1]), "#ff8000");
    assert.equal(toHex([-5, 300, 15.4, 1]), "#00ff0f");
  });
  test("canvasCandidates: color plano, paradas opacas y manchas sobre cada parada", () => {
    assert.deepEqual(canvasCandidates(black, undefined), [black]);
    assert.deepEqual(canvasCandidates(null, undefined), []);
    const list = canvasCandidates(
      black,
      "radial-gradient(circle at 10% 10%, rgba(255, 255, 255, 0.5), transparent 60%), linear-gradient(180deg, #000000 0%, #ffffff 100%)",
    );
    assert.equal(list.length, 5);
    nearColor(list.at(-1), [255, 255, 255, 1]);
    nearColor(list[3], [127.5, 127.5, 127.5, 1]);
  });
});

describe("schema.validate", () => {
  const schema = {
    type: "object",
    required: ["name"],
    additionalProperties: false,
    properties: {
      name: { type: "string", pattern: "^[a-z][a-z0-9-]*$", minLength: 1 },
      mode: { enum: ["dark", "light"] },
      size: { type: "number" },
      count: { type: "integer" },
      tags: { type: "array", items: { $ref: "#/$defs/tag" } },
      map: { type: "object", additionalProperties: { type: "string" } },
    },
    $defs: { tag: { type: "string", minLength: 1 } },
  };
  test("un valor válido no da errores", () => {
    assert.deepEqual(validate({ name: "dazlabs", mode: "dark", size: 1.5, count: 2, tags: ["a"], map: { k: "v" } }, schema), []);
  });
  test("informa de todos los problemas con su ruta", () => {
    const errors = validate(
      { name: "Mal Nombre", mode: "sepia", size: "1", count: 1.5, tags: ["", 3], map: { k: 1 }, extra: true },
      schema,
    );
    for (const expected of [
      /^name: .*no cumple/,
      /^mode: "sepia" no es uno de dark, light/,
      /^size: se esperaba number y hay string/,
      /^count: se esperaba integer y hay number/,
      /^tags\[0\]: cadena vacía/,
      /^tags\[1\]: se esperaba string y hay integer/,
      /^map\.k: se esperaba string/,
      /^extra: clave no admitida/,
    ]) {
      assert.ok(
        errors.some((e) => expected.test(e)),
        `falta ${expected} en:\n${errors.join("\n")}`,
      );
    }
    assert.equal(errors.length, 8);
  });
  test("falta un campo obligatorio; null y array no son object", () => {
    assert.deepEqual(validate({}, schema), ['(raíz): falta "name"']);
    assert.match(validate(null, schema)[0], /se esperaba object y hay null/);
    assert.match(validate([], schema)[0], /se esperaba object y hay array/);
  });
  test("un entero vale donde se pide number; un number con decimales no vale como integer", () => {
    assert.deepEqual(validate(3, { type: "number" }), []);
    assert.equal(validate(3.5, { type: "integer" }).length, 1);
    assert.deepEqual(validate("x", { type: ["string", "null"] }), []);
    assert.deepEqual(validate(null, { type: ["string", "null"] }), []);
  });
  test("una palabra clave que el validador no conoce es un error del esquema, no un pase silencioso", () => {
    assert.throws(() => validate(5, { type: "number", minimum: 10 }), /no admitida "minimum"/);
    assert.throws(() => validate("x", { $ref: "#/$defs/nope" }, { $defs: {} }), /\$ref sin destino/);
  });
  test("propertyNames: una clave con otra forma se rechaza con su ruta", () => {
    const names = { type: "object", propertyNames: { pattern: "^[a-z][a-z0-9-]*$" }, additionalProperties: { type: "string" } };
    assert.deepEqual(validate({ "red-500": "x" }, names), []);
    assert.deepEqual(validate({ "a: red; } b {": "x" }, names), ["a: red; } b {: nombre no válido"]);
  });
  test("una marca no puede cerrar la declaración, pedir un archivo ni dejar un paréntesis abierto", () => {
    const real = JSON.parse(readFileSync(new URL("../../tokens/schema/brand.schema.json", import.meta.url), "utf8"));
    const value = (v) => validate(v, { $ref: "#/$defs/value" }, real);
    for (const v of [
      "{p.red-500}",
      "color-mix(in srgb, {accent} 40%, transparent)",
      "0 1px 2px rgba(0, 0, 0, 0.4)",
      "1 / 3",
      "calc((1px + 2px) * 2)",
    ])
      assert.deepEqual(value(v), [], v);
    for (const v of ["red; } a { b: c", "\\75rl(x)", "url(x)", "image-set(x 1x)", "calc-url(x)", "red /* x", "a\nb", ""])
      assert.equal(value(v).length, 1, v);
    const font = (v) => validate(v, { $ref: "#/$defs/fontStack" }, real);
    assert.deepEqual(font('"Acme Sans", Segoe UI, -apple-system, sans-serif'), []);
    assert.equal(font('"x"; } a {').length, 1);
    assert.deepEqual(unbalanced({ a: "calc((1px))", b: { c: "calc(1px", d: "1px)(" }, n: 3 }), [
      'b.c: paréntesis sin pareja en "calc(1px"',
      'b.d: paréntesis sin pareja en "1px)("',
    ]);
  });
  test("los esquemas reales aceptan las marcas reales", () => {
    const brandSchema = JSON.parse(readFileSync(join(tokensDir, "schema/brand.schema.json"), "utf8"));
    for (const brand of loadAll().brands) assert.deepEqual(validate(brand, brandSchema), [], brand.name);
    assert.notDeepEqual(validate({ name: "x" }, brandSchema), []);
  });
});

describe("pairs.parseRules", () => {
  test("reglas simples, anidadas en @media y comentarios", () => {
    const rules = parseRules(
      "/* c { color: red } */\n.a, .b { color: var(--z-fg); background: url('a;b{}.png') }\n@media (min-width: 1px) { .c { color: x } }",
      "f.css",
    );
    assert.deepEqual(
      rules.map((r) => r.selector),
      [".a, .b", ".c"],
    );
    assert.equal(rules[0].decls.get("color"), "var(--z-fg)");
    assert.equal(rules[0].decls.get("background"), "url('a;b{}.png')");
    assert.deepEqual(rules[1].at, ["@media (min-width: 1px)"]);
    assert.equal(rules[1].file, "f.css");
  });
  test("@keyframes y @font-face se saltan; la última declaración sin ; cuenta", () => {
    const rules = parseRules("@keyframes spin { from { color: a } to { color: b } }\n@font-face { font-family: X }\n.d { color: y }");
    assert.deepEqual(
      rules.map((r) => r.selector),
      [".d"],
    );
    assert.equal(rules[0].decls.get("color"), "y");
  });
  test("CSS vacío o truncado no lanza", () => {
    assert.deepEqual(parseRules(""), []);
    assert.doesNotThrow(() => parseRules(".a { color: x"));
  });
});

describe("resolución de referencias (expandToken)", () => {
  const { brands } = loadAll();
  const real = brands[0];
  const fake = (themes) => ({
    name: "t",
    primitives: { blue: "#0000ff" },
    fonts: { sans: "S", mono: "M" },
    themes: { dark: themes, light: themes },
  });
  test("todos los tokens obligatorios de cada marca y tema se resuelven sin referencias pendientes", () => {
    const { base } = loadAll();
    for (const brand of brands)
      for (const theme of ["dark", "light"])
        for (const name of base.required) {
          const value = expandToken(name, brand, theme);
          assert.ok(value !== null, `${brand.name}/${theme}: ${name}`);
          assert.doesNotMatch(value, /\{[a-z0-9.-]+\}/i, `${brand.name}/${theme}: ${name} = ${value}`);
        }
  });
  test("referencias a primitivos y en cadena", () => {
    const brand = fake({ a: "{b}", b: "1px solid {p.blue}" });
    assert.equal(expandToken("a", brand, "dark"), "1px solid #0000ff");
  });
  test("un token que no existe es null; una referencia rota se deja a la vista", () => {
    assert.equal(expandToken("no-existe-este-token", real, "dark"), null);
    const brand = fake({ a: "{no-existe-este-token} {p.nope}" });
    assert.equal(expandToken("a", brand, "dark"), "{no-existe-este-token} {p.nope}");
  });
  test("un ciclo lanza un error que nombra el camino", () => {
    assert.throws(() => expandToken("a", fake({ a: "{b}", b: "{c}", c: "{a}" }), "dark"), /referencia circular: a → b → c → a/);
    assert.throws(() => expandToken("a", fake({ a: "x {a}" }), "dark"), /referencia circular: a → a/);
  });
  test("font-display cae en la fuente sans si la marca no la define", () => {
    assert.equal(expandToken("font-display", fake({}), "dark"), "S");
    assert.equal(expandToken("font-mono", fake({}), "dark"), "M");
  });
});

describe("generación (build)", () => {
  test("dos ejecuciones producen exactamente los mismos archivos", () => {
    const [a, b] = [build(), build()];
    assert.deepEqual(Object.keys(a), Object.keys(b));
    for (const file of Object.keys(a)) assert.equal(a[file], b[file], file);
  });
  test("lo generado coincide byte a byte con tokens/dist y usa LF", () => {
    for (const [file, content] of Object.entries(build())) {
      assert.ok(existsSync(join(tokensDir, file)), `${file} no existe: ejecuta pnpm tokens`);
      assert.equal(readFileSync(join(tokensDir, file), "utf8"), content, `tokens/${file} está desactualizado: ejecuta pnpm tokens`);
      assert.doesNotMatch(content, /\r/, file);
    }
  });
  test("tokens.css declara los dos temas y no deja referencias sin resolver", () => {
    const css = build()["dist/tokens.css"];
    assert.match(css, /:root\[data-theme="light"\]/);
    assert.match(css, /color-scheme: dark/);
    assert.doesNotMatch(css, /\{[a-z0-9.-]+\}\s*;/i);
    assert.doesNotMatch(css, /undefined|\[object Object\]|NaN/);
  });
  test("las fuentes copiadas en tokens/dist son las de @fontsource-variable, byte a byte", () => {
    build();
    assert.ok(Object.keys(assets).length > 0);
    for (const [file, from] of Object.entries(assets)) {
      assert.ok(existsSync(join(tokensDir, file)), `${file} no existe: ejecuta pnpm tokens`);
      assert.ok(readFileSync(join(tokensDir, file)).equals(readFileSync(from)), `tokens/${file} está desactualizado: ejecuta pnpm tokens`);
    }
    for (const b of loadAll().brands) assert.ok(`dist/fonts/${b.name}.css` in build(), b.name);
  });
  test("tokens.json es JSON válido con todas las marcas", () => {
    const json = JSON.parse(build()["dist/tokens.json"]);
    assert.deepEqual(
      Object.keys(json.brands).sort(),
      loadAll()
        .brands.map((b) => b.name)
        .sort(),
    );
    assert.ok(json.brands[json.defaultBrand], "la marca por defecto existe");
  });
  test("el script --check pasa con dist/ al día", () => {
    const r = spawnSync(process.execPath, ["src/build.mjs", "--check"], {
      cwd: tokensDir,
      encoding: "utf8",
      env: { ...process.env, ZUIX_COMPAT_OFFLINE: "1" },
    });
    assert.equal(r.status, 0, r.stderr || r.stdout);
  });
});

describe("acentos con nombre (accents y data-accent)", () => {
  const { brands } = loadAll();
  // Marca de prueba: una marca real con acentos inventados para la prueba (no son los de ninguna aplicación).
  const withAccents = (name, accents) => ({ ...structuredClone(brands.find((b) => b.name === name)), accents });
  const green = { dark: "#22C55E", light: "#15803D", solid: { dark: "#15803D" } };

  test("las marcas publicadas resuelven sus acentos sin problemas", () => {
    for (const brand of brands) assert.deepEqual(resolveAccents(brand).problems, [], brand.name);
  });
  test("un acento que cumple: redeclara la familia del acento y lo que depende de ella, nada más", () => {
    const { accents, problems } = resolveAccents(withAccents("zuccadev", { app: green }));
    assert.deepEqual(problems, []);
    assert.equal(accents.length, 1);
    const { tokens, variants } = accents[0];
    for (const name of ["accent", "accent-hover", "accent-solid", "accent-solid-hover", "accent-text", "accent-soft", "accent-ring"])
      assert.ok(tokens.includes(name), name);
    for (const name of [
      "fg-on-accent",
      "focus-ring",
      "button-primary-bg",
      "button-primary-fg",
      "button-tonal-fg",
      "card-hue",
      "card-tinted-bg",
    ])
      assert.ok(tokens.includes(name), name);
    for (const name of ["fg", "canvas", "surface", "success", "danger-solid", "control-border", "radius-md"])
      assert.ok(!tokens.includes(name), name);
    assert.equal(expandToken("accent", variants.dark, "dark"), "#22C55E");
    assert.equal(expandToken("accent-solid", variants.dark, "dark"), "#15803D");
    assert.equal(expandToken("accent", variants.light, "light"), "#15803D");
  });
  test("el CSS va en el propio elemento y en un descendiente, en los dos temas y con el tema del sistema", () => {
    const css = accentBlocks(withAccents("zuccadev", { app: green }), [":root"]);
    for (const sel of [
      ':root[data-accent="app"]',
      ':root [data-accent="app"]',
      ':root[data-theme="light"][data-accent="app"]',
      ':root[data-theme="light"] [data-accent="app"]',
      ':root:not([data-theme])[data-accent="app"]',
      ':root:not([data-theme]) [data-accent="app"]',
    ])
      assert.ok(css.includes(sel), sel);
    assert.match(css, /@media \(prefers-color-scheme: light\)/);
    assert.match(css, /--z-accent: #22C55E;/);
    assert.match(css, /--z-button-primary-bg: var\(--z-accent-solid\);/);
    assert.match(css, /--z-focus-ring: 0 0 0 2px var\(--z-canvas\), 0 0 0 4px var\(--z-accent-ring\);/);
    assert.doesNotMatch(css, /\{[a-z0-9.-]+\}\s*;|undefined|NaN/i);
    assert.doesNotMatch(css, /--z-(fg|canvas|surface|success):/);
  });
  test("con varias raíces (la marca por defecto en tokens.css) cada una lleva sus selectores", () => {
    const css = accentBlocks(withAccents("zuccadev", { app: green }), [":root:not([data-brand])", ':root[data-brand="zuccadev"]']);
    assert.ok(css.includes(':root:not([data-brand]) [data-accent="app"]'));
    assert.ok(css.includes(':root[data-brand="zuccadev"][data-theme="light"] [data-accent="app"]'));
  });
  test("un valor fijo de la marca para la familia del acento no se hereda: se deriva del acento con nombre", () => {
    // dazlabs fija accent-solid a un primitivo en el tema oscuro; zenith, accent-hover.
    const daz = resolveAccents(withAccents("dazlabs", { app: green })).accents[0];
    assert.equal(expandToken("accent-solid", daz.variants.dark, "dark"), "#15803D");
    const zen = resolveAccents(withAccents("zenith", { app: { ...green, solid: { dark: "#15803D" } } }));
    assert.match(expandToken("accent-hover", zen.accents[0].variants.dark, "dark"), /^color-mix\(in srgb, #22C55E 86%, white\)$/);
    // La fórmula de la marca para accent-text sí se conserva (dazlabs: 54 % con fg en oscuro).
    assert.match(expandToken("accent-text", daz.variants.dark, "dark"), /#22C55E 54%/);
  });
  test("un acento que no llega al contraste da un error claro con el tema y los pares", () => {
    const { problems } = resolveAccents(withAccents("zuccadev", { app: { dark: "#22C55E", light: "#15803D" } }));
    assert.equal(problems.length, 1);
    assert.match(problems[0], /acento "app", tema dark: \d+ pares no llegan a su mínimo/);
    assert.match(problems[0], /fg-on-accent sobre accent-solid: \d\.\d\d \(mín\. 4\.5\)/);
    assert.match(problems[0], /declara "solid" o "text"/);
  });
  test("solid y text sustituyen a los derivados", () => {
    const { accents, problems } = resolveAccents(
      withAccents("zuccadev", { app: { ...green, text: { dark: "#5EE38E", light: "#14532D" } } }),
    );
    assert.deepEqual(problems, []);
    assert.equal(expandToken("accent-text", accents[0].variants.dark, "dark"), "#5EE38E");
    assert.equal(expandToken("accent-ring", accents[0].variants.light, "light"), "#14532D");
  });
  test("un nombre inválido o un color que no se lee son errores", () => {
    assert.match(resolveAccents(withAccents("zuccadev", { App: green })).problems[0], /el nombre debe cumplir/);
    const bad = resolveAccents(withAccents("zuccadev", { app: { dark: "verde", light: "#15803D", solid: { light: "{p.no-existe}" } } }));
    assert.deepEqual(bad.accents, []);
    assert.match(bad.problems[0], /acento "app", tema dark: "verde" no es un color que el build sepa leer/);
    assert.match(bad.problems[1], /acento "app"\.solid, tema light: "\{p\.no-existe\}" no es un color/);
    // Un primitivo de la marca sí vale.
    assert.deepEqual(resolveAccents(withAccents("zuccadev", { app: { ...green, light: "{p.cyan-700}" } })).problems, []);
  });
  test("el esquema de marca admite accents y rechaza claves de más", () => {
    const schema = JSON.parse(readFileSync(join(tokensDir, "schema/brand.schema.json"), "utf8"));
    assert.deepEqual(validate(withAccents("zuccadev", { app: green }), schema), []);
    const errors = validate(withAccents("zuccadev", { app: { dark: "#000", hover: { dark: "#111" } } }), schema);
    assert.ok(errors.some((e) => /accents\.app: falta "light"/.test(e)));
    assert.ok(errors.some((e) => /accents\.app\.hover: clave no admitida/.test(e)));
  });
});

describe("fuentes por marca (fonts/<marca>.css)", () => {
  const { brands } = loadAll();
  const modules = join(tokensDir, "node_modules");
  test("nombre del paquete y primera familia de una pila", () => {
    assert.equal(fontSlug("Geist Mono Variable"), "geist-mono");
    assert.equal(fontSlug("DM Sans"), "dm-sans");
    assert.equal(fontSlug("  Geist \t Mono  Variable "), "geist-mono");
    // Con la expresión de antes, este nombre tardaba más de un minuto.
    const start = process.cpuUsage();
    assert.equal(fontSlug(`a${"\t".repeat(400_000)}b`), "a-b");
    assert.ok(process.cpuUsage(start).user < 2_000_000);
    assert.equal(firstFamily('"Plus Jakarta Sans Variable", "Inter Variable", system-ui'), "Plus Jakarta Sans Variable");
    assert.equal(firstFamily("system-ui, sans-serif"), "system-ui");
  });
  test("cada marca trae @font-face de latin y latin-ext con el nombre de familia que usan sus tokens", () => {
    for (const brand of brands) {
      const fonts = brandFonts(brand, modules);
      assert.deepEqual(fonts.missing, [], brand.name);
      const families = new Set(["sans", "display", "mono"].map((r) => firstFamily(brand.fonts[r] ?? brand.fonts.sans)));
      assert.deepEqual(new Set(fonts.included.map((f) => f.family)), families, brand.name);
      const faces = [...fonts.css.matchAll(/@font-face \{[^}]*\}/g)].map((m) => m[0]);
      assert.equal(faces.length, families.size * 2, brand.name);
      for (const face of faces) {
        assert.match(face, /font-display: swap;/);
        assert.match(face, /unicode-range: U\+/);
        assert.match(face, /src: url\("\.\/files\/[a-z0-9-]+-wght-normal\.woff2"\) format\("woff2"\);/);
        assert.ok(families.has(/font-family: "([^"]+)";/.exec(face)[1]), face);
      }
      for (const [to, from] of Object.entries(fonts.assets)) {
        assert.ok(existsSync(from), from);
        assert.match(to, /^dist\/fonts\/(files\/[a-z0-9-]+\.woff2|licenses\/[a-z0-9-]+\.txt)$/);
      }
      for (const f of fonts.included)
        assert.match(readFileSync(fonts.assets[`dist/fonts/licenses/${f.slug}.txt`], "utf8"), /SIL Open Font License/);
    }
  });
  test("dazlabs: DM Sans en texto y titulares, JetBrains Mono en el código", () => {
    const fonts = brandFonts(
      brands.find((b) => b.name === "dazlabs"),
      modules,
    );
    assert.deepEqual(
      fonts.included.map((f) => [f.family, f.roles]),
      [
        ["DM Sans", ["texto", "titulares"]],
        ["JetBrains Mono", ["código"]],
      ],
    );
  });
  test("una familia sin paquete @fontsource-variable no entra y se lista", () => {
    const fonts = brandFonts({ name: "x", fonts: { sans: '"Nope Sans", sans-serif', mono: "ui-monospace" } }, modules);
    assert.deepEqual(fonts.missing, ["Nope Sans", "ui-monospace"]);
    assert.doesNotMatch(fonts.css, /@font-face/);
    assert.match(fonts.css, /Sin archivo en @fontsource-variable: Nope Sans, ui-monospace/);
  });
  test("fontFaces: null si falta el paquete, la hoja o un subconjunto", () => {
    assert.equal(fontFaces(join(modules, "@fontsource-variable", "no-existe"), "no-existe"), null);
    const dir = mkdtempSync(join(tmpdir(), "zuix-fonts-"));
    try {
      writeFileSync(join(dir, "wght.css"), "/* f-latin-wght-normal */\n@font-face { font-weight: 100 900; unicode-range: U+0000-00FF; }\n");
      assert.equal(fontFaces(dir, "f"), null);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("compat.mdCode (código en una celda de tabla Markdown)", () => {
  test("un valor corriente va entre acentos graves, en una línea", () => {
    assert.equal(mdCode("--ui-accent"), "`--ui-accent`");
    assert.equal(mdCode("rgba(0, 0, 0, .5)"), "`rgba(0, 0, 0, .5)`");
    assert.equal(mdCode("a\n  b"), "`a b`");
    assert.equal(mdCode(12), "`12`");
  });
  test("barra vertical, barra invertida o acento grave: <code> con entidades, sin nada que parta la celda", () => {
    assert.equal(mdCode("a|b"), "<code>a&#124;b</code>");
    assert.equal(mdCode("a\\|b"), "<code>a&#92;&#124;b</code>");
    assert.equal(mdCode("a`b"), "<code>a&#96;b</code>");
    assert.equal(mdCode("ñ 1 *x* <b> & | \\"), "<code>ñ 1 &#42;x&#42; &#60;b&#62; &#38; &#124; &#92;</code>");
    for (const hostile of ["|", "\\|", "\\\\|", "`|`", "</code>|<script>", "a\n|b"])
      assert.doesNotMatch(mdCode(hostile).replace(/^<code>|<\/code>$/g, ""), /[|`\\<>\n*_]/, hostile);
  });
});

describe("compat.scan (inventario de un proyecto externo)", () => {
  const spec = { source: { env: "A5_TEST_COMPAT_ROOT", sheets: ["app.css"], scan: ["src", "app.css"] } };
  const project = (files) => {
    const dir = mkdtempSync(join(tmpdir(), "zuix-compat-"));
    for (const [name, text] of Object.entries(files)) {
      mkdirSync(join(dir, name, ".."), { recursive: true });
      writeFileSync(join(dir, name), text);
    }
    return dir;
  };
  const withRoot = (dir, fn) => {
    const before = { root: process.env.A5_TEST_COMPAT_ROOT, offline: process.env.ZUIX_COMPAT_OFFLINE };
    delete process.env.ZUIX_COMPAT_OFFLINE;
    if (dir === undefined) delete process.env.A5_TEST_COMPAT_ROOT;
    else process.env.A5_TEST_COMPAT_ROOT = dir;
    try {
      return fn();
    } finally {
      if (before.root === undefined) delete process.env.A5_TEST_COMPAT_ROOT;
      else process.env.A5_TEST_COMPAT_ROOT = before.root;
      if (before.offline !== undefined) process.env.ZUIX_COMPAT_OFFLINE = before.offline;
      if (dir) rmSync(dir, { recursive: true, force: true });
    }
  };
  test("sin la variable de entorno o en modo sin conexión devuelve null (se usa la instantánea)", () => {
    assert.equal(
      withRoot(undefined, () => scan(spec)),
      null,
    );
    const dir = project({ "app.css": ":root { --a: 1px; }" });
    process.env.ZUIX_COMPAT_OFFLINE = "1";
    try {
      process.env.A5_TEST_COMPAT_ROOT = dir;
      assert.equal(scan(spec), null);
    } finally {
      delete process.env.ZUIX_COMPAT_OFFLINE;
      delete process.env.A5_TEST_COMPAT_ROOT;
      rmSync(dir, { recursive: true, force: true });
    }
  });
  test("si falta una hoja declarada, el error dice cuál", () => {
    const dir = project({ "src/a.ts": "" });
    assert.throws(() => withRoot(dir, () => scan(spec)), /no contiene app\.css/);
  });
  test("lee las fuentes sin modificarlas y devuelve un inventario serializable", () => {
    const files = {
      "app.css": '/* --ghost: 1px; */\n:root { --bg: #000; --pad: 4px; }\n[data-theme="light"] { --bg: #fff; }\n',
      "src/a.tsx": "const s = { color: 'var(--bg)' };\n// var(--pad)\nconst c = \"bg-(--pad)\";\n",
      "src/node_modules/x/i.js": "var(--bg) var(--bg)",
      "src/notes.txt": "var(--pad)",
    };
    const dir = project(files);
    const before = Object.fromEntries(Object.keys(files).map((f) => [f, readFileSync(join(dir, f), "utf8")]));
    const inv = withRoot(null, () => {
      process.env.A5_TEST_COMPAT_ROOT = dir;
      const result = scan(spec);
      for (const [f, text] of Object.entries(before)) assert.equal(readFileSync(join(dir, f), "utf8"), text, f);
      return result;
    });
    rmSync(dir, { recursive: true, force: true });
    assert.ok(inv && typeof inv === "object");
    assert.deepEqual(JSON.parse(JSON.stringify(inv)), inv);
    const text = JSON.stringify(inv);
    assert.match(text, /--bg/);
    assert.match(text, /--pad/);
    assert.doesNotMatch(text, /--ghost/, "lo comentado no se declara");
    assert.doesNotMatch(text, new RegExp(dir.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), "sin rutas absolutas de la máquina");
  });
});

describe("estilos visuales (data-skin)", () => {
  const css = build()["dist/skins.css"];
  const names = Object.keys(JSON.parse(readFileSync(new URL("../../tokens/src/skins.json", import.meta.url), "utf8")).skins);
  test("cada estilo tiene su bloque (glass es el de partida: le basta el común)", () => {
    assert.equal(names.length, 13);
    for (const name of names) assert.ok(name === "glass" || css.includes(`[data-skin="${name}"]`), name);
  });
  test("un estilo dentro de otro parte de cero: lo que cambia cualquiera se repone en el bloque común", () => {
    const common = css.slice(css.indexOf("[data-skin]:not("), css.indexOf("}", css.indexOf("[data-skin]:not(")));
    const own = css.slice(css.indexOf('[data-skin="')).match(/--z-[a-z0-9-]+(?=:)/g);
    for (const token of new Set(own)) assert.ok(common.includes(`${token}:`), token);
  });
});
