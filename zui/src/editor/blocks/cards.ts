// Tarjetas con forma propia, precios y franja de aviso. Mismo marcado que sus componentes; sus datos (precio,
// características, fichas) van en props y sus textos, en huecos.

import { initialsOf } from "../../core/initials";
import { formatMoney } from "../../core/money";
import { type PatternName, patternVars } from "../../core/pattern";
import { type VNode, h } from "../../core/vnode";
import type { BlockSpec, RenderContext } from "../render";
import { oneOf, safeUrl } from "../render";
import type { JsonSchema, JsonValue, SlotRule } from "../types";
import {
  BLOCK,
  CONTROL,
  FLOW,
  PHRASING,
  PHRASING_STATIC,
  RATIO,
  bool,
  cardTone,
  flag,
  icon,
  listOf,
  ratioOf,
  record,
  rows,
  s,
  text,
  titleLink,
  zicon,
} from "./shared";

const LEVEL = [2, 3, 4];
const PATTERNS: PatternName[] = ["grid", "dots", "hex", "mesh", "stars", "triangles", "plus", "pixels", "contours", "grain", "halftone"];
const BANNER_ICON: Record<string, string | undefined> = {
  info: "information-circle",
  success: "check-circle",
  warning: "exclamation-triangle",
  danger: "exclamation-circle",
  accent: "megaphone",
};
const ACTIONS: SlotRule = { accepts: ["phrasing"] };
const TITLE: SlotRule = { ...PHRASING_STATIC, required: true };
const titled = (message: string): BlockSpec["a11y"] => [{ rule: "required-text", slot: "title", message }];

const MONEY: Record<string, JsonSchema> = {
  amount: { type: "number", "x-control": "number", description: "Importe." },
  currency: { type: "string", pattern: "^[A-Z]{3}$", "x-control": "text", description: "Moneda, en tres letras (USD, EUR)." },
  locale: text("Idioma del formato (en-US). Por defecto, el de la página."),
};
const money = (properties: Record<string, JsonSchema>, description: string): JsonSchema => ({
  type: "object",
  additionalProperties: false,
  properties: { ...MONEY, ...properties },
  required: ["amount", "currency"],
  "x-control": "json",
  description,
});
/** Un precio a medio escribir (sin moneda, con un idioma que no existe) enseña la cifra. */
function price(amount: unknown, of: Record<string, JsonValue>, lang?: string, trimZeros = true): string {
  const value = typeof amount === "number" && Number.isFinite(amount) ? amount : 0;
  try {
    return formatMoney(value, { currency: s(of.currency) ?? "", locale: s(of.locale) ?? lang ?? "en-US", trimZeros });
  } catch {
    return String(value);
  }
}

const heading = (props: RenderContext["props"], cls: string, title: VNode[]) =>
  h(`h${oneOf(props.headingLevel, LEVEL, 3)}`, { class: cls }, ...titleLink(props.href, title));

function backdrop(cls: string, pattern: PatternName, o: { seed: unknown; tone?: string; animated?: boolean }, ...children: VNode[]) {
  const seed = typeof o.seed === "string" || typeof o.seed === "number" ? o.seed : undefined;
  return h(
    "div",
    {
      class: `z-backdrop ${cls}`,
      "data-pattern": pattern,
      "data-intensity": pattern === "mesh" ? "strong" : "medium",
      "data-fade": "none",
      "data-tone": o.tone,
      "data-seed": seed === undefined ? undefined : String(seed),
      "data-animated": o.animated ? "" : undefined,
      ...(seed === undefined ? {} : { s: patternVars(pattern, seed) }),
    },
    h("div", { class: "z-backdrop__layer", "aria-hidden": "true" }),
    h("div", { class: "z-backdrop__content" }, ...children),
  );
}

function media(o: { src: unknown; alt: unknown; placement: string; ratio: string; scrim?: string; tint?: boolean }, content: VNode[]) {
  const src = safeUrl(o.src, "image");
  return h(
    "div",
    {
      class: "z-aspect z-card__media",
      "data-placement": o.placement,
      "data-scrim": o.scrim,
      "data-tint": flag(o.tint),
      s: { "--z-aspect": o.ratio },
    },
    ...(src ? [h("img", { src, alt: typeof o.alt === "string" ? o.alt : "", loading: "lazy", decoding: "async" })] : content),
  );
}

