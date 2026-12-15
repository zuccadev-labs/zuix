// Acabado de cristal de un icono (`effect="glass"`): una descripción del SVG como árbol de nodos, sin DOM ni React,
// que pintan igual `iconSvg` (cadena), `iconElement` (DOM) y `<Icon>` (React).
//
// Receta (la del efecto Glass de Figma, llevada a un icono de 24 × 24):
//   1. Atrás, la silueta llena del icono con un degradado del tono (claro arriba a la izquierda, saturado abajo a la
//      derecha), desplazada hacia arriba a la izquierda.
//   2. Delante, la misma silueta desplazada abajo a la derecha, como cristal esmerilado: deja ver la de atrás
//      desenfocada y aclarada, con una sombra interior blanca arriba y un borde de luz.
//   3. Encima, en claro, el dibujo interior del icono: con `outline`, su trazo; con `solid`, los huecos del macizo.
//      Se recorta a la silueta encogida para que el contorno no tape el borde del cristal.
//
// La silueta llena sale de los trazados del icono: se quedan los contornos que no están dentro de otro (los huecos y
// los detalles interiores se descartan). Así sirve para los 366 iconos sin dibujar nada a mano.
//
// Los colores salen de tokens (`--z-icon-glass-*`, que se apoyan en los del tono) como atributos de presentación con
// `var()`: ni `style` ni `<style>`, así que vale bajo una CSP estricta. Las medidas (desplazamientos, desenfoques) son
// geometría del icono, en unidades de su caja, como los propios trazados.
import type { IconPart } from "./svg";

/** Acabado del icono: `flat`, el de siempre, o `glass`. */
export type IconEffect = "flat" | "glass";
/** Tono del degradado del cristal: uno de los colores de estado de los tokens. */
export type IconTone = "accent" | "success" | "warning" | "danger" | "info";

export const iconTones: readonly IconTone[] = ["accent", "success", "warning", "danger", "info"];

/** El valor reducido a los dos del contrato: cualquier cosa que no sea `glass` es `flat`. */
export const iconEffect = (value: unknown): IconEffect => (value === "glass" ? "glass" : "flat");
/** El valor reducido a los cinco tonos: cualquier otro es `accent`. */
export const iconTone = (value: unknown): IconTone => (iconTones.includes(value as IconTone) ? (value as IconTone) : "accent");

/** Un nodo SVG: etiqueta, atributos con su nombre SVG (`stop-color`, `fill-rule`) e hijos. */
export interface GlassNode {
  tag: string;
  attrs: Record<string, string>;
  children?: GlassNode[];
}

/**
 * Geometría, en unidades de una caja de 24. A 20 px o menos el cristal se simplifica (`compact`): capas más juntas y
 * menos giradas, y sin desenfoque, que a ese tamaño es menos de un píxel y solo ensucia el borde. El dibujo interior
 * se mantiene: sin él, un reloj o una cámara a 16 px serían una mancha.
 */
const FULL = { back: [-1.9, -2.1], front: [1, 1.1], scale: 0.82, turn: -7, blur: 1.5, rim: 0.6, inset: 1.6, edge: 0.7 };
const COMPACT = { back: [-1.3, -1.5], front: [0.7, 0.8], scale: 0.86, turn: -6, blur: 0, rim: 0.6, inset: 1.4, edge: 0.9 };

/** Lado máximo (px) del cristal simplificado. */
export const glassCompactMax = 20;

/** Verdadero si el icono se dibuja a 20 px o menos (número o longitud en px). Otras unidades cuentan como grandes. */
export const isCompact = (size: unknown): boolean => {
  const px =
    typeof size === "number"
      ? size
      : typeof size === "string" && /^\s*(?:\d+(?:\.\d+)?|\.\d+)(?:px)?\s*$/.test(size)
        ? Number.parseFloat(size)
        : Number.NaN;
  return Number.isFinite(px) && px <= glassCompactMax;
};

/** Identificador apto para `url(#…)`: solo letras, cifras, guion y guion bajo. */
const cleanId = (id: string) => id.replace(/[^A-Za-z0-9_-]/g, "_");

let seq = 0;
/** Prefijo de ids único en esta página o este proceso. Lo usan `iconSvg` e `iconElement`; React usa `useId`. */
export const nextGlassId = (): string => `zg${(++seq).toString(36)}`;

const fmt = (n: number) => String(Math.round(n * 1000) / 1000);

/** Subtrazados de una cadena `d` (comandos absolutos M, L, C, Q, Z, los del set) con los puntos que los delimitan. */
function subpaths(d: string): { d: string; pts: number[][]; area: number }[] {
  const out: { d: string; pts: number[][]; area: number }[] = [];
  for (const chunk of d.split(/(?=M)/)) {
    const nums = chunk.match(/-?(?:\d+(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?/gi)?.map(Number) ?? [];
    const pts: number[][] = [];
    for (let i = 0; i + 1 < nums.length; i += 2) pts.push([nums[i] as number, nums[i + 1] as number]);
    if (pts.length < 3) continue;
    let area = 0;
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i] as number[];
      const [x2, y2] = pts[(i + 1) % pts.length] as number[];
      area += (x1 as number) * (y2 as number) - (x2 as number) * (y1 as number);
    }
    out.push({ d: chunk.trim(), pts, area: Math.abs(area / 2) });
  }
  return out;
}

