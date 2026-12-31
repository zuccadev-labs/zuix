// Navegación, tarjetas, precios y formularios como bloques: el mismo marcado con y sin los componentes de React.
import "./helpers/dom.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { React, renderToStaticMarkup } from "./helpers/react.mjs";
import { type Catalog, type ElementNode, type PageDocument, type PageNode, toHTML, validateDocument } from "../../zui/src/editor/index.ts";
import { toReact } from "../../zui/src/editor/react.ts";

const catalog = JSON.parse(readFileSync(new URL("../../zui/editor/catalog.json", import.meta.url), "utf8")) as Catalog;
const components = (await import("../../zui/src/index.ts")) as unknown as Record<string, unknown>;
const doc = (...body: PageNode[]): PageDocument => ({ format: "zuix.page", schemaVersion: 1, body });
let n = 0;
const text = (value: string): PageNode => ({ id: `t${n++}`, type: "#text", text: value });
const el = (type: string, props: ElementNode["props"] = {}, children: PageNode[] = [], slots?: ElementNode["slots"]): ElementNode => ({
  id: `n${n++}`,
  type,
  props,
  ...(children.length ? { children } : {}),
  ...(slots ? { slots } : {}),
});
const mount = (html: string) => {
  const host = document.createElement("div");
  host.innerHTML = html;
  return host;
};
const react = (page: PageDocument, withComponents = true) =>
  renderToStaticMarkup(React.createElement(React.Fragment, null, toReact(page, { catalog, ...(withComponents ? { components } : {}) })));
/** Las tres salidas de una página que valida. */
const outputs = (...body: PageNode[]) => {
  const page = doc(...body);
  assert.deepEqual(validateDocument(page, catalog).errors, []);
  return [toHTML(page), react(page, false), react(page)].map(mount);
};
const one = (host: Element, selector: string) => {
  const found = host.querySelector(selector);
  assert.ok(found, selector);
  return found;
};

describe("formularios", () => {
  test("el control toma de su campo la etiqueta, lo obligatorio y el error", () => {
    const field = el("Field", { required: true }, [el("Input", { type: "email", name: "email" })], {
      label: [text("Email")],
      hint: [text("Work address")],
      error: [text("Not valid")],
    });
    for (const host of outputs(field)) {
      const input = one(host, "input");
      assert.equal(one(host, "label").getAttribute("for"), input.id);
      assert.ok(input.hasAttribute("required"));
      assert.equal(input.getAttribute("aria-invalid"), "true");
      const described = (input.getAttribute("aria-describedby") ?? "").split(" ").map((id) => one(host, `[id="${id}"]`).textContent);
      assert.deepEqual(described, ["Not valid", "Work address"]);
    }
  });

  test("un grupo de opciones marca la suya, y dos sin valor no se confunden", () => {
    const group = el("RadioGroup", { name: "plan", defaultValue: "b", ariaLabel: "Plan" }, [
      el("Radio", { value: "a" }, [text("A")]),
      el("Radio", { value: "b" }, [text("B")]),
      el("Radio", {}, [text("C")]),
      el("Radio", {}, [text("D")]),
    ]);
    for (const host of outputs(group)) {
      const dots = [...host.querySelectorAll('[role="radio"]')];
      assert.deepEqual(
        dots.map((dot) => dot.getAttribute("aria-checked")),
        ["false", "true", "false", "false"],
      );
      assert.equal(new Set(dots.map((dot) => dot.getAttribute("value"))).size, 4);
    }
  });

  test("un valor inicial se puede cambiar: React no lo deja fijo", () => {
    const options = [
      { label: "One", value: "1" },
      { label: "Two", value: "2" },
    ];
    const outs = outputs(
      el("Input", { ariaLabel: "Name", defaultValue: "Ada" }),
      el("Textarea", { ariaLabel: "Notes", defaultValue: "Hi" }),
      el("NativeSelect", { ariaLabel: "Size", defaultValue: "2", options }),
      el("Checkbox", { name: "ok", defaultChecked: true }, [text("Accept")]),
    );
    for (const host of outs) {
      assert.equal(one(host, ".z-input input").getAttribute("value"), "Ada");
      assert.equal(one(host, "textarea").textContent, "Hi");
      assert.equal(one(host, "option[selected]").textContent, "Two");
      assert.equal(one(host, '[role="checkbox"]').getAttribute("aria-checked"), "true");
    }
  });
});

