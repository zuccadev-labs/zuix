// Editor de páginas (editor/): el archivo no se pisa, el servidor solo atiende a su página y los bloques caen donde deben.
import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { createDocument, type PageDocument } from "../../zui/src/editor/index.ts";
import { readPage, savePage } from "../../editor/src/page-file.ts";
import { serve } from "../../editor/src/server.ts";
import { blockOf, dropLocation, insertionPoint, palette, structure, textFields } from "../../editor/src/ui/model.ts";

const dir = mkdtempSync(join(tmpdir(), "zuix-editor-"));
after(() => rmSync(dir, { recursive: true, force: true }));
const page = (...body: PageDocument["body"]) => createDocument({ body });
const text = (id: string, value: string) => ({ id, type: "#text" as const, text: value });
const button = { id: "b", type: "Button", children: [text("bt", "Save")] };

describe("archivo de la página", () => {
  it("un archivo que no existe es una página vacía y se crea al guardar", () => {
    const file = join(dir, "nueva.json");
    const state = readPage(file);
    assert.deepEqual([state.hash, state.document?.body], ["", []]);
    const saved = savePage(file, page(button), "");
    assert.ok(saved.ok);
    assert.equal(readPage(file).hash, saved.hash);
    assert.deepEqual(JSON.parse(readFileSync(file, "utf8")).body, [button]);
  });

  it("no pisa lo que otro guardó, ni un archivo que apareció entretanto", () => {
    const file = join(dir, "choque.json");
    writeFileSync(file, JSON.stringify(page(button)));
    const { hash } = readPage(file);
    const other = JSON.stringify(page());
    writeFileSync(file, other);
    assert.equal((savePage(file, page(button), hash) as { reason: string }).reason, "conflict");
    assert.equal((savePage(file, page(button), "") as { reason: string }).reason, "conflict");
    assert.equal(readFileSync(file, "utf8"), other);
  });

  it("no guarda una página inválida y avisa sin bloquear por accesibilidad", () => {
    const file = join(dir, "invalida.json");
    const saved = savePage(file, page({ id: "x", type: "Nope" }), "");
    assert.equal((saved as { reason: string }).reason, "invalid");
    assert.ok(savePage(file, page({ id: "i", type: "Image", props: { src: "/a.png" } }), "").ok);
    const state = readPage(file);
    assert.ok(state.document && state.issues.some((i) => i.code === "a11y.alt"));
    assert.deepEqual(
      readdirSync(dir).filter((f) => f.endsWith(".tmp")),
      [],
    );
  });

  it("un JSON a medias o un bloque desconocido se explican; la forma suelta de un agente se sube de versión", () => {
    const file = join(dir, "agente.json");
    writeFileSync(file, '{ "format": ');
    assert.ok(readPage(file).document === null && readPage(file).error);
    writeFileSync(file, JSON.stringify(page({ id: "x", type: "Nope" })));
    assert.match(readPage(file).error ?? "", /Nope/);
    writeFileSync(file, JSON.stringify([{ type: "Heading", props: { level: 1 }, children: ["Hi"] }]));
    assert.equal(readPage(file).document?.body[0]?.type, "Heading");
  });
});

