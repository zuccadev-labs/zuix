import assert from "node:assert/strict";
import { test } from "node:test";
import { inheritSkin } from "../../zui/src/core/skin";

/** Lo justo de Element para `inheritSkin`. */
const el = (skin?: string, zone?: unknown) => {
  const attrs = new Map(skin === undefined ? [] : [["data-skin", skin]]);
  return {
    closest: () => zone ?? null,
    contains: () => false,
    hasAttribute: (k: string) => attrs.has(k),
    getAttribute: (k: string) => attrs.get(k) ?? null,
    setAttribute: (k: string, v: string) => void attrs.set(k, v),
  } as unknown as Element;
};

test("inheritSkin copia el estilo de la zona, respeta el propio y no hace nada sin zona", () => {
  const button = el(undefined, el("brutal"));
  const layer = el();
  inheritSkin(layer, button);
  assert.equal(layer.getAttribute("data-skin"), "brutal");
  const own = el("soft");
  inheritSkin(own, button);
  assert.equal(own.getAttribute("data-skin"), "soft");
  const plain = el();
  inheritSkin(plain, el());
  inheritSkin(plain, null);
  assert.equal(plain.getAttribute("data-skin"), null);
});
