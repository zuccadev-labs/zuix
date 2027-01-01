// Piezas comunes de las funciones de bloque: reglas de hueco, categorías e iconos como `<z-icon>`.

import { type VEl, type VNode, h } from "../../core/vnode";
import { safeUrl } from "../render";
import { withNewIds } from "../tree";
import type { BlockPreset, ContentCategory, ElementNode, JsonSchema, JsonValue, PageNode, SlotRule } from "../types";

export const PHRASING: SlotRule = { accepts: ["phrasing"], text: true };
export const PHRASING_STATIC: SlotRule = { accepts: ["phrasing"], rejects: ["interactive"], text: true };
export const FLOW: SlotRule = { accepts: ["flow"], text: true };
export const LAYOUT: SlotRule = { accepts: ["flow"] };

export const INLINE: ContentCategory[] = ["flow", "phrasing"];
export const CONTROL: ContentCategory[] = ["flow", "phrasing", "interactive"];
export const BLOCK: ContentCategory[] = ["flow"];

/** Icono del contrato: `<z-icon name size [variant] [label]>`. */
export function zicon(name: unknown, size: number, variant?: unknown, label?: string): VEl {
  return {
    t: "z-icon",
    a: { name: String(name), variant: variant === "solid" ? "solid" : undefined, size: String(size), label: label || undefined },
  };
}

/** Booleano como lo escribe React en un `data-*` o `aria-*`: `"true"` o ausente. */
export const flag = (v: unknown) => (v === true ? "true" : undefined);

export const enumOf = (values: (string | number)[], def: string | number, description?: string): JsonSchema => ({
  type: typeof values[0] === "number" ? "integer" : "string",
  enum: values,
  default: def,
  "x-control": "select",
  ...(description ? { description } : {}),
});

export const text = (description?: string, def?: string): JsonSchema => ({
  type: "string",
  "x-control": "text",
  ...(def !== undefined ? { default: def } : {}),
  ...(description ? { description } : {}),
});

export const bool = (def = false, description?: string): JsonSchema => ({
  type: "boolean",
  default: def,
  "x-control": "switch",
  ...(description ? { description } : {}),
});

export const icon = (description?: string): JsonSchema => ({
  type: "string",
  "x-control": "icon",
  ...(description ? { description } : {}),
});

export const SPACE = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20];

/** Texto de una prop, o `undefined` si falta o está vacía. */
export const s = (v: unknown) => (typeof v === "string" && v ? v : undefined);

