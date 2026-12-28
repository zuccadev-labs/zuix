#!/usr/bin/env node
// Empaqueta el editor en dist/: el comando (cli.mjs) y las dos páginas que sirve, la del editor y la del lienzo.
// El lienzo es un script clásico (IIFE): va en un iframe con origen opaco y un módulo pediría CORS.
import { cpSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const here = dirname(fileURLToPath(import.meta.url));
const src = (file) => join(here, "src", file);
const dist = join(here, "dist");
rmSync(dist, { recursive: true, force: true });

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
  }),
]);
for (const page of ["editor.html", "canvas.html"]) cpSync(src(`ui/${page}`), join(dist, page));
process.stdout.write("✓ editor/dist: cli.mjs, editor y lienzo\n");
