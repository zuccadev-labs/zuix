// OTPInput: estados de verificación y variante `matrix`. Glifos de 5×7 puntos con su orden de trazo, el check de
// puntos del estado `verified` y el reparto del vuelo de los puntos de los dígitos al check. Datos y cálculo puros:
// los usan el binding de React, el modo sin framework (dom/forms-controls) y la animación (core/otp-seal).
// Sin efectos al importar.

/** Estados de verificación que fija la aplicación. */
export const OTP_STATUSES = ["idle", "verifying", "verified", "error"] as const;
export type OtpStatus = (typeof OTP_STATUSES)[number];
export const isOtpStatus = (value: unknown): value is OtpStatus => OTP_STATUSES.includes(value as OtpStatus);

/** Textos de OTPInput: el aviso al empezar a verificar y la palabra del estado verificado. */
export const OTP_LABELS = {
  verifying: "Verifying code",
  verified: "Verified",
};
export type OtpLabels = typeof OTP_LABELS;

export const MATRIX_COLS = 5;
export const MATRIX_ROWS = 7;

/** Un punto de la rejilla de una casilla: columna, fila y posición en el orden en que se enciende. */
export interface MatrixDot {
  x: number;
  y: number;
  i: number;
}

// Rejilla de 5×7 de cada carácter, fila a fila («1» encendido). Trazos de las pantallas de matriz de puntos de
// siempre: el «3» de tapa plana y el «4» abierto del vídeo de referencia.
const GLYPHS: Record<string, string> = {
  "0": "01110 10001 10011 10101 11001 10001 01110",
  "1": "00100 01100 00100 00100 00100 00100 01110",
  "2": "01110 10001 00001 00010 00100 01000 11111",
  "3": "11111 00010 00100 00010 00001 10001 01110",
  "4": "00010 00110 01010 10010 11111 00010 00010",
  "5": "11111 10000 11110 00001 00001 10001 01110",
  "6": "00110 01000 10000 11110 10001 10001 01110",
  "7": "11111 00001 00010 00100 01000 01000 01000",
  "8": "01110 10001 10001 01110 10001 10001 01110",
  "9": "01110 10001 10001 01111 00001 00010 01100",
  A: "01110 10001 10001 11111 10001 10001 10001",
  B: "11110 10001 10001 11110 10001 10001 11110",
  C: "01110 10001 10000 10000 10000 10001 01110",
  D: "11100 10010 10001 10001 10001 10010 11100",
  E: "11111 10000 10000 11110 10000 10000 11111",
  F: "11111 10000 10000 11110 10000 10000 10000",
  G: "01110 10001 10000 10111 10001 10001 01111",
  H: "10001 10001 10001 11111 10001 10001 10001",
  I: "01110 00100 00100 00100 00100 00100 01110",
  J: "00111 00010 00010 00010 00010 10010 01100",
  K: "10001 10010 10100 11000 10100 10010 10001",
  L: "10000 10000 10000 10000 10000 10000 11111",
  M: "10001 11011 10101 10101 10001 10001 10001",
  N: "10001 10001 11001 10101 10011 10001 10001",
  O: "01110 10001 10001 10001 10001 10001 01110",
  P: "11110 10001 10001 11110 10000 10000 10000",
  Q: "01110 10001 10001 10001 10101 10010 01101",
  R: "11110 10001 10001 11110 10100 10010 10001",
  S: "01111 10000 10000 01110 00001 00001 11110",
  T: "11111 00100 00100 00100 00100 00100 00100",
  U: "10001 10001 10001 10001 10001 10001 01110",
  V: "10001 10001 10001 10001 10001 01010 00100",
  W: "10001 10001 10001 10101 10101 10101 01010",
  X: "10001 10001 01010 00100 01010 10001 10001",
  Y: "10001 10001 10001 01010 00100 00100 00100",
  Z: "11111 00001 00010 00100 01000 10000 11111",
};
/** Carácter oculto (`mask`): un punto grueso en el centro de la casilla. */
const MASK = "00000 00000 01110 01110 01110 00000 00000";

/** Caracteres que tienen glifo. */
export const MATRIX_CHARS = Object.keys(GLYPHS).join("");

/**
 * Orden de trazo: desde el punto más alto (y, a igual altura, el primero de la fila), el siguiente es el vecino más
 * cercano que queda; a igual distancia, el de arriba y luego el de la izquierda. Así el «3» se enciende por la tapa,
 * baja por la diagonal y cierra por la panza, como en el vídeo.
 */
export function strokeOrder(points: ReadonlyArray<{ x: number; y: number }>): MatrixDot[] {
  const left = [...points].sort((a, b) => a.y - b.y || a.x - b.x);
  const out: MatrixDot[] = [];
  let at = left.shift();
  while (at) {
    out.push({ x: at.x, y: at.y, i: out.length });
    const from = at;
    let best = -1;
    let bestDistance = Number.POSITIVE_INFINITY;
    left.forEach((p, n) => {
      const d = (p.x - from.x) ** 2 + (p.y - from.y) ** 2;
      if (d < bestDistance) {
        best = n;
        bestDistance = d;
      }
    });
    at = best < 0 ? undefined : left.splice(best, 1)[0];
  }
  return out;
}

