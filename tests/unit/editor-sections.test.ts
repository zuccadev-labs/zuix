// Bloques que reparten contenido en secciones (Tabs, Accordion, Collapsible): cada sección lleva sus propios bloques.
import "./helpers/dom.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { React, renderToStaticMarkup } from "./helpers/react.mjs";
import { type Catalog, type ElementNode, type PageDocument, type PageNode, toHTML, validateDocument } from "../../zui/src/editor/index.ts";
import { toReact } from "../../zui/src/editor/react.ts";
import { Accordion } from "../../zui/src/components/navigation/Accordion.tsx";
import { Tabs } from "../../zui/src/components/navigation/Tabs.tsx";

const catalog = JSON.parse(readFileSync(new URL("../../zui/editor/catalog.json", import.meta.url), "utf8")) as Catalog;
const doc = (...body: ElementNode[]): PageDocument => ({ format: "zuix.page", schemaVersion: 1, body });
const text = (id: string, value: string): PageNode => ({ id, type: "#text", text: value });
const section = (type: string, slot: string, id: string, props: ElementNode["props"] = {}): ElementNode => ({
  id,
  type,
  props,
  slots: { [slot]: [text(`${id}-t`, `Title ${id}`)] },
  children: [{ id: `${id}-b`, type: "Button", children: [text(`${id}-bt`, `Go ${id}`)] }],
});
const tabs = (...kids: ElementNode[]) => doc({ id: "t", type: "Tabs", props: { label: "Plans" }, children: kids });
const accordion = (props: ElementNode["props"], ...kids: ElementNode[]) => doc({ id: "a", type: "Accordion", props, children: kids });
const mount = (html: string) => {
  const host = document.createElement("div");
  host.innerHTML = html;
  return host;
};
const states = (host: Element, selector: string) => [...host.querySelectorAll<HTMLElement>(selector)].map((el) => el.dataset.state);
const markup = (page: PageDocument, components?: Record<string, unknown>) =>
  mount(renderToStaticMarkup(React.createElement(React.Fragment, null, toReact(page, { catalog, components }))));

describe("bloques con secciones", () => {
  test("unas pestañas pintan su tira con los paneles, y cada botón nombra el suyo", () => {
    const page = tabs(section("TabPanel", "label", "one"), section("TabPanel", "label", "two", { open: true, icon: "cog" }));
    assert.deepEqual(validateDocument(page, catalog).errors, []);
    for (const host of [mount(toHTML(page)), markup(page)]) {
      assert.deepEqual(states(host, ".z-tabs__tab"), ["inactive", "active"]);
      const panels = [...host.querySelectorAll<HTMLElement>(".z-tabs__panel")];
      assert.deepEqual(
        panels.map((p) => [p.hidden, p.querySelector("button")?.textContent]),
        [
          [true, "Go one"],
          [false, "Go two"],
        ],
      );
      for (const tab of host.querySelectorAll(".z-tabs__tab"))
        assert.equal(host.querySelector(`#${tab.getAttribute("aria-controls")}`)?.getAttribute("aria-labelledby"), tab.id);
    }
    // Sin ninguna marcada, la primera.
    assert.deepEqual(states(mount(toHTML(tabs(section("TabPanel", "label", "one")))), ".z-tabs__tab"), ["active"]);
  });

  test("un acordeón respeta cuántas secciones van abiertas y el nivel de su título", () => {
    const kids = () => [section("AccordionItem", "title", "x", { open: true }), section("AccordionItem", "title", "y", { open: true })];
    const one = accordion({ headingLevel: 4 }, ...kids());
    const many = accordion({ type: "multiple" }, ...kids());
    for (const render of [
      (d: PageDocument) => mount(toHTML(d)),
      (d: PageDocument) => markup(d),
      (d: PageDocument) => markup(d, { Accordion }),
    ]) {
      assert.deepEqual(states(render(one), ".z-accordion__item"), ["open", "closed"]);
      assert.equal(render(one).querySelectorAll("h4").length, 2);
      assert.deepEqual(states(render(many), ".z-accordion__item"), ["open", "open"]);
      assert.deepEqual(
        [...render(many).querySelectorAll(".z-accordion__body button")].map((b) => b.textContent),
        ["Go x", "Go y"],
      );
    }
  });

  test("con el componente de React, las secciones son sus items", () => {
    const page = tabs(section("TabPanel", "label", "one", { disabled: true }), section("TabPanel", "label", "two", { open: true }));
    const host = markup(page, { Tabs });
    assert.deepEqual(states(host, ".z-tabs__tab"), ["inactive", "active"]);
    assert.equal(host.querySelector<HTMLButtonElement>(".z-tabs__tab")?.disabled, true);
    assert.equal(host.querySelector(".z-tabs__panel:not([hidden]) button")?.textContent, "Go two");
  });

  test("una página guardada con el nombre de un ejemplo sigue dando su contenido", () => {
    for (const [type, preset, seen] of [
      ["Tabs", "subrayado", "Overview content."],
      ["Accordion", catalog.blocks.find((b) => b.type === "Accordion")!.presets[0]!.id, "You are charged monthly."],
      ["Collapsible", "tarjeta-abierta", "Ana Ruiz"],
    ] as const) {
      const page = doc({ id: "p", type, preset }, { id: "q", type, preset });
      assert.equal(validateDocument(page, catalog).valid, true);
      const host = mount(toHTML(page, { catalog }));
      assert.match(host.textContent ?? "", new RegExp(seen));
      assert.equal(markup(page).textContent, host.textContent?.replaceAll("\n", ""));
      const ids = [...host.querySelectorAll("[id]")].map((el) => el.id).filter((id) => type !== "Collapsible" || !id.startsWith("editors"));
      assert.equal(new Set(ids).size, ids.length, `${type}: ids repetidos`);
    }
  });

  test("una sección solo va en su contenedor, y su título no admite controles", () => {
    const codes = (page: PageDocument) => validateDocument(page, catalog).errors.map((e) => e.code);
    assert.ok(codes(doc(section("AccordionItem", "title", "x"))).includes("nesting.parent"));
    assert.ok(codes(tabs(section("AccordionItem", "title", "x"))).includes("nesting.not-allowed"));
    const bad = section("AccordionItem", "title", "x");
    bad.slots = { title: [{ id: "b", type: "Button", children: [text("bt", "Go")] }] };
    assert.ok(codes(accordion({}, bad)).includes("nesting.not-allowed"));
  });

  test("el texto y los ids de una sección no salen como marcado", () => {
    const evil = `"><img src=x onerror=alert(1)>`;
    const kid = section("TabPanel", "label", evil);
    kid.slots = { label: [text("t", evil)] };
    assert.equal(mount(toHTML(tabs(kid))).querySelector("img"), null);
  });
});
