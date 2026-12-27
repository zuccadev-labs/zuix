// Marca propia desde fuera: compileBrand (tokens/src/brand.mjs) y el comando zuix-brand (tokens/src/cli.mjs).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileBrand } from "../../tokens/src/brand.mjs";
import { gradientProblem } from "../../tokens/src/color.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const zenith = JSON.parse(readFileSync(join(root, "tokens/brands/zenith.json"), "utf8"));
/** Marca de fuera válida, con los cambios que haga `edit`. */
function acme(edit = () => {}) {
  const brand = { ...structuredClone(zenith), name: "acme", label: "Acme" };
  edit(brand);
  return brand;
}
const codes = (brand) => {
  const r = compileBrand(brand);
  assert.equal(r.css, null);
  assert.ok(r.problems.length);
  return [...new Set(r.problems.map((p) => p.code))];
};

describe("compileBrand", () => {
  test("las marcas de la suite dan los mismos tokens que su hoja publicada", () => {
    for (const name of ["dazlabs", "zenith", "zuccadev", "zutool"]) {
      const { css, problems, contrast } = compileBrand(JSON.parse(readFileSync(join(root, `tokens/brands/${name}.json`), "utf8")));
      assert.deepEqual(problems, []);
      assert.ok(contrast.checked > 300, `solo ${contrast.checked} medidas`);
      const body = (text) => text.slice(text.indexOf(": primitivos"));
      assert.equal(body(css), body(readFileSync(join(root, `tokens/dist/brands/${name}.css`), "utf8")), name);
    }
  });

  test("da las familias que hay que cargar y no toca la marca que recibe", () => {
    const brand = acme();
    const before = structuredClone(brand);
    assert.deepEqual(compileBrand(brand).families, ["Geist Variable", "Geist Mono Variable"]);
    assert.deepEqual(brand, before);
  });

  test("un dato que no es una marca da problemas, no una excepción", () => {
    for (const bad of [null, undefined, 3, "x", [], {}, { name: "acme" }, { ...acme(), themes: null }])
      assert.deepEqual(codes(bad), ["schema"]);
  });

  test("rechaza lo que cerraría la declaración, cargaría un archivo o usaría un nombre heredado", () => {
    for (const value of ["red; } body { color: red", "url(https://x.test/a)", "\\75rl(//x.test)", "image-set('//x.test')", "/* x"])
      assert.deepEqual(codes(acme((b) => (b.themes.dark.surface = value))), ["schema"], value);
    assert.deepEqual(codes(acme((b) => (b.label = "x */ body{}"))), ["schema"]);
    assert.deepEqual(codes(JSON.parse(JSON.stringify(acme()).replace('"primitives"', '"constructor":{},"primitives"'))), ["schema"]);
    assert.deepEqual(codes(acme((b) => (b.themes.dark.surface = "{p.constructor}"))), ["reference"]);
    assert.deepEqual(codes(acme((b) => (b.themes.dark.surface = "{constructor}"))), ["reference"]);
  });

  test("obligatorios, referencias y ciclos llevan su ruta", () => {
    const missing = compileBrand(acme((b) => delete b.themes.light.line)).problems;
    assert.equal(missing[0].path, "themes.light");
    assert.match(missing[0].message, /line/);
    const [ref] = compileBrand(acme((b) => (b.themes.dark.line = "{no-existe}"))).problems;
    assert.deepEqual([ref.code, ref.path, ref.theme], ["reference", "themes.dark.line", "dark"]);
    assert.ok(codes(acme((b) => Object.assign(b.themes.dark, { line: "{line-strong}", "line-strong": "{line}" }))).includes("reference"));
  });

  test("lo que no se puede medir es un error, no una medida que se salta", () => {
    const [p, ...more] = compileBrand(acme((b) => (b.themes.dark.fg = "oklch(1 0 0)"))).problems;
    assert.equal(more.length, 0, "solo el origen, no lo que se deriva de él");
    assert.deepEqual([p.code, p.path], ["color", "themes.dark.fg"]);
    const stop = "linear-gradient(160deg, hsl(0 0% 100%) 0%, #12141C 100%)";
    assert.deepEqual(codes(acme((b) => (b.themes.dark["canvas-gradient"] = stop))), ["color"]);
    assert.deepEqual(codes(acme((b) => (b.accents = { app: { dark: "hsl(0 0% 50%)", light: "#15803D" } }))), ["color"]);
  });

  test("sin contraste no hay hoja: el problema trae el par, el tema y la medida", () => {
    const { css, problems, contrast } = compileBrand(acme((b) => (b.themes.light["fg-subtle"] = "#CCCCCC")));
    assert.equal(css, null);
    assert.ok(contrast.failures.length);
    for (const p of problems) {
      assert.deepEqual([p.code, p.path, p.theme], ["contrast", "themes.light", "light"]);
      assert.ok(p.ratio < p.min && p.message.includes(p.what));
    }
  });

  test("los acentos con nombre se miden, y ganan al paraguas por orden", () => {
    const good = { dark: "#22C55E", light: "#15803D", solid: { dark: "#15803D" } };
    const withAccent = (app) => ({
      ...JSON.parse(readFileSync(join(root, "tokens/brands/zuccadev.json"), "utf8")),
      name: "acme",
      accents: { app },
    });
    const { css } = compileBrand(withAccent(good));
    assert.match(css, /:root:not\(\[data-brand\]\)\[data-accent="app"\]/);
    const [p] = compileBrand(withAccent({ dark: "#22C55E", light: "#15803D" })).problems;
    assert.deepEqual([p.code, p.accent, p.theme], ["contrast", "app", "dark"]);
    assert.ok(p.ratio < p.min);
  });

  test("dos marcas con el mismo nombre no comparten medidas", () => {
    assert.ok(compileBrand(acme()).css);
    assert.equal(compileBrand(acme((b) => (b.themes.dark.fg = "#333333"))).css, null);
    assert.ok(compileBrand(acme()).css);
  });
});

