// Familias tipográficas que pide una marca. Sin disco: lo usan src/fonts.mjs y src/engine.mjs.
import { splitTop } from "./color.mjs";

const ROLES = [
  ["sans", "texto"],
  ["display", "titulares"],
  ["mono", "código"],
];

/** Primera familia de una pila CSS, sin comillas. */
export const firstFamily = (stack) => splitTop(String(stack))[0].replace(/^["']|["']$/g, "");

/** Familias que la marca pide primero en cada pila: [{ family, roles (en palabras), keys (sans, display, mono) }]. */
export function brandFamilies(brand) {
  const byFamily = new Map();
  for (const [key, label] of ROLES) {
    const family = firstFamily(brand.fonts[key] ?? brand.fonts.sans);
    const entry = byFamily.get(family) ?? { family, roles: [], keys: [] };
    entry.roles.push(label);
    entry.keys.push(key in brand.fonts ? key : "sans");
    byFamily.set(family, entry);
  }
  return [...byFamily.values()];
}
