// Piezas que llevan dentro varios bloques: la cara de una persona, su ficha, las estrellas, la cifra que sube o baja y los
// formatos que dependen del idioma de la página.

import { initialsOf } from "../../core/initials";
import { localize } from "../../core/locale";
import { REVIEW_CARD_LABELS } from "../../core/reviews";
import { PRESENCE_ICON, PRESENCE_LABELS, type PresenceStatus, presenceOf, presenceText } from "../../core/user-presence";
import { type VNode, fill, h } from "../../core/vnode";
import { oneOf, safeUrl } from "../render";
import type { JsonSchema, JsonValue, SlotRule } from "../types";
import { enumOf, flag, record, s, text, zicon } from "./shared";

export type Props = Record<string, JsonValue>;
export const AVATAR_SIZES = ["xs", "sm", "md", "lg", "xl"] as const;
export const PRESENCE = ["online", "offline", "busy", "away", "dnd", "oof"];
export const TONES = ["accent", "success", "warning", "danger", "info"];
export const LOCALE = text("Idioma del formato (es, en-US…). Sin él, el de la página.");
export const IMAGE: JsonSchema = { type: "string", format: "uri-reference", "x-control": "image" };
export const NUMBERS = (description: string): JsonSchema => ({
  type: "array",
  items: { type: "number" },
  "x-control": "json",
  description,
});
export const LINES = (description: string): JsonSchema => ({ type: "array", items: { type: "string" }, "x-control": "json", description });
export const number = (description: string, more: Partial<JsonSchema> = {}): JsonSchema => ({
  type: "number",
  "x-control": "number",
  description,
  ...more,
});
/** Un objeto con sus campos: el panel los enseña juntos. */
export const shape = (properties: Record<string, JsonSchema>, required: string[], description: string): JsonSchema => ({
  type: "object",
  additionalProperties: false,
  properties,
  ...(required.length ? { required } : {}),
  "x-control": "json",
  description,
});
/** Texto corrido, sin otros bloques dentro: un nombre o una cifra. */
export const PLAIN: SlotRule = { text: true, accepts: ["phrasing"], rejects: ["interactive"] };
/** Cómo se escribe un número, con las opciones de `Intl.NumberFormat`. */
export const FORMAT = shape(
  {
    style: enumOf(["decimal", "currency", "percent", "unit"], "decimal", "Número, moneda, tanto por ciento o medida."),
    currency: text("Moneda (EUR, USD…), con «currency»."),
    unit: text("Medida (kilogram, liter…), con «unit»."),
    notation: enumOf(["standard", "compact"], "standard", "Entero o abreviado: 1,2 M."),
    minimumFractionDigits: number("Mínimo de decimales.", { type: "integer", minimum: 0 }),
    maximumFractionDigits: number("Máximo de decimales.", { type: "integer", minimum: 0 }),
  },
  [],
  "Formato del número.",
);
export const formatOf = (v: unknown) => (Object.keys(record(v)).length ? (record(v) as Intl.NumberFormatOptions) : undefined);
/** La persona de una lista. */
export const PERSON: Record<string, JsonSchema> = {
  name: text("Nombre."),
  avatar: { ...IMAGE, description: "Foto. Sin ella, las iniciales." },
};

export const finite = (v: unknown): number | undefined => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
/** Número dentro de sus límites, o el de respaldo si no lo es. */
export const clamp = (v: unknown, min: number, max: number, fallback: number) => Math.max(min, Math.min(max, finite(v) ?? fallback));
/** El idioma de un formato: el del bloque, el de la página o inglés, para que el marcado no dependa de dónde se genera. */
export const localeFor = (props: Props, lang?: string) => s(props.locale) ?? lang ?? "en-US";
/** El texto de una lista de nodos sin etiquetas: el nombre accesible que un componente saca de su `label`. */
export const plain = (nodes: VNode[]): string | undefined =>
  nodes.length && nodes.every((node) => typeof node === "string") ? nodes.join("") : undefined;

const AVATAR_ICON = { xs: 12, sm: 14, md: 18, lg: 24, xl: 32 } as const;
/** La imagen de una persona. `lang` dice en qué idioma se lee su estado. */
export function avatar(o: Props, lang?: string) {
  const size = oneOf(o.size, AVATAR_SIZES, "md") as (typeof AVATAR_SIZES)[number];
  const src = safeUrl(o.src, "image");
  const name = s(o.name);
  const label = typeof o.alt === "string" ? o.alt : name;
  const status = typeof o.status === "string" && PRESENCE.includes(o.status) ? (o.status as PresenceStatus) : undefined;
  const glyph = status && PRESENCE_ICON[status];
  return h(
    "span",
    {
      class: "z-avatar",
      "data-size": size,
      "data-shape": oneOf(o.shape, ["circle", "rounded"], "circle"),
      role: src ? undefined : "img",
      "aria-label": src ? undefined : label,
      "aria-hidden": !src && !label ? "true" : undefined,
    },
    src
      ? h("img", { class: "z-avatar__image", src, alt: label ?? "" })
      : name
        ? h("span", { class: "z-avatar__initials", "aria-hidden": "true" }, initialsOf(name))
        : zicon("user", AVATAR_ICON[size]),
    status
      ? h(
          "span",
          {
            class: "z-avatar__status",
            "data-status": status,
            role: "img",
            "aria-label": s(o.statusLabel) ?? localize("presence", PRESENCE_LABELS, lang)[status],
          },
          glyph && size !== "xs" && size !== "sm" ? zicon(glyph, size === "xl" ? 12 : 8) : null,
        )
      : null,
  );
}

