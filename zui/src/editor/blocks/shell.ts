// Armazón de una aplicación como bloques: Shell con sus zonas, la barra lateral y sus piezas, el rail, los paneles y la barra
// de título. El marcado es el de `zout/html.json`; lo mueve zout/dom.

import { type VEl, type VNode, h } from "../../core/vnode";
import type { BlockSpec } from "../render";
import { oneOf, safeUrl } from "../render";
import type { JsonSchema, JsonValue } from "../types";
import { BLOCK, CONTROL, FLOW, INLINE, LAYOUT, PHRASING, bool, el, enumOf, example, flag, icon, link, s, text, zicon } from "./shared";

/** Botones y otros controles, sin texto suelto. */
export const ACTIONS = { accepts: ["phrasing" as const] };
/** Un elemento con su contenido, o nada si el hueco está vacío. */
export const zone = (cls: string, content: VNode[], attrs: Record<string, string | undefined> = {}, tag = "div"): VEl | null =>
  content.length ? h(tag, { class: cls, ...attrs }, ...content) : null;

export const ANCHOR: JsonSchema = { ...text("Ancla (#id) para apuntar a este bloque."), pattern: "^[A-Za-z][A-Za-z0-9_-]*$" };
export const anchorOf = (value: unknown, id: string) => (typeof value === "string" && /^[A-Za-z][A-Za-z0-9_-]*$/.test(value) ? value : id);