const cache = new Map<string, MatrixDot[]>();
function parse(rows: string): MatrixDot[] {
  const hit = cache.get(rows);
  if (hit) return hit;
  const points: Array<{ x: number; y: number }> = [];
  rows.split(" ").forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] === "1") points.push({ x, y });
  });
  const dots = strokeOrder(points);
  cache.set(rows, dots);
  return dots;
}

/** Puntos encendidos de un carácter, en orden de trazo. Las minúsculas usan el glifo de su mayúscula; sin glifo, ninguno. */
export function matrixGlyph(char: string | undefined, mask = false): MatrixDot[] {
  if (!char) return [];
  if (mask) return parse(MASK);
  const rows = GLYPHS[char.toUpperCase()];
  return rows ? parse(rows) : [];
}

/** Filas de un glifo como texto («1» encendido): para pruebas y documentación. */
export function glyphRows(char: string): string[] {
  return (GLYPHS[char.toUpperCase()] ?? "").split(" ").filter(Boolean);
}

/**
 * El check del estado `verified`, medido en el vídeo de referencia: 56 puntos en la rejilla de las casillas (misma
 * separación), un trazo de tres puntos de grueso con el brazo corto a la izquierda. En unidades de separación, con el
 * origen en la esquina superior izquierda de su caja (20,5 × 14). En orden de trazo: del extremo del brazo corto al del
 * largo, que es el orden en que llegan los puntos y en que lo recorre el brillo.
 */
const CHECK_ROWS: ReadonlyArray<ReadonlyArray<number>> = [
  [19.5],
  [18.4, 19.4, 20.5],
  [17.5, 18.4, 19.4],
  [16.6, 17.5, 18.5],
  [15.7, 16.6, 17.5],
  [14.7, 15.6, 16.6],
  [13.8, 14.7, 15.6],
  [0, 1, 12.8, 13.8, 14.8],
  [0, 0.9, 1.9, 11.8, 12.8, 13.8],
  [1, 2, 3, 10.8, 11.8, 12.8],
  [2, 3, 4, 9.9, 10.8, 11.8],
  [3, 3.9, 4.9, 8.8, 9.9],
  [4, 4.9, 6, 7.9, 8.8],
  [6, 7, 7.9],
  [6.9],
];
export const CHECK_WIDTH = 20.5;
export const CHECK_HEIGHT = 14;
export const CHECK_DOTS: ReadonlyArray<{ x: number; y: number }> = CHECK_ROWS.flatMap((xs, y) => xs.map((x) => ({ x, y }))).sort(
  (a, b) => a.x - b.x || a.y - b.y,
);
/** Escala del check cuando deja sitio a la palabra «Verified» (la del vídeo: 144 px de 374). */
export const CHECK_SETTLED = 0.385;

export interface Point {
  x: number;
  y: number;
}

/** Un punto que vuela: de dónde sale (un punto de un dígito), a qué punto del check llega y su turno (0..1). */
export interface Flight {
  source: number;
  target: number;
  order: number;
}

/**
 * Reparto del vuelo. Los puntos de los dígitos salen de izquierda a derecha (el código se lee así también en una
 * página RTL) y llenan el check en su orden de trazo, así que el check se dibuja desde el brazo corto mientras los
 * dígitos se van consumiendo. Vuelan tantos puntos como el mayor de los dos conjuntos: si los dígitos tienen menos
 * puntos que el check, alguno sale dos veces del mismo sitio (no se nota: van superpuestos hasta que arrancan); si
 * tienen más, dos llegan al mismo punto del check. Ningún punto de un dígito se queda sin volar.
 */
export function sealFlights(sources: ReadonlyArray<Point>, targets: number = CHECK_DOTS.length): Flight[] {
  const count = Math.max(sources.length, targets);
  if (!sources.length || targets <= 0) return [];
  const bySource = sources.map((p, n) => ({ p, n })).sort((a, b) => a.p.x - b.p.x || a.p.y - b.p.y);
  return Array.from({ length: count }, (_, k) => ({
    source: bySource[Math.floor((k * sources.length) / count)]?.n ?? 0,
    target: Math.floor((k * targets) / count),
    order: count > 1 ? k / (count - 1) : 0,
  }));
}

/**
 * Posición final del grupo check + palabra, centrado en el componente: cuánto se desplaza el check (que encoge desde
 * su borde izquierdo) y dónde empieza la palabra, ambos medidos desde el centro. `check` es el ancho del check grande.
 */
export function settleLayout(check: number, label: number, gap: number, scale = CHECK_SETTLED): { shift: number; labelStart: number } {
  const group = check * scale + gap + label;
  return { shift: check / 2 - group / 2, labelStart: -group / 2 + check * scale + gap };
}
