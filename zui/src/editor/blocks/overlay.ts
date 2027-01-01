// Lo que se abre encima de la página: diálogos, cajones, paneles anclados, ayudas y menús contextuales. El bloque lleva el
// botón y lo que abre; los une un id y los mueve zui/dom.

import { type VNode, h } from "../../core/vnode";
import type { BlockSpec, RenderContext } from "../render";
import { oneOf, withAttrs } from "../render";
import type { JsonValue, SlotRule } from "../types";
import {
  BLOCK,
  FLOW,
  INLINE,
  MENU_ITEMS,
  PHRASING,
  PHRASING_STATIC,
  el,
  example,
  menuEntries,
  popover,
  s,
  text,
  withEntryIds,
  zicon,
} from "./shared";

const SIZES = ["sm", "md", "lg"];
const SIDES = ["top", "right", "bottom", "left"];
const TRIGGER: SlotRule = { types: ["Button", "IconButton"], max: 1, required: true };
/** Cada botón del pie cierra la capa. */
const FOOTER: SlotRule = { types: ["Button"] };

type Props = Record<string, JsonValue>;
const placement = (props: Props, side: string, align: string) => {
  const at = oneOf(props.side, SIDES, side);
  const line = oneOf(props.align, ["start", "center", "end"], align);
  // A los lados, zui/dom solo lo centra.
  return line === "center" || at === "left" || at === "right" ? at : `${at}-${line}`;
};
const close = (props: Props, type: string) =>
  props.hideClose === true
    ? null
    : h(
        "button",
        { type: "button", class: `z-overlay-close ${type}__close`, "aria-label": s(props.closeLabel) ?? "Close", "data-z-close": "" },
        zicon("x-mark", 16),
      );

/** Un `<dialog>` con su botón: el de Modal y el de Drawer solo cambian de clase y de atributos. */
function dialog(
  { props, children, slot, has, id }: RenderContext,
  type: "z-modal" | "z-drawer",
  attrs: Record<string, string | undefined>,
  grip?: VNode,
) {
  const described = has("description");
  const heading = [
    h("h2", { id: `${id}-title`, class: `${type}__title` }, ...slot("title")),
    described ? h("p", { id: `${id}-description`, class: `${type}__description` }, ...slot("description")) : null,
  ];
  return h(
    "div",
    {},
    ...slot("trigger").map((button) => withAttrs(button, { "data-z-open": `#${id}-dialog` })),
    h(
      "dialog",
      {
        id: `${id}-dialog`,
        class: `z-liquid ${type}`,
        ...attrs,
        "data-size": oneOf(props.size, SIZES, "md"),
        "aria-labelledby": `${id}-title`,
        "aria-describedby": described ? `${id}-description` : undefined,
      },
      grip,
      h("header", { class: `${type}__header` }, ...(type === "z-modal" ? [h("div", { class: "z-modal__heading" }, ...heading)] : heading)),
      h("div", { class: `${type}__body` }, ...children),
      has("footer")
        ? h("footer", { class: `${type}__footer` }, ...slot("footer").map((button) => withAttrs(button, { "data-z-close": "" })))
        : null,
      close(props, type),
    ),
  );
}
const DIALOG_SLOTS = { trigger: TRIGGER, title: { ...PHRASING_STATIC, required: true }, description: PHRASING, footer: FOOTER };
const button = (label: string, props: Props = {}) => el("Button", props, label);

/** Información que se asoma junto a su disparador al pasar el puntero o enfocarlo. */
const hint = (id: string, type: string, arrow: boolean, children: VNode[]) =>
  h("div", { id, popover: "manual", class: `z-liquid ${type}`, role: "tooltip", "data-arrow": arrow ? "" : undefined }, ...children);

