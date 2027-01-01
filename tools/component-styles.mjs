#!/usr/bin/env node
// Hojas por componente de zui: zui/dist/styles/components/<componente>.css (`@zuccadev-labs/zuix-zui/styles/components/*`).
// No tienen fuente propia: salen de las hojas por familia de zui/src/styles/, regla a regla. Lo ejecuta tools/dist.mjs.
//   base.css         el orden de las capas de styles.css (`@layer …;`) y las reglas que no son de ningún componente:
//                    material (`.z-liquid`, `.z-solid`, `.z-canvas`), base, nativa, `.z-root`. La importan todas.
//   <componente>.css kebab-case del nombre del manifiesto (DatePicker → date-picker.css): @import de base.css y de las
//                    hojas de lo que pinta (date-picker.css trae calendar.css, popover.css…), y después sus reglas.
//   <bloque>.css     hoja compartida de un bloque que pintan varios componentes sin dueño claro (`z-chart` → chart.css).
// A quién va una regla: cada selector de la lista se mira por separado. Sus clases obligatorias (fuera de :is(),
// :where() y :not()) tienen que estar en la página para que case, así que basta con que viaje con la primera que tenga
// dueño. Un selector sin clase obligatoria (`:is(.z-a, .z-b)`) va con cada alternativa. El dueño de una clase sale de
// `classes` en los manifiestos, por su bloque BEM (`z-btn--primary` y `z-btn__spinner` son de `z-btn`). @keyframes,
// @property y @page van con las hojas que los nombran. Cada regla conserva su @layer y su @media.
// Las dependencias salen del componente: las clases de su manifiesto y de su fuente, las de las primitivas que importa,
// las que pintan las piezas que importa de src/core/ (solo esas piezas y lo que nombran, no el módulo entero) y los
// componentes que importa. Con @import el navegador y el bundler cargan cada hoja una vez aunque la pidan dos.
// base.css fija el orden de las capas, así que entre familias la cascada es la de styles.css cargue la aplicación las
// hojas en el orden que las cargue; dentro de una familia, las reglas de cada componente conservan su orden.
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = join(root, "zui");
const styles = join(pkg, "src/styles");
const OUT = join(pkg, "dist/styles/components");
// El paraguas (@zuccadev-labs/zuix) reexporta cada hoja con una de una línea que la importa del paquete zui.
const SUITE_OUT = join(root, "suite/styles/components");
// Hojas comunes: sus clases sin dueño (`z-liquid`, `z-solid`, `z-sr-only`) son utilidades y se quedan en base.css.
const BASE_FILES = ["material.css", "base.css", "native.css", "skins.css"];
const posix = (p) => p.split(sep).join("/");
const fail = (msg) => {
  throw new Error(`component-styles: ${msg}`);
};

/** PascalCase → kebab-case: DatePicker → date-picker, OTPInput → otp-input, QRCode → qr-code. */
export const kebab = (name) =>
  name
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase();

/** Bloque BEM de una clase: z-btn--primary → z-btn, z-btn__spinner → z-btn. */
export const block = (cls) => cls.replace(/(__|--).*$/, "");

// ── Lectura de CSS ───────────────────────────────────────────────────────────────────────────────────────

/** Salta un comentario o una cadena que empieza en `i`; devuelve el índice siguiente o `i` si no hay ninguno. */
function skip(text, i) {
  if (text.startsWith("/*", i)) {
    const end = text.indexOf("*/", i + 2);
    if (end < 0) fail("comentario sin cerrar");
    return end + 2;
  }
  const q = text[i];
  if (q === '"' || q === "'") {
    for (let j = i + 1; j < text.length; j++) {
      if (text[j] === "\\") j++;
      else if (text[j] === q) return j + 1;
    }
    fail("cadena sin cerrar");
  }
  return i;
}

