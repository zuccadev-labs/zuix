// Layouts y armazones como bloques: cada zona sale igual con el conector que con el componente de React.
import "./helpers/dom.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { React, renderToStaticMarkup } from "./helpers/react.mjs";
import { type Catalog, type ElementNode, type PageDocument, type PageNode, toHTML, validateDocument } from "../../zui/src/editor/index.ts";
import { toReact } from "../../zui/src/editor/react.ts";

const catalog = JSON.parse(readFileSync(new URL("../../zui/editor/catalog.json", import.meta.url), "utf8")) as Catalog;
const zout = (await import("../../zout/src/index.ts")) as unknown as Record<string, unknown>;
const components = {
  ...(await import("../../zui/src/index.ts")),
  ...zout,
  ...(await import("../../zicon/src/index.ts")),
} as unknown as Record<string, unknown>;
type Any = React.ComponentType<Record<string, unknown>>;
const of = (name: string) => components[name] as Any;

let n = 0;
const text = (value: string): PageNode => ({ id: `t${n++}`, type: "#text", text: value });
type Kids = PageNode[] | string;
const list = (kids: Kids) => (typeof kids === "string" ? [text(kids)] : kids);
const el = (type: string, props: ElementNode["props"] = {}, children: Kids = [], slots: Record<string, Kids> = {}): ElementNode => ({
  id: `n${n++}`,
  type,
  props,
  children: list(children),
  slots: Object.fromEntries(Object.entries(slots).map(([name, kids]) => [name, list(kids)])),
});
const p = (value: string) => el("Paragraph", {}, value);
const button = (label: string) => el("Button", {}, label);
const doc = (...body: PageNode[]): PageDocument => ({ format: "zuix.page", schemaVersion: 1, body });
const render = (node: React.ReactNode) => renderToStaticMarkup(React.createElement(React.Fragment, null, node));

/** El marcado sin los ids que cada vía pone a su manera, con los atributos en orden y los iconos por su nombre. */
const canonical = (html: string) => {
  const host = document.createElement("div");
  host.innerHTML = html;
  const walk = (node: Node): string => {
    if (node.nodeType === 3) return node.textContent ?? "";
    if (node.nodeType !== 1) return "";
    const e = node as Element;
    const icon = e.localName === "z-icon" || e.getAttribute("data-icon");
    if (icon) return `<icon ${e.getAttribute("name") ?? icon} ${e.getAttribute("size") ?? e.getAttribute("width")}>`;
    const attrs = [...e.attributes]
      .filter((a) => !/^(id|for|popovertarget|aria-(controls|labelledby|describedby)|data-reactroot)$/i.test(a.name))
      .map((a) => `${a.name.toLowerCase()}=${a.name === "style" ? a.value.replace(/\s|;$/g, "") : a.value}`)
      .sort();
    return `<${e.localName} ${attrs.join(" ")}>${[...e.childNodes].map(walk).join("")}</>`;
  };
  return [...host.childNodes].map(walk).join("");
};
const valid = (node: ElementNode) => {
  assert.deepEqual(validateDocument(doc(node), catalog).errors, []);
  return doc(node);
};

