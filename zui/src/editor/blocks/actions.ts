// Botones agrupados, de dos estados, flotantes y con menú. Mismo marcado que html.json; los mueve zui/dom.

import { arcPositions } from "../../core/arc-menu";
import { colorVar } from "../../core/diagram";
import { h } from "../../core/vnode";
import type { BlockSpec } from "../render";
import { oneOf, safeUrl, withAttrs } from "../render";
import type { JsonSchema, JsonValue, SlotRule } from "../types";
import {
  BLOCK,
  CONTROL,
  INLINE,
  MENU_ITEMS,
  PHRASING_STATIC,
  bool,
  el,
  example,
  flag,
  icon,
  link,
  listOf,
  menuEntries,
  popover,
  rows,
  s,
  text,
  withEntryIds,
  zicon,
} from "./shared";

const SIZES = ["sm", "md", "lg"] as const;
const ICON = { xs: 12, sm: 14, md: 16, lg: 18, xl: 20 } as const;
const FAB_ICON = { sm: 18, md: 22, lg: 28 } as const;
const CORNERS = ["bottom-end", "bottom-start", "top-end", "top-start", "bottom-center"];
const AXIS = ["horizontal", "vertical"] as const;
const DISABLED = bool(false, "No se puede usar.");

type Props = Record<string, JsonValue>;
const named = (message: string) => [{ rule: "name" as const, props: ["label"], message }];

const DESTINATION: Record<string, JsonSchema> = {
  label: text("Nombre del destino."),
  value: text("Identifica el destino. Sin él, su nombre."),
  icon: icon(),
  iconVariant: { type: "string", enum: ["outline", "solid"], "x-control": "select", description: "Trazo o relleno." },
  color: { ...text("Color del botón: `accent`, `success`, un token como `chart-3` o un color."), "x-control": "text" },
  href: link(),
  disabled: DISABLED,
};

/** Las opciones con su valor: la que no lo lleva usa su texto o, si solo tiene icono, su posición. */
const choices = (items: unknown) =>
  rows(items).map((item, i) => ({ ...item, value: s(item.value) ?? s(item.label) ?? `item-${i}` }) as Props);
const CHOICE: Record<string, JsonSchema> = {
  label: text("Texto que se lee."),
  icon: icon("Icono antes del texto."),
  value: text("Valor de la opción. Sin él, su texto."),
  ariaLabel: text("Nombre accesible, si solo hay icono."),
  disabled: bool(false, "No se puede elegir."),
};

const withPressed = (props: Props): Props => {
  const items = choices(props.items);
  const on = items.filter((item) => item.on === true).map((item) => item.value as string);
  return {
    ...props,
    items: items.map(({ on: _on, ...item }) => item),
    defaultValue: props.type === "multiple" ? on : (on[0] ?? ""),
  };
};

const fab = (props: Props) => {
  const size = oneOf(props.size, SIZES, "md");
  const label = s(props.label) ?? "";
  const extended = props.extended === true;
  return h(
    "button",
    {
      type: "button",
      title: extended ? undefined : label,
      "aria-label": extended ? undefined : label,
      class: "z-fab",
      "data-size": size,
      "data-variant": oneOf(props.variant, ["primary", "secondary", "surface"], "primary"),
      "data-extended": extended ? "" : undefined,
      "data-position": oneOf(props.position, CORNERS, "") || undefined,
    },
    zicon(s(props.icon) ?? "plus", FAB_ICON[size]),
    extended ? h("span", { class: "z-fab__label" }, label) : null,
  );
};
const FAB = { icon: true, label: true, extended: true, size: true, variant: true, position: true } as const;

const BUTTONS = ["Button", "IconButton", "CopyButton", "DownloadTrigger", "Toggle", "Menu", "SplitButton"];
const BAR: SlotRule = { types: [...BUTTONS, "ButtonGroup", "ToggleGroup", "SegmentedControl", "Divider"] };

