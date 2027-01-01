#!/usr/bin/env node
// Genera el contrato HTML de zui y zout: <paquete>/html.json.
// Renderiza cada ejemplo de los manifiestos con el binding de React y guarda el marcado resultante,
// de modo que el HTML documentado para otros frameworks es exactamente el que produce la implementación.
// Los iconos se escriben como <z-icon name="…">. Un manifiesto puede fijar el marcado a mano con el campo
// `html` (lista de { title, code }): se usa en lo que React monta por portal y no aparece en el render estático.
//
// El resultado no depende de la máquina: el proceso principal no renderiza, lanza dos hijos con la
// configuración regional y la zona horaria fijadas por entorno (el ICU de Node las lee al arrancar).
// El canónico (en-US, UTC) da el contrato; la sonda (de-DE, Asia/Tokyo) renderiza lo mismo y, si un
// ejemplo cambia, falla: ese ejemplo formatea números o fechas sin fijar `locale` (o `timeZone`).
import { build, transformSync } from "esbuild";
import { execFile } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const tmp = join(root, ".tmp");
mkdirSync(tmp, { recursive: true });

const ENVS = {
  canonical: { LANG: "en_US.UTF-8", LC_ALL: "en_US.UTF-8", TZ: "UTC" },
  probe: { LANG: "de_DE.UTF-8", LC_ALL: "de_DE.UTF-8", TZ: "Asia/Tokyo" },
};
if (!process.env.ZUIX_HTML_MODE) {
  const run = (mode) =>
    promisify(execFile)(process.execPath, [fileURLToPath(import.meta.url)], {
      env: { ...process.env, LANGUAGE: "", ...ENVS[mode], ZUIX_HTML_MODE: mode },
      maxBuffer: 256 * 1024 * 1024,
    }).then(({ stdout }) => JSON.parse(stdout));
  const [canonical, probe] = await Promise.all([run("canonical"), run("probe")]);
  if (canonical.locale !== "en-US" || canonical.timeZone !== "UTC") {
    console.error(`✗ El render canónico no quedó en en-US/UTC (${canonical.locale}, ${canonical.timeZone}).`);
    process.exit(1);
  }
  const drift = [];
  for (const [pkg, components] of Object.entries(canonical.packages)) {
    for (const [name, c] of Object.entries(components.result)) {
      const other = probe.packages[pkg]?.result[name]?.examples ?? [];
      c.examples.forEach((ex, i) => {
        if (other[i]?.html !== ex.html) drift.push(`${pkg}/${name}: "${ex.title}"`);
      });
    }
  }
  for (const [pkg, { result, count }] of Object.entries(canonical.packages)) {
    writeFileSync(
      join(root, pkg, "html.json"),
      `${JSON.stringify({ name: `@zuccadev-labs/zuix-${pkg}`, note: "Contrato HTML: marcado que producen los componentes. Iconos como <z-icon>. `behavior`: none = solo CSS; dom = necesita @zuccadev-labs/zuix-zui/dom (layouts de zout: @zuccadev-labs/zuix-zout/dom); react = hoy solo disponible en el binding de React.", components: result }, null, 1)}\n`,
    );
    console.log(`${pkg}: ${Object.keys(result).length} de ${count} componentes con contrato HTML`);
  }
  const { total, manual, skipped } = canonical;
  const verbose = process.argv.includes("--verbose");
  if (skipped.length && verbose) console.log(skipped.map((s) => `· ${s}`).join("\n"));
  console.log(
    `✓ ${total} ejemplos (${manual} escritos a mano) · ${skipped.length} sin marcado estático${verbose ? "" : " (--verbose para verlos)"}`,
  );
  if (drift.length) {
    console.error(
      `✗ ${drift.length} ejemplos cambian con la configuración regional o la zona horaria de la máquina. Fija \`locale\` (y \`timeZone\` si muestra horas) en el ejemplo:\n${drift.map((d) => `  · ${d}`).join("\n")}`,
    );
    process.exit(1);
  }
  process.exit(0);
}
// Hijo: stdout lleva solo el JSON del resultado.
console.log = console.error;

