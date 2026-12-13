// Atributos y huecos de TitleBar, Sidebar, SidebarSection y Shell (issue #30): llegan al elemento que toca, no
// pisan lo que el layout necesita (ids, aria-expanded) y el modo sin framework respeta un chevron propio.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { mount } from "./helpers/dom.mjs";
import { React, render } from "./helpers/react.mjs";

await import("../../zicon/src/all.ts");
const { TitleBar } = await import("../../zout/src/layouts/TitleBar.tsx");
const { Sidebar, SidebarSection } = await import("../../zout/src/layouts/SidePanel.tsx");
const { Shell } = await import("../../zout/src/layouts/Shell.tsx");
const { setSectionOpen } = await import("../../zout/src/dom/index.ts");

const h = React.createElement;
const parse = (html) => {
  const box = document.createElement("div");
  box.innerHTML = html;
  return box;
};

describe("TitleBar", () => {
  test("pasa atributos a la raíz y a cada región, y suma las clases", () => {
    const el = parse(
      render(TitleBar, {
        brand: "Atlas",
        actions: "A",
        windowControls: "W",
        children: "Centro",
        "data-testid": "bar",
        "aria-label": "Barra",
        className: "mia",
        regionProps: { brand: { "data-region": "b", className: "x" }, window: { id: "ventana" } },
      }),
    );
    const root = el.querySelector(".z-titlebar");
    assert.equal(root.getAttribute("data-testid"), "bar");
    assert.equal(root.getAttribute("aria-label"), "Barra");
    assert.ok(root.classList.contains("mia"));
    const brand = el.querySelector(".z-titlebar__brand");
    assert.equal(brand.getAttribute("data-region"), "b");
    assert.ok(brand.classList.contains("x"));
    assert.equal(el.querySelector(".z-titlebar__window").id, "ventana");
  });

  test("dragRegion marca la raíz y todas las envolturas", () => {
    const el = parse(render(TitleBar, { brand: "B", actions: "A", windowControls: "W", dragRegion: "data-tauri-drag-region" }));
    const marked = [...el.querySelectorAll("[data-tauri-drag-region]")].map((n) => n.className);
    assert.deepEqual(marked, ["z-titlebar", "z-titlebar__brand", "z-titlebar__center", "z-titlebar__actions", "z-titlebar__window"]);
  });
});

describe("Sidebar y SidebarSection", () => {
  test("Sidebar pasa data-* y aria-* a la raíz", () => {
    const el = parse(render(Sidebar, { children: "x", "data-testid": "nav", "aria-label": "Proyectos" }));
    const root = el.querySelector(".z-sidebar");
    assert.equal(root.getAttribute("data-testid"), "nav");
    assert.equal(root.getAttribute("aria-label"), "Proyectos");
  });

  test("SidebarSection: atributos en la sección, icono, y foldProps sin pisar aria-expanded ni aria-controls", () => {
    const el = parse(
      render(SidebarSection, {
        title: "Repos",
        icon: h("span", { "data-icono": "" }),
        children: "hijos",
        "data-section": "repos",
        "aria-label": "Repositorios",
        foldProps: { "aria-label": "Plegar repositorios", "data-tour": "fold", "aria-expanded": false, "aria-controls": "otro" },
      }),
    );
    const section = el.querySelector(".z-sidebar__section");
    assert.equal(section.getAttribute("data-section"), "repos");
    assert.equal(section.getAttribute("aria-label"), "Repositorios");
    const fold = el.querySelector(".z-sidebar__fold");
    assert.equal(fold.getAttribute("aria-label"), "Plegar repositorios");
    assert.equal(fold.getAttribute("data-tour"), "fold");
    assert.equal(fold.getAttribute("aria-expanded"), "true", "lo pone la sección, abierta");
    assert.equal(fold.getAttribute("aria-controls"), el.querySelector(".z-sidebar__body").id);
    const icon = fold.querySelector(".z-sidebar__icon");
    assert.ok(icon?.querySelector("[data-icono]"), "el icono va dentro de su hueco");
    assert.ok(icon.nextElementSibling.classList.contains("z-sidebar__title"), "delante del título");
  });

  test("chevron: nodo o función con el estado; sin él, el de serie", () => {
    const fn = parse(
      render(SidebarSection, { title: "T", children: "x", defaultOpen: false, chevron: (open) => h("i", { "data-open": String(open) }) }),
    );
    assert.equal(fn.querySelector(".z-sidebar__fold > i").getAttribute("data-open"), "false");
    assert.equal(fn.querySelector(".z-sidebar__fold z-icon, .z-sidebar__fold svg"), null, "sin el chevron de serie");
    const node = parse(render(SidebarSection, { title: "T", children: "x", chevron: h("b", null, "›") }));
    assert.equal(node.querySelector(".z-sidebar__fold > b").textContent, "›");
  });

  test("countWhen='folded' marca el contador; por defecto no", () => {
    const folded = parse(render(SidebarSection, { title: "T", children: "x", count: 3, countWhen: "folded" }));
    assert.equal(folded.querySelector(".z-sidebar__count").getAttribute("data-when"), "folded");
    const always = parse(render(SidebarSection, { title: "T", children: "x", count: 3 }));
    assert.equal(always.querySelector(".z-sidebar__count").hasAttribute("data-when"), false);
  });

  test("unmountWhenClosed no monta los hijos plegada; sin él se montan ocultos", () => {
    const child = h("span", { "data-hijo": "" });
    const out = parse(render(SidebarSection, { title: "T", children: child, defaultOpen: false, unmountWhenClosed: true }));
    assert.equal(out.querySelector("[data-hijo]"), null);
    assert.ok(out.querySelector(".z-sidebar__body").hasAttribute("hidden"));
    const kept = parse(render(SidebarSection, { title: "T", children: child, defaultOpen: false }));
    assert.ok(kept.querySelector("[data-hijo]"));
    const open = parse(render(SidebarSection, { title: "T", children: child, unmountWhenClosed: true }));
    assert.ok(open.querySelector("[data-hijo]"), "abierta, se montan");
  });

  test("modo sin framework: plegar no cambia un chevron propio", () => {
    const section = mount(render(SidebarSection, { title: "T", children: "x", chevron: h("i", { "data-mio": "" }) }));
    setSectionOpen(section, false);
    assert.ok(section.querySelector(".z-sidebar__fold > i[data-mio]"));
    assert.equal(section.querySelector(".z-sidebar__fold").getAttribute("aria-expanded"), "false");
  });
});

describe("Shell", () => {
  test("bodyProps y mainProps llegan a su elemento; el id del área principal lo pone el Shell", () => {
    const el = parse(
      render(Shell, {
        children: "contenido",
        skipLinkLabel: "Saltar",
        bodyProps: { "data-tauri-drag-region": "", className: "cuerpo" },
        mainProps: { "data-focus-return": "", id: "pisado", className: "principal" },
      }),
    );
    const body = el.querySelector(".z-shell__body");
    assert.ok(body.hasAttribute("data-tauri-drag-region"));
    assert.ok(body.classList.contains("cuerpo"));
    const main = el.querySelector(".z-shell__main");
    assert.ok(main.hasAttribute("data-focus-return"));
    assert.ok(main.classList.contains("principal"));
    assert.notEqual(main.id, "pisado");
    assert.equal(el.querySelector(".z-shell__skip").getAttribute("href"), `#${main.id}`);
  });
});
