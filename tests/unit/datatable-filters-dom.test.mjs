// Filtros de DataTable desde fuera: la lógica pura (texto y lista de valores), el binding de React y el modo DOM
// (dataTableFilters y setDataTableFilters, con la fila de filtros y en columnas sin campo).
import { mount, window } from "./helpers/dom.mjs";
import { render } from "./helpers/react.mjs";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

document.body.setAttribute("data-z-dom", "");
const dom = await import("../../zui/src/dom/index.ts");
const grid = await import("../../zui/src/core/datagrid.ts");
const { DataTable } = await import("../../zui/src/components/data/DataTable.tsx");
dom.init();

describe("core/datagrid: filtros de texto y de lista", () => {
  const rows = [
    { id: 1, status: "active", label: "Activo" },
    { id: 2, status: "paused", label: "Pausado" },
    { id: 3, status: "gone", label: "Baja" },
  ];
  const text = (row, key) => (key === "status" ? row.label : String(row[key]));
  const value = (row, key) => String(row[key]);
  const ids = (filters) => grid.filterRows(rows, filters, text, value).map((r) => r.id);
  test("una lista compara el valor, no el texto; vacía no filtra", () => {
    assert.deepEqual(ids({ status: ["active", "paused"] }), [1, 2]);
    assert.deepEqual(ids({ status: ["Activo"] }), []);
    assert.deepEqual(ids({ status: [] }), [1, 2, 3]);
  });
  test("el texto sigue buscando dentro del texto, y se combinan", () => {
    assert.deepEqual(ids({ status: "paus" }), [2]);
    assert.deepEqual(ids({ status: ["active", "paused"], id: "2" }), [2]);
  });
  test("isActiveFilter y matchesQuery", () => {
    assert.equal(grid.isActiveFilter("  "), false);
    assert.equal(grid.isActiveFilter([]), false);
    assert.equal(grid.isActiveFilter(["a"]), true);
    assert.equal(grid.matchesQuery("Activo", "active", ["active"]), true);
    assert.equal(grid.matchesQuery("Activo", "active", "act"), true);
  });
});

describe("DataTable (React): filtro de lista", () => {
  const people = [
    { id: "a", name: "Ana", status: "active" },
    { id: "b", name: "Bruno", status: "paused" },
    { id: "c", name: "Carla", status: "gone" },
  ];
  const columns = [
    { key: "name", header: "Name", accessor: (p) => p.name, filterable: true },
    { key: "status", header: "Status", accessor: (p) => p.status, render: (p) => p.status.toUpperCase() },
  ];
  const names = (filters) => {
    const out = render(DataTable, { rows: people, columns, rowKey: (p) => p.id, filters });
    return [...out.matchAll(/<td[^>]*>(Ana|Bruno|Carla)<\/td>/g)].map((m) => m[1]);
  };
  test("se queda con las filas cuyo valor de accessor está en la lista, aunque la columna no sea filtrable", () => {
    assert.deepEqual(names({ status: ["active", "gone"] }), ["Ana", "Carla"]);
    assert.deepEqual(names({ status: ["active"], name: "bru" }), []);
    assert.deepEqual(names({ status: [] }), ["Ana", "Bruno", "Carla"]);
  });
  test("el campo de la fila de filtros no muestra una lista", () => {
    const out = render(DataTable, { rows: people, columns, rowKey: (p) => p.id, filters: { name: ["Ana"] } });
    assert.match(out, /aria-label="Filter Name"[^>]*value=""/);
  });
});

const ROWS = [
  ["a", "Ana", "Activo", "active"],
  ["b", "Bruno", "Pausado", "paused"],
  ["c", "Carla", "Activo", "active"],
  ["d", "Dámaso", "Baja", "gone"],
];

const table = ({ filterRow = true } = {}) => {
  const root = mount(`<div class="z-datatable">
    <table class="z-table">
      <thead>
        <tr><th data-key="name">Name</th><th data-key="status">Status</th></tr>
        ${filterRow ? '<tr class="z-table__filters"><th><input class="z-input__control z-table__filter" aria-label="Filter Name"></th><th></th></tr>' : ""}
      </thead>
      <tbody>${ROWS.map(([key, name, status, value]) => `<tr data-key="${key}"><td>${name}</td><td data-value="${value}">${status}</td></tr>`).join("")}</tbody>
    </table>
  </div>`);
  dom.hydrate(root.parentElement);
  return root;
};
const visible = (root) => [...root.querySelectorAll("tbody tr")].filter((row) => !row.hidden).map((row) => row.dataset.key);

