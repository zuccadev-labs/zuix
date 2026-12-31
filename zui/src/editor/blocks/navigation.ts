// Bloques de navegación: migas, pasos, lista de enlaces, paginación y menú. Mismo marcado que html.json; el comportamiento
// lo pone zui/dom.

import { clampPage, pageRange, pageTotal } from "../../core/pagination";
import { type VEl, type VNode, h } from "../../core/vnode";
import type { BlockSpec, RenderContext, RenderPart } from "../render";
import { oneOf, safeUrl, withAttrs } from "../render";
import type { BlockPreset, ElementNode, JsonSchema, JsonValue, PageNode } from "../types";
import { BLOCK, FLOW, PHRASING_STATIC, bool, enumOf, flag, icon, link, listOf, record, rows, s, text, zicon } from "./shared";

const popover = (id: string, label: string | undefined, size: string, ...entries: VNode[]) =>
  h("div", { id, popover: "", class: "z-liquid z-menu", role: "menu", "aria-label": label, "data-size": size }, ...entries);

const STEPS = [
  ["Account", "Email and password"],
  ["Profile", ""],
  ["Confirm", ""],
];
const t = (id: string, value: string): PageNode => ({ id, type: "#text", text: value });
const steps = (id: string, title: string, props: Record<string, JsonValue>): BlockPreset => ({
  id,
  title,
  node: {
    id: "p0",
    type: "Stepper",
    props: { current: 1, ...props },
    children: STEPS.map(
      ([label, description], i): ElementNode => ({
        id: `s${i}`,
        type: "StepperStep",
        slots: {
          label: [t(`s${i}l`, label as string)],
          ...(description ? { description: [t(`s${i}d`, description)] } : {}),
        },
      }),
    ),
  },
});

const STATUS = { complete: "Completed", current: "Current", upcoming: "Upcoming" };
const currentOf = (stepper: RenderPart, count: number) => {
  const at = Number(stepper.props.current ?? 0);
  return Number.isFinite(at) ? Math.max(0, Math.min(count, Math.round(at))) : 0;
};
const withPanels = (items: RenderPart[]) => items.some((item) => item.has("children"));

function step(item: RenderPart, i: number, current: number, panels: boolean): VEl {
  const state = i < current ? "complete" : i === current ? "current" : "upcoming";
  const loading = item.props.loading === true;
  return h(
    "li",
    {
      class: "z-stepper__step",
      "data-state": state,
      "aria-current": state === "current" ? "step" : undefined,
      "aria-busy": flag(loading),
    },
    h(
      "span",
      { class: "z-stepper__body" },
      h(
        "span",
        { class: "z-stepper__marker", "aria-hidden": "true", "data-loading": flag(loading) },
        loading
          ? h("span", { class: "z-stepper__spinner" })
          : state === "complete"
            ? zicon("check", 14)
            : s(item.props.icon)
              ? zicon(item.props.icon, 14)
              : String(i + 1),
      ),
      h(
        "span",
        { class: "z-stepper__text" },
        h("span", { class: "z-stepper__label", id: panels ? `${item.id}-label` : undefined }, ...item.slot("label")),
        item.has("description") ? h("span", { class: "z-stepper__description" }, ...item.slot("description")) : null,
        h("span", { class: "z-sr-only" }, STATUS[state]),
      ),
    ),
  );
}

const ENTRY: Record<string, JsonSchema> = {
  type: enumOf(["item", "label", "separator"], "item", "Una acción, el título de un grupo o una línea que separa."),
  label: text("Texto."),
  icon: icon("Icono antes del texto."),
  href: link("Destino. Sin él, un botón."),
  shortcut: text("Atajo que se lee a la derecha."),
  danger: bool(false, "Acción que borra o no se puede deshacer."),
  disabled: bool(false, "No se puede elegir."),
};