/** Un selector de una opción entre varias. `own`, la clase de la pieza que lo lleva dentro. */
export function segmented(props: Props, own?: string) {
  const size = oneOf(props.size, SIZES, "md");
  const items = choices(props.items);
  const off = (item: Props) => props.disabled === true || item.disabled === true;
  const stop = items.find((item) => item.value === props.defaultValue && !off(item)) ?? items.find((item) => !off(item));
  const vertical = props.orientation === "vertical";
  return h(
    "div",
    {
      role: "radiogroup",
      "aria-label": s(props.label),
      "aria-disabled": flag(props.disabled),
      "aria-orientation": vertical ? "vertical" : undefined,
      class: own ? `z-segmented ${own}` : "z-segmented",
      "data-size": size,
      "data-orientation": vertical ? "vertical" : undefined,
      "data-variant": props.variant === "underline" ? "underline" : undefined,
      "data-block": flag(props.fullWidth),
    },
    ...items.map((item) => {
      const on = item.value === props.defaultValue;
      return h(
        "button",
        {
          type: "button",
          role: "radio",
          "aria-checked": String(on),
          "aria-label": s(item.ariaLabel),
          "data-state": on ? "on" : "off",
          "data-disabled": off(item) ? "" : undefined,
          disabled: off(item),
          value: item.value as string,
          tabindex: item === stop ? "0" : "-1",
          class: "z-segmented__item",
        },
        s(item.icon) ? zicon(item.icon, ICON[size]) : null,
        s(item.label) ? h("span", { class: "z-segmented__label" }, s(item.label)) : null,
      );
    }),
  );
}

