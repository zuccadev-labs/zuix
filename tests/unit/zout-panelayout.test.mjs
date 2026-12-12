// PaneLayout para un espacio de trabajo de terminales (issue #29): vecinos por el árbol, franja, panel acoplado,
// tono, panel sin cabecera, maximizar sin desmontar y soltar contenido externo, con React y sin framework.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { mount } from "./helpers/dom.mjs";
import { React, render } from "./helpers/react.mjs";

document.body.setAttribute("data-z-dom", "");
await import("../../zicon/src/all.ts");
const { neighbor, paneRects } = await import("../../zout/src/logic.ts");
const { PaneLayout } = await import("../../zout/src/layouts/PaneLayout.tsx");
const dom = await import("../../zout/src/dom/index.ts");
dom.init?.();

const h = React.createElement;
const parse = (html) => {
  const box = document.createElement("div");
  box.innerHTML = html;
  return box;
};

// a | (b / c): a a la izquierda; b arriba y c abajo a la derecha.
const TREE = {
  type: "split",
  direction: "row",
  sizes: [1, 1],
  children: [
    { type: "pane", id: "a" },
    {
      type: "split",
      direction: "column",
      sizes: [1, 3],
      children: [
        { type: "pane", id: "b" },
        { type: "pane", id: "c" },
      ],
    },
  ],
};
const info = (title, extra = {}) => ({ title, content: h("p", { "data-content": title }, title), ...extra });
const PANES = { a: info("A"), b: info("B"), c: info("C") };
const show = (props) => parse(render(PaneLayout, { layout: TREE, onLayoutChange: () => {}, panes: PANES, ...props }));
const pane = (el, id) => el.querySelector(`[data-pane-id="${id}"]`);

describe("neighbor y paneRects", () => {
  test("paneRects reparte la caja según los tamaños", () => {
    const rects = Object.fromEntries(paneRects(TREE).map(({ id, rect }) => [id, rect]));
    assert.deepEqual(rects.a, { left: 0, top: 0, width: 0.5, height: 1 });
    assert.deepEqual(rects.b, { left: 0.5, top: 0, width: 0.5, height: 0.25 });
    assert.deepEqual(rects.c, { left: 0.5, top: 0.25, width: 0.5, height: 0.75 });
  });

  test("vecinos por los cuatro lados; null en el borde", () => {
    assert.equal(neighbor(TREE, "a", "right"), "c", "a igual distancia, el que queda enfrente: el centro de c está más cerca del de a");
    assert.equal(neighbor(TREE, "b", "left"), "a");
    assert.equal(neighbor(TREE, "b", "down"), "c");
    assert.equal(neighbor(TREE, "c", "up"), "b");
    assert.equal(neighbor(TREE, "a", "left"), null);
    assert.equal(neighbor(TREE, "c", "down"), null);
  });

  test("en RTL la fila se lee al revés", () => {
    assert.equal(neighbor(TREE, "a", "left", true), "c");
    assert.equal(neighbor(TREE, "b", "right", true), "a");
  });
});

