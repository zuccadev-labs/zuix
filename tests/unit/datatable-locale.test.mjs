// Textos de DataTable en el idioma activo (X11): con `locale` en la tabla, con LocaleProvider y en el modo DOM con el
// `lang` de la página. Una prop sigue mandando sobre el idioma.
import { click, mount } from "./helpers/dom.mjs";
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { React, render } from "./helpers/react.mjs";

document.body.setAttribute("data-z-dom", "");
const dom = await import("../../zui/src/dom/index.ts");
const { registerLocale, setDefaultLocale } = await import("../../zui/src/core/locale.ts");
const es = (await import("../../zui/src/locales/es.ts")).default;
const { LocaleProvider } = await import("../../zui/src/locale.tsx");
const { DataTable } = await import("../../zui/src/components/data/DataTable.tsx");
registerLocale(es);
dom.init();

const rows = [
  { id: "a", name: "Ana" },
  { id: "b", name: "Bruno" },
  { id: "c", name: "Carla" },
];
const props = {
  rows,
  rowKey: (r) => r.id,
  columns: [{ key: "name", header: "Nombre", accessor: (r) => r.name, filterable: true }],
  pageSize: 2,
  selectable: true,
  exportable: true,
};

// Tabla dentro de un LocaleProvider en español.
const InSpanish = (p) => React.createElement(LocaleProvider, { locale: "es", messages: es }, React.createElement(DataTable, p));

describe("DataTable (React): textos por idioma", () => {
  test("en inglés por defecto", () => {
    const out = render(DataTable, props);
    assert.match(out, /1–2 of 3/);
    assert.match(out, /aria-label="Filter Nombre"/);
    assert.match(out, /aria-label="Select all rows"/);
    assert.match(out, /Export CSV/);
  });

  test('con locale="es" en la tabla, los textos salen en español', () => {
    const out = render(DataTable, { ...props, locale: "es" });
    assert.match(out, /1–2 de 3/);
    assert.match(out, /aria-label="Filtrar Nombre"/);
    assert.match(out, /aria-label="Seleccionar todas las filas"/);
    assert.match(out, /aria-label="Seleccionar la fila 1"/);
    assert.match(out, /aria-label="Paginación"/);
    assert.match(out, /Exportar CSV/);
    assert.match(render(DataTable, { ...props, rows: [], locale: "es-ES" }), /Sin datos/);
  });

  test("una prop manda sobre el idioma", () => {
    const out = render(DataTable, { ...props, locale: "es", rangeLabel: (f, t, n) => `${f}-${t} / ${n}`, filterLabel: () => "Buscar" });
    assert.match(out, /1-2 \/ 3/);
    assert.match(out, /aria-label="Buscar"/);
  });

  test("sin locale en la tabla, sigue al LocaleProvider", () => {
    const out = render(InSpanish, props);
    assert.match(out, /1–2 de 3/);
    assert.match(out, /aria-label="Filtrar Nombre"/);
    setDefaultLocale(undefined);
  });
});

describe("DataTable (modo DOM): textos por idioma de la página", () => {
  const table = (lang) => {
    const root = mount(`<div lang="${lang}"><div class="z-datatable" data-page-size="2">
      <table class="z-table"><thead><tr>
        <th class="z-table__select"><span class="z-check__box" role="checkbox" aria-checked="false" tabindex="0" data-select-all aria-label="All"></span></th>
        <th data-key="name">Name</th></tr></thead>
      <tbody>${rows.map((r) => `<tr data-key="${r.id}"><td class="z-table__select"><span class="z-check__box" role="checkbox" aria-checked="false" tabindex="0" aria-label="${r.name}"></span></td><td>${r.name}</td></tr>`).join("")}</tbody></table>
      <div class="z-datatable__bar"><span class="z-datatable__count" role="status"></span><span class="z-datatable__range"></span></div>
    </div></div>`);
    dom.hydrate(root);
    return root.querySelector(".z-datatable");
  };

  test("rango y seleccionadas en español con lang=es, con su plural", () => {
    const root = table("es");
    assert.equal(root.querySelector(".z-datatable__range").textContent, "1–2 de 3");
    click(root.querySelector('tr[data-key="a"] [role="checkbox"]'));
    assert.equal(root.querySelector(".z-datatable__count").textContent, "1 seleccionada");
    click(root.querySelector('tr[data-key="b"] [role="checkbox"]'));
    assert.equal(root.querySelector(".z-datatable__count").textContent, "2 seleccionadas");
  });

  test("en inglés sin lang de un idioma cargado; data-range-label manda", () => {
    assert.equal(table("en").querySelector(".z-datatable__range").textContent, "1–2 of 3");
    const root = table("es");
    root.dataset.rangeLabel = "{from}-{to}/{total}";
    dom.setDataTablePage(root, 2);
    assert.equal(root.querySelector(".z-datatable__range").textContent, "3-3/3");
  });
});