describe("servidor del editor", () => {
  const file = join(dir, "servida.json");
  let app: Awaited<ReturnType<typeof serve>>;
  before(async () => {
    writeFileSync(join(dir, "editor.html"), "<!doctype html>");
    writeFileSync(join(dir, "cli.mjs"), "secreto");
    app = await serve({ file, assets: dir });
  });
  after(() => app.close());
  const put = (headers: Record<string, string>, body: unknown) =>
    fetch(`${app.url}api/page`, { method: "PUT", headers, body: JSON.stringify(body) });
  const own = () => ({ origin: new URL(app.url).origin });

  it("guarda con su origen y devuelve 409 sobre una versión vieja", async () => {
    assert.equal((await put(own(), { document: page(button), base: "" })).status, 200);
    assert.equal((await put(own(), { document: page(), base: "" })).status, 409);
    assert.equal((await put(own(), { document: page({ id: "x", type: "Nope" }), base: "" })).status, 422);
  });

  it("no escribe desde otro origen, ni desde el lienzo, ni sin origen", async () => {
    for (const headers of [{ origin: "https://example.com" }, { origin: "null" }, {}])
      assert.equal((await put(headers as Record<string, string>, { document: page(), base: "" })).status, 403);
  });

  it("rechaza un host ajeno que resuelva a esta máquina", async () => {
    const { port } = new URL(app.url);
    const status = await new Promise((resolve, reject) => {
      request({ host: "127.0.0.1", port, path: "/api/page", headers: { host: `example.com:${port}` } }, (r) => {
        r.resume();
        resolve(r.statusCode);
      })
        .on("error", reject)
        .end();
    });
    assert.equal(status, 403);
  });

  it("solo sirve sus páginas, con política de seguridad", async () => {
    assert.match((await fetch(app.url)).headers.get("content-security-policy") ?? "", /frame-ancestors 'none'/);
    for (const path of ["cli.mjs", "servida.json", "..%2fservida.json", "nada.js"]) {
      const response = await fetch(app.url + path);
      await response.body?.cancel();
      assert.equal(response.status, 404, path);
    }
  });

  it("avisa cuando el archivo cambia", async () => {
    const response = await fetch(`${app.url}api/events`);
    const reader = (response.body as ReadableStream<Uint8Array>).getReader();
    await reader.read();
    writeFileSync(file, JSON.stringify(page()));
    assert.match(new TextDecoder().decode((await reader.read()).value), /event: change/);
    await reader.cancel();
  });
});

describe("lógica de la interfaz", () => {
  const block = (type: string) => blockOf(type) ?? assert.fail(type);
  const doc = page(
    { id: "s", type: "Section", children: [{ id: "p", type: "Paragraph", children: [text("t", "Hello")] }] },
    { id: "c", type: "Callout", slots: { title: [text("ct", "Tip")] } },
  );

  it("inserta dentro si cabe, detrás del antecesor que lo admita o al final", () => {
    assert.deepEqual(insertionPoint(doc, "s", block("Paragraph")), { parent: "s", slot: "children", index: 1 });
    assert.deepEqual(insertionPoint(doc, "t", block("Paragraph")), { parent: "s", slot: "children", index: 1 });
    assert.deepEqual(insertionPoint(doc, null, block("Paragraph")), { parent: null, slot: "children", index: 2 });
  });

  it("la paleta agrupa, busca y deja fuera lo que solo existe en React", () => {
    const types = palette().flatMap((g) => g.blocks.map((b) => b.type));
    assert.ok(types.includes("Button") && types.length > 200);
    assert.ok(palette().every((g) => g.blocks.every((b) => b.html !== "none")));
    assert.deepEqual(palette("zzzz"), []);
    const has = (within: string[]) => palette("list item", within).some((g) => g.blocks.some((b) => b.type === "ListItem"));
    assert.deepEqual([has([]), has(["List"])], [false, true]);
  });

  it("estructura, destinos de soltar y textos editables", () => {
    const [section, callout] = structure(doc.body);
    assert.equal(section?.children?.[0]?.children?.[0]?.label, "«Hello»");
    assert.equal(callout?.children?.[0]?.label, "title: «Tip»");
    assert.deepEqual(dropLocation(doc, "c", "after"), { parent: null, slot: "children", index: 2 });
    assert.deepEqual(dropLocation(doc, "s", "inside"), { parent: "s", slot: "children", index: 1 });
    assert.equal(dropLocation(doc, "t", "inside"), null);
    assert.deepEqual(textFields(doc.body[1] as never), [
      { slot: "children", id: null, text: "" },
      { slot: "title", id: "ct", text: "Tip" },
    ]);
  });
});
