export interface BrandFontFace {
  /** Nombre de la familia, igual que en la pila. */
  family: string;
  /** Ruta de un .woff2 relativa al archivo de marca, dentro de su carpeta. */
  src: string;
  /** Peso («400») o rango de una fuente variable («100 900»). */
  weight: string;
}

/** Archivo de marca (`schema/brand.schema.json`). */
export interface Brand {
  $schema?: string;
  name: string;
  label?: string;
  primitives: Record<string, string>;
  fonts: { display?: string; sans: string; mono: string; faces?: BrandFontFace[] };
  scale?: Record<string, string>;
  component?: Record<string, string>;
  accents?: Record<
    string,
    { dark: string; light: string; solid?: { dark?: string; light?: string }; text?: { dark?: string; light?: string } }
  >;
  themes: { dark: Record<string, string>; light: Record<string, string> };
}

export interface BrandProblem {
  /** Qué falla: la forma del archivo, un token, una referencia, un color que no se puede medir, el contraste, un acento o una fuente. */
  code: "schema" | "token" | "reference" | "color" | "contrast" | "accent" | "font";
  /** Dónde está en el archivo de marca, como `themes.dark.fg-muted`. */
  path: string;
  message: string;
  theme?: "dark" | "light";
  /** Acento con nombre al que afecta. */
  accent?: string;
  /** En `contrast`: el par medido, su razón y el mínimo que pide. */
  what?: string;
  ratio?: number;
  min?: number;
}

export interface BrandContrastFailure {
  theme: "dark" | "light";
  accent?: string;
  what: string;
  ratio: number;
  min: number;
}

export interface CompiledBrand {
  /** Hoja con los tokens en `:root`, o null si hay problemas. No carga las fuentes. */
  css: string | null;
  /** Familias que la marca pide primero en cada pila: hay que cargarlas. */
  families: string[];
  problems: BrandProblem[];
  contrast: { checked: number; failures: BrandContrastFailure[] };
}

/** Comprueba una marca, mide su contraste en los dos temas y escribe su CSS. Un dato de fuera vale: se valida entero. */
export function compileBrand(brand: Brand | unknown): CompiledBrand;