describe("PaneLayout (React)", () => {
  test("banner y dock: franja fija, contenido que desplaza y acoplado con su tirador", () => {
    const el = show({ panes: { ...PANES, a: info("A", { banner: h("b", null, "Buscar"), dock: h("i", null, "log"), dockSize: 120 }) } });
    const body = pane(el, "a").querySelector(".z-pane__body > .z-panelayout__body");
    assert.ok(body, "envoltura del cuerpo");
    assert.deepEqual(
      [...body.children].map((c) => c.className),
      ["z-panelayout__banner", "z-panelayout__content", "z-panelayout__dock"],
    );
    const dock = body.querySelector(".z-panelayout__dock");
    assert.match(dock.getAttribute("style"), /block-size:\s*120px/);
    const handle = dock.querySelector(".z-resize[data-side='top']");
    assert.ok(handle, "tirador arriba");
    assert.equal(handle.getAttribute("aria-controls"), dock.id);
    assert.equal(pane(el, "b").querySelector(".z-panelayout__body"), null, "sin banner ni dock, el contenido va directo");
  });

  test("tone y header: false", () => {
    const el = show({ panes: { ...PANES, b: info("B", { tone: "warning" }), c: info("C", { header: false }) } });
    assert.equal(pane(el, "b").getAttribute("data-tone"), "warning");
    assert.equal(pane(el, "c").querySelector(".z-pane__header"), null);
    assert.equal(pane(el, "c").getAttribute("aria-label"), "C");
    assert.equal(pane(el, "c").hasAttribute("aria-labelledby"), false);
  });

  test("maximizedId: el panel se marca, los demás siguen montados e inertes", () => {
    const el = show({ maximizedId: "b" });
    assert.equal(el.querySelector(".z-panelayout").getAttribute("data-maximized"), "b");
    assert.equal(pane(el, "b").getAttribute("data-maximized"), "true");
    assert.ok(pane(el, "a").hasAttribute("inert"));
    assert.ok(pane(el, "a").querySelector('[data-content="A"]'), "no se desmonta");
    assert.equal(pane(el, "b").hasAttribute("inert"), false);
  });

  test("un maximizedId que no está en el árbol no maximiza nada", () => {
    const el = show({ maximizedId: "zz" });
    assert.equal(el.querySelector(".z-panelayout").hasAttribute("data-maximized"), false);
    assert.equal(el.querySelectorAll("[inert]").length, 0);
  });

  test("onDropExternal marca el mosaico", () => {
    assert.ok(show({ onDropExternal: () => {} }).querySelector(".z-panelayout[data-drop-external]"));
    assert.equal(show({}).querySelector(".z-panelayout[data-drop-external]"), null);
  });
});

describe("PaneLayout sin framework", () => {
  const layoutHtml = (extra = "") =>
    render(PaneLayout, { layout: TREE, onLayoutChange: () => {}, panes: PANES }).replace(
      'class="z-panelayout"',
      `class="z-panelayout" ${extra}`,
    );

  test("setPaneMaximized maximiza, emite z:maximize y restaura", () => {
    const layout = mount(layoutHtml());
    const events = [];
    layout.addEventListener("z:maximize", (e) => events.push(e.detail.id));
    dom.setPaneMaximized(layout, "c");
    assert.equal(layout.dataset.maximized, "c");
    assert.equal(pane(layout, "c").dataset.maximized, "true");
    assert.ok(pane(layout, "a").inert);
    dom.setPaneMaximized(layout, null);
    assert.equal(layout.hasAttribute("data-maximized"), false);
    assert.equal(pane(layout, "a").inert, false);
    assert.deepEqual(events, ["c", null]);
  });

  test("con data-drop-external, soltar sobre un panel emite z:dropexternal con el panel y el borde", () => {
    const layout = mount(layoutHtml("data-drop-external"));
    const got = [];
    layout.addEventListener("z:dropexternal", (e) => got.push(e.detail));
    const target = pane(layout, "b").querySelector(".z-pane__body");
    const over = new window.Event("dragover", { bubbles: true, cancelable: true });
    target.dispatchEvent(over);
    assert.ok(over.defaultPrevented, "dragover acepta lo que llega");
    assert.ok(pane(layout, "b").querySelector(":scope > .z-panelayout__drop"), "marca la zona");
    const drop = new window.Event("drop", { bubbles: true, cancelable: true });
    target.dispatchEvent(drop);
    assert.ok(drop.defaultPrevented);
    assert.equal(got.length, 1);
    assert.equal(got[0].id, "b");
    assert.match(got[0].edge, /^(inline-start|inline-end|block-start|block-end|center)$/);
    assert.equal(layout.querySelector(".z-panelayout__drop"), null, "la zona se retira al soltar");
  });

  test("sin data-drop-external no acepta nada", () => {
    const layout = mount(layoutHtml());
    const over = new window.Event("dragover", { bubbles: true, cancelable: true });
    pane(layout, "a").dispatchEvent(over);
    assert.equal(over.defaultPrevented, false);
  });
});
