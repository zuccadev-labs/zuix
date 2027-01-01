// Motor de marcas. Lo comparten el comando zuix-brand y el editor de zui; no es contrato público (docs/package/03).
import type { Brand, BrandProblem } from "./brand.mjs";

type Theme = "dark" | "light";

export interface EngineRow {
  theme: Theme;
  accent?: string;
  where: string;
  what: string;
  ratio: number;
  min: number;
  key?: string;
}

export interface EngineData {
  base: Record<string, unknown>;
  schema?: unknown;
  uses?: {
    text: { fg: string; bg?: string; graphic?: boolean; selector: string; file: string }[];
    borders: { border: string; selector: string; file: string }[];
  };
  pending?: string[];
  colors?: string[];
}

export interface Engine {
  /** Valor resuelto de un token, o null si no existe. Lanza con una referencia circular. */
  expandToken(name: string, brand: Brand, theme: Theme): string | null;
  /** Lanza si un token que la medida necesita no es un color. Los resultados se guardan por objeto: pasa una copia. */
  checkContrast(brand: Brand): { checked: number; rows: EngineRow[]; failures: EngineRow[]; pending: EngineRow[] };
  /** Hoja de una marca en `root`, sin comprobarla; los acentos con nombre, en cada una de `roots`. Lanza si un valor no se puede leer. */
  brandBlocks(brand: Brand, root: string, roots: string[]): string;
  resolveAccents(brand: Brand): { accents: { name: string }[]; problems: BrandProblem[] };
}

export function createEngine(data: EngineData): Engine;
/** [r, g, b, a] con r, g, b en 0–255 y a en 0–1, o null si no es un color que se sepa medir. */
export function parseColor(value: string): [number, number, number, number] | null;