/** Punto dentro de un polígono (regla par-impar). */
function inside([x, y]: number[], poly: number[][]): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i] as number[];
    const [xj, yj] = poly[j] as number[];
    if ((yi as number) > (y as number) !== (yj as number) > (y as number)) {
      const cross =
        (((xj as number) - (xi as number)) * ((y as number) - (yi as number))) / ((yj as number) - (yi as number)) + (xi as number);
      if ((x as number) < cross) hit = !hit;
    }
  }
  return hit;
}

/**
 * Silueta llena: los contornos exteriores del icono, sin huecos. Un subtrazado se descarta si todos sus puntos caen
 * dentro de otro mayor (un hueco, la esfera de un reloj, la rejilla de un calendario).
 */
const silhouettes = new Map<string, IconPart[]>();
export function silhouetteOf(parts: IconPart[]): IconPart[] {
  const key = parts.map((p) => p.d).join("|");
  const known = silhouettes.get(key);
  if (known) return known;
  const all = parts.flatMap((p) => subpaths(p.d));
  const outer = all.filter((s) => !all.some((o) => o !== s && o.area > s.area && s.pts.every((pt) => inside(pt, o.pts))));
  const result: IconPart[] = outer.length ? [{ d: outer.map((s) => s.d).join(""), evenodd: false }] : [];
  // Caché acotada: el set son 366 iconos; los de la aplicación, unos pocos más.
  if (silhouettes.size >= 1024) silhouettes.clear();
  silhouettes.set(key, result);
  return result;
}

export interface GlassOptions {
  /** Prefijo de los ids de `<defs>`: único por instancia. */
  uid: string;
  tone?: IconTone;
  /** Dibujo interior: el trazo (`outline`) o los huecos del macizo (`solid`). */
  variant?: "outline" | "solid";
  compact?: boolean;
  /** Caja del icono (`viewBox`). */
  viewBox?: string;
}

/**
 * Capas del cristal: un `<defs>` con los ids de la instancia, el grupo del cristal y el icono plano que lo sustituye
 * con colores forzados. `solid` y `outline` son los trazados de las dos variantes del icono.
 */
