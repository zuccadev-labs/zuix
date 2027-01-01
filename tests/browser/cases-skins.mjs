// Estilos visuales (`data-skin`) y las piezas que llegaron con ellos: menú en arco, pestañas de carpeta y anillo de
// partículas, en la pantalla `skins` de examples/app.
export default function ({ assert, poll, visible }) {
  const active = (page) =>
    page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent?.trim());
  return [
    {
      name: "data-skin (React): cada estilo cambia la zona, no lo de fuera, y las capas que se montan en <body> lo heredan",
      async run({ open, shot }) {
        const page = await open("skins");
        const look = (sel) =>
          page
            .locator(sel)
            .first()
            .evaluate((el) => {
              const s = getComputedStyle(el);
              return [s.borderTopLeftRadius, s.boxShadow, s.backgroundColor, s.borderTopWidth].join("|");
            });
        const outside = await look(".row .z-chip[aria-pressed=false], .row .z-chip");
        const seen = new Set();
        for (const skin of ["flat", "brutal", "soft", "terminal"]) {
          await page.locator(".row .z-chip", { hasText: skin }).click();
          await poll(() => page.evaluate((s) => document.getElementById("sk-zone").dataset.skin === s, skin), skin);
          seen.add(await look("#sk-zone .z-card"));
        }
        assert(seen.size === 4, `cuatro estilos, cuatro tarjetas distintas: ${seen.size}`);
        assert((await look(".row .z-chip[aria-pressed=false], .row .z-chip")) === outside, "fuera de la zona no cambia nada");
        await page.locator("#sk-zone").getByRole("button", { name: "Reset" }).click();
        await visible(page, "dialog.z-modal[open]");
        assert((await page.locator("dialog.z-modal[open]").getAttribute("data-skin")) === "terminal", "el diálogo hereda el estilo");
        await page.keyboard.press("Escape");
        await page.locator("#sk-zone").getByRole("combobox").click();
        await poll(
          () => page.evaluate(() => document.querySelector('[role="listbox"]')?.closest("[data-skin]")?.dataset.skin === "terminal"),
          "la lista hereda el estilo",
        );
        await page.keyboard.press("Escape");
        await shot(page, "skins-terminal");
      },
    },
    {
      name: "ArcMenu (React): abre, elige con teclado y ratón, Escape devuelve el foco y lo desactivado no responde",
      async run({ open, shot }) {
        const page = await open("skins");
        const handle = page.locator("#sk-arc .z-arc-menu__handle");
        const panel = "#sk-arc .z-arc-menu__panel:popover-open";
        const closed = () => poll(async () => (await page.locator(panel).count()) === 0, "se cierra");
        await handle.focus();
        await page.keyboard.press("Enter");
        await visible(page, panel);
        assert((await page.locator(`${panel} [aria-current="page"]`).textContent()).includes("Dashboard"), "marca el destino actual");
        await page.keyboard.press("Escape");
        await closed();
        await poll(async () => (await active(page)) === "Main menu", "el foco vuelve al botón");
        await handle.click();
        await visible(page, panel);
        const item = page.locator(`${panel} .z-arc-menu__item`, { hasText: "Activity" });
        await item.focus();
        await page.keyboard.press("Enter");
        await closed();
        await poll(async () => (await page.locator("#sk-place").textContent()) === "activity activity", "elige y avisa");
        await handle.click();
        await visible(page, panel);
        assert(await page.locator(`${panel} .z-arc-menu__item`, { hasText: "Offline" }).isDisabled(), "desactivado");
        // Todos los destinos quedan dentro de la ventana y sin pisarse.
        await poll(
          async () =>
            !(await page.locator(`${panel} .z-arc-menu__icon`).evaluateAll((els) => {
              const boxes = els.map((el) => el.getBoundingClientRect());
              return boxes.some(
                (a, i) =>
                  a.left < 0 ||
                  a.right > innerWidth ||
                  a.bottom > innerHeight ||
                  boxes.some((b, j) => j > i && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom),
              );
            })),
          "los destinos caben y no se pisan",
        );
        await shot(page, "arc-menu");
        await page.mouse.click(5, 5);
        await closed();
      },
    },
    {
      name: "Tabs de carpeta y ParticleRing (React): flechas, panel fundido con su pestaña y el anillo pinta sus partículas",
      async run({ open }) {
        const page = await open("skins");
        const tabs = page.locator('#sk-zone [role="tab"]');
        await tabs.first().click();
        await page.keyboard.press("ArrowRight");
        await poll(async () => (await tabs.nth(1).getAttribute("aria-selected")) === "true", "→ elige la segunda");
        const same = await page.evaluate(() => {
          const tab = document.querySelector('#sk-zone [role="tab"][aria-selected="true"]');
          const panel = document.querySelector('#sk-zone [role="tabpanel"]:not([hidden])');
          return { gap: Math.abs(tab.getBoundingClientRect().bottom - panel.getBoundingClientRect().top), text: panel.textContent };
        });
        assert(same.gap <= 1.5, `la pestaña toca su panel: ${same.gap}`);
        assert(same.text.includes("None"), "cambia el panel");
        await poll(
          async () => (await page.locator("#sk-zone .z-particle-ring__layer").first().getAttribute("d")).length > 500,
          "partículas",
        );
      },
    },
  ];
}