test("gradientProblem: qué fondos se pueden medir", () => {
  for (const ok of [
    null,
    "none",
    "linear-gradient(#fff, #000)",
    "linear-gradient(to right, #fff 0%, #000 100%)",
    "radial-gradient(900px 520px at 10% 10%, rgba(1, 2, 3, 0.4), transparent 60%)",
    "radial-gradient(circle at 10% 10%, white, transparent 60%), linear-gradient(1turn, #fff, #000)",
  ])
    assert.equal(gradientProblem(ok), null, ok);
  for (const bad of [
    "#fff",
    "conic-gradient(#fff, #000)",
    "linear-gradient(red, #000)",
    "linear-gradient(#fff 10px, #000)",
    "linear-gradient(90deg, #fff)",
    "linear-gradient(rgba(0, 0, 0, 0.5), #000)",
  ])
    assert.equal(typeof gradientProblem(bad), "string", bad);
});

describe("zuix-brand", () => {
  const dir = mkdtempSync(join(tmpdir(), "zuix-brand-"));
  after(() => rmSync(dir, { recursive: true, force: true }));
  const woff2 = join(root, "tokens/dist/fonts/files/geist-latin-wght-normal.woff2");
  /** Carpeta con acme.json y su fuente, y una función que ejecuta el comando en ella. */
  function project(name, edit) {
    const home = join(dir, name);
    mkdirSync(join(home, "fonts"), { recursive: true });
    copyFileSync(woff2, join(home, "fonts/acme-sans.woff2"));
    const save = (change) => writeFileSync(join(home, "acme.json"), JSON.stringify(acme(change)));
    save(edit);
    const run = (...args) => {
      const r = spawnSync(process.execPath, [join(root, "tokens/src/cli.mjs"), ...args], { cwd: home, encoding: "utf8" });
      return { code: r.status, out: r.stdout, err: r.stderr };
    };
    const list = () => readdirSync(home).sort();
    return { home, run, save, list };
  }
  const ownFont =
    (src = "./fonts/acme-sans.woff2") =>
    (b) => {
      b.fonts = {
        sans: '"Acme Sans", system-ui, sans-serif',
        mono: "ui-monospace, monospace",
        faces: [{ family: "Acme Sans", src, weight: "100 900" }],
      };
    };

  test("escribe la hoja con la fuente propia, y --check avisa cuando deja de estar al día", () => {
    const p = project("propia", ownFont());
    assert.equal(p.run("acme.json", "--out", "out", "--check").code, 1);
    assert.deepEqual(p.list(), ["acme.json", "fonts"], "--check no escribe");
    assert.equal(p.run("acme.json", "--out", "out").code, 0);
    const css = readFileSync(join(p.home, "out/acme.css"), "utf8");
    assert.match(css, /font-family: "Acme Sans";[\s\S]+font-weight: 100 900;[\s\S]+url\("\.\/fonts\/acme-sans\.woff2"\)/);
    assert.ok(readFileSync(join(p.home, "out/fonts/acme-sans.woff2")).equals(readFileSync(woff2)));
    assert.equal(p.run("acme.json", "--out", "out", "--check").code, 0);
    p.save((b) => {
      ownFont()(b);
      b.label = "Otra";
    });
    const stale = p.run("acme.json", "--out", "out", "--check", "--json");
    assert.equal(stale.code, 1);
    assert.deepEqual(
      JSON.parse(stale.out).problems.map((x) => [x.code, x.path]),
      [["stale", "acme.css"]],
    );
  });

  test("las familias de zuix salen con su licencia; con --no-fonts, solo la hoja", () => {
    const p = project("serie");
    assert.equal(p.run("acme.json", "--out", "out").code, 0);
    assert.deepEqual(readdirSync(join(p.home, "out/fonts/licenses")).sort(), ["geist-mono.txt", "geist.txt"]);
    assert.equal(p.run("acme.json", "--out", "sola", "--no-fonts").code, 0);
    assert.deepEqual(readdirSync(join(p.home, "sola")), ["acme.css"]);
    assert.doesNotMatch(readFileSync(join(p.home, "sola/acme.css"), "utf8"), /@font-face/);
  });

  test("busca @fontsource-variable en el proyecto", () => {
    const p = project("fontsource", (b) => (b.fonts.sans = b.fonts.display = '"Rubik Variable", sans-serif'));
    const missing = p.run("acme.json", "--out", "out");
    assert.equal(missing.code, 1);
    assert.match(missing.err, /no hay archivo para "Rubik Variable".+@fontsource-variable\/rubik/);
    const pkg = join(p.home, "node_modules/@fontsource-variable/rubik");
    mkdirSync(join(pkg, "files"), { recursive: true });
    writeFileSync(join(pkg, "LICENSE"), "OFL");
    let css = "";
    for (const subset of ["latin", "latin-ext"]) {
      css += `/* rubik-${subset}-wght-normal */\n@font-face {\n  font-weight: 300 900;\n  unicode-range: U+0000-00FF;\n}\n`;
      copyFileSync(woff2, join(pkg, `files/rubik-${subset}-wght-normal.woff2`));
    }
    writeFileSync(join(pkg, "wght.css"), css);
    assert.equal(p.run("acme.json", "--out", "out").code, 0);
    assert.match(readFileSync(join(p.home, "out/acme.css"), "utf8"), /rubik-latin-wght-normal\.woff2/);
  });

  test("una fuente que sale de la carpeta, no es WOFF2 o no existe es un error y no escribe nada", () => {
    writeFileSync(join(dir, "fuera.woff2"), readFileSync(woff2));
    const p = project("malas", ownFont("./fonts/enlace.woff2"));
    symlinkSync(join(dir, "fuera.woff2"), join(p.home, "fonts/enlace.woff2"));
    writeFileSync(join(p.home, "fonts/falsa.woff2"), "no soy una fuente");
    const fails = (src, expected) => {
      p.save(ownFont(src));
      const r = p.run("acme.json", "--out", "out");
      assert.equal(r.code, 1, src);
      assert.match(r.err, expected);
      assert.ok(!p.list().includes("out"), src);
    };
    fails("./fonts/enlace.woff2", /sale de la carpeta/);
    fails("./fonts/falsa.woff2", /no es un archivo WOFF2/);
    fails("./fonts/nada.woff2", /no existe/);
    fails("../fuera.woff2", /fonts\.faces\[0\]\.src/);
    fails("https://x.test/a.woff2", /fonts\.faces\[0\]\.src/);
    fails("/etc/a.woff2", /fonts\.faces\[0\]\.src/);
  });

  test("uso incorrecto sale con 2 y un archivo ilegible con 1", () => {
    const p = project("uso");
    assert.equal(p.run("acme.json").code, 2);
    assert.equal(p.run("--out", "x").code, 2);
    assert.equal(p.run("acme.json", "--out", "x", "--nada").code, 2);
    assert.equal(p.run("--help").code, 0);
    writeFileSync(join(p.home, "roto.json"), "{");
    const r = p.run("roto.json", "--out", "x", "--json");
    assert.equal(r.code, 1);
    assert.equal(JSON.parse(r.out).ok, false);
  });
});
