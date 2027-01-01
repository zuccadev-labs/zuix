// El archivo de la marca del proyecto: el mismo que lee `zuix-brand`. Se puede guardar con el contraste a medias, porque la
// hoja no se genera hasta que llega; lo que no se guarda es un archivo mal formado.
import { basename, dirname } from "node:path";
import { compileBrand } from "@zuccadev-labs/zuix-tokens/brand";
import type { BrandFile } from "@zuccadev-labs/zuix-zui/editor";
import { externalFonts } from "../../tokens/src/fonts.mjs";
import { catalog, digest, readText, type SaveResult, writeJson } from "./page-file";

export interface BrandState {
  /** Huella del contenido del archivo; vacía si aún no existe. */
  hash: string;
  /** `null` si el archivo no se puede abrir: `error` dice por qué. */
  document: BrandFile | null;
  error?: string;
}

/** Lo que impide abrir la marca: todo menos el contraste, que es lo que se viene a arreglar. */
const problemOf = (brand: unknown) =>
  compileBrand(brand)
    .problems.filter((p) => p.code !== "contrast")
    .map((p) => (p.path ? `${p.path}: ${p.message}` : p.message))
    .join("; ");

/** `acme.brand.json` es la marca «acme». */
const nameOf = (path: string) =>
  basename(path)
    .replace(/(\.brand)?\.json$/i, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^[^a-z]+|-$/g, "") || "brand";

export function readBrand(path: string): BrandState {
  const text = readText(path);
  if (text === null) {
    const start = catalog.tokens.brandFiles[catalog.tokens.defaultBrand] as BrandFile;
    const name = nameOf(path);
    return { hash: "", document: { ...structuredClone(start), name, label: name } };
  }
  const hash = digest(text);
  try {
    const brand = JSON.parse(text) as BrandFile;
    const error = problemOf(brand);
    return error ? { hash, document: null, error } : { hash, document: brand };
  } catch (error) {
    return { hash, document: null, error: (error as Error).message };
  }
}

export function saveBrand(path: string, brand: BrandFile, base: string): SaveResult {
  const message = problemOf(brand);
  return message ? { ok: false, reason: "invalid", message } : writeJson(path, brand, base);
}

/** Las fuentes que `zuix-brand` metería en la hoja, para verlas en el lienzo, y las que no encuentra. */
export function fontsOf(path: string, brand: BrandFile, shipped: string) {
  const { css, files, problems } = externalFonts(brand, dirname(path), shipped);
  return { css, files, problems: problems.map((p) => p.message) };
}