function priceTag(value: JsonValue | undefined, size: string, lang?: string): VNode {
  const p = record(value);
  if (!Object.keys(p).length) return null;
  const was = typeof p.previous === "number" && p.previous !== p.amount ? p.previous : undefined;
  const show = (amount: unknown) => price(amount, p, lang, p.trimZeros === true);
  return h(
    "span",
    { class: "z-price z-product-card__price", "data-size": size, "data-discounted": was && was > Number(p.amount) ? "" : undefined },
    was === undefined ? null : h("s", { class: "z-price__previous" }, h("span", { class: "z-sr-only" }, "Previous price: "), show(was)),
    h(
      "span",
      { class: "z-price__current" },
      was === undefined ? null : h("span", { class: "z-sr-only" }, "Current price: "),
      show(p.amount),
    ),
    s(p.unit) ? h("span", { class: "z-price__unit" }, s(p.unit)) : null,
  );
}

export const CARD_BLOCKS: BlockSpec[] = [
  {
    type: "Banner",
    package: "zui",
    icon: "megaphone",
    categories: BLOCK,
    wasPreset: true,
    children: PHRASING,
    slots: { title: PHRASING_STATIC, badge: PHRASING_STATIC, action: ACTIONS },
    props: { tone: true, layout: true, icon: true, dismissible: true, dismissLabel: true },
    render: ({ props, children, slot, has }) => {
      const tone = oneOf(props.tone, ["neutral", "accent", "info", "success", "warning", "danger"], "info");
      const glyph = props.icon === null ? undefined : (s(props.icon) ?? BANNER_ICON[tone]);
      const dismiss = s(props.dismissLabel) ?? "Dismiss";
      return h(
        "div",
        { class: "z-banner", "data-tone": tone, "data-layout": oneOf(props.layout, ["page", "inline"], "page") },
        glyph ? h("span", { class: "z-banner__icon", "aria-hidden": "true" }, zicon(glyph, 16)) : null,
        h(
          "div",
          { class: "z-banner__body" },
          has("badge") ? h("span", { class: "z-banner__badge" }, ...slot("badge")) : null,
          has("title") ? h("strong", { class: "z-banner__title" }, ...slot("title")) : null,
          children.length ? h("span", { class: "z-banner__text" }, ...children) : null,
        ),
        has("action") ? h("div", { class: "z-banner__action" }, ...slot("action")) : null,
        props.dismissible === true
          ? h("button", { type: "button", class: "z-banner__close", "aria-label": dismiss, title: dismiss }, zicon("x-mark", 14))
          : null,
      );
    },
  },
  {
    type: "CardMedia",
    package: "zui",
    icon: "photo",
    categories: BLOCK,
    children: { accepts: ["phrasing"], max: 1 },
    props: { src: true, alt: true, ratio: RATIO, placement: true, scrim: true, tint: true },
    render: ({ props, children }) => {
      const placement = oneOf(props.placement, ["top", "inset", "bleed"], "top");
      const scrim = oneOf(props.scrim, ["none", "bottom", "full"], placement === "bleed" ? "bottom" : "none");
      return media(
        {
          src: props.src,
          alt: props.alt,
          placement,
          ratio: ratioOf(props.ratio),
          scrim: scrim === "none" ? undefined : scrim,
          tint: props.tint === true,
        },
        children,
      );
    },
  },
  {
    type: "CardBanner",
    package: "zui",
    icon: "flag",
    categories: BLOCK,
    wasPreset: true,
    children: { accepts: ["flow"], max: 1 },
    slots: { message: { ...PHRASING, required: true } },
    props: { icon: true, tone: true, position: true },
    a11y: [{ rule: "required-text", slot: "message", message: "la cinta necesita un mensaje" }],
    render: ({ props, children, slot }) => {
      const position = oneOf(props.position, ["top", "bottom"], "bottom");
      const strip = h(
        "div",
        { class: "z-card-banner__strip" },
        s(props.icon) ? h("span", { class: "z-card-banner__icon", "aria-hidden": "true" }, zicon(props.icon, 16)) : null,
        h("span", { class: "z-card-banner__message" }, ...slot("message")),
      );
      return h(
        "div",
        {
          class: "z-card-banner",
          "data-position": position,
          "data-tone": oneOf(props.tone, ["accent", "success", "info", "warning", "danger"], "success"),
        },
        position === "top" ? strip : null,
        h("div", { class: "z-card-banner__card" }, ...children),
        position === "bottom" ? strip : null,
      );
    },
  },
  {
    type: "CategoryTile",
    package: "zui",
    icon: "squares-2x2",
    categories: CONTROL,
    wasPreset: true,
    slots: { title: TITLE, count: PHRASING_STATIC },
    required: ["href", "icon"],
    props: { href: true, icon: true, tone: true },
    a11y: titled("un mosaico de categoría necesita título: es el texto del enlace"),
    render: ({ props, slot, has }) =>
      h(
        "a",
        {
          href: safeUrl(props.href),
          class: "z-category-tile",
          "data-tone": oneOf(props.tone, ["accent", "info", "success", "warning", "danger"], "accent"),
        },
        h("span", { class: "z-category-tile__icon", "aria-hidden": "true" }, zicon(s(props.icon) ?? "folder", 18)),
        h("span", { class: "z-category-tile__arrow", "aria-hidden": "true" }, zicon("arrow-up-right", 14)),
        h("span", { class: "z-category-tile__title" }, ...slot("title")),
        has("count") ? h("span", { class: "z-category-tile__count" }, ...slot("count")) : null,
      ),
  },
  {
    type: "FeatureCard",
    package: "zui",
    icon: "sparkles",
    categories: BLOCK,
    wasPreset: true,
    slots: { title: TITLE, description: PHRASING, eyebrow: PHRASING_STATIC, cover: { accepts: ["phrasing"], max: 1 }, actions: ACTIONS },
    props: { pattern: true, seed: true, tone: true, align: true, href: true, animated: true, headingLevel: true },
    a11y: titled("una tarjeta de característica necesita título"),
    render: ({ props, slot, has }) => {
      const pattern = oneOf(props.pattern, PATTERNS, "stars");
      return h(
        "article",
        {
          class: "z-card z-feature-card",
          "data-variant": "elevated",
          "data-surface": "elevated",
          "data-tone": cardTone(props.tone),
          "data-padding": "none",
          "data-pattern": pattern,
          "data-align": oneOf(props.align, ["center", "start"], "center"),
        },
        has("cover")
          ? h("div", { class: "z-feature-card__cover", "aria-hidden": "true" }, ...slot("cover"))
          : backdrop("z-feature-card__cover", pattern, { seed: props.seed, tone: "media", animated: props.animated === true }),
        h(
          "div",
          { class: "z-feature-card__body" },
          has("eyebrow") ? h("p", { class: "z-feature-card__eyebrow" }, ...slot("eyebrow")) : null,
          heading(props, "z-feature-card__title", slot("title")),
          has("description") ? h("p", { class: "z-feature-card__description" }, ...slot("description")) : null,
          has("actions") ? h("div", { class: "z-feature-card__actions" }, ...slot("actions")) : null,
        ),
      );
    },
  },
  {
    type: "OfferCard",
    package: "zui",
    icon: "briefcase",
    categories: BLOCK,
    wasPreset: true,
    slots: { title: TITLE, tags: { accepts: ["phrasing"] }, aside: PHRASING, description: PHRASING, actions: ACTIONS },
    props: {
      avatar: {
        type: "object",
        additionalProperties: false,
        properties: {
          name: text("Nombre de la persona o la empresa."),
          src: { type: "string", format: "uri-reference", "x-control": "image" },
        },
        required: ["name"],
        "x-control": "json",
        description: "Persona o empresa, delante del título.",
      },
      meta: listOf({ label: text("Dato."), icon: icon() }, ["label"], "Datos con icono bajo el título."),
      href: true,
      headingLevel: true,
    },
    a11y: titled("una tarjeta de oferta necesita título"),
    render: ({ props, slot, has }) => {
      const who = record(props.avatar);
      const src = safeUrl(who.src, "image");
      const facts = rows(props.meta);
      return h(
        "article",
        { class: "z-card z-offer-card", "data-variant": "elevated", "data-surface": "elevated", "data-padding": "lg" },
        h(
          "div",
          { class: "z-offer-card__head" },
          s(who.name)
            ? h(
                "span",
                {
                  class: "z-avatar z-offer-card__avatar",
                  "data-size": "xl",
                  "data-shape": "circle",
                  role: src ? undefined : "img",
                  "aria-label": src ? undefined : "",
                  "aria-hidden": src ? undefined : "true",
                },
                src
                  ? h("img", { class: "z-avatar__image", src, alt: "" })
                  : h("span", { class: "z-avatar__initials", "aria-hidden": "true" }, initialsOf(s(who.name) ?? "")),
              )
            : null,
          h(
            "div",
            { class: "z-offer-card__heading" },
            heading(props, "z-offer-card__title", slot("title")),
            facts.length || has("tags")
              ? h(
                  "div",
                  { class: "z-offer-card__meta" },
                  ...facts.map((fact) =>
                    h("span", { class: "z-offer-card__fact" }, s(fact.icon) ? zicon(fact.icon, 14) : null, s(fact.label) ?? ""),
                  ),
                  ...slot("tags"),
                )
              : null,
          ),
          has("aside") ? h("p", { class: "z-offer-card__aside" }, ...slot("aside")) : null,
        ),
        has("description") ? h("p", { class: "z-offer-card__description" }, ...slot("description")) : null,
        has("actions") ? h("div", { class: "z-offer-card__actions" }, ...slot("actions")) : null,
      );
    },
  },
  {
    type: "ProductCard",
    package: "zui",
    icon: "shopping-bag",
    categories: BLOCK,
    wasPreset: true,
    children: FLOW,
    slots: {
      title: TITLE,
      subtitle: PHRASING,
      media: { accepts: ["phrasing"], max: 1 },
      badge: PHRASING_STATIC,
      corner: { accepts: ["phrasing"], max: 1 },
      action: ACTIONS,
    },
    props: {
      image: {
        type: "object",
        additionalProperties: false,
        properties: {
          src: { type: "string", format: "uri-reference", "x-control": "image", description: "Dirección de la foto." },
          alt: text("Texto alternativo; vacío si el título ya dice lo que se ve."),
        },
        required: ["src"],
        "x-control": "json",
        description: "Foto del producto.",
      },
      price: money(
        {
          previous: { type: "number", "x-control": "number", description: "Precio anterior, tachado." },
          unit: text("Unidad tras el precio (/ night)."),
          trimZeros: bool(false, "Sin decimales si el importe es entero."),
        },
        "Precio.",
      ),
      layout: true,
      tone: true,
      href: true,
      ratio: { ...RATIO, default: undefined },
      headingLevel: true,
    },
    a11y: titled("una tarjeta de producto necesita título"),
    render: ({ props, children, slot, has, lang }) => {
      const bleed = props.layout !== "inset";
      const image = record(props.image);
      const own = props.ratio === undefined ? undefined : ratioOf(props.ratio);
      return h(
        "article",
        {
          class: "z-card z-product-card",
          "data-layout": bleed ? "bleed" : "inset",
          "data-variant": "elevated",
          "data-surface": "elevated",
          "data-tone": cardTone(props.tone),
          "data-padding": bleed ? "md" : "sm",
          ...(bleed && own ? { s: { "--z-card-aspect": own } } : {}),
        },
        media(
          {
            src: image.src,
            alt: image.alt,
            placement: bleed ? "bleed" : "inset",
            ratio: bleed ? String(16 / 9) : (own ?? String(4 / 3)),
            scrim: bleed ? "bottom" : undefined,
            tint: bleed,
          },
          slot("media"),
        ),
        has("badge") || has("corner")
          ? h(
              "div",
              { class: "z-card__corner" },
              has("badge") ? h("span", { class: "z-product-card__badge" }, ...slot("badge")) : h("span", {}),
              ...slot("corner"),
            )
          : null,
        h(
          "div",
          { class: "z-product-card__body" },
          bleed ? priceTag(props.price, "lg", lang) : null,
          h(
            "div",
            { class: "z-product-card__heading" },
            heading(props, "z-product-card__title", slot("title")),
            bleed ? null : priceTag(props.price, "md", lang),
          ),
          has("subtitle") ? h("p", { class: "z-product-card__subtitle" }, ...slot("subtitle")) : null,
          ...children,
          has("action") ? h("div", { class: "z-product-card__action" }, ...slot("action")) : null,
        ),
      );
    },
  },
  {
    type: "PricingCard",
    package: "zui",
    icon: "banknotes",
    categories: BLOCK,
    wasPreset: true,
    slots: { name: TITLE, description: PHRASING, badge: PHRASING_STATIC, action: ACTIONS },
    required: ["price"],
    props: {
      price: money({ period: text("Cada cuánto se paga (/ month).") }, "Precio del plan."),
      features: listOf(
        { label: text("Lo que incluye."), included: bool(true, "Incluida; si no, sale atenuada y con una cruz.") },
        ["label"],
        "Características del plan.",
      ),
      featured: true,
      tone: true,
      headingLevel: true,
      labels: {
        type: "object",
        additionalProperties: false,
        properties: { included: text(undefined, "Included:"), excluded: text(undefined, "Not included:") },
        "x-control": "json",
        description: "Lo que lee un lector de pantalla antes de cada característica.",
      },
    },
    a11y: [{ rule: "required-text", slot: "name", message: "un plan necesita nombre" }],
    render: ({ props, slot, has, lang }) => {
      const featured = props.featured === true;
      const cost = record(props.price);
      const features = rows(props.features);
      const labels = record(props.labels);
      return h(
        "article",
        {
          class: "z-card z-liquid z-pricing-card",
          "data-featured": flag(featured),
          "data-variant": "elevated",
          "data-surface": "glass",
          "data-tone": cardTone(props.tone),
          "data-glow": flag(featured),
          "data-padding": "lg",
        },
        h("span", { class: "z-pricing-card__blob", "aria-hidden": "true" }),
        h(
          "div",
          { class: "z-pricing-card__head" },
          h(`h${oneOf(props.headingLevel, LEVEL, 3)}`, { class: "z-pricing-card__name" }, ...slot("name")),
          featured && has("badge") ? h("span", { class: "z-pricing-card__badge" }, ...slot("badge")) : null,
        ),
        h(
          "p",
          { class: "z-pricing-card__price" },
          h("span", { class: "z-pricing-card__amount" }, price(cost.amount, cost, lang)),
          s(cost.period) ? h("span", { class: "z-pricing-card__period" }, s(cost.period)) : null,
        ),
        has("description") ? h("p", { class: "z-pricing-card__description" }, ...slot("description")) : null,
        features.length
          ? h(
              "ul",
              { class: "z-pricing-card__features" },
              ...features.map((feature) => {
                const on = feature.included !== false;
                const reader = on ? (s(labels.included) ?? "Included:") : (s(labels.excluded) ?? "Not included:");
                return h(
                  "li",
                  { class: "z-pricing-card__feature", "data-included": on ? "" : undefined },
                  zicon(on ? "check-circle" : "x-circle", 18),
                  h("span", {}, h("span", { class: "z-sr-only" }, `${reader} `), s(feature.label) ?? ""),
                );
              }),
            )
          : null,
        has("action") ? h("div", { class: "z-pricing-card__action" }, ...slot("action")) : null,
      );
    },
  },
  {
    type: "PricingTable",
    package: "zui",
    icon: "table-cells",
    categories: ["flow", "sectioning"],
    wasPreset: true,
    children: { types: ["PricingCard"] },
    props: { label: true, seed: true },
    render: ({ props, children }) =>
      h(
        "section",
        { "aria-label": s(props.label), class: "z-pricing-table" },
        backdrop("z-pricing-table__backdrop", "mesh", { seed: props.seed }, h("div", { class: "z-pricing-table__plans" }, ...children)),
      ),
  },
];
