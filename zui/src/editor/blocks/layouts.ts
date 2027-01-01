// Piezas de zout que se reparten el espacio: lo que cambia de forma con el ancho, los mosaicos de paneles, la ventana flotante,
// el borde que se arrastra y las pestañas de trabajo.

import { type SizeClass, SIZE_CLASS_NAMES, splitOverflow, variantClasses } from "../../core/adaptive";
import { type VEl, type VNode, h } from "../../core/vnode";
import type { BlockSpec, RenderPart } from "../render";
import { oneOf, withAttrs } from "../render";
import type { JsonSchema } from "../types";
import { ALIGN, CELLS, TABLE_PROPS, alignOf, cellsOf, tableFrame } from "./data";
import { type Props, TONES, clamp, number, shape } from "./pieces";
import { split } from "./shell";
import {
  BLOCK,
  FLOW,
  LAYOUT,
  PHRASING_STATIC,
  bool,
  el,
  enumOf,
  example,
  flag,
  icon,
  listOf,
  popover,
  rows,
  s,
  text,
  zicon,
} from "./shared";

/** Hasta qué clase de tamaño dura la forma estrecha. */
const UNTIL = enumOf(["compact", "medium", "expanded"], "compact", "Hasta qué ancho dura la forma estrecha: 600, 840 o 1200 px.");
const nextClass = (until: unknown) =>
  SIZE_CLASS_NAMES[SIZE_CLASS_NAMES.indexOf(oneOf(until, ["compact", "medium", "expanded"], "compact") as SizeClass) + 1] as SizeClass;

/** Las dos formas van en la página y la hoja enseña la que toca, también antes de que llegue el JavaScript. */
function twoForms(own: string | undefined, until: unknown, narrow: [string, VNode[]], wide: [string, VNode[]]): VEl {
  const forms = new Map([narrow, wide]);
  return h(
    "div",
    { class: own ? `z-adaptive-switch ${own}` : "z-adaptive-switch" },
    ...[...variantClasses({ compact: narrow[0], [nextClass(until)]: wide[0] }, wide[0])].map(([name, classes]) =>
      h(
        "div",
        { class: "z-adaptive-switch__variant", "data-variant": name, "data-classes": classes.join(" ") },
        ...(forms.get(name) ?? []),
      ),
    ),
  );
}

const iconButton = (label: string, glyph: unknown, size: string, attrs: Record<string, string | undefined> = {}, own = "") =>
  h(
    "button",
    { type: "button", title: label, ...attrs, "aria-label": label, class: `z-btn z-btn--icon z-btn--ghost${own}`, "data-size": size },
    zicon(s(glyph) ?? "squares-2x2", size === "sm" ? 14 : 16),
  );

const PANE_TEXT = {
  menu: "{title} pane actions",
  left: "Move left",
  right: "Move right",
  up: "Move up",
  down: "Move down",
  close: "Close pane",
  divider: "Resize panes",
};
const paneText = (props: Props) => ({ ...PANE_TEXT, ...((props.labels ?? {}) as Partial<typeof PANE_TEXT>) });
const isMain = (items: RenderPart[], id: string) => items[0]?.id === id;

const PIXELS = (description: string, def: number): JsonSchema => number(description, { type: "integer", minimum: 0, default: def });

