// Bloques de ficha del conector (gráficos, relojes, chat, asistente…): se pintan desde sus props y la ficha no abre una vía
// para marcado ajeno. Que montados queden como html.json se comprueba en un navegador (tests/html/cases/37-editor-widgets).
import "./helpers/dom.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { React, renderToStaticMarkup } from "./helpers/react.mjs";
import { toDOM } from "../../zui/src/editor/dom.ts";
import { type Catalog, type ElementNode, type JsonValue, type PageDocument, toHTML, validateDocument } from "../../zui/src/editor/index.ts";
import { toReact } from "../../zui/src/editor/react.ts";
import { detachPreset } from "../../zui/src/editor/tree.ts";
import { WIDGET_BLOCKS } from "../../zui/src/editor/blocks/widgets.ts";
import { presetProps } from "../../zui/src/editor/render.ts";
import { copyOf, fieldsOf, listItems, newItem, plainSchema, titleOfItem } from "../../editor/src/ui/data.ts";
import { declarations, typeSchema } from "../../tools/prop-types.mjs";

const catalog = JSON.parse(readFileSync(new URL("../../zui/editor/catalog.json", import.meta.url), "utf8")) as Catalog;
const doc = (...body: ElementNode[]): PageDocument => ({ format: "zuix.page", schemaVersion: 1, body });
const blockOf = (type: string) => catalog.blocks.find((b) => b.type === type)!;

const Named = (props: Record<string, unknown>) => React.createElement("i", { "aria-label": props["aria-label"] as string });

describe("bloques de ficha", () => {
  test("una página guardada con `preset` sigue valiendo y su ficha se puede cambiar", () => {
    const { id, node } = blockOf("BarList").presets[0]!;
    const full = node as ElementNode;
    const saved: ElementNode = { id: "p0", type: "BarList", preset: id };
    assert.equal(validateDocument(doc(saved), catalog).valid, true);
    assert.equal(toHTML(doc(saved), { catalog }), toHTML(doc(full), { catalog }));
    const own = detachPreset(doc(saved), "p0", presetProps(saved, catalog)).body[0] as ElementNode;
    assert.deepEqual(own, full);
    assert.deepEqual(
      validateDocument(doc({ ...saved, preset: "nope" }), catalog).errors.map((e) => e.code),
      ["node.preset", "prop.invalid"],
    );
    // Un catálogo anterior solo trae el marcado del preset.
    const old = {
      ...catalog,
      blocks: [{ ...blockOf("BarList"), html: "preset" as const, presets: [{ id, title: "", html: "<p>old</p>" }] }],
    };
    assert.equal(toHTML(doc(saved), { catalog: old }), "<p>old</p>");
  });

  test("valida la forma de las listas", () => {
    const check = (items: JsonValue) => validateDocument(doc({ id: "a", type: "BarList", props: { label: "Top", items } }), catalog).valid;
    assert.equal(check([{ label: "A", value: 1 }]), true);
    assert.equal(check([{ label: "A", value: "1" }]), false);
    assert.equal(check([{ label: "A" }]), false);
  });

  test("el texto y las direcciones de la ficha no salen como marcado", () => {
    const label = `"><img src=x onerror=alert(1)></div>`;
    const page = doc({ id: "a", type: "BarList", props: { label, items: [{ label, value: 1, href: "javascript:alert(1)" }] } });
    const host = document.createElement("div");
    for (const html of [toHTML(page), renderToStaticMarkup(React.createElement(React.Fragment, null, toReact(page)))]) {
      host.innerHTML = html;
      assert.equal(host.querySelector("img"), null);
      assert.equal(host.querySelector("a[href]"), null);
      assert.equal(JSON.parse(host.querySelector<HTMLElement>("[data-z-props]")!.dataset.zProps!).label, label);
    }
    host.replaceChildren(toDOM(page, document));
    assert.equal(host.querySelector("img, a[href]"), null);
  });

  test("los textos propios salen en el idioma del documento y toReact usa el componente si lo hay", () => {
    const page = doc({ id: "g", type: "BarList", props: { label: "Top", items: [{ label: "A", value: 1234.5 }] } });
    assert.match(toHTML(page), /1,234\.5/);
    assert.match(toHTML({ ...page, lang: "de" }), /1\.234,5/);
    const picker = doc({ id: "c", type: "Cascader", props: { ariaLabel: "Location", options: [] } });
    assert.equal(renderToStaticMarkup(toReact(picker, { components: { Cascader: Named } })), '<i aria-label="Location"></i>');
  });
});

