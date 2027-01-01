// El archivo de la página: leer, validar y guardar sin pisar lo que haya escrito otro (el agente o la persona).
// La versión es la huella del contenido: quien guarda dice sobre cuál trabajó y, si ya no es la del disco, no se escribe.
import { createHash } from "node:crypto";
import { readFileSync, realpathSync, renameSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import {
  type Catalog,
  createDocument,
  type Issue,
  migrateDocument,
  type PageDocument,
  validateDocument,
} from "@zuccadev-labs/zuix-zui/editor";
import data from "@zuccadev-labs/zuix-zui/editor/catalog.json";

export const catalog = data as unknown as Catalog;

export interface PageState {
  /** Huella del contenido del archivo; vacía si aún no existe. */
  hash: string;
  /** `null` si el archivo no se puede abrir: `error` dice por qué. */
  document: PageDocument | null;
  error?: string;
  issues: Issue[];
}

export const digest = (text: string) => createHash("sha256").update(text).digest("hex");

/** Lo que impide pintar la página. Un nombre accesible o un hijo que falta se avisan, pero dejan seguir editando. */
export const isBlocking = (issue: Issue) =>
  issue.severity === "error" && !issue.code.startsWith("a11y.") && issue.code !== "nesting.required";

export function readText(path: string): string | null {
  try {
    return readFileSync(path, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export function readPage(path: string): PageState {
  const text = readText(path);
  if (text === null) return { hash: "", document: createDocument(), issues: [] };
  const hash = digest(text);
  try {
    const { document } = migrateDocument(JSON.parse(text));
    const { errors, warnings } = validateDocument(document, catalog);
    const issues = [...errors, ...warnings];
    const blocking = errors.filter(isBlocking);
    if (blocking.length) return { hash, document: null, error: blocking.map((i) => i.message).join("; "), issues };
    return { hash, document, issues };
  } catch (error) {
    return { hash, document: null, error: error instanceof Error ? error.message : String(error), issues: [] };
  }
}

export type SaveResult = { ok: true; hash: string } | { ok: false; reason: "conflict" | "invalid"; message: string };

export function savePage(path: string, document: PageDocument, base: string): SaveResult {
  const blocking = validateDocument(document, catalog).errors.filter(isBlocking);
  if (blocking.length) return { ok: false, reason: "invalid", message: blocking.map((i) => i.message).join("; ") };
  return writeJson(path, document, base);
}

/** Escribe el archivo solo si en el disco sigue la versión sobre la que se trabajó. */
export function writeJson(path: string, value: unknown, base: string): SaveResult {
  const current = readText(path);
  if ((current === null ? "" : digest(current)) !== base)
    return { ok: false, reason: "conflict", message: "el archivo cambió desde que se abrió" };
  const text = `${JSON.stringify(value, null, 2)}\n`;
  // Archivo temporal y cambio de nombre: el agente nunca lo lee a medio escribir. Un enlace se respeta.
  const target = current === null ? path : realpathSync(path);
  const temp = join(dirname(target), `.${basename(target)}.${process.pid}.tmp`);
  writeFileSync(temp, text, current === null ? undefined : { mode: statSync(target).mode });
  renameSync(temp, target);
  return { ok: true, hash: digest(text) };
}