/** Una persona con su nombre y lo que se dice de ella. Los huecos llegan ya convertidos. */
export function persona(o: Props, slots: { secondary?: VNode[]; tertiary?: VNode[]; trailing?: VNode[] } = {}, lang?: string) {
  const size = oneOf(o.size, AVATAR_SIZES, "md") as (typeof AVATAR_SIZES)[number];
  const name = s(o.name) ?? "";
  const status = s(o.presence) ? presenceOf(o.presence) : undefined;
  const said = status ? presenceText(status, { labels: localize("presence", PRESENCE_LABELS, lang) }) : "";
  const shown = o.showPresence === true && status;
  const big = size === "lg" || size === "xl";
  const secondary = slots.secondary ?? [];
  const href = safeUrl(o.href);
  const glyph = status && PRESENCE_ICON[status];
  return h(
    "div",
    { class: "z-persona", "data-size": size, "data-orientation": oneOf(o.orientation, ["horizontal", "vertical"], "horizontal") },
    h(
      "span",
      { class: "z-persona__media" },
      avatar({ size, name, ...(s(o.avatar) ? { src: s(o.avatar) as string } : {}), alt: "" }),
      status
        ? h(
            "span",
            { class: "z-presence", "data-status": status, "data-size": big ? "lg" : size === "md" ? "md" : "sm", "aria-hidden": "true" },
            glyph && size !== "xs" ? zicon(glyph, big ? 10 : 8) : null,
          )
        : null,
    ),
    h(
      "span",
      { class: "z-persona__text" },
      href ? h("a", { class: "z-persona__name", href }, name) : h("span", { class: "z-persona__name" }, name),
      secondary.length || shown
        ? h(
            "span",
            { class: "z-persona__secondary" },
            ...(shown
              ? [
                  h("span", { class: "z-persona__status" }, said),
                  ...(secondary.length ? [h("span", { "aria-hidden": "true" }, " · "), ...secondary] : []),
                ]
              : secondary),
          )
        : null,
      status && !shown ? h("span", { class: "z-sr-only" }, said) : null,
      slots.tertiary?.length && size !== "xs" && size !== "sm" ? h("span", { class: "z-persona__tertiary" }, ...slots.tertiary) : null,
    ),
    slots.trailing?.length ? h("span", { class: "z-persona__trailing" }, ...slots.trailing) : null,
  );
}

const STAR = { sm: 14, md: 18, lg: 24 } as const;
/** «4 out of 5», en el idioma de la página. */
export const outOf = (value: number | string, max: number, lang?: string) =>
  fill(localize("reviewCard", REVIEW_CARD_LABELS, lang).outOf, { value, max });
