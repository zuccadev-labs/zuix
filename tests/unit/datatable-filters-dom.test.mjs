// Filtros de DataTable desde fuera en el modo DOM: dataTableFilters y setDataTableFilters, con la fila de filtros y
// en columnas sin campo (como `filters` en React, que también se aplica a columnas no filtrables).
import { mount } from "./helpers/dom.mjs";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

document.body.setAttribute("data-z-dom", "");
const dom = await import("../../zui/src/dom/index.ts");
dom.init();

const ROWS = [
  ["a", "Ana", "Activo"],
  ["b", "Bruno", "Pausado"],
  ["c", "Carla", "Activo"],
  ["d", "Dámaso", "Baja"],
];

const table = ({ filterRow = true } = {}) => {
  const root = mount(`<div class="z-datatable">
    <table class="z-table">
      <thead>
        <tr><th data-key="name">Name</th><th data-key="status">Status</th></tr>
        ${filterRow ? '<tr class="z-table__filters"><th><input class="z-input__control z-table__filter" aria-label="Filter Name"></th><th></th></tr>' : ""}
      </thead>
      <tbody>${ROWS.map(([key, name, status]) => `<tr data-key="${key}"><td>${name}</td><td>${status}</td></tr>`).join("")}</tbody>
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
});