// Entrada: expone los componentes y el render estático. Se empaqueta para poder ejecutar TSX desde Node.
// Va por stdin con `resolveDir` en zui/ (resuelve react desde sus dependencias): no se escribe ningún archivo
// temporal dentro del fuente, así que dos ejecuciones a la vez o una interrupción no dejan restos.
const entry = `
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import "../zicon/src/all";
import { Icon } from "../zicon/src/core";
import * as zui from "./src/index";
import * as zout from "../zout/src/index";
export { React, renderToStaticMarkup, zui, zout, Icon };
`;
const bundle = join(tmp, `html-entry-${process.pid}.cjs`);
await build({
  stdin: { contents: entry, resolveDir: join(root, "zui"), sourcefile: "html-entry.tsx", loader: "tsx" },
  outfile: bundle,
  bundle: true,
  format: "cjs",
  platform: "node",
  jsx: "automatic",
  logLevel: "error",
  define: { "process.env.NODE_ENV": '"production"' },
});
const { React, renderToStaticMarkup, zui, zout, Icon } = createRequire(import.meta.url)(bundle);
rmSync(bundle, { force: true });

// Identificadores que el ejemplo no define (datos, manejadores): un sustituto inerte.
// biome-ignore lint/complexity/useArrowFunction: React instancia el sustituto con `new` cuando hace de componente; una flecha no es construible.
const stub = new Proxy(function () {}, {
  get: (_, key) =>
    key === Symbol.iterator
      ? function* () {}
      : key === "map" || key === "filter"
        ? () => []
        : key === "length"
          ? 0
          : key === Symbol.toPrimitive
            ? () => ""
            : key === "then" || key === "$$typeof"
              ? undefined
              : stub,
  apply: () => stub,
});
// `Icon` (zicon) también: los ejemplos lo usan como contenido de adornos y de Swap.
const components = { ...zui, ...zout, Icon };
const scope = new Proxy(
  {},
  {
    has: () => true,
    get: (_, key) =>
      key === Symbol.unscopables
        ? undefined
        : key === "React"
          ? React
          : key in components
            ? components[key]
            : key in React
              ? React[key]
              : key in globalThis
                ? globalThis[key]
                : stub,
  },
);
const jsx = (code) => transformSync(code, { loader: "jsx", jsx: "transform" }).code.trim().replace(/;$/, "");

function render(code) {
  const named = /^function\s+([A-Z]\w*)\s*\(/.exec(code);
  const body = named ? `${jsx(code)}; return React.createElement(${named[1]});` : `return (${jsx(`<>${code}</>`)});`;
  const element = new Function("scope", `with (scope) { ${body} }`)(scope);
  return renderToStaticMarkup(element);
}

// Donde el espacio en blanco se pinta (`pre`, `white-space: pre-wrap`) o separa palabras (un párrafo con enlaces o
// código) el marcado va tal cual: un sangrado se vería.
const RAW =
  /^<(?:(?:pre|p)\b|[^>]*\bclass="[^"]*\bz-(?:message__text|tool-call__code|terminal__line|code-viewer__text|diff__code|editable__preview)\b)/;