/** Quita los comentarios (respetando las cadenas). */
export function stripComments(text) {
  let out = "";
  for (let i = 0; i < text.length; ) {
    const j = skip(text, i);
    if (j !== i) {
      if (!text.startsWith("/*", i)) out += text.slice(i, j);
      i = j;
    } else out += text[i++];
  }
  return out;
}

/** Índice de la llave que cierra la que abre en `open`. */
function closeBrace(text, open) {
  let depth = 0;
  for (let i = open; i < text.length; ) {
    const j = skip(text, i);
    if (j !== i) {
      i = j;
      continue;
    }
    if (text[i] === "{") depth++;
    else if (text[i] === "}" && --depth === 0) return i;
    i++;
  }
  fail(`llave sin cerrar: ${text.slice(open - 60, open + 20)}`);
}

// Bloques que contienen reglas; cualquier otra regla-arroba con llaves (@keyframes, @property, @page, @font-face) es opaca.
const GROUPING = /^@(layer|media|supports|container|scope|starting-style)\b/;

/**
 * Árbol de un texto CSS sin comentarios: [{ kind: "rule", prelude, body } | { kind: "group", prelude, children }
 * | { kind: "at", prelude, body } | { kind: "statement", text }].
 */
export function parse(text) {
  const nodes = [];
  let i = 0;
  while (i < text.length) {
    while (i < text.length && /\s/.test(text[i])) i++;
    if (i >= text.length) break;
    // Prelude hasta "{" o ";" de primer nivel.
    let j = i;
    let depth = 0;
    for (; j < text.length; ) {
      const k = skip(text, j);
      if (k !== j) {
        j = k;
        continue;
      }
      const c = text[j];
      if (c === "(" || c === "[") depth++;
      else if (c === ")" || c === "]") depth--;
      else if (depth === 0 && (c === "{" || c === ";")) break;
      j++;
    }
    if (j >= text.length) fail(`resto sin cerrar: ${text.slice(i, i + 80)}`);
    const prelude = text.slice(i, j).trim();
    if (text[j] === ";") {
      nodes.push({ kind: "statement", text: `${prelude};` });
      i = j + 1;
      continue;
    }
    const end = closeBrace(text, j);
    const body = text.slice(j + 1, end);
    if (prelude.startsWith("@")) {
      if (GROUPING.test(prelude)) nodes.push({ kind: "group", prelude, children: parse(body) });
      else nodes.push({ kind: "at", prelude, body });
    } else {
      // Un bloque anidado en una regla (@starting-style, @media) viaja con ella sin tocarlo.
      nodes.push({ kind: "rule", prelude, body });
    }
    i = end + 1;
  }
  return nodes;
}

/** Divide por comas de primer nivel (fuera de paréntesis, corchetes y cadenas). */
export function splitList(text) {
  const out = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; ) {
    const k = skip(text, i);
    if (k !== i) {
      i = k;
      continue;
    }
    const c = text[i];
    if (c === "(" || c === "[") depth++;
    else if (c === ")" || c === "]") depth--;
    else if (c === "," && depth === 0) {
      out.push(text.slice(start, i).trim());
      start = i + 1;
    }
    i++;
  }
  out.push(text.slice(start).trim());
  return out.filter(Boolean);
}

const CLASS = /\.(z-[A-Za-z0-9_-]+)/g;
const classesOf = (text) => [...text.matchAll(CLASS)].map((m) => m[1]);

