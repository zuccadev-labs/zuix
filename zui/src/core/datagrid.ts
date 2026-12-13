// Funciones de DataTable que no son orden ni selección: filtro por columna, CSV, ancho de columna y desplazamiento de
// las columnas fijadas. Puro, sin documento: lo usan el binding de React y el modo DOM.

import { fold } from "./search";

/**
 * Textos de DataTable (espacio de nombres `dataTable`). Plantillas: `{n}` es un número de fila o de filas, `{column}`
 * el título de la columna. Cada uno se cambia también con su prop (`rangeLabel`, `filterLabel`…).
 */
export const DATA_TABLE_LABELS = {
  empty: "No data",
  sort: "Sort",
  selectAll: "Select all rows",
  selectRow: "Select row {n}",
  selected: "{n} selected",
  range: "{from}–{to} of {total}",
  pagination: "Pagination",
  filter: "Filter {column}",
  resize: "Resize {column}",
  export: "Export CSV",
  edit: "Edit {column}",
  detail: "Details of row {n}",
  expand: "Expand",
  moveColumn: "Move {column}",
};
export type DataTableTexts = typeof DATA_TABLE_LABELS;

/** Coincide si cada palabra de `query` aparece en `text` (sin acentos ni mayúsculas). Vacío coincide siempre. */
export function matchesFilter(text: string, query: string): boolean {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const haystack = fold(text);
  return words.every((w) => haystack.includes(w));
}

/** Filtro de una columna: texto que debe aparecer en la celda, o lista de valores exactos (uno de ellos). */
export type FilterQuery = string | readonly string[];

/** Un filtro está activo si tiene texto (sin contar espacios) o al menos un valor en la lista. */
export const isActiveFilter = (query: FilterQuery | undefined): boolean =>
  typeof query === "string" ? query.trim() !== "" : Array.isArray(query) && query.length > 0;

/**
 * Coincide con un filtro: el texto, como `matchesFilter` sobre el texto de la celda; la lista, si el valor de la celda
 * es exactamente uno de ellos (los valores no se pliegan: son identificadores).
 */
export function matchesQuery(text: string, value: string, query: FilterQuery): boolean {
  if (typeof query === "string") return matchesFilter(text, query);
  return query.length === 0 || query.includes(value);
}

/**
 * Filas que cumplen todos los filtros (`{ clave de columna: texto | valores }`). `textOf` da el texto de la celda;
 * `listValueOf`, el valor con el que se compara una lista (por defecto, el mismo texto).
 */
export function filterRows<T>(
  rows: readonly T[],
  filters: Readonly<Record<string, FilterQuery>>,
  textOf: (row: T, key: string) => string,
  listValueOf: (row: T, key: string) => string = textOf,
): T[] {
  const active = Object.entries(filters).filter(([, q]) => isActiveFilter(q));
  if (!active.length) return [...rows];
  return rows.filter((row) =>
    active.every(([key, q]) => (typeof q === "string" ? matchesFilter(textOf(row, key), q) : q.includes(listValueOf(row, key)))),
  );
}

export type CsvCell = string | number | boolean | Date | null | undefined;

/**
 * CSV (RFC 4180): comillas cuando hace falta, comillas dobladas y CRLF entre filas. Un texto que empieza por `=`,
 * `+`, `-`, `@`, tabulador o retorno se antepone con `'` para que una hoja de cálculo no lo ejecute como fórmula.
 */
export function toCSV(rows: readonly (readonly CsvCell[])[], separator = ","): string {
  const cell = (v: CsvCell): string => {
    if (v === null || v === undefined) return "";
    let s = v instanceof Date ? (Number.isNaN(v.getTime()) ? "" : v.toISOString()) : String(v);
    if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",\r\n]/.test(s) || s.includes(separator) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return rows.map((r) => r.map(cell).join(separator)).join("\r\n");
}

/** Ancho de columna acotado y redondeado. */
export const clampWidth = (w: number, min = 48, max = 1200): number =>
  Math.round(Math.min(max, Math.max(min, Number.isFinite(w) ? w : min)));

/** Desplazamiento (px) de cada columna fijada al inicio: la suma de los anchos de las fijadas anteriores. */
export function pinOffsets(widths: readonly number[], pinned: readonly boolean[]): number[] {
  let x = 0;
  return widths.map((w, i) => {
    const at = x;
    if (pinned[i]) x += w;
    return pinned[i] ? at : 0;
  });
}