export const LAYOUT_BLOCKS: BlockSpec[] = [
  {
    type: "AdaptiveSwitch",
    package: "zout",
    icon: "mobile",
    categories: BLOCK,
    layout: true,
    wasPreset: true,
    markup: true,
    slots: { narrow: { ...LAYOUT, required: true }, wide: { ...LAYOUT, required: true } },
    props: { until: UNTIL },
    render: ({ props, slot }) => twoForms(undefined, props.until, ["narrow", slot("narrow")], ["wide", slot("wide")]),
    presets: [
      example(
        "dos-formas",
        "Dos formas",
        el("AdaptiveSwitch", {}, undefined, {
          narrow: [el("Paragraph", {}, "The phone version.")],
          wide: [el("Paragraph", {}, "The desktop version.")],
        }),
      ),
    ],
  },
  {
    type: "AdaptiveTable",
    package: "zout",
    icon: "table-cells",
    categories: BLOCK,
    wasPreset: true,
    markup: true,
    required: ["columns", "rows"],
    props: {
      columns: listOf({ label: text("Título de la columna."), align: ALIGN }, ["label"], "Columnas. La primera titula cada ficha."),
      rows: CELLS,
      until: UNTIL,
      cardHeadingLevel: enumOf([2, 3, 4, 5, 6], 3, "Nivel del título de cada ficha."),
      ...TABLE_PROPS,
      // Las del componente son las de DataTable, y su manifiesto no las repite una a una.
      captionHidden: bool(false, "El título solo lo oye un lector de pantalla."),
      density: enumOf(["comfortable", "compact"], "comfortable", "Aire de las filas."),
      framed: bool(true, "Borde alrededor."),
      striped: bool(false, "Filas alternas."),
      stickyHeader: bool(false, "La cabecera se queda al desplazar."),
      fixed: bool(false, "Columnas del mismo ancho."),
    },
    a11y: [{ rule: "name", props: ["caption"], message: "una tabla necesita título" }],
    render: ({ props }) => {
      const columns = rows(props.columns);
      const data = rows(props.rows).map((row) => cellsOf(row, columns.length));
      const title = `h${oneOf(props.cardHeadingLevel, [2, 3, 4, 5, 6], 3)}`;
      return twoForms(
        "z-adaptive-table",
        props.until,
        [
          "cards",
          [
            h(
              "ul",
              { class: "z-adaptive-cards", "aria-label": s(props.caption) },
              ...data.map((cells) =>
                h(
                  "li",
                  { class: "z-adaptive-card" },
                  h(title, { class: "z-adaptive-card__title" }, cells[0]),
                  h(
                    "dl",
                    { class: "z-adaptive-card__fields" },
                    ...columns
                      .slice(1)
                      .map((c, i) => h("div", { class: "z-adaptive-card__field" }, h("dt", {}, s(c.label)), h("dd", {}, cells[i + 1]))),
                  ),
                ),
              ),
            ),
          ],
        ],
        [
          "table",
          [
            tableFrame(
              props,
              {},
              h("thead", {}, h("tr", {}, ...columns.map((c) => h("th", { scope: "col", "data-align": alignOf(c.align) }, s(c.label))))),
              h(
                "tbody",
                {},
                ...data.map((cells) => h("tr", {}, ...cells.map((cell, i) => h("td", { "data-align": alignOf(columns[i]?.align) }, cell)))),
              ),
            ),
          ],
        ],
      );
    },
    presets: [
      example(
        "facturas",
        "Facturas",
        el("AdaptiveTable", {
          caption: "Invoices",
          columns: [{ label: "Number" }, { label: "Status" }, { label: "Amount", align: "end" }],
          rows: [{ cells: ["INV-2041", "Paid", "$320"] }, { cells: ["INV-2042", "Pending", "$180"] }],
        }),
      ),
    ],
  },
  {
    type: "AdaptiveToolbar",
    package: "zout",
    icon: "wrench-screwdriver",
    categories: BLOCK,
    wasPreset: true,
    markup: true,
    required: ["actions", "label"],
    props: {
      actions: listOf(
        {
          label: text("Qué hace."),
          icon: icon("Icono."),
          showLabel: bool(false, "Enseña también el texto."),
          disabled: bool(false, "No se puede usar."),
          menuUntil: {
            type: "string",
            enum: ["compact", "medium", "expanded"],
            description: "Hasta qué ancho va al menú. Sin él, siempre en la barra.",
          },
        },
        ["label", "icon"],
        "Acciones, en orden.",
      ),
      label: { ...text("Nombre accesible."), default: "" },
      moreLabel: true,
      variant: true,
      size: true,
    },
    a11y: [{ rule: "name", props: ["label"], message: "una barra de herramientas necesita nombre accesible" }],
    render: ({ props, id }) => {
      const size = oneOf(props.size, ["sm", "md"], "md");
      const glass = props.variant !== "plain";
      const actions = rows(props.actions).map((action, i) => ({
        ...action,
        id: String(i),
        label: s(action.label) ?? "",
        adaptive: s(action.menuUntil) ? { compact: { variant: "menu" }, [nextClass(action.menuUntil)]: { variant: "button" } } : undefined,
      })) as (Props & { id: string; label: string; adaptive?: Record<string, { variant: string }> })[];
      const inMenu = (cls: SizeClass) => splitOverflow(actions, cls).menu.map((action) => action.id);
      const where = (key: string, menu: boolean) =>
        SIZE_CLASS_NAMES.filter((cls) => inMenu(cls).includes(key) === menu).join(" ") || undefined;
      const more = SIZE_CLASS_NAMES.filter((cls) => inMenu(cls).length);
      const moreLabel = s(props.moreLabel) ?? "More actions";
      return h(
        "div",
        { class: "z-adaptive-toolbar" },
        h(
          "div",
          {
            role: "toolbar",
            "aria-label": s(props.label),
            "aria-orientation": "horizontal",
            class: glass ? "z-toolbar z-liquid" : "z-toolbar",
            "data-variant": glass ? "glass" : "plain",
            "data-size": size,
          },
          ...actions.map((action) => {
            const attrs = { "data-menu-in": where(action.id, true) };
            const made =
              action.showLabel === true
                ? h(
                    "button",
                    { type: "button", ...attrs, class: "z-btn z-btn--ghost", "data-size": size },
                    zicon(s(action.icon) ?? "squares-2x2", size === "sm" ? 14 : 16),
                    action.label,
                  )
                : iconButton(action.label, action.icon, size, attrs);
            return action.disabled === true ? { ...made, a: { ...made.a, disabled: true } } : made;
          }),
          more.length
            ? iconButton(
                moreLabel,
                "ellipsis-horizontal",
                size,
                { "data-more-in": more.join(" "), "aria-haspopup": "menu", "aria-expanded": "false", "data-z-open": `#${id}-more` },
                " z-adaptive-toolbar__more",
              )
            : null,
        ),
        more.length
          ? popover(
              `${id}-more`,
              moreLabel,
              "md",
              ...actions
                .filter((action) => action.adaptive)
                .map((action) =>
                  h(
                    "button",
                    {
                      type: "button",
                      role: "menuitem",
                      class: "z-menu__item",
                      tabindex: "-1",
                      "data-menu-in": where(action.id, false),
                      "data-disabled": action.disabled === true ? "" : undefined,
                      "aria-disabled": flag(action.disabled),
                    },
                    h("span", { class: "z-menu__icon" }, zicon(s(action.icon) ?? "squares-2x2", 14)),
                    h("span", { class: "z-menu__text" }, action.label),
                  ),
                ),
            )
          : null,
      );
    },
    presets: [
      example(
        "documento",
        "Documento",
        el("AdaptiveToolbar", {
          label: "Document",
          actions: [
            { label: "Bold", icon: "bold" },
            { label: "Share", icon: "share", menuUntil: "compact" },
            { label: "Export", icon: "arrow-down-tray", menuUntil: "medium" },
          ],
        }),
      ),
    ],
  },
  {
    type: "FloatingPanel",
    package: "zout",
    icon: "window",
    categories: BLOCK,
    layout: true,
    wasPreset: true,
    // Abrirlo y cerrarlo lo lleva la aplicación con el componente; en una página, su botón.
    markup: true,
    children: FLOW,
    slots: {
      trigger: { types: ["Button", "IconButton"], max: 1, required: true },
      title: { ...PHRASING_STATIC, required: true },
      footer: { accepts: ["phrasing"] },
    },
    props: {
      open: bool(false, "La página empieza con él abierto."),
      x: PIXELS("Distancia al borde izquierdo, en píxeles.", 24),
      y: PIXELS("Distancia al borde superior, en píxeles.", 24),
      width: PIXELS("Ancho.", 320),
      height: PIXELS("Alto.", 240),
      minWidth: true,
      minHeight: true,
      resizable: true,
      moveLabel: true,
      resizeLabel: true,
      closeLabel: true,
    },
    a11y: [{ rule: "required-text", slot: "title", message: "un panel flotante necesita título" }],
    render: ({ props, children, slot, has, id }) => {
      const px = (v: unknown, min: number, fallback: number) => `${clamp(v, min, 10000, fallback)}px`;
      const move = s(props.moveLabel) ?? "Move panel (arrow keys)";
      const resize = s(props.resizeLabel) ?? "Resize panel (arrow keys)";
      const close = s(props.closeLabel) ?? "Close";
      return h(
        "div",
        {},
        ...slot("trigger").map((button) => withAttrs(button, { "data-z-panel": `#${id}-panel` })),
        h(
          "section",
          {
            class: "z-floatpanel z-liquid",
            id: `${id}-panel`,
            role: "dialog",
            "aria-labelledby": `${id}-title`,
            tabindex: "-1",
            "data-strategy": "fixed",
            "data-min-width": String(clamp(props.minWidth, 80, 4000, 200)),
            "data-min-height": String(clamp(props.minHeight, 60, 4000, 120)),
            hidden: props.open !== true,
            s: {
              left: px(props.x, 0, 24),
              top: px(props.y, 0, 24),
              width: px(props.width, 120, 320),
              height: px(props.height, 80, 240),
            },
          },
          h(
            "header",
            { class: "z-floatpanel__header" },
            h("button", { type: "button", class: "z-floatpanel__handle", "aria-label": move, title: move }, zicon("bars-2", 14)),
            h("h2", { class: "z-floatpanel__title", id: `${id}-title` }, ...slot("title")),
            h("button", { type: "button", class: "z-floatpanel__close", "aria-label": close, title: close }, zicon("x-mark", 14)),
          ),
          h("div", { class: "z-floatpanel__body" }, ...children),
          has("footer") ? h("footer", { class: "z-floatpanel__footer" }, ...slot("footer")) : null,
          props.resizable === false
            ? null
            : h("button", { type: "button", class: "z-floatpanel__resize", "aria-label": resize, title: resize }),
        ),
      );
    },
    presets: [
      example(
        "notas",
        "Notas",
        el("FloatingPanel", {}, [el("Paragraph", {}, "Drag it by its handle.")], {
          trigger: [el("Button", { variant: "secondary" }, "Open notes")],
          title: "Notes",
        }),
      ),
    ],
  },
  {
    type: "PaneLayout",
    package: "zout",
    icon: "rectangle-group",
    categories: BLOCK,
    layout: true,
    wasPreset: true,
    // El componente recibe el árbol de divisiones y lo guarda la aplicación.
    markup: true,
    children: { types: ["PaneLayoutPane"] },
    props: {
      arrangement: enumOf(["row", "column", "main"], "main", "En fila, en columna, o el primero a un lado y los demás apilados."),
      main: number("Parte del primero, en tanto por uno.", { minimum: 0.1, maximum: 0.9, default: 0.55 }),
      height: PIXELS("Alto del mosaico, en píxeles.", 360),
      labels: shape(
        {
          menu: text("Nombre del menú de un panel. `{title}`, el del panel."),
          left: text("Mover a la izquierda."),
          right: text("Mover a la derecha."),
          up: text("Mover arriba."),
          down: text("Mover abajo."),
          close: text("Cerrar."),
          divider: text("Nombre del divisor."),
        },
        [],
        "Textos propios.",
      ),
    },
    render: ({ props, children, id }) => {
      const label = paneText(props).divider;
      const main = clamp(props.main, 0.1, 0.9, 0.55);
      const rest = children.slice(1);
      const even = (list: VNode[]) => list.map(() => 1 / list.length);
      const first = [main, Number((1 - main).toFixed(4))];
      const arrangement = oneOf(props.arrangement, ["row", "column", "main"], "main");
      const inside =
        children.length < 2
          ? children
          : [
              arrangement === "main"
                ? split(`${id}-a`, "row", first, label, [
                    children[0] as VNode,
                    rest.length > 1 ? split(`${id}-b`, "column", even(rest), label, rest) : (rest[0] as VNode),
                  ])
                : split(`${id}-a`, arrangement as string, children.length === 2 ? first : even(children), label, children),
            ];
      return h(
        "div",
        { s: { height: `${clamp(props.height, 120, 4000, 360)}px` } },
        h(
          "div",
          { class: "z-panelayout", id, "data-divider-label": label },
          ...inside,
          h("span", { class: "z-panelayout__status z-sr-only", role: "status" }),
        ),
      );
    },
    presets: [
      example(
        "editor",
        "Editor",
        el("PaneLayout", {}, [
          el("PaneLayoutPane", { icon: "code-bracket" }, [el("Paragraph", {}, "The source.")], { title: "Editor" }),
          el("PaneLayoutPane", { icon: "eye" }, [el("Paragraph", {}, "How it looks.")], { title: "Preview" }),
        ]),
      ),
    ],
  },
  {
    type: "PaneLayoutPane",
    // Solo existe en el documento: en React cada panel es una entrada de `panes`.
    package: "core",
    title: "Layout pane",
    description: "Un panel del mosaico: su nombre, su icono y los bloques que lleva.",
    icon: "window",
    categories: [],
    parents: ["PaneLayout"],
    children: FLOW,
    slots: { title: { ...PHRASING_STATIC, required: true } },
    props: { icon: icon("Icono junto al nombre."), closable: bool(true, "Se puede cerrar desde su menú.") },
    render: ({ props, children, slot, parent, id }) => {
      const t = paneText(parent?.props ?? {});
      const title = slot("title");
      const name = title.filter((part): part is string => typeof part === "string").join("");
      const label = t.menu.replace("{title}", name).trim();
      const focused = String(Boolean(parent && isMain(parent.items, id)));
      const action = (to: string, said: string, glyph?: string) =>
        h(
          "button",
          {
            type: "button",
            class: "z-menu__item",
            role: "menuitem",
            tabindex: "-1",
            "data-danger": to === "close" ? "true" : undefined,
            "data-pane-action": to,
            "data-pane-for": id,
          },
          h("span", { class: "z-menu__icon" }, glyph ? zicon(glyph, 14) : null),
          h("span", { class: "z-menu__text" }, said),
        );
      return h(
        "section",
        { class: "z-panelayout__pane", "data-pane-id": id, "aria-labelledby": `${id}-title` },
        h(
          "div",
          { class: "z-pane", "data-focused": focused },
          h(
            "div",
            { class: "z-pane__header" },
            h(
              "div",
              { class: "z-panelayout__grab" },
              h(
                "div",
                { class: "z-paneheader", "data-focused": focused },
                s(props.icon) ? h("span", { class: "z-paneheader__icon" }, zicon(props.icon, 14)) : null,
                h("div", { class: "z-paneheader__titles" }, h("span", { class: "z-paneheader__title", id: `${id}-title` }, ...title)),
                h(
                  "div",
                  {
                    role: "toolbar",
                    "aria-label": label,
                    "aria-orientation": "horizontal",
                    class: "z-toolbar z-paneheader__actions",
                    "data-variant": "plain",
                    "data-size": "sm",
                  },
                  iconButton(
                    label,
                    "ellipsis-horizontal",
                    "sm",
                    {
                      "aria-haspopup": "menu",
                      "aria-expanded": "false",
                      "aria-controls": `${id}-menu`,
                      "data-z-open": `#${id}-menu`,
                      "data-z-placement": "bottom-end",
                    },
                    " z-panelayout__menu",
                  ),
                  popover(
                    `${id}-menu`,
                    label,
                    "md",
                    action("move-left", t.left),
                    action("move-right", t.right),
                    action("move-up", t.up),
                    action("move-down", t.down),
                    ...(props.closable === false
                      ? []
                      : [h("div", { role: "separator", class: "z-menu__separator" }), action("close", t.close, "x-mark")]),
                  ),
                ),
              ),
            ),
          ),
          h("div", { class: "z-pane__body" }, ...children),
        ),
      );
    },
  },
  {
    type: "ResizeHandle",
    package: "zout",
    icon: "arrows-right-left",
    categories: BLOCK,
    layout: true,
    wasPreset: true,
    // El tirador solo no es nada en una página: el bloque lleva también el panel que cambia de tamaño.
    markup: true,
    children: FLOW,
    props: {
      side: enumOf(["start", "end", "top", "bottom"], "end", "Borde que se arrastra."),
      size: PIXELS("Tamaño con el que empieza, en píxeles.", 240),
      min: true,
      max: true,
      step: true,
      label: true,
    },
    render: ({ props, children }) => {
      const side = oneOf(props.side, ["start", "end", "top", "bottom"], "end");
      const wide = side === "start" || side === "end";
      const min = clamp(props.min, 40, 4000, 200);
      const max = clamp(props.max, min, 4000, 720);
      const size = clamp(props.size, min, max, Math.min(max, Math.max(min, 240)));
      return h(
        "div",
        {
          class: "z-solid",
          s: {
            position: "relative",
            "box-sizing": "border-box",
            [wide ? "width" : "height"]: `${size}px`,
            padding: "var(--z-space-4)",
            "border-radius": "var(--z-radius-md)",
          },
        },
        ...children,
        h("div", {
          role: "separator",
          tabindex: "0",
          "aria-orientation": wide ? "vertical" : "horizontal",
          "aria-label": s(props.label) ?? "Resize panel",
          "aria-valuenow": String(Math.round(size)),
          "aria-valuemin": String(min),
          "aria-valuemax": String(max),
          class: "z-resize",
          "data-side": side,
          "data-default-size": String(size),
          "data-step": String(clamp(props.step, 1, 400, 16)),
        }),
      );
    },
    presets: [example("lateral", "Panel lateral", el("ResizeHandle", { size: 260 }, [el("Paragraph", {}, "Drag the edge.")]))],
  },
  {
    type: "TabStrip",
    package: "zout",
    icon: "folder",
    categories: BLOCK,
    wasPreset: true,
    // Elegir, cerrar y ordenar cambia la lista, que con el componente guarda la aplicación.
    markup: true,
    required: ["tabs", "label"],
    props: {
      tabs: listOf(
        {
          title: text("Nombre."),
          icon: icon("Icono antes del nombre."),
          group: text("Grupo al que pertenece, por su identificador."),
          closable: bool(true, "Se puede cerrar."),
          modified: bool(false, "Tiene cambios sin guardar."),
          busy: bool(false, "Está trabajando."),
        },
        ["title"],
        "Pestañas, en orden.",
      ),
      groups: listOf(
        {
          id: text("Identificador."),
          label: text("Nombre del grupo."),
          tone: { type: "string", enum: ["neutral", ...TONES], description: "Color del grupo." },
        },
        ["id", "label"],
        "Grupos de pestañas.",
      ),
      label: { ...text("Nombre accesible."), default: "" },
      active: number("Posición de la que empieza abierta, desde 1.", { type: "integer", minimum: 1, default: 1 }),
      reorderable: bool(false, "Se ordenan arrastrando."),
      add: bool(false, "Botón que añade una."),
      newTitle: text("Nombre de la que se añade.", "Untitled"),
      closeLabel: true,
      addLabel: true,
      modifiedLabel: true,
      busyLabel: true,
    },
    a11y: [{ rule: "name", props: ["label"], message: "una tira de pestañas necesita nombre accesible" }],
    render: ({ props, id }) => {
      const tabs = rows(props.tabs);
      const groups = rows(props.groups);
      const active = Math.min(tabs.length, Math.round(clamp(props.active, 1, 999, 1))) - 1;
      const order = props.reorderable === true;
      const close = s(props.closeLabel) ?? "Close tab";
      const mark = (kind: string, said: string) =>
        h("span", { class: "z-tabstrip__mark", "data-mark": kind }, h("span", { class: "z-sr-only" }, `, ${said}`));
      let before: unknown;
      return h(
        "div",
        { class: "z-tabstrip", id, "data-reorderable": order ? "" : undefined },
        h(
          "div",
          { class: "z-tabstrip__list", role: "tablist", "aria-label": s(props.label) },
          ...tabs.flatMap((tab, i) => {
            const group = groups.find((g) => s(g.id) && g.id === tab.group);
            const tone = group && oneOf(group.tone, ["neutral", ...TONES], "neutral");
            const chip = group && group.id !== before;
            before = group?.id;
            const closable = tab.closable !== false;
            const keys = [closable ? "Delete" : "", order ? "Control+Shift+ArrowLeft Control+Shift+ArrowRight" : ""].filter(Boolean);
            return [
              chip
                ? h(
                    "div",
                    { class: "z-tabstrip__group", role: "presentation", "data-group-id": s(group.id), "data-tone": tone },
                    h(
                      "button",
                      {
                        type: "button",
                        class: "z-tabstrip__chip",
                        "aria-hidden": "true",
                        tabindex: "-1",
                        "aria-expanded": "true",
                        title: s(group.label),
                      },
                      s(group.label),
                    ),
                  )
                : null,
              h(
                "div",
                {
                  class: "z-tabstrip__tab",
                  role: "presentation",
                  "data-selected": flag(i === active),
                  "data-group": s(group?.id),
                  "data-tone": tone,
                },
                h(
                  "button",
                  {
                    type: "button",
                    role: "tab",
                    class: "z-tabstrip__select",
                    "aria-selected": String(i === active),
                    "aria-describedby": group ? `${id}-group-${groups.indexOf(group)}` : undefined,
                    "aria-keyshortcuts": keys.join(" ") || undefined,
                    "aria-busy": flag(tab.busy),
                    tabindex: i === active ? "0" : "-1",
                    "data-tab-id": `${id}-${i}`,
                  },
                  s(tab.icon) ? zicon(tab.icon, 14) : null,
                  h("span", { class: "z-tabstrip__title" }, s(tab.title)),
                  tab.busy === true
                    ? mark("busy", s(props.busyLabel) ?? "busy")
                    : tab.modified === true
                      ? mark("modified", s(props.modifiedLabel) ?? "modified")
                      : null,
                ),
                closable
                  ? h(
                      "button",
                      { type: "button", class: "z-tabstrip__close", title: close, "aria-hidden": "true", tabindex: "-1" },
                      zicon("x-mark", 12),
                    )
                  : null,
              ),
            ];
          }),
        ),
        ...groups.map((group, i) => h("span", { id: `${id}-group-${i}`, hidden: true }, s(group.label))),
        props.add === true
          ? h(
              "button",
              {
                type: "button",
                class: "z-tabstrip__add",
                "aria-label": s(props.addLabel) ?? "New tab",
                "data-new-title": s(props.newTitle) ?? "Untitled",
              },
              zicon("plus", 14),
            )
          : null,
        order ? h("span", { class: "z-tabstrip__status z-sr-only", role: "status" }) : null,
      );
    },
    presets: [
      example(
        "archivos",
        "Archivos",
        el("TabStrip", {
          label: "Open files",
          reorderable: true,
          add: true,
          tabs: [
            { title: "index.ts", icon: "code-bracket" },
            { title: "styles.css", icon: "paint-brush", modified: true },
          ],
        }),
      ),
    ],
  },
];