export const ACTION_BLOCKS: BlockSpec[] = [
  {
    type: "ButtonGroup",
    package: "zui",
    icon: "view-columns",
    categories: BLOCK,
    wasPreset: true,
    children: { types: BUTTONS },
    props: { label: true, orientation: true, attached: true, connected: true },
    a11y: named("un grupo de botones necesita nombre"),
    render: ({ props, children }) =>
      h(
        "div",
        {
          role: "group",
          "aria-label": s(props.label),
          class: "z-btn-group",
          "data-orientation": oneOf(props.orientation, AXIS, "horizontal"),
          "data-attached": flag(props.attached !== false && props.connected !== true),
          "data-connected": flag(props.connected),
        },
        ...children,
      ),
  },
  {
    type: "CopyButton",
    package: "zui",
    icon: "clipboard-document",
    categories: CONTROL,
    wasPreset: true,
    children: PHRASING_STATIC,
    required: ["value"],
    props: {
      value: text("Texto que se copia."),
      label: true,
      copiedLabel: true,
      failedLabel: true,
      timeout: true,
      variant: true,
      size: true,
    },
    render: ({ props, children }) => {
      const size = oneOf(props.size, ["xs", "sm", "md", "lg", "xl"] as const, "sm");
      const bare = children.length === 0;
      const label = bare ? (s(props.label) ?? "Copy") : undefined;
      const face = (state: string, name: string) => h("span", { class: "z-copy__icon", "data-for": state }, zicon(name, ICON[size]));
      return h(
        "span",
        { class: "z-copy" },
        h(
          "button",
          {
            type: "button",
            title: label,
            "aria-label": label,
            class: `z-btn z-btn--${oneOf(props.variant, ["primary", "secondary", "tonal", "outline", "ghost", "danger", "glass"], "ghost")}${bare ? " z-btn--icon" : ""} z-copy__button`,
            "data-size": size,
            "data-value": s(props.value) ?? "",
            "data-copied-label": props.copiedLabel === "Copied" ? undefined : s(props.copiedLabel),
            "data-failed-label": props.failedLabel === "Copy failed" ? undefined : s(props.failedLabel),
            "data-timeout": typeof props.timeout === "number" && props.timeout !== 2000 ? String(props.timeout) : undefined,
          },
          h(
            "span",
            { class: "z-copy__icons", "aria-hidden": "true" },
            face("idle", "document-duplicate"),
            face("copied", "check"),
            face("failed", "x-mark"),
          ),
          ...children,
        ),
        h("span", { class: "z-copy__status", role: "status", "data-state": "idle" }),
      );
    },
  },
  {
    type: "DownloadTrigger",
    package: "zui",
    icon: "arrow-down-tray",
    categories: CONTROL,
    wasPreset: true,
    children: PHRASING_STATIC,
    required: ["href", "fileName"],
    props: { href: link("Archivo que se descarga."), fileName: true, variant: true, size: true, icon: icon() },
    a11y: [{ rule: "name", props: [], text: true, message: "un botón necesita texto" }],
    render: ({ props, children }) =>
      h(
        "button",
        {
          type: "button",
          class: `z-btn z-btn--${oneOf(props.variant, ["primary", "secondary", "ghost"], "secondary")} z-download`,
          "data-size": oneOf(props.size, SIZES, "md"),
          "data-z-download": "",
          "data-href": safeUrl(props.href),
          "data-file-name": s(props.fileName),
        },
        zicon(s(props.icon) ?? "arrow-down-tray", 16),
        ...children,
      ),
    presets: [
      example(
        "archivo",
        "Archivo",
        el("DownloadTrigger", { href: "https://zuccadev-labs.github.io/zuix/llms.txt", fileName: "llms.txt" }, "Download"),
      ),
    ],
  },
  {
    type: "Fab",
    package: "zui",
    icon: "plus",
    categories: CONTROL,
    wasPreset: true,
    required: ["icon", "label"],
    props: FAB,
    a11y: named("un botón flotante necesita `label`: es su nombre accesible"),
    render: ({ props }) => fab(props),
  },
  {
    type: "ArcMenu",
    package: "zui",
    icon: "bars-2",
    categories: BLOCK,
    required: ["label", "items"],
    props: {
      label: true,
      items: listOf(DESTINATION, ["label", "icon"], "Destinos, de tres a cinco."),
      value: text("Destino actual."),
      icon: true,
      shape: true,
      position: true,
      closeLabel: true,
    },
    a11y: named("un menú necesita `label`: es el nombre de su botón"),
    toProps: (props) => ({
      ...props,
      items: choices(props.items).map((item) => ({ ...item, href: safeUrl(item.href) })) as JsonValue,
    }),
    render: ({ props, id }) => {
      const items = choices(props.items);
      const spots = arcPositions(items.length);
      const label = s(props.label);
      const close = s(props.closeLabel) ?? "Close";
      const panel = `${id}-arc`;
      const hide = { popovertarget: panel, popovertargetaction: "hide" };
      const mark = () => zicon(s(props.icon) ?? "bars-2", 20);
      return h(
        "div",
        { class: "z-arc-menu", "data-position": oneOf(props.position, ["fixed", "static"], "fixed") },
        h("button", { type: "button", class: "z-arc-menu__handle", "aria-label": label, title: label, popovertarget: panel }, mark()),
        h(
          "nav",
          {
            id: panel,
            popover: "auto",
            class: "z-arc-menu__panel",
            "aria-label": label,
            "data-shape": oneOf(props.shape, ["circle", "rounded"], "circle"),
          },
          h("button", { type: "button", class: "z-arc-menu__close", "aria-label": close, title: close, ...hide }, mark()),
          h(
            "ul",
            { class: "z-arc-menu__list" },
            ...items.map((item, i) => {
              const color = colorVar(s(item.color));
              const off = item.disabled === true;
              const href = off ? undefined : safeUrl(item.href);
              return h(
                "li",
                {
                  class: "z-arc-menu__spot",
                  "data-color": color ? "" : undefined,
                  s: { "--x": spots[i]?.x ?? 0, "--y": spots[i]?.y ?? 1, ...(color ? { "--z-arc-color": color } : {}) },
                },
                h(
                  href ? "a" : "button",
                  {
                    type: href ? undefined : "button",
                    href,
                    class: "z-arc-menu__item",
                    "aria-current": s(props.value) && item.value === props.value ? "page" : undefined,
                    disabled: off,
                    ...(href || off ? {} : hide),
                  },
                  h(
                    "span",
                    { class: "z-arc-menu__icon", "aria-hidden": "true" },
                    zicon(item.icon, 22, oneOf(item.iconVariant, ["outline", "solid"], "outline")),
                  ),
                  h("span", { class: "z-arc-menu__label" }, s(item.label) ?? ""),
                ),
              );
            }),
          ),
        ),
      );
    },
    presets: [
      example(
        "navegacion",
        "Navegación",
        el("ArcMenu", {
          label: "Main menu",
          value: "dashboard",
          items: [
            { value: "history", label: "History", icon: "clock" },
            { value: "devices", label: "Devices", icon: "mobile" },
            { value: "dashboard", label: "Dashboard", icon: "squares-2x2" },
            { value: "activity", label: "Activity", icon: "signal" },
            { value: "profile", label: "Profile", icon: "user" },
          ],
        }),
      ),
    ],
  },
  {
    type: "FabMenu",
    package: "zui",
    icon: "square-plus",
    categories: BLOCK,
    wasPreset: true,
    required: ["icon", "label", "items"],
    props: { ...FAB, items: MENU_ITEMS },
    a11y: named("un botón flotante necesita `label`: es su nombre accesible"),
    toProps: withEntryIds,
    render: ({ props, id }) => {
      const menu = popover(`${id}-menu`, s(props.label), "lg", ...menuEntries(props.items));
      return h(
        "span",
        {},
        withAttrs(fab(props), {
          "aria-haspopup": "menu",
          "aria-expanded": "false",
          "data-z-open": `#${id}-menu`,
          "data-z-placement": "top-end",
        }),
        { ...menu, a: { ...menu.a, class: "z-liquid z-menu z-fab-menu" } },
      );
    },
    presets: [
      example(
        "acciones",
        "Acciones",
        el("FabMenu", {
          icon: "plus",
          label: "Create",
          items: [
            { label: "Document", icon: "document-text" },
            { label: "Image", icon: "photo" },
            { label: "Folder", icon: "folder-plus" },
          ],
        }),
      ),
    ],
  },
  {
    type: "SegmentedControl",
    package: "zui",
    icon: "adjustments-horizontal",
    categories: BLOCK,
    wasPreset: true,
    required: ["items", "label"],
    props: {
      items: listOf(CHOICE, [], "Opciones, de dos a cinco."),
      defaultValue: text("Valor de la opción con la que empieza."),
      label: true,
      size: true,
      fullWidth: true,
      orientation: true,
      variant: true,
      disabled: DISABLED,
    },
    a11y: named("un selector necesita nombre"),
    toProps: (props) => ({ ...props, items: choices(props.items) }),
    render: ({ props }) => segmented(props),
  },
  {
    type: "SplitButton",
    package: "zui",
    icon: "chevron-down",
    categories: BLOCK,
    wasPreset: true,
    children: PHRASING_STATIC,
    required: ["items"],
    props: { icon: true, items: MENU_ITEMS, menuLabel: true, variant: true, size: true, disabled: DISABLED },
    a11y: [{ rule: "name", props: [], text: true, message: "un botón necesita texto" }],
    toProps: withEntryIds,
    render: ({ props, children, id }) => {
      const size = oneOf(props.size, SIZES, "md");
      const variant = oneOf(props.variant, ["primary", "secondary", "ghost"], "primary");
      const label = s(props.menuLabel) ?? "More options";
      const px = size === "sm" ? 14 : 16;
      return h(
        "div",
        { class: "z-split-button", role: "group", "data-variant": variant, "data-size": size },
        h(
          "button",
          {
            type: "button",
            class: `z-btn z-btn--${variant} z-split-button__main`,
            "data-size": size,
            disabled: props.disabled === true,
          },
          s(props.icon) ? zicon(props.icon, px) : null,
          ...children,
        ),
        h(
          "button",
          {
            type: "button",
            class: `z-btn z-btn--icon z-btn--${variant} z-split-button__toggle`,
            "data-size": size,
            "aria-label": label,
            title: label,
            disabled: props.disabled === true,
            "aria-haspopup": "menu",
            "aria-expanded": "false",
            "data-z-open": `#${id}-menu`,
            "data-z-placement": "bottom-end",
          },
          zicon("chevron-down", px),
        ),
        popover(`${id}-menu`, label, "md", ...menuEntries(props.items)),
      );
    },
    presets: [
      example(
        "con-alternativas",
        "Con alternativas",
        el(
          "SplitButton",
          {
            icon: "paper-airplane",
            items: [
              { label: "Schedule", icon: "clock" },
              { label: "Save as draft", icon: "document-duplicate" },
            ],
          },
          "Publish",
        ),
      ),
    ],
  },
  {
    type: "Swap",
    package: "zui",
    icon: "arrows-right-left",
    categories: INLINE,
    wasPreset: true,
    slots: { off: { ...PHRASING_STATIC, required: true }, on: { ...PHRASING_STATIC, required: true } },
    props: { effect: true, active: true },
    render: ({ props, slot }) =>
      h(
        "span",
        {
          class: "z-swap",
          "aria-hidden": "true",
          "data-effect": oneOf(props.effect, ["fade", "rotate", "flip", "scale"], "fade"),
          "data-state": typeof props.active === "boolean" ? (props.active ? "on" : "off") : undefined,
        },
        h("span", { class: "z-swap__item", "data-for": "off" }, ...slot("off")),
        h("span", { class: "z-swap__item", "data-for": "on" }, ...slot("on")),
      ),
  },
  {
    type: "Toggle",
    package: "zui",
    icon: "bolt",
    categories: CONTROL,
    wasPreset: true,
    children: PHRASING_STATIC,
    props: { icon: true, label: true, defaultPressed: true, size: true, variant: true, disabled: DISABLED },
    a11y: [{ rule: "name", props: ["label"], text: true, message: "un botón necesita texto o `label`" }],
    render: ({ props, children }) => {
      const size = oneOf(props.size, SIZES, "md");
      const on = props.defaultPressed === true;
      return h(
        "button",
        {
          type: "button",
          title: children.length ? undefined : s(props.label),
          "aria-pressed": String(on),
          "aria-label": s(props.label),
          "data-state": on ? "on" : "off",
          "data-disabled": props.disabled === true ? "" : undefined,
          disabled: props.disabled === true,
          class: "z-toggle",
          "data-size": size,
          "data-variant": oneOf(props.variant, ["outline", "ghost"], "outline"),
          "data-icon-only": children.length ? undefined : "true",
        },
        s(props.icon) ? zicon(props.icon, ICON[size]) : null,
        ...children,
      );
    },
  },
  {
    type: "ToggleGroup",
    package: "zui",
    icon: "adjustments-vertical",
    categories: BLOCK,
    wasPreset: true,
    required: ["items", "label"],
    props: {
      items: listOf({ ...CHOICE, on: bool(false, "Empieza activada.") }, [], "Botones del grupo."),
      label: true,
      type: true,
      required: true,
      variant: true,
      size: true,
      orientation: true,
      attached: true,
      disabled: DISABLED,
    },
    a11y: named("un grupo de botones necesita nombre"),
    toProps: withPressed,
    render: ({ props, parent }) => {
      const size = oneOf(props.size, SIZES, "md");
      const multiple = props.type === "multiple";
      const { items: list, defaultValue } = withPressed(props);
      const items = list as Props[];
      const on = (item: Props) => (multiple ? (defaultValue as JsonValue[]).includes(item.value as string) : item.value === defaultValue);
      const off = (item: Props) => props.disabled === true || item.disabled === true;
      const usable = items.filter((item) => !off(item));
      const stop = usable.find(on) ?? usable[0];
      return h(
        "div",
        {
          role: "group",
          "aria-label": s(props.label),
          "aria-disabled": flag(props.disabled),
          class: "z-toggle-group",
          "data-orientation": oneOf(props.orientation, AXIS, "horizontal"),
          "data-attached": flag(props.attached !== false),
          "data-type": multiple ? "multiple" : "single",
          "data-required": flag(!multiple && props.required === true),
        },
        ...items.map((item) =>
          h(
            "button",
            {
              type: "button",
              class: "z-toggle",
              "data-size": size,
              "data-variant": oneOf(props.variant, ["outline", "ghost"], "outline"),
              "data-icon-only": s(item.label) ? undefined : "true",
              "aria-pressed": String(on(item)),
              "aria-label": s(item.ariaLabel),
              title: s(item.label) ? undefined : s(item.ariaLabel),
              "data-state": on(item) ? "on" : "off",
              "data-disabled": off(item) ? "" : undefined,
              disabled: off(item),
              value: item.value as string,
              // En una barra, la única parada de tabulación la lleva la barra.
              tabindex: parent?.type === "Toolbar" ? undefined : item === stop ? "0" : "-1",
            },
            s(item.icon) ? zicon(item.icon, ICON[size]) : null,
            s(item.label) ?? null,
          ),
        ),
      );
    },
  },
  {
    type: "Toolbar",
    package: "zui",
    icon: "wrench",
    categories: BLOCK,
    layout: true,
    wasPreset: true,
    children: BAR,
    required: ["label"],
    props: { label: true, orientation: true, variant: true, size: true },
    a11y: named("una barra de herramientas necesita nombre"),
    render: ({ props, children }) => {
      const variant = oneOf(props.variant, ["glass", "plain"], "glass");
      return h(
        "div",
        {
          role: "toolbar",
          "aria-label": s(props.label),
          "aria-orientation": oneOf(props.orientation, AXIS, "horizontal"),
          class: `z-toolbar${variant === "glass" ? " z-liquid" : ""}`,
          "data-variant": variant,
          "data-size": oneOf(props.size, ["sm", "md"], "md"),
        },
        ...children,
      );
    },
  },
];
