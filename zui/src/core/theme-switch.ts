// Motor de ThemeSwitch: los dos iconos de píxeles (luna y sol) como datos de una rejilla de 17 × 17, el reparto de
// esos píxeles entre partículas y el vuelo de cada partícula de un icono al otro. Un solo marcado sirve para los dos
// estados: cada partícula sabe dónde está en la luna y dónde en el sol, y el CSS la coloca según `data-state`. La
// animación (Web Animations, en el compositor) solo añade el camino entre los dos sitios. Sin efectos al importar.
import { random } from "./confetti";

export type ThemeValue = "light" | "dark";

/** Textos por defecto. El nombre accesible describe el estado activado: `aria-checked="true"` es el tema oscuro. */
export const THEME_SWITCH_LABELS = { label: "Dark theme" };
export type ThemeSwitchLabels = typeof THEME_SWITCH_LABELS;

/** Celdas a cada lado del centro: la rejilla va de -8 a 8 en los dos ejes. */
export const THEME_GRID = 8;

/** Píxel de un icono: posición respecto al centro (en celdas) e intensidad (0..1). */
export interface ThemePixel {
  x: number;
  y: number;
  tone: number;
}

const ROW = (y: number, xs: number[], tone: number) => xs.map((x) => ({ x, y, tone }));
const span = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

// Luna: disco de 13 celdas con la parte iluminada llena y la sombra en damero tenue, más un destello en cruz y dos
// estrellas sueltas arriba a la derecha. Medida sobre la referencia, celda a celda.
const MOON_LIT: [number, number[]][] = [
  [-6, [-2, -1]],
  [-5, [-4, -3, -2]],
  [-4, span(-5, -2)],
  [-3, span(-5, -2)],
  [-2, span(-6, -2)],
  [-1, span(-6, -2)],
  [0, span(-6, -1)],
  [1, span(-6, -1)],
  [2, [...span(-6, 1), 5, 6]],
  [3, span(-5, 5)],
  [4, span(-5, 5)],
  [5, span(-4, 4)],
  [6, span(-2, 2)],
];
const MOON_SHADE: [number, number[]][] = [
  [-6, [0, 2]],
  [-5, [-1, 1, 3]],
  [-4, [0, 2, 4]],
  [-3, [-1, 1, 3, 5]],
  [-2, [0, 2, 4, 6]],
  [-1, [-1, 1, 3, 5]],
  [0, [0, 2, 4, 6]],
  [1, [1, 3, 5]],
  [2, [2, 4]],
];
/** Intensidad de la sombra en damero y de los destellos, sobre la del píxel lleno. */
const SHADE = 0.3;

export const MOON: readonly ThemePixel[] = [
  ...MOON_LIT.flatMap(([y, xs]) => ROW(y, xs, 1)),
  ...MOON_SHADE.flatMap(([y, xs]) => ROW(y, xs, SHADE)),
  // Destello en cruz: centro lleno, brazos a media luz.
  { x: 7, y: -7, tone: 0.95 },
  { x: 7, y: -8, tone: 0.45 },
  { x: 6, y: -7, tone: 0.45 },
  { x: 8, y: -7, tone: 0.45 },
  { x: 7, y: -6, tone: 0.45 },
  { x: 3, y: -8, tone: 0.6 },
  { x: 8, y: -3, tone: 0.6 },
];

// Sol: núcleo de 7 × 7 sin esquinas y ocho rayos (los rectos de tres celdas, los diagonales de dos), a dos celdas.
const RAY = 0.72;
export const SUN: readonly ThemePixel[] = [
  ...ROW(-3, span(-2, 2), 1),
  ...[-2, -1, 0, 1, 2].flatMap((y) => ROW(y, span(-3, 3), 1)),
  ...ROW(3, span(-2, 2), 1),
  ...[6, 7, 8].flatMap((d) => [
    { x: 0, y: -d, tone: RAY },
    { x: 0, y: d, tone: RAY },
    { x: -d, y: 0, tone: RAY },
    { x: d, y: 0, tone: RAY },
  ]),
  ...[4, 5].flatMap((d) => [
    { x: -d, y: -d, tone: RAY },
    { x: d, y: -d, tone: RAY },
    { x: -d, y: d, tone: RAY },
    { x: d, y: d, tone: RAY },
  ]),
];

/** Una partícula: su píxel en la luna y en el sol. Intensidad 0 = no forma parte de ese icono (se funde en otro). */
export interface ThemeParticle {
  moon: ThemePixel;
  sun: ThemePixel;
}

const angleOf = (p: ThemePixel) => Math.atan2(p.y, p.x);
const radiusOf = (p: ThemePixel) => Math.hypot(p.x, p.y);
const byPolar = (a: ThemePixel, b: ThemePixel) => angleOf(a) - angleOf(b) || radiusOf(a) - radiusOf(b);

/**
 * Reparte los píxeles de los dos iconos entre tantas partículas como tenga el mayor. Las parejas salen del orden
 * angular, así cada partícula vuela hacia un píxel del mismo lado; la que sobra en un icono se posa sobre un píxel
 * vecino del otro con intensidad 0 (se funde con él).
 */
export function themeParticles(): ThemeParticle[] {
  const moon = [...MOON].sort(byPolar);
  const sun = [...SUN].sort(byPolar);
  const n = Math.max(moon.length, sun.length);
  const slot = (list: ThemePixel[], i: number) => Math.floor((i * list.length) / n);
  // Cada píxel es de la primera partícula que cae en él; las siguientes que caen en el mismo se funden con él.
  const take = (list: ThemePixel[], i: number): ThemePixel => {
    const pixel = list[slot(list, i)] as ThemePixel;
    return i > 0 && slot(list, i - 1) === slot(list, i) ? { ...pixel, tone: 0 } : pixel;
  };
  return Array.from({ length: n }, (_, i) => ({ moon: take(moon, i), sun: take(sun, i) }));
}

