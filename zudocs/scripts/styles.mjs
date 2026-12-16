// Hojas de zui que carga cada página de componente. El sitio no carga la hoja entera de zui (más de 1 MB sin
// comprimir): el marco (barra, búsqueda, avisos) y los componentes de MDX importan su hoja donde se usan, y cada
// página de componente recibe aquí la lista de las que pintan sus ejemplos:
//   · la del propio componente;
//   · las de los bloques `z-*` del marcado de sus ejemplos (html.json), con el dueño que fija
//     tools/component-styles.mjs;
//   · las de los componentes que usan sus demos de React (ComponentPage/demos.tsx y ComponentPage/examples/),
//     siguiendo los componentes auxiliares que esas demos definen en el mismo archivo.
// Cada hoja trae por @import las de sus dependencias. tests/site comprueba que ninguna página pinta un bloque sin
// su hoja.
// Aquí están también el archivo de demos de ejemplo de cada componente (exampleFiles, módulo de su ruta) y el paso
// de después del build que enlaza en el HTML el CSS de cada ruta (linkRouteStyles).
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import { repoDir, templateDir } from "./config.mjs";

const SHEETS = join(repoDir, "zui/dist/styles/components");
const DEMOS = join(templateDir, "src/components/ComponentPage");
export const SHEET_IMPORT = "@zuccadev-labs/zuix-zui/styles/components";

/** Bloque BEM de una clase: `z-card__title` → `z-card`. */
const block = (cls) => cls.replace(/(__|--).*$/, "");
const kebab = (name) =>
  name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
    .toLowerCase();

/**
 * Entradas de un objeto de demos: `Nombre: (` o `Nombre: {` con la sangría dada, cada una con su texto hasta la
 * siguiente. Devuelve Map<componente, texto>.
 */
function entries(source, indent) {
  const re = new RegExp(`^ {${indent}}([A-Z][A-Za-z0-9]*): [({]`, "gm");
  const marks = [...source.matchAll(re)];
  const out = new Map();
  for (const [i, m] of marks.entries()) out.set(m[1], (out.get(m[1]) ?? "") + source.slice(m.index, marks[i + 1]?.index ?? source.length));
  return out;
}

/** Componentes auxiliares del archivo (`function Nombre(` o `const Nombre = (`) con su texto. */
function helpers(source) {
  const marks = [...source.matchAll(/^(?:export )?(?:function ([A-Z]\w*)\(|const ([A-Z][a-z]\w*) = \()/gm)];
  return new Map(marks.map((m, i) => [m[1] ?? m[2], source.slice(m.index, marks[i + 1]?.index ?? source.length)]));
}

/** Etiquetas JSX con mayúscula de un texto, siguiendo los auxiliares del mismo archivo. */
function tags(text, local, seen = new Set()) {
  for (const [, name] of text.matchAll(/<([A-Z]\w*)/g)) {
    if (seen.has(name)) continue;
    seen.add(name);
    if (local.has(name)) tags(local.get(name), local, seen);
  }
  return seen;
}

/**
 * Archivo de ComponentPage/examples que tiene las demos de los ejemplos de cada componente (los que no tienen
 * marcado en html.json). Map<componente, nombre del archivo sin extensión>.
 */
export function exampleFiles() {
  const dir = join(DEMOS, "examples");
  const out = new Map();
  if (!existsSync(dir)) return out;
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".tsx")))
    for (const name of entries(readFileSync(join(dir, f), "utf8"), 2).keys()) if (!out.has(name)) out.set(name, f.replace(/\.tsx$/, ""));
  return out;
}

/** Demos de React por componente: Map<componente, etiquetas JSX que pintan>. */
function demoTags() {
  const out = new Map();
  const add = (file, indent) => {
    if (!existsSync(file)) return;
    const source = readFileSync(file, "utf8");
    const local = helpers(source);
    for (const [name, text] of entries(source, indent)) {
      if (!out.has(name)) out.set(name, new Set());
      for (const t of tags(text, local)) out.get(name).add(t);
    }
  };
  add(join(DEMOS, "demos.tsx"), 4);
  const dir = join(DEMOS, "examples");
  if (existsSync(dir)) for (const f of readdirSync(dir).filter((f) => f.endsWith(".tsx"))) add(join(dir, f), 2);
  return out;
}

/**
 * Hojas de cada página de componente. `catalog`: el de scripts/components.mjs. Devuelve Map<componente, hojas>,
 * cada lista ordenada y sin la base (la carga el sitio entero).
 */
