// Avisos y esperas: el error que se puede reintentar, el contador, la capa de carga y los marcadores de posición.

import { DOT_PATTERNS, type DotPattern, dotDuration, dotGrid, dotMatrixCells, dotMotion, dotValue } from "../../core/dotmatrix";
import { badgeText } from "../../core/notifications";
import { SKELETON_PATTERNS, type SkeletonPattern, isPattern, skeletonTree } from "../../core/skeleton";
import { type VEl, fill, h } from "../../core/vnode";
import type { BlockSpec } from "../render";
import { oneOf } from "../render";
import type { JsonSchema } from "../types";
import { LOCALE, clamp, finite, number } from "./pieces";
import { BLOCK, INLINE, PHRASING, PHRASING_STATIC, bool, enumOf, flag, s, text, zicon } from "./shared";

const MOTION = ["pulse", "wave", "none"];
/** Una pieza gris del tamaño de lo que va a llegar. `own`, la clase de la tarjeta que la lleva. */
export const bone = (own: string | undefined, variant: string, size: Record<string, string>, animation = "pulse"): VEl =>
  h("span", {
    class: own ? `z-skeleton ${own}` : "z-skeleton",
    "data-variant": variant,
    "data-animation": animation,
    "aria-hidden": "true",
    ...(Object.keys(size).length ? { s: size } : {}),
  });
const LENGTH = /^\d+(\.\d+)?(px|rem|em|ch|%|vw|vh)?$/;
export const SIZE = (description: string): JsonSchema => ({
  anyOf: [
    { type: "number", minimum: 0 },
    { type: "string", pattern: LENGTH.source },
  ],
  "x-control": "text",
  description,
});
/** Una medida; un número son píxeles. */
export const length = (v: unknown) => {
  const raw = typeof v === "number" ? String(v) : (s(v) ?? "");
  return LENGTH.test(raw) ? (/^[\d.]+$/.test(raw) ? `${raw}px` : raw) : undefined;
};

