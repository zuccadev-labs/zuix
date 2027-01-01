// Páginas de prueba del conector: montar un documento, validarlo y pintarlo por cada vía.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { React, renderToStaticMarkup } from "./react.mjs";
import { type Catalog, type ElementNode, type PageDocument, type PageNode, validateDocument } from "../../../zui/src/editor/index.ts";
import { toReact } from "../../../zui/src/editor/react.ts";

export const catalog = JSON.parse(readFileSync(new URL("../../../zui/editor/catalog.json", import.meta.url), "utf8")) as Catalog;
const components = {
  ...(await import("../../../zui/src/index.ts")),
  ...(await import("../../../zicon/src/index.ts")),
} as unknown as Record<string, unknown>;

let n = 0;
type Kids = PageNode[] | string;
const list = (kids: Kids): PageNode[] => (typeof kids === "string" ? [{ id: `t${n++}`, type: "#text", text: kids }] : kids);
export const el = (type: string, props: ElementNode["props"] = {}, children: Kids = [], slots: Record<string, Kids> = {}): ElementNode => ({
  id: `n${n++}`,
  type,
  props,
  children: list(children),
  slots: Object.fromEntries(Object.entries(slots).map(([name, kids]) => [name, list(kids)])),
});
export const valid = (...body: PageNode[]): PageDocument => {
  const page: PageDocument = { format: "zuix.page", schemaVersion: 1, body };
  assert.deepEqual(validateDocument(page, catalog).errors, []);
  return page;
};
export const react = (page: PageDocument, own = true) =>
  renderToStaticMarkup(React.createElement(React.Fragment, null, toReact(page, { catalog, ...(own ? { components } : {}) })));
export const mount = (html: string) => {
  const host = document.createElement("div");
  host.innerHTML = html;
  return host;
};

/** Los ejemplos de html.json. */
export const contract = {
  ...read("zui").components,
  ...read("zout").components,
};
function read(pkg: string) {
  return JSON.parse(readFileSync(new URL(`../../../${pkg}/html.json`, import.meta.url), "utf8")) as {
    components: Record<string, { examples: { title: string; html: string }[] }>;
  };
}