export async function componentSheets(catalog) {
  if (!existsSync(SHEETS)) throw new Error(`zudocs: falta ${SHEETS}. Compila zui antes del sitio (pnpm check).`);
  const available = new Set(readdirSync(SHEETS).map((f) => f.replace(/\.css$/, "")));
  const { generate } = await import(pathToFileURL(join(repoDir, "tools/component-styles.mjs")).href);
  const { owner, list } = generate();
  // Etiqueta JSX → hoja: el componente que la exporta (CardHeader → card-header, TabPanel → tabs).
  const byExport = new Map();
  for (const c of list) for (const e of [c.name, ...c.exports]) if (!byExport.has(e)) byExport.set(e, c.sheet);
  const sheetOf = (tag) => byExport.get(tag) ?? (available.has(kebab(tag)) ? kebab(tag) : undefined);
  const byName = new Map(list.map((c) => [c.name, c]));
  const demos = demoTags();
  const out = new Map();
  for (const c of catalog) {
    const sheets = new Set();
    if (c.packageId === "zui" && available.has(kebab(c.name))) sheets.add(kebab(c.name));
    // Lo que el componente pinta por dentro (sus primitivas y src/core/), aunque su hoja no lo importe: el modo sin
    // framework de Markdown, con fuentes, escribe citas (`z-citation`) desde core/ai-widgets.
    for (const cls of byName.get(c.name)?.rendered ?? []) {
      const sheet = owner.get(block(cls))?.sheet;
      if (sheet) sheets.add(sheet);
    }
    for (const e of [...c.examples, ...c.htmlOnly])
      for (const m of (e.html ?? "").matchAll(/\bclass="([^"]*)"/g))
        for (const cls of m[1].split(/\s+/)) {
          const sheet = cls.startsWith("z-") ? owner.get(block(cls))?.sheet : undefined;
          if (sheet) sheets.add(sheet);
        }
    for (const t of demos.get(c.name) ?? []) {
      const sheet = sheetOf(t);
      if (sheet) sheets.add(sheet);
    }
    out.set(c.name, [...sheets].filter((s) => s !== "base" && available.has(s)).sort());
  }
  return out;
}

/**
 * Módulo de la ruta de una página de componente: importa sus hojas. Es JavaScript y no CSS porque el cargador de
 * rutas de Docusaurus espera un módulo con exportación por defecto.
 */
export const sheetsModule = (sheets) =>
  `// GENERADO por zudocs (scripts/styles.mjs): hojas de zui de esta página.\n${sheets.map((s) => `import "${SHEET_IMPORT}/${s}.css";`).join("\n")}\nexport default {};\n`;

/**
 * Enlaza en el HTML estático el CSS propio de cada ruta. Docusaurus solo escribe la hoja común (main.css); el de
 * la ruta (sus módulos: la página, las hojas de un componente) lo cargaría el navegador al hidratar, tarde y con
 * un salto. Aquí cada página recibe un <link> por hoja de sus módulos, detrás de la común; al navegar en el
 * navegador, el cargador de Docusaurus encuentra el <link> por su href y no lo repite.
 * Devuelve el número de páginas tocadas.
 */
export function linkRouteStyles({ generatedFilesDir, outDir, baseUrl }) {
  const manifest = JSON.parse(readFileSync(join(generatedFilesDir, "client-manifest.json"), "utf8"));
  const chunks = JSON.parse(readFileSync(join(generatedFilesDir, "routesChunkNames.json"), "utf8"));
  // Nombre de chunk → hojas: los chunks con nombre escriben assets/css/<nombre>.<hash>.css.
  const cssOf = new Map();
  for (const asset of Object.values(manifest.assets))
    for (const css of asset.css ?? []) {
      const name = css.file
        .split("/")
        .pop()
        .replace(/\.[^.]+\.css$/, "");
      if (statSync(join(outDir, css.file)).size > 0) cssOf.set(name, [...(cssOf.get(name) ?? []), css.publicPath]);
    }
  let pages = 0;
  for (const [key, names] of Object.entries(chunks)) {
    const hrefs = [...new Set(Object.values(names).flatMap((n) => (typeof n === "string" ? (cssOf.get(n) ?? []) : [])))];
    if (!hrefs.length) continue;
    const path = key.replace(/-[0-9a-f]{3}$/, "");
    if (!path.startsWith(baseUrl)) continue;
    const rel = path.slice(baseUrl.length).replace(/\/$/, "");
    const file = [rel ? `${rel}.html` : "index.html", join(rel, "index.html")].map((f) => join(outDir, f)).find((f) => existsSync(f));
    if (!file) continue;
    const html = readFileSync(file, "utf8");
    const main = html.match(/<link rel="?stylesheet"? href="?[^\s>"]*\/main\.[^\s>"]*\.css"?\s*\/?>/);
    if (!main) throw new Error(`zudocs: ${relative(outDir, file)} no enlaza la hoja común`);
    const links = hrefs
      .filter((h) => !html.includes(h))
      .map((h) => `<link rel="stylesheet" href="${h}">`)
      .join("");
    if (!links) continue;
    writeFileSync(file, html.replace(main[0], `${main[0]}${links}`));
    pages++;
  }
  return pages;
}
