// Plantillas de página y navegación de sitio como bloques, cada una con sus zonas. El marcado es el de `zout/html.json`.

import { tableOfContentsWidget } from "../../core/toc-widget";
import { type VEl, type VNode, h } from "../../core/vnode";
import type { BlockSpec } from "../render";
import { oneOf, safeUrl } from "../render";
import type { ElementNode, JsonSchema, JsonValue, SlotRule } from "../types";
import { BLOCK, FLOW, LAYOUT, PHRASING, bool, el, enumOf, example, icon, link, listOf, record, rows, s, text, zicon } from "./shared";
import { ACTIONS, ANCHOR, anchorOf, count, zone } from "./shell";

const TITLE: SlotRule = { ...PHRASING, required: true };
const PAGE = { package: "zout" as const, wasPreset: true, categories: ["flow" as const, "sectioning" as const], layout: true };
const mainAs = enumOf(["main", "div", "section"], "main", "Elemento de la raíz. Solo un `main` por página.");
const needsTitle = [{ rule: "required-text" as const, slot: "title", message: "la página necesita título (es su h1)" }];

/** Un enlace que ya es navegación (`NavList`, `<nav>`) no va dentro de otra. */
const bringsNav = (list: VNode[]) =>
  list.some((node) => {
    if (!node || typeof node !== "object") return false;
    if ("t" in node) return node.t === "nav";
    const own = node.p.node as ElementNode | undefined;
    return own?.type === "NavList" || (own?.type === "Section" && own.props?.tag === "nav");
  });

const textsOf = (labels: Record<string, string>): JsonSchema => ({
  type: "object",
  additionalProperties: false,
  properties: Object.fromEntries(Object.keys(labels).map((name) => [name, text()])),
  "x-control": "json",
  description: "Textos de la interfaz.",
});
const labelsOf = <T extends Record<string, string>>(labels: T, given: unknown): T => {
  const own = record(given);
  return Object.fromEntries(Object.entries(labels).map(([name, value]) => [name, s(own[name]) ?? value])) as T;
};
const DOCS = {
  nav: "Documentation",
  toc: "On this page",
  onThisPage: "On this page",
  previous: "Previous",
  next: "Next",
  pager: "Pages",
};
const CHAT = { list: "Chats", conversation: "Conversation", details: "Details" };

const PAGER: JsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["href", "label"],
  properties: { label: text("Título de la página."), href: link() },
  "x-control": "json",
};

// ── Menú del sitio ──
const LINK = { label: text("Texto."), href: link(), current: bool(false, "Es la página actual.") };
const MENU_ITEMS = listOf(
  {
    ...LINK,
    links: listOf(
      { ...LINK, description: text("Una línea que lo explica."), icon: icon() },
      ["label", "href"],
      "Enlaces de su panel. Con ellos, la entrada es un botón que lo abre.",
    ),
    columns: enumOf([1, 2, 3], 1, "Columnas del panel."),
  },
  ["label"],
  "Entradas del menú, en orden.",
);
/** `columns` solo cuenta con enlaces dentro, y sin valor lo decide el número de ellos. */
delete (MENU_ITEMS.items as { properties: Record<string, JsonSchema> }).properties.columns?.default;
/** Una entrada con enlaces es un grupo: el componente lo distingue por no llevar `href`. */
const menuItems = (value: unknown) =>
  rows(value).map(({ links, href, ...item }): Record<string, JsonValue> => {
    const own = rows(links);
    return own.length ? { ...item, links: own } : { ...item, href: safeUrl(href) ?? "#" };
  });

