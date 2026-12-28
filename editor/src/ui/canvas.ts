// El lienzo: pinta la página dentro del iframe y obedece solo al editor que lo sirvió.
import "@zuccadev-labs/zuix-zicon/element";
import { type Catalog, createCanvas, defaultHydrator } from "@zuccadev-labs/zuix-zui/editor";
import data from "@zuccadev-labs/zuix-zui/editor/catalog.json";
import { init as zoutInit } from "@zuccadev-labs/zuix-zout/dom";
import "./canvas.css";

createCanvas({
  container: document.getElementById("page") as HTMLElement,
  catalog: data as unknown as Catalog,
  // El iframe tiene origen opaco, pero su URL es la del servidor del editor: ese es el único que manda.
  allowedOrigins: [new URL(location.href).origin],
  hydrate: [defaultHydrator, () => zoutInit()],
});
