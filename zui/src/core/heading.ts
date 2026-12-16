// Nivel del título de un componente (`headingLevel`): lo elige la aplicación según dónde lo coloca, para que la
// jerarquía de encabezados no salte niveles. Sin React, el atributo `data-heading-level`. Sin efectos al importar.

/** Niveles admitidos: el `h1` es de la página. */
export type HeadingLevel = 2 | 3 | 4 | 5 | 6;

/**
 * Nivel válido a partir de una prop o de un atributo (`"4"`). Lo que no es un entero de 2 a 6 da `fallback`, el
 * nivel que el componente usaba antes de admitir la prop.
 */
export function headingLevel(value: unknown, fallback: HeadingLevel): HeadingLevel {
  const n = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  return typeof n === "number" && Number.isInteger(n) && n >= 2 && n <= 6 ? (n as HeadingLevel) : fallback;
}

/** Etiqueta del título: `h2`…`h6`. */
export const headingTag = (level: HeadingLevel) => `h${level}` as const;
