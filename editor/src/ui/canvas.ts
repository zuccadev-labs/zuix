// El lienzo: pinta la página dentro del iframe y obedece solo al editor que lo sirvió. Con `?preview` enseña la página
// tal cual, sin nada del editor encima.
import "@zuccadev-labs/zuix-zicon/element";
import { type Canvas, createCanvas, defaultHydrator, renderToDOM } from "@zuccadev-labs/zuix-zui/editor";
import { hydrate as zoutHydrate, init as zoutInit } from "@zuccadev-labs/zuix-zout/dom";
import { createChrome, openDrawerOf, openLayersOf } from "./chrome";
import "./locales";
import { showBrand, type ToCanvas, unwrap, wrap } from "./chrome-messages";
import { catalog } from "./model";
import "./canvas.css";

const container = document.getElementById("page") as HTMLElement;
// El iframe tiene origen opaco, pero su URL es la del servidor del editor: ese es el único que manda.
const origin = new URL(location.href).origin;
zoutInit();
let canvas: Canvas | undefined;
/** Al editar, un botón se elige y no abre nada: un diálogo abierto dejaría inerte el lienzo. */
const ACTS = ["open", "close", "confirm", "context", "tooltip", "hovercard", "toggletip", "panel", "hotkey"].map(
  (name) => `data-z-${name}`,
);
const hydrate = [
  (root: HTMLElement) => {
    if (!canvas) return;
    for (const el of root.querySelectorAll(ACTS.map((name) => `[${name}]`).join())) for (const name of ACTS) el.removeAttribute(name);
  },
  defaultHydrator,
  zoutHydrate,
  // Pintar otra vez deja cerrado lo que se abre: lo de lo elegido se vuelve a abrir.
  (root: HTMLElement) => {
    if (!canvas?.selected) return;
    openDrawerOf(root.querySelector(`[data-z-node="${CSS.escape(canvas.selected)}"]`));
    openLayersOf(canvas, root);
  },
];

if (new URLSearchParams(location.search).has("preview")) {
  addEventListener("message", (event) => {
    if (event.source !== window.parent || event.origin !== origin) return;
    const message = unwrap<ToCanvas>(event.data);
    if (message?.t !== "show") return;
    showBrand(message.brand);
    const { theme = {} } = message.document;
    const html = document.documentElement;
    if (theme.brand) html.dataset.brand = theme.brand;
    if (theme.theme) html.dataset.theme = theme.theme;
    if (theme.skin) html.dataset.skin = theme.skin;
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
  // La barra de búsqueda abre su vista sin atributo que quitar: elegirla no debe abrirla.
  container.addEventListener(
    "click",
    (event) => {
      if ((event.target as Element).closest?.(".z-searchview__bar")) event.stopPropagation();
    },
    true,
  );
}