const VOID = new Set(["input", "img", "br", "hr", "path", "source", "col", "meta", "link"]);
function tidy(html) {
  // Iconos: el elemento <z-icon> dibuja el mismo SVG.
  html = html.replace(/<svg\b([^>]*\bclass="z-icon")[^>]*>.*?<\/svg>/g, (svg, _a) => {
    const at = (name) => new RegExp(`\\b${name}="([^"]*)"`).exec(svg)?.[1];
    const variant = at("data-variant") === "solid" ? ' variant="solid"' : "";
    const label = at("aria-label") ? ` label="${at("aria-label")}"` : "";
    return `<z-icon name="${at("data-icon")}"${variant} size="${at("width")}"${label}></z-icon>`;
  });
  // El acordeón nace sin animación (`style="animation:none"` hasta el primer cambio): no es parte del contrato.
  html = html.replace(/ style="animation:none"/g, "");
  const out = [];
  let depth = 0;
  let raw = 0;
  for (const token of html.split(/(<[^>]+>)/).filter((t) => t !== "")) {
    const opens = token.startsWith("<") && !token.startsWith("</") && !token.endsWith("/>") && !VOID.has(/^<([\w-]+)/.exec(token)?.[1]);
    if (raw) {
      out.at(-1).text += token;
      raw += opens ? 1 : token.startsWith("</") ? -1 : 0;
      continue;
    }
    if (opens && RAW.test(token)) {
      const parent = out.at(-1);
      if (parent?.open && !parent.closed) parent.inline = false;
      out.push({ depth, text: token, open: false, inline: false, closed: true });
      raw = 1;
      continue;
    }
    if (token.startsWith("</")) depth -= 1;
    const last = out[out.length - 1];
    // <tag></tag> y <tag>texto</tag> en una sola línea.
    if (token.startsWith("</") && last && last.depth === depth && !last.closed && last.inline) {
      last.text += token;
      last.closed = true;
      continue;
    }
    if (!token.startsWith("<") && last && last.open && !last.closed) {
      last.text += token;
      continue;
    }
    // El punto tras un enlace va pegado a él: en otra línea se pintaba con un espacio delante.
    if (last && /^[.,;:!?)]/.test(token)) {
      last.text += token;
      continue;
    }
    out.push({ depth, text: token, open: opens, inline: opens, closed: !opens });
    if (last?.open && !last.closed) last.inline = false;
    if (opens) depth += 1;
  }
  return out.map((l) => "  ".repeat(Math.max(0, l.depth)) + l.text).join("\n");
}

// Marcado cuyo estado cambia con interacción: lo mueve @zuccadev-labs/zuix-zui/dom.
const DOM = /role="(?:tab|switch|checkbox|radio)"|aria-pressed=|z-accordion__trigger/;
let total = 0,
  manual = 0;
const skipped = [];
const packages = {};
for (const pkg of ["zui", "zout"]) {
  const manifest = JSON.parse(readFileSync(join(root, pkg, "manifest.json"), "utf8"));
  const result = {};
  for (const c of manifest.components) {
    const examples = [];
    if (Array.isArray(c.html)) {
      for (const ex of c.html) {
        examples.push({ title: ex.title, html: ex.code, source: "manual", ...(ex.script ? { script: ex.script } : {}) });
        manual += 1;
      }
    } else {
      for (const ex of c.examples ?? []) {
        try {
          const html = tidy(render(ex.code));
          if (html.trim()) examples.push({ title: ex.title, html, source: "generated" });
          else skipped.push(`${pkg}/${c.name}: "${ex.title}" no produce marcado estático`);
        } catch (error) {
          skipped.push(`${pkg}/${c.name}: "${ex.title}" (${String(error.message).split("\n")[0].slice(0, 90)})`);
        }
      }
    }
    if (examples.length) {
      result[c.name] = {
        group: c.group,
        classes: c.classes,
        behavior:
          c.behavior ??
          (DOM.test(examples.map((e) => e.html).join(""))
            ? "dom"
            : pkg === "zui" && ["overlay", "carousel"].includes(c.group)
              ? "react"
              : "none"),
        examples,
      };
      total += examples.length;
    } else skipped.push(`${pkg}/${c.name}: sin contrato HTML`);
  }
  packages[pkg] = { result, count: manifest.components.length };
}
process.stdout.write(JSON.stringify({ ...Intl.DateTimeFormat().resolvedOptions(), packages, total, manual, skipped }));