export const NAVIGATION_BLOCKS: BlockSpec[] = [
  {
    type: "Breadcrumb",
    package: "zui",
    icon: "chevron-double-right",
    wasPreset: true,
    categories: BLOCK,
    slots: { separator: PHRASING_STATIC },
    required: ["items"],
    props: {
      items: listOf(
        { label: text("Nombre del nivel."), href: link("Destino. El último nivel es la página actual."), icon: icon() },
        ["label"],
        "Del nivel más alto a la página actual.",
      ),
      label: true,
      maxItems: true,
      itemsBeforeCollapse: true,
      itemsAfterCollapse: true,
      collapsedLabel: true,
    },
    render: ({ props, slot, has, id }) => {
      const items = rows(props.items);
      const num = (v: unknown, min: number) => (typeof v === "number" && Number.isFinite(v) ? Math.max(min, Math.floor(v)) : 1);
      const before = num(props.itemsBeforeCollapse, 0);
      const after = num(props.itemsAfterCollapse, 1);
      const collapse = typeof props.maxItems === "number" && items.length > props.maxItems && before + after < items.length;
      const more = s(props.collapsedLabel) ?? "Show more breadcrumbs";
      const separator = () =>
        h(
          "span",
          { class: "z-breadcrumb__separator", "aria-hidden": "true", "data-custom": flag(has("separator")) },
          ...(has("separator") ? slot("separator") : [zicon("chevron-right", 12)]),
        );
      const crumb = (item: Record<string, JsonValue>, i: number) => {
        const body = [s(item.icon) ? zicon(item.icon, 14) : null, h("span", { class: "z-breadcrumb__label" }, s(item.label) ?? "")];
        const last = i === items.length - 1;
        return h(
          "li",
          { class: "z-breadcrumb__item" },
          last
            ? h("span", { class: "z-breadcrumb__current", "aria-current": "page" }, ...body)
            : s(item.href)
              ? h("a", { class: "z-breadcrumb__link", href: safeUrl(item.href) }, ...body)
              : h("span", { class: "z-breadcrumb__text" }, ...body),
          last ? null : separator(),
        );
      };
      const hidden = collapse ? items.slice(before, items.length - after) : [];
      return h(
        "nav",
        { "aria-label": s(props.label) ?? "Breadcrumb", class: "z-breadcrumb" },
        h(
          "ol",
          { class: "z-breadcrumb__list" },
          ...items.flatMap((item, i) => {
            if (!collapse || i < before || i >= items.length - after) return [crumb(item, i)];
            if (i !== before) return [];
            return [
              h(
                "li",
                { class: "z-breadcrumb__item", "data-collapsed": "" },
                h(
                  "button",
                  {
                    type: "button",
                    class: "z-breadcrumb__more",
                    "aria-label": more,
                    "aria-haspopup": "menu",
                    "aria-expanded": "false",
                    "data-z-open": `#${id}-more`,
                  },
                  zicon("ellipsis-horizontal", 14),
                ),
                popover(
                  `${id}-more`,
                  more,
                  "md",
                  ...hidden.map((x) =>
                    h(
                      "a",
                      { role: "menuitem", class: "z-menu__item", tabindex: "-1", href: safeUrl(x.href) },
                      h("span", { class: "z-menu__text" }, s(x.label) ?? ""),
                    ),
                  ),
                ),
                separator(),
              ),
            ];
          }),
        ),
      );
    },
  },
  {
    type: "Stepper",
    package: "zui",
    icon: "list-bullet",
    wasPreset: true,
    markup: true,
    categories: BLOCK,
    children: { types: ["StepperStep"] },
    slots: { completed: FLOW },
    props: {
      current: {
        type: "integer",
        minimum: 0,
        default: 0,
        "x-control": "number",
        description: "Paso actual, desde 0. Con el número de pasos, todos completos.",
      },
      variant: true,
      orientation: true,
      label: true,
      navLabels: {
        type: "object",
        additionalProperties: false,
        properties: { previous: text(), next: text(), finish: text() },
        "x-control": "json",
        description: "Textos de los botones, si los pasos llevan contenido.",
      },
    },
    render: ({ props, children, items, slot, has, id }) => {
      const panels = withPanels(items);
      const current = currentOf({ props, items, id, slot, has, type: "Stepper" }, items.length);
      const orientation = oneOf(props.orientation, ["horizontal", "vertical"], "horizontal");
      const list = h(
        "ol",
        {
          class: "z-stepper",
          "data-orientation": orientation,
          "data-variant": oneOf(props.variant, ["circle", "bar", "compact"], "") || undefined,
          "aria-label": s(props.label) ?? "Progress",
        },
        ...(panels ? items.map((item, i) => step(item, i, current, true)) : children),
      );
      if (!panels) return list;
      const nav = record(props.navLabels);
      const done = current >= items.length;
      const last = current >= items.length - 1;
      const button = (kind: string, to: "prev" | "next", label: string, disabled: boolean) =>
        h("button", { type: "button", class: `z-btn z-btn--${kind}`, "data-size": "md", "data-step": to, disabled }, label);
      const finish = s(nav.finish) ?? "Finish";
      const next = s(nav.next) ?? "Next";
      return h(
        "div",
        {
          class: "z-stepper-panels",
          "data-orientation": orientation,
          "data-current": String(current),
          "data-label-next": s(nav.next),
          "data-label-finish": s(nav.finish),
        },
        list,
        h(
          "div",
          { class: "z-stepper__panels" },
          ...children,
          has("completed")
            ? h("div", { class: "z-stepper__panel", "data-completed": "", tabindex: "-1", hidden: !done }, ...slot("completed"))
            : null,
        ),
        h(
          "div",
          { class: "z-stepper__nav", hidden: done },
          button("secondary", "prev", s(nav.previous) ?? "Back", current <= 0),
          button("primary", "next", last ? finish : next, false),
        ),
      );
    },
    presets: [
      steps("alta-en-tres-pasos", "Alta en tres pasos", {}),
      steps("circulos", "Círculos", { variant: "circle" }),
      steps("barra", "Barra", { variant: "bar" }),
      steps("compacto", "Compacto", { variant: "compact" }),
    ],
  },
  {
    type: "StepperStep",
    package: "core",
    group: "navigation",
    title: "Stepper step",
    description: "Un paso: su nombre y, si se quiere, los bloques que enseña al llegar a él.",
    icon: "list-bullet",
    categories: [],
    parents: ["Stepper"],
    children: FLOW,
    slots: { label: { ...PHRASING_STATIC, required: true }, description: PHRASING_STATIC },
    props: { icon: icon("Icono en lugar del número."), loading: bool(false, "El paso se está procesando.") },
    render: ({ parent, children, ...self }: RenderContext) => {
      const items = parent?.items ?? [self];
      const index = Math.max(
        0,
        items.findIndex((item) => item.id === self.id),
      );
      const current = parent ? currentOf(parent, items.length) : 0;
      if (!withPanels(items)) return step(self, index, current, false);
      return h(
        "div",
        {
          class: "z-stepper__panel",
          role: "group",
          "aria-labelledby": `${self.id}-label`,
          tabindex: "-1",
          hidden: index !== current,
        },
        ...children,
      );
    },
  },
  {
    type: "NavList",
    package: "zui",
    icon: "bars-3",
    categories: ["flow", "sectioning"],
    wasPreset: true,
    children: { types: ["NavLink"] },
    slots: { heading: PHRASING_STATIC },
    props: { label: true },
    a11y: [{ rule: "name", props: ["label"], message: "una lista de enlaces necesita `label`: es su nombre accesible" }],
    render: ({ props, children, slot, has }) =>
      h(
        "nav",
        { "aria-label": s(props.label), class: "z-navlist" },
        has("heading") ? h("div", { class: "z-navlist__heading" }, ...slot("heading")) : null,
        ...children,
      ),
  },
  {
    type: "NavLink",
    package: "zui",
    title: "Nav link",
    description: "Un enlace de una lista de navegación.",
    icon: "link",
    categories: [],
    parents: ["NavList"],
    children: PHRASING_STATIC,
    slots: { trailing: PHRASING_STATIC },
    props: { href: true, icon: true, active: true, disabled: true },
    a11y: [{ rule: "name", props: [], text: true, message: "un enlace necesita texto" }],
    render: ({ props, children, slot, has }) => {
      const active = props.active === true;
      const disabled = props.disabled === true;
      const shared = { class: "z-navlink", "aria-current": active ? "page" : undefined, "data-active": flag(active) };
      const body = [
        s(props.icon) ? h("span", { class: "z-navlink__icon" }, zicon(props.icon, 16, active ? "solid" : undefined)) : null,
        h("span", { class: "z-navlink__label" }, ...children),
        has("trailing") ? h("span", { class: "z-navlink__trailing" }, ...slot("trailing")) : null,
      ];
      return typeof props.href === "string"
        ? h(
            "a",
            {
              ...shared,
              href: disabled ? undefined : safeUrl(props.href),
              role: disabled ? "link" : undefined,
              "aria-disabled": flag(disabled),
            },
            ...body,
          )
        : h("button", { type: "button", ...shared, disabled }, ...body);
    },
  },
  {
    type: "Pagination",
    package: "zui",
    icon: "ellipsis-horizontal",
    categories: BLOCK,
    wasPreset: true,
    markup: true,
    required: ["pageCount"],
    props: {
      page: { type: "integer", minimum: 1, default: 1, "x-control": "number", description: "Página actual." },
      pageCount: { type: "integer", minimum: 1, "x-control": "number", description: "Cuántas páginas hay." },
      getHref: {
        type: "string",
        "x-control": "text",
        description: "Dirección de cada página, con {page} en el sitio del número (?page={page}). Sin ella, botones que emiten z:change.",
      },
      siblingCount: true,
      size: true,
      label: true,
      previousLabel: true,
      nextLabel: true,
    },
    render: ({ props }) => {
      const count = pageTotal(Number(props.pageCount));
      const current = clampPage(Number(props.page ?? 1), count);
      const around = Math.max(0, Math.floor(Number(props.siblingCount ?? 1)) || 0);
      const pattern = s(props.getHref);
      const control = (n: number, label: string, off: boolean, rel: string | undefined, child: VNode) => {
        const shared = { class: "z-pagination__btn", "aria-label": label, "aria-current": !rel && n === current ? "page" : undefined };
        return pattern
          ? h(
              "a",
              {
                ...shared,
                href: off ? undefined : safeUrl(pattern.replaceAll("{page}", String(n))),
                rel: off ? undefined : rel,
                role: off ? "link" : undefined,
                "aria-disabled": flag(off),
              },
              child,
            )
          : h("button", { type: "button", ...shared, disabled: off }, child);
      };
      return h(
        "nav",
        {
          "aria-label": s(props.label) ?? "Pagination",
          class: "z-pagination",
          "data-size": oneOf(props.size, ["sm", "md"], "md"),
          "data-page-count": pattern ? undefined : String(count),
          "data-siblings": pattern || around === 1 ? undefined : String(around),
        },
        control(current - 1, s(props.previousLabel) ?? "Previous page", current <= 1, "prev", zicon("chevron-left", 14)),
        ...pageRange(current, count, around).map((n) =>
          n === 0
            ? h("span", { class: "z-pagination__gap", "aria-hidden": "true" }, "…")
            : control(n, `Page ${n}`, false, undefined, String(n)),
        ),
        control(current + 1, s(props.nextLabel) ?? "Next page", current >= count, "next", zicon("chevron-right", 14)),
      );
    },
    presets: [
      {
        id: "veinte-paginas-data-page-count-emite-z-change",
        title: "Veinte páginas (data-page-count; emite z:change)",
        node: { id: "p0", type: "Pagination", props: { pageCount: 20 } },
      },
      {
        id: "con-enlaces-rastreable-y-sin-javascript",
        title: "Con enlaces: rastreable y sin JavaScript",
        node: { id: "p0", type: "Pagination", props: { page: 3, pageCount: 20, getHref: "?page={page}" } },
      },
    ],
  },
  {
    type: "Menu",
    package: "zui",
    icon: "ellipsis-vertical",
    categories: BLOCK,
    wasPreset: true,
    slots: { trigger: { types: ["Button", "IconButton"], max: 1, required: true } },
    required: ["items"],
    props: {
      items: listOf(ENTRY, [], "Entradas del menú, en orden."),
      label: true,
      size: true,
    },
    // El componente pide un id en cada entrada; en el documento es su posición.
    toProps: (props) => ({ ...props, items: rows(props.items).map((entry, i) => ({ id: `item-${i}`, ...entry })) }),
    render: ({ props, slot, id }) =>
      h(
        "span",
        {},
        ...slot("trigger").map((button) =>
          withAttrs(button, { "aria-haspopup": "menu", "aria-expanded": "false", "data-z-open": `#${id}-menu` }),
        ),
        popover(
          `${id}-menu`,
          s(props.label),
          oneOf(props.size, ["md", "lg"], "md"),
          ...rows(props.items).map((entry) => {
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
          }),
        ),
      ),
    presets: [
      {
        id: "acciones",
        title: "Acciones",
        node: {
          id: "p0",
          type: "Menu",
          props: {
            items: [
              { label: "Rename", icon: "pencil", shortcut: "F2" },
              { label: "Duplicate", icon: "document-duplicate" },
              { type: "separator" },
              { label: "Delete", icon: "trash", danger: true },
            ],
          },
          slots: { trigger: [{ id: "p1", type: "Button", children: [t("p2", "Actions")] }] },
        },
      },
    ],
  },
];
