// Auditoría de accesibilidad de la 0.6 (WCAG 2.2 AA), sin framework: lo que corrigió.
//  - CalendarHeatmap: cada cabecera de fila (día de la semana) tiene texto propio para lectores, no solo aria-label.
//  - DataTable: la fila de filtros no son cabeceras (`td`), así no hay cabeceras de columna vacías.
//  - Marquee con movimiento reducido: el contenido pasa a varias líneas y no queda una zona con desplazamiento que el
//    teclado no puede recorrer (2.1.1).
//  - Tabla con cabecera fija: lo que recibe el foco no queda tapado por la cabecera (2.4.11).
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const contract = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../../../zui/html.json"), "utf8")).components;

export default async function ({ page, test, ok, card }) {
  await test("a11y · CalendarHeatmap: cabeceras de fila con texto para lectores", async () => {
    const heads = await card("CalendarHeatmap")
      .locator('.z-heatmap__weekday[role="rowheader"]')
      .evaluateAll((list) =>
        list.map((el) => ({ text: (el.querySelector(".z-sr-only")?.textContent ?? "").trim(), label: el.getAttribute("aria-label") })),
      );
    ok(heads.length === 7, `7 días, hay ${heads.length}`);
    ok(
      heads.every((h) => h.text.length > 3 && h.label === null),
      `cada día con su nombre completo como texto: ${JSON.stringify(heads)}`,
    );
  });

  await test("a11y · DataTable: la fila de filtros es de celdas, no de cabeceras", async () => {
    // El ejemplo del contrato con filtros (la página de ejemplos solo monta el primero de cada componente).
    const example = contract.DataTable.examples.find((e) => e.html.includes("z-table__filters"));
    ok(example, "hay un ejemplo de DataTable con filtros");
    const cells = await page.evaluate((html) => {
      const box = document.createElement("template");
      box.innerHTML = html;
      return [...box.content.querySelectorAll("tr.z-table__filters")].flatMap((row) => [...row.cells].map((c) => c.tagName));
    }, example.html);
    ok(cells.length > 0 && cells.every((tag) => tag === "TD"), `celdas de la fila de filtros: ${cells.join(", ")}`);
  });

  await test("a11y · Marquee con movimiento reducido: sin zona de desplazamiento inalcanzable", async () => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    try {
      const state = await card("Marquee")
        .locator(".z-marquee__viewport")
        .first()
        .evaluate((vp) => ({
          overflow: getComputedStyle(vp).overflowX,
          scrolls: vp.scrollWidth > vp.clientWidth + 1 || vp.scrollHeight > vp.clientHeight + 1,
          wraps: getComputedStyle(vp.querySelector(".z-marquee__group")).flexWrap,
        }));
      ok(state.overflow === "visible" && !state.scrolls && state.wraps === "wrap", `viewport: ${JSON.stringify(state)}`);
    } finally {
      await page.emulateMedia({ reducedMotion: null });
    }
  });

  await test("a11y · tabla con cabecera fija: el foco no queda bajo la cabecera (2.4.11)", async () => {
    const result = await page.evaluate(async () => {
      document.getElementById("a11y-sticky")?.remove();
      const host = document.createElement("div");
      host.id = "a11y-sticky";
      host.className = "z-table-wrap";
      host.style.blockSize = "240px";
      const rows = Array.from(
        { length: 30 },
        (_, i) => `<tr><td>Row ${i + 1}</td><td><button type="button" class="z-btn" data-size="sm">Open ${i + 1}</button></td></tr>`,
      );
      host.innerHTML = `<table class="z-table" data-sticky><caption class="z-sr-only">Sticky</caption><thead><tr><th scope="col">Name</th><th scope="col">Action</th></tr></thead><tbody>${rows.join("")}</tbody></table>`;
      document.querySelector("main")?.prepend(host) ?? document.body.prepend(host);
      host.scrollTop = host.scrollHeight;
      const target = host.querySelectorAll("tbody button")[10];
      target.focus();
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const head = host.querySelector("thead").getBoundingClientRect();
      const box = target.getBoundingClientRect();
      const out = { headBottom: Math.round(head.bottom), targetTop: Math.round(box.top), scrollTop: host.scrollTop };
      host.remove();
      return out;
    });
    ok(result.targetTop >= result.headBottom, `el botón enfocado empieza bajo la cabecera fija: ${JSON.stringify(result)}`);
  });
}