/** Posición de una partícula en un fotograma clave del vuelo, en celdas desde el centro del icono. */
export interface ThemeKeyframe {
  /** Momento del vuelo (0..1). */
  offset: number;
  x: number;
  y: number;
  opacity: number;
  /** Tamaño relativo al del píxel. */
  scale: number;
}

export interface ThemeFlightOptions {
  /** Semilla del desorden: el mismo vuelo para la misma semilla. */
  seed?: number;
}

/** Qué icono está en cada lado del vuelo. */
const pixelOf = (p: ThemeParticle, value: ThemeValue) => (value === "dark" ? p.moon : p.sun);

/**
 * Orden de salida (0 sale el primero, 1 el último). La luna se deshace desde el damero (derecha) hacia el borde
 * iluminado; el sol, de los rayos hacia el núcleo.
 */
export function leaveOrder(pixel: ThemePixel, icon: ThemeValue): number {
  return icon === "dark" ? (THEME_GRID - pixel.x) / (2 * THEME_GRID) : 1 - radiusOf(pixel) / (THEME_GRID * Math.SQRT2);
}

/** Orden de llegada (0 llega el primero). La luna se forma desde el borde iluminado; el sol, desde el núcleo. */
export function arriveOrder(pixel: ThemePixel, icon: ThemeValue): number {
  if (icon === "dark")
    return pixel.tone >= 1 ? ((pixel.x + THEME_GRID) / (2 * THEME_GRID)) * 0.75 : 0.75 + (0.25 * (pixel.x + THEME_GRID)) / (2 * THEME_GRID);
  return radiusOf(pixel) / (THEME_GRID * Math.SQRT2);
}

/**
 * Vuelo de cada partícula de un icono al otro: sale de su píxel (en orden), se dispersa en una nube que deriva
 * despacio y se posa en su píxel del otro icono (en orden). Posiciones en celdas desde el centro del icono; en la
 * nube la partícula encoge un poco. Determinista por semilla.
 */
export function themeFlight(
  particles: readonly ThemeParticle[],
  from: ThemeValue,
  to: ThemeValue,
  options: ThemeFlightOptions = {},
): ThemeKeyframe[][] {
  const rand = random(options.seed ?? 1);
  const spread = THEME_GRID * 1.45;
  return particles.map((p) => {
    const a = pixelOf(p, from);
    const b = pixelOf(p, to);
    const leave = 0.02 + 0.34 * leaveOrder(a, from) + 0.06 * rand();
    const arrive = 0.78 + 0.17 * arriveOrder(b, to) + 0.04 * rand();
    // Nube: radio con más densidad en el centro, como la de la referencia.
    const angle = rand() * Math.PI * 2;
    const r = spread * Math.sqrt(rand()) * (0.55 + 0.45 * rand());
    const cloud = { x: Math.cos(angle) * r, y: Math.sin(angle) * r * 0.92 };
    const drift = { x: (rand() - 0.5) * 3, y: (rand() - 0.5) * 3 };
    const fly = Math.min(arrive - 0.1, leave + 0.18);
    const land = Math.max(fly + 0.05, arrive - 0.14);
    const tone = (t: number) => (t > 0 ? 1 : 0);
    // Opacidad: la del píxel de origen hasta salir, plena en la nube si existe en alguno de los dos iconos (la
    // intensidad del damero o de los rayos vuelve al llegar) y la del destino al posarse.
    const mid = Math.max(tone(a.tone), tone(b.tone)) * (0.55 + 0.45 * rand());
    const frames: ThemeKeyframe[] = [
      { offset: 0, x: a.x, y: a.y, opacity: a.tone, scale: 1 },
      { offset: leave, x: a.x, y: a.y, opacity: a.tone, scale: 1 },
      { offset: fly, x: cloud.x, y: cloud.y, opacity: a.tone > 0 ? mid : mid * 0.6, scale: 0.85 },
      { offset: land, x: cloud.x + drift.x, y: cloud.y + drift.y, opacity: b.tone > 0 ? mid : mid * 0.5, scale: 0.85 },
      { offset: arrive, x: b.x, y: b.y, opacity: b.tone, scale: 1 },
      { offset: 1, x: b.x, y: b.y, opacity: b.tone, scale: 1 },
    ];
    return frames.map((f) => ({ ...f, offset: Math.min(1, Math.max(0, f.offset)) }));
  });
}

/** Valor contrario. */
export const otherTheme = (value: ThemeValue): ThemeValue => (value === "dark" ? "light" : "dark");

/** Normaliza lo que llega del marcado (`data-state`, `value`): todo lo que no es "light" es oscuro. */
export const themeValue = (raw: string | null | undefined): ThemeValue => (raw === "light" ? "light" : "dark");

/**
 * Giro del brillo durante el cambio, en grados del `conic-gradient` (0 = arriba, sentido horario). En reposo el
 * brillo está abajo a la izquierda en oscuro (225°) y a la derecha en claro (90°); el cambio siempre gira en el
 * mismo sentido, como en la referencia: abajo → derecha al aclarar, derecha → arriba → izquierda al oscurecer.
 */
export function glowTurn(from: ThemeValue, to: ThemeValue): [number, number] {
  if (from === to) return to === "dark" ? [225, 225] : [90, 90];
  return to === "light" ? [225, 90] : [90, -135];
}