function navMenu(value: unknown, id: string, o: { label?: string; orientation: string; embedded?: boolean }): VEl {
  const horizontal = !o.embedded && o.orientation === "horizontal";
  const current = (item: Record<string, JsonValue>) => (item.current === true ? "page" : undefined);
  return h(
    o.embedded ? "div" : "nav",
    { class: "z-navmenu", "aria-label": o.embedded ? undefined : o.label, "data-orientation": o.embedded ? "vertical" : o.orientation },
    h(
      "ul",
      { class: "z-navmenu__list" },
      ...menuItems(value).map((item, i) => {
        const label = s(item.label) ?? "";
        const links = rows(item.links);
        if (!links.length)
          return h(
            "li",
            { class: "z-navmenu__item" },
            h("a", { class: "z-navmenu__link", href: safeUrl(item.href), "aria-current": current(item) }, label),
          );
        const panel = `${id}-p${i}`;
        const chevron = zicon("chevron-down-small", 16);
        return h(
          "li",
          { class: "z-navmenu__item" },
          h(
            "button",
            {
              type: "button",
              class: "z-navmenu__trigger",
              "aria-expanded": "false",
              "aria-controls": panel,
              "data-current": links.some((x) => x.current === true) ? "" : undefined,
              popovertarget: horizontal ? panel : undefined,
            },
            label,
            { ...chevron, a: { ...chevron.a, class: "z-navmenu__chevron" } },
          ),
          h(
            "div",
            { id: panel, class: "z-navmenu__panel", popover: horizontal ? "auto" : undefined },
            h(
              "ul",
              { class: "z-navmenu__grid", "data-columns": String(oneOf(item.columns, [1, 2, 3], links.length > 3 ? 2 : 1)) },
              ...links.map((x) =>
                h(
                  "li",
                  null,
                  h(
                    "a",
                    { class: "z-navmenu__card", href: safeUrl(x.href), "aria-current": current(x) },
                    s(x.icon) ? h("span", { class: "z-navmenu__icon" }, zicon(x.icon, 16)) : null,
                    h(
                      "span",
                      { class: "z-navmenu__text" },
                      h("span", { class: "z-navmenu__title" }, s(x.label) ?? ""),
                      s(x.description) ? h("span", { class: "z-navmenu__desc" }, x.description as string) : null,
                    ),
                  ),
                ),
              ),
            ),
          ),
        );
      }),
    ),
  );
}

const footerLink = (item: Record<string, JsonValue>) =>
  h(
    "li",
    null,
    h(
      "a",
      { class: "z-sitefooter__link", href: safeUrl(item.href), rel: item.external === true ? "noopener" : undefined },
      s(item.label) ?? "",
      item.external === true ? zicon("arrow-up-right", 12) : null,
    ),
  );
const FOOTER_LINK = { label: text("Texto."), href: link(), external: bool(false, "Sale del sitio.") };

const toc = (items: Record<string, JsonValue>[], title: string, id: string, compact: boolean): VEl => {
  const config = tableOfContentsWidget.configure({
    items: items.map((x) => ({ id: s(x.id) ?? "", label: s(x.label) ?? "", level: x.level === 3 ? 3 : 2 })),
    labels: { title },
    ...(compact ? { compact: true } : {}),
  });
  const uid = `z-${id}-${compact ? "toc-compact" : "toc"}`;
  const el = tableOfContentsWidget.tree(config, tableOfContentsWidget.initial(config), uid);
  const extra = compact ? "z-docs-layout__toc-compact" : "z-docs-layout__toc";
  return { ...el, a: { ...el.a, id: el.a?.id ?? uid, class: `${el.a?.class} ${extra}` } };
};

const conversations = () =>
  el("ConversationList", {
    defaultSelectedId: "ana",
    timeZone: "UTC",
    items: [
      { id: "ana", title: "Ana Ruiz", lastMessage: "Can you read it before noon?", lastAt: "2026-01-15T09:24:00Z", unread: 2 },
      { id: "leo", title: "Leo Park", lastMessage: "Invoice for November", lastAt: "2026-01-15T08:10:00Z" },
    ],
  });

