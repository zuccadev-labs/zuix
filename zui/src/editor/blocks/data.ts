// Datos: personas, cifras, avances, listas, precios, opiniones y tablas. Casi todo es texto y números que se escriben en el
// panel; lo que admite otras piezas (una fila, un acontecimiento, una vista) las lleva en huecos.

import { DATA_TABLE_LABELS } from "../../core/datagrid";
import { formatDate, formatNumber } from "../../core/format";
import { localize } from "../../core/locale";
import { type PriceLine, type PriceLineKind, formatMoney, summarizePrice } from "../../core/money";
import {
  REVIEW_CARD_LABELS,
  REVIEW_SUMMARY_LABELS,
  type RatingCounts,
  excerpt,
  ratingAverage,
  ratingDistribution,
  ratingTotal,
} from "../../core/reviews";
import { sparklineTree } from "../../core/sparkline";
import { type VNode, fill, h } from "../../core/vnode";
import type { BlockSpec } from "../render";
import { oneOf, safeUrl } from "../render";
import type { JsonSchema, JsonValue } from "../types";
import { segmented } from "./actions";
import { check } from "./forms";
import { pagination } from "./navigation";
import {
  AVATAR_SIZES,
  IMAGE,
  LINES,
  LOCALE,
  NUMBERS,
  PERSON,
  PLAIN,
  type Props,
  TONES,
  avatar,
  clamp,
  finite,
  localeFor,
  number,
  persona,
  plain,
  rating,
  shape,
} from "./pieces";
import {
  BLOCK,
  FLOW,
  INLINE,
  PHRASING,
  PHRASING_STATIC,
  bool,
  el,
  enumOf,
  example,
  flag,
  icon,
  link,
  listOf,
  popover,
  record,
  rows,
  s,
  text,
  zicon,
} from "./shared";

const ALL_TONES = ["neutral", ...TONES];
const toneOf = (v: unknown, fallback = "") => oneOf(v, TONES, fallback) || undefined;
const LEVELS = [2, 3, 4, 5, 6];
const CURRENCY: JsonSchema = { ...text("Código de la moneda: EUR, USD, JPY…"), pattern: "^[A-Za-z]{3}$" };
const money = (v: unknown) => (s(v) ?? "EUR").toUpperCase();
/** Avance sobre un total, de 0 a 100. Sin valor, no se sabe cuánto falta. */
const progressOf = (props: Props) => {
  const value = finite(props.value);
  const max = clamp(props.max, Number.MIN_VALUE, Number.MAX_SAFE_INTEGER, 100);
  return { value, max, percent: value === undefined ? 0 : Math.max(0, Math.min(100, (value / max) * 100)) };
};
const stateOf = (value: number | undefined, percent: number) =>
  value === undefined ? "indeterminate" : percent >= 100 ? "complete" : "loading";

const RING = { sm: 24, md: 40, lg: 64, xl: 96 } as const;
/** El círculo ondulado de CircularProgress: doce ondas sobre un radio de 40. */
const WAVE = `M${Array.from({ length: 193 }, (_, i) => {
  const a = (i / 192) * Math.PI * 2;
  const r = 40 + 2.2 * Math.sin(a * 12);
  return `${(50 + r * Math.sin(a)).toFixed(2)} ${(50 - r * Math.cos(a)).toFixed(2)}`;
}).join("L")}Z`;

/** Una fila de SummaryList, que también usa el desglose de un precio. */
const summaryRow = (o: { label: string; value: string; hint?: VNode[]; tone?: string; separated?: boolean; total?: boolean }) =>
  h(
    "div",
    { class: "z-summary__row", "data-tone": o.tone, "data-separated": flag(o.separated), "data-total": flag(o.total) },
    h("dt", { class: "z-summary__label" }, o.label, o.hint?.length ? h("span", { class: "z-summary__hint" }, ...o.hint) : null),
    h("dd", { class: "z-summary__value" }, o.value),
  );

export const CELLS = listOf({ cells: LINES("Una celda por columna, en el mismo orden.") }, ["cells"], "Filas de la tabla.");
export const cellsOf = (row: Props, width: number) => {
  const cells = Array.isArray(row.cells) ? row.cells : [];
  return Array.from({ length: width }, (_, i) => String(cells[i] ?? ""));
};
export const alignOf = (v: unknown) => oneOf(v, ["center", "end"], "") || undefined;
export const ALIGN = enumOf(["start", "center", "end"], "start", "Alineación de la columna.");
export const TABLE_PROPS: Record<string, JsonSchema | true> = {
  caption: text("Título de la tabla: lo que se lee antes de entrar en ella."),
  captionHidden: true,
  density: true,
  framed: true,
  striped: true,
  stickyHeader: true,
  fixed: true,
};
export const tableFrame = (props: Props, attrs: Record<string, string | undefined>, ...parts: VNode[]) =>
  h(
    "div",
    { class: "z-table-wrap", "data-framed": props.framed === false ? undefined : "true" },
    h(
      "table",
      {
        class: "z-table",
        "data-density": oneOf(props.density, ["compact", "comfortable"], "comfortable"),
        "data-striped": flag(props.striped),
        "data-sticky": flag(props.stickyHeader),
        "data-fixed": flag(props.fixed),
        ...attrs,
      },
      s(props.caption)
        ? h("caption", { class: props.captionHidden === true ? "z-table__caption z-sr-only" : "z-table__caption" }, s(props.caption))
        : null,
      ...parts,
    ),
  );