export function glassNodes(
  solid: IconPart[],
  outline: IconPart[],
  { uid, tone = "accent", variant = "outline", compact = false, viewBox = "0 0 24 24" }: GlassOptions,
): GlassNode[] {
  const silhouette = silhouetteOf(solid.length ? solid : outline);
  if (!silhouette.length) return [];
  const id = cleanId(uid);
  const g = compact ? COMPACT : FULL;
  const [vx = 0, vy = 0, vw = 24, vh = 24] = viewBox.split(/[\s,]+/).map(Number);
  // Todo se mide en una caja de 24; una caja de otro tamaño escala las medidas.
  const k = (Number.isFinite(vw) && vw > 0 ? vw : 24) / 24;
  const cx = vx + vw / 2;
  const cy = vy + vh / 2;
  // Cada capa se encoge un poco hacia el centro para que, desplazada, no se salga de la caja.
  // La de atrás, además, gira un poco, como en la guía.
  const place = ([dx = 0, dy = 0]: number[], turn = 0) =>
    `translate(${fmt(cx + dx * k)} ${fmt(cy + dy * k)})${turn ? ` rotate(${turn})` : ""} scale(${fmt(g.scale)}) translate(${fmt(-cx)} ${fmt(-cy)})`;
  const back = place(g.back, g.turn);
  const front = place(g.front);
  const ref = (s: string) => `url(#${id}-${s})`;
  const shape = (parts: IconPart[]): GlassNode[] =>
    parts.map((p) => ({ tag: "path", attrs: { ...(p.evenodd ? { "fill-rule": "evenodd", "clip-rule": "evenodd" } : {}), d: p.d } }));
  // La silueta y el dibujo se escriben una vez en `<defs>` y cada capa los reutiliza con `<use>`.
  const use = (what: "shape" | "glyph", extra: Record<string, string> = {}): GlassNode => ({
    tag: "use",
    attrs: { href: `#${id}-${what}`, ...extra },
  });
  const box = { x: fmt(vx), y: fmt(vy), width: fmt(vw), height: fmt(vh) };
  const glyph = variant === "solid" ? solid : outline;

  const defs: GlassNode[] = [
    { tag: "path", attrs: { id: `${id}-shape`, d: silhouette.map((p) => p.d).join("") } },
    { tag: "g", attrs: { id: `${id}-glyph` }, children: shape(glyph) },
    {
      tag: "linearGradient",
      attrs: { id: `${id}-hue`, x1: "0", y1: "0", x2: "1", y2: "1" },
      children: [
        { tag: "stop", attrs: { offset: "0", "stop-color": `var(--z-icon-glass-${tone}-from, currentColor)` } },
        { tag: "stop", attrs: { offset: "1", "stop-color": `var(--z-icon-glass-${tone}-to, currentColor)` } },
      ],
    },
    {
      // Borde de luz: claro arriba, se apaga hacia abajo.
      tag: "linearGradient",
      attrs: { id: `${id}-edge`, x1: "0", y1: "0", x2: "0", y2: "1" },
      children: [
        { tag: "stop", attrs: { offset: "0", "stop-color": "var(--z-icon-glass-edge, transparent)" } },
        { tag: "stop", attrs: { offset: "1", "stop-color": "var(--z-icon-glass-edge, transparent)", "stop-opacity": "0.15" } },
      ],
    },
    { tag: "clipPath", attrs: { id: `${id}-clip` }, children: [use("shape", { transform: front })] },
    {
      // Sombra interior blanca desde arriba (la de la guía: X 0, Y 4, desenfoque 4 sobre 180 px).
      tag: "filter",
      attrs: { id: `${id}-rim`, x: "-10%", y: "-10%", width: "120%", height: "120%", "color-interpolation-filters": "sRGB" },
      children: [
        { tag: "feOffset", attrs: { in: "SourceAlpha", dy: fmt(g.rim * k), result: "shift" } },
        { tag: "feGaussianBlur", attrs: { in: "shift", stdDeviation: fmt(0.35 * k), result: "soft" } },
        { tag: "feComposite", attrs: { in: "SourceAlpha", in2: "soft", operator: "out", result: "band" } },
        { tag: "feFlood", attrs: { "flood-color": "var(--z-icon-glass-rim, transparent)", result: "light" } },
        { tag: "feComposite", attrs: { in: "light", in2: "band", operator: "in" } },
      ],
    },
  ];
  if (g.blur > 0)
    defs.push({
      tag: "filter",
      attrs: { id: `${id}-frost`, x: "-30%", y: "-30%", width: "160%", height: "160%", "color-interpolation-filters": "sRGB" },
      children: [{ tag: "feGaussianBlur", attrs: { stdDeviation: fmt(g.blur * k) } }],
    });
  // Máscara del dibujo interior: la silueta encogida y, con `solid`, sin el macizo (quedan sus huecos). Los valores
  // `white` y `black` de una máscara son luminancia (deja ver, tapa), no colores de diseño.
  defs.push(
    {
      tag: "filter",
      attrs: { id: `${id}-shrink`, x: "-5%", y: "-5%", width: "110%", height: "110%" },
      children: [{ tag: "feMorphology", attrs: { operator: "erode", radius: fmt(g.inset * k) } }],
    },
    {
      tag: "mask",
      attrs: { id: `${id}-inner`, maskUnits: "userSpaceOnUse", ...box },
      children: [
        { tag: "g", attrs: { transform: front, filter: ref("shrink") }, children: [use("shape", { fill: "white" })] },
        ...(variant === "solid" ? [use("glyph", { transform: front, fill: "black" })] : []),
      ],
    },
  );

  const glass: GlassNode[] = [
    // 1. Capa de atrás: la silueta con el degradado del tono.
    use("shape", { transform: back, fill: ref("hue") }),
    // 2. Capa de delante: lo que se ve a través del cristal, recortado a su silueta.
    {
      tag: "g",
      attrs: { "clip-path": ref("clip") },
      children: [
        { tag: "rect", attrs: { ...box, fill: "var(--z-icon-glass-shade, transparent)" } },
        {
          tag: "g",
          attrs: {
            transform: back,
            fill: ref("hue"),
            opacity: "var(--z-icon-glass-through, 1)",
            ...(g.blur > 0 ? { filter: ref("frost") } : {}),
          },
          children: [use("shape")],
        },
        { tag: "rect", attrs: { ...box, fill: "var(--z-icon-glass-frost, transparent)" } },
        // Borde de luz: el trazo de la silueta, del que el recorte deja la mitad interior.
        use("shape", { transform: front, fill: "none", stroke: ref("edge"), "stroke-width": fmt((g.edge * k) / g.scale) }),
      ],
    },
    // Sombra interior blanca arriba.
    { tag: "g", attrs: { transform: front, filter: ref("rim") }, children: [use("shape")] },
    // 3. El dibujo interior, en claro.
    {
      tag: "g",
      attrs: { mask: ref("inner"), fill: "var(--z-icon-glass-glyph, currentColor)" },
      children: [use(variant === "solid" ? "shape" : "glyph", { transform: front })],
    },
  ];
  // Con colores forzados (`forced-colors: active`) los tokens apagan el cristal y encienden el icono plano, en
  // `currentColor`. Sin tokens manda el respaldo: cristal visible, plano oculto.
  return [
    { tag: "defs", attrs: {}, children: defs },
    { tag: "g", attrs: { opacity: "var(--z-icon-glass-on, 1)" }, children: glass },
    use("glyph", { opacity: "var(--z-icon-glass-flat, 0)" }),
  ];
}
