// Combobox (core/combobox): lista de valores con tope y etiquetas de los elegidos que sobreviven a la búsqueda.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { COMBOBOX_LABELS, rememberChoices, resolveChoices, toggleValue, type ComboboxChoice } from "../../zui/src/core/combobox.ts";
import { format, localize, registerLocale } from "../../zui/src/core/locale.ts";
import es from "../../zui/src/locales/es.ts";

const atlas = { value: "p1", label: "Atlas" };
const borealis = { value: "p2", label: "Borealis" };
const comet = { value: "p3", label: "Comet" };

describe("Combobox · toggleValue", () => {
  test("añade al final y quita si ya estaba", () => {
    assert.deepEqual(toggleValue([], "a"), ["a"]);
    assert.deepEqual(toggleValue(["a"], "b"), ["a", "b"]);
    assert.deepEqual(toggleValue(["a", "b"], "a"), ["b"]);
  });
  test("con el tope alcanzado no añade, pero sí quita", () => {
    const full = ["a", "b"];
    assert.equal(toggleValue(full, "c", 2), full);
    assert.deepEqual(toggleValue(full, "b", 2), ["a"]);
  });
  test("no modifica la lista de entrada", () => {
    const values = Object.freeze(["a"]);
    toggleValue(values, "b");
    toggleValue(values, "a");
    assert.deepEqual(values, ["a"]);
  });
});

describe("Combobox · etiquetas de los elegidos", () => {
  test("recuerda las opciones elegidas y olvida las que dejan de estarlo", () => {
    const known = new Map<string, ComboboxChoice>();
    rememberChoices(known, [atlas, borealis, comet], ["p1", "p3"]);
    assert.deepEqual([...known.keys()].sort(), ["p1", "p3"]);
    // La búsqueda cambia la lista: lo recordado sigue.
    rememberChoices(known, [borealis], ["p1", "p3"]);
    assert.equal(known.get("p1")?.label, "Atlas");
    rememberChoices(known, [], ["p3"]);
    assert.deepEqual([...known.keys()], ["p3"]);
  });
  test("resuelve por orden de fuentes y cae al valor si nadie lo conoce", () => {
    const known = new Map([["p1", atlas]]);
    const given = [{ value: "p2", label: "Borealis (saved)" }];
    const out = resolveChoices(["p2", "p1", "zz"], [borealis], known, given);
    assert.deepEqual(
      out.map((o) => o.label),
      ["Borealis", "Atlas", "zz"],
    );
    assert.equal(resolveChoices(["p2"], [], known, given)[0]?.label, "Borealis (saved)");
  });
  test("conserva el orden de los valores y admite fuentes ausentes", () => {
    const out = resolveChoices(["p3", "p1"], undefined, [atlas, comet]);
    assert.deepEqual(
      out.map((o) => o.value),
      ["p3", "p1"],
    );
  });
  test("con valores repetidos en las opciones gana la primera", () => {
    const out = resolveChoices(["p1"], [atlas, { value: "p1", label: "Other" }]);
    assert.equal(out[0]?.label, "Atlas");
  });
});

describe("Combobox · textos", () => {
  test("nombre del botón de quitar en inglés y en español", () => {
    assert.equal(format(COMBOBOX_LABELS.remove, { label: "Atlas" }), "Remove Atlas");
    registerLocale(es);
    assert.equal(format(localize("combobox", COMBOBOX_LABELS, "es").remove, { label: "Atlas" }), "Quitar Atlas");
    assert.equal(localize("combobox", COMBOBOX_LABELS, "es").empty, "Sin resultados");
  });
});