const px = (description: string, minimum: number, maximum: number, def?: number): JsonSchema => ({
  type: "integer",
  minimum,
  maximum,
  ...(def !== undefined ? { default: def } : {}),
  "x-control": "number",
  description,
});
export const count = (v: unknown) => (typeof v === "number" || (typeof v === "string" && v) ? String(v) : undefined);
const inRange = (v: unknown, min: number, max: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.max(min, Math.min(max, Math.round(v))) : undefined;

const PANEL_MIN = 180;
const PANEL_MAX = 360;
const PANEL_WIDTH = 224;

/** Un panel del Shell: acoplado si cabe y, si no, un cajón. El modo lo pone zout/dom al medirlo. */
function panel(side: "sidebar" | "inspector", label: string, width: unknown, resizable: boolean, content: VNode[]): VEl | null {
  if (!content.length) return null;
  const own = inRange(width, PANEL_MIN, PANEL_MAX);
  return h(
    "aside",
    {
      class: `z-liquid ${side === "sidebar" ? "z-shell__side" : "z-shell__inspector"}`,
      "aria-label": label,
      "data-side": side === "sidebar" ? "left" : "right",
      ...(own ? { s: { "--z-shell-panel-width": `${own}px` } } : {}),
    },
    h("div", { class: "z-shell__panel-body" }, ...content),
    resizable
      ? h("div", {
          role: "separator",
          tabindex: "0",
          "aria-orientation": "vertical",
          "aria-label": `Resize ${label}`,
          "aria-valuenow": String(own ?? PANEL_WIDTH),
          "aria-valuemin": String(PANEL_MIN),
          "aria-valuemax": String(PANEL_MAX),
          class: "z-resize",
          "data-side": side === "sidebar" ? "end" : "start",
          "data-default-size": String(own ?? PANEL_WIDTH),
        })
      : null,
  );
}

const BADGE: JsonSchema = { type: ["string", "number"], "x-control": "text", description: "Cifra o aviso corto." };
const SPLIT_MIN = 0.1;

const entry = (label: string, props: Record<string, JsonValue>, sub?: ReturnType<typeof el>[], action?: ReturnType<typeof el>) =>
  el("SidebarItem", { label, ...props }, sub, action ? { action: [action] } : undefined);
const NAVIGATION = () =>
  el(
    "Sidebar",
    {},
    [
      entry("Home", { icon: "home", href: "/", active: true }),
      entry("Inbox", { icon: "inbox", href: "/inbox", badge: "4" }),
      entry("Projects", { icon: "folder", defaultOpen: true }, [
        entry("Atlas", { href: "/projects/atlas" }),
        entry("Borealis", { href: "/projects/borealis" }),
      ]),
      entry("Reports", { icon: "chart-bar", href: "/reports" }),
    ],
    { footer: [entry("Settings", { icon: "gear", href: "/settings" })] },
  );
const pane = (title: string, body: string, focused: boolean) =>
  el("Pane", { focused }, [{ ...el("Section", {}, [el("Paragraph", {}, body)]), style: { padding: "space-2" } }], { header: title });

const MEASURE = /^-?\d+(\.\d+)?(px|rem|em|%)$/;
const offsetOf = ({ offset }: Record<string, unknown>) => (typeof offset === "string" && MEASURE.test(offset) ? offset : undefined);

/** Paneles en fila o en columna, con un divisor que se arrastra entre cada dos. */
export const split = (id: string, direction: string, sizes: number[], label: string, panes: VNode[]): VEl =>
  h(
    "div",
    { class: "z-split", "data-direction": direction },
    ...panes.flatMap((pane, i) => [
      i > 0
        ? h("div", {
            role: "separator",
            tabindex: "0",
            "aria-orientation": direction === "row" ? "vertical" : "horizontal",
            "aria-label": label,
            "aria-controls": `${id}-${i - 1}`,
            "aria-valuenow": String(Math.round((sizes[i - 1] as number) * 100)),
            "aria-valuemin": String(SPLIT_MIN * 100),
            "aria-valuemax": String(100 - SPLIT_MIN * 100),
            class: "z-split__divider",
          })
        : null,
      h("div", { class: "z-split__pane", id: `${id}-${i}`, s: { "flex-grow": sizes[i] as number } }, pane),
    ]),
  );

export const SHELL_BLOCKS: BlockSpec[] = [
  {
    type: "Shell",
    package: "zout",
    icon: "window",
    wasPreset: true,
    markup: true,
    categories: ["flow", "sectioning"],
    layout: true,
    children: LAYOUT,
    slots: { titlebar: LAYOUT, rail: LAYOUT, sidebar: LAYOUT, header: LAYOUT, inspector: LAYOUT },
    props: {
      surface: true,
      height: enumOf(["viewport", "container"], "viewport", "Alto: el de la pantalla o el del contenedor en que va."),
      sidebarLabel: text("Nombre accesible de la barra lateral.", "Navigation"),
      sidebarWidth: px("Ancho de la barra lateral.", PANEL_MIN, PANEL_MAX),
      inspectorLabel: text("Nombre accesible del panel de detalles.", "Details"),
      inspectorWidth: px("Ancho del panel de detalles.", PANEL_MIN, PANEL_MAX),
      resizable: bool(false, "Los paneles se ensanchan arrastrando su borde."),
      sidebarBreakpoint: true,
      inspectorBreakpoint: true,
      railBreakpoint: true,
      skipLinkLabel: true,
      closeOverlayLabel: true,
      mainAs: enumOf(["main", "div", "section"], "main", "Elemento del área principal. Solo un `main` por página."),
    },
    presets: [
      example(
        "barra-lateral-contenido-y-detalles",
        "Barra lateral, contenido y detalles",
        el(
          "Shell",
          { skipLinkLabel: "Skip to content" },
          [
            el("Page", {}, undefined, {
              header: [el("PageHeader", {}, undefined, { title: "Overview", description: "What changed since Monday." })],
            }),
          ],
          {
            titlebar: [
              el("TitleBar", {}, undefined, {
                brand: [el("ShellToggle", { label: "Toggle navigation" })],
                actions: [el("ShellToggle", { panel: "inspector", icon: "adjustments-horizontal", label: "Toggle details" })],
              }),
            ],
            sidebar: [NAVIGATION()],
            inspector: [el("SidePanel", {}, [el("Paragraph", {}, "Atlas, updated two hours ago.")], { title: "Details" })],
          },
        ),
      ),
    ],
    render: ({ props, children, slot, has, id }) => {
      const surface = oneOf(props.surface, ["glass", "solid", "none"], "glass");
      const breakpoint = (v: unknown, def: number) => (typeof v === "number" && v !== def ? String(v) : undefined);
      const skip = s(props.skipLinkLabel);
      return h(
        "div",
        {
          class: "z-shell z-canvas z-root",
          "data-sidebar-breakpoint": breakpoint(props.sidebarBreakpoint, 880),
          "data-inspector-breakpoint": breakpoint(props.inspectorBreakpoint, 1180),
          "data-rail-breakpoint": breakpoint(props.railBreakpoint, 600),
          "data-close-label": s(props.closeOverlayLabel),
          ...(props.height === "container" ? {} : { s: { height: "100dvh" } }),
        },
        skip ? h("a", { class: "z-shell__skip", href: `#${id}-main` }, skip) : null,
        ...slot("titlebar"),
        h(
          "div",
          { class: "z-shell__body" },
          zone("z-shell__rail", slot("rail")),
          panel("sidebar", s(props.sidebarLabel) ?? "Navigation", props.sidebarWidth, props.resizable === true, slot("sidebar")),
          h(
            oneOf(props.mainAs, ["main", "div", "section"], "main"),
            {
              class: ["z-shell__main", { glass: "z-liquid", solid: "z-solid", none: "" }[surface]].filter(Boolean).join(" "),
              id: `${id}-main`,
              tabindex: skip ? "-1" : undefined,
            },
            has("header") ? h("header", { class: "z-shell__header" }, ...slot("header")) : null,
            h("div", { class: "z-shell__content" }, ...children),
          ),
          panel("inspector", s(props.inspectorLabel) ?? "Details", props.inspectorWidth, props.resizable === true, slot("inspector")),
        ),
      );
    },
  },
  {
    type: "ShellToggle",
    package: "core",
    group: "layout",
    title: "Shell toggle",
    description: "Botón que enseña u oculta un panel del Shell. En una pantalla estrecha es la forma de abrir la barra lateral.",
    icon: "bars-3",
    categories: CONTROL,
    props: {
      panel: enumOf(["sidebar", "inspector"], "sidebar", "Qué panel mueve."),
      icon: { ...icon("Icono del botón."), default: "bars-3" },
      label: text("Nombre accesible del botón.", "Toggle navigation"),
    },
    a11y: [{ rule: "name", props: ["label"], message: "un botón de icono necesita `label`: es su único nombre accesible" }],
    render: ({ props }) =>
      h(
        "button",
        {
          type: "button",
          title: s(props.label),
          "aria-label": s(props.label),
          class: "z-btn z-btn--icon z-btn--ghost",
          "data-size": "sm",
          "data-z-shell-toggle": oneOf(props.panel, ["sidebar", "inspector"], "sidebar"),
        },
        zicon(s(props.icon) ?? "bars-3", 16),
      ),
  },
  {
    type: "Sidebar",
    package: "zout",
    icon: "bars-3-bottom-left",
    wasPreset: true,
    markup: true,
    categories: BLOCK,
    layout: true,
    children: LAYOUT,
    slots: { footer: LAYOUT },
    props: { id: ANCHOR },
    presets: [example("entradas-con-submenu-y-pie", "Entradas con submenú y pie", NAVIGATION())],
    render: ({ props, children, slot, id }) =>
      h(
        "div",
        { class: "z-sidebar", id: anchorOf(props.id, id) },
        h("div", { class: "z-sidebar__sections" }, ...children),
        zone("z-sidebar__foot", slot("footer")),
      ),
  },
  {
    type: "SidebarSection",
    package: "zout",
    icon: "queue-list",
    markup: true,
    categories: BLOCK,
    parents: ["Sidebar"],
    children: FLOW,
    slots: { title: { ...PHRASING, rejects: ["interactive"], required: true }, actions: ACTIONS },
    props: {
      icon: icon("Icono delante del título."),
      count: { type: "integer", "x-control": "number", description: "Cuántos hay dentro." },
      defaultOpen: bool(true, "Empieza abierta."),
      grow: bool(false, "Ocupa el alto que sobre."),
    },
    presets: [
      example(
        "seccion-con-enlaces",
        "Sección con enlaces",
        el(
          "SidebarSection",
          { count: 2 },
          [entry("Atlas", { icon: "folder", href: "/projects/atlas" }), entry("Borealis", { icon: "folder", href: "/projects/borealis" })],
          { title: "Projects" },
        ),
      ),
    ],
    render: ({ props, children, slot, has, id }) => {
      const open = props.defaultOpen !== false;
      const body = `${id}-body`;
      return h(
        "section",
        { class: "z-sidebar__section", "data-open": flag(open), "data-grow": flag(props.grow) },
        h(
          "div",
          { class: "z-sidebar__head" },
          h(
            "button",
            { type: "button", class: "z-sidebar__fold", "aria-expanded": String(open), "aria-controls": body },
            zicon(open ? "chevron-down-small" : "chevron-right-small", 12),
            s(props.icon) ? h("span", { class: "z-sidebar__icon" }, zicon(props.icon, 16)) : null,
            h("span", { class: "z-sidebar__title" }, ...slot("title")),
            count(props.count) ? h("span", { class: "z-sidebar__count" }, count(props.count)) : null,
          ),
          has("actions") ? h("div", { class: "z-sidebar__actions" }, ...slot("actions")) : null,
        ),
        h("div", { class: "z-sidebar__body", id: body, hidden: !open }, ...children),
      );
    },
  },
  {
    type: "SidebarItem",
    package: "zout",
    icon: "link",
    markup: true,
    categories: BLOCK,
    parents: ["Sidebar", "SidebarSection", "SidebarItem"],
    children: { types: ["SidebarItem"] },
    slots: { action: { types: ["IconButton"], max: 1 } },
    required: ["label"],
    props: {
      label: text("Texto."),
      icon: icon("Icono delante del texto."),
      href: link("Destino. Con entradas dentro, el botón las despliega."),
      active: bool(false, "Es la página actual."),
      badge: BADGE,
      defaultOpen: bool(false, "Con entradas dentro, empieza abierta."),
      disabled: bool(false, "No se puede elegir."),
    },
    a11y: [{ rule: "name", props: ["label"], message: "una entrada de la barra lateral necesita `label`" }],
    presets: [example("enlace-con-icono", "Enlace con icono", entry("Reports", { icon: "chart-bar", href: "/reports" }))],
    render: ({ props, children, slot, id }) => {
      const label = s(props.label) ?? "";
      const active = props.active === true;
      const disabled = props.disabled === true;
      const sub = children.length > 0;
      const open = props.defaultOpen === true;
      const href = !sub && !disabled ? safeUrl(props.href) : undefined;
      return h(
        "div",
        { class: "z-sidebar__item", "data-open": flag(sub && open) },
        h(
          "div",
          { class: "z-sidebar__row" },
          h(
            href ? "a" : "button",
            {
              type: href ? undefined : "button",
              class: "z-sidebar__link",
              "data-active": flag(active),
              "aria-current": active ? "page" : undefined,
              disabled,
              href,
              ...(sub ? { "data-has-sub": "", "aria-expanded": String(open), "aria-controls": `${id}-sub` } : {}),
            },
            s(props.icon) ? h("span", { class: "z-sidebar__icon" }, zicon(props.icon, 16, active ? "solid" : undefined)) : null,
            h("span", { class: "z-sidebar__label" }, label),
            count(props.badge) ? h("span", { class: "z-sidebar__badge" }, count(props.badge)) : null,
            sub ? h("span", { class: "z-sidebar__chevron", "aria-hidden": "true" }, zicon("chevron-right-small", 12)) : null,
          ),
          zone("z-sidebar__action", slot("action"), {}, "span"),
        ),
        sub ? h("div", { class: "z-sidebar__sub", id: `${id}-sub`, role: "group", "aria-label": label, hidden: !open }, ...children) : null,
      );
    },
  },
  {
    type: "SidebarTrigger",
    package: "zout",
    icon: "chevron-double-left",
    markup: true,
    categories: CONTROL,
    required: ["controls"],
    props: {
      controls: { ...ANCHOR, description: "Ancla de la barra lateral que pliega a iconos." },
      label: text("Nombre accesible del botón.", "Toggle sidebar"),
      shortcut: bool(false, "También con Ctrl+B o ⌘B."),
    },
    presets: [example("plegar-la-barra-lateral", "Plegar la barra lateral", el("SidebarTrigger", { controls: "sidebar" }))],
    render: ({ props }) => {
      const label = s(props.label) ?? "Toggle sidebar";
      return h(
        "button",
        {
          type: "button",
          class: "z-sidebar__trigger",
          "aria-label": label,
          title: label,
          "aria-expanded": "true",
          "aria-controls": anchorOf(props.controls, "") || undefined,
          "aria-keyshortcuts": props.shortcut === true ? "Control+B Meta+B" : undefined,
          "data-shortcut": flag(props.shortcut),
        },
        zicon("chevron-double-left", 16),
      );
    },
  },
  {
    type: "Rail",
    package: "zout",
    icon: "ellipsis-vertical",
    wasPreset: true,
    categories: ["flow", "sectioning"],
    layout: true,
    children: LAYOUT,
    slots: { brand: FLOW, footer: LAYOUT },
    props: { label: true },
    render: ({ props, children, slot }) =>
      h(
        "nav",
        { class: "z-rail z-liquid", "aria-label": s(props.label) ?? "Primary" },
        zone("z-rail__brand", slot("brand")),
        h("div", { class: "z-rail__items" }, ...children),
        zone("z-rail__footer", slot("footer")),
      ),
  },
  {
    type: "RailItem",
    package: "zout",
    icon: "square-2-stack",
    categories: CONTROL,
    parents: ["Rail"],
    required: ["icon", "label"],
    props: {
      icon: icon("Icono."),
      label: text("Nombre accesible y texto que sale al pasar por encima."),
      active: bool(false, "Es la sección actual."),
      badge: BADGE,
    },
    a11y: [{ rule: "name", props: ["label"], message: "un botón del rail necesita `label`: es su único nombre accesible" }],
    presets: [example("con-aviso", "Con aviso", el("RailItem", { icon: "bell", label: "Notifications", badge: 3 }))],
    render: ({ props }) => {
      const label = s(props.label) ?? "";
      const badge = count(props.badge);
      const active = props.active === true;
      return h(
        "button",
        {
          type: "button",
          class: "z-rail__item",
          "aria-label": badge ? `${label}, ${badge}` : label,
          title: label,
          "aria-current": active ? "page" : undefined,
        },
        zicon(s(props.icon) ?? "star", 20, active ? "solid" : undefined),
        badge ? h("span", { class: "z-rail__badge", "aria-hidden": "true" }, badge) : null,
      );
    },
  },
  {
    type: "TitleBar",
    package: "zout",
    icon: "minus",
    wasPreset: true,
    categories: ["flow", "sectioning"],
    layout: true,
    children: FLOW,
    slots: { brand: FLOW, actions: ACTIONS, windowControls: ACTIONS },
    props: { as: enumOf(["header", "div"], "header", "Elemento de la raíz.") },
    presets: [
      example(
        "marca-titulo-y-acciones",
        "Marca, título y acciones",
        el("TitleBar", {}, [el("Paragraph", {}, "Overview")], {
          brand: "Atlas",
          actions: [el("IconButton", { icon: "gear", label: "Settings" })],
        }),
      ),
    ],
    render: ({ props, children, slot }) =>
      h(
        oneOf(props.as, ["header", "div"], "header"),
        { class: "z-titlebar" },
        zone("z-titlebar__brand", slot("brand")),
        h("div", { class: "z-titlebar__center" }, ...children),
        zone("z-titlebar__actions", slot("actions")),
        zone("z-titlebar__window", slot("windowControls")),
      ),
  },
  {
    type: "SidePanel",
    package: "zout",
    icon: "bars-3-bottom-right",
    wasPreset: true,
    categories: ["flow", "sectioning"],
    layout: true,
    children: FLOW,
    slots: { title: PHRASING, subtitle: PHRASING, actions: ACTIONS, footer: FLOW },
    props: { padded: true },
    render: ({ props, children, slot, has }) =>
      h(
        "section",
        { class: "z-sidepanel" },
        has("title") || has("actions")
          ? h(
              "div",
              { class: "z-sidepanel__head" },
              h(
                "div",
                { class: "z-sidepanel__titles" },
                zone("z-sidepanel__title", slot("title")),
                zone("z-sidepanel__subtitle", slot("subtitle")),
              ),
              zone("z-sidepanel__actions", slot("actions")),
            )
          : null,
        h("div", { class: "z-sidepanel__body", "data-padded": flag(props.padded !== false) }, ...children),
        zone("z-sidepanel__foot", slot("footer")),
      ),
  },
  {
    type: "SplitPane",
    package: "zout",
    icon: "arrows-right-left",
    wasPreset: true,
    categories: BLOCK,
    layout: true,
    children: LAYOUT,
    props: {
      direction: true,
      defaultSizes: {
        type: "array",
        items: { type: "number", exclusiveMinimum: 0, maximum: 1 },
        "x-control": "json",
        description: "Parte de cada panel, en orden: 0.6 y 0.4. Si no hay una por panel, se reparten por igual.",
      },
      dividerLabel: true,
    },
    presets: [
      example(
        "dos-paneles",
        "Dos paneles",
        el("SplitPane", { defaultSizes: [0.6, 0.4] }, [
          pane("Editor", "The source of the page.", true),
          pane("Preview", "How it looks.", false),
        ]),
      ),
    ],
    render: ({ props, children, id }) => {
      const direction = oneOf(props.direction, ["row", "column"], "row");
      const given = Array.isArray(props.defaultSizes) ? props.defaultSizes.filter((x): x is number => typeof x === "number" && x > 0) : [];
      const sizes = given.length === children.length ? given : children.map(() => 1 / children.length);
      return split(id, direction, sizes, s(props.dividerLabel) ?? "Resize panes", children);
    },
  },
  {
    type: "Pane",
    package: "zout",
    icon: "window",
    categories: BLOCK,
    layout: true,
    children: LAYOUT,
    slots: { header: FLOW },
    props: {
      focused: { type: "boolean", "x-control": "switch", description: "Lo marca como el panel en uso. Sin valor, no se marca ninguno." },
    },
    presets: [example("con-cabecera", "Con cabecera", pane("Preview", "How it looks.", false))],
    render: ({ props, children, slot }) =>
      h(
        "div",
        { class: "z-pane", "data-focused": typeof props.focused === "boolean" ? String(props.focused) : undefined },
        zone("z-pane__header", slot("header")),
        h("div", { class: "z-pane__body" }, ...children),
      ),
  },
  {
    type: "PaneHeader",
    package: "zout",
    icon: "bars-2",
    wasPreset: true,
    categories: BLOCK,
    slots: {
      title: { ...PHRASING, required: true },
      icon: { types: ["Icon"], max: 1 },
      subtitle: PHRASING,
      actions: ACTIONS,
      menu: ACTIONS,
    },
    props: {
      actionsLabel: true,
      focused: { type: "boolean", "x-control": "switch", description: "Lo marca como el panel en uso." },
      headingLevel: { ...enumOf([2, 3, 4, 5, 6], 2, "Si el título es un encabezado, su nivel."), default: undefined as never },
    },
    render: ({ props, slot, has }) => {
      const level = oneOf(props.headingLevel, [2, 3, 4, 5, 6], 0);
      return h(
        "div",
        { class: "z-paneheader", "data-focused": typeof props.focused === "boolean" ? String(props.focused) : undefined },
        zone("z-paneheader__icon", slot("icon"), {}, "span"),
        h(
          "div",
          { class: "z-paneheader__titles" },
          h(level ? `h${level}` : "span", { class: "z-paneheader__title" }, ...slot("title")),
          zone("z-paneheader__subtitle", slot("subtitle"), {}, "span"),
        ),
        has("actions") || has("menu")
          ? h(
              "div",
              {
                role: "toolbar",
                "aria-label": s(props.actionsLabel) ?? "Pane actions",
                "aria-orientation": "horizontal",
                class: "z-toolbar z-paneheader__actions",
                "data-variant": "plain",
                "data-size": "sm",
              },
              ...slot("actions"),
              ...slot("menu"),
            )
          : null,
      );
    },
  },
  {
    type: "Float",
    package: "zout",
    icon: "cloud",
    wasPreset: true,
    categories: INLINE,
    children: ACTIONS,
    slots: { content: { ...PHRASING, required: true } },
    props: {
      placement: true,
      offset: {
        type: "string",
        pattern: MEASURE.source,
        "x-control": "text",
        description: "Cuánto entra o sale de la esquina: 4px, 14%.",
      },
    },
    // Va a un estilo: solo una medida.
    toProps: (props) => ({ ...props, offset: offsetOf(props) as string }),
    render: ({ props, children, slot }) =>
      h(
        "span",
        {
          class: "z-float",
          "data-placement": oneOf(
            props.placement,
            ["top-start", "top-center", "top-end", "middle-start", "middle-end", "bottom-start", "bottom-center", "bottom-end"],
            "top-end",
          ),
          ...(offsetOf(props) ? { s: { "--z-float-offset": offsetOf(props) as string } } : {}),
        },
        ...children,
        h("span", { class: "z-float__item" }, ...slot("content")),
      ),
  },
];
