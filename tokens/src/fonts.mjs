// Hoja de fuentes de una marca: los @font-face de las familias que nombran sus tokens (sans, display si es
// otra, mono), con los .woff2 variables dentro del paquete. Los archivos salen de los paquetes
// @fontsource-variable/<familia>, que son devDependencies de este paquete: nada se descarga aparte.
// Se toma solo la primera familia de cada pila (la que la marca pide); las de detrás son alternativas.
// Subconjuntos latin y latin-ext, estilo normal, `font-display: swap`. Cada familia lleva su licencia (OFL).
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { basename, dirname, join, sep } from "node:path";
import { brandFamilies, firstFamily } from "./families.mjs";

export { firstFamily };

export const SUBSETS = ["latin", "latin-ext"];
/** Nombre del paquete de @fontsource-variable para una familia: «Geist Mono Variable» → geist-mono. */
export const fontSlug = (family) =>
  // Primero los espacios: `\s+Variable$` sobre el nombre sin tocar crece con el cuadrado de una fila de espacios.
  family
    .trim()
    .replace(/\s+/g, " ")
    .replace(/ Variable$/i, "")
    .toLowerCase()
    .replaceAll(" ", "-");

/**
 * @font-face de una familia en el paquete instalado (`dir`), leídos de su hoja (`wght.css`, o la de `axis`): peso y unicode-range de cada
 * subconjunto pedido. null si el paquete no tiene los dos subconjuntos.
 */
