// Editor de páginas (editor/) de punta a punta, con su comando y un archivo de verdad: lo que hace la persona llega al
// archivo, lo que escribe el agente llega al lienzo, y si coinciden nadie pierde nada sin decidirlo.
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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
  const server = spawn(process.execPath, [join(root, "editor/dist/cli.mjs"), file]);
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
      await until("la versión del agente", () =>
        node("title")
          .textContent()
          .then((t) => t === "Hello"),
      );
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
      const box = await target.boundingBox();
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

    await test("editor de páginas: la vista previa es la página sola", async () => {
      await editor.getByRole("button", { name: "Vista previa" }).click();
      const view = () => editor.frames().find((f) => f.url().includes("?preview"));
      await until("la página en la vista previa", () => view().getByRole("heading", { name: "Hello" }).first().isVisible());
      ok((await view().locator(".ze-layer, .ze-add").count()) === 0, "quedan piezas del editor");
      await editor.getByRole("button", { name: "Volver a editar" }).click();
      ok((await editor.locator(".ze-preview").count()) === 0, "no se cerró");
    });

    await test("editor de páginas: sin fallos de accesibilidad ni errores", async () => {
      const audit = async (where) => {
        await editor.evaluate(axe);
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
        for (const view of ["Añadir elementos", "Ajustes de la página", "Historial"]) {
          await editor.getByRole("button", { name: view, exact: true }).click();
          await audit(`${theme} ${view}`);
        }
      }
      ok(!problems.length, problems.join(" · "));
    });
  } finally {
    await editor.close();
    server.kill();
    rmSync(dir, { recursive: true, force: true });
  }
}