describe("DataTable (modo DOM): filtros desde fuera", () => {
  test("setDataTableFilters rellena el campo de la columna, oculta filas y emite z:filterchange", () => {
    const root = table();
    const events = [];
    root.addEventListener("z:filterchange", (e) => events.push(e.detail.value));
    dom.setDataTableFilters(root, { name: "an" });
    assert.equal(root.querySelector(".z-table__filter").value, "an");
    assert.deepEqual(visible(root), ["a"]);
    assert.deepEqual(dom.dataTableFilters(root), { name: "an" });
    assert.deepEqual(events, [{ name: "an" }]);
  });

  test("una columna sin campo de filtro también filtra, sin acentos ni mayúsculas", () => {
    const root = table();
    dom.setDataTableFilters(root, { status: "ACTIVO" });
    assert.deepEqual(visible(root), ["a", "c"]);
    dom.setDataTableFilters(root, { status: "activo", name: "carla" });
    assert.deepEqual(visible(root), ["c"]);
    assert.deepEqual(dom.dataTableFilters(root), { name: "carla", status: "activo" });
    const plain = table({ filterRow: false });
    dom.setDataTableFilters(plain, { name: "damaso" });
    assert.deepEqual(visible(plain), ["d"]);
  });

  test("sustituye a los anteriores; vaciar muestra todo; sin cambios no emite", () => {
    const root = table();
    const events = [];
    root.addEventListener("z:filterchange", (e) => events.push(e.detail.value));
    dom.setDataTableFilters(root, { status: "activo" });
    dom.setDataTableFilters(root, { status: "activo" });
    assert.equal(events.length, 1);
    dom.setDataTableFilters(root, { name: "bruno" });
    assert.deepEqual(visible(root), ["b"]);
    assert.deepEqual(dom.dataTableFilters(root), { name: "bruno" });
    dom.setDataTableFilters(root, {});
    assert.deepEqual(visible(root), ["a", "b", "c", "d"]);
    assert.deepEqual(events.at(-1), {});
    assert.deepEqual(dom.dataTableFilters(root), {});
  });

  test("una clave que no es de ninguna columna se ignora", () => {
    const root = table();
    dom.setDataTableFilters(root, { nope: "x" });
    assert.deepEqual(visible(root), ["a", "b", "c", "d"]);
    assert.deepEqual(dom.dataTableFilters(root), {});
  });

  test("una lista compara el data-value de la celda (o su texto) y no toca el campo de texto", () => {
    const root = table();
    const events = [];
    root.addEventListener("z:filterchange", (e) => events.push(e.detail.value));
    dom.setDataTableFilters(root, { status: ["active", "gone"] });
    assert.deepEqual(visible(root), ["a", "c", "d"]);
    assert.deepEqual(dom.dataTableFilters(root), { status: ["active", "gone"] });
    dom.setDataTableFilters(root, { name: ["Bruno", "Carla"] });
    assert.deepEqual(visible(root), ["b", "c"], "sin data-value, compara el texto");
    assert.equal(root.querySelector(".z-table__filter").value, "", "el campo no escribe la lista");
    // Escribir en el campo sustituye la lista de esa columna por texto.
    const input = root.querySelector(".z-table__filter");
    input.value = "ana";
    input.dispatchEvent(new window.Event("input", { bubbles: true }));
    assert.deepEqual(visible(root), ["a"]);
    assert.deepEqual(events.at(-1), { name: "ana" });
    // Y al borrarlo no vuelve la lista: queda sin filtro.
    input.value = "";
    input.dispatchEvent(new window.Event("input", { bubbles: true }));
    assert.deepEqual(visible(root), ["a", "b", "c", "d"]);
    assert.deepEqual(dom.dataTableFilters(root), {});
  });
});
