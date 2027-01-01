// Botones agrupados y lo que se abre, como bloques: el mismo marcado con el conector que con el componente de React.
import "./helpers/dom.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { canonical } from "./helpers/markup.ts";
import { React, renderToStaticMarkup } from "./helpers/react.mjs";
import { type Catalog, type ElementNode, type PageDocument, type PageNode, toHTML, validateDocument } from "../../zui/src/editor/index.ts";
import { toReact } from "../../zui/src/editor/react.ts";

const catalog = JSON.parse(readFileSync(new URL("../../zui/editor/catalog.json", import.meta.url), "utf8")) as Catalog;
const components = {
  ...(await import("../../zui/src/index.ts")),
  ...(await import("../../zicon/src/index.ts")),
} as unknown as Record<string, unknown>;

let n = 0;
type Kids = PageNode[] | string;
const list = (kids: Kids): PageNode[] => (typeof kids === "string" ? [{ id: `t${n++}`, type: "#text", text: kids }] : kids);
const el = (type: string, props: ElementNode["props"] = {}, children: Kids = [], slots: Record<string, Kids> = {}): ElementNode => ({
  id: `n${n++}`,
  type,
  props,
  children: list(children),
  slots: Object.fromEntries(Object.entries(slots).map(([name, kids]) => [name, list(kids)])),
});
const valid = (...body: PageNode[]): PageDocument => {
  const page: PageDocument = { format: "zuix.page", schemaVersion: 1, body };
  assert.deepEqual(validateDocument(page, catalog).errors, []);
  return page;
};
const react = (page: PageDocument, own = true) =>
  renderToStaticMarkup(React.createElement(React.Fragment, null, toReact(page, { catalog, ...(own ? { components } : {}) })));
const mount = (html: string) => {
  const host = document.createElement("div");
  host.innerHTML = html;
  return host;
};

const button = (label: string) => el("Button", {}, label);
const format = [
  { icon: "bold", ariaLabel: "Bold", value: "bold", on: true },
  { icon: "italic", ariaLabel: "Italic", on: true },
  { label: "Code", disabled: true },
];
const views = [
  { label: "List", icon: "list-bullet" },
  { label: "Grid", value: "grid" },
  { icon: "home", ariaLabel: "Home", disabled: true },
];

const same: ElementNode[] = [
  el("ButtonGroup", { label: "Actions" }, [button("Edit"), button("Share")]),
  el("ButtonGroup", { label: "View", connected: true, orientation: "vertical" }, [el("Toggle", {}, "List")]),
  el("ButtonGroup", { label: "Actions", attached: false }, [button("Edit")]),
  el("CopyButton", { value: "abc", label: "Copy key" }),
  el("CopyButton", { value: "abc", variant: "outline", size: "lg" }, "Copy"),
  el("Fab", { icon: "plus", label: "New", size: "lg", variant: "surface", position: "top-start" }),
  el("Fab", { icon: "plus", label: "New", extended: true }),
  el("SegmentedControl", { label: "View", items: views, defaultValue: "grid", fullWidth: true }),
  el("SegmentedControl", { label: "View", items: views, orientation: "vertical", variant: "underline", size: "sm" }),
  el("SegmentedControl", { label: "View", items: views, disabled: true }),
  el("Swap", { effect: "flip", active: true }, [], { off: [el("Icon", { name: "sun" })], on: [el("Icon", { name: "moon" })] }),
  el("Toggle", { icon: "star", label: "Favourite", defaultPressed: true }),
  el("Toggle", { icon: "star", variant: "ghost", size: "sm", disabled: true }, "Favourite"),
  el("ToggleGroup", { label: "Format", type: "multiple", items: format }),
  el("ToggleGroup", { label: "Format", items: format, attached: false, required: true, orientation: "vertical" }),
  el("ToggleGroup", { label: "Format", items: format, disabled: true }),
  el("Toolbar", { label: "Tools", variant: "plain", size: "sm" }, [
    el("ToggleGroup", { label: "Format", items: format }),
    el("Divider", { orientation: "vertical" }),
    el("IconButton", { icon: "share", label: "Share" }),
  ]),
];

describe("sale igual que su componente", () => {
  for (const [i, node] of same.entries())
    test(`${node.type} (${i})`, () => {
      const page = valid(node);
      const component = canonical(react(page));
      assert.equal(canonical(toHTML(page)), component);
      assert.equal(canonical(react(page, false)), component);
    });
});