export function fontFaces(dir, slug, axis = "wght") {
  const file = join(dir, `${axis}.css`);
  if (!existsSync(file)) return null;
  const css = readFileSync(file, "utf8");
  const faces = [];
  for (const subset of SUBSETS) {
    const name = `${slug}-${subset}-${axis}-normal`;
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
 * Hoja de la fuente de puntos (`--z-font-dots`): Doto con sus dos ejes, el peso y la redondez del punto. No es de
 * ninguna marca: la pide quien usa el estilo de puntos. Con cifras tabulares por diseño (todas miden igual).
 */
export function dotsFont(modules, header = "") {
  const dir = join(modules, "@fontsource-variable/doto");
  const entry = { family: "Doto Variable", slug: "doto", roles: ["dots"] };
  const faces = fontFaces(dir, entry.slug, "full");
  if (!faces) throw new Error("falta @fontsource-variable/doto: ejecuta pnpm install");
  const assets = { "dist/fonts/licenses/doto.txt": join(dir, "LICENSE") };
  for (const { file } of faces) assets[`dist/fonts/files/${file}`] = join(dir, "files", file);
  const intro =
    "/* Fuente del estilo de puntos (latin y latin-ext) de @fontsource-variable, con licencia SIL OFL 1.1. Opcional: importar junto a los tokens. */\n";
  return { css: `${header}${intro}\n${faces.map((face) => faceBlock(entry, face, "./files/")).join("\n\n")}\n`, assets };
}

/** Bloque @font-face de un subconjunto de una familia de @fontsource-variable. */
const faceBlock = ({ family, slug, roles }, { subset, file, weight, range }, folder) =>
  [
    `/* ${family} (${roles.join(", ")}) · ${subset} · licencia: ${folder === "./files/" ? "" : folder.slice(2)}licenses/${slug}.txt */`,
    "@font-face {",
    `  font-family: "${family}";`,
    "  font-style: normal;",
    "  font-display: swap;",
    `  font-weight: ${weight};`,
    `  src: url("${folder}${file}") format("woff2");`,
    `  unicode-range: ${range};`,
    "}",
  ].join("\n");

/**
 * Fuentes de una marca. `modules` es la carpeta node_modules donde están los paquetes @fontsource-variable.
 * Devuelve { css, assets: { rutaEnDist: rutaDeOrigen }, included: [{ family, slug, roles }], missing: [familia] }.
 */
export function brandFonts(brand, modules, header = "") {
  const included = [];
  const missing = [];
  const assets = {};
  const blocks = [];
  for (const { family, roles } of brandFamilies(brand)) {
    const entry = { family, slug: fontSlug(family), roles };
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
      blocks.push(faceBlock(entry, face, "./files/"));
    }
  }
  const intro = `/* ${brand.label ?? brand.name}: fuentes variables (latin y latin-ext) de @fontsource-variable, con licencia SIL OFL 1.1. Opcional: importar junto a los tokens. */\n`;
  const none = missing.length
    ? `/* Sin archivo en @fontsource-variable: ${missing.join(", ")}. Esa familia la carga la aplicación. */\n`
    : "";
  return { css: `${header}${intro}${none}\n${blocks.join("\n\n")}\n`, assets, included, missing };
}

// Familias que pone el sistema: no necesitan archivo.
const SYSTEM =
  /^(?:ui-(?:sans-serif|serif|monospace|rounded)|system-ui|sans-serif|serif|monospace|cursive|fantasy|-apple-system|BlinkMacSystemFont)$/i;

/** Archivo de una marca de fuera, con la ruta real resuelta: dentro de `dir` y con la firma de WOFF2. */
function ownFile(dir, src) {
  const home = realpathSync(dir);
  let real;
  try {
    real = realpathSync(join(home, src));
  } catch {
    return { problem: `no existe "${src}" (la ruta parte de la carpeta del archivo de marca)` };
  }
  if (!real.startsWith(home.endsWith(sep) ? home : home + sep)) return { problem: `"${src}" sale de la carpeta del archivo de marca` };
  let data;
  try {
    data = readFileSync(real);
  } catch (error) {
    return { problem: `no se puede leer "${src}" (${error.code})` };
  }
  return data.subarray(0, 4).toString("latin1") === "wOF2" ? { data } : { problem: `"${src}" no es un archivo WOFF2` };
}

/** Carpetas node_modules desde `dir` hacia arriba, como las busca Node. */
function moduleDirs(dir) {
  const out = [];
  for (let at = dir; ; at = dirname(at)) {
    out.push(join(at, "node_modules"));
    if (dirname(at) === at) return out;
  }
}

/**
 * Fuentes de una marca de fuera del repositorio (comando zuix-brand). Cada familia sale, por este orden, de
 * `fonts.faces`, de las que publica este paquete (`shipped`, su dist/fonts) o de @fontsource-variable en el proyecto.
 * Devuelve { css, files: { rutaDeSalida: contenido }, problems }.
 */
export function externalFonts(brand, dir, shipped) {
  const files = {};
  const problems = [];
  const blocks = [];
  const add = (path, message) => problems.push({ code: "font", path, message });
  const put = (path, name, data) => {
    if (files[name] && !files[name].equals(data)) add(path, `dos fuentes distintas se llaman "${basename(name)}"`);
    files[name] = data;
  };
  const faces = (brand.fonts.faces ?? []).map((face, i) => ({ ...face, path: `fonts.faces[${i}]` }));
  const families = brandFamilies(brand);
  for (const face of faces)
    if (!families.some((f) => f.family === face.family))
      add(`${face.path}.family`, `"${face.family}" no es la primera familia de ninguna pila de la marca`);
  const catalog = JSON.parse(readFileSync(join(shipped, "faces.json"), "utf8"));
  for (const { family, roles, keys } of families) {
    if (SYSTEM.test(family)) continue;
    const own = faces.filter((f) => f.family === family);
    if (own.length) {
      for (const face of own) {
        const { data, problem } = ownFile(dir, face.src);
        if (problem) {
          add(`${face.path}.src`, problem);
          continue;
        }
        const name = basename(face.src);
        put(`${face.path}.src`, `fonts/${name}`, data);
        blocks.push(
          [
            `/* ${family} (${roles.join(", ")}) */`,
            "@font-face {",
            `  font-family: "${family}";`,
            "  font-style: normal;",
            "  font-display: swap;",
            `  font-weight: ${face.weight};`,
            `  src: url("./fonts/${name.replaceAll(" ", "%20")}") format("woff2");`,
            "}",
          ].join("\n"),
        );
      }
      continue;
    }
    const slug = fontSlug(family);
    let found = null;
    // El nombre acaba en una ruta: solo el de un paquete posible.
    if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      if (Object.hasOwn(catalog, slug))
        found = { faces: catalog[slug], files: join(shipped, "files"), license: join(shipped, "licenses", `${slug}.txt`) };
      for (const modules of found ? [] : moduleDirs(dir)) {
        const pkg = join(modules, "@fontsource-variable", slug);
        const list = existsSync(pkg) ? fontFaces(pkg, slug) : null;
        if (!list) continue;
        found = { faces: list, files: join(pkg, "files"), license: join(pkg, "LICENSE") };
        break;
      }
    }
    if (!found) {
      add(
        `fonts.${keys[0]}`,
        `no hay archivo para "${family}": decláralo en fonts.faces, instala @fontsource-variable/${slug} si existe, o usa --no-fonts si la carga la aplicación o es del sistema`,
      );
      continue;
    }
    put(`fonts.${keys[0]}`, `fonts/licenses/${slug}.txt`, readFileSync(found.license));
    for (const face of found.faces) {
      put(`fonts.${keys[0]}`, `fonts/${face.file}`, readFileSync(join(found.files, face.file)));
      blocks.push(faceBlock({ family, slug, roles }, face, "./fonts/"));
    }
  }
  return { css: blocks.length ? `${blocks.join("\n\n")}\n` : "", files, problems };
}