describe("tipos de las props a JSON Schema", () => {
  const decls = declarations(`
export interface Base { id: string }
export interface Option extends Base {
  /** Texto visible. */
  label?: string;
  icon?: IconName;
  onPick?: (value: string) => void;
  children?: readonly Option[];
}
export type Tone = "ok" | "bad";
`);
  test("objetos, herencia, literales y funciones", () => {
    const schema = typeSchema("Option[]", decls)!;
    const item = (schema.items ?? {}) as { required: string[]; properties: Record<string, Record<string, unknown>> };
    assert.deepEqual(item.required, ["id"]);
    assert.deepEqual(Object.keys(item.properties), ["id", "label", "icon", "children"]);
    assert.equal(item.properties.label?.description, "Texto visible.");
    assert.equal(item.properties.icon?.["x-control"], "icon");
    assert.deepEqual(typeSchema("Tone | null", decls), { anyOf: [{ type: "null" }, { type: "string", enum: ["ok", "bad"] }] });
    assert.deepEqual(typeSchema("number | string"), { type: ["number", "string"] });
    assert.deepEqual(typeSchema("Record<string, number>"), { type: "object", additionalProperties: { type: "number" } });
    assert.equal(typeSchema("(value: string) => void"), null);
    assert.deepEqual(typeSchema("0–5"), {});
  });
});

describe("listas de una ficha en el panel", () => {
  const schemaOf = (type: string, prop: string) => blockOf(type).props.properties[prop]!;
  test("un elemento nuevo cumple el esquema y no repite identificador", () => {
    const items = listItems(schemaOf("KanbanBoard", "columns"))!;
    const columns = [{ id: "todo", title: "To do", cards: [] }];
    const next = newItem(items, columns);
    assert.deepEqual(next, { id: "todo-2", title: "", cards: [] });
    assert.equal((copyOf(next, [...columns, next]) as { id: string }).id, "todo-3");
    assert.equal(titleOfItem(columns[0]!, 0), "To do");
    assert.deepEqual(newItem(listItems(schemaOf("BarList", "items"))!, []), { label: "", value: 0 });
  });
  test("las filas de un gráfico toman sus columnas de los datos", () => {
    const items = listItems(schemaOf("LineChart", "data"))!;
    const rows = [{ month: "Jan", sales: 10 }];
    assert.deepEqual(
      fieldsOf(items, {}, rows).map(([name, s]) => [name, s.type]),
      [
        ["month", "string"],
        ["sales", "number"],
      ],
    );
    assert.deepEqual(newItem(items, rows), rows[0]);
  });
  test("una prop con varias formas usa el control de la que tiene", () => {
    const zone = schemaOf("Clock", "zone");
    assert.deepEqual(plainSchema(zone).enum, [true, false, "short", "long"]);
    const date = schemaOf("Clock", "date");
    assert.equal(plainSchema(date, true)["x-control"], "switch");
    assert.equal(plainSchema(date, { month: "long" }), date);
    assert.equal(plainSchema(schemaOf("CodeViewer", "highlightLines"), "3-5")["x-control"], "text");
    assert.equal(plainSchema(schemaOf("MessageList", "virtualize"), 200)["x-control"], "number");
  });
  test("cada parte de un mensaje enseña sus campos", () => {
    const items = listItems(schemaOf("AssistantMessage", "parts"))!;
    const names = (type: string) => fieldsOf(items, { type }).map(([name]) => name);
    assert.deepEqual(names("text"), ["text"]);
    assert.ok(names("tool").includes("status"));
  });
});

test("una ficha con texto y direcciones hostiles no mete marcado ni enlaces ejecutables", () => {
  const evil = '"><img src=x onerror=alert(1)>';
  const poison = (value: unknown, key = ""): unknown =>
    Array.isArray(value)
      ? value.map((v) => poison(v, key))
      : value && typeof value === "object"
        ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, poison(v, k)]))
        : typeof value !== "string"
          ? value
          : /href|url|src|image|avatar|poster/i.test(key)
            ? "javascript:alert(1)"
            : /name|text|title|label|description|caption|content|message|body|author|subtitle|placeholder/i.test(key)
              ? evil
              : value;
  const bad: string[] = [];
  let seen = 0;
  for (const block of catalog.blocks.filter((b) => WIDGET_BLOCKS.some((w) => w.type === b.type)))
    for (const { node } of block.presets) {
      const html = toHTML(doc({ ...node, id: "x", props: poison(node.props) } as never), { catalog });
      const box = document.createElement("div");
      box.innerHTML = html;
      seen += 1;
      for (const el of box.querySelectorAll("*"))
        for (const a of el.attributes)
          if (/^on/i.test(a.name) || (/^(href|src|action|formaction|xlink:href)$/i.test(a.name) && /^\s*javascript:/i.test(a.value)))
            bad.push(`${block.type}: ${el.localName}[${a.name}]`);
    }
  assert.ok(seen > 80);
  assert.deepEqual([...new Set(bad)], []);
});