export const FEEDBACK_BLOCKS: BlockSpec[] = [
  {
    type: "ErrorState",
    package: "zui",
    icon: "exclamation-triangle",
    categories: BLOCK,
    wasPreset: true,
    slots: { title: PHRASING_STATIC, message: PHRASING, actions: { accepts: ["phrasing"] } },
    props: { icon: true, fullScreen: true, headingLevel: enumOf([2, 3, 4], 3, "Nivel del título.") },
    render: ({ props, slot, has }) =>
      h(
        "div",
        { class: "z-empty z-empty--error", "data-fullscreen": flag(props.fullScreen), role: "alert" },
        h("span", { class: "z-empty__icon" }, zicon(s(props.icon) ?? "exclamation-triangle", 28)),
        h(
          `h${oneOf(props.headingLevel, [2, 3, 4], 3)}`,
          { class: "z-empty__title" },
          ...(has("title") ? slot("title") : ["Something went wrong"]),
        ),
        h(
          "p",
          { class: "z-empty__description" },
          ...(has("message") ? slot("message") : ["The content could not be loaded. Try again in a moment."]),
        ),
        has("actions") ? h("div", { class: "z-empty__action" }, ...slot("actions")) : null,
      ),
  },
  {
    type: "LoadingOverlay",
    package: "zui",
    icon: "arrow-path",
    categories: BLOCK,
    wasPreset: true,
    slots: { message: PHRASING_STATIC },
    props: { label: true, fullscreen: true, blur: true },
    render: ({ props, slot, has }) =>
      h(
        "div",
        {
          class: "z-loading-overlay",
          "data-fullscreen": flag(props.fullscreen),
          "data-blur": props.blur === false ? undefined : "true",
          role: "status",
          "aria-live": "polite",
          "aria-label": has("message") ? undefined : (s(props.label) ?? "Loading"),
        },
        h("span", { class: "z-spinner", "data-size": "lg", "data-tone": "accent", "aria-hidden": "true" }),
        has("message") ? h("span", { class: "z-loading-overlay__message" }, ...slot("message")) : null,
      ),
  },
  {
    type: "NotificationBadge",
    package: "zui",
    icon: "bell",
    categories: INLINE,
    wasPreset: true,
    required: ["count"],
    children: { types: ["IconButton", "Button", "Avatar", "Icon"], max: 1 },
    props: { count: true, max: true, dot: true, showZero: true, tone: true, label: true, locale: LOCALE },
    render: ({ props, children, lang }) => {
      const count = finite(props.count) ?? 0;
      const zero = props.showZero === true;
      const dot = props.dot === true;
      const shown = badgeText(count, finite(props.max) ?? 99, s(props.locale) ?? lang ?? "en-US") || (zero ? "0" : "");
      const label = typeof props.label === "string" ? props.label : "{count} unread";
      const said = label ? fill(label, { count: Math.max(0, Math.floor(count)) }) : "";
      const visible = dot ? count > 0 || zero : shown !== "";
      const badge = h(
        "span",
        {
          class: "z-notification-badge",
          "data-tone": oneOf(props.tone, ["danger", "accent", "neutral"], "danger"),
          "data-dot": flag(dot),
          // Sin nada que contar no se ve, pero el bloque sigue en el documento.
          hidden: !visible,
        },
        dot ? null : h("span", { "aria-hidden": said ? "true" : undefined }, shown),
        said ? h("span", { class: "z-sr-only" }, said) : null,
      );
      return children.length ? h("span", { class: "z-notification-badge-anchor" }, ...children, visible ? badge : null) : badge;
    },
  },
  {
    type: "Skeleton",
    package: "zui",
    icon: "rectangle-stack",
    categories: BLOCK,
    wasPreset: true,
    props: {
      pattern: { type: "string", enum: [...SKELETON_PATTERNS], "x-control": "select" },
      variant: true,
      width: SIZE("Ancho: 40%, 12rem… Un número son píxeles."),
      height: SIZE("Alto."),
      lines: { type: "integer", minimum: 1, maximum: 20 },
      animation: true,
      rows: { type: "integer", minimum: 1, maximum: 50 },
      columns: { type: "integer", minimum: 1, maximum: 12 },
      messages: { type: "integer", minimum: 1, maximum: 50 },
      paragraphs: { type: "integer", minimum: 1, maximum: 20 },
      type: true,
      media: true,
      seed: true,
    },
    render: ({ props }) => {
      const animation = oneOf(props.animation, MOTION, "pulse") as "pulse";
      const lines = Math.round(clamp(props.lines, 1, 20, 1));
      if (isPattern(props.pattern)) {
        const pattern = props.pattern as SkeletonPattern;
        return skeletonTree(pattern, {
          animation,
          seed: finite(props.seed),
          media: typeof props.media === "boolean" ? props.media : undefined,
          lines: pattern === "card" && lines !== 1 ? lines : undefined,
          rows: finite(props.rows),
          columns: finite(props.columns),
          messages: finite(props.messages),
          paragraphs: finite(props.paragraphs),
          type: (oneOf(props.type, ["bar", "line", "donut"], "") || undefined) as "bar" | undefined,
        });
      }
      const variant = oneOf(props.variant, ["text", "circular", "rectangular", "rounded"], "text");
      const width = length(props.width);
      const height = length(props.height);
      const size = { ...(width ? { width } : {}), ...(height ? { height } : {}) };
      if (variant !== "text" || lines === 1) return bone(undefined, variant, size, animation);
      return h(
        "span",
        { class: "z-skeleton-lines", "aria-hidden": "true", ...(width ? { s: { width } } : {}) },
        ...Array.from({ length: lines }, (_, i) => {
          const { "aria-hidden": _hidden, ...a } = bone(undefined, "text", {}, animation).a ?? {};
          const last = i === lines - 1;
          return h("span", {
            ...a,
            ...(height || last ? { s: { ...(height ? { height } : {}), ...(last ? { width: "60%" } : {}) } } : {}),
          });
        }),
      );
    },
  },
  {
    type: "SkeletonGroup",
    package: "zui",
    icon: "rectangle-stack",
    categories: BLOCK,
    layout: true,
    children: { accepts: ["flow"] },
    slots: { label: PHRASING_STATIC },
    props: {
      busy: bool(true, "Está cargando."),
      animation: enumOf(MOTION, "wave", "Movimiento de todo el grupo."),
    },
    render: ({ props, children, slot, has }) =>
      h(
        "div",
        {
          class: "z-skeleton-group",
          "data-animation": oneOf(props.animation, MOTION, "wave"),
          "aria-busy": props.busy === false ? undefined : "true",
        },
        has("label") ? h("p", { class: "z-skeleton-group__label" }, ...slot("label")) : null,
        ...children,
      ),
  },
  {
    type: "DotMatrix",
    package: "zui",
    icon: "squares-2x2",
    categories: INLINE,
    wasPreset: true,
    props: {
      pattern: true,
      cols: { type: "integer", minimum: 1, maximum: 24 },
      rows: { type: "integer", minimum: 1, maximum: 24 },
      size: true,
      tone: true,
      duration: number("Segundos de una vuelta.", { exclusiveMinimum: 0 }),
      framed: true,
      paused: true,
      label: text("Lo que se lee. Vacío, es un adorno.", "Loading"),
    },
    render: ({ props }) => {
      const pattern = oneOf(props.pattern, [...DOT_PATTERNS], "wave") as DotPattern;
      const grid = dotGrid(finite(props.cols), finite(props.rows));
      const label = typeof props.label === "string" ? props.label : "Loading";
      return h(
        "span",
        {
          class: "z-dotmatrix",
          "data-pattern": pattern,
          "data-motion": dotMotion(pattern),
          "data-size": oneOf(props.size, ["sm", "md", "lg"], "md"),
          "data-tone": oneOf(props.tone, ["accent", "muted", "current"], "accent"),
          "data-framed": props.framed === true ? "" : undefined,
          "data-paused": props.paused === true ? "" : undefined,
          role: label ? "status" : undefined,
          "aria-label": label || undefined,
          "aria-hidden": label ? undefined : "true",
          s: {
            "--z-dotmatrix-cols": grid.cols,
            "--z-dotmatrix-rows": grid.rows,
            "--z-dotmatrix-duration": `${finite(props.duration) ?? dotDuration(pattern)}s`,
          },
        },
        ...dotMatrixCells(pattern, grid.cols, grid.rows).map((cell) =>
          h("span", {
            class: "z-dotmatrix__dot",
            "data-off": cell.off ? "" : undefined,
            s: { "--z-dot-phase": dotValue(cell.phase), "--z-dot-rest": dotValue(cell.rest) },
          }),
        ),
      );
    },
  },
];
