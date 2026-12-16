// Sin React, el hilo de un ticket de soporte tal como lo enseña docs/users/16-hilo-de-un-ticket.md: se leen de la guía
// el HTML, el CSS y el script (con los imports cambiados por el bundle de navegador y una API de prueba) y se comprueba
// la región con nombre, los avisos del sistema, la carga de anteriores, Intro sin enviar y Ctrl+Intro enviando, el
// reintento de un envío fallido y role="log" con announce: "log".
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const guide = readFileSync(join(here, "../../../docs/users/16-hilo-de-un-ticket.md"), "utf8");
const block = (lang, after) => {
  const from = guide.indexOf(after);
  const match = new RegExp("```" + lang + "\\n([\\s\\S]*?)\\n```").exec(guide.slice(from));
  if (from < 0 || !match) throw new Error(`16-hilo-de-un-ticket.md: no hay bloque ${lang} después de «${after}»`);
  return match[1];
};
const markup = block("html", "## Sin framework");
const css = block("css", "## Con React");
// Los imports del paquete, por el bundle de navegador que sirve la prueba; `api`, por la de prueba.
const script = block("js", "## Sin framework")
  .split("\n")
  .filter((line) => !line.startsWith("import "))
  .join("\n");

export default async function ({ page, test, ok }) {
  const until = async (fn, message, tries = 60) => {
    for (let i = 0; i < tries; i++) {
      if (await fn()) return;
      await page.waitForTimeout(50);
    }
    ok(false, message);
  };

  await test("Hilo de ticket sin React · la guía: región con nombre, avisos del sistema, anteriores, Ctrl+Intro envía, reintento y role=log", async () => {
    await page.evaluate(
      async ([raw, style, code]) => {
        for (const old of document.querySelectorAll("[data-tt-layer]")) old.remove();
        const box = document.createElement("div");
        box.setAttribute("data-z-dom", "");
        box.setAttribute("data-tt-layer", "");
        box.innerHTML = `<style>${style}</style>${raw}`;
        Object.assign(box.style, { position: "fixed", inset: "0", zIndex: "2147483000", blockSize: "560px", background: "Canvas" });
        document.querySelector(".page__main").append(box);
        const dom = await import("/zui/dist/zui.dom.js");
        dom.hydrate(box);
        // La API de prueba: el primer envío falla, el reintento se guarda; anteriores, una página y no hay más.
        window.__tt = { posts: 0, older: 0 };
        const api = {
          async post(draft) {
            window.__tt.posts++;
            if (window.__tt.posts === 1) throw new Error("offline");
            return { id: `srv-${window.__tt.posts}`, authorId: "agent-marta", createdAt: Date.now(), text: draft.text, status: "sent" };
          },
          async older() {
            window.__tt.older++;
            return {
              messages: [
                {
                  id: "t0",
                  authorId: "cust-ana",
                  author: { name: "Ana López" },
                  createdAt: "2026-12-13T17:00:00Z",
                  text: "Hello, first contact.",
                },
              ],
              hasMore: false,
            };
          },
        };
        const run = new Function("init", "chatModule", "setWidgetProps", "api", `return (async () => {\n${code}\n})();`);
        await run(dom.init, dom.chatModule, dom.setWidgetProps, api);
      },
      [markup, css, script],
    );
    const box = page.locator("[data-tt-layer]");
    const list = box.locator(".z-message-list");
    ok((await list.getAttribute("role")) === "region", "la lista es una región");
    ok((await list.getAttribute("aria-label")) === "Ticket #4532 conversation", "con el nombre del ticket");
    ok((await box.locator(".z-message-system").count()) === 3, "asignación, nota interna y cambio de estado como avisos");
    ok((await box.locator(".z-message-system").nth(1).textContent()).startsWith("Internal note"), "la nota lleva su prefijo");
    // Cinco mensajes no llenan la lista: con data-has-older pide los anteriores al pintarse, una vez, y se anteponen.
    await until(async () => (await box.locator('.z-message[data-id="t0"]').count()) === 1, "llegan los anteriores");
    ok((await page.evaluate(() => window.__tt.older)) === 1, "una sola petición");
    await until(async () => (await box.locator(".z-message-list__older").count()) === 0, "sin más anteriores, sin botón");
    ok((await box.locator(".z-message").count()) === 6, "los cinco del ticket y el anterior");
    ok((await box.locator(".z-message-file").count()) === 1, "el adjunto");
    const items = list.locator(".z-message-list__items");
    ok((await items.getAttribute("role")) === null, "por defecto no es región viva");
    const vp = list.locator(".z-message-list__viewport");
    ok((await vp.evaluate((el) => el.clientHeight)) > 200, "la lista ocupa el alto que deja la columna");

    // Intro salta de línea; Ctrl+Intro envía. El primer envío falla y el reintento lo guarda.
    const field = box.locator(".z-composer__input");
    await field.click();
    await page.keyboard.type("Line one");
    await page.keyboard.press("Enter");
    await page.keyboard.type("Line two");
    ok((await box.locator(".z-message").count()) === 6, "Intro no envía");
    ok((await field.inputValue()) === "Line one\nLine two", "Intro salta de línea");
    await page.keyboard.press("Control+Enter");
    await until(async () => (await box.locator('.z-message[data-status="failed"]').count()) === 1, "el envío fallido queda marcado");
    ok((await field.inputValue()) === "", "el campo se vacía al enviar");
    await box.locator(".z-message__retry").click();
    await until(
      async () => (await box.locator('.z-message[data-id="srv-2"]').count()) === 1,
      "el reintento sustituye el mensaje por el guardado",
    );
    ok((await box.locator('.z-message[data-status="failed"]').count()) === 0, "sin fallidos tras reintentar");
    ok((await box.locator('.z-message[data-id="srv-2"]').getAttribute("data-status")) === "sent", "enviado");

    await list.evaluate(async (el) => (await import("/zui/dist/zui.dom.js")).setWidgetProps(el, { announce: "log" }));
    ok((await items.getAttribute("role")) === "log", 'announce: "log" pone role="log"');
    ok((await items.getAttribute("aria-live")) === "polite", "educado");
  });
}