export const DATA_BLOCKS: BlockSpec[] = [
  {
    type: "Avatar",
    package: "zui",
    icon: "user-circle",
    categories: INLINE,
    wasPreset: true,
    props: { name: true, src: true, alt: true, size: true, shape: true, status: true, statusLabel: true },
    render: ({ props, lang }) => avatar(props, lang),
  },
  {
    type: "AvatarGroup",
    package: "zui",
    icon: "user-group",
    categories: BLOCK,
    wasPreset: true,
    // El componente pide el texto de los que sobran como función.
    markup: true,
    children: { types: ["Avatar"] },
    props: {
      max: { type: "integer", minimum: 1, default: 4, "x-control": "number", description: "Cuántos se ven antes del «+N»." },
      total: true,
      size: true,
      spacing: true,
      reverse: true,
      ariaLabel: text("De quién son."),
      moreLabel: text("Lo que se lee de los que no caben. `{count}`, cuántos son.", "{count} more"),
    },
    a11y: [{ rule: "name", props: ["ariaLabel"], message: "un grupo de personas necesita un nombre" }],
    render: ({ props, children }) => {
      const size = oneOf(props.size, [...AVATAR_SIZES], "md");
      const shown = children.slice(0, Math.max(1, Math.floor(finite(props.max) ?? 4)));
      const hidden = (finite(props.total) ?? children.length) - shown.length;
      return h(
        "div",
        {
          "aria-label": s(props.ariaLabel),
          role: "group",
          class: "z-avatar-group",
          "data-size": size,
          "data-reverse": props.reverse === true ? "" : undefined,
          "data-spacing": oneOf(props.spacing, ["tight", "loose"], "") || undefined,
        },
        ...shown,
        hidden > 0
          ? h(
              "span",
              {
                class: "z-avatar z-avatar--overflow",
                "data-size": size,
                "data-shape": "circle",
                role: "img",
                "aria-label": fill(s(props.moreLabel) ?? "{count} more", { count: hidden }),
              },
              h("span", { class: "z-avatar__initials", "aria-hidden": "true" }, `+${hidden}`),
            )
          : null,
      );
    },
  },
  {
    type: "Chip",
    package: "zui",
    icon: "tag",
    categories: INLINE,
    wasPreset: true,
    children: PHRASING_STATIC,
    slots: { avatar: { types: ["Avatar"], max: 1 } },
    props: { tone: true, size: true, icon: true, dot: true, count: true, selected: true, disabled: true },
    render: ({ props, children, slot, has }) =>
      h(
        "span",
        {
          class: "z-chip",
          "data-size": oneOf(props.size, ["sm", "md"], "md"),
          "data-tone": oneOf(props.tone, ALL_TONES, "") || undefined,
          "data-avatar": flag(has("avatar")),
          "data-selected": flag(props.selected),
          "data-disabled": flag(props.disabled),
        },
        h(
          "span",
          { class: "z-chip__main" },
          props.dot === true ? h("span", { class: "z-chip__dot", "aria-hidden": "true" }) : null,
          has("avatar") ? h("span", { class: "z-chip__avatar", "aria-hidden": "true" }, ...slot("avatar")) : null,
          s(props.icon) ? zicon(props.icon, props.size === "sm" ? 12 : 14) : null,
          h("span", { class: "z-chip__label" }, ...children),
          finite(props.count) === undefined ? null : h("span", { class: "z-chip__count" }, String(props.count)),
        ),
      ),
  },
  {
    type: "CircularProgress",
    package: "zui",
    icon: "arrow-path",
    categories: BLOCK,
    wasPreset: true,
    required: ["label"],
    children: PLAIN,
    props: {
      label: true,
      value: true,
      max: true,
      size: true,
      tone: true,
      variant: true,
      striped: true,
      showValue: true,
      thickness: { minimum: 1 },
      valueText: true,
    },
    a11y: [{ rule: "name", props: ["label"], message: "un avance necesita decir de qué es" }],
    render: ({ props, children }) => {
      const { value, max, percent } = progressOf(props);
      const size = oneOf(props.size, ["sm", "md", "lg", "xl"], "md") as keyof typeof RING;
      const thickness = finite(props.thickness);
      const wavy = props.variant === "wavy";
      const disc = props.variant === "disc";
      const center = disc
        ? []
        : children.length
          ? children
          : props.showValue === true && value !== undefined
            ? [`${Math.round(percent)}%`]
            : [];
      return h(
        "div",
        {
          class: "z-progress-ring",
          "data-size": size,
          "data-tone": toneOf(props.tone, "accent"),
          "data-state": stateOf(value, percent),
          "data-variant": wavy ? "wavy" : disc ? "disc" : undefined,
          "data-striped": disc && props.striped === true ? "" : undefined,
          s: {
            "--z-ring-value": Math.round(percent * 100) / 100,
            ...(thickness === undefined ? {} : { "--z-ring-thickness": `${thickness}px` }),
            ...(thickness !== undefined && wavy ? { "--z-ring-stroke": Math.round((thickness / RING[size]) * 100 * 1000) / 1000 } : {}),
          },
        },
        wavy
          ? h(
              "svg",
              { class: "z-progress-ring__wave", viewBox: "0 0 100 100", "aria-hidden": "true", focusable: "false" },
              h("circle", { class: "z-progress-ring__rest", cx: "50", cy: "50", r: "40", pathLength: "100" }),
              h("path", { class: "z-progress-ring__arc", d: WAVE, pathLength: "100" }),
            )
          : null,
        h("progress", {
          class: "z-progress-ring__bar",
          "aria-label": s(props.label),
          max: String(max),
          value: value === undefined ? undefined : String(Math.max(0, Math.min(max, value))),
          "aria-valuetext": value === undefined ? undefined : s(props.valueText),
        }),
        center.length ? h("span", { class: "z-progress-ring__content", "aria-hidden": "true" }, ...center) : null,
      );
    },
  },
  {
    type: "Progress",
    package: "zui",
    icon: "bars-3-bottom-left",
    categories: BLOCK,
    wasPreset: true,
    required: ["label"],
    props: {
      label: true,
      value: true,
      max: true,
      size: true,
      tone: true,
      variant: true,
      orientation: true,
      segments: { type: "integer", minimum: 0, maximum: 100 },
      showValue: true,
      valueText: true,
    },
    a11y: [{ rule: "name", props: ["label"], message: "un avance necesita decir de qué es" }],
    render: ({ props }) => {
      const { value, max, percent } = progressOf(props);
      const vertical = props.orientation === "vertical";
      const wanted = Math.floor(finite(props.segments) ?? 0);
      const segments = value !== undefined && wanted > 1 ? Math.min(100, wanted) : 0;
      const wavy = props.variant === "wavy" && !vertical && !segments;
      const filled = (share: number) =>
        h("span", { class: "z-progress__fill", s: { "--z-progress-value": `${Math.round(share * 100 * 1000) / 1000}%` } });
      return h(
        "div",
        {
          class: "z-progress",
          "data-variant": wavy ? "wavy" : undefined,
          ...(wavy ? { s: { "--z-progress-value": `${percent}%` } } : {}),
          "data-size": oneOf(props.size, ["sm", "md", "lg"], "md"),
          "data-tone": toneOf(props.tone, "accent"),
          "data-state": stateOf(value, percent),
          "data-orientation": vertical ? "vertical" : undefined,
          "data-segments": segments ? String(segments) : undefined,
        },
        h(
          "div",
          {
            class: "z-progress__track",
            role: "progressbar",
            "aria-label": s(props.label),
            "aria-valuemin": "0",
            "aria-valuemax": String(max),
            "aria-valuenow": value === undefined ? undefined : String(value),
            "aria-valuetext": value === undefined ? undefined : s(props.valueText),
          },
          ...(segments
            ? Array.from({ length: segments }, (_, i) => {
                const share = Math.max(0, Math.min(1, (percent / 100) * segments - i));
                return h("span", { class: "z-progress__segment", "data-filled": flag(share >= 1) }, filled(share));
              })
            : [h("div", { class: "z-progress__fill", ...(wavy ? {} : { s: { "--z-progress-value": `${percent}%` } }) })]),
        ),
        props.showValue === true && value !== undefined ? h("span", { class: "z-progress__value" }, `${Math.round(percent)}%`) : null,
      );
    },
  },
  {
    type: "Meter",
    package: "zui",
    icon: "chart-bar",
    categories: BLOCK,
    wasPreset: true,
    required: ["label", "value"],
    props: {
      label: true,
      value: true,
      min: true,
      max: true,
      showLabel: true,
      valueLabel: text("El valor como se lee: «412 GB de 512 GB»."),
      startLabel: text("Lo que dice el extremo de menos."),
      endLabel: text("Lo que dice el extremo de más."),
      tone: true,
      warningAt: true,
      dangerAt: true,
      size: true,
    },
    a11y: [{ rule: "name", props: ["label"], message: "un medidor necesita decir qué mide" }],
    render: ({ props }) => {
      const min = finite(props.min) ?? 0;
      const max = finite(props.max) ?? 100;
      const value = finite(props.value) ?? min;
      const past = (limit: unknown) => finite(limit) !== undefined && value >= (limit as number);
      const shown = s(props.valueLabel);
      const ends = s(props.startLabel) || s(props.endLabel);
      return h(
        "div",
        {
          class: "z-meter",
          "data-size": oneOf(props.size, ["sm", "md"], "md"),
          "data-tone": toneOf(props.tone) ?? (past(props.dangerAt) ? "danger" : past(props.warningAt) ? "warning" : "accent"),
        },
        props.showLabel === true || shown
          ? h(
              "div",
              { class: "z-meter__head" },
              props.showLabel === true ? h("span", { class: "z-meter__label" }, s(props.label)) : h("span"),
              shown ? h("span", { class: "z-meter__value" }, shown) : null,
            )
          : null,
        h(
          "div",
          {
            class: "z-meter__track",
            role: "meter",
            "aria-label": s(props.label),
            "aria-valuemin": String(min),
            "aria-valuemax": String(max),
            "aria-valuenow": String(value),
            "aria-valuetext": shown,
          },
          h("div", {
            class: "z-meter__fill",
            s: { "--z-meter-value": `${Math.max(0, Math.min(100, ((value - min) / (max - min || 1)) * 100))}%` },
          }),
        ),
        ends
          ? h(
              "div",
              { class: "z-meter__scale", "aria-hidden": "true" },
              h("span", {}, s(props.startLabel)),
              h("span", {}, s(props.endLabel)),
            )
          : null,
      );
    },
  },
  {
    type: "RangeHistogram",
    package: "zui",
    icon: "chart-bar",
    categories: BLOCK,
    wasPreset: true,
    required: ["values"],
    props: {
      values: NUMBERS("Cuántos hay en cada tramo, en orden."),
      selected: {
        type: "array",
        items: { type: "integer", minimum: 0 },
        minItems: 2,
        maxItems: 2,
        "x-control": "json",
        description: "Primer y último tramo elegidos. El primero es el 0.",
      },
    },
    render: ({ props }) => {
      const values = (Array.isArray(props.values) ? props.values : []).map((v) => finite(v) ?? 0);
      const [a, b] = Array.isArray(props.selected) ? props.selected.map(Number) : [];
      const from = Math.min(a ?? 0, b ?? values.length - 1);
      const to = Math.max(a ?? 0, b ?? values.length - 1);
      const max = Math.max(1, ...values);
      return h(
        "div",
        { class: "z-range-histogram", "aria-hidden": "true" },
        ...values.map((v, i) =>
          h("span", {
            class: "z-range-histogram__bar",
            "data-in": i >= from && i <= to ? "" : undefined,
            s: { "--z-bar": Math.max(0.04, v / max) },
          }),
        ),
      );
    },
  },
  {
    type: "DescriptionList",
    package: "zui",
    icon: "list-bullet",
    categories: BLOCK,
    wasPreset: true,
    required: ["items"],
    props: {
      items: listOf(
        { term: text("Término."), description: text("Lo que vale."), info: text("Nota junto al término.") },
        ["term", "description"],
        "Pares, en orden.",
      ),
      orientation: true,
      divided: true,
      size: true,
      termWidth: { ...text("Ancho de los términos: 12rem, 30%…"), pattern: "^\\d+(\\.\\d+)?(rem|em|ch|px|%)$" },
    },
    render: ({ props }) =>
      h(
        "dl",
        {
          class: "z-dl",
          "data-orientation": oneOf(props.orientation, ["horizontal", "vertical"], "horizontal"),
          "data-divided": flag(props.divided),
          "data-size": oneOf(props.size, ["sm", "md"], "md"),
          ...(/^\d+(\.\d+)?(rem|em|ch|px|%)$/.test(s(props.termWidth) ?? "") ? { s: { "--z-dl-term": props.termWidth as string } } : {}),
        },
        ...rows(props.items).map((item) =>
          h(
            "div",
            { class: "z-dl__item" },
            h("dt", { class: "z-dl__term" }, s(item.term), s(item.info) ? h("span", { class: "z-dl__info" }, s(item.info)) : null),
            h("dd", { class: "z-dl__description" }, s(item.description)),
          ),
        ),
      ),
  },
  {
    type: "SummaryList",
    package: "zui",
    icon: "receipt-percent",
    categories: BLOCK,
    wasPreset: true,
    required: ["items"],
    props: {
      items: listOf(
        {
          label: text("Concepto."),
          value: text("Valor."),
          hint: text("Nota bajo el concepto."),
          tone: enumOf(["default", "muted", "success", "danger"], "default", "Color de la fila."),
          separated: bool(false, "Con una línea encima."),
          total: bool(false, "La fila del total."),
        },
        ["label", "value"],
        "Filas, en orden.",
      ),
      size: true,
    },
    render: ({ props }) =>
      h(
        "dl",
        { class: "z-summary", "data-size": oneOf(props.size, ["sm", "md"], "md") },
        ...rows(props.items).map((item) =>
          summaryRow({
            label: s(item.label) ?? "",
            value: s(item.value) ?? "",
            hint: s(item.hint) ? [s(item.hint)] : [],
            tone: oneOf(item.tone, ["muted", "success", "danger"], "") || undefined,
            separated: item.separated === true,
            total: item.total === true,
          }),
        ),
      ),
  },
  {
    type: "PriceBreakdown",
    package: "zui",
    icon: "calculator",
    categories: BLOCK,
    wasPreset: true,
    required: ["lines", "currency"],
    slots: { totalHint: PHRASING },
    props: {
      lines: listOf(
        {
          label: text("Concepto."),
          amount: number("Importe. Un descuento resta siempre."),
          rate: number("Impuesto en porcentaje, en vez de un importe."),
          kind: enumOf(["item", "fee", "discount", "credit", "tax"], "item", "Artículo, cargo, descuento, crédito o impuesto."),
          hint: text("Nota bajo el concepto: «3 noches × 120 €»."),
        },
        ["label"],
        "Filas del desglose, en orden. El total se calcula.",
      ),
      currency: CURRENCY,
      locale: LOCALE,
      currencyDisplay: true,
      subtotal: true,
      subtotalLabel: text("Nombre del subtotal.", "Subtotal"),
      totalLabel: text("Nombre del total.", "Total"),
      size: true,
    },
    render: ({ props, slot, lang }) => {
      const currency = money(props.currency);
      const locale = localeFor(props, lang);
      const display = oneOf(props.currencyDisplay, ["symbol", "narrowSymbol", "code", "name"], "symbol") as "symbol";
      const kinds = ["item", "fee", "discount", "credit", "tax"];
      const lines = rows(props.lines).map(
        (line): PriceLine => ({
          label: s(line.label) ?? "",
          amount: finite(line.amount),
          rate: finite(line.rate),
          kind: oneOf(line.kind, kinds, "item") as PriceLineKind,
          hint: s(line.hint),
        }),
      );
      const sum = summarizePrice(lines, currency, locale);
      const amount = (minor: number, sign = false) =>
        formatMoney(minor / 10 ** sum.digits, { currency, locale, display, signDisplay: sign ? "exceptZero" : "auto" });
      // El subtotal, o una línea, va antes de lo primero que se suma o se resta a los artículos.
      const first = sum.lines.findIndex((line) => ["discount", "credit", "tax"].includes(line.kind));
      return h(
        "dl",
        { class: "z-summary", "data-size": oneOf(props.size, ["sm", "md"], "md") },
        ...sum.lines.flatMap((line, i) => {
          const off = line.kind === "discount" || line.kind === "credit";
          return [
            i === first && props.subtotal === true
              ? summaryRow({ label: s(props.subtotalLabel) ?? "Subtotal", value: amount(sum.subtotal), separated: true })
              : null,
            summaryRow({
              label: line.label,
              hint: line.hint ? [line.hint] : [],
              value: amount(line.minor, off),
              tone: off ? "success" : line.kind === "tax" ? "muted" : undefined,
              separated: i === first && props.subtotal !== true,
            }),
          ];
        }),
        summaryRow({ label: s(props.totalLabel) ?? "Total", hint: slot("totalHint"), value: amount(sum.total), total: true }),
      );
    },
  },
  {
    type: "PriceTag",
    package: "zui",
    icon: "currency-euro",
    categories: INLINE,
    wasPreset: true,
    required: ["amount", "currency"],
    props: {
      amount: true,
      currency: CURRENCY,
      previous: true,
      unit: text("Por qué se paga: «/ noche»."),
      size: true,
      locale: LOCALE,
      currencyDisplay: true,
      trimZeros: true,
      previousLabel: true,
      currentLabel: true,
    },
    render: ({ props, lang }) => {
      const amount = finite(props.amount) ?? 0;
      const previous = finite(props.previous);
      const was = previous !== undefined && previous !== amount;
      const show = (n: number) =>
        formatMoney(n, {
          currency: money(props.currency),
          locale: localeFor(props, lang),
          display: oneOf(props.currencyDisplay, ["symbol", "narrowSymbol", "code", "name"], "symbol") as "symbol",
          trimZeros: props.trimZeros === true,
        });
      return h(
        "span",
        {
          class: "z-price",
          "data-size": oneOf(props.size, ["sm", "md", "lg"], "md"),
          "data-discounted": was && previous > amount ? "" : undefined,
        },
        was
          ? h(
              "s",
              { class: "z-price__previous" },
              h("span", { class: "z-sr-only" }, `${s(props.previousLabel) ?? "Previous price:"} `),
              show(previous),
            )
          : null,
        h(
          "span",
          { class: "z-price__current" },
          was ? h("span", { class: "z-sr-only" }, `${s(props.currentLabel) ?? "Current price:"} `) : null,
          show(amount),
        ),
        s(props.unit) ? h("span", { class: "z-price__unit" }, s(props.unit)) : null,
      );
    },
  },
  {
    type: "Item",
    package: "zui",
    icon: "queue-list",
    categories: BLOCK,
    wasPreset: true,
    children: FLOW,
    slots: {
      title: { ...PHRASING_STATIC, required: true },
      description: PHRASING,
      media: { accepts: ["phrasing"], max: 1 },
      meta: PHRASING,
      actions: { accepts: ["phrasing"] },
    },
    props: { icon: true, image: true, imageAlt: true, href: link("Destino: el enlace cubre toda la fila."), variant: true, size: true },
    a11y: [{ rule: "required-text", slot: "title", message: "una fila necesita título" }],
    render: ({ props, children, slot, has }) => {
      const src = safeUrl(props.image, "image");
      const href = safeUrl(props.href);
      const lead = has("media")
        ? slot("media")
        : s(props.icon)
          ? [h("span", { class: "z-item__icon" }, zicon(props.icon, props.size === "sm" ? 16 : 18))]
          : src
            ? [h("img", { class: "z-item__image", src, alt: s(props.imageAlt) ?? "" })]
            : [];
      const part = (name: string, content: VNode[]) => (content.length ? h("div", { class: `z-item__${name}` }, ...content) : null);
      return h(
        "div",
        {
          class: "z-item",
          "data-variant": oneOf(props.variant, ["default", "muted", "outline"], "default"),
          "data-size": oneOf(props.size, ["sm", "md"], "md"),
          "data-link": flag(Boolean(href)),
        },
        part("media", lead),
        h(
          "div",
          { class: "z-item__content" },
          h("div", { class: "z-item__title" }, ...(href ? [h("a", { class: "z-item__link", href }, ...slot("title"))] : slot("title"))),
          part("description", slot("description")),
          ...children,
        ),
        part("meta", slot("meta")),
        part("actions", slot("actions")),
      );
    },
  },
  {
    type: "ItemGroup",
    package: "zui",
    icon: "queue-list",
    categories: BLOCK,
    layout: true,
    children: { accepts: ["flow"] },
    props: {
      header: text("Título del grupo."),
      divided: bool(false, "Con líneas entre las filas."),
      framed: bool(false, "Dentro de un marco."),
      ariaLabel: text("Nombre de la lista, si no lleva título."),
    },
    a11y: [{ rule: "name", props: ["header", "ariaLabel"], message: "una lista necesita título o nombre" }],
    render: ({ props, children }) =>
      h(
        "div",
        { class: "z-item-group", "data-divided": flag(props.divided), "data-framed": flag(props.framed) },
        s(props.header) ? h("div", { class: "z-item-group__header", "aria-hidden": "true" }, s(props.header)) : null,
        h(
          "div",
          { class: "z-item-group__list", role: "list", "aria-label": s(props.ariaLabel) ?? s(props.header) },
          ...children.map((child) => h("div", { class: "z-item-group__entry", role: "listitem" }, child)),
        ),
      ),
  },
  {
    type: "OverflowList",
    package: "zui",
    icon: "ellipsis-horizontal",
    categories: BLOCK,
    wasPreset: true,
    required: ["items"],
    props: {
      items: listOf(
        {
          label: text("Texto."),
          icon: icon("Icono antes del texto."),
          href: link("Destino. Sin él, un botón."),
          disabled: bool(false, "No se puede elegir."),
        },
        ["label"],
        "Lo que va en la fila, en orden.",
      ),
      label: true,
      side: true,
      minVisible: true,
      moreLabel: true,
      size: true,
    },
    a11y: [{ rule: "name", props: ["label"], message: "una fila de enlaces necesita nombre" }],
    toProps: (props) => ({ ...props, items: rows(props.items).map((item, i) => ({ id: `item-${i}`, ...item })) }),
    render: ({ props, id }) => {
      const items = rows(props.items);
      const size = oneOf(props.size, ["sm", "md"], "sm");
      const menu = `${id}-menu`;
      const more = s(props.moreLabel) ?? "{count} more";
      return h(
        "div",
        {
          role: "group",
          "aria-label": s(props.label),
          class: "z-overflow-list",
          "data-side": oneOf(props.side, ["start", "end"], "end"),
          "data-min-visible": finite(props.minVisible) ? String(props.minVisible) : undefined,
          "data-more-label": more,
        },
        ...items.map((item, i) => {
          const href = safeUrl(item.href);
          const off = item.disabled === true;
          return h(
            "div",
            { class: "z-overflow-list__item", "data-id": `item-${i}` },
            h(
              href ? "a" : "button",
              {
                type: href ? undefined : "button",
                class: "z-btn z-btn--ghost",
                "data-size": size,
                href,
                "aria-disabled": href ? flag(off) : undefined,
                disabled: !href && off,
              },
              s(item.icon) ? zicon(item.icon, 16) : null,
              h("span", { class: "z-overflow-list__text" }, s(item.label)),
            ),
          );
        }),
        h(
          "button",
          {
            type: "button",
            class: "z-btn z-btn--ghost z-overflow-list__more",
            "data-size": size,
            "aria-haspopup": "menu",
            "aria-expanded": "false",
            "data-z-open": `#${menu}`,
            "data-z-placement": "bottom-end",
            "aria-label": fill(more, { count: 0 }),
            "data-overflow": "",
          },
          h("span", { class: "z-overflow-list__count" }, "+0"),
        ),
        popover(
          menu,
          s(props.label),
          "md",
          ...items.map((item, i) => {
            const href = item.disabled === true ? undefined : safeUrl(item.href);
            return h(
              href ? "a" : "button",
              {
                type: href ? undefined : "button",
                href,
                role: "menuitem",
                class: "z-menu__item",
                tabindex: "-1",
                "data-overflow-for": `item-${i}`,
                "aria-disabled": flag(item.disabled),
                hidden: true,
              },
              s(item.icon) ? h("span", { class: "z-menu__icon" }, zicon(item.icon, 14)) : null,
              h("span", { class: "z-menu__text" }, s(item.label)),
            );
          }),
        ),
      );
    },
    presets: [
      example(
        "secciones",
        "Secciones",
        el("OverflowList", {
          label: "Sections",
          items: ["Home", "Projects", "Reports", "Billing", "Members", "Settings"].map((label) => ({ label })),
        }),
      ),
    ],
  },
  {
    type: "Rating",
    package: "zui",
    icon: "star",
    categories: INLINE,
    wasPreset: true,
    // Con el componente, elegir una estrella lo guarda la aplicación.
    markup: true,
    required: ["value"],
    slots: { caption: PHRASING },
    props: {
      value: { minimum: 0, multipleOf: 0.1 },
      max: { type: "integer", minimum: 1, maximum: 20 },
      size: true,
      label: true,
      showValue: true,
      editable: bool(false, "Quien la ve puede elegir."),
      allowHalf: { description: "Se pueden elegir medias estrellas." },
      disabled: true,
    },
    render: ({ props, slot, lang }) =>
      rating({
        value: finite(props.value) ?? 0,
        max: finite(props.max),
        size: props.size,
        label: s(props.label),
        showValue: props.showValue === true,
        caption: slot("caption"),
        editable: props.editable === true,
        half: props.allowHalf === true,
        disabled: props.disabled === true,
        lang,
      }),
  },
  {
    type: "ReviewCard",
    package: "zui",
    icon: "chat-bubble-bottom-left-text",
    categories: BLOCK,
    wasPreset: true,
    required: ["author", "rating", "text"],
    slots: { title: PHRASING_STATIC },
    props: {
      author: shape({ ...PERSON, secondary: text("Bajo el nombre: de dónde es, qué compró…") }, ["name"], "Quién opina."),
      rating: { minimum: 0 },
      max: { type: "integer", minimum: 1, maximum: 20 },
      date: text("Cuándo, como 2026-10-12."),
      text: true,
      headingLevel: enumOf(LEVELS, 3, "Nivel del título."),
      collapseAt: { type: "integer", minimum: 40 },
      defaultExpanded: true,
      photos: listOf({ src: { ...IMAGE, description: "Foto." }, alt: text("Qué se ve.") }, ["src", "alt"], "Fotos."),
      reply: shape(
        { text: text("Respuesta."), author: text("Quién responde."), date: text("Cuándo.") },
        ["text"],
        "Respuesta del propietario.",
      ),
      locale: LOCALE,
    },
    render: ({ props, slot, has, id, lang }) => {
      const l = localize("reviewCard", REVIEW_CARD_LABELS, lang);
      const locale = localeFor(props, lang);
      const author = record(props.author);
      const reply = record(props.reply);
      const { head, tail } = excerpt(s(props.text) ?? "", finite(props.collapseAt) ?? 280);
      const open = props.defaultExpanded === true;
      const date = (v: unknown) => {
        const at = s(v) ? formatDate(s(v), locale) : undefined;
        return at?.text ? h("time", { class: "z-review-card__date", datetime: at.datetime }, at.text) : null;
      };
      const photos = rows(props.photos).flatMap((photo) => {
        const src = safeUrl(photo.src, "image");
        return src ? [{ src, alt: s(photo.alt) ?? "" }] : [];
      });
      return h(
        "article",
        {
          class: "z-review-card",
          "data-state": tail ? (open ? "open" : "closed") : undefined,
          "data-read-more": tail ? l.readMore : undefined,
          "data-read-less": tail ? l.readLess : undefined,
        },
        h(
          "header",
          { class: "z-review-card__head" },
          persona({ ...author, size: "sm" }, { secondary: s(author.secondary) ? [s(author.secondary)] : [] }),
          h(
            "div",
            { class: "z-review-card__meta" },
            rating({ value: finite(props.rating) ?? 0, max: finite(props.max), size: "sm", lang }),
            date(props.date),
          ),
        ),
        has("title") ? h(`h${oneOf(props.headingLevel, LEVELS, 3)}`, { class: "z-review-card__title" }, ...slot("title")) : null,
        h(
          "p",
          { class: "z-review-card__text", id: `${id}-text` },
          head,
          tail ? h("span", { class: "z-review-card__ellipsis", "aria-hidden": "true", hidden: open }, "…") : null,
          tail ? h("span", { class: "z-review-card__rest", id: `${id}-rest`, hidden: !open }, tail) : null,
        ),
        tail
          ? h(
              "button",
              { type: "button", class: "z-review-card__more", "aria-expanded": String(open), "aria-controls": `${id}-rest` },
              open ? l.readLess : l.readMore,
            )
          : null,
        photos.length
          ? h(
              "ul",
              { class: "z-review-card__photos", "aria-label": l.photos },
              ...photos.map((photo) =>
                h(
                  "li",
                  { class: "z-review-card__photo-item" },
                  h("span", { class: "z-review-card__photo" }, h("img", { ...photo, loading: "lazy", decoding: "async" })),
                ),
              ),
            )
          : null,
        s(reply.text)
          ? h(
              "div",
              { class: "z-review-card__reply" },
              h(
                "p",
                { class: "z-review-card__reply-head" },
                h(
                  "span",
                  { class: "z-review-card__reply-author" },
                  s(reply.author) ? fill(l.replyFrom, { name: s(reply.author) ?? "" }) : l.reply,
                ),
                date(reply.date),
              ),
              h("p", { class: "z-review-card__reply-text" }, s(reply.text)),
            )
          : null,
      );
    },
  },
  {
    type: "ReviewSummary",
    package: "zui",
    icon: "star",
    categories: BLOCK,
    wasPreset: true,
    required: ["distribution"],
    slots: { title: PHRASING_STATIC },
    props: {
      distribution: shape(
        Object.fromEntries([5, 4, 3, 2, 1].map((n) => [String(n), number(`Opiniones con ${n}.`, { type: "integer", minimum: 0 })])),
        [],
        "Cuántas opiniones hay con cada número de estrellas.",
      ),
      average: true,
      count: true,
      headingLevel: enumOf(LEVELS, 3, "Nivel del título."),
      locale: LOCALE,
    },
    render: ({ props, slot, has, lang }) => {
      const l = localize("reviewSummary", REVIEW_SUMMARY_LABELS, lang);
      const locale = localeFor(props, lang);
      const list = ratingDistribution(record(props.distribution) as unknown as RatingCounts);
      const total = finite(props.count) ?? ratingTotal(list);
      const mean = finite(props.average) ?? ratingAverage(list);
      const n = (value: number, options?: Intl.NumberFormatOptions) => formatNumber(value, locale, options);
      const one = (value: number) => n(value, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
      const percent = (value: number) => n(value / 100, { style: "percent" });
      return h(
        "div",
        { class: "z-review-summary", "data-empty": total ? undefined : "" },
        has("title") ? h(`h${oneOf(props.headingLevel, LEVELS, 3)}`, { class: "z-review-summary__title" }, ...slot("title")) : null,
        h(
          "div",
          { class: "z-review-summary__body" },
          h(
            "div",
            { class: "z-review-summary__score" },
            h("span", { class: "z-review-summary__average", "aria-hidden": "true" }, total ? one(mean) : "–"),
            rating({ value: total ? mean : 0, label: l.rating, valueLabel: (v) => fill(l.outOf, { value: one(v), max: 5 }) }),
            h(
              "span",
              { class: "z-review-summary__count" },
              total ? (total === 1 ? l.countOne : fill(l.count, { count: n(total) })) : l.empty,
            ),
          ),
          h(
            "ul",
            { class: "z-review-summary__bars", "aria-label": l.distribution },
            ...list.map((row) =>
              h(
                "li",
                { class: "z-review-summary__row", s: { "--z-review-share": `${(row.share * 100).toFixed(2)}%` } },
                h("span", { class: "z-review-summary__star", "aria-hidden": "true" }, n(row.star), zicon("star", 12, "solid")),
                h("span", { class: "z-review-summary__track", "aria-hidden": "true" }, h("span", { class: "z-review-summary__fill" })),
                h("span", { class: "z-review-summary__share", "aria-hidden": "true" }, percent(row.percent)),
                h(
                  "span",
                  { class: "z-sr-only" },
                  fill(row.star === 1 ? l.barOne : l.bar, { star: n(row.star), count: n(row.count), percent: percent(row.percent) }),
                ),
              ),
            ),
          ),
        ),
      );
    },
  },
  {
    type: "StatGroup",
    package: "zui",
    icon: "squares-2x2",
    categories: BLOCK,
    wasPreset: true,
    required: ["items"],
    props: {
      items: listOf(
        {
          label: text("Qué es."),
          value: { anyOf: [{ type: "string" }, { type: "number" }], "x-control": "text", description: "Cuánto." },
          hint: text("Nota."),
        },
        ["label", "value"],
        "Cifras, en orden.",
      ),
      variant: true,
      align: true,
    },
    render: ({ props }) =>
      h(
        "dl",
        {
          class: "z-stat-group",
          "data-variant": oneOf(props.variant, ["tiles", "divided", "plain"], "tiles"),
          "data-align": oneOf(props.align, ["center", "start"], "center"),
        },
        ...rows(props.items).map((item) =>
          h(
            "div",
            { class: "z-stat-group__item" },
            h("dt", { class: "z-stat-group__label" }, s(item.label)),
            h("dd", { class: "z-stat-group__value" }, String(item.value ?? "")),
            s(item.hint) ? h("dd", { class: "z-stat-group__hint" }, s(item.hint)) : null,
          ),
        ),
      ),
  },
  {
    type: "StatTile",
    package: "zui",
    icon: "presentation-chart-line",
    categories: BLOCK,
    wasPreset: true,
    slots: {
      label: { ...PHRASING_STATIC, required: true },
      value: { ...PHRASING_STATIC, required: true },
      hint: PHRASING_STATIC,
      delta: PHRASING_STATIC,
    },
    props: {
      icon: true,
      deltaTone: true,
      variant: true,
      tone: true,
      layout: true,
      trend: NUMBERS("Valores de la línea de tendencia, del más antiguo al último."),
    },
    a11y: [{ rule: "required-text", slot: "label", message: "una cifra necesita decir qué es" }],
    render: ({ props, slot, has, lang }) => {
      const variant = oneOf(props.variant, ["glass", "solid", "soft", "elevated"], "glass");
      const trend = Array.isArray(props.trend) ? props.trend.map((v) => finite(v) ?? null) : [];
      const line = trend.length ? sparklineTree({ type: "area", label: plain(slot("label")), values: trend, locale: lang }) : null;
      return h(
        "div",
        {
          class: variant === "glass" ? "z-stat z-liquid" : "z-stat",
          "data-variant": variant,
          "data-tone": toneOf(props.tone),
          "data-layout": props.layout === "stacked" ? "stacked" : undefined,
        },
        h(
          "span",
          { class: "z-stat__head" },
          h("span", { class: "z-stat__label" }, ...slot("label")),
          s(props.icon) ? h("span", { class: "z-stat__icon" }, zicon(props.icon, 14)) : null,
        ),
        h("span", { class: "z-stat__value" }, ...slot("value")),
        line && { ...line, a: { ...line.a, class: "z-sparkline z-stat__trend" } },
        has("hint") || has("delta")
          ? h(
              "span",
              { class: "z-stat__foot" },
              has("delta")
                ? h("span", { class: "z-stat__delta", "data-tone": oneOf(props.deltaTone, ALL_TONES, "neutral") }, ...slot("delta"))
                : null,
              has("hint") ? h("span", { class: "z-stat__hint" }, ...slot("hint")) : null,
            )
          : null,
      );
    },
  },
  {
    type: "StatusDot",
    package: "zui",
    icon: "signal",
    categories: INLINE,
    wasPreset: true,
    required: ["label"],
    props: { label: true, tone: true, size: true, hideLabel: true, pulse: true },
    a11y: [{ rule: "name", props: ["label"], message: "el estado se dice también con texto" }],
    render: ({ props }) =>
      h(
        "span",
        {
          class: "z-status",
          "data-tone": oneOf(props.tone, ["neutral", "success", "info", "warning", "danger"], "neutral"),
          "data-size": oneOf(props.size, ["sm", "md", "lg"], "md"),
          "data-pulse": flag(props.pulse),
        },
        h("span", { class: "z-status__dot", "aria-hidden": "true" }),
        h("span", { class: props.hideLabel === true ? "z-sr-only" : "z-status__label" }, s(props.label)),
      ),
  },
  {
    type: "Timeline",
    package: "zui",
    icon: "clock",
    categories: BLOCK,
    layout: true,
    wasPreset: true,
    children: { types: ["TimelineItem"] },
    props: { align: true, line: true, dot: true, size: true, animated: true },
    render: ({ props, children }) =>
      h(
        "ol",
        {
          class: "z-timeline-list",
          "data-align": oneOf(props.align, ["start", "end", "alternate"], "start"),
          "data-line": oneOf(props.line, ["solid", "dashed", "dotted"], "solid"),
          "data-dot": oneOf(props.dot, ["circle", "ring", "square"], "circle"),
          "data-size": oneOf(props.size, ["sm", "md"], "md"),
          "data-animated": flag(props.animated),
        },
        ...children,
      ),
  },
  {
    type: "TimelineItem",
    package: "zui",
    icon: "clock",
    categories: BLOCK,
    parents: ["Timeline"],
    children: FLOW,
    slots: { title: { ...PHRASING, required: true }, description: PHRASING },
    props: {
      time: text("Cuándo, para máquinas: 2026-11-20T10:42."),
      timeLabel: text("Cuándo, como se lee: «10:42»."),
      icon: icon("Icono en vez del punto."),
      tone: { type: "string", enum: ALL_TONES, "x-control": "select", description: "Color del punto." },
      dot: {
        type: "string",
        enum: ["circle", "ring", "square"],
        "x-control": "select",
        description: "Forma del punto, si no es la de la lista.",
      },
      status: {
        type: "string",
        enum: ["done", "current", "upcoming"],
        "x-control": "select",
        description: "Hecho, en curso o por llegar.",
      },
    },
    a11y: [{ rule: "required-text", slot: "title", message: "un acontecimiento necesita título" }],
    render: ({ props, children, slot, has }) => {
      const status = oneOf(props.status, ["done", "current", "upcoming"], "") || undefined;
      const when = s(props.timeLabel) ?? s(props.time);
      return h(
        "li",
        {
          class: "z-timeline-list__item",
          "data-tone": oneOf(props.tone, ALL_TONES, "") || undefined,
          "data-dot": s(props.icon) ? "icon" : oneOf(props.dot, ["circle", "ring", "square"], "") || undefined,
          "data-status": status,
          "aria-current": status === "current" ? "step" : undefined,
        },
        h(
          "span",
          { class: "z-timeline-list__marker", "aria-hidden": "true" },
          h("span", { class: "z-timeline-list__dot" }, s(props.icon) ? zicon(props.icon, 14) : null),
        ),
        h(
          "div",
          { class: "z-timeline-list__body" },
          when ? h(s(props.time) ? "time" : "span", { class: "z-timeline-list__time", datetime: s(props.time) }, when) : null,
          h("div", { class: "z-timeline-list__title" }, ...slot("title")),
          has("description") ? h("div", { class: "z-timeline-list__description" }, ...slot("description")) : null,
          ...children,
        ),
      );
    },
  },
  {
    type: "Table",
    package: "zui",
    icon: "table-cells",
    categories: BLOCK,
    wasPreset: true,
    // El componente recibe las filas como marcado de tabla.
    markup: true,
    required: ["columns", "rows"],
    props: {
      columns: listOf({ label: text("Título de la columna."), align: ALIGN }, ["label"], "Columnas, en orden."),
      rows: CELLS,
      rowHeaders: bool(false, "La primera celda de cada fila es su título."),
      hoverable: true,
      ...TABLE_PROPS,
    },
    a11y: [{ rule: "name", props: ["caption"], message: "una tabla necesita título" }],
    render: ({ props }) => {
      const columns = rows(props.columns);
      return tableFrame(
        props,
        { "data-hoverable": flag(props.hoverable) },
        h("thead", {}, h("tr", {}, ...columns.map((c) => h("th", { scope: "col", "data-align": alignOf(c.align) }, s(c.label))))),
        h(
          "tbody",
          {},
          ...rows(props.rows).map((row) =>
            h(
              "tr",
              {},
              ...cellsOf(row, columns.length).map((cell, i) =>
                i === 0 && props.rowHeaders === true
                  ? h("th", { scope: "row" }, cell)
                  : h("td", { "data-align": alignOf(columns[i]?.align) }, cell),
              ),
            ),
          ),
        ),
      );
    },
    presets: [
      example(
        "estatica",
        "Estática",
        el("Table", {
          caption: "Team members",
          captionHidden: true,
          hoverable: true,
          columns: [{ label: "Name" }, { label: "Role" }, { label: "Seats", align: "end" }],
          rows: [{ cells: ["Ana Ruiz", "Owner", "3"] }, { cells: ["Leo Park", "Editor", "1"] }],
        }),
      ),
    ],
  },
  {
    type: "DataTable",
    package: "zui",
    icon: "table-cells",
    categories: BLOCK,
    wasPreset: true,
    // Las columnas del componente sacan cada celda con una función.
    markup: true,
    required: ["columns", "rows"],
    props: {
      columns: listOf(
        {
          header: text("Título de la columna."),
          type: enumOf(
            ["text", "number", "date"],
            "text",
            "Qué lleva: un número o una fecha (2026-11-20) se escriben en el idioma de la página.",
          ),
          align: ALIGN,
          sortable: bool(false, "Se ordena pulsando su título."),
          filterable: bool(false, "Con un campo para filtrarla."),
        },
        ["header"],
        "Columnas, en orden.",
      ),
      rows: CELLS,
      pageSize: { type: "integer", minimum: 1 },
      selectable: true,
      exportable: true,
      exportFileName: true,
      locale: LOCALE,
      ...TABLE_PROPS,
    },
    a11y: [{ rule: "name", props: ["caption"], message: "una tabla necesita título" }],
    render: ({ props, lang }) => {
      const l = localize("dataTable", DATA_TABLE_LABELS, lang);
      const locale = localeFor(props, lang);
      const columns = rows(props.columns);
      const body = rows(props.rows);
      const size = Math.floor(finite(props.pageSize) ?? 0);
      const paged = size > 0;
      const selectable = props.selectable === true;
      const exportable = props.exportable === true;
      const align = (c: Props) => alignOf(c.align) ?? (c.type === "number" ? "end" : undefined);
      const title = (c: Props) => s(c.header) ?? "";
      const box = (label: string, all = false) => {
        const { a, ...rest } = check({ checked: false, value: "on", children: [], description: [], label, all });
        return { ...rest, a: { ...a, class: "z-check" } };
      };
      /** Lo que se lee de una celda y el valor con el que se ordena. */
      const shown = (c: Props, cell: string): [string, string | undefined] => {
        if (c.type === "date") {
          const at = formatDate(cell, locale);
          return at.text ? [at.text, cell] : [cell, undefined];
        }
        const n = c.type === "number" && cell.trim() ? Number(cell) : Number.NaN;
        return Number.isNaN(n) ? [cell, undefined] : [formatNumber(n, locale), String(n)];
      };
      const table = tableFrame(
        props,
        { "data-selectable": flag(selectable) },
        h(
          "thead",
          {},
          h(
            "tr",
            {},
            selectable ? h("th", { scope: "col", class: "z-table__select" }, box(l.selectAll, true)) : null,
            ...columns.map((c, i) =>
              h(
                "th",
                {
                  scope: "col",
                  "data-align": align(c),
                  "aria-sort": c.sortable === true ? "none" : undefined,
                  "data-key": `col-${i}`,
                  "data-sort": c.sortable === true && (c.type === "number" || c.type === "date") ? c.type : undefined,
                },
                ...(c.sortable === true
                  ? [
                      h(
                        "button",
                        { type: "button", class: "z-table__sort" },
                        h("span", {}, title(c)),
                        h("span", { class: "z-sr-only" }, `, ${l.sort}`),
                        zicon("arrow-up", 12),
                      ),
                    ]
                  : [title(c)]),
              ),
            ),
          ),
          columns.some((c) => c.filterable === true)
            ? h(
                "tr",
                { class: "z-table__filters" },
                selectable ? h("td", { class: "z-table__select" }) : null,
                ...columns.map((c) =>
                  h(
                    "td",
                    { "data-align": align(c) },
                    c.filterable === true
                      ? h("input", {
                          type: "search",
                          class: "z-input__control z-table__filter",
                          "aria-label": fill(l.filter, { column: title(c) }),
                          placeholder: title(c),
                        })
                      : null,
                  ),
                ),
              )
            : null,
        ),
        h(
          "tbody",
          {},
          ...body.map((row, r) =>
            h(
              "tr",
              { "data-key": `row-${r}`, hidden: paged && r >= size },
              selectable ? h("td", { class: "z-table__select" }, box(fill(l.selectRow, { n: r + 1 }))) : null,
              ...cellsOf(row, columns.length).map((cell, i) => {
                const c = columns[i] ?? {};
                const [read, sort] = shown(c, cell);
                return h("td", { "data-align": align(c), "data-sort-value": c.sortable === true ? sort : undefined }, read);
              }),
            ),
          ),
        ),
      );
      if (!paged && !selectable && !exportable && !columns.some((c) => c.filterable === true)) return table;
      return h(
        "div",
        {
          class: "z-datatable",
          "data-selectable": flag(selectable),
          "data-paged": flag(paged),
          "data-page-size": paged ? String(size) : undefined,
          "data-export-name": exportable ? (s(props.exportFileName) ?? "table.csv") : undefined,
        },
        table,
        paged || selectable || exportable
          ? h(
              "div",
              { class: "z-datatable__bar" },
              selectable
                ? h("span", { class: "z-datatable__count", "aria-live": "polite", "data-empty": "" }, fill(l.selected, { n: 0 }))
                : null,
              exportable
                ? h(
                    "button",
                    { type: "button", class: "z-btn z-btn--ghost z-datatable__export", "data-size": "sm" },
                    zicon("arrow-down-tray", 16),
                    l.export,
                  )
                : null,
              paged
                ? h(
                    "span",
                    { class: "z-datatable__range" },
                    fill(l.range, { from: body.length ? 1 : 0, to: Math.min(size, body.length), total: body.length }),
                  )
                : null,
              paged ? pagination({ pageCount: Math.max(1, Math.ceil(body.length / size)), size: "sm", label: l.pagination }) : null,
            )
          : null,
      );
    },
    presets: [
      example(
        "con-orden-filtro-y-paginas",
        "Con orden, filtro y páginas",
        el("DataTable", {
          caption: "Members",
          captionHidden: true,
          selectable: true,
          exportable: true,
          pageSize: 3,
          columns: [
            { header: "Name", sortable: true, filterable: true },
            { header: "Seats", type: "number", sortable: true },
            { header: "Joined", type: "date", sortable: true },
          ],
          rows: [
            { cells: ["Ana Ruiz", "3", "2025-03-02"] },
            { cells: ["Leo Park", "12", "2026-01-15"] },
            { cells: ["Mia Chen", "1", "2024-11-30"] },
            { cells: ["Zoe Katz", "7", "2025-08-09"] },
          ],
        }),
      ),
    ],
  },
  {
    type: "DataView",
    package: "zui",
    icon: "squares-2x2",
    categories: BLOCK,
    layout: true,
    wasPreset: true,
    // El componente pinta cada elemento con una función.
    markup: true,
    required: ["label"],
    children: { accepts: ["flow"] },
    slots: { toolbar: { accepts: ["phrasing"] }, empty: FLOW },
    props: {
      label: true,
      defaultLayout: true,
      min: { minimum: 120 },
      persistKey: true,
      listLabel: text("Nombre de la vista en lista.", "List"),
      gridLabel: text("Nombre de la vista en rejilla.", "Grid"),
      layoutLabel: text("Nombre del conmutador.", "Layout"),
    },
    a11y: [{ rule: "name", props: ["label"], message: "una colección necesita nombre" }],
    render: ({ props, children, slot, has }) => {
      const layout = oneOf(props.defaultLayout, ["list", "grid"], "list");
      return h(
        "div",
        {
          class: "z-dataview",
          "data-layout": layout,
          "data-persist": s(props.persistKey),
          s: { "--z-dataview-min": `${Math.max(120, finite(props.min) ?? 220)}px` },
        },
        h(
          "div",
          { class: "z-dataview__bar" },
          has("toolbar") ? h("div", { class: "z-dataview__tools" }, ...slot("toolbar")) : null,
          segmented(
            {
              size: "sm",
              label: s(props.layoutLabel) ?? "Layout",
              defaultValue: layout,
              items: [
                { value: "list", label: s(props.listLabel) ?? "List", icon: "list-bullet" },
                { value: "grid", label: s(props.gridLabel) ?? "Grid", icon: "squares-2x2" },
              ] as JsonValue,
            },
            "z-dataview__switch",
          ),
        ),
        children.length
          ? h(
              "ul",
              { class: "z-dataview__items", "aria-label": s(props.label) },
              ...children.map((child) => h("li", { class: "z-dataview__item" }, child)),
            )
          : h("div", { class: "z-dataview__empty" }, ...slot("empty")),
      );
    },
    presets: [
      example(
        "proyectos-en-lista-o-rejilla",
        "Proyectos en lista o rejilla",
        el(
          "DataView",
          { label: "Projects", defaultLayout: "grid", min: 180 },
          ["Atlas", "Borealis", "Cirrus"].map((name) => el("Card", { padding: "sm" }, name)),
        ),
      ),
      example(
        "lista",
        "Lista",
        el(
          "DataView",
          { label: "Projects", min: 180 },
          ["Atlas", "Borealis", "Cirrus"].map((name) => el("Card", { padding: "sm" }, name)),
        ),
      ),
    ],
  },
];
