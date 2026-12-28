#!/usr/bin/env node
// Comando `zuix-editor`. Códigos de salida: 0, bien; 1, la página tiene errores; 2, uso.
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { catalog, readPage } from "./page-file";
import { serve } from "./server";

const USAGE = `Uso:
  zuix-editor <página.json> [--css <hoja.css>]… [--port <n>]   Abre el editor sobre el archivo
  zuix-editor check <página.json> [--json]                      Valida la página y sale con 1 si tiene errores
  zuix-editor blocks [Tipo]                                     Bloques disponibles, o el detalle de uno en JSON

Si la página no existe, se crea al guardar el primer cambio.`;

// biome-ignore lint/suspicious/noConsole: es la salida del comando.
const print = (text: string) => console.log(text);
function usage(message?: string): never {
  if (message) console.error(`✗ ${message}\n\n${USAGE}`);
  else print(USAGE);
  process.exit(message ? 2 : 0);
}

function args() {
  try {
    return parseArgs({
      allowPositionals: true,
      options: {
        css: { type: "string", multiple: true },
        port: { type: "string" },
        json: { type: "boolean" },
        help: { type: "boolean", short: "h" },
      },
    });
  } catch (error) {
    return usage((error as Error).message);
  }
}

const { values, positionals } = args();
if (values.help) usage();
const [first, second] = positionals;

if (first === "blocks") {
  const usable = catalog.blocks.filter((b) => b.html !== "none");
  if (second) {
    const block = usable.find((b) => b.type === second);
    if (!block) usage(`no existe el bloque «${second}»`);
    print(JSON.stringify(block, null, 2));
  } else print(usable.map((b) => `${b.type} — ${b.description}`).join("\n"));
} else if (first === "check") {
  if (!second) usage("hace falta una página");
  if (!existsSync(second)) usage(`no existe ${second}`);
  const { error, issues } = readPage(resolve(second));
  const failed = Boolean(error) || issues.some((i) => i.severity === "error");
  process.exitCode = failed ? 1 : 0;
  if (values.json) print(JSON.stringify({ ok: !failed, ...(error ? { error } : {}), issues }, null, 2));
  else {
    for (const i of issues) print(`${i.severity === "error" ? "✗" : "!"} ${i.pointer} [${i.code}] ${i.message}`);
    if (error && !issues.length) print(`✗ ${error}`);
    if (!failed) print(`✓ ${second} es válida`);
  }
} else {
  if (!first || second) usage("hace falta una página");
  const port = values.port === undefined ? 0 : Number(values.port);
  if (!Number.isInteger(port) || port < 0 || port > 65535) usage(`puerto no válido: ${values.port}`);
  const css = (values.css ?? []).map((path) => resolve(path));
  for (const path of css) if (!existsSync(path)) usage(`no existe ${path}`);
  const file = resolve(first);
  if (!existsSync(dirname(file))) usage(`no existe la carpeta ${dirname(file)}`);
  const { url } = await serve({ file, css, port, assets: dirname(fileURLToPath(import.meta.url)) });
  print(`Editor de ${first}: ${url}\nCtrl C para cerrarlo.`);
}
