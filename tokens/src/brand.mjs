// Entrada `@zuccadev-labs/zuix-tokens/brand`: compila una marca propia fuera del monorepo. Sin disco ni red: vale en
// Node, en el navegador y en un worker. Copiar las fuentes es cosa del comando zuix-brand (src/cli.mjs).
import data from "../dist/brand-data.js";
import { createEngine } from "./engine.mjs";

const HEADER = `/* GENERADO por @zuccadev-labs/zuix-tokens ${data.version} (zuix-brand). No editar: cambia el archivo de marca y regenera. */\n`;
let engine = null;

/** CSS de una marca con sus tokens en `:root`. Con cualquier problema, `css` es null y `problems` dice cuál. */
export function compileBrand(brand) {
  engine ??= createEngine(data);
  const { css, families, problems, contrast } = engine.compile(brand, HEADER);
  return { css, families, problems, contrast: { checked: contrast.checked, failures: contrast.failures } };
}
