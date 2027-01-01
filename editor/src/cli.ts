#!/usr/bin/env node
// Comando `zuix-editor`. Códigos de salida: 0, bien; 1, la página tiene errores; 2, uso.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { findNode, pathTo } from "@zuccadev-labs/zuix-zui/editor";
import { catalog, readPage } from "./page-file";
import { serve } from "./server";
import { STRUCTURES, TEMPLATES } from "./ui/starters";

const USAGE = `Uso:
  zuix-editor <página.json> [--css <hoja.css>]… [--public <carpeta>] [--brand <marca.json>] [--port <n>]
                                                               Abre el editor sobre el archivo
  zuix-editor check <página.json> [--json]                      Valida la página y sale con 1 si tiene errores
  zuix-editor blocks [Tipo]                                     Bloques disponibles, o el detalle de uno en JSON
  zuix-editor templates [id]                                    Secciones ya montadas, o el nodo de una en JSON
  zuix-editor selection <página.json>                           Qué bloque tiene elegido la persona, en JSON

Si la página o la marca no existen, se crean al guardar el primer cambio.`;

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
        brand: { type: "string" },
        css: { type: "string", multiple: true },
        port: { type: "string" },
        public: { type: "string" },
        json: { type: "boolean" },
        help: { type: "boolean", short: "h" },
      },
    });
  } catch (error) {
    return usage((error as Error).message);
  }
}

/** Dónde se apunta la dirección del editor abierto sobre una página, para que otro proceso lo encuentre. */
const notePath = (file: string) => {
  const real = existsSync(file) ? realpathSync(file) : join(realpathSync(dirname(file)), basename(file));
  return join(tmpdir(), `zuix-editor-${createHash("sha256").update(real).digest("hex").slice(0, 16)}`);
};
async function openEditor(file: string): Promise<{ selected: string | null; sizeClass: string | null } | null> {
  try {
    const url = readFileSync(notePath(file), "utf8");
    // La carpeta temporal es de todos: solo se sigue una dirección de esta máquina.
    if (!/^http:\/\/127\.0\.0\.1:\d+\/$/.test(url)) return null;
    return (await (await fetch(`${url}api/state`)).json()) as Awaited<ReturnType<typeof openEditor>>;
  } catch {
    return null;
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
} else if (first === "templates") {
  const all = [...STRUCTURES, ...TEMPLATES];
  if (second) {
    const found = all.find((t) => t.id === second);
    if (!found) usage(`no existe la plantilla «${second}»`);
    print(JSON.stringify(found.node, null, 2));
  } else print(all.map((t) => `${t.id} — ${t.title}`).join("\n"));
} else if (first === "selection") {
  if (!second) usage("hace falta una página");
  const file = resolve(second);
  const state = await openEditor(file);
  if (!state) {
    console.error(`✗ no hay un editor abierto sobre ${second}`);
    process.exitCode = 1;
  } else {
    const { document } = readPage(file);
    const node = document && state.selected ? findNode(document, state.selected) : null;
    print(JSON.stringify({ sizeClass: state.sizeClass, path: node && document ? pathTo(document, node.id) : null, node }, null, 2));
  }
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
  const publicDir = values.public && resolve(values.public);
  if (publicDir && !(existsSync(publicDir) && statSync(publicDir).isDirectory())) usage(`no existe la carpeta ${publicDir}`);
  const brand = values.brand && resolve(values.brand);
  if (brand && !existsSync(dirname(brand))) usage(`no existe la carpeta ${dirname(brand)}`);
  const assets = dirname(fileURLToPath(import.meta.url));
  const { url } = await serve({ file, css, port, publicDir, brand, assets, fonts: join(assets, "../../tokens/dist/fonts") });
  const note = notePath(file);
  rmSync(note, { force: true });
  writeFileSync(note, url, { mode: 0o600, flag: "wx" });
  process.on("exit", () => rmSync(note, { force: true }));
  for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => process.exit(0));
  print(`Editor de ${first}: ${url}\nCtrl C para cerrarlo.`);
}
