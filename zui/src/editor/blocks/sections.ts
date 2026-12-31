// Bloques que reparten contenido en secciones: pestañas, acordeón y plegable. Cada sección es un bloque con su título en un
// hueco y dentro, los bloques que se quieran. El marcado es el de html.json, y el comportamiento lo pone zui/dom.

import { type VEl, h } from "../../core/vnode";
import type { BlockSpec, RenderContext, RenderPart } from "../render";
import { oneOf } from "../render";
import type { BlockPreset, ElementNode, JsonValue, PageNode } from "../types";
import { BLOCK, FLOW, PHRASING_STATIC, bool, flag, icon, zicon } from "./shared";

const LEVELS = [2, 3, 4, 5, 6];
const s = (v: unknown) => (typeof v === "string" && v ? v : undefined);
/** Sin padre, la pieza se pinta sola: es la única de su lista. */
const siblings = ({ parent, ...self }: RenderContext): RenderPart[] => parent?.items ?? [self];
/** Las que empiezan abiertas. */
const opened = (items: RenderPart[]) => items.filter((item) => item.props.open === true).map((item) => item.id);

const text = (id: string, value: string): PageNode => ({ id, type: "#text", text: value });
/** Un ejemplo con sus secciones: título, contenido y props. */
const preset = (
  id: string,
  title: string,
  type: string,
  props: Record<string, JsonValue>,
  piece: { type: string; slot: string },
  parts: [title: string, content: string, props?: Record<string, JsonValue>][],
): BlockPreset => ({
  id,
  title,
  node: {
    id: "p0",
    type,
    ...(Object.keys(props).length ? { props } : {}),
    children: parts.map(
      ([label, content, own], i): ElementNode => ({
        id: `s${i}`,
        type: piece.type,
        ...(own ? { props: own } : {}),
        slots: { [piece.slot]: [text(`s${i}t`, label)] },
        children: [text(`s${i}c`, content)],
      }),
    ),
  },
});

const PANEL = { type: "TabPanel", slot: "label" };
const ACCOUNT: Parameters<typeof preset>[5] = [
  ["Overview", "Overview content."],
  ["Activity", "Activity content."],
  ["Settings", "Settings content.", { icon: "cog" }],
];
const ITEM = { type: "AccordionItem", slot: "title" };

const chevron = (cls: string, size: number, hidden?: true): VEl =>
  h("span", { class: cls, "aria-hidden": hidden ? "true" : undefined }, zicon("chevron-down", size));

