// Hojas de zui y zout que carga cada página de componente. El sitio no carga la hoja entera de zui (más de 1 MB sin
// comprimir): el marco (barra, búsqueda, avisos) y los componentes de MDX importan su hoja donde se usan, y cada
// página de componente recibe aquí la lista de las que pintan sus ejemplos:
//   · la del propio componente;
//   · las de los bloques `z-*` del marcado de sus ejemplos (html.json), con el dueño que fija
//     tools/component-styles.mjs;
//   · las de los componentes que usan sus demos de React (ComponentPage/demos/ y ComponentPage/examples/),
//     siguiendo los componentes auxiliares que esas demos definen en el mismo archivo.
// Cada hoja trae por @import las de sus dependencias. tests/site comprueba que ninguna página pinta un bloque sin
// su hoja.
// Aquí están también los archivos de demos de cada componente (demoFiles y exampleFiles, módulos de su ruta) y el paso
// de después del build que enlaza en el HTML el CSS de cada ruta (linkRouteStyles).
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import { repoDir, templateDir } from "./config.mjs";

const SHEETS = join(repoDir, "zui/dist/styles/components");
const DEMOS = join(templateDir, "src/components/ComponentPage");
export const SHEET_IMPORT = "@zuccadev-labs/zuix-zui/styles/components";
const ZOUT = join(repoDir, "zout/src/styles");
/** Hojas de zout por familia; `layout` (Stack, Grid, Inline…) la carga el sitio entero porque la usa MDX. */
const ZOUT_SHEETS = ["site", "pages", "adaptive", "shell"];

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

/** Componentes con vista previa propia: los que tienen archivo en ComponentPage/demos. */
export const demoFiles = () => new Set(readdirSync(join(DEMOS, "demos")).map((f) => f.replace(/\.tsx$/, "")));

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
  for (const name of demoFiles()) {
    const source = readFileSync(join(DEMOS, "demos", `${name}.tsx`), "utf8");
    out.set(name, tags(source, helpers(source)));
  }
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
  const demos = demoTags();
  // Bloque de zout → sus hojas, y el bloque de cada componente (`classes` del manifiesto) para las demos de React.
  const zoutSheets = new Map();
  for (const sheet of ZOUT_SHEETS)
    for (const [, cls] of readFileSync(join(ZOUT, `${sheet}.css`), "utf8").matchAll(/\.(z-[a-z0-9-]+)/g))
      zoutSheets.set(block(cls), (zoutSheets.get(block(cls)) ?? new Set()).add(sheet));
  const zoutOf = (cls) => (owner.has(block(cls)) ? [] : [...(zoutSheets.get(block(cls)) ?? [])].map((s) => `zout/${s}`));
  const zoutTags = new Map(catalog.filter((c) => c.packageId === "zout").map((c) => [c.name, c.classes.flatMap(zoutOf)]));
  const out = new Map();
  for (const c of catalog) {
    const sheets = new Set(zoutTags.get(c.name));
    if (c.packageId === "zui" && available.has(kebab(c.name))) sheets.add(kebab(c.name));
    for (const e of [...c.examples, ...c.htmlOnly])
      for (const m of (e.html ?? "").matchAll(/\bclass="([^"]*)"/g))
        for (const cls of m[1].split(/\s+/)) {
          const sheet = cls.startsWith("z-") ? owner.get(block(cls))?.sheet : undefined;
          if (sheet) sheets.add(sheet);
          for (const s of zoutOf(cls)) sheets.add(s);
        }
    for (const t of demos.get(c.name) ?? []) {
      const sheet = sheetOf(t);
      if (sheet) sheets.add(sheet);
      for (const s of zoutTags.get(t) ?? []) sheets.add(s);
    }
    out.set(c.name, [...sheets].filter((s) => s !== "base" && (s.startsWith("zout/") || available.has(s))).sort());
  }
  return out;
}

/**
 * Importa las hojas de una página de componente. Es JavaScript y no CSS porque va en un módulo de su ruta y el cargador
 * de Docusaurus espera ahí una exportación por defecto, que añade site-plugin.mjs.
 */
export const sheetsModule = (sheets) =>
  `// GENERADO por zudocs (scripts/styles.mjs): hojas de zui y zout de esta página.\n${sheets.map((s) => `import "${s.startsWith("zout/") ? s.replace("zout", "@zuccadev-labs/zuix-zout/styles") : `${SHEET_IMPORT}/${s}`}.css";`).join("\n")}\n`;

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