export const OVERLAY_BLOCKS: BlockSpec[] = [
  {
    type: "Modal",
    package: "zui",
    icon: "window",
    categories: BLOCK,
    layout: true,
    wasPreset: true,
    // Con el componente, cerrar desde el pie lo haría la aplicación.
    markup: true,
    children: FLOW,
    slots: DIALOG_SLOTS,
    props: { size: true, fullScreen: true, hideClose: true, closeLabel: true },
    a11y: [{ rule: "required-text", slot: "title", message: "un diálogo necesita título" }],
    render: (ctx) => dialog(ctx, "z-modal", { "data-fullscreen": oneOf(ctx.props.fullScreen, ["compact", "always"], "") || undefined }),
    presets: [
      example(
        "con-pie",
        "Con pie",
        el("Modal", {}, [el("Paragraph", {}, "Your content.")], {
          trigger: [button("Edit profile")],
          title: "Edit profile",
          description: "Changes apply to your whole workspace.",
          footer: [button("Cancel"), button("Save", { variant: "primary" })],
        }),
      ),
    ],
  },
  {
    type: "Drawer",
    package: "zui",
    icon: "view-columns",
    categories: BLOCK,
    layout: true,
    wasPreset: true,
    markup: true,
    children: FLOW,
    slots: DIALOG_SLOTS,
    props: { side: true, size: true, dragToClose: true, handleLabel: true, hideClose: true, closeLabel: true },
    a11y: [{ rule: "required-text", slot: "title", message: "un cajón necesita título" }],
    render: (ctx) => {
      const { props } = ctx;
      const drag = props.dragToClose === true;
      return dialog(
        ctx,
        "z-drawer",
        { "data-side": oneOf(props.side, SIDES, "right"), "data-drag": drag ? "" : undefined },
        drag
          ? h(
              "button",
              {
                type: "button",
                class: "z-drawer__handle",
                "aria-label": s(props.handleLabel) ?? s(props.closeLabel) ?? "Close",
                "data-z-close": "",
              },
              h("span", { class: "z-drawer__grip", "aria-hidden": "true" }),
            )
          : null,
      );
    },
    presets: [
      example(
        "filtros",
        "Filtros",
        el("Drawer", {}, [el("Paragraph", {}, "Your content.")], {
          trigger: [button("Filters")],
          title: "Filters",
          description: "Narrow the list of projects.",
          footer: [button("Apply", { variant: "primary" })],
        }),
      ),
    ],
  },
  {
    type: "Popover",
    package: "zui",
    icon: "chat-bubble-bottom-left",
    categories: BLOCK,
    wasPreset: true,
    children: FLOW,
    slots: { trigger: TRIGGER },
    required: ["label"],
    props: { label: true, side: true, align: true, arrow: true, showClose: true, closeLabel: true },
    a11y: [{ rule: "name", props: ["label"], message: "un panel necesita `label`: es su nombre accesible" }],
    render: ({ props, children, slot, id }) => {
      const arrow = props.arrow === true;
      return h(
        "div",
        {},
        ...slot("trigger").map((node) =>
          withAttrs(node, {
            "aria-haspopup": "dialog",
            "aria-expanded": "false",
            "data-z-open": `#${id}-popover`,
            "data-z-placement": placement(props, "bottom", "end"),
          }),
        ),
        h(
          "div",
          {
            id: `${id}-popover`,
            popover: "",
            class: "z-liquid z-popover",
            role: "dialog",
            "aria-label": s(props.label),
            "data-arrow": arrow ? "" : undefined,
            "data-close": props.showClose === true ? "" : undefined,
          },
          ...(arrow ? [h("div", { class: "z-popover__body" }, ...children)] : children),
          props.showClose === true ? close(props, "z-popover") : null,
        ),
      );
    },
    presets: [
      example(
        "anclado",
        "Anclado",
        el("Popover", { label: "Usage", align: "start" }, [el("Paragraph", {}, "412 GB of 512 GB used.")], { trigger: [button("Usage")] }),
      ),
    ],
  },
  {
    type: "Popconfirm",
    package: "zui",
    icon: "question-mark-circle",
    categories: BLOCK,
    wasPreset: true,
    markup: true,
    slots: { trigger: TRIGGER, title: { ...PHRASING_STATIC, required: true }, description: PHRASING },
    props: { intent: true, icon: true, confirmLabel: true, cancelLabel: true, side: true, align: true },
    a11y: [{ rule: "required-text", slot: "title", message: "una confirmación necesita su pregunta" }],
    render: ({ props, slot, has, id }) => {
      const danger = props.intent === "danger";
      const described = has("description") ? `${id}-description` : undefined;
      const action = (variant: string, label: string, attrs: Record<string, string>) =>
        h(
          "button",
          { type: "button", class: `z-btn z-btn--${variant}`, "data-size": "sm", "aria-describedby": described, ...attrs },
          label,
        );
      return h(
        "div",
        {},
        ...slot("trigger").map((node) =>
          withAttrs(node, {
            "aria-haspopup": "dialog",
            "aria-expanded": "false",
            "data-z-open": `#${id}-popover`,
            "data-z-placement": placement(props, "top", "center"),
          }),
        ),
        h(
          "div",
          {
            id: `${id}-popover`,
            popover: "",
            class: "z-liquid z-popover z-popconfirm",
            role: "dialog",
            "aria-labelledby": `${id}-title`,
            "data-arrow": "",
          },
          h(
            "div",
            { class: "z-popover__body" },
            h(
              "div",
              { class: "z-popconfirm__content", "data-intent": danger ? "danger" : "default" },
              h(
                "span",
                { class: "z-popconfirm__icon", "aria-hidden": "true" },
                zicon(s(props.icon) ?? (danger ? "exclamation-triangle" : "question-mark-circle"), 18),
              ),
              h(
                "div",
                { class: "z-popconfirm__text" },
                h("p", { class: "z-popconfirm__title", id: `${id}-title` }, ...slot("title")),
                described ? h("p", { class: "z-popconfirm__description", id: described }, ...slot("description")) : null,
              ),
            ),
            h(
              "div",
              { class: "z-popconfirm__actions" },
              action("secondary", s(props.cancelLabel) ?? "Cancel", { autofocus: "", "data-z-close": "" }),
              action(danger ? "danger" : "primary", s(props.confirmLabel) ?? "Confirm", { "data-z-confirm": "" }),
            ),
          ),
        ),
      );
    },
    presets: [
      example(
        "borrar",
        "Borrar",
        el("Popconfirm", { intent: "danger", confirmLabel: "Delete" }, undefined, {
          trigger: [button("Delete", { variant: "danger", icon: "trash" })],
          title: "Delete this row?",
          description: "Its history goes with it.",
        }),
      ),
    ],
  },
  {
    type: "Tooltip",
    package: "zui",
    icon: "chat-bubble-oval-left",
    categories: INLINE,
    wasPreset: true,
    children: { types: ["Button", "IconButton", "Link", "Toggle"], max: 1, required: true },
    required: ["content"],
    props: { content: text("Texto que se asoma, en una frase corta."), side: true, align: true },
    render: ({ props, children }) =>
      h(
        "span",
        {},
        ...children.map((node) =>
          withAttrs(node, { "data-z-tooltip": s(props.content) ?? "", "data-z-placement": placement(props, "top", "center") }),
        ),
      ),
    presets: [
      example(
        "boton-de-icono",
        "Botón de icono",
        el("Tooltip", { content: "Copy link" }, [el("IconButton", { icon: "link", label: "Copy link" })]),
      ),
    ],
  },
  {
    type: "HoverCard",
    package: "zui",
    icon: "identification",
    categories: BLOCK,
    wasPreset: true,
    children: FLOW,
    slots: { trigger: { types: ["Link"], max: 1, required: true } },
    props: { side: true, align: true, arrow: true },
    render: ({ props, children, slot, id }) =>
      h(
        "div",
        {},
        ...slot("trigger").map((node) =>
          withAttrs(node, { "data-z-hovercard": `#${id}-card`, "data-z-placement": placement(props, "bottom", "center") }),
        ),
        hint(`${id}-card`, "z-hovercard", props.arrow === true, children),
      ),
    presets: [
      example(
        "persona",
        "Persona",
        el("HoverCard", { arrow: true }, [el("Paragraph", {}, "Ana Ruiz. Design systems, Madrid.")], {
          trigger: [el("Link", { href: "/people/ana" }, "@ana")],
        }),
      ),
    ],
  },
  {
    type: "Toggletip",
    package: "zui",
    icon: "information-circle",
    categories: BLOCK,
    wasPreset: true,
    children: PHRASING,
    required: ["label"],
    props: { label: true, icon: true, size: true, side: true, align: true, arrow: true },
    a11y: [{ rule: "name", props: ["label"], message: "el botón de ayuda necesita `label`: es su único nombre accesible" }],
    render: ({ props, children, id }) => {
      const size = oneOf(props.size, ["sm", "md"], "md");
      return h(
        "div",
        {},
        h(
          "button",
          {
            type: "button",
            class: "z-toggletip__trigger",
            "data-size": size,
            "aria-label": s(props.label),
            "aria-expanded": "false",
            "data-z-toggletip": `#${id}-tip`,
            "data-z-placement": placement(props, "top", "center"),
          },
          zicon(s(props.icon) ?? "information-circle", size === "sm" ? 14 : 16),
        ),
        hint(`${id}-tip`, "z-toggletip", props.arrow !== false, children),
      );
    },
    presets: [
      example(
        "ayuda",
        "Ayuda",
        el("Toggletip", { label: "More about shipping" }, "Free on orders over $50. Orders placed before 2pm ship the same day."),
      ),
    ],
  },
  {
    type: "ContextMenu",
    package: "zui",
    icon: "cursor-arrow-ripple",
    categories: BLOCK,
    wasPreset: true,
    children: { accepts: ["flow"], max: 1, required: true },
    required: ["items"],
    props: { items: MENU_ITEMS, label: true, size: true },
    toProps: withEntryIds,
    render: ({ props, children, id }) =>
      h(
        "div",
        {},
        h("div", { "data-z-context": `#${id}-menu` }, ...children),
        popover(`${id}-menu`, s(props.label), oneOf(props.size, ["md", "lg"], "md"), ...menuEntries(props.items)),
      ),
    presets: [
      example(
        "tarjeta",
        "Tarjeta",
        el(
          "ContextMenu",
          {
            items: [
              { label: "Rename", icon: "pencil", shortcut: "F2" },
              { label: "Duplicate", icon: "document-duplicate" },
              { type: "separator" },
              { label: "Delete", icon: "trash", danger: true },
            ],
          },
          [el("Card", {}, [el("Paragraph", {}, "Right-click here")])],
        ),
      ),
    ],
  },
  {
    type: "ActionBar",
    package: "zui",
    icon: "check-circle",
    categories: BLOCK,
    wasPreset: true,
    // El componente solo se ve con `open`, que lleva la aplicación.
    markup: true,
    children: { types: ["Button", "IconButton", "Menu"] },
    slots: { count: { ...PHRASING_STATIC, required: true } },
    props: { label: true, closeLabel: true, position: true },
    render: ({ props, children, slot }) => {
      const label = s(props.closeLabel) ?? "Clear selection";
      return h(
        "div",
        {
          "data-position": oneOf(props.position, ["fixed", "sticky", "inline"], "fixed"),
          role: "toolbar",
          "aria-label": s(props.label) ?? "Selection actions",
          "aria-orientation": "horizontal",
          class: "z-toolbar z-liquid z-actionbar",
          "data-variant": "glass",
          "data-size": "sm",
        },
        h("span", { class: "z-actionbar__count", "aria-live": "polite", "aria-atomic": "true" }, ...slot("count")),
        h("span", { role: "separator", "aria-orientation": "vertical", class: "z-toolbar__separator" }),
        h("span", { class: "z-actionbar__actions" }, ...children),
        h("button", { type: "button", class: "z-actionbar__close", "aria-label": label, title: label }, zicon("x-mark", 14)),
      );
    },
    presets: [
      example(
        "seleccion-de-filas",
        "Selección de filas",
        el(
          "ActionBar",
          { position: "inline" },
          [
            button("Archive", { variant: "ghost", size: "sm", icon: "archive-box" }),
            button("Label", { variant: "ghost", size: "sm", icon: "tag" }),
            button("Delete", { variant: "danger", size: "sm", icon: "trash" }),
          ],
          { count: "3 selected" },
        ),
      ),
    ],
  },
];