export const SECTION_BLOCKS: BlockSpec[] = [
  {
    type: "Tabs",
    package: "zui",
    icon: "folder",
    categories: BLOCK,
    children: { types: ["TabPanel"] },
    props: { variant: true, size: true, orientation: true, label: true, overflow: true, moreLabel: true },
    items: ([first]): Record<string, JsonValue> => (first === undefined ? {} : { defaultValue: first }),
    render: ({ props, children, items }) => {
      const orientation = oneOf(props.orientation, ["horizontal", "vertical"], "horizontal");
      const size = oneOf(props.size, ["sm", "md"], "md");
      const menu = props.overflow === "menu" && orientation === "horizontal" ? "menu" : undefined;
      const active = opened(items)[0] ?? items[0]?.id;
      return h(
        "div",
        {
          class: "z-tabs",
          "data-orientation": orientation,
          "data-overflow": menu,
          "data-more-label": menu && s(props.moreLabel),
        },
        h(
          "div",
          {
            role: "tablist",
            class: "z-tabs__list",
            "data-variant": oneOf(props.variant, ["segmented", "pill", "underline"], "segmented"),
            "data-size": size,
            "data-orientation": orientation,
            "aria-orientation": orientation === "vertical" ? orientation : undefined,
            "aria-label": s(props.label),
            "data-overflow": menu,
          },
          ...items.map((item) =>
            h(
              "button",
              {
                key: item.id,
                type: "button",
                role: "tab",
                class: "z-tabs__tab",
                "data-value": item.id,
                "data-state": item.id === active ? "active" : "inactive",
                "data-disabled": item.props.disabled === true ? "" : undefined,
                "aria-selected": String(item.id === active),
                "aria-controls": `${item.id}-panel`,
                id: `${item.id}-tab`,
                disabled: item.props.disabled === true,
              },
              s(item.props.icon) ? zicon(item.props.icon, size === "sm" ? 14 : 16) : null,
              h("span", { class: "z-tabs__label" }, ...item.slot("label")),
              ...item.slot("badge"),
            ),
          ),
        ),
        ...children,
      );
    },
    presets: [
      preset("pestanas-segmentadas", "Pestañas segmentadas", "Tabs", { label: "Account sections" }, PANEL, ACCOUNT),
      preset("pastilla", "Pastilla", "Tabs", { variant: "pill", label: "Account sections" }, PANEL, ACCOUNT),
      preset("subrayado", "Subrayado", "Tabs", { variant: "underline", label: "Account sections" }, PANEL, ACCOUNT),
    ],
  },
  {
    type: "TabPanel",
    package: "zui",
    title: "Tab panel",
    description: "Una pestaña: su nombre y los bloques de su panel.",
    icon: "folder",
    categories: [],
    parents: ["Tabs"],
    children: FLOW,
    slots: { label: { ...PHRASING_STATIC, required: true }, badge: { types: ["Badge"], max: 1 } },
    props: {
      icon: icon("Icono antes del nombre."),
      disabled: bool(false, "No se puede elegir."),
      open: bool(false, "La página empieza en ella. Sin ninguna, la primera."),
    },
    render: (ctx) => {
      const items = siblings(ctx);
      const active = (opened(items)[0] ?? items[0]?.id) === ctx.id;
      return h(
        "div",
        {
          role: "tabpanel",
          class: "z-tabs__panel",
          "data-value": ctx.id,
          "data-state": active ? "active" : "inactive",
          id: `${ctx.id}-panel`,
          "aria-labelledby": `${ctx.id}-tab`,
          tabindex: "0",
          hidden: !active,
        },
        ...ctx.children,
      );
    },
  },
  {
    type: "Accordion",
    package: "zui",
    icon: "queue-list",
    categories: BLOCK,
    children: { types: ["AccordionItem"] },
    props: { type: true, headingLevel: true, variant: true, collapsible: true },
    items: (open) => ({ defaultValue: open }),
    render: ({ props, children }) =>
      h(
        "div",
        {
          class: "z-accordion",
          "data-type": oneOf(props.type, ["single", "multiple"], "single"),
          "data-variant": props.variant === "card" ? "card" : undefined,
          "data-collapsible": props.collapsible === false ? "false" : undefined,
        },
        ...children,
      ),
    presets: [
      preset(
        "preguntas-frecuentes-una-abierta-a-la-vez-data-type-multiple-permite-varias",
        'Preguntas frecuentes (una abierta a la vez; data-type="multiple" permite varias)',
        "Accordion",
        {},
        ITEM,
        [
          ["How does billing work?", "You are charged monthly.", { open: true }],
          ["Can I cancel anytime?", "Yes, from the billing page."],
        ],
      ),
      preset(
        "tarjeta-siempre-una-abierta-e-item-deshabilitado-data-variant-card-data-collapsible-false",
        'Tarjeta, siempre una abierta e item deshabilitado (data-variant="card", data-collapsible="false")',
        "Accordion",
        { variant: "card", collapsible: false },
        ITEM,
        [
          ["Plan", "Pro, billed yearly.", { open: true }],
          ["Seats", "12 of 20 in use."],
          ["Single sign-on", "Enterprise only.", { disabled: true }],
        ],
      ),
    ],
  },
  {
    type: "AccordionItem",
    package: "core",
    group: "navigation",
    title: "Accordion item",
    description: "Una sección de un acordeón: su título y los bloques que enseña al abrirse.",
    icon: "queue-list",
    categories: [],
    parents: ["Accordion"],
    children: FLOW,
    slots: { title: { ...PHRASING_STATIC, required: true } },
    props: {
      icon: icon("Icono antes del título."),
      disabled: bool(false, "No se puede abrir ni cerrar."),
      open: bool(false, "La página empieza con ella abierta."),
    },
    render: (ctx) => {
      const { props, parent, id } = ctx;
      const open = opened(siblings(ctx));
      const state = (parent?.props.type === "multiple" ? props.open === true : open[0] === id) ? "open" : "closed";
      const off = props.disabled === true ? "" : undefined;
      return h(
        "div",
        { class: "z-accordion__item", "data-state": state, "data-value": id, "data-disabled": off },
        h(
          `h${oneOf(parent?.props.headingLevel, LEVELS, 3)}`,
          { class: "z-accordion__header" },
          h(
            "button",
            {
              type: "button",
              class: "z-accordion__trigger",
              "data-state": state,
              "data-disabled": off,
              "aria-expanded": String(state === "open"),
              "aria-controls": `${id}-content`,
              id: `${id}-title`,
              disabled: off === "",
            },
            s(props.icon) ? zicon(props.icon, 16) : null,
            h("span", { class: "z-accordion__title" }, ...ctx.slot("title")),
            chevron("z-accordion__chevron", 14),
          ),
        ),
        h(
          "div",
          {
            class: "z-accordion__content",
            "data-state": state,
            role: "region",
            id: `${id}-content`,
            "aria-labelledby": `${id}-title`,
            hidden: state === "closed",
          },
          h("div", { class: "z-accordion__body" }, ...ctx.children),
        ),
      );
    },
  },
  {
    type: "Collapsible",
    package: "zui",
    icon: "chevron-up-down",
    categories: BLOCK,
    children: FLOW,
    slots: { title: { ...PHRASING_STATIC, required: true } },
    props: { id: true, icon: true, defaultOpen: true, disabled: true, peek: true, variant: true },
    render: ({ props, children, slot, id }) => {
      const peek = typeof props.peek === "number" && props.peek > 0 ? props.peek : undefined;
      const open = props.defaultOpen === true;
      const state = open ? "open" : "closed";
      const own = s(props.id);
      const content = `${own ?? id}-content`;
      const trigger = h(
        "button",
        {
          type: "button",
          class: "z-collapsible__trigger",
          "aria-expanded": String(open),
          "aria-controls": content,
          disabled: props.disabled === true,
        },
        s(props.icon) ? zicon(props.icon, 16) : null,
        h("span", { class: "z-collapsible__title" }, ...slot("title")),
        chevron("z-collapsible__chevron", 16, true),
      );
      return h(
        "div",
        {
          id: own,
          class: "z-collapsible",
          "data-state": state,
          "data-variant": oneOf(props.variant, ["plain", "card"], "plain"),
          "data-peek": flag(peek !== undefined),
          "data-disabled": flag(props.disabled),
          ...(peek ? { s: { "--z-collapsible-peek": `${peek}px` } } : {}),
        },
        // Con parte a la vista, el botón va tras el texto que deja ver.
        peek ? null : trigger,
        h("div", { id: content, class: "z-collapsible__content", "data-state": state, hidden: !open && !peek }, ...children),
        peek ? trigger : null,
      );
    },
  },
];