type Row = Record<string, JsonValue>;
/** Las filas de una lista de datos. Lo que no sea un objeto se salta: el documento puede venir sin validar. */
export const rows = (v: unknown): Row[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object" && !Array.isArray(x)) : []);
export const record = (v: unknown): Row => (v && typeof v === "object" && !Array.isArray(v) ? (v as Row) : {});

/** Lista de objetos: el panel edita cada uno con sus campos. */
export const listOf = (properties: Record<string, JsonSchema>, required: string[], description?: string): JsonSchema => ({
  type: "array",
  items: { type: "object", additionalProperties: false, properties, required },
  "x-control": "json",
  ...(description ? { description } : {}),
});

export const link = (description = "Destino."): JsonSchema => ({
  type: "string",
  format: "uri-reference",
  "x-control": "link",
  description,
});

export const RATIO: JsonSchema = {
  anyOf: [
    { type: "number", exclusiveMinimum: 0 },
    { type: "string", pattern: "^\\s*\\d+(\\.\\d+)?\\s*(/\\s*\\d+(\\.\\d+)?\\s*)?$" },
  ],
  default: "16 / 9",
  "x-control": "text",
  description: "Proporción: un número (1.5) o «ancho / alto» (16 / 9).",
};
export const ratioOf = (r: unknown, fallback = "16 / 9") =>
  typeof r === "number" && Number.isFinite(r) && r > 0 ? String(r) : typeof r === "string" && /^[\d.\s/]+$/.test(r) ? r : fallback;

/** El título de una tarjeta: con destino, un enlace que la cubre entera. */
export const titleLink = (href: unknown, title: VNode[]): VNode[] =>
  s(href) ? [h("a", { class: "z-card__link", href: safeUrl(href) }, ...title)] : title;

const CARD_TONES: unknown[] = ["accent", "info", "success", "warning", "danger", 1, 2, 3, 4, 5, 6, 7, 8];
export const cardTone = (v: unknown) => (CARD_TONES.includes(v) ? String(v) : undefined);

type Kids = string | PageNode[];
const kids = (content: Kids): PageNode[] => (typeof content === "string" ? [{ id: "", type: "#text", text: content }] : content);
/** Un nodo de un ejemplo de partida. Sus ids los pone `example`. */
export const el = (type: string, props: Record<string, JsonValue> = {}, children?: Kids, slots?: Record<string, Kids>): ElementNode => ({
  id: "",
  type,
  ...(Object.keys(props).length ? { props } : {}),
  ...(children ? { children: kids(children) } : {}),
  ...(slots ? { slots: Object.fromEntries(Object.entries(slots).map(([name, content]) => [name, kids(content)])) } : {}),
});
export const example = (id: string, title: string, node: ElementNode): BlockPreset => {
  let n = 0;
  return { id, title, node: withNewIds(node, () => `p${(n++).toString(36)}`) };
};

// Un menú: su lista y sus entradas, para todo lo que abre uno.
export const popover = (id: string, label: string | undefined, size: string, ...entries: VNode[]) =>
  h("div", { id, popover: "", class: "z-liquid z-menu", role: "menu", "aria-label": label, "data-size": size }, ...entries);

const ENTRY: Record<string, JsonSchema> = {
  type: enumOf(["item", "label", "separator"], "item", "Una acción, el título de un grupo o una línea que separa."),
  label: text("Texto."),
  icon: icon("Icono antes del texto."),
  href: link("Destino. Sin él, un botón."),
  shortcut: text("Atajo que se lee a la derecha."),
  danger: bool(false, "Acción que borra o no se puede deshacer."),
  disabled: bool(false, "No se puede elegir."),
};
export const MENU_ITEMS = listOf(ENTRY, [], "Entradas del menú, en orden.");
/** El componente pide un id en cada entrada; en el documento es su posición. */
export const withEntryIds = (props: Row): Row => ({
  ...props,
  items: rows(props.items).map((entry, i) => ({ id: `item-${i}`, ...entry })),
});
export const menuEntries = (items: unknown): VEl[] =>
  rows(items).map((entry) => {
    if (entry.type === "separator") return h("div", { class: "z-menu__separator", role: "separator" });
    if (entry.type === "label") return h("div", { class: "z-menu__label" }, s(entry.label) ?? "");
    const off = entry.disabled === true;
    const href = off ? undefined : safeUrl(entry.href);
    return h(
      href ? "a" : "button",
      {
        type: href ? undefined : "button",
        href,
        role: "menuitem",
        class: "z-menu__item",
        tabindex: "-1",
        "data-danger": entry.danger === true ? "" : undefined,
        "data-disabled": off ? "" : undefined,
        "aria-disabled": flag(off),
      },
      h("span", { class: "z-menu__icon" }, s(entry.icon) ? zicon(entry.icon, 14) : null),
      h("span", { class: "z-menu__text" }, s(entry.label) ?? ""),
      s(entry.shortcut) ? h("kbd", { class: "z-menu__shortcut" }, s(entry.shortcut)) : null,
    );
  });

/** Datos que lee zui/dom. Dentro de un <script> las entidades no se leen: esos caracteres van con su escape de JSON. */
export const jsonScript = (attr: string, value: unknown): VEl =>
  h(
    "script",
    { type: "application/json", [attr]: "" },
    (JSON.stringify(value) ?? "null").replace(/[&<>]/g, (ch) => `\\u00${ch.charCodeAt(0).toString(16)}`),
  );
