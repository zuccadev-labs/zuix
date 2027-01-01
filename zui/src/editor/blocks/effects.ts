// Efectos: lo que rodea, ilumina o anima un contenido que ya se entiende sin ellos.

import { type TextSplit, splitText } from "../../core/effects";
import { type PatternName, patternVars } from "../../core/pattern";
import { type VEl, type VNode, h } from "../../core/vnode";
import type { BlockSpec } from "../render";
import { oneOf } from "../render";
import type { JsonSchema, JsonValue } from "../types";
import { SIZE, length } from "./feedback";
import { type Props, TONES, clamp, finite, number, vars } from "./pieces";
import { BLOCK, CONTROL, FLOW, INLINE, LAYOUT, PHRASING_STATIC, el, enumOf, example, s, zicon } from "./shared";

const PATTERNS = ["grid", "dots", "hex", "mesh", "stars", "triangles", "plus", "pixels", "contours", "grain", "halftone"];
const MOTION = ["drift", "parallax", "breathe", "twinkle"];
const INTENSITY = ["subtle", "medium", "strong"];
const SEED: JsonSchema = {
  type: ["string", "integer"],
  "x-control": "text",
  description: "Semilla de los patrones generados: la misma da siempre el mismo dibujo.",
};
const OWN_RADIUS = /^var\(--z-[\w-]*radius[\w-]*\)$/;
const RADIUS: JsonSchema = {
  anyOf: [...(SIZE("").anyOf as JsonSchema[]), { type: "string", pattern: OWN_RADIUS.source }],
  "x-control": "text",
  description: "Radio de las esquinas: una medida o un token de radio. Sin él, el del tema.",
};
const radiusOf = (v: unknown) => (OWN_RADIUS.test(s(v) ?? "") ? (v as string) : length(v));

/** La escena de fondo: la de Backdrop y la que Wallpaper lleva detrás del cristal. */
function scene(o: Props & { own?: string; hidden?: boolean }, children: VNode[]): VEl {
  const pattern = oneOf(o.pattern, PATTERNS, "grid");
  const seed = s(o.seed) ?? finite(o.seed);
  const cell = finite(o.cell);
  const tone = oneOf(o.tone, [...TONES, "media"], "");
  const motion = oneOf(o.motion, MOTION, "drift");
  return h(
    "div",
    {
      class: o.own ? `z-backdrop ${o.own}` : "z-backdrop",
      "aria-hidden": o.hidden ? "true" : undefined,
      "data-pattern": pattern,
      "data-intensity": oneOf(o.intensity, INTENSITY, "medium"),
      "data-fade": oneOf(o.fade, ["radial", "bottom", "none"], "radial"),
      "data-tone": tone || undefined,
      "data-seed": seed === undefined ? undefined : String(seed),
      "data-animated": o.animated === true ? "" : undefined,
      "data-motion": motion === "drift" ? undefined : motion,
      s: vars({
        ...(seed === undefined ? {} : patternVars(pattern as PatternName, seed)),
        "--z-backdrop-cell": cell ? `${cell}px` : undefined,
      }),
    },
    h("div", { class: "z-backdrop__layer", "aria-hidden": "true" }),
    h("div", { class: "z-backdrop__content" }, ...children),
  );
}
const ms = (v: JsonValue | undefined) => (finite(v) === undefined ? undefined : `${Math.max(0, finite(v) as number)}ms`);
const MS = (description: string): JsonSchema => number(description, { minimum: 0 });
const TAGS = ["span", "p", "h1", "h2", "h3", "h4"];

