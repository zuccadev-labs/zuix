// Hoja de fuentes de una marca: los @font-face de las familias que nombran sus tokens (sans, display si es
// otra, mono), con los .woff2 variables dentro del paquete. Los archivos salen de los paquetes
// @fontsource-variable/<familia>, que son devDependencies de este paquete: nada se descarga aparte.
// Se toma solo la primera familia de cada pila (la que la marca pide); las de detrás son alternativas.
// Subconjuntos latin y latin-ext, estilo normal, `font-display: swap`. Cada familia lleva su licencia (OFL).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { splitTop } from "./color.mjs";

export const SUBSETS = ["latin", "latin-ext"];
const ROLES = [
  ["sans", "texto"],
  ["display", "titulares"],
  ["mono", "código"],
];

/** Nombre del paquete de @fontsource-variable para una familia: «Geist Mono Variable» → geist-mono. */
export const fontSlug = (family) =>
  family
    .replace(/\s+Variable$/i, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-");

/** Primera familia de una pila CSS, sin comillas. */
export const firstFamily = (stack) => splitTop(String(stack))[0].replace(/^["']|["']$/g, "");

/**
 * @font-face de una familia en el paquete instalado (`dir`), leídos de su wght.css: peso y unicode-range de cada
 * subconjunto pedido. null si el paquete no tiene los dos subconjuntos.
 */
export function fontFaces(dir, slug) {
  const file = join(dir, "wght.css");
  if (!existsSync(file)) return null;
  const css = readFileSync(file, "utf8");
  const faces = [];
  for (const subset of SUBSETS) {
    const name = `${slug}-${subset}-wght-normal`;
    const at = css.indexOf(`/* ${name} */`);
    if (at < 0) return null;
    const body = css.slice(at, css.indexOf("}", at));
    const weight = /font-weight:\s*([^;]+);/.exec(body)?.[1].trim();
    const range = /unicode-range:\s*([^;]+);/.exec(body)?.[1].trim();
    if (!weight || !range || !existsSync(join(dir, "files", `${name}.woff2`))) return null;
    faces.push({ subset, file: `${name}.woff2`, weight, range });
  }
  return faces;
}

/**
 * Fuentes de una marca. `modules` es la carpeta node_modules donde están los paquetes @fontsource-variable.
 * Devuelve { css, assets: { rutaEnDist: rutaDeOrigen }, included: [{ family, slug, roles }], missing: [familia] }.
 */
export function brandFonts(brand, modules, header = "") {
  const byFamily = new Map();
  for (const [role, label] of ROLES) {
    const stack = role === "display" ? (brand.fonts.display ?? brand.fonts.sans) : brand.fonts[role];
    const family = firstFamily(stack);
    const entry = byFamily.get(family) ?? { family, slug: fontSlug(family), roles: [] };
    entry.roles.push(label);
    byFamily.set(family, entry);
  }
  const included = [];
  const missing = [];
  const assets = {};
  const blocks = [];
  for (const entry of byFamily.values()) {
    const dir = join(modules, "@fontsource-variable", entry.slug);
    const faces = existsSync(dir) ? fontFaces(dir, entry.slug) : null;
    if (!faces) {
      missing.push(entry.family);
      continue;
    }
    included.push(entry);
    assets[`dist/fonts/licenses/${entry.slug}.txt`] = join(dir, "LICENSE");
    for (const face of faces) {
      assets[`dist/fonts/files/${face.file}`] = join(dir, "files", face.file);
      blocks.push(
        [
          `/* ${entry.family} (${entry.roles.join(", ")}) · ${face.subset} · licencia: licenses/${entry.slug}.txt */`,
          "@font-face {",
          `  font-family: "${entry.family}";`,
          "  font-style: normal;",
          "  font-display: swap;",
          `  font-weight: ${face.weight};`,
          `  src: url("./files/${face.file}") format("woff2");`,
          `  unicode-range: ${face.range};`,
          "}",
        ].join("\n"),
      );
    }
  }
  const intro = `/* ${brand.label ?? brand.name}: fuentes variables (latin y latin-ext) de @fontsource-variable, con licencia SIL OFL 1.1. Opcional: importar junto a los tokens. */\n`;
  const none = missing.length
    ? `/* Sin archivo en @fontsource-variable: ${missing.join(", ")}. Esa familia la carga la aplicación. */\n`
    : "";
  return { css: `${header}${intro}${none}\n${blocks.join("\n\n")}\n`, assets, included, missing };
}
