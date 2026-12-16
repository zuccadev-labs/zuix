// core/vnode: `toHTML` escapa todo lo que interpola (texto, atributos, nombre de icono, clase de un hueco) y omite los
// nombres de atributo que el analizador leería como varios. Con datos válidos la salida es la de siempre.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { h, icon, toHTML } from "../../zui/src/core/vnode.ts";

const HOSTILE = `x" onload="alert(1)"><script>alert(1)</script>`;

describe("toHTML", () => {
  test("datos válidos: la misma salida", () => {
    assert.equal(
      toHTML(h("a", { class: "z-link", href: "/a?b=1&c=2", hidden: true }, "A & B", icon("check", 16, "solid"))),
      '<a class="z-link" href="/a?b=1&amp;c=2" hidden>A &amp; B<z-icon name="check" variant="solid" size="16"></z-icon></a>',
    );
    assert.equal(
      toHTML({ slot: "calendar", p: { className: "z-mini", attrs: { "data-value": "2026-03-10" } } }),
      '<div class="z-calendar z-mini" data-value="2026-03-10"></div>',
    );
  });
  test("nombre de icono, clase de un hueco y valores hostiles quedan escapados", () => {
    const html = toHTML(
      h("span", { title: HOSTILE }, icon(HOSTILE), { slot: "calendar", p: { className: HOSTILE, attrs: { "data-x": HOSTILE } } }),
    );
    assert.doesNotMatch(html, /<script|" onload=/);
    assert.equal((html.match(/<z-icon /g) ?? []).length, 1);
    assert.equal((html.match(/<div /g) ?? []).length, 1);
  });
  test("un nombre de atributo inválido se omite", () => {
    assert.equal(toHTML(h("b", { 'x onclick="alert(1)"': "1", "a=b": "1", "data-ok": "1" })), '<b data-ok="1"></b>');
  });
  test("tamaño de icono no numérico", () => {
    assert.equal(toHTML({ slot: "icon", p: { name: "check", size: "1 onclick=x" } }), '<z-icon name="check" size="16"></z-icon>');
  });
});