export const EFFECT_BLOCKS: BlockSpec[] = [
  {
    type: "AttentionRing",
    package: "zui",
    icon: "bell-alert",
    categories: INLINE,
    wasPreset: true,
    children: { accepts: ["phrasing"], max: 1 },
    props: {
      active: true,
      variant: true,
      tone: true,
      repeat: { type: "integer", minimum: 1, "x-control": "number" },
      radius: RADIUS,
    },
    render: ({ props, children }) => {
      const radius = radiusOf(props.radius);
      return h(
        "span",
        {
          class: "z-attention",
          "data-variant": oneOf(props.variant, ["ring", "glow"], "ring"),
          "data-tone": oneOf(props.tone, TONES, "accent"),
          "data-active": props.active === false ? undefined : "",
          s: { "--z-attention-repeat": Math.round(clamp(props.repeat, 1, 1000, 3)), ...(radius ? { "--z-attention-radius": radius } : {}) },
        },
        ...children,
      );
    },
  },
  {
    type: "ParticleRing",
    package: "zui",
    icon: "sparkles",
    categories: BLOCK,
    children: PHRASING_STATIC,
    props: { tone: true, size: true, active: true },
    render: ({ props, children }) =>
      h(
        "div",
        {
          class: "z-particle-ring",
          "data-tone": oneOf(props.tone, TONES, "accent"),
          "data-size": oneOf(props.size, ["sm", "md", "lg"], "md"),
          "data-active": props.active === false ? undefined : "",
        },
        h("div", { class: "z-particle-ring__content" }, ...children),
      ),
  },
  {
    type: "Backdrop",
    package: "zui",
    icon: "squares-2x2",
    categories: BLOCK,
    layout: true,
    wasPreset: true,
    children: LAYOUT,
    props: {
      pattern: true,
      intensity: true,
      fade: true,
      tone: true,
      animated: true,
      motion: true,
      cell: { type: "integer", minimum: 4, "x-control": "number" },
      seed: SEED,
    },
    render: ({ props, children }) => scene(props, children),
  },
  {
    type: "Wallpaper",
    package: "zui",
    icon: "photo",
    categories: BLOCK,
    layout: true,
    wasPreset: true,
    children: LAYOUT,
    props: {
      pattern: true,
      seed: SEED,
      motion: true,
      still: true,
      // Sin elegirla depende del cristal: el componente no da un valor fijo.
      intensity: {
        type: "string",
        enum: INTENSITY,
        "x-control": "select",
        description: "Cuánto se ve el patrón. Sin ella, según el cristal.",
      },
      glass: true,
      fixed: true,
    },
    render: ({ props, children }) => {
      const glass = oneOf(props.glass, ["emerald", "clear", "none"], "emerald");
      return h(
        "div",
        { class: "z-wallpaper", "data-glass": glass, "data-fixed": props.fixed === true ? "" : undefined },
        scene(
          {
            own: "z-wallpaper__scene",
            hidden: true,
            pattern: oneOf(props.pattern, PATTERNS, "triangles"),
            ...(props.seed === undefined ? {} : { seed: props.seed }),
            intensity: oneOf(props.intensity, INTENSITY, glass === "none" ? "subtle" : "strong"),
            fade: "none",
            animated: props.still !== true,
            motion: oneOf(props.motion, MOTION, "parallax"),
          },
          [],
        ),
        glass === "none" ? null : h("div", { class: "z-wallpaper__glass", "aria-hidden": "true" }),
        h("div", { class: "z-wallpaper__content" }, ...children),
      );
    },
  },
  {
    type: "BorderBeam",
    package: "zui",
    icon: "rectangle-stack",
    categories: BLOCK,
    wasPreset: true,
    children: FLOW,
    props: {
      duration: number("Segundos que tarda en dar la vuelta.", { default: 6, minimum: 0.5 }),
      length: { type: "integer", minimum: 5, maximum: 50, "x-control": "number" },
      width: enumOf([1, 2], 1, "Grosor de la línea."),
      tone: true,
      reverse: true,
      paused: true,
      radius: RADIUS,
    },
    render: ({ props, children }) => {
      const radius = radiusOf(props.radius);
      return h(
        "div",
        {
          class: "z-beam",
          "data-tone": oneOf(props.tone, [...TONES, "neutral"], "accent"),
          "data-reverse": props.reverse === true ? "" : undefined,
          "data-paused": props.paused === true ? "" : undefined,
          s: {
            "--z-beam-duration": `${clamp(props.duration, 0.5, 600, 6)}s`,
            "--z-beam-length": `${clamp(props.length, 5, 50, 18)}%`,
            "--z-beam-width": `${oneOf(props.width, [1, 2], 1)}px`,
            ...(radius ? { "--z-beam-radius": radius } : {}),
          },
        },
        ...children,
        h("span", { class: "z-beam__ring", "aria-hidden": "true" }),
      );
    },
  },
  {
    type: "Glow",
    package: "zui",
    icon: "light-bulb",
    categories: BLOCK,
    wasPreset: true,
    children: FLOW,
    props: { variant: true, tone: true, size: { type: "integer", minimum: 40, "x-control": "number" }, radius: RADIUS },
    render: ({ props, children }) => {
      const variant = oneOf(props.variant, ["border", "surface", "both"], "border");
      const size = finite(props.size);
      const radius = radiusOf(props.radius);
      return h(
        "div",
        {
          class: "z-glow",
          "data-variant": variant,
          "data-tone": oneOf(props.tone, [...TONES, "neutral"], "accent"),
          s: vars({ "--z-glow-size": size ? `${size}px` : undefined, "--z-glow-radius": radius }),
        },
        variant === "border" ? null : h("span", { class: "z-glow__fill", "aria-hidden": "true" }),
        ...children,
        variant === "surface" ? null : h("span", { class: "z-glow__ring", "aria-hidden": "true" }),
      );
    },
  },
  {
    type: "TextEffect",
    package: "zui",
    icon: "sparkles",
    categories: BLOCK,
    wasPreset: true,
    children: { text: true },
    props: {
      effect: true,
      by: true,
      stagger: MS("Milisegundos entre una pieza y la siguiente."),
      duration: MS("Milisegundos que dura cada pieza."),
      delay: MS("Milisegundos antes de empezar."),
      trigger: true,
      animated: { type: "boolean", "x-control": "switch", description: "Mueve el degradado o el brillo." },
      as: enumOf(TAGS, "span", "Etiqueta: un texto suelto, un párrafo o un título."),
    },
    a11y: [{ rule: "name", props: [], text: true, message: "un efecto de texto necesita texto" }],
    render: ({ props, text: words }) => {
      const effect = oneOf(props.effect, ["reveal", "blur", "gradient", "shimmer"], "reveal");
      const split = effect === "reveal" || effect === "blur";
      const by = oneOf(props.by, ["word", "letter"], "word") as TextSplit;
      const timing = {
        "--z-texteffect-stagger": ms(props.stagger) ?? (by === "letter" ? "18ms" : undefined),
        "--z-texteffect-duration": ms(props.duration),
        "--z-texteffect-delay": ms(props.delay),
      };
      const piece = (word: string, index: number) => h("span", { class: "z-texteffect__piece", s: { "--z-i": index } }, word);
      return h(
        oneOf(props.as, TAGS, "span"),
        {
          class: "z-texteffect",
          "data-effect": effect,
          "data-by": split ? by : undefined,
          "data-trigger": split && props.trigger === "visible" ? "visible" : undefined,
          "data-animated": !split && props.animated !== false && (props.animated === true || effect === "shimmer") ? "" : undefined,
          s: vars(timing),
        },
        ...(split
          ? [
              h("span", { class: "z-sr-only" }, words),
              h(
                "span",
                { class: "z-texteffect__text", "aria-hidden": "true" },
                ...splitText(words, by).map((t) =>
                  "space" in t
                    ? t.space
                    : t.letters
                      ? h("span", { class: "z-texteffect__word" }, ...t.letters.map((l) => piece(l.text, l.index)))
                      : piece(t.word as string, t.index as number),
                ),
              ),
            ]
          : [words]),
      );
    },
  },
  {
    type: "Confetti",
    package: "zui",
    icon: "gift",
    categories: CONTROL,
    wasPreset: true,
    // El componente lo dispara la aplicación; en una página lo lanza un botón.
    markup: true,
    children: PHRASING_STATIC,
    props: {
      count: { type: "integer", minimum: 1, maximum: 400, "x-control": "number" },
      variant: enumOf(["primary", "secondary", "ghost"], "primary", "Aspecto del botón."),
      icon: { type: "string", "x-control": "icon", description: "Icono del botón." },
    },
    a11y: [{ rule: "name", props: [], text: true, message: "el botón del confeti necesita texto" }],
    render: ({ props, children }) =>
      h(
        "button",
        {
          type: "button",
          class: `z-btn z-btn--${oneOf(props.variant, ["primary", "secondary", "ghost"], "primary")}`,
          "data-size": "md",
          "data-z-confetti": "",
          "data-count": String(Math.round(clamp(props.count, 1, 400, 120))),
        },
        s(props.icon) ? zicon(props.icon, 16) : null,
        ...children,
      ),
    presets: [example("con-icono", "Con icono", el("Confetti", { icon: "sparkles" }, "Celebrate"))],
  },
];