/** Quita el contenido de las pseudoclases que no obligan a que su argumento esté en la página. */
function requiredPart(selector) {
  let out = "";
  for (let i = 0; i < selector.length; ) {
    const m = /^:(is|where|not|matches|-webkit-any|has|nth-child|nth-last-child)\(/.exec(selector.slice(i));
    if (!m) {
      out += selector[i++];
      continue;
    }
    const open = i + m[0].length - 1;
    let depth = 0;
    let end = open;
    for (; end < selector.length; end++) {
      if (selector[end] === "(") depth++;
      else if (selector[end] === ")" && --depth === 0) break;
    }
    const inner = selector.slice(open + 1, end);
    // :has(X) con un solo selector obliga a X; con una lista, no.
    if (m[1] === "has" && splitList(inner).length === 1) out += ` ${requiredPart(inner)} `;
    else out += " ";
    i = end + 1;
  }
  return out;
}

// ── Componentes ──────────────────────────────────────────────────────────────────────────────────────────

/** Componentes de zui con su hoja, sus clases y el fuente de donde se leen las dependencias. */
function components() {
  const manifest = JSON.parse(readFileSync(join(pkg, "manifest.json"), "utf8"));
  const list = manifest.components.map((m) => {
    const { file: tsx, text: source } = componentSource(join(root, dirname(m.file)), basename(m.file, ".manifest.json"));
    // Lo que pinta. `own`: las clases de su fuente y de las primitivas que importa (la capa, el diálogo). `rendered`:
    // además, las de todo src/core/ y src/primitives/ que alcanza por importaciones; un widget de core escribe el
    // marcado, pero un módulo de core reúne a menudo varios componentes (core/ai-widgets), así que solo cuenta para
    // las piezas internas que ningún manifiesto declara (`z-yeargrid`, `z-caret`).
    const own = new Set(sourceClasses(source));
    const rendered = new Set(own);
    const imports = relativeImports(tsx, source);
    const seen = new Set();
    const visit = (file, text, depth) => {
      for (const imp of relativeImports(file, text)) {
        const internal = /[\\/]internal$/.test(imp.path);
        if (!(internal || /[\\/](core|primitives)[\\/]/.test(imp.path)) || seen.has(imp.path)) continue;
        seen.add(imp.path);
        const found = readSource(imp.path);
        if (found === null) continue;
        // De las piezas internas de un grupo (overlay/internal: botón de cierre, botón de diálogo), solo las importadas.
        if (internal) {
          for (const cls of sourceClasses(reached(found.text, importedNames(imp.names)))) own.add(cls);
          continue;
        }
        for (const cls of sourceClasses(found.text)) {
          rendered.add(cls);
          if (depth === 0 && /[\\/]primitives[\\/]/.test(imp.path)) own.add(cls);
        }
        visit(found.file, found.text, depth + 1);
      }
    };
    visit(tsx, source, 0);
    // Lo que pinta por lo que importa de src/core/ (el modo DOM de Markdown escribe citas desde core/ai-widgets).
    const widget = new Set(
      imports.filter((imp) => /[\\/]core[\\/]/.test(imp.path)).flatMap((imp) => widgetClasses(imp.path, importedNames(imp.names))),
    );
    return { name: m.name, exports: m.exports ?? [], sheet: kebab(m.name), classes: m.classes ?? [], imports, own, rendered, widget };
  });
  const sheets = new Set();
  for (const c of list) {
    if (c.sheet === "base") fail(`${c.name}: su hoja se llamaría base.css, que es la común`);
    if (sheets.has(c.sheet)) fail(`dos componentes dan la misma hoja ${c.sheet}.css`);
    sheets.add(c.sheet);
  }
  return list;
}

/** Texto de unas declaraciones de primer nivel y de las del mismo módulo que nombran, en cadena. */
function reached(source, names) {
  const decls = topLevel(source);
  const seen = new Set();
  const queue = names.filter((n) => decls.has(n));
  while (queue.length) {
    const name = queue.pop();
    if (seen.has(name)) continue;
    seen.add(name);
    for (const w of decls.get(name).match(/[A-Za-z_$][\w$]*/g)) if (decls.has(w) && !seen.has(w)) queue.push(w);
  }
  return [...seen].map((n) => decls.get(n)).join("\n");
}

/**
 * Fuente de un componente: sus declaraciones en su archivo, o en el del grupo que lo exporta si comparte módulo
 * (ColorSlider vive en ColorPicker.tsx), con las importaciones que usan. Lo de sus vecinos de módulo no cuenta.
 */
function componentSource(dir, name) {
  const exported = new RegExp(`^export (?:const|function) ${name}\\b`, "m");
  const entries = readdirSync(dir).filter((f) => f.endsWith(".tsx"));
  for (const entry of entries.sort((a, b) => Number(b === `${name}.tsx`) - Number(a === `${name}.tsx`))) {
    const found = readSource(join(dir, entry));
    if (!exported.test(found.text)) continue;
    const text = reached(found.text, [name]);
    const words = new Set(text.match(/[A-Za-z_$][\w$]*/g));
    const imports = relativeImports(found.file, found.text).flatMap((imp) => {
      const used = importedNames(imp.names).filter((n) => words.has(n));
      const from = relative(dir, imp.path).split(sep).join("/");
      return used.length ? [`import { ${used.join(", ")} } from "${from.startsWith(".") ? from : `./${from}`}";`] : [];
    });
    return { file: found.file, text: `${imports.join("\n")}\n${text}` };
  }
  return readSource(join(dir, `${name}.tsx`)) ?? { file: join(dir, `${name}.tsx`), text: "" };
}

/** Fuente de un módulo por su ruta sin extensión (o con ella): { file, text }, o null si no existe. */
function readSource(path) {
  for (const file of [path, `${path}.tsx`, `${path}.ts`, join(path, "index.ts")]) {
    try {
      return { file, text: readFileSync(file, "utf8") };
    } catch {}
  }
  return null;
}

/**
 * Dueño de cada bloque BEM. Entre los componentes que lo declaran en `classes`: el que se llama como el bloque
 * (`z-input` → Input, `z-datepicker` → DatePicker); si no, el único que lo tiene como primera clase, o entre varios el
 * que está contenido en el nombre de los demás (`z-btn` → Button, no IconButton); si no, el único que lo declara. Un
 * bloque que comparten varios sin ninguno de esos (`z-chart`, de todas las gráficas) tiene su propia hoja compartida,
 * con el nombre del bloque: chart.css. Devuelve Map<bloque, componente | { sheet, shared: true }>.
 */
function owners(list, styled, utilities) {
  const candidates = new Map();
  for (const c of list)
    c.classes.map(block).forEach((b, i) => {
      if (!candidates.has(b)) candidates.set(b, []);
      if (!candidates.get(b).some((x) => x.c === c)) candidates.get(b).push({ c, first: i === 0 });
    });
  // Bloques con reglas que ningún manifiesto declara (`z-yeargrid`, que pinta core/agenda-year.ts): de los
  // componentes que los pintan. Los de las hojas comunes (`z-liquid`, `z-solid`, `z-sr-only`) son utilidades que la
  // aplicación también usa en su marcado: se quedan en base.css.
  const declared = new Set(candidates.keys());
  for (const c of list)
    for (const b of new Set([...c.rendered].map(block))) {
      if (declared.has(b) || !styled.has(b) || utilities.has(b)) continue;
      if (!candidates.has(b)) candidates.set(b, []);
      candidates.get(b).push({ c, first: false });
    }
  const owner = new Map();
  const shared = new Set();
  for (const [b, cs] of candidates) {
    const bare = b.slice(2);
    const named = cs.find(({ c }) => c.sheet === bare || c.sheet.replace(/-/g, "") === bare.replace(/-/g, ""));
    const firsts = cs.filter((x) => x.first);
    // Entre varios, el que está contenido en el nombre de todos los demás: Button en IconButton, Menu en ContextMenu.
    const core = (xs) => xs.find((x) => xs.every((y) => y.c.name.includes(x.c.name)));
    const pick = named ?? (firsts.length === 1 ? firsts[0] : (core(firsts) ?? (cs.length === 1 ? cs[0] : core(cs))));
    if (pick) owner.set(b, pick.c);
    else {
      owner.set(b, { name: b, sheet: bare, shared: true });
      shared.add(bare);
    }
  }
  for (const c of list) if (shared.has(c.sheet)) fail(`la hoja compartida ${c.sheet}.css se llama como el componente ${c.name}`);
  owner.declared = declared;
  return owner;
}

/** Importaciones relativas de valor de un módulo (rutas resueltas, sin extensión). */
function relativeImports(file, source) {
  return [...source.matchAll(/^import\s+(?!type\b)([^;]*?)\s+from\s+["'](\.[^"']+)["']/gm)].map((m) => ({
    names: m[1],
    path: resolve(dirname(file), m[2]),
  }));
}

/** Clases z-* escritas en el fuente (cadenas, plantillas y nombres de clase concatenados). */
const sourceClasses = (source) => [...source.matchAll(/["'`\s(](z-[a-z0-9]+(?:-[a-z0-9]+)*(?:(?:__|--)[a-z0-9-]+)*)/g)].map((m) => m[1]);

/** Declaraciones de primer nivel de un módulo (las que empiezan en la columna 0): Map<nombre, texto>. */
function topLevel(source) {
  const re = /^(?:export\s+)?(?:async\s+)?(?:function\*?|const|let|var|class)\s+([A-Za-z_$][\w$]*)/gm;
  const starts = [
    ...source.matchAll(/^(?:export\s|import\s|function|async\s|const\s|let\s|var\s|class\s|type\s|interface\s|enum\s|declare\s)/gm),
  ].map((m) => m.index);
  const out = new Map();
  for (const m of source.matchAll(re)) {
    const end = starts.find((i) => i > m.index) ?? source.length;
    out.set(m[1], source.slice(m.index, end));
  }
  return out;
}

/**
 * Clases que pintan las piezas importadas de un módulo de src/core/ (`markdownWidget`, `citationNode`): el texto de
 * esas declaraciones y el de las que nombran, en ese módulo y en los de core que importa. Un módulo de core reúne a
 * menudo varios componentes (core/ai-widgets): solo cuenta lo que alcanza lo importado, no el archivo entero.
 */
function widgetClasses(file, names, seen = new Set()) {
  const found = readSource(file);
  if (found === null) return [];
  const decls = topLevel(found.text);
  const imports = relativeImports(found.file, found.text).filter((imp) => /[\\/]core[\\/]/.test(imp.path));
  const classes = [];
  const queue = [...names];
  const visited = new Set();
  while (queue.length) {
    const name = queue.pop();
    const key = `${found.file}#${name}`;
    if (visited.has(name) || seen.has(key)) continue;
    visited.add(name);
    seen.add(key);
    const text = decls.get(name);
    if (text === undefined) continue;
    classes.push(...paintedBlocks(text));
    const words = new Set(text.match(/[A-Za-z_$][\w$]*/g));
    for (const w of words) if (w !== name && decls.has(w) && !visited.has(w)) queue.push(w);
    for (const imp of imports) {
      const used = importedNames(imp.names).filter((n) => words.has(n));
      if (used.length) classes.push(...widgetClasses(imp.path, used, seen));
    }
  }
  return classes;
}

/**
 * Clases que un texto pinta: raíces (`z-citation`) y piezas internas (`z-timeline__title`), sin modificadores, en lo que
 * se asigna como clase (`class:`, `className =`, `classList.add(`). Una clase solo consultada (`classList.contains`) no
 * cuenta.
 */
function paintedBlocks(text) {
  const out = [];
  for (const m of text.matchAll(/(?:\bclass(?:Name)?\s*[:=]|classList\.(?:add|toggle)\()([^\n]*)/g))
    for (const q of m[1].matchAll(/(["'`])((?:(?!\1).)*)\1/g))
      for (const token of q[2].split(/[\s${}]+/)) if (/^z-[a-z0-9]+(?:-[a-z0-9]+)*(?:__[a-z0-9-]+)?$/.test(token)) out.push(token);
  // Hueco donde el enlace monta otro componente entero (`slot: "calendar"` en SlotPicker).
  for (const m of text.matchAll(/\bslot:\s*"([a-z][a-z0-9-]*)"/g)) out.push(`z-${m[1]}`);
  return out;
}

/** Nombres que trae una importación de valor: `{ a, b as c }` → a, b (el nombre exportado). */
const importedNames = (spec) =>
  [...spec.replace(/^[^{]*\{|\}[^}]*$/g, "").matchAll(/(?:^|,)\s*(?:type\s+)?([A-Za-z_$][\w$]*)/g)].map((m) => m[1]);

function dependencies(list, owner, declared) {
  const byExport = new Map();
  for (const c of list) for (const e of [c.name, ...c.exports]) byExport.set(e, c);
  const deps = new Map();
  for (const c of list) {
    const set = new Set();
    const add = (d) => {
      if (d && d !== c) set.add(d);
    };
    for (const cls of [...c.classes, ...c.own]) add(owner.get(block(cls)));
    for (const cls of c.rendered) if (!declared.has(block(cls))) add(owner.get(block(cls)));
    // Componentes importados como valor: `import { Button } from "../actions/Button"`.
    for (const imp of c.imports) {
      if (!/[\\/]components[\\/]/.test(imp.path)) continue;
      for (const name of imp.names.replace(/[{}]/g, " ").split(/[\s,]+/)) if (/^[A-Z]/.test(name)) add(byExport.get(name));
    }
    deps.set(c, set);
  }
  // Lo que pinta por sus piezas de src/core/, en orden de nombre y sin cerrar ciclos: si B ya llega a A, A no importa
  // B (Composer y PromptInput se pintan uno al otro: prompt-input.css ya trae composer.css y composer.css no vuelve).
  const reaches = (from, to, seen = new Set()) => {
    if (from === to) return true;
    if (seen.has(from)) return false;
    seen.add(from);
    for (const d of deps.get(from) ?? []) if (reaches(d, to, seen)) return true;
    return false;
  };
  // Dos pasadas: primero quien pinta la raíz de otro bloque y después quien solo pinta una pieza suya (FreeBusy usa
  // `z-timeline__title`; Cascader, `z-check__box`). Así una pieza suelta no le quita la importación a quien pinta el bloque.
  for (const piece of [false, true])
    for (const c of [...list].sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const painted = [...c.widget].filter((cls) => cls.includes("__") === piece);
      const targets = new Set(painted.map((cls) => owner.get(block(cls))).filter((d) => d && d !== c));
      for (const d of [...targets].sort((a, b) => (a.sheet < b.sheet ? -1 : 1))) if (!reaches(d, c)) deps.get(c).add(d);
    }
  return deps;
}

// ── Reparto ──────────────────────────────────────────────────────────────────────────────────────────────

/** Hojas de familia de styles.css en su orden (las de @import de index.css). */
function families() {
  const index = readFileSync(join(styles, "index.css"), "utf8");
  return [...index.matchAll(/@import\s+["']\.\/([^"']+)["']/g)].map((m) => m[1]);
}

/** Capas `zui.*` en el orden en que aparecen por primera vez en styles.css. */
function layerOrder(files) {
  const order = [];
  for (const f of files)
    for (const m of stripComments(readFileSync(join(styles, f), "utf8")).matchAll(/@layer\s+([a-z][\w.-]*)\s*\{/g))
      if (!order.includes(m[1])) order.push(m[1]);
  return order;
}

/** Hojas (nombre sin .css) a las que va cada selector de la lista de una regla: Map<hoja, selectores>. */
export function route(selectorList, owner) {
  const groups = new Map();
  for (const sel of splitList(selectorList)) {
    const required = classesOf(requiredPart(sel))
      .map((c) => owner.get(block(c)))
      .filter(Boolean);
    let targets;
    if (required.length) targets = [required[0].sheet];
    else {
      const alternatives = [
        ...new Set(
          classesOf(sel.replace(/:not\([^()]*(?:\([^()]*\)[^()]*)*\)/g, ""))
            .map((c) => owner.get(block(c)))
            .filter(Boolean),
        ),
      ];
      targets = alternatives.length ? alternatives.map((c) => c.sheet) : ["base"];
    }
    for (const t of targets) {
      if (!groups.has(t)) groups.set(t, []);
      groups.get(t).push(sel);
    }
  }
  return groups;
}

/**
 * Reparte las reglas de un árbol. Devuelve Map<hoja, nodos> con la misma estructura de grupos (@layer, @media…).
 * Las reglas-arroba opacas se apartan en `opaque`, envueltas en sus grupos, para asignarlas después por nombre.
 */
function distribute(nodes, owner, opaque, wrap = (n) => n) {
  const out = new Map();
  const push = (sheet, node) => {
    if (!out.has(sheet)) out.set(sheet, []);
    out.get(sheet).push(node);
  };
  for (const node of nodes) {
    if (node.kind === "rule") {
      for (const [sheet, sels] of route(node.prelude, owner)) push(sheet, { ...node, prelude: sels.join(",\n") });
    } else if (node.kind === "group") {
      const inner = (n) => wrap({ ...node, children: [n] });
      for (const [sheet, children] of distribute(node.children, owner, opaque, inner)) push(sheet, { ...node, children });
    } else if (node.kind === "at") {
      opaque.push({ name: opaqueName(node), node: wrap(node) });
    } else {
      if (/^@import\b/.test(node.text)) fail(`@import dentro de una hoja de familia: ${node.text}`);
      push("base", node);
    }
  }
  return out;
}

/** Texto CSS de un árbol, con sangría de dos espacios por nivel. */
function print(nodes, indent = "") {
  return nodes
    .map((n) => {
      if (n.kind === "statement") return `${indent}${n.text}`;
      if (n.kind === "group") return `${indent}${n.prelude} {\n${print(n.children, `${indent}  `)}\n${indent}}`;
      const lines = n.body.split("\n").filter((l) => l.trim());
      const lead = Math.min(...lines.map((l) => /^\s*/.exec(l)[0].length));
      const body = lines.map((l) => `${indent}  ${l.slice(lead).trimEnd()}`).join("\n");
      const prelude = n.prelude
        .split("\n")
        .map((l) => l.trim())
        .join(`\n${indent}`);
      return `${indent}${prelude} {\n${body}\n${indent}}`;
    })
    .join("\n");
}

/** Texto de las declaraciones de un árbol (para buscar el nombre de una animación o una propiedad). */
const declarations = (nodes) =>
  nodes.map((n) => (n.kind === "group" ? declarations(n.children) : n.kind === "statement" ? "" : n.body)).join("\n");

/** Nombre que define una regla-arroba opaca: @keyframes x, @property --x, @page x. */
function opaqueName(node) {
  const m = /^@(?:-webkit-)?(?:keyframes|property|page)\s+([^\s{]+)/.exec(node.prelude);
  if (!m) fail(`regla-arroba sin nombre reconocible: ${node.prelude}`);
  return m[1];
}

/**
 * Genera las hojas en memoria. `sheets`: Map<archivo, texto>; `shared`: las hojas compartidas (de un bloque sin dueño
 * único).
 */
export function generate() {
  const list = components();
  const files = families();
  const styled = new Set(files.flatMap((f) => classesOf(stripComments(readFileSync(join(styles, f), "utf8"))).map(block)));
  const blocksOf = (f) => classesOf(stripComments(readFileSync(join(styles, f), "utf8"))).map(block);
  const utilities = new Set(BASE_FILES.flatMap(blocksOf));
  const owner = owners(list, styled, utilities);
  const deps = dependencies(list, owner, owner.declared);
  const order = layerOrder(files);

  const perSheet = new Map(); // hoja → nodos, en el orden de styles.css
  const opaque = []; // [{ name, node }]
  for (const f of files) {
    const tree = parse(stripComments(readFileSync(join(styles, f), "utf8")));
    for (const [sheet, nodes] of distribute(tree, owner, opaque)) {
      if (!perSheet.has(sheet)) perSheet.set(sheet, []);
      perSheet.get(sheet).push(...nodes);
    }
  }
  // @keyframes, @property y @page: con cada hoja que los nombra (repetidos son idénticos); si ninguna, en base.
  const opaqueBySheet = new Map();
  const text = new Map([...perSheet].map(([s, nodes]) => [s, declarations(nodes)]));
  for (const { name, node } of opaque) {
    const re = new RegExp(`(?<![\\w-])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])`);
    const users = [...text].filter(([, t]) => re.test(t)).map(([s]) => s);
    for (const s of users.length ? users : ["base"]) {
      if (!opaqueBySheet.has(s)) opaqueBySheet.set(s, []);
      opaqueBySheet.get(s).push(node);
    }
  }

  const header = (what) => `/* GENERADO por tools/component-styles.mjs a partir de zui/src/styles/. No editar. ${what} */`;
  const out = new Map();
  const baseNodes = [...(opaqueBySheet.get("base") ?? []), ...(perSheet.get("base") ?? [])];
  out.set(
    "base.css",
    `${header("Base común de las hojas por componente: requiere antes @zuccadev-labs/zuix-tokens/tokens.css.")}\n@layer ${order.join(", ")};\n${print(baseNodes)}\n`,
  );
  const sharedSheets = [...new Set([...owner.values()].filter((o) => o.shared).map((o) => o.sheet))].sort();
  const units = [
    ...list.map((c) => ({
      sheet: c.sheet,
      title: c.name,
      deps: [...new Set([...deps.get(c)].map((d) => d.sheet))].filter((s) => s !== c.sheet),
    })),
    ...sharedSheets.map((sheet) => ({ sheet, title: `Hoja compartida del bloque z-${sheet}`, deps: [] })),
  ];
  for (const u of units) {
    const own = [...(opaqueBySheet.get(u.sheet) ?? []), ...(perSheet.get(u.sheet) ?? [])];
    const imports = ["base", ...u.deps.sort()].map((s) => `@import "./${s}.css";`);
    out.set(`${u.sheet}.css`, `${header(u.title)}\n${imports.join("\n")}\n${own.length ? `${print(own)}\n` : ""}`);
  }
  for (const s of perSheet.keys()) if (!out.has(`${s}.css`)) fail(`reglas para ${s}.css, que no es ninguna hoja`);
  return { sheets: out, list, deps, owner, shared: sharedSheets };
}

/**
 * Escribe zui/dist/styles/components/ y sus reexportaciones en suite/styles/components/. Devuelve el número de hojas y
 * su tamaño total.
 */
export function writeComponentStyles() {
  const { sheets } = generate();
  for (const dir of [OUT, SUITE_OUT]) {
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
  }
  let bytes = 0;
  for (const [file, css] of sheets) {
    writeFileSync(join(OUT, file), css);
    writeFileSync(
      join(SUITE_OUT, file),
      `/* GENERADO por tools/component-styles.mjs. No editar. */\n@import "@zuccadev-labs/zuix-zui/styles/components/${file}";\n`,
    );
    bytes += Buffer.byteLength(css);
  }
  return { count: sheets.size, bytes, dir: posix(relative(root, OUT)) };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const r = writeComponentStyles();
  console.log(`✓ ${r.dir} · ${r.count} hojas · ${(r.bytes / 1024).toFixed(0)} kB`);
}
