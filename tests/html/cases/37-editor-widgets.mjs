// Bloques de ficha del conector (gráficos, relojes, chat, asistente…): cada ejemplo de html.json, montado por zui/dom, y el
// bloque que sale de sus props tienen que quedar iguales. Con el reloj parado, para que las dos vías vean la misma hora.
import { readFileSync } from "node:fs";
import { build } from "esbuild";

const read = (path) => JSON.parse(readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8"));

export default async function ({ page: main, test, ok }) {
  const bundle = await build({
    stdin: {
      contents: `export { WIDGET_BLOCKS } from "./src/editor/blocks"; export { toHTML } from "./src/editor"; export { defaultHydrator, renderToDOM, toDOM } from "./src/editor/dom";`,
      resolveDir: new URL("../../../zui", import.meta.url).pathname,
      loader: "ts",
    },
    bundle: true,
    format: "esm",
    write: false,
  });
  const catalog = read("zui/editor/catalog.json");
  const contract = read("zui/html.json").components;
  const page = await main.context().browser().newPage();
  try {
    await page.clock.install({ time: new Date("2026-11-19T09:42:00Z") });
    await page.route("**/_test/widgets.js", (route) => route.fulfill({ contentType: "text/javascript", body: bundle.outputFiles[0].text }));
    await page.route("**/_test/widgets.html", (route) =>
      route.fulfill({ contentType: "text/html", body: "<!doctype html><html lang=en><body></body></html>" }),
    );
    await page.goto(`${new URL(main.url()).origin}/_test/widgets.html`);

    await test("bloques de ficha: montados quedan como html.json, y con `data-z-props` como única entrada", async () => {
      const { compared, different } = await page.evaluate(
        async ([blocks, examples]) => {
          const { WIDGET_BLOCKS, defaultHydrator, renderToDOM, toDOM, toHTML } = await import("/_test/widgets.js");
          // Sin lo que cambia de una página a otra: ids, referencias, nombres de campo y los datos de partida.
          const skip =
            /^(id|for|name|style|popovertarget|data-name|data-z-.*|aria-(labelledby|describedby|controls|owns|activedescendant))$/;
          // La raíz del contrato lleva además sus datos en atributos sueltos (`data-title`), que en la ficha van juntos: de ella
          // solo cuentan los atributos que también tiene la otra.
          const shape = (el, against) =>
            `<${against ? "root" : el.localName} ${[...el.attributes]
              .filter((a) => !skip.test(a.name) && !(against && a.name.startsWith("data-") && !against.hasAttribute(a.name)))
              .map(
                (a) =>
                  `${a.name}="${a.name === "class" ? [...el.classList].sort().join(" ") : a.value.replace(/url\(#[^)]*\)/g, "url(#)")}"`,
              )
              .sort()
              .join(" ")}>${[...el.childNodes]
              .filter((n) => !["SCRIPT", "TEMPLATE"].includes(n.nodeName))
              .map((n) => (n.nodeType === 1 ? shape(n) : n.textContent))
              .join("")}`;
          const different = [];
          let compared = 0;
          for (const { type, widget } of WIDGET_BLOCKS) {
            for (const [i, ex] of examples[type].examples.entries()) {
              // Los generados ya los compara `pnpm editor`, y al montarlos sueltos pierden lo que solo está en React.
              if (ex.source === "generated") continue;
              const page = { format: "zuix.page", schemaVersion: 1, body: [blocks.find((b) => b.type === type).presets[i].node] };
              // Nodos y cadena son el mismo árbol, también dentro de un SVG (`viewBox`).
              const parsed = document.createElement("div");
              const built = document.createElement("div");
              parsed.innerHTML = toHTML(page);
              built.append(toDOM(page, document));
              const [x, y] = [shape(parsed), shape(built)];
              if (x !== y) {
                let at = 0;
                while (x[at] === y[at]) at++;
                different.push(
                  `${type} · ${ex.title}: toHTML …${x.slice(Math.max(0, at - 40), at + 60)} · toDOM …${y.slice(Math.max(0, at - 40), at + 60)}`,
                );
              }
              const roots = [0, 1].map(() => document.body.appendChild(document.createElement("div")));
              roots[0].dataset.zDom = "";
              const node = blocks.find((b) => b.type === type).presets[i].node;
              // `data-now` congela el reloj del ejemplo. Si el componente no tiene esa prop, manda el de la página.
              roots[0].innerHTML = node.props?.now ? ex.html : ex.html.replace(/ data-now="[^"]*"/, "");
              defaultHydrator(roots[0]);
              renderToDOM(page, roots[1]);
              const found = roots.map((root) => root.querySelector(`.${widget.root}`));
              const [a, b] = [shape(found[0], found[1]), shape(found[1], found[1])];
              compared += 1;
              if (a !== b) {
                let at = 0;
                while (a[at] === b[at]) at++;
                different.push(
                  `${type} · ${ex.title}\n  contrato: …${a.slice(Math.max(0, at - 70), at + 110)}\n  ficha:    …${b.slice(Math.max(0, at - 70), at + 110)}`,
                );
              }
              for (const root of roots) root.remove();
            }
          }
          return { compared, different };
        },
        [catalog.blocks.map(({ type, presets }) => ({ type, presets: presets.map(({ node }) => ({ node })) })), contract],
      );
      ok(compared > 80, `${compared} ejemplos comparados`);
      ok(different.length === 0, `${different.length} distintos: ${different.join(" ¦ ").replaceAll("\n", " ")}`);
    });
  } finally {
    await page.close();
  }
}
