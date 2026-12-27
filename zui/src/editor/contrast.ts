// Medida de contraste de una marca en el navegador: el motor de `pnpm tokens` y de `zuix-brand`, con los datos que el
// catálogo copia de tokens (superficies, texto, pares, no texto y los usos reales de las hojas). Pura.
import { type Engine, createEngine, parseColor } from "@zuccadev-labs/zuix-tokens/brand/engine";
import type { BrandFile, CatalogTokens } from "./types";

export const parseCssColor = parseColor;

const engines = new WeakMap<CatalogTokens, Engine>();
function engineOf(tokens: CatalogTokens): Engine {
  let engine = engines.get(tokens);
  if (!engine) {
    const { uses, borders, pending, ...contrast } = tokens.contrast;
    // El motor lee el paquete de la primera carpeta de `file`; en el catálogo va delante de la clave (`zui:fg/bg`).
    const file = (key: string) => `${key.split(":")[0]}/`;
    engine = createEngine({
      base: { ...tokens.base, contrast: { ...contrast, ignore: [] } },
      uses: {
        text: uses.map((u) => ({ fg: u.fg, bg: u.bg, graphic: u.min === 3, selector: u.where, file: file(u.key) })),
        borders: borders.map((b) => ({ border: b.token, selector: b.where, file: file(b.key) })),
      },
      pending,
    });
    engines.set(tokens, engine);
  }
  return engine;
}

const resolvers = new WeakMap<CatalogTokens["base"], Engine>();
/** Valor de un token con sus referencias (`{accent}`, `{p.red-500}`) sustituidas, o `null`. Lanza con un ciclo. */
export function expandToken(name: string, brand: BrandFile, theme: "dark" | "light", base: CatalogTokens["base"]): string | null {
  let engine = resolvers.get(base);
  if (!engine) {
    engine = createEngine({ base: { ...base } });
    resolvers.set(base, engine);
  }
  return engine.expandToken(name, brand, theme);
}

export interface ContrastFailure {
  theme: "dark" | "light";
  /** Acento con nombre al que pertenece la medida; sin él, es del acento principal. */
  accent?: string;
  what: string;
  ratio: number;
  min: number;
  key?: string;
}

export interface ContrastReport {
  checked: number;
  failures: ContrastFailure[];
  /** Fallos que ya están anotados como pendientes en tokens (no invalidan la marca). */
  pending: ContrastFailure[];
  ok: boolean;
  /** Cada medida, si se pidió con `{ rows: true }`. */
  rows?: ContrastFailure[];
}

/**
 * Mide una marca en sus dos temas, con cada uno de sus acentos con nombre, con las reglas de `pnpm tokens`. Un token que
 * no es color lanza un error legible.
 */
export function checkContrast(brand: BrandFile, tokens: CatalogTokens, o: { rows?: boolean } = {}): ContrastReport {
  // Copia: el motor guarda lo medido por objeto y el editor cambia el suyo.
  const report = engineOf(tokens).checkContrast(structuredClone(brand));
  const row = ({ theme, accent, what, ratio, min, key }: (typeof report.rows)[number]): ContrastFailure => ({
    theme,
    ...(accent ? { accent } : {}),
    what,
    ratio,
    min,
    ...(key ? { key } : {}),
  });
  return {
    checked: report.checked,
    failures: report.failures.map(row),
    pending: report.pending.map(row),
    ok: report.failures.length === 0,
    ...(o.rows ? { rows: report.rows.map(row) } : {}),
  };
}
