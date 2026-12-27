// Usos de color de las hojas de zui, zout y el tema del sitio. Lee el disco y solo sirve dentro del monorepo: lo que
// necesita quien compila una marca desde fuera va ya leído en dist/brand-data.js.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { extractUses, parseRules } from "./pairs.mjs";

/**
 * Hojas de los componentes y del tema del sitio de documentación, si el paquete de tokens (`root`) está dentro
 * del monorepo, y los usos de color que se leen de ellas. `isToken(nombre)` dice si un nombre es del contrato.
 */
export function loadUses(root, isToken) {
  const sheets = [];
  for (const [pkg, dir] of [
    ["zui", "zui/src/styles"],
    ["zout", "zout/src/styles"],
    ["zudocs", "zudocs/src/css"],
  ]) {
    const abs = join(root, "..", dir);
    if (!existsSync(abs)) continue;
    for (const f of readdirSync(abs)
      .filter((f) => f.endsWith(".css"))
      .sort())
      sheets.push({ pkg, file: `${dir}/${f}`, css: readFileSync(join(abs, f), "utf8") });
  }
  const rules = sheets.flatMap((s) => parseRules(s.css, s.file));
  return { sheets, uses: extractUses(rules, isToken) };
}
