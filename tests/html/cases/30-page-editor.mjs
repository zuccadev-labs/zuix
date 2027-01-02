// Editor de páginas (editor/) de punta a punta, con su comando y un archivo de verdad: lo que hace la persona llega al
// archivo, lo que escribe el agente llega al lienzo, y si coinciden nadie pierde nada sin decidirlo.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const axe = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const text = (id, value) => ({ id, type: "#text", text: value });
const PAGE = {
  format: "zuix.page",
  schemaVersion: 1,
  lang: "en",
  body: [
    { id: "title", type: "Heading", props: { level: 1 }, children: [text("title-t", "Hello")] },
    { id: "cta", type: "Button", props: { variant: "primary" }, children: [text("cta-t", "Start")] },
  ],
};

export default async function ({ page, test, ok }) {
  const dir = mkdtempSync(join(tmpdir(), "zuix-page-"));
  const file = join(dir, "page.json");
  const brandFile = join(dir, "acme.brand.json");
  const publicDir = join(dir, "public");
  mkdirSync(publicDir);
  const write = (body) => writeFileSync(file, JSON.stringify({ ...PAGE, body }, null, 2));
  const read = () => JSON.parse(readFileSync(file, "utf8")).body;
  const until = async (what, check) => {
    const end = Date.now() + 10000;
    let last;
    while (Date.now() < end) {
      try {
        if (await check()) return;
      } catch (error) {
        last = error;
      }
      await new Promise((r) => setTimeout(r, 50));
    }
    throw new Error(`no llegó: ${what}${last ? ` (${last.message.split("\n")[0]})` : ""}`);
  };
  write(PAGE.body);

  const built = spawnSync(process.execPath, [join(root, "editor/build.mjs")], { encoding: "utf8" });
  const server = spawn(process.execPath, [join(root, "editor/dist/cli.mjs"), file, "--brand", brandFile, "--public", publicDir]);
  const editor = await page
    .context()
    .browser()
    .newPage({ viewport: { width: 1440, height: 900 } });
  const problems = [];
  editor.on("pageerror", (e) => problems.push(e.message));
  // Los 409 son parte de la prueba: el navegador los anota en la consola.
  editor.on("console", (m) => m.type() === "error" && !m.text().includes("409") && problems.push(m.text()));
  const canvas = () => editor.frames().find((f) => f.url().includes("canvas.html"));
  const node = (id) => canvas().locator(`[data-z-node="${id}"]`);
  const status = (label) => until(`estado «${label}»`, () => editor.getByRole("status").getByText(label, { exact: true }).isVisible());

  try {
    await test("editor de páginas: abre el archivo; lo que cambia la persona se guarda en él", async () => {
      ok(built.status === 0, `no compila: ${built.stderr}`);
      const url = await new Promise((resolve, reject) => {
        server.stdout.on("data", (d) => String(d).match(/http:\S+/) && resolve(String(d).match(/http:\S+/)[0]));
        server.once("exit", (code) => reject(new Error(`el comando terminó con ${code}`)));
      });
      await editor.goto(url);
      await until("la página en el lienzo", () => node("cta").isVisible());
      await status("Guardado");
      await node("cta").click();
      await editor.getByRole("textbox", { name: "Texto", exact: true }).fill("Get started");
      await until("el texto en el archivo", () => read()[1].children[0].text === "Get started");
      // Cerrar un desplegable con Esc no quita la selección, y deshacer funciona con el foco en él.
      await editor.getByRole("tab", { name: "Estilo" }).click();
      await editor.getByRole("combobox", { name: "Tipo" }).click();
      await editor.keyboard.press("Escape");
      await editor.getByRole("combobox", { name: "Tipo" }).click();
      await editor.getByRole("option", { name: "Fantasma" }).click();
      await until("la variante en el archivo", () => read()[1].props.variant === "ghost");
      await editor.keyboard.press("Control+z");
      await until("deshacer la variante", () => read()[1].props.variant === "primary");
      await editor.keyboard.press("Control+d");
      await until("la copia en el archivo", () => read().length === 3 && read()[2].id !== "cta");
      // El foco estaba en el panel; tras elegir en el lienzo, los atajos siguen llegando al editor.
      await node("title").click();
      await until("el foco en el editor", () => editor.evaluate(() => document.activeElement?.className === "ze-stage"));
      await editor.keyboard.press("Control+z");
      await until("deshacer en el archivo", () => read().length === 2);
      await editor.getByRole("button", { name: "Volver a los elementos" }).click();
      await editor.getByRole("button", { name: "Texto", exact: true }).click();
      await until("el párrafo detrás del título", () => read()[1].type === "Paragraph");
    });

    await test("editor de páginas: lo que escribe el agente se ve al momento y conserva la selección", async () => {
      write(PAGE.body);
      // El párrafo del caso anterior se va: el título dice lo mismo en las dos versiones.
      await until("la versión del agente", async () => (await canvas().locator("[data-z-node]").count()) === 2);
      await status("Guardado");
      await node("cta").click();
      await editor.getByRole("tab", { name: "Contenido" }).click();
      await until("el panel del botón", () => editor.getByRole("textbox", { name: "Texto", exact: true }).isVisible());
      write([PAGE.body[0], { ...PAGE.body[1], children: [text("cta-t", "From the agent")] }]);
      await until("el texto del agente en el lienzo", () =>
        node("cta")
          .textContent()
          .then((t) => t === "From the agent"),
      );
      await until("el panel al día", () =>
        editor
          .getByRole("textbox", { name: "Texto", exact: true })
          .inputValue()
          .then((v) => v === "From the agent"),
      );
    });

    await test("editor de páginas: elegir otro bloque justo cuando llega la versión del agente abre su panel", async () => {
      // El lienzo contesta despacio a la reelección del editor: el clic cae en medio.
      await node("title").click();
      await editor.getByRole("button", { name: "Volver a los elementos" }).click();
      await canvas().evaluate(() => {
        const { postMessage } = MessagePort.prototype;
        MessagePort.prototype.postMessage = function (...args) {
          if (args[0]?.type !== "selected" || window.__clicked) return postMessage.apply(this, args);
          window.__held = true;
          const wait = setInterval(() => {
            if (!window.__clicked) return;
            clearInterval(wait);
            postMessage.apply(this, args);
          }, 10);
        };
      });
      write([PAGE.body[0], { ...PAGE.body[1], children: [text("cta-t", "Race")] }]);
      await until("la reelección en curso", () => canvas().evaluate(() => window.__held === true));
      await canvas().evaluate(() => {
        window.__clicked = true;
        document.querySelector('[data-z-node="cta"]').click();
      });
      await until("el panel del botón", () => editor.getByRole("textbox", { name: "Texto", exact: true }).isVisible());
      ok((await editor.getByRole("textbox", { name: "Texto", exact: true }).inputValue()) === "Race", "el panel no es el del botón");
    });

    await test("editor de páginas: un clic a medias cuando llega la versión del agente elige igual el bloque", async () => {
      await editor.getByRole("button", { name: "Volver a los elementos" }).click();
      await node("title").click();
      const { x, y, width, height } = await node("cta").boundingBox();
      await editor.mouse.move(x + width / 2, y + height / 2);
      await editor.mouse.down();
      write([PAGE.body[0], { ...PAGE.body[1], children: [text("cta-t", "Repainted")] }]);
      await until("la página repintada", async () => (await node("cta").textContent()) === "Repainted");
      await editor.mouse.up();
      await until(
        "el panel del botón",
        async () => (await editor.getByRole("textbox", { name: "Texto", exact: true }).inputValue({ timeout: 1000 })) === "Repainted",
      );
    });

    await test("editor de páginas: un archivo a medias no borra lo que se ve", async () => {
      writeFileSync(file, '{ "format": "zuix.page", ');
      await status("Archivo con errores");
      ok(await node("cta").isVisible(), "la página desapareció");
      write(PAGE.body);
      await status("Guardado");
    });

    await test("editor de páginas: si los dos cambian a la vez, se pregunta y no se pierde nada antes", async () => {
      const both = async (mine, theirs) => {
        await node("cta").click();
        // El guardado espera 300 ms tras la última letra: el del agente entra en medio.
        await editor.getByRole("textbox", { name: "Texto", exact: true }).fill(mine);
        write([PAGE.body[0], { ...PAGE.body[1], children: [text("cta-t", theirs)] }]);
        await until("la pregunta", () => editor.getByRole("dialog").isVisible());
        ok(read()[1].children[0].text === theirs, "se pisó el archivo antes de decidir");
      };
      await both("Mine", "Theirs");
      await editor.getByRole("button", { name: "Usar la del archivo" }).click();
      await until("la del archivo", () =>
        node("cta")
          .textContent()
          .then((t) => t === "Theirs"),
      );
      await both("Mine again", "Theirs again");
      await editor.getByRole("button", { name: "Guardar la mía encima" }).click();
      await until("la mía", () => read()[1].children[0].text === "Mine again");
      await status("Guardado");
    });

    const centre = async (target) => {
      // Cada cambio vuelve a pintar la página: en ese instante el bloque no tiene caja.
      let box;
      await until("la caja del bloque", async () => {
        box = await target.boundingBox();
        return box !== null;
      });
      return [box.x + box.width / 2, box.y + box.height / 2, box];
    };
    const dragTo = async (from, [x, y]) => {
      const [fx, fy] = await centre(from);
      await editor.mouse.move(fx, fy);
      await editor.mouse.down();
      await editor.mouse.move(fx + 12, fy + 12, { steps: 2 });
      await editor.mouse.move(x, y, { steps: 6 });
      await until("la línea de soltar", () => canvas().locator(".ze-line").isVisible());
      await editor.mouse.up();
    };

    await test("editor de páginas: arrastrar del panel a la página y mover un bloque por ella", async () => {
      write(PAGE.body);
      await until("la página del agente", async () => (await node("title").textContent()) === "Hello" && (await node("cta").count()) === 1);
      await editor.getByRole("button", { name: "Añadir elementos" }).click();
      const [x, , title] = await centre(node("title"));
      await dragTo(editor.getByRole("button", { name: "Imagen", exact: true }), [x, title.y + title.height - 3]);
      await until(
        "la imagen entre los dos",
        () =>
          read()
            .map((n) => n.type)
            .join() === "Heading,Image,Button",
      );
      const [tx, , top] = await centre(node("title"));
      await dragTo(node("cta"), [tx, top.y + 3]);
      await until("el botón el primero", () => read()[0].type === "Button");
      // Soltar fuera de la página no añade nada.
      await editor.getByRole("button", { name: "Añadir elementos" }).click();
      const [bx, by] = await centre(editor.getByRole("button", { name: "Botón", exact: true }));
      await editor.mouse.move(bx, by);
      await editor.mouse.down();
      await editor.mouse.move(bx + 30, by + 30, { steps: 3 });
      await editor.mouse.up();
      await new Promise((r) => setTimeout(r, 500));
      ok(read().length === 3, "se añadió al soltar fuera");
    });

    await test("editor de páginas: lo que guarda el agente no cambia el panel que está usando la persona", async () => {
      await node("cta").click();
      const panel = (name) => editor.locator(".z-sidepanel__title").getByText(name, { exact: true });
      await panel("Editar botón").waitFor();
      await editor.getByRole("button", { name: "Añadir elementos" }).click();
      await panel("Elementos").waitFor();
      write([...PAGE.body, { id: "extra", type: "Paragraph", children: [text("extra-t", "From the agent")] }]);
      await node("extra").waitFor();
      // Vuelve a elegirse el bloque justo después de pintar.
      await new Promise((r) => setTimeout(r, 500));
      ok(await panel("Elementos").isVisible(), "el panel cambió solo");
    });

    await test("editor de páginas: escribir sobre la página, con Intro y con Esc", async () => {
      const typeOver = async (value, key) => {
        await node("title").dblclick();
        await until("el texto editable", () => canvas().evaluate(() => document.activeElement?.isContentEditable === true));
        await editor.keyboard.type(value);
        await editor.keyboard.press(key);
      };
      const title = () => read().find((n) => n.id === "title").children[0].text;
      await typeOver("Written here", "Enter");
      await until("lo escrito en el archivo", () => title() === "Written here");
      await typeOver("Never mind", "Escape");
      await until("el texto de antes", async () => (await node("title").textContent()) === "Written here");
      ok(title() === "Written here", "Esc guardó el cambio");
      // Con el foco de vuelta, los atajos son del editor.
      await until("el foco en el editor", () => editor.evaluate(() => document.activeElement?.className === "ze-stage"));
      await editor.keyboard.press("Control+z");
      await until("deshacer lo escrito", () => title() === "Hello");
    });

    await test("editor de páginas: menú del bloque, historial y secciones ya montadas", async () => {
      const before = read().length;
      await node("title").click({ button: "right" });
      await editor.getByRole("menuitem", { name: "Duplicar" }).click();
      await until("la copia", () => read().length === before + 1);
      await canvas().getByRole("button", { name: "Usar una plantilla" }).click();
      await editor.getByRole("dialog").getByRole("button", { name: "Portada" }).click();
      await until("la portada al final", () => read().at(-1).type === "LandingHero");
      await editor.getByRole("button", { name: "Historial", exact: true }).click();
      await editor.getByRole("button", { name: /Encabezado: añadido/ }).click();
      await until("volver a antes de la portada", () => read().length === before + 1);
      await editor.getByRole("button", { name: /Portada: añadido/ }).click();
      await until("y rehacerla", () => read().at(-1).type === "LandingHero");
      ok((await editor.locator(".ze-step[aria-current]").textContent()).startsWith("Portada"), "la marca no está en el paso actual");
    });

    await test("editor de páginas: la barra del bloque no tapa nada suyo ni se monta con otro nombre", async () => {
      const layout = () =>
        canvas().evaluate(() => {
          const box = (el) => {
            const r = el?.hidden ? null : el?.getBoundingClientRect();
            return r?.width ? { x: r.x, y: r.y, right: r.right, bottom: r.bottom } : null;
          };
          const bar = document.querySelector(".ze-bar");
          return {
            view: { width: innerWidth, height: innerHeight },
            bars: [...document.querySelectorAll(".ze-bar")].filter((el) => !el.hidden).length,
            bar: box(bar),
            tag: box(document.querySelector(".ze-tag")),
            buttons: [...bar.querySelectorAll("button")].map(box).filter(Boolean),
          };
        });
      const cross = (a, b) => a && b && a.x < b.right && b.x < a.right && a.y < b.bottom && b.y < a.bottom;
      for (const id of ["title", "cta"]) {
        await node(id).click();
        await until("una sola barra", async () => (await layout()).bars === 1);
        const own = await node(id).evaluate((el) => {
          const r = el.getBoundingClientRect();
          return { x: r.x, y: r.y, right: r.right, bottom: r.bottom };
        });
        await node(id === "title" ? "cta" : "title").hover({ force: true });
        const { view, bar, tag, buttons } = await layout();
        ok(!cross(bar, own), `la barra tapa «${id}»`);
        ok(bar.x >= 0 && bar.y >= 0 && bar.right <= view.width && bar.bottom <= view.height, "la barra se sale");
        ok(!cross(bar, tag), "el nombre se monta con la barra");
        ok(
          buttons.every((a, i) => buttons.every((b, j) => i === j || !cross(a, b))),
          "dos botones se solapan",
        );
      }
      // Elegir desde fuera del lienzo también la mueve.
      await node("title").click({ button: "right" });
      await until("la barra en el bloque del menú", async () => {
        const name = await canvas().evaluate(() => document.querySelector(".ze-bar").textContent.trim());
        return name.startsWith("Encabezado");
      });
      await editor.keyboard.press("Escape");
    });

    await test("editor de páginas: una retícula: título, buscador, grupos y bloques comparten borde", async () => {
      await editor.getByRole("button", { name: "Añadir elementos" }).click();
      const edges = await editor.evaluate(() =>
        [".z-sidepanel__title", ".ze-search .z-input", ".z-accordion__title", ".ze-tiles"].map((s) => {
          const side = document.querySelector(".z-shell__side");
          return Math.round(side.querySelector(s).getBoundingClientRect().x - side.getBoundingClientRect().x);
        }),
      );
      ok(new Set(edges).size === 1, `bordes: ${edges.join(", ")}`);
      const overlaps = await editor.evaluate(() => {
        const list = [...document.querySelectorAll(".ze-top button, .ze-rail button")].map((el) => [
          el.title || el.textContent,
          el.getBoundingClientRect(),
        ]);
        return list.flatMap(([a, r], i) =>
          list
            .slice(i + 1)
            .filter(([, q]) => r.x < q.right && q.x < r.right && r.y < q.bottom && q.y < r.bottom)
            .map(([b]) => `${a} / ${b}`),
        );
      });
      ok(!overlaps.length, `se solapan: ${overlaps.join("; ")}`);
    });

    await test("editor de páginas: el estilo visual se elige en los ajustes, se ve en el lienzo y se guarda", async () => {
      await editor.getByRole("button", { name: "Ajustes de la página" }).click();
      const skin = () => JSON.parse(readFileSync(file, "utf8")).theme?.skin;
      const pick = async (name) => {
        await editor.getByLabel("Estilo visual").click();
        await editor.getByRole("option", { name, exact: true }).click();
      };
      await pick("Neobrutalista");
      await until("el estilo en el archivo", () => skin() === "brutal");
      const radius = () => canvas().evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--z-button-radius").trim());
      ok(/^0(px)?$/.test(await radius()), `el lienzo no cambió de estilo: ${await radius()}`);
      await pick("El de serie");
      await until("sin estilo propio", () => skin() === undefined);
      ok(!(await canvas().evaluate(() => document.documentElement.hasAttribute("data-skin"))), "el estilo no se quitó");
    });

    await test("editor de páginas: color principal de la página, y lo elegido a la vista del agente", async () => {
      await editor.getByRole("button", { name: "Ajustes de la página" }).click();
      await editor.getByLabel("Color principal").fill("#1a3a6b");
      const theme = () => JSON.parse(readFileSync(file, "utf8")).theme;
      await until("el color en el archivo", () => theme()?.tokens?.accent === "#1a3a6b");
      const accent = () => canvas().evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--z-accent").trim());
      ok((await accent()) === "#1a3a6b", "la página no cambió de color");
      await editor.getByRole("button", { name: "Quitar", exact: true }).click();
      await until("sin color propio", () => !theme()?.tokens);
      ok((await accent()) !== "#1a3a6b", "el color no se quitó");
      await node("title").click();
      await until("lo elegido en el servidor", () =>
        editor.evaluate(() =>
          fetch("/api/state")
            .then((r) => r.json())
            .then((s) => s.selected === "title"),
        ),
      );
      const { status: code, stdout } = spawnSync(process.execPath, [join(root, "editor/dist/cli.mjs"), "selection", file], {
        encoding: "utf8",
      });
      ok(code === 0 && JSON.parse(stdout).node.id === "title", `selection: ${code} ${stdout}`);
    });

    await test("editor de páginas: la vista previa es la página sola", async () => {
      await editor.getByRole("button", { name: "Vista previa" }).click();
      const view = () => editor.frames().find((f) => f.url().includes("?preview"));
      await until("la página en la vista previa", () => view().getByRole("heading", { name: "Hello" }).first().isVisible());
      ok((await view().locator(".ze-layer, .ze-add").count()) === 0, "quedan piezas del editor");
      await editor.getByRole("button", { name: "Volver a editar" }).click();
      ok((await editor.locator(".ze-preview").count()) === 0, "no se cerró");
    });

    await test("editor de páginas: el contenido de un gráfico se cambia en el panel: valor, fila nueva, orden y texto", async () => {
      const bars = {
        id: "bars",
        type: "BarList",
        props: {
          label: "Top",
          items: [
            { label: "A", value: 1 },
            { label: "B", value: 2 },
          ],
        },
      };
      write([PAGE.body[0], bars]);
      await until("la lista en el lienzo", () => node("bars").isVisible());
      await node("bars").click();
      await editor.getByRole("tab", { name: "Contenido" }).click();
      const list = editor.getByRole("group", { name: "Elementos" });
      await list.getByRole("button", { name: "A", exact: true }).click();
      await list.getByRole("textbox", { name: "Etiqueta", exact: true }).fill("Alpha");
      await list.getByRole("spinbutton", { name: "Valor", exact: true }).fill("30");
      await until("los datos en el archivo", () => JSON.stringify(read()[1].props.items[0]) === '{"label":"Alpha","value":30}');
      await until("los datos en el lienzo", () =>
        node("bars")
          .innerText()
          .then((t) => t.includes("Alpha") && t.includes("30")),
      );
      await list.getByRole("button", { name: "Bajar: Alpha" }).click();
      await until(
        "el orden",
        () =>
          read()[1]
            .props.items.map((i) => i.label)
            .join() === "B,Alpha",
      );
      await list.getByRole("button", { name: "Añadir" }).click();
      await until("la fila nueva", () => read()[1].props.items.length === 3);
      await editor.keyboard.press("Control+z");
      await until("deshacer la fila", () => read()[1].props.items.length === 2);
      // Una página guardada con un ejemplo enseña su ficha y al cambiarla la lleva entera.
      write([PAGE.body[0], { id: "bars", type: "BarList", preset: "fuentes-de-trafico" }]);
      await until("la ficha del ejemplo", () => list.getByRole("button", { name: "Google", exact: true }).isVisible());
      await list.getByRole("button", { name: "Google", exact: true }).click();
      await list.getByRole("region", { name: "Google" }).getByRole("textbox", { name: "Etiqueta", exact: true }).fill("Search");
      await until(
        "la ficha completa en el archivo",
        () => read()[1].props?.items?.[0].label === "Search" && read()[1].preset === undefined,
      );
      ok(read()[1].props.items.length === 3, "se perdieron elementos");
      write(PAGE.body);
      await until("la página de antes", () => node("cta").isVisible());
    });
    await test("editor de páginas: dos cambios seguidos no se pisan aunque el lienzo tarde en contestar", async () => {
      write([
        PAGE.body[0],
        { id: "bars", type: "BarList", props: { label: "Top", items: [{ label: "A", value: 1 }] } },
        { id: "empty", type: "Button" },
      ]);
      await until("la lista en el lienzo", () => node("bars").isVisible());
      await node("bars").click();
      await editor.getByRole("tab", { name: "Contenido" }).click();
      const list = editor.getByRole("group", { name: "Elementos" });
      await list.getByRole("button", { name: "A", exact: true }).click();
      // Todo lo que el editor pide al lienzo llega tarde, y en su orden.
      await editor.evaluate(() => {
        const post = MessagePort.prototype.postMessage;
        MessagePort.prototype.postMessage = function (...args) {
          setTimeout(() => post.apply(this, args), 600);
        };
        window.answerAtOnce = () => {
          MessagePort.prototype.postMessage = post;
        };
      });
      try {
        await list.getByRole("textbox", { name: "Etiqueta", exact: true }).fill("Alpha");
        await list.getByRole("spinbutton", { name: "Valor", exact: true }).fill("30");
        await until("los dos cambios en el archivo", () => JSON.stringify(read()[1].props.items[0]) === '{"label":"Alpha","value":30}');
        // Un texto vacío pasa a nodo con la primera letra: la segunda no crea otro.
        await editor.getByRole("treeitem", { name: "Botón" }).click();
        const field = editor.getByRole("textbox", { name: "Texto", exact: true });
        await field.pressSequentially("Go now", { delay: 20 });
        await until("el texto en el archivo", () => read()[2].children?.at(-1).text === "Go now");
        ok(read()[2].children.length === 1, `el texto se repartió en ${read()[2].children.length} nodos`);
      } finally {
        await editor.evaluate(() => window.answerAtOnce());
      }
      write(PAGE.body);
      await until("la página de antes", () => node("cta").isVisible());
    });

    await test("editor de páginas: cada pestaña y cada sección lleva sus bloques, y editar dentro no la cierra", async () => {
      const panel = (id, name, ...children) => ({ id, type: "TabPanel", slots: { label: [text(`${id}-t`, name)] }, children });
      const para = (id, value) => ({ id, type: "Paragraph", children: [text(`${id}-t`, value)] });
      write([
        { id: "tabs", type: "Tabs", children: [panel("one", "One", para("p1", "First")), panel("two", "Two", para("p2", "Second"))] },
        { id: "faq", type: "Accordion", preset: "preguntas-frecuentes-una-abierta-a-la-vez-data-type-multiple-permite-varias" },
      ]);
      const field = (name) => editor.getByRole("textbox", { name, exact: true });
      await until("las pestañas", () => node("p1").isVisible());
      // Pulsar una pestaña la abre y elige su panel, aunque su botón esté en otra parte.
      await canvas().getByRole("tab", { name: "Two" }).click();
      await until("la segunda abierta", () => node("p2").isVisible());
      await editor.getByRole("tab", { name: "Contenido" }).click();
      await until("su nombre en el panel", async () => (await field("Nombre").inputValue()) === "Two");
      await field("Nombre").fill("Prices");
      await until("el nombre en el archivo", () => read()[0].children[1].slots.label[0].text === "Prices");
      await until("sigue abierta", () => node("p2").isVisible());
      await node("p2").click();
      await until("el párrafo en el panel", async () => (await field("Texto").inputValue()) === "Second");
      await field("Texto").fill("From 10 €");
      await until("el texto en el archivo", () => read()[0].children[1].children[0].children[0].text === "From 10 €");
      ok(await node("p2").isVisible(), "editar dentro cerró la pestaña");
      // Desde el contenedor se añade otra.
      await node("tabs").click({ position: { x: 420, y: 4 } });
      await editor.getByRole("button", { name: "Añadir pestaña" }).click();
      await until("la pestaña nueva", () => read()[0].children.length === 3);
      // Una página de antes, con el nombre de un ejemplo: al abrirla ya son bloques.
      await canvas().getByRole("button", { name: "Can I cancel anytime?" }).click();
      await until("la respuesta a la vista", () => canvas().getByText("Yes, from the billing page.").isVisible());
      await until("su título en el panel", async () => (await field("Título").inputValue()) === "Can I cancel anytime?");
      await field("Título").fill("Can I cancel?");
      await until("la sección en el archivo", () => read()[1].children?.[1].slots.title[0].text === "Can I cancel?");
      ok(await canvas().getByText("Yes, from the billing page.").isVisible(), "editar el título cerró la sección");
      ok(read()[1].preset === undefined, "sigue apuntando al ejemplo");
      await editor.screenshot({ path: process.env.SHOT_SECTIONS ?? join(dir, "sections.png") });
      write(PAGE.body);
      await until("la página de antes", () => node("cta").isVisible());
    });

    await test("editor de páginas: pasos, formularios y menús se escriben por piezas", async () => {
      const para = (id, value) => ({ id, type: "Paragraph", children: [text(`${id}-t`, value)] });
      const step = (id, name) => ({
        id,
        type: "StepperStep",
        slots: { label: [text(`${id}-l`, name)] },
        children: [para(`${id}-p`, `Body ${name}`)],
      });
      write([
        { id: "steps", type: "Stepper", children: [step("one", "One"), step("two", "Two")] },
        {
          id: "form",
          type: "Form",
          children: [
            { id: "email", type: "Field", slots: { label: [text("email-l", "Email")] }, children: [{ id: "input", type: "Input" }] },
          ],
        },
        {
          id: "menu",
          type: "Menu",
          props: { items: [{ label: "Edit" }, { label: "Share" }] },
          slots: { trigger: [{ id: "open", type: "Button", children: [text("open-t", "Actions")] }] },
        },
        { id: "old", type: "Select", preset: "varias-con-tope" },
      ]);
      const field = (name) => editor.getByRole("textbox", { name, exact: true });
      await until("los pasos", () => node("one-p").isVisible());
      // Pulsar el nombre de un paso lo abre y elige ese paso, no la lista.
      await canvas().getByText("Two", { exact: true }).click();
      await until("el segundo abierto", () => node("two-p").isVisible());
      await editor.getByRole("tab", { name: "Contenido" }).click();
      await until("su nombre en el panel", async () => (await field("Nombre").inputValue()) === "Two");
      await field("Nombre").fill("Payment");
      await until("el nombre en el archivo", () => read()[0].children[1].slots.label[0].text === "Payment");
      await until("sigue abierto", () => node("two-p").isVisible());
      // Un control: lo obligatorio se dice en el campo y llega a los dos.
      await node("input").click();
      await until("el control en el panel", () => field("Texto de ejemplo").isVisible());
      await field("Texto de ejemplo").fill("you@example.com");
      await until(
        "el ejemplo en el lienzo",
        async () => (await node("input").locator("input").getAttribute("placeholder")) === "you@example.com",
      );
      await canvas().getByText("Email", { exact: true }).click();
      await editor.getByRole("switch", { name: "Obligatorio" }).click();
      await until("obligatorio en el archivo", () => read()[1].children[0].props?.required === true);
      ok((await node("input").locator("input").getAttribute("required")) !== null, "el control no se entera de que es obligatorio");
      // El ejemplo de una página de antes que no se escribe con bloques sigue como estaba.
      await until("el ejemplo antiguo", () => node("old").isVisible());
      ok(read()[3].preset === "varias-con-tope", "perdió su ejemplo");
      write(PAGE.body);
      await until("la página de antes", () => node("cta").isVisible());
    });

    await test("editor de páginas: cada bloque se queda en la zona del layout en que se suelta", async () => {
      const para = (id, value) => ({ id, type: "Paragraph", children: [text(`${id}-t`, value)] });
      const shell = () => read()[0];
      write([
        {
          id: "app",
          type: "Shell",
          props: { sidebarBreakpoint: 200 },
          children: [para("main", "Main")],
          slots: { sidebar: [para("side", "Side")] },
        },
      ]);
      await until("el armazón", () => node("side").isVisible());
      const tall = await node("app").evaluate((el) => el.getBoundingClientRect().height === el.ownerDocument.defaultView.innerHeight);
      ok(tall, "el armazón no ocupa el alto de la ventana");
      // El sitio libre bajo lo que ya hay en la barra lateral es de la barra lateral.
      await editor.getByRole("button", { name: "Añadir elementos" }).click();
      const [x, , side] = await centre(canvas().locator(".z-shell__side"));
      await dragTo(editor.getByRole("button", { name: "Imagen", exact: true }), [x, side.y + side.height / 2]);
      await until(
        "la imagen en la barra lateral",
        () =>
          shell()
            .slots.sidebar.map((n) => n.type)
            .join() === "Paragraph,Image",
      );
      ok(shell().children.length === 1, "también cayó en el contenido");
      // Una zona que aún no está se añade desde el panel. Aquí no cabe acoplada: sale en su cajón, abierto y sin quitar el foco.
      await node("app").click({ position: { x: 3, y: 3 } });
      await editor.getByRole("tab", { name: "Contenido" }).click();
      await editor.getByRole("button", { name: "Panel de detalles", exact: true }).click();
      await until("el panel de detalles", () => canvas().locator(".z-shell__inspector .z-sidepanel").isVisible());
      await until("la zona en el archivo", () => shell().slots.inspector[0].type === "SidePanel");
      const title = editor.getByRole("textbox", { name: "Título", exact: true });
      await title.fill("Notes");
      await until("el título en el archivo", () => shell().slots.inspector[0].slots.title[0].text === "Notes");
      await until("el cajón sigue abierto", () => canvas().getByText("Notes", { exact: true }).isVisible());
      ok(await title.evaluate((el) => el === document.activeElement), "el cajón se llevó el foco");
      // Elegir algo del contenido en la estructura aparta el cajón que lo tapa.
      await editor.getByRole("treeitem", { name: /Texto «Main»/ }).click();
      await until("el cajón cerrado", async () => !(await canvas().locator(".z-shell__inspector").isVisible()));
      await editor.screenshot({ path: process.env.SHOT_LAYOUT ?? join(dir, "layout.png") });
      write(PAGE.body);
      await until("la página de antes", () => node("cta").isVisible());
    });

    await test("editor de páginas: un diálogo se edita abierto en su sitio, y en la vista previa abre y cierra", async () => {
      const modal = () => read()[0];
      write([
        {
          id: "dlg",
          type: "Modal",
          slots: {
            trigger: [{ id: "opener", type: "Button", children: [text("opener-t", "Open")] }],
            title: [text("dlg-t", "Details")],
            footer: [{ id: "done", type: "Button", children: [text("done-t", "Done")] }],
          },
          children: [{ id: "inside", type: "Paragraph", children: [text("inside-t", "Inside")] }],
        },
      ]);
      await until("el botón", () => node("opener").isVisible());
      ok(!(await node("inside").isVisible()), "el diálogo sale abierto sin elegirlo");
      await node("opener").click();
      await until("el diálogo en su sitio", () => node("inside").isVisible());
      ok(!(await canvas().evaluate(() => Boolean(document.querySelector("dialog:modal")))), "bloquea el lienzo");
      await editor.getByRole("button", { name: "Añadir elementos" }).click();
      const [x, , body] = await centre(canvas().locator(".z-modal__body"));
      await dragTo(editor.getByRole("button", { name: "Imagen", exact: true }), [x, body.y + body.height - 4]);
      await until("la imagen dentro", () =>
        modal()
          .children.map((n) => n.type)
          .join()
          .includes("Image"),
      );
      await until("sigue abierto tras el cambio", () => node("inside").isVisible());
      await editor.getByRole("button", { name: "Vista previa" }).click();
      const view = () => editor.frames().find((f) => f.url().includes("?preview"));
      await until("la vista previa", () => view().getByRole("button", { name: "Open" }).isVisible());
      await view().getByRole("button", { name: "Open" }).click();
      await until("el diálogo de verdad", () => view().getByRole("dialog", { name: "Details" }).isVisible());
      await view().getByRole("button", { name: "Done" }).click();
      await until("cerrado desde el pie", async () => !(await view().getByRole("dialog").isVisible()));
      await editor.getByRole("button", { name: "Volver a editar" }).click();
      write(PAGE.body);
      await until("la página de antes", () => node("cta").isVisible());
    });

    await test("editor de páginas: búsqueda, ventana flotante y mosaico se editan abiertos, y en la vista previa funcionan", async () => {
      write([
        {
          id: "search",
          type: "SearchView",
          props: { label: "Search site" },
          children: [{ id: "hit", type: "Paragraph", children: [text("hit-t", "Recent search")] }],
        },
        {
          id: "panel",
          type: "FloatingPanel",
          slots: {
            trigger: [{ id: "open-panel", type: "Button", children: [text("open-panel-t", "Open notes")] }],
            title: [text("panel-t", "Notes")],
          },
          children: [{ id: "in-panel", type: "Paragraph", children: [text("in-panel-t", "Inside notes")] }],
        },
        {
          id: "palette",
          type: "CommandPalette",
          props: {
            groups: [
              {
                commands: [
                  { id: "projects", label: "Projects" },
                  { id: "billing", label: "Billing", keywords: ["invoices"] },
                ],
              },
            ],
          },
          slots: { trigger: [{ id: "open-palette", type: "Button", children: [text("open-palette-t", "Commands")] }] },
        },
        {
          id: "tiles",
          type: "PaneLayout",
          children: ["A", "B"].map((name) => ({
            id: `tile-${name}`,
            type: "PaneLayoutPane",
            slots: { title: [text(`tile-${name}-t`, name)] },
            children: [{ id: `tile-${name}-p`, type: "Paragraph", children: [text(`tile-${name}-pt`, `Pane ${name}`)] }],
          })),
        },
      ]);
      await until("los bloques", () => node("open-panel").isVisible());
      ok(!(await node("in-panel").isVisible()), "la ventana flotante sale abierta sin elegirla");
      await node("open-panel").click();
      await until("la ventana en su sitio", () => node("in-panel").isVisible());
      await node("search").locator(".z-searchview__bar").click();
      await until("los resultados en su sitio", () => node("hit").isVisible());
      await until("la ventana recogida al elegir otro bloque", async () => !(await node("in-panel").isVisible()));
      ok(!(await canvas().evaluate(() => Boolean(document.querySelector("dialog:modal")))), "la búsqueda bloquea el lienzo");
      await editor.getByRole("button", { name: "Vista previa" }).click();
      const view = () => editor.frames().find((f) => f.url().includes("?preview"));
      await until("la vista previa", () => view().getByRole("button", { name: "Open notes" }).isVisible());
      await view().getByRole("button", { name: "Open notes" }).click();
      const notes = () => view().getByRole("dialog", { name: "Notes" });
      await until("la ventana flotante", () => notes().isVisible());
      await notes().getByRole("button", { name: "Close" }).click();
      await until("la ventana cerrada", async () => !(await notes().isVisible()));
      await view().getByRole("button", { name: "Commands" }).click();
      await view().getByRole("combobox", { name: "Command palette" }).fill("invoices");
      await until("solo la orden que coincide", async () => (await view().getByRole("option").allTextContents()).join() === "Billing");
      await editor.keyboard.press("Escape");
      await view().getByRole("button", { name: "A pane actions" }).click();
      await view().getByRole("menuitem", { name: "Close pane" }).click();
      await until("queda un panel", async () => (await view().locator(".z-panelayout__pane").count()) === 1);
      await editor.getByRole("button", { name: "Volver a editar" }).click();
      write(PAGE.body);
      await until("la página de antes", () => node("cta").isVisible());
    });

    await test("editor de páginas: la marca del proyecto se cambia, se ve en la página y se guarda en su archivo", async () => {
      const brand = () => JSON.parse(readFileSync(brandFile, "utf8"));
      const shown = (name) =>
        canvas().evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(`--z-${n}`).trim().toLowerCase(), name);
      ok(!readdirSync(dir).includes("acme.brand.json"), "el archivo se creó sin cambiar nada");
      await editor.getByRole("button", { name: "Marca del proyecto" }).click();
      // Un color de la paleta cambia todo lo que lo usa.
      await editor.getByRole("button", { name: /red-500/ }).click();
      const hex = editor.getByRole("textbox", { name: /hex/i }).filter({ visible: true });
      await hex.fill("2563EB");
      await hex.press("Enter");
      await until("el color en el archivo", () => brand().primitives["red-500"].toLowerCase() === "#2563eb");
      ok(brand().name === "acme" && brand().themes.dark.accent === "{p.red-500}", "se perdió el nombre o la referencia");
      await until("el color en la página", async () => (await shown("accent")) === "#2563eb");
      await editor.keyboard.press("Escape");
      // Una medida que no vale se explica y no se guarda.
      await editor.getByRole("button", { name: "Esquinas y medidas" }).click();
      const radius = editor.getByRole("textbox", { name: "Esquina de los botones" });
      await radius.fill("3");
      await radius.press("Enter");
      await until("por qué no vale", () => editor.getByText("no es una longitud (px o rem)").isVisible());
      await radius.fill("3px");
      await radius.press("Enter");
      await until("la medida en el archivo", () => brand().component?.["button-radius"] === "3px");
      await until("la medida en la página", async () => (await shown("button-radius")) === "3px");
      // Deshacer, en este panel, es de la marca.
      await editor.getByRole("button", { name: "Deshacer" }).click();
      await until("sin la medida", () => brand().component?.["button-radius"] === undefined);
      // El tema que se edita es el que se ve; al salir, la página vuelve al suyo.
      const theme = () => canvas().evaluate(() => document.documentElement.dataset.theme);
      await editor.getByRole("radio", { name: "Claro" }).click();
      await until("la página en claro", async () => (await theme()) === "light");
      // Lo que escribe el agente se ve, y un texto que no se lee se avisa.
      const next = brand();
      next.themes.light["accent-text"] = "#ffd0d0";
      writeFileSync(brandFile, JSON.stringify(next));
      await until("el aviso de contraste", () =>
        editor
          .getByText(/Tema claro: accent-text sobre/)
          .first()
          .isVisible(),
      );
      await until("el color del agente", async () => (await shown("accent-text")) === "#ffd0d0");
      await editor.getByRole("button", { name: "Historial", exact: true }).click();
      await until("el tema de la página", async () => (await theme()) === "dark");
      // La vista previa lleva la misma marca.
      await editor.getByRole("button", { name: "Vista previa" }).click();
      const view = () => editor.frames().find((f) => f.url().includes("?preview"));
      await until("la marca en la vista previa", () =>
        view().evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--z-accent").trim().toLowerCase() === "#2563eb"),
      );
      await editor.getByRole("button", { name: "Volver a editar" }).click();
    });

    await test("editor de páginas: una imagen se sube desde el panel, se elige sola y se ve en la página", async () => {
      write([{ id: "photo", type: "Image", props: { src: "", alt: "Team" } }]);
      await until("la imagen en el lienzo", () => node("photo").count());
      await editor
        .getByRole("treeitem", { name: /Imagen/ })
        .first()
        .click();
      const input = editor.locator('.ze-image input[type="file"]');
      await input.setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("x") });
      await editor.getByRole("alert").getByText("notes.txt no es una imagen admitida").waitFor();
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><rect width="40" height="30"/></svg>';
      await input.setInputFiles({ name: "Our Team.svg", mimeType: "image/svg+xml", buffer: Buffer.from(svg) });
      await until("la ruta en el archivo", () => read()[0].props.src === "/img/our-team.svg");
      ok(existsSync(join(publicDir, "img/our-team.svg")), "el archivo no está en la carpeta pública");
      await until("la imagen pintada", () => node("photo").evaluate((el) => el.naturalWidth === 40));
      await editor.locator('.ze-media button[aria-pressed="true"][title="/img/our-team.svg"]').waitFor();
      ok((await editor.getByRole("alert").getByText("notes.txt").count()) === 0, "el aviso anterior sigue a la vista");
      write(PAGE.body);
      await until("la página del principio", () => node("cta").isVisible());
    });

    await test("editor de páginas: un bloque se renombra y se oculta, y sigue en la estructura y en el archivo", async () => {
      await editor.getByRole("treeitem", { name: /Botón/ }).focus();
      await editor.keyboard.press("F2");
      const field = editor.getByRole("textbox", { name: "Nombre del bloque" });
      await field.fill("Main action");
      await field.press("Enter");
      await until("el nombre en el archivo", () => read()[1].name === "Main action");
      const row = editor.getByRole("treeitem", { name: "Main action" });
      await row.click({ button: "right" });
      await editor.getByRole("menuitem", { name: "Ocultar de la página" }).click();
      await until("oculto en el archivo", () => read()[1].hidden === true);
      await until("fuera de la página", async () => (await node("cta").count()) === 0);
      await row.getByRole("img", { name: "Oculto" }).waitFor();
      await row.click();
      await editor.getByRole("tab", { name: "Avanzado" }).click();
      await editor.getByRole("switch", { name: "Sale en la página" }).click();
      await until("otra vez en la página", () => node("cta").isVisible());
      await until("sin `hidden` en el archivo", () => !("hidden" in read()[1]));
      await editor.getByRole("textbox", { name: "Nombre", exact: true }).fill("");
      await until("sin nombre", () => !("name" in read()[1]));
      await editor.getByRole("tab", { name: "Contenido" }).click();
    });

    await test("editor de páginas: sin fallos de accesibilidad ni errores", async () => {
      const audit = async (where) => {
        await editor.evaluate(axe);
        // Un color a medio cambiar no es el que se lee: se mide cuando terminan las transiciones.
        await editor.evaluate(() =>
          Promise.all(
            document
              .getAnimations()
              .filter((a) => a.effect.getComputedTiming().endTime !== Infinity)
              .map((a) => a.finished.catch(() => {})),
          ),
        );
        const found = await editor.evaluate(async () =>
          (
            await globalThis.axe.run(document, {
              iframes: false,
              runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
            })
          ).violations.map((v) => `${v.id}: ${v.nodes[0].target.join(" ")} (${v.nodes[0].failureSummary})`),
        );
        ok(!found.length, `${where}: ${found.join(" · ")}`);
      };
      for (const theme of ["dark", "light"]) {
        await editor.evaluate((t) => {
          document.documentElement.dataset.theme = t;
        }, theme);
        await node("cta").click();
        for (const tab of ["Contenido", "Estilo", "Avanzado"]) {
          await editor.getByRole("tab", { name: tab }).click();
          await audit(`${theme} ${tab}`);
        }
        for (const view of ["Añadir elementos", "Ajustes de la página", "Marca del proyecto", "Historial"]) {
          await editor.getByRole("button", { name: view, exact: true }).click();
          await audit(`${theme} ${view}`);
        }
      }
      await editor.getByRole("button", { name: "Plantillas", exact: true }).click();
      await audit("Plantillas");
      await editor.keyboard.press("Escape");
      ok(!problems.length, problems.join(" · "));
    });
  } finally {
    await editor.close();
    server.kill();
    rmSync(dir, { recursive: true, force: true });
  }
}