const items = [
  { label: "Home", href: "/", current: true },
  {
    label: "Products",
    links: [
      { label: "Analytics", href: "/a", icon: "chart-bar", description: "Events." },
      { label: "Reports", href: "/r", current: true },
      { label: "Alerts", href: "/l" },
      { label: "Exports", href: "/e" },
    ],
  },
];
const full: ElementNode[] = [
  el("Page", { width: "lg", label: "Main" }, [p("Body")], { header: [el("PageHeader", {}, [], { title: "Overview" })] }),
  el("DashboardLayout", { navLabel: "Sections" }, [p("Body")], {
    title: "Sales",
    description: "This week",
    eyebrow: "Team",
    actions: [button("Export")],
    filters: [button("Today")],
    nav: [p("Nav")],
    aside: [p("Aside")],
  }),
  el("DashboardLayout", {}, [p("Body")], { title: "Sales" }),
  el("SettingsLayout", { nav: [{ label: "Profile", href: "#p", icon: "user", current: true }], dirty: true }, [p("Body")], {
    title: "Settings",
    description: "Yours",
    saveBar: [button("Save")],
  }),
  el(
    "DocsLayout",
    {
      toc: [
        { id: "install", label: "Install" },
        { id: "react", label: "React", level: 3 },
      ],
      previous: { label: "Intro", href: "/intro" },
      next: { label: "Tokens", href: "/tokens" },
      labels: { pager: "More pages" },
    },
    [p("Body")],
    { header: [p("Header")], sidebar: [p("Guides")] },
  ),
  el("DocsLayout", { next: { label: "Tokens", href: "/tokens" } }, [p("Body")]),
  el("AuthLayout", { variant: "split" }, [button("Sign in")], {
    title: "Welcome",
    description: "Use your account",
    brand: "Atlas",
    media: [p("Media")],
    footer: "No account?",
    legal: "Terms",
  }),
  el("ProfileLayout", {}, [p("Body")], { header: [p("Ana")], tabs: [p("Tabs")], aside: [p("Teams")] }),
  el("MailLayout", { view: "reader" }, [], { folders: [p("Inbox")], list: [p("Messages")], reader: [p("Hello")] }),
  el("MailLayout", {}, [], {
    folders: [el("NavList", { label: "Folders" }, [el("NavLink", { href: "#" }, "Inbox")])],
    list: [p("Messages")],
  }),
  el("KanbanLayout", {}, [p("Board")], { title: "Sprint", description: "12", actions: [button("Add")], filters: [button("Mine")] }),
  el("AppBar", { size: "large", collapseOnScroll: true, collapseDistance: 80 }, [p("Extra")], {
    title: "Inbox",
    subtitle: "12 unread",
    leading: [button("Menu")],
    actions: [button("Search")],
  }),
  el("Navbar", { items, variant: "bar" }, [], { brand: "Atlas", actions: [button("Sign in")] }),
  el("NavigationMenu", { items }),
  el("NavigationMenu", { items, orientation: "vertical" }),
  el(
    "SiteFooter",
    {
      columns: [{ title: "Product", links: [{ label: "Docs", href: "/docs", external: true }] }],
      social: [{ label: "Code", href: "/code", icon: "code-bracket" }],
      bottomLinks: [{ label: "Privacy", href: "/privacy" }],
    },
    [p("Extra")],
    { brand: "Atlas", tagline: "Maps", legal: "© Atlas" },
  ),
  el("SkipLink", { target: "content" }, "Skip"),
  el("Rail", { label: "Areas" }, [el("RailItem", { icon: "home", label: "Home", active: true, badge: 3 })], {
    brand: "A",
    footer: [el("RailItem", { icon: "gear", label: "Settings" })],
  }),
  el("TitleBar", {}, [p("Center")], { brand: "Atlas", actions: [button("Go")], windowControls: [button("Close")] }),
  el("SidePanel", { padded: false }, [p("Body")], {
    title: "Details",
    subtitle: "Today",
    actions: [button("X")],
    footer: [button("Save")],
  }),
  el("SplitPane", { direction: "column", defaultSizes: [0.25, 0.75] }, [
    el("Pane", { focused: true }, [p("A")], { header: "Editor" }),
    el("Pane", {}, [p("B")]),
  ]),
  el("PaneHeader", { headingLevel: 3, focused: false }, [], {
    title: "Button.tsx",
    icon: [el("Icon", { name: "code-bracket", size: 14 })],
    subtitle: "src",
    actions: [button("Split")],
    menu: [button("More")],
  }),
  el("Float", { placement: "bottom-end", offset: "14%" }, [button("Bell")], { content: [el("Badge", {}, "3")] }),
];

describe("cada zona sale igual que en su componente", () => {
  for (const [i, node] of full.entries())
    test(`${node.type} (${i})`, () => {
      const page = valid(node);
      const component = canonical(render(toReact(page, { catalog, components })));
      assert.equal(canonical(toHTML(page)), component);
      assert.equal(canonical(render(toReact(page, { catalog }))), component);
    });
});

