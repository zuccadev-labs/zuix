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
      await editor.getByRole("combobox", { name: "variant" }).click();
      await editor.keyboard.press("Escape");
      await editor.getByRole("combobox", { name: "variant" }).click();
      await editor.getByRole("option", { name: "Fantasma" }).click();
      await until("la variante en el archivo", () => read()[1].props.variant === "ghost");
      await editor.keyboard.press("Control+z");
      await until("deshacer la variante", () => read()[1].props.variant === "primary");
      await editor.getByRole("button", { name: "Duplicar" }).click();
      await until("la copia en el archivo", () => read().length === 3 && read()[2].id !== "cta");
      // El foco estaba en el panel; tras elegir en el lienzo, los atajos siguen llegando al editor.
      await node("title").click();
      await until("el foco en el editor", () => editor.evaluate(() => document.activeElement?.className === "ze-stage"));
      await editor.keyboard.press("Control+z");
      await until("deshacer en el archivo", () => read().length === 2);
      await editor.getByRole("button", { name: "Paragraph", exact: true }).click();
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

    await test("editor de páginas: sin fallos de accesibilidad ni errores", async () => {
      await node("cta").click();
      for (const tab of ["Bloques", "Estructura"]) {
        await editor.getByRole("tab", { name: tab }).click();
        await editor.evaluate(axe);
        const found = await editor.evaluate(async () =>
          (
            await globalThis.axe.run(document, {
              iframes: false,
              runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
            })
          ).violations.map((v) => `${v.id}: ${v.nodes[0].target.join(" ")}`),
        );
        ok(!found.length, `${tab}: ${found.join(" · ")}`);
      }
      ok(!problems.length, problems.join(" · "));
    });
  } finally {
    await editor.close();
    server.kill();
    rmSync(dir, { recursive: true, force: true });
  }
}
