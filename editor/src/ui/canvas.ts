// El lienzo: pinta la página dentro del iframe y obedece solo al editor que lo sirvió. Con `?preview` enseña la página
// tal cual, sin nada del editor encima.
import "@zuccadev-labs/zuix-zicon/element";
import { type Canvas, createCanvas, defaultHydrator, renderToDOM } from "@zuccadev-labs/zuix-zui/editor";
import { hydrate as zoutHydrate, init as zoutInit } from "@zuccadev-labs/zuix-zout/dom";
import { createChrome, openDrawerOf } from "./chrome";
import "./locales";
import { type ToCanvas, unwrap, wrap } from "./chrome-messages";
import { catalog } from "./model";
import "./canvas.css";

const container = document.getElementById("page") as HTMLElement;
// El iframe tiene origen opaco, pero su URL es la del servidor del editor: ese es el único que manda.
const origin = new URL(location.href).origin;
zoutInit();
let canvas: Canvas | undefined;
const hydrate = [
  defaultHydrator,
  zoutHydrate,
  // Pintar otra vez deja cerrados los cajones: el de lo elegido se vuelve a abrir.
  (root: HTMLElement) => void (canvas?.selected && openDrawerOf(root.querySelector(`[data-z-node="${CSS.escape(canvas.selected)}"]`))),
];

if (new URLSearchParams(location.search).has("preview")) {
  addEventListener("message", (event) => {
    if (event.source !== window.parent || event.origin !== origin) return;
    const message = unwrap<ToCanvas>(event.data);
    if (message?.t !== "show") return;
    const { theme = {} } = message.document;
    const html = document.documentElement;
    if (theme.brand) html.dataset.brand = theme.brand;
    if (theme.theme) html.dataset.theme = theme.theme;
    for (const [name, value] of Object.entries(theme.tokens ?? {})) html.style.setProperty(`--z-${name}`, value);
    renderToDOM(message.document, container, { catalog, hydrate });
  });
  // La vista previa no sale de la página: un enlace dejaría el marco en otro sitio.
  addEventListener("click", (event) => {
    const link = (event.target as Element).closest?.("a[href]");
    if (link && !link.getAttribute("href")?.startsWith("#")) event.preventDefault();
  });
  addEventListener("submit", (event) => event.preventDefault());
  window.parent.postMessage(wrap({ t: "ready" }), origin);
} else {
  canvas = createCanvas({ container, catalog, allowedOrigins: [origin], hydrate });
  createChrome(canvas, container);
}