export const PAGE_BLOCKS: BlockSpec[] = [
  {
    ...PAGE,
    type: "Page",
    icon: "document",
    children: FLOW,
    slots: { header: LAYOUT },
    props: { width: true, label: text("Nombre accesible de la región que desplaza.", "Page content") },
    render: ({ props, children, slot }) => {
      const width = oneOf(props.width, ["sm", "md", "lg", "xl", "content", "prose", "full"], "content");
      return h(
        "div",
        { class: "z-page", role: "region", "aria-label": s(props.label) ?? "Page content", tabindex: "0" },
        h(
          "div",
          { class: "z-container", "data-width": width, "data-gutter": ["sm", "md", "lg", "xl"].includes(width) ? "fluid" : "stage" },
          ...slot("header"),
          h("div", { class: "z-page__body" }, ...children),
        ),
      );
    },
  },
  {
    ...PAGE,
    type: "DashboardLayout",
    icon: "chart-bar-square",
    children: LAYOUT,
    slots: {
      title: TITLE,
      description: PHRASING,
      eyebrow: PHRASING,
      actions: ACTIONS,
      filters: FLOW,
      nav: LAYOUT,
      aside: LAYOUT,
    },
    props: { navLabel: true, asideLabel: true },
    a11y: needsTitle,
    render: ({ props, children, slot, has }) =>
      h(
        "div",
        { class: "z-dashboard-layout", "data-nav": has("nav") ? "" : undefined, "data-aside": has("aside") ? "" : undefined },
        h(
          "div",
          { class: "z-dashboard-layout__grid" },
          zone("z-dashboard-layout__nav", slot("nav"), { "aria-label": s(props.navLabel) ?? "Dashboard" }, "nav"),
          h(
            "div",
            { class: "z-dashboard-layout__main" },
            h(
              "header",
              { class: "z-dashboard-layout__header" },
              h(
                "div",
                { class: "z-dashboard-layout__titles" },
                zone("z-dashboard-layout__eyebrow", slot("eyebrow")),
                h("h1", { class: "z-dashboard-layout__title" }, ...slot("title")),
                zone("z-dashboard-layout__description", slot("description"), {}, "p"),
              ),
              zone("z-dashboard-layout__actions", slot("actions")),
            ),
            zone("z-dashboard-layout__filters z-liquid", slot("filters")),
            h("div", { class: "z-dashboard-layout__content" }, ...children),
          ),
          zone("z-dashboard-layout__aside", slot("aside"), { "aria-label": s(props.asideLabel) ?? "Details" }, "aside"),
        ),
      ),
  },
  {
    ...PAGE,
    type: "SettingsLayout",
    icon: "cog",
    children: LAYOUT,
    slots: { title: TITLE, description: PHRASING, saveBar: ACTIONS },
    required: ["nav"],
    props: {
      nav: listOf({ ...LINK, icon: icon() }, ["label", "href"], "Apartados, con su enlace."),
      navLabel: true,
      dirty: true,
      dirtyLabel: true,
    },
    a11y: needsTitle,
    presets: [
      example(
        "apartados-con-enlaces",
        "Apartados con enlaces",
        el(
          "SettingsLayout",
          {
            nav: [
              { href: "#profile", label: "Profile", icon: "user", current: true },
              { href: "#notifications", label: "Notifications", icon: "bell" },
            ],
          },
          [
            el("PageSection", {}, [el("Switch", { defaultChecked: true }, "Public profile")], { title: "Profile" }),
            el("PageSection", {}, [el("Switch", {}, "Mentions")], { title: "Notifications" }),
          ],
          { title: "Settings", description: "Manage your account and workspace." },
        ),
      ),
    ],
    render: ({ props, children, slot, has }) => {
      const dirty = props.dirty === true;
      const label = s(props.dirtyLabel) ?? "You have unsaved changes";
      return h(
        "div",
        { class: "z-settings-layout", "data-dirty": dirty ? "" : undefined },
        h(
          "div",
          { class: "z-settings-layout__grid" },
          h(
            "header",
            { class: "z-settings-layout__header" },
            h("h1", { class: "z-settings-layout__title" }, ...slot("title")),
            zone("z-settings-layout__description", slot("description"), {}, "p"),
          ),
          h(
            "nav",
            { class: "z-settings-layout__nav", "aria-label": s(props.navLabel) ?? "Settings" },
            h(
              "ul",
              { class: "z-settings-layout__links" },
              ...rows(props.nav).map((item) =>
                h(
                  "li",
                  null,
                  h(
                    "a",
                    {
                      class: "z-settings-layout__link",
                      href: safeUrl(item.href),
                      "aria-current": item.current === true ? "page" : undefined,
                    },
                    s(item.icon) ? zicon(item.icon, 16) : null,
                    h("span", null, s(item.label) ?? ""),
                  ),
                ),
              ),
            ),
          ),
          h("div", { class: "z-settings-layout__content" }, ...children),
          dirty && has("saveBar")
            ? h(
                "section",
                { class: "z-settings-layout__savebar z-liquid", "aria-label": label },
                h("span", { class: "z-settings-layout__dirty", role: "status" }, zicon("exclamation-circle", 16), label),
                h("div", { class: "z-settings-layout__save-actions" }, ...slot("saveBar")),
              )
            : null,
        ),
      );
    },
  },
  {
    ...PAGE,
    type: "DocsLayout",
    icon: "book",
    children: FLOW,
    slots: { header: LAYOUT, sidebar: LAYOUT },
    props: {
      toc: listOf(
        { id: { ...ANCHOR, description: "Ancla del apartado, sin #." }, label: text("Texto."), level: enumOf([2, 3], 2, "Nivel.") },
        ["id", "label"],
        "Índice de la página.",
      ),
      previous: { ...PAGER, description: "Página anterior." },
      next: { ...PAGER, description: "Página siguiente." },
      labels: textsOf(DOCS),
    },
    render: ({ props, children, slot, has, id }) => {
      const labels = labelsOf(DOCS, props.labels);
      const items = rows(props.toc);
      const previous = record(props.previous);
      const next = record(props.next);
      const page = (to: Record<string, JsonValue>, dir: "prev" | "next") =>
        h(
          "a",
          { class: "z-docs-layout__page", href: safeUrl(to.href), rel: dir, "data-dir": dir },
          h(
            "span",
            { class: "z-docs-layout__page-hint" },
            ...(dir === "prev" ? [zicon("chevron-left", 14), labels.previous] : [labels.next, zicon("chevron-right", 14)]),
          ),
          h("span", { class: "z-docs-layout__page-title" }, s(to.label) ?? ""),
        );
      return h(
        "div",
        { class: "z-docs-layout", "data-toc": items.length ? "" : undefined, "data-sidebar": has("sidebar") ? "" : undefined },
        h(
          "div",
          { class: "z-docs-layout__grid" },
          zone("z-docs-layout__header", slot("header")),
          zone("z-docs-layout__sidebar", slot("sidebar"), { "aria-label": labels.nav }, "nav"),
          h(
            "div",
            { class: "z-docs-layout__main" },
            items.length ? toc(items, labels.onThisPage, id, true) : null,
            h("article", { class: "z-docs-layout__article" }, ...children),
            s(previous.label) || s(next.label)
              ? h(
                  "nav",
                  { class: "z-docs-layout__pager", "aria-label": labels.pager },
                  s(previous.label) ? page(previous, "prev") : h("span"),
                  s(next.label) ? page(next, "next") : null,
                )
              : null,
          ),
          items.length ? toc(items, labels.toc, id, false) : null,
        ),
      );
    },
  },
  {
    ...PAGE,
    type: "AuthLayout",
    icon: "lock-closed",
    children: FLOW,
    slots: {
      title: TITLE,
      description: PHRASING,
      brand: FLOW,
      media: LAYOUT,
      footer: PHRASING,
      legal: PHRASING,
    },
    props: { variant: true, mainAs },
    a11y: needsTitle,
    render: ({ props, children, slot }) => {
      const variant = oneOf(props.variant, ["centered", "split"], "centered");
      return h(
        oneOf(props.mainAs, ["main", "div", "section"], "main"),
        { class: "z-auth-layout", "data-variant": variant },
        h(
          "div",
          { class: "z-auth-layout__grid" },
          variant === "split" ? zone("z-auth-layout__media", slot("media"), { "aria-hidden": "true" }) : null,
          h(
            "div",
            { class: "z-auth-layout__stage" },
            h(
              "div",
              { class: "z-auth-layout__card z-liquid" },
              zone("z-auth-layout__brand", slot("brand")),
              h(
                "div",
                { class: "z-auth-layout__head" },
                h("h1", { class: "z-auth-layout__title" }, ...slot("title")),
                zone("z-auth-layout__description", slot("description"), {}, "p"),
              ),
              h("div", { class: "z-auth-layout__body" }, ...children),
              zone("z-auth-layout__footer", slot("footer")),
            ),
            zone("z-auth-layout__legal", slot("legal"), {}, "footer"),
          ),
        ),
      );
    },
  },
  {
    ...PAGE,
    type: "ProfileLayout",
    icon: "user-circle",
    children: LAYOUT,
    slots: { header: { ...LAYOUT, required: true }, tabs: LAYOUT, aside: LAYOUT },
    props: { asideLabel: true },
    presets: [
      example(
        "cabecera-y-lateral",
        "Cabecera y lateral",
        el("ProfileLayout", {}, [el("Card", {}, [el("Paragraph", {}, "Recent work")])], {
          header: [el("PageHeader", {}, undefined, { title: "Ana López", description: "Principal designer" })],
          aside: [el("Card", {}, [el("Paragraph", {}, "Teams")])],
        }),
      ),
    ],
    render: ({ props, children, slot, has }) =>
      h(
        "div",
        { class: "z-profile-layout", "data-aside": has("aside") ? "" : undefined },
        h("div", { class: "z-profile-layout__header" }, ...slot("header")),
        zone("z-profile-layout__tabs", slot("tabs")),
        h(
          "div",
          { class: "z-profile-layout__body" },
          h("div", { class: "z-profile-layout__content" }, ...children),
          zone("z-profile-layout__aside", slot("aside"), { "aria-label": s(props.asideLabel) ?? "About" }, "aside"),
        ),
      ),
  },
  {
    ...PAGE,
    type: "MailLayout",
    icon: "envelope",
    slots: { folders: LAYOUT, list: { ...LAYOUT, required: true }, reader: LAYOUT },
    props: { foldersLabel: true, listLabel: true, readerLabel: true, view: true },
    presets: [
      example(
        "carpetas-lista-y-mensaje",
        "Carpetas, lista y mensaje",
        el("MailLayout", {}, undefined, {
          folders: [
            el("NavList", { label: "Folders" }, [
              el("NavLink", { href: "#", icon: "inbox", active: true }, "Inbox"),
              el("NavLink", { href: "#", icon: "paper-airplane" }, "Sent"),
            ]),
          ],
          list: [conversations()],
          reader: [
            el("Prose", {}, [
              el("Heading", { level: 2 }, "Release notes for review"),
              el("Paragraph", {}, "The draft is ready. Can you read it before noon?"),
            ]),
          ],
        }),
      ),
    ],
    render: ({ props, slot, has }) =>
      h(
        "div",
        {
          class: "z-mail-layout",
          "data-view": oneOf(props.view, ["list", "reader"], "list"),
          "data-folders": has("folders") ? "" : undefined,
        },
        h(
          "div",
          { class: "z-mail-layout__grid" },
          bringsNav(slot("folders"))
            ? zone("z-mail-layout__folders", slot("folders"))
            : zone("z-mail-layout__folders", slot("folders"), { "aria-label": s(props.foldersLabel) ?? "Folders" }, "nav"),
          h("section", { class: "z-mail-layout__list z-liquid", "aria-label": s(props.listLabel) ?? "Messages" }, ...slot("list")),
          h("section", { class: "z-mail-layout__reader z-solid", "aria-label": s(props.readerLabel) ?? "Message" }, ...slot("reader")),
        ),
      ),
  },
  {
    ...PAGE,
    type: "KanbanLayout",
    icon: "view-columns",
    children: LAYOUT,
    slots: { title: TITLE, description: PHRASING, actions: ACTIONS, filters: FLOW },
    props: {},
    a11y: needsTitle,
    render: ({ children, slot }) =>
      h(
        "div",
        { class: "z-kanban-layout" },
        h(
          "header",
          { class: "z-kanban-layout__header" },
          h(
            "div",
            { class: "z-kanban-layout__titles" },
            h("h1", { class: "z-kanban-layout__title" }, ...slot("title")),
            zone("z-kanban-layout__description", slot("description"), {}, "p"),
          ),
          zone("z-kanban-layout__actions", slot("actions")),
        ),
        zone("z-kanban-layout__filters", slot("filters")),
        h("div", { class: "z-kanban-layout__board" }, ...children),
      ),
  },
  {
    ...PAGE,
    type: "ChatLayout",
    icon: "chat-bubble-left-right",
    markup: true,
    children: LAYOUT,
    slots: { list: LAYOUT, details: LAYOUT },
    props: {
      view: enumOf(["list", "conversation", "details"], "conversation", "Qué se ve al empezar si solo cabe uno."),
      detailsOpen: true,
      labels: textsOf(CHAT),
    },
    presets: [
      example(
        "lista-conversacion-y-detalles",
        "Lista, conversación y detalles",
        el(
          "ChatLayout",
          { detailsOpen: true },
          [
            el("MessageList", {
              currentUserId: "me",
              timeZone: "UTC",
              messages: [
                { id: "m1", authorId: "ana", author: { name: "Ana Ruiz" }, createdAt: "2026-01-15T09:20:00Z", text: "The draft is ready." },
                { id: "m2", authorId: "me", createdAt: "2026-01-15T09:24:00Z", text: "Reading it now." },
              ],
            }),
            el("Composer"),
          ],
          { list: [conversations()], details: [el("Paragraph", {}, "Ana Ruiz, product design.")] },
        ),
      ),
    ],
    render: ({ props, children, slot }) => {
      const labels = labelsOf(CHAT, props.labels);
      const details = props.detailsOpen === true ? slot("details") : [];
      return h(
        "div",
        {
          class: "z-chat-layout",
          "data-view": oneOf(props.view, ["list", "conversation", "details"], "conversation"),
          "data-details": details.length ? "true" : undefined,
        },
        zone("z-chat-layout__list", slot("list"), { "aria-label": labels.list }, "section"),
        h("section", { class: "z-chat-layout__main", "aria-label": labels.conversation }, ...children),
        zone("z-chat-layout__details", details, { "aria-label": labels.details }, "aside"),
      );
    },
  },
  {
    ...PAGE,
    type: "AppBar",
    icon: "minus",
    children: LAYOUT,
    slots: { title: TITLE, subtitle: PHRASING, leading: ACTIONS, actions: ACTIONS },
    props: {
      size: true,
      collapseOnScroll: true,
      collapseDistance: true,
      sticky: true,
      surface: true,
      headingLevel: enumOf([1, 2], 1, "Nivel del título. 1 en la página principal."),
    },
    a11y: [{ rule: "required-text", slot: "title", message: "la barra necesita título" }],
    render: ({ props, children, slot }) => {
      const size = oneOf(props.size, ["small", "medium", "large"], "small");
      const surface = oneOf(props.surface, ["glass", "plain"], "glass");
      const big = size !== "small";
      const distance = typeof props.collapseDistance === "number" && props.collapseDistance > 0 ? props.collapseDistance : 96;
      const collapses = big && props.collapseOnScroll === true;
      const title = h(`h${oneOf(props.headingLevel, [1, 2], 1)}`, { class: "z-appbar__title" }, ...slot("title"));
      return h(
        "header",
        {
          class: surface === "glass" ? "z-appbar z-liquid" : "z-appbar",
          "data-size": size,
          "data-surface": surface,
          "data-sticky": props.sticky === false ? undefined : "",
          ...(collapses
            ? { "data-collapse": "", "data-collapse-distance": String(distance), s: { "--z-appbar-distance": `${distance}px` } }
            : {}),
        },
        h(
          "div",
          { class: "z-appbar__row" },
          zone("z-appbar__leading", slot("leading")),
          big ? h("span", { class: "z-appbar__compact-title", "aria-hidden": "true" }, ...slot("title")) : title,
          zone("z-appbar__actions", slot("actions")),
        ),
        big ? h("div", { class: "z-appbar__headline" }, title, zone("z-appbar__subtitle", slot("subtitle"), {}, "p")) : null,
        zone("z-appbar__extra", children),
      );
    },
  },
  {
    ...PAGE,
    type: "Navbar",
    icon: "bars-3",
    slots: { brand: FLOW, actions: ACTIONS },
    props: { items: MENU_ITEMS, variant: true, position: true, label: true, menuLabel: true, closeLabel: true, id: ANCHOR },
    toProps: (props, id) => ({ ...props, items: menuItems(props.items), id: anchorOf(props.id, id) }),
    render: ({ props, slot, id: node }) => {
      const id = anchorOf(props.id, node);
      const menu = `${id}-menu`;
      const title = s(props.menuLabel) ?? "Menu";
      return h(
        "header",
        {
          class: "z-navbar",
          "data-variant": oneOf(props.variant, ["floating", "dock", "bar"], "floating"),
          "data-position": oneOf(props.position, ["sticky", "fixed", "static"], "sticky"),
          "data-collapsed": "",
        },
        h(
          "div",
          { class: "z-navbar__inner" },
          h(
            "div",
            { class: "z-navbar__bar z-navbar__main" },
            zone("z-navbar__brand", slot("brand")),
            h(
              "nav",
              { class: "z-navbar__nav", "aria-label": s(props.label) ?? "Primary" },
              h(
                "button",
                { type: "button", class: "z-navbar__toggle", "aria-expanded": "false", "aria-controls": menu, popovertarget: menu },
                zicon("bars-3", 18),
                h("span", { class: "z-navbar__toggle-label" }, title),
              ),
              h(
                "div",
                { id: menu, class: "z-navbar__menu", popover: "auto" },
                h(
                  "div",
                  { class: "z-navbar__drawer-head" },
                  h("span", { class: "z-navbar__drawer-title" }, title),
                  h(
                    "button",
                    {
                      type: "button",
                      class: "z-navbar__close",
                      popovertarget: menu,
                      popovertargetaction: "hide",
                      "aria-label": s(props.closeLabel) ?? "Close menu",
                    },
                    zicon("x-mark", 18),
                  ),
                ),
                navMenu(props.items, `${id}-nav`, { orientation: "vertical", embedded: true }),
              ),
            ),
          ),
          zone("z-navbar__bar z-navbar__actions", slot("actions")),
        ),
      );
    },
  },
  {
    type: "NavigationMenu",
    package: "zout",
    icon: "bars-3-bottom-left",
    wasPreset: true,
    categories: ["flow", "sectioning"],
    required: ["items"],
    props: { items: MENU_ITEMS, label: true, orientation: true, id: ANCHOR },
    toProps: (props, id) => ({ ...props, items: menuItems(props.items), id: anchorOf(props.id, id) }),
    render: ({ props, id }) =>
      navMenu(props.items, anchorOf(props.id, id), {
        label: s(props.label) ?? "Main",
        orientation: oneOf(props.orientation, ["horizontal", "vertical"], "horizontal"),
      }),
  },
  {
    type: "BottomNavigation",
    package: "zout",
    icon: "arrow-down-tray",
    wasPreset: true,
    // La que se pulsa pasa a ser la actual, y en una página no hay quien lo guarde.
    markup: true,
    categories: ["flow", "sectioning"],
    required: ["items"],
    props: {
      items: listOf(
        {
          value: text("Identificador."),
          label: text("Texto."),
          icon: icon(),
          href: link("Destino. Sin él, un botón."),
          badge: { type: ["string", "number"], "x-control": "text", description: "Cifra o aviso corto." },
          badgeLabel: text("Lo que se lee de ese aviso: «3 sin leer»."),
        },
        ["value", "label", "icon"],
        "Destinos, de tres a cinco.",
      ),
      value: text("Identificador del actual."),
      labels: true,
      variant: true,
      position: true,
      label: true,
    },
    render: ({ props }) =>
      h(
        "nav",
        {
          class: "z-bottomnav",
          "aria-label": s(props.label) ?? "Primary",
          "data-labels": oneOf(props.labels, ["always", "active", "none"], "always"),
          "data-variant": oneOf(props.variant, ["floating", "bar"], "floating"),
          "data-position": oneOf(props.position, ["fixed", "static"], "fixed"),
        },
        h(
          "ul",
          { class: "z-bottomnav__list" },
          ...rows(props.items).map((item) => {
            const href = safeUrl(item.href);
            const badge = count(item.badge);
            return h(
              "li",
              null,
              h(
                href ? "a" : "button",
                {
                  type: href ? undefined : "button",
                  class: "z-bottomnav__item",
                  href,
                  "data-value": s(item.value),
                  "aria-current": s(item.value) !== undefined && item.value === props.value ? "page" : undefined,
                },
                h(
                  "span",
                  { class: "z-bottomnav__icon" },
                  zicon(s(item.icon) ?? "star", 22),
                  badge ? h("span", { class: "z-bottomnav__badge", "aria-hidden": s(item.badgeLabel) ? "true" : undefined }, badge) : null,
                ),
                h("span", { class: "z-bottomnav__label" }, s(item.label) ?? ""),
                s(item.badgeLabel) ? h("span", { class: "z-sr-only" }, `, ${item.badgeLabel}`) : null,
              ),
            );
          }),
        ),
      ),
  },
  {
    ...PAGE,
    type: "SiteFooter",
    icon: "bars-3-center-left",
    children: LAYOUT,
    slots: { brand: FLOW, tagline: PHRASING, legal: PHRASING },
    props: {
      columns: listOf(
        { title: text("Título de la columna."), links: listOf(FOOTER_LINK, ["label", "href"], "Enlaces.") },
        ["title", "links"],
        "Columnas de enlaces.",
      ),
      social: listOf(
        { label: text("Nombre: es lo que se lee."), href: link(), icon: icon() },
        ["label", "href", "icon"],
        "Redes y contacto, con su icono.",
      ),
      bottomLinks: listOf(FOOTER_LINK, ["label", "href"], "Enlaces junto al aviso legal."),
      variant: true,
      surface: true,
      label: true,
    },
    // El componente recorre los enlaces de cada columna: una sin ellos no puede romper la página.
    toProps: (props) => ({
      ...props,
      ...(props.columns ? { columns: rows(props.columns).map((x) => ({ ...x, title: s(x.title) ?? "", links: rows(x.links) })) } : {}),
    }),
    render: ({ props, children, slot, has }) => {
      const surface = oneOf(props.surface, ["glass", "solid", "plain"], "glass");
      const columns = rows(props.columns);
      const social = rows(props.social);
      const bottom = rows(props.bottomLinks);
      return h(
        "footer",
        {
          class: surface === "glass" ? "z-sitefooter z-liquid" : "z-sitefooter",
          "data-variant": oneOf(props.variant, ["columns", "centered", "minimal"], "columns"),
          "data-surface": surface,
        },
        h(
          "div",
          { class: "z-sitefooter__top" },
          has("brand") || has("tagline") || children.length || social.length
            ? h(
                "div",
                { class: "z-sitefooter__brand" },
                zone("z-sitefooter__logo", slot("brand")),
                zone("z-sitefooter__tagline", slot("tagline"), {}, "p"),
                ...children,
                social.length
                  ? h(
                      "ul",
                      { class: "z-sitefooter__social" },
                      ...social.map((x) =>
                        h(
                          "li",
                          null,
                          h(
                            "a",
                            { class: "z-sitefooter__social-link", href: safeUrl(x.href), "aria-label": s(x.label), title: s(x.label) },
                            zicon(s(x.icon) ?? "link", 18),
                          ),
                        ),
                      ),
                    )
                  : null,
              )
            : null,
          columns.length
            ? h(
                "nav",
                { class: "z-sitefooter__nav", "aria-label": s(props.label) ?? "Footer" },
                ...columns.map((column, i) => {
                  const title = s(column.title) ?? "";
                  const id = `z-sitefooter-${i}-${title.replace(/\W+/g, "-").toLowerCase()}`;
                  return h(
                    "div",
                    { class: "z-sitefooter__column" },
                    h("p", { class: "z-sitefooter__title", id }, title),
                    h("ul", { "aria-labelledby": id }, ...rows(column.links).map(footerLink)),
                  );
                }),
              )
            : null,
        ),
        has("legal") || bottom.length
          ? h(
              "div",
              { class: "z-sitefooter__bottom" },
              zone("z-sitefooter__legal", slot("legal"), {}, "p"),
              bottom.length ? h("ul", { class: "z-sitefooter__bottom-links" }, ...bottom.map(footerLink)) : null,
            )
          : null,
      );
    },
  },
  {
    type: "SkipLink",
    package: "zout",
    icon: "forward",
    wasPreset: true,
    categories: BLOCK,
    children: { ...PHRASING, rejects: ["interactive"] },
    props: { target: { ...ANCHOR, default: "main", description: "Ancla del contenido al que salta." } },
    render: ({ props, children }) =>
      h("a", { class: "z-skiplink", href: `#${anchorOf(props.target, "main")}` }, ...(children.length ? children : ["Skip to content"])),
  },
];