test("lo que mueve zout/dom sale con el marcado que React pinta en el servidor", () => {
  const h = React.createElement;
  const same = (node: ElementNode, own: React.ReactNode) => assert.equal(canonical(toHTML(valid(node))), canonical(render(own)));
  const nav = [
    { value: "home", label: "Home", icon: "home", href: "/" },
    { value: "inbox", label: "Inbox", icon: "inbox", badge: 3, badgeLabel: "3 unread" },
  ];
  same(el("BottomNavigation", { items: nav, value: "home" }), h(of("BottomNavigation"), { items: nav, value: "home" }));
  same(
    el("ChatLayout", { detailsOpen: true }, [p("Talk")], { list: [p("Chats")], details: [p("Ana")] }),
    h(of("ChatLayout"), { detailsOpen: true, list: h("p", null, "Chats"), details: h("p", null, "Ana") }, h("p", null, "Talk")),
  );
  same(
    el(
      "Sidebar",
      {},
      [
        el("SidebarSection", { icon: "folder", count: 0, grow: true, defaultOpen: false }, [p("In")], {
          title: "Work",
          actions: [button("Add")],
        }),
        el(
          "SidebarItem",
          { label: "Projects", icon: "folder", defaultOpen: true },
          [el("SidebarItem", { label: "Atlas", href: "/atlas" })],
          {
            action: [el("IconButton", { icon: "plus", label: "New" })],
          },
        ),
        el("SidebarItem", { label: "Home", icon: "home", href: "/", active: true, badge: 4 }),
        el("SidebarItem", { label: "Off", disabled: true, href: "/off" }),
      ],
      { footer: [p("Foot")] },
    ),
    h(
      of("Sidebar"),
      { footer: h("p", null, "Foot") },
      h(
        of("SidebarSection"),
        {
          title: "Work",
          icon: h(of("Icon"), { name: "folder", size: 16 }),
          count: 0,
          grow: true,
          defaultOpen: false,
          actions: h(of("Button"), null, "Add"),
        },
        h("p", null, "In"),
      ),
      h(
        of("SidebarItem"),
        { label: "Projects", icon: "folder", defaultOpen: true, action: h(of("IconButton"), { icon: "plus", label: "New" }) },
        h(of("SidebarItem"), { label: "Atlas", href: "/atlas" }),
      ),
      h(of("SidebarItem"), { label: "Home", icon: "home", href: "/", active: true, badge: 4 }),
      h(of("SidebarItem"), { label: "Off", disabled: true, href: "/off" }),
    ),
  );
});

test("el Shell pone cada zona en su sitio, no deja sitio a las vacías y no admite un ancla con código", () => {
  const html = (node: ElementNode) => {
    const host = document.createElement("div");
    host.innerHTML = toHTML(valid(node));
    return host;
  };
  const host = html(
    el("Shell", { skipLinkLabel: "Skip", sidebarWidth: 360, resizable: true, railBreakpoint: 700 }, [p("Main")], {
      titlebar: [p("Title")],
      sidebar: [p("Side")],
      header: [p("Head")],
      inspector: [p("Details")],
      rail: [p("Rail")],
    }),
  );
  const at = (selector: string) => host.querySelector(selector)?.textContent;
  assert.equal(at(".z-shell__rail"), "Rail");
  assert.equal(at(".z-shell__side"), "Side");
  assert.equal(at(".z-shell__header"), "Head");
  assert.equal(at("main > .z-shell__content"), "Main");
  assert.equal(at(".z-shell__inspector"), "Details");
  assert.equal(host.querySelector(".z-shell__skip")?.getAttribute("href"), `#${host.querySelector("main")?.id}`);
  assert.match(host.querySelector(".z-shell__side")?.getAttribute("style") ?? "", /360px/);
  assert.equal(host.querySelector(".z-shell")?.getAttribute("data-rail-breakpoint"), "700");
  assert.equal(host.querySelectorAll('[role="separator"]').length, 2);
  assert.equal(html(el("Shell", {}, [p("Main")])).querySelector("aside, .z-shell__rail, .z-shell__header, .z-shell__skip"), null);

  const evil = '"><img src=x onerror=alert(1)>';
  const page = doc(
    el("Sidebar", { id: evil }, [el("SidebarItem", { label: evil, href: "javascript:alert(1)" })]),
    el("Navbar", { items: [{ label: evil, href: "javascript:alert(1)" }], id: evil }),
    el("SiteFooter", { columns: [{ title: evil }], social: [{ label: evil, href: "javascript:alert(1)", icon: evil }] }),
    el("Float", { offset: "1px;color:red" }, [button("x")], { content: evil }),
  );
  page.body.push(el("Link", { href: " java\nscript:alert(1)" }, "x"));
  const out = document.createElement("div");
  for (const markup of [toHTML(page), render(toReact(page, { catalog, components }))]) {
    out.innerHTML = markup;
    assert.equal(out.querySelector("img, [onerror]"), null);
    assert.doesNotMatch(markup, /javascript:|color:red/);
  }
});
