#!/usr/bin/env node
// Empaqueta el editor en dist/: el comando (cli.mjs) y las dos páginas que sirve, la del editor y la del lienzo.
// El lienzo es un script clásico (IIFE): va en un iframe con origen opaco y un módulo pediría CORS.
import { cpSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { compileBrand } from "@zuccadev-labs/zuix-tokens/brand";

const here = dirname(fileURLToPath(import.meta.url));
const src = (file) => join(here, "src", file);
const dist = join(here, "dist");
rmSync(dist, { recursive: true, force: true });

// La marca del editor (brand.json) no es una de zuix: se compila aquí, como haría cualquier proyecto. En el lienzo la
// página lleva la suya, así que ahí solo la reciben las piezas del editor.
const brand = compileBrand(JSON.parse(readFileSync(join(here, "brand.json"), "utf8")));
if (!brand.css) {
  process.stderr.write(`✗ editor/brand.json\n${brand.problems.map((p) => `  ${p.path}: ${p.message}`).join("\n")}\n`);
  process.exit(1);
}
const dark = [...brand.css.matchAll(/^:root(?:,\n:root\[data-theme="dark"\])? \{([^}]*)\}/gm)].map((rule) => rule[1]).join("");
const sheets = { "editor-brand.css": brand.css, "editor-marks.css": `.ze-layer {${dark}}` };
const brandSheets = {
  name: "editor-brand",
  setup(b) {
    b.onResolve({ filter: /^virtual:editor-(brand|marks)\.css$/ }, ({ path }) => ({ path: path.slice(8), namespace: "brand" }));
    b.onLoad({ filter: /.*/, namespace: "brand" }, ({ path }) => ({ contents: sheets[path], loader: "css" }));
  },
};

const common = { bundle: true, minify: true, legalComments: "none", logLevel: "warning", outdir: dist };
await Promise.all([
  build({ ...common, entryPoints: [src("cli.ts")], platform: "node", format: "esm", target: "node22", outExtension: { ".js": ".mjs" } }),
  build({
    ...common,
    entryPoints: [src("ui/editor.tsx"), src("ui/canvas.ts")],
    format: "iife",
    target: "es2022",
    jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"' },
    loader: { ".woff2": "file" },
    plugins: [brandSheets],
  }),
]);
for (const page of ["editor.html", "canvas.html"]) cpSync(src(`ui/${page}`), join(dist, page));
process.stdout.write("✓ editor/dist: cli.mjs, editor y lienzo\n");
