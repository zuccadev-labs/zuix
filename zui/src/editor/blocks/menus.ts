// Órdenes y recorridos de una aplicación: barra de menús, árbol, paleta de órdenes, búsqueda a pantalla completa y lo que se
// queda pegado al desplazar.

import { type CheckState, checkStates } from "../../core/tree";
import { type VEl, type VNode, h } from "../../core/vnode";
import type { BlockSpec } from "../render";
import { oneOf, withAttrs } from "../render";
import type { JsonSchema, JsonValue } from "../types";
import { type Props, finite } from "./pieces";
import {
  BLOCK,
  FLOW,
  LAYOUT,
  MENU_ITEMS,
  PHRASING,
  bool,
  el,
  enumOf,
  example,
  icon,
  listOf,
  menuEntries,
  popover,
  rows,
  s,
  text,
  withEntryIds,
  zicon,
} from "./shared";

const TRIGGER = { types: ["Button", "IconButton"], max: 1, required: true };

const COMMANDS = listOf(
  {
    heading: text("Título del grupo."),
    commands: listOf(
      {
        id: text("Identificador: con él la aplicación sabe qué se eligió."),
        label: text("Qué hace."),
        icon: icon("Icono antes del texto."),
        hint: text("Aclaración, a la derecha."),
        shortcut: text("Atajo, con las teclas separadas por espacios: G H."),
        keywords: { type: "array", items: { type: "string" }, description: "Otras palabras con las que se encuentra." },
        disabled: bool(false, "No se puede elegir."),
      },
      ["id", "label"],
      "Órdenes del grupo.",
    ),
  },
  ["commands"],
  "Grupos de órdenes.",
);

/** El campo y la lista de órdenes, los mismos en línea y en un diálogo. */
function commandList(id: string, props: Props, o: { label: string; placeholder: string; esc?: string; current: boolean }, footer: VNode[]) {
  let n = -1;
  const groups = rows(props.groups);
  const total = groups.reduce((sum, group) => sum + rows(group.commands).length, 0);
  return [
    h(
      "div",
      { class: "z-palette__search" },
      h("span", { class: "z-palette__search-icon" }, zicon("magnifying-glass", 16)),
      h("input", {
        class: "z-palette__input",
        type: "text",
        role: "combobox",
        "aria-expanded": "true",
        "aria-controls": `${id}-list`,
        "aria-activedescendant": o.current && total ? `${id}-option-0` : undefined,
        "aria-autocomplete": "list",
        "aria-label": o.label,
        autocomplete: "off",
        spellcheck: "false",
        placeholder: o.placeholder,
        value: "",
      }),
      o.esc ? h("kbd", { class: "z-palette__kbd" }, o.esc) : null,
    ),
    h(
      "div",
      { id: `${id}-list`, role: "listbox", "aria-label": o.label, class: "z-palette__list" },
      // `zui/dom` la descubre cuando la búsqueda no encuentra nada; sin ella, la crea con su texto.
      o.current && total && !s(props.emptyLabel)
        ? null
        : h("div", { class: "z-palette__empty", role: "status", hidden: total > 0 }, s(props.emptyLabel) ?? "No results"),
      ...groups.map((group) =>
        h(
          "div",
          { role: "group", "aria-label": s(group.heading), class: "z-palette__group" },
          s(group.heading) ? h("div", { class: "z-palette__heading", "aria-hidden": "true" }, s(group.heading)) : null,
          ...rows(group.commands).map((command) => {
            n += 1;
            const words = Array.isArray(command.keywords) ? command.keywords.filter((word) => typeof word === "string") : [];
            return h(
              "div",
              {
                id: `${id}-option-${n}`,
                role: "option",
                "aria-selected": String(o.current && n === 0),
                "aria-disabled": command.disabled === true ? "true" : undefined,
                "data-index": String(n),
                "data-value": o.current ? undefined : s(command.id),
                "data-keywords": !o.current && words.length ? words.join(",") : undefined,
                class: "z-palette__item",
              },
              s(command.icon) ? h("span", { class: "z-palette__item-icon" }, zicon(command.icon, 16)) : null,
              h("span", { class: "z-palette__item-label" }, s(command.label)),
              s(command.hint) ? h("span", { class: "z-palette__item-hint" }, s(command.hint)) : null,
              s(command.shortcut)
                ? h(
                    "span",
                    { class: "z-palette__shortcut" },
                    ...(s(command.shortcut) as string).split(" ").map((key) => h("kbd", { class: "z-palette__kbd" }, key)),
                  )
                : null,
            );
          }),
        ),
      ),
    ),
    footer.length ? h("div", { class: "z-palette__footer" }, ...footer) : null,
  ];
}