test("un botón con menú dice cuál abre, y sus entradas llegan al componente", () => {
  const items = [{ label: "Draft" }, { type: "separator" }, { label: "Site", href: "javascript:alert(1)" }];
  const page = valid(el("SplitButton", { items }, "Publish"), el("FabMenu", { icon: "plus", label: "Create", items }));
  for (const host of [toHTML(page), react(page, false)].map(mount)) {
    const openers = [...host.querySelectorAll("[data-z-open]")];
    assert.equal(openers.length, 2);
    for (const opener of openers) {
      const menu = host.querySelector(opener.getAttribute("data-z-open") ?? "");
      assert.equal(menu?.getAttribute("role"), "menu");
      assert.equal(menu?.querySelectorAll("button[role=menuitem]").length, 2);
    }
    assert.equal(host.querySelector("[href]"), null);
  }
  const own = mount(react(page));
  assert.equal(own.querySelector(".z-split-button__main")?.textContent, "Publish");
  assert.equal(own.querySelectorAll('[aria-haspopup="menu"]').length, 2);
});

test("una descarga no abre una dirección que ejecute código", () => {
  const file = (href: string) => mount(toHTML(valid(el("DownloadTrigger", { href, fileName: "a.pdf" }, "Get"))));
  assert.equal(file("/a.pdf").querySelector("button")?.getAttribute("data-href"), "/a.pdf");
  assert.equal(file("javascript:alert(1)").querySelector("[data-href]"), null);
});

const contract = JSON.parse(readFileSync(new URL("../../zui/html.json", import.meta.url), "utf8")) as {
  components: Record<string, { examples: { html: string }[] }>;
};
/** Una capa sin los ids ni sus botones del pie, que en una página son bloques Button. */
const layer = (html: string, selector: string) => {
  const found = mount(html).querySelector(selector);
  assert.ok(found, selector);
  for (const footer of found.querySelectorAll("footer")) footer.replaceChildren();
  return canonical(found.outerHTML.replace(/>\s+|\s+</g, (gap) => gap.trim()));
};

describe("lo que se abre", () => {
  const trigger = () => [button("Open")];
  const cases: [string, string, ElementNode][] = [
    [
      "Modal",
      "dialog",
      el("Modal", {}, "Your content.", {
        trigger: trigger(),
        title: "Edit profile",
        description: "Changes apply to your whole workspace.",
        footer: [button("Save")],
      }),
    ],
    [
      "Drawer",
      "dialog",
      el("Drawer", {}, "Your content.", {
        trigger: trigger(),
        title: "Filters",
        description: "Narrow the list of projects.",
        footer: [button("Apply")],
      }),
    ],
    ["Popover", "[popover]", el("Popover", { label: "Usage" }, "412 GB of 512 GB used.", { trigger: trigger() })],
    [
      "Popconfirm",
      "[popover]",
      el("Popconfirm", { intent: "danger", confirmLabel: "Delete" }, [], {
        trigger: trigger(),
        title: "Delete this row?",
        description: "Its history goes with it.",
      }),
    ],
    ["Toggletip", "[popover]", el("Toggletip", { label: "More" }, "Free on orders over $50. Orders placed before 2pm ship the same day.")],
  ];
  for (const [type, selector, node] of cases)
    test(`${type} da la capa del contrato`, () => {
      const html = toHTML(valid(node));
      assert.equal(layer(html, selector), layer(contract.components[type]?.examples[0]?.html ?? "", selector));
    });

  test("cada botón abre lo suyo, y los del pie lo cierran", () => {
    const page = valid(
      ...cases.map(([, , node]) => node),
      el("HoverCard", {}, [button("Inside")], { trigger: [el("Link", { href: "/ana" }, "Ana")] }),
      el("ContextMenu", { items: [{ label: "Edit" }] }, [el("Card", {}, [button("Inside")])]),
    );
    for (const host of [toHTML(page), react(page, false)].map(mount)) {
      const openers = [...host.querySelectorAll("[data-z-open], [data-z-toggletip], [data-z-hovercard], [data-z-context]")];
      assert.equal(openers.length, 7);
      const ids = openers.map((opener) => [...opener.attributes].find((a) => /^#/.test(a.value))?.value ?? "");
      assert.equal(new Set(ids).size, 7);
      for (const id of ids) assert.ok(host.querySelector(id), id);
      assert.equal(host.querySelectorAll("footer > button[data-z-close]").length, 2);
    }
    // Con los componentes, lo que mueve la aplicación sale como marcado y lo demás con su componente.
    const own = mount(react(page));
    assert.equal(own.querySelectorAll("dialog.z-modal, dialog.z-drawer").length, 2);
    assert.equal(own.querySelectorAll("button").length > 0, true);
  });

  test("una ayuda acompaña a su botón", () => {
    const page = valid(
      el("Tooltip", { content: '"Copy"', side: "right", align: "end" }, [el("IconButton", { icon: "link", label: "Link" })]),
    );
    for (const html of [toHTML(page), react(page, false)]) {
      const host = mount(html).querySelector("button");
      assert.equal(host?.getAttribute("data-z-tooltip"), '"Copy"');
      assert.equal(host?.getAttribute("data-z-placement"), "right");
    }
    assert.ok(mount(react(page)).querySelector("button[aria-label=Link]"));
  });
});