describe("navegación", () => {
  test("los pasos con contenido enseñan el actual; sin él, son una lista", () => {
    const step = (label: string, body?: string) =>
      el("StepperStep", {}, body ? [el("Paragraph", {}, [text(body)])] : [], { label: [text(label)] });
    for (const host of outputs(el("Stepper", { current: 1 }, [step("One", "First"), step("Two", "Second")]))) {
      assert.deepEqual(
        [...host.querySelectorAll<HTMLElement>(".z-stepper__panel")].map((panel) => panel.hidden),
        [true, false],
      );
      for (const panel of host.querySelectorAll(".z-stepper__panel")) one(host, `[id="${panel.getAttribute("aria-labelledby")}"]`);
      assert.equal(one(host, '[data-step="next"]').textContent, "Finish");
    }
    for (const host of outputs(el("Stepper", {}, [step("One"), step("Two")]))) {
      assert.equal(host.querySelectorAll("ol > li").length, 2);
      assert.equal(host.querySelector(".z-stepper__panel"), null);
    }
  });

  test("el botón de un menú dice qué abre", () => {
    const menu = el("Menu", { items: [{ label: "Edit" }, { type: "separator" }, { label: "Delete", danger: true }] }, [], {
      trigger: [el("Button", {}, [text("Actions")])],
    });
    const [html, markup, own] = outputs(menu);
    for (const host of [html, markup] as Element[]) {
      assert.equal(one(host, one(host, "button").getAttribute("data-z-open") ?? "").getAttribute("role"), "menu");
      assert.equal(host.querySelectorAll('[role="menuitem"]').length, 2);
    }
    assert.equal(one(own as Element, "button").getAttribute("aria-haspopup"), "menu");
  });

  test("la paginación enlaza cada página sin pasarse de los extremos", () => {
    for (const host of outputs(el("Pagination", { page: 99, pageCount: 4, getHref: "?page={page}" }))) {
      assert.equal(one(host, '[aria-current="page"]').getAttribute("href"), "?page=4");
      assert.equal(one(host, '[aria-label="Next page"]').getAttribute("aria-disabled"), "true");
    }
  });
});

describe("tarjetas y precios", () => {
  test("un precio con moneda o idioma imposibles enseña la cifra", () => {
    const card = (price: Record<string, string | number>) => el("PricingCard", { price }, [], { name: [text("Pro")] });
    const amount = (price: Record<string, string | number>) =>
      one(mount(toHTML(doc(card(price)))), ".z-pricing-card__amount").textContent?.trim();
    assert.equal(amount({ amount: 29, currency: "USD" }), "$29");
    assert.equal(amount({ amount: 29, currency: "" }), "29");
    assert.match(amount({ amount: 29, currency: "USD", locale: "not a locale" }) ?? "", /29$/);
  });
});

test("un ejemplo antiguo sin bloques conserva su marcado", () => {
  let seen = 0;
  for (const block of catalog.blocks.filter((b) => b.html === "template"))
    for (const preset of block.presets.filter((p) => !p.node)) {
      const old: ElementNode = { id: "old", type: block.type, preset: preset.id };
      const page = doc(block.parents ? { id: "wrap", type: block.parents[0] as string, children: [old] } : old);
      assert.deepEqual(validateDocument(page, catalog).errors, [], `${block.type}/${preset.id}`);
      assert.ok(mount(toHTML(page, { catalog })).firstElementChild, `${block.type}/${preset.id}`);
      assert.ok(mount(react(page)).firstElementChild, `${block.type}/${preset.id}`);
      seen++;
    }
  assert.ok(seen > 10);
});

test("texto y direcciones ajenos no salen como marcado ni como código", () => {
  const evil = '"><img src=x onerror=alert(1)>';
  const url = "javascript:alert(1)";
  const html = toHTML(
    doc(
      el("Breadcrumb", { label: evil, items: [{ label: evil, href: url }, { label: evil }] }),
      el("Menu", { label: evil, items: [{ label: evil, href: url, shortcut: evil }] }, [], { trigger: [el("Button", {}, [text(evil)])] }),
      el("NavList", { label: evil }, [el("NavLink", { href: url }, [text(evil)])]),
      el("Pagination", { pageCount: 2, getHref: "javascript:alert({page})" }),
      el("CategoryTile", { href: url, icon: evil }, [], { title: [text(evil)] }),
      el("ProductCard", { href: url, image: { src: url, alt: evil }, price: { amount: 1, currency: evil } }, [], { title: [text(evil)] }),
      el("PricingCard", { price: { amount: 1, currency: "USD", period: evil }, features: [{ label: evil }] }, [], { name: [text(evil)] }),
      el("Form", { action: url, ariaLabel: evil }, [
        el("Field", { validate: { valueMissing: evil } }, [el("Input", { type: evil, name: evil, defaultValue: evil, pattern: evil })]),
        el("Textarea", { ariaLabel: evil, defaultValue: `</textarea>${evil}` }),
        el("Select", { ariaLabel: evil, name: evil, options: [{ label: evil, value: evil }] }),
      ]),
    ),
  );
  assert.doesNotMatch(html, /javascript:/i);
  assert.doesNotMatch(html, /<img src=x/);
  assert.equal(mount(html).querySelectorAll("[onerror]").length, 0);
});