type TreeRow = { id: string; label: string; icon?: string; disabled: boolean; children: TreeRow[] };
const DEPTH = 5;
/** Un esquema no se contiene a sí mismo: el panel edita hasta cinco niveles. */
const branch = (depth: number): JsonSchema =>
  listOf(
    {
      id: text("Identificador."),
      label: text("Nombre."),
      icon: icon("Icono antes del nombre."),
      disabled: bool(false, "No se puede elegir."),
      ...(depth > 1 ? { children: branch(depth - 1) } : {}),
    },
    ["id", "label"],
    "Lo que cuelga de aquí.",
  );
const treeRows = (v: unknown, depth = DEPTH): TreeRow[] =>
  rows(v).map((row) => ({
    id: s(row.id) ?? "",
    label: s(row.label) ?? "",
    icon: s(row.icon),
    disabled: row.disabled === true,
    children: depth > 1 ? treeRows(row.children, depth - 1) : [],
  }));
const IDS = (description: string): JsonSchema => ({ type: "array", items: { type: "string" }, "x-control": "json", description });
const strings = (v: JsonValue | undefined) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

export const MENU_BLOCKS: BlockSpec[] = [
  {
    type: "Affix",
    package: "zui",
    icon: "map-pin",
    categories: BLOCK,
    layout: true,
    wasPreset: true,
    children: LAYOUT,
    props: { side: true, offset: { type: "integer", minimum: 0, "x-control": "number" } },
    render: ({ props, children }) =>
      h(
        "div",
        {
          class: "z-affix",
          "data-side": oneOf(props.side, ["top", "bottom"], "top"),
          s: { "--z-affix-offset": `${Math.max(0, finite(props.offset) ?? 0)}px` },
        },
        ...children,
      ),
  },
  {
    type: "Menubar",
    package: "zui",
    icon: "bars-3",
    categories: BLOCK,
    wasPreset: true,
    required: ["menus", "label"],
    toProps: (props) => ({
      ...props,
      menus: rows(props.menus).map((menu, i) => ({ id: `menu-${i}`, ...withEntryIds(menu) })),
    }),
    props: {
      menus: listOf(
        { label: text("Nombre del menú."), items: MENU_ITEMS, disabled: bool(false, "No se puede abrir.") },
        ["label", "items"],
        "Menús, en orden.",
      ),
      label: { ...text("Nombre accesible."), default: "" },
      variant: true,
      size: true,
    },
    a11y: [{ rule: "name", props: ["label"], message: "una barra de menús necesita nombre accesible" }],
    render: ({ props, id }) => {
      const menus = rows(props.menus);
      const size = oneOf(props.size, ["sm", "md"], "sm");
      const glass = props.variant !== "plain";
      const first = menus.findIndex((menu) => menu.disabled !== true);
      return h(
        "div",
        {},
        h(
          "div",
          {
            class: glass ? "z-menubar z-liquid" : "z-menubar",
            role: "menubar",
            "aria-label": s(props.label),
            "aria-orientation": "horizontal",
            "data-variant": glass ? "glass" : "plain",
            "data-size": size,
          },
          ...menus.map((menu, i) =>
            h(
              "button",
              {
                type: "button",
                role: "menuitem",
                id: `${id}-${i}-trigger`,
                class: "z-menubar__trigger",
                "aria-haspopup": "menu",
                "aria-expanded": "false",
                "aria-disabled": menu.disabled === true ? "true" : undefined,
                "data-z-open": menu.disabled === true ? undefined : `#${id}-${i}`,
                tabindex: i === first ? "0" : "-1",
              },
              s(menu.label),
            ),
          ),
        ),
        ...menus.map((menu, i) =>
          withAttrs(popover(`${id}-${i}`, undefined, size === "md" ? "lg" : "md", ...menuEntries(menu.items)), {
            "aria-labelledby": `${id}-${i}-trigger`,
          }),
        ),
      );
    },
    presets: [
      example(
        "editor",
        "Editor",
        el("Menubar", {
          label: "Application",
          menus: [
            {
              label: "File",
              items: [
                { label: "New file", icon: "document-plus", shortcut: "Ctrl N" },
                { label: "Open…", icon: "folder-open", shortcut: "Ctrl O" },
              ],
            },
            { label: "Edit", items: [{ label: "Undo", icon: "arrow-uturn-up-left", shortcut: "Ctrl Z" }] },
          ],
        }),
      ),
    ],
  },
  {
    type: "Tree",
    package: "zui",
    icon: "folder-open",
    categories: BLOCK,
    wasPreset: true,
    required: ["nodes", "label"],
    props: {
      nodes: { ...branch(DEPTH), description: "Ramas y hojas, en orden." },
      label: { ...text("Nombre accesible."), default: "" },
      defaultExpanded: IDS("Ramas que empiezan abiertas."),
      defaultSelected: text("Lo que empieza elegido."),
      checkable: true,
      defaultChecked: IDS("Hojas que empiezan marcadas."),
      renamable: true,
      draggable: true,
    },
    a11y: [{ rule: "name", props: ["label"], message: "un árbol necesita nombre accesible" }],
    render: ({ props }) => {
      const nodes = treeRows(props.nodes);
      const open = new Set(strings(props.defaultExpanded));
      const checkable = props.checkable === true;
      const states: Map<string, CheckState> = checkable ? checkStates(nodes, strings(props.defaultChecked)) : new Map();
      const chosen = s(props.defaultSelected);
      // Una sola parada de tabulación: lo elegido si se ve, o lo primero.
      const seen = (list: TreeRow[]): TreeRow[] => list.flatMap((node) => [node, ...(open.has(node.id) ? seen(node.children) : [])]);
      const visible = seen(nodes).filter((node) => !node.disabled);
      const stop = (visible.find((node) => node.id === chosen) ?? visible[0])?.id;
      const item = (node: TreeRow, level: number, i: number, size: number): VEl => {
        const kids = node.children.length > 0;
        const isOpen = kids && open.has(node.id);
        const check = states.get(node.id) ?? "false";
        return h(
          "li",
          {
            role: "treeitem",
            class: "z-tree__item",
            "aria-expanded": kids ? String(isOpen) : undefined,
            "aria-selected": String(node.id === chosen),
            "aria-checked": checkable ? check : undefined,
            "aria-disabled": node.disabled ? "true" : undefined,
            "aria-level": String(level),
            "aria-setsize": String(size),
            "aria-posinset": String(i + 1),
            tabindex: node.id === stop ? "0" : "-1",
            "data-value": node.id,
          },
          h(
            "div",
            { class: "z-tree__row", s: { "--z-tree-level": level - 1 } },
            h(
              "span",
              { class: "z-tree__toggle", "data-state": isOpen ? "open" : "closed", "aria-hidden": "true" },
              kids ? zicon("chevron-right", 12) : null,
            ),
            checkable
              ? h(
                  "span",
                  {
                    class: "z-check__box z-tree__check",
                    "data-state": check === "true" ? "checked" : check === "mixed" ? "indeterminate" : "unchecked",
                    "aria-hidden": "true",
                  },
                  h("span", { class: "z-check__mark" }),
                )
              : null,
            node.icon ? h("span", { class: "z-tree__icon" }, zicon(node.icon, 14)) : null,
            h("span", { class: "z-tree__label" }, node.label),
          ),
          kids
            ? h(
                "ul",
                { role: "group", class: "z-tree__group", hidden: !isOpen },
                ...node.children.map((kid, k) => item(kid, level + 1, k, node.children.length)),
              )
            : null,
        );
      };
      return h(
        "ul",
        {
          role: "tree",
          "aria-label": s(props.label),
          class: "z-tree",
          "data-checkable": checkable ? "true" : undefined,
          "data-renamable": props.renamable === true ? "true" : undefined,
          "data-draggable": props.draggable === true ? "true" : undefined,
        },
        ...nodes.map((node, i) => item(node, 1, i, nodes.length)),
      );
    },
    presets: [
      example(
        "archivos",
        "Archivos",
        el("Tree", {
          label: "Project files",
          defaultExpanded: ["src"],
          nodes: [
            {
              id: "src",
              label: "src",
              icon: "folder",
              children: [
                { id: "src/index.ts", label: "index.ts", icon: "document" },
                { id: "src/app.tsx", label: "app.tsx", icon: "document" },
              ],
            },
            { id: "readme", label: "README.md", icon: "document" },
          ],
        }),
      ),
    ],
  },
  {
    type: "Command",
    package: "zui",
    icon: "command-line",
    categories: BLOCK,
    wasPreset: true,
    // Qué hace cada orden lo decide la aplicación, que escucha `z:select`.
    markup: true,
    required: ["groups"],
    slots: { footer: PHRASING },
    props: { groups: COMMANDS, label: true, placeholder: true, emptyLabel: true },
    render: ({ props, slot, id }) =>
      h(
        "div",
        { class: "z-liquid z-palette z-command", "data-inline": "" },
        ...commandList(
          id,
          props,
          { label: s(props.label) ?? "Commands", placeholder: s(props.placeholder) ?? "Search commands…", current: true },
          slot("footer"),
        ),
      ),
    presets: [
      example(
        "ordenes",
        "Órdenes",
        el("Command", {
          groups: [
            {
              heading: "Project",
              commands: [
                { id: "rename", label: "Rename project", icon: "pencil", shortcut: "F2" },
                { id: "duplicate", label: "Duplicate", icon: "document-duplicate" },
              ],
            },
          ],
        }),
      ),
    ],
  },
  {
    type: "CommandPalette",
    package: "zui",
    icon: "command-line",
    categories: BLOCK,
    wasPreset: true,
    markup: true,
    required: ["groups"],
    slots: { trigger: TRIGGER, footer: PHRASING },
    props: {
      groups: COMMANDS,
      label: true,
      placeholder: true,
      emptyLabel: true,
      escapeLabel: true,
      hotkey: enumOf(["", "mod+k", "mod+p", "/"], "mod+k", "Atajo que la abre. «mod» es Ctrl, o ⌘ en un Mac."),
    },
    render: ({ props, slot, id }) => {
      const label = s(props.label) ?? "Command palette";
      return h(
        "div",
        {},
        ...slot("trigger").map((button) => withAttrs(button as VEl, { "data-z-open": `#${id}-dialog` })),
        h(
          "dialog",
          {
            id: `${id}-dialog`,
            class: "z-liquid z-palette",
            "aria-label": label,
            "data-z-hotkey": oneOf(props.hotkey, ["", "mod+k", "mod+p", "/"], "mod+k") || undefined,
          },
          h("h2", { class: "z-sr-only" }, label),
          ...commandList(
            id,
            props,
            {
              label,
              placeholder: s(props.placeholder) ?? "Type a command or search…",
              esc: s(props.escapeLabel) ?? "Esc",
              current: false,
            },
            slot("footer"),
          ),
        ),
      );
    },
    presets: [
      example(
        "con-boton",
        "Con botón",
        el(
          "CommandPalette",
          {
            groups: [
              {
                heading: "Go to",
                commands: [
                  { id: "projects", label: "Projects", icon: "folder", shortcut: "G P" },
                  { id: "settings", label: "Settings", icon: "cog", shortcut: "G S" },
                ],
              },
            ],
          },
          undefined,
          { trigger: [el("Button", { variant: "secondary" }, "Search commands")] },
        ),
      ),
    ],
  },
  {
    type: "SearchView",
    package: "zui",
    icon: "magnifying-glass",
    categories: BLOCK,
    wasPreset: true,
    children: FLOW,
    slots: { trailing: PHRASING },
    props: {
      label: true,
      placeholder: true,
      defaultValue: text("Lo que trae escrito."),
      mode: true,
      labels: {
        type: "object",
        additionalProperties: false,
        properties: { back: text("Botón que vuelve."), clear: text("Botón que borra.") },
        "x-control": "json",
        description: "Textos propios de los botones.",
      },
    },
    render: ({ props, children, slot, has, id }) => {
      const label = s(props.label) ?? "Search";
      const placeholder = s(props.placeholder) ?? "Search";
      const value = s(props.defaultValue) ?? "";
      const own = (props.labels ?? {}) as Record<string, JsonValue>;
      const button = (name: string, glyph: string, title: string) =>
        h(
          "button",
          { type: "button", class: `z-btn z-btn--ghost z-btn--icon z-searchview__${name}`, "data-size": "md", "aria-label": title, title },
          zicon(glyph, 18),
        );
      return h(
        "div",
        {
          class: "z-searchview",
          "data-mode": oneOf(props.mode, ["auto", "fullscreen", "docked"], "auto"),
          "data-filled": value ? "" : undefined,
        },
        h(
          "button",
          {
            type: "button",
            class: "z-searchview__bar",
            "aria-haspopup": "dialog",
            "aria-expanded": "false",
            "aria-controls": `${id}-view`,
          },
          zicon("magnifying-glass", 18),
          h("span", { class: "z-searchview__text" }, value || placeholder),
          has("trailing") ? h("span", { class: "z-searchview__trailing" }, ...slot("trailing")) : null,
        ),
        h(
          "dialog",
          { class: "z-searchview__view", id: `${id}-view`, "aria-label": label, "data-state": "closed" },
          h(
            "div",
            { class: "z-searchview__header" },
            button("back", "arrow-left", s(own.back) ?? "Back"),
            h("input", {
              class: "z-searchview__input",
              type: "search",
              "aria-label": label,
              placeholder,
              autocomplete: "off",
              enterkeyhint: "search",
              value,
            }),
            button("clear", "x-mark", s(own.clear) ?? "Clear search"),
          ),
          h("div", { class: "z-searchview__results" }, ...children),
        ),
      );
    },
  },
];
