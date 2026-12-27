#!/usr/bin/env node
// Comando `zuix-brand`: convierte un archivo de marca en su hoja de tokens con las fuentes dentro.
// Con cualquier problema no escribe nada. Códigos de salida: 0, bien; 1, la marca o la salida tienen problemas; 2, uso.
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { compileBrand } from "./brand.mjs";
import { externalFonts } from "./fonts.mjs";

const USAGE = `Uso: zuix-brand <marca.json> --out <carpeta> [--no-fonts] [--check] [--json]

  --out <carpeta>  Carpeta de salida: <nombre>.css y fonts/
  --no-fonts       No incluye las fuentes: las carga la aplicación
  --check          No escribe; falla si la salida no está al día
  --json           Resultado en JSON: { ok, files, problems }`;

function usage(message) {
  console.error(message ? `✗ ${message}\n\n${USAGE}` : USAGE);
  process.exit(message ? 2 : 0);
}

let args;
try {
  args = parseArgs({
    allowPositionals: true,
    options: {
      out: { type: "string" },
      "no-fonts": { type: "boolean" },
      check: { type: "boolean" },
      json: { type: "boolean" },
      help: { type: "boolean", short: "h" },
    },
  });
} catch (error) {
  usage(error.message);
}
const { values: options, positionals } = args;
if (options.help) usage();
if (positionals.length !== 1) usage("hace falta un archivo de marca");
if (!options.out) usage("falta --out");

const [input] = positionals;
const out = resolve(options.out);

function finish(problems, files = []) {
  // `exitCode` y no `exit()`: por una tubería, salir de golpe cortaría un JSON largo.
  process.exitCode = problems.length ? 1 : 0;
  if (options.json) console.log(JSON.stringify({ ok: !problems.length, files, problems }, null, 2));
  else if (problems.length) {
    const line = (p) => `✗ ${p.path ? `${p.path}: ` : ""}${p.message}`;
    console.error(`${problems.map(line).join("\n")}\n\n${problems.length} problema(s) en ${input}. No se ha escrito nada.`);
  } else if (options.check) console.log(`✓ ${options.out} al día (${files.length} archivos)`);
  else console.log(`✓ ${files.length} archivos en ${options.out}: ${files[0]}${files.length > 1 ? " y sus fuentes" : ""}`);
}

function main() {
  let brand;
  let dir;
  try {
    brand = JSON.parse(readFileSync(input, "utf8"));
    dir = dirname(realpathSync(input));
  } catch (error) {
    return finish([{ code: "schema", path: "", message: `no se puede leer ${input}: ${error.message}` }]);
  }
  const { css, problems } = compileBrand(brand);
  if (css === null) return finish(problems);
  const files = {};
  let faces = "";
  if (!options["no-fonts"]) {
    const fonts = externalFonts(brand, dir, fileURLToPath(new URL("../dist/fonts", import.meta.url)));
    if (fonts.problems.length) return finish(fonts.problems);
    faces = `${fonts.css}\n`;
    Object.assign(files, fonts.files);
  }
  const names = [`${brand.name}.css`, ...Object.keys(files)];
  // Las fuentes van detrás de la primera línea, que es la cabecera.
  const body = css.indexOf("\n") + 1;
  files[names[0]] = Buffer.from(css.slice(0, body) + faces + css.slice(body));
  if (options.check) {
    const current = (name) => {
      try {
        return readFileSync(join(out, name));
      } catch {
        return null;
      }
    };
    const stale = names.filter((name) => !current(name)?.equals(files[name]));
    return finish(
      stale.map((name) => ({ code: "stale", path: name, message: "no está al día: ejecuta zuix-brand sin --check" })),
      names,
    );
  }
  for (const name of names) {
    mkdirSync(dirname(join(out, name)), { recursive: true });
    writeFileSync(join(out, name), files[name]);
  }
  finish([], names);
}

main();