/** Las estrellas de una valoración, de lectura o para elegir. */
export function rating(o: {
  value: number;
  max?: number;
  size?: JsonValue;
  label?: string;
  valueLabel?: (value: number) => string;
  showValue?: boolean;
  caption?: VNode[];
  editable?: boolean;
  half?: boolean;
  disabled?: boolean;
  lang?: string;
}) {
  const max = Math.round(clamp(o.max, 1, 20, 5));
  const size = oneOf(o.size, ["sm", "md", "lg"], "md") as keyof typeof STAR;
  const px = STAR[size];
  const { value } = o;
  const label = o.label ?? localize("reviewCard", REVIEW_CARD_LABELS, o.lang).rating;
  const said = o.valueLabel ?? ((v: number) => outOf(v, max, o.lang));
  const stars = Array.from({ length: max }, (_, i) => i + 1);
  const star = (on: boolean) => zicon("star", px, on ? "solid" : undefined);
  const tail = [
    o.showValue ? h("span", { class: "z-rating__value" }, Number.isInteger(value) ? String(value) : value.toFixed(1)) : null,
    o.caption?.length ? h("span", { class: "z-rating__caption" }, ...o.caption) : null,
  ];
  if (!o.editable)
    return h(
      "span",
      { class: "z-rating", "data-size": size },
      h(
        "span",
        { class: "z-rating__stars", role: "img", "aria-label": `${label}: ${said(value)}` },
        h("span", { class: "z-rating__layer" }, ...stars.map(() => star(false))),
        h(
          "span",
          {
            class: "z-rating__layer z-rating__layer--filled",
            s: { width: `${Math.max(0, Math.min(100, (value / max) * 100))}%` },
          },
          ...stars.map(() => star(true)),
        ),
      ),
      ...tail,
    );
  const unit = o.half ? 0.5 : 1;
  const chosen = Math.round(Math.min(value, max) / unit) * unit;
  const pick = (n: number, more: Record<string, string | undefined>, ...kids: VNode[]) =>
    h(
      "button",
      {
        type: "button",
        role: "radio",
        class: "z-rating__star",
        ...more,
        "data-star": String(n),
        "data-filled": flag(n <= value),
        "aria-checked": String(chosen === n),
        "aria-label": said(n),
        tabindex: chosen === n || (chosen < unit && n === unit) ? "0" : "-1",
        disabled: o.disabled === true,
      },
      ...kids,
    );
  return h(
    "span",
    {
      class: "z-rating",
      "data-size": size,
      "data-interactive": "true",
      "data-half": flag(o.half),
      "data-disabled": flag(o.disabled),
    },
    h(
      "span",
      { class: "z-rating__stars", role: "radiogroup", "aria-label": label },
      ...stars.map((n) =>
        o.half
          ? h(
              "span",
              { class: "z-rating__cell" },
              h("span", { class: "z-rating__glyph", "aria-hidden": "true" }, star(false)),
              h("span", { class: "z-rating__glyph z-rating__glyph--filled", "aria-hidden": "true" }, star(true)),
              pick(n - 0.5, { "data-half": "start" }),
              pick(n, { "data-half": "end" }),
            )
          : pick(n, {}, star(n <= value)),
      ),
    ),
    ...tail,
  );
}

/** Degradados de 16 por 16 píxeles: las imágenes de muestra de un bloque que no puede empezar sin ellas. */
const sample = (data: string) => `data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2${data}`;
export const SAMPLES = {
  dawn: sample(
    "AAAA9ElEQVR42mWRC24EMQhDDcletsfb01VTCRcI+e1KKNJo7OAXy+/7xx7lo/a0PLU+/+7P+VehL2indmijjyhE/STEIARIWAyN5uOGXh5pc8rgagsb6K4wMA0t1JCeZ4NOtUicrkVuQBrMlPpiRpp3nxvi+hzOSByRAmAx5LhakyGXFMOIFACDISLFBrRQu0cyj19fDLYMqY7rWz3RESkZuFI59HjTYBieCzqJhyeZ7eyhb+Ldg9SGL4ZVQsPVA0Yq3sUdPSz19HwyXD2MPdjdRdPMPTPVbFr7Jj7U3Hkyks1IPHtIz1JnD+AntFTTXz1I1YyC/gc1GEm7lJUtEAAAAABJRU5ErkJggg==",
  ),
  lake: sample(
    "AAABBklEQVR42m1SW27EMAgEHOewvWYv1W4MlGecVVfiI4pmmAfGr+8f/pWc1R8+L/34n06CSXDkoNoMVEIhZVQGXSA1KpfwRXPgTE6jB4gNgWBxnGZoDU4pzEAfgfb1hgYm4ODk+qUcCifh7Wq0ghFIb4UFxblcYQ5D47FFzI86wdZDW2p0KYSlRwaUFnE/mIl1idjcGUijKPNTlmK9RGLWtMSX3i1lp7me7gywmy1L8nKFMyztojy3V5SnwB3aRTpDWsJtqVyBQbnQrlAtvVlqV/ys9VNLzan1nQGj1gj9vHQ/jbxDuLIMUu9C29LjLemsp7GLelsflkrBXB3472nUpVdx/HCu8AdDaH5IadcK/wAAAABJRU5ErkJggg==",
  ),
  forest: sample(
    "AAABEUlEQVR42l1SyW3EMBCbS0mVqSzVbRG7H+vInLIcgDAEYyiSQ+Hv6+fT27uLfj9XHfrzcN1/SPBLsAkohIENi2ghT6QJNJYCx8QxsA+8OjVyAjZ2giwj5LRBCVNh071Dv0JBIargImQEVVAMQLt++XQpCKUlRre0whKRiaytQK6goJYKzRU0AxEclgbcGa5+KzCGHwmFsBSh0a6PDGNncEvPLR2hXSEs+Za+k6Mi+/pJx1o1g04nxxSarzV6EEiOTvNW6MHZGahlgMpglhSVuHrwDPeWUOp688OZAf5nkGfTXJzswTPsAJlBwVBNx/R+S9OatgDWw/MtnY/PphfsLWE1ffTg3XliplLILSmqOFX4AwHUGj2GipUBAAAAAElFTkSuQmCC",
  ),
};

/** Sin variables propias no hay atributo `style`. */
export const vars = (own: Record<string, string | number | undefined>) => {
  const set = Object.entries(own).filter((entry): entry is [string, string | number] => entry[1] !== undefined);
  return set.length ? Object.fromEntries(set) : undefined;
};
