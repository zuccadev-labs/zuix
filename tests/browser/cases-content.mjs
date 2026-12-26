// Binding de React (pantalla `?screen=content` de examples/app): Tree con selección múltiple, casillas y
// renombrar, las piezas de contenido y el acabado de cristal de los iconos. Exporta una función que recibe los ayudantes de cases.mjs.
export default function ({ t, assert, poll, expectAttr, expectText }) {
  const screen = (open) => open("content");
  const press = async (page, ...keys) => {
    for (const key of keys) await page.keyboard.press(key);
  };
  const activeMatches = (page, selector, message) =>
    poll(() => page.evaluate((s) => document.activeElement?.matches(s) ?? false, selector), message ?? `foco en ${selector}`);

  return [
    {
      name: "Tree: casillas en cascada, selección múltiple y renombrar (React)",
      async run({ open }) {
        const page = await screen(open);
        const item = (id) => `${t("c-tree")} [role=treeitem][data-value="${id}"]`;
        await expectAttr(page, item("photos"), "aria-checked", "mixed");
        await page.click(`${item("photos/2026")} > .z-tree__row .z-tree__check`);
        await expectAttr(page, item("photos"), "aria-checked", "true", "el hijo deshabilitado no cuenta");
        await expectText(page, t("c-tree-checked"), "photos,photos/2025,photos/2026");
        await page.focus(item("photos"));
        await press(page, " ");
        await expectText(page, t("c-tree-checked"), "none");
        await expectAttr(page, `${t("c-tree")} [role=tree]`, "aria-multiselectable", "true");
        await press(page, "ArrowDown", "ArrowUp", "Shift+ArrowDown", "Shift+ArrowDown");
        await expectText(page, t("c-tree-selected"), "photos,photos/2025,photos/2026");
        await page.click(`${item("music")} .z-tree__label`, { modifiers: ["ControlOrMeta"] });
        await expectText(page, t("c-tree-selected"), "photos,photos/2025,photos/2026,music");
        await press(page, "Control+a");
        await expectText(page, t("c-tree-selected"), "photos,photos/2025,photos/2026,music,notes", "Ctrl+A sin el deshabilitado");
        await page.focus(item("notes"));
        await press(page, "F2");
        const input = `${item("notes")} .z-tree__rename`;
        await activeMatches(page, input, "el foco entra en el campo");
        await page.fill(input, "Journal");
        await press(page, "Enter");
        await expectText(page, `${item("notes")} .z-tree__label`, "Journal");
        await activeMatches(page, item("notes"), "el foco vuelve al nodo");
        await page.dblclick(`${item("notes")} .z-tree__label`);
        await page.fill(input, "Nope");
        await press(page, "Escape");
        await expectText(page, `${item("notes")} .z-tree__label`, "Journal", "Escape cancela");
        assert((await page.locator(input).count()) === 0, "el campo se quita");
      },
    },
    {
      name: "JsonTree: tipos, Map y Set, truncado, teclado y ruta (React)",
      async run({ open }) {
        const page = await screen(open);
        const node = (path) => `${t("c-json")} [role=treeitem][data-value='${path}']`;
        await expectText(page, `${node("$.roles")} > .z-tree__row .z-jsontree__value`, "Set(2)");
        await expectText(page, `${node('$.limits.get("api")')} .z-jsontree__value`, "1000n");
        const summary = page.locator(`${node("$.summary")} .z-jsontree__value`);
        assert((await summary.textContent()).endsWith('…"'), "cadena larga truncada");
        assert((await summary.getAttribute("title")).includes("platform"), "texto completo en title");
        await page.focus(node("$"));
        await press(page, "ArrowDown", "ArrowDown", "Enter");
        await expectText(page, t("c-json-path"), "$.name");
        await page.focus(node("$.tags"));
        await press(page, "ArrowLeft");
        await expectAttr(page, node("$.tags"), "aria-expanded", "false");
      },
    },
    {
      name: "Stepper con paneles: Siguiente, Anterior, foco y lo escrito se conserva (React)",
      async run({ open }) {
        const page = await screen(open);
        const root = t("c-stepper");
        await page.fill(`${root} input`, "Borealis");
        await page.click(`${root} [data-step="next"]`);
        await expectText(page, t("c-stepper-value"), "1");
        await activeMatches(page, `${root} .z-stepper__panel:not([hidden])`, "el foco va al panel nuevo");
        await expectAttr(page, `${root} .z-stepper__step:nth-child(2)`, "aria-current", "step");
        await page.click(`${root} [data-step="prev"]`);
        assert((await page.inputValue(`${root} input`)) === "Borealis", "el panel oculto conserva lo escrito");
        await page.click(`${root} [data-step="next"]`);
        await page.click(`${root} [data-step="next"]`);
        await expectText(page, `${root} [data-step="next"]`, "Finish");
        await page.click(`${root} [data-step="next"]`);
        await expectText(page, `${root} .z-stepper__panel[data-completed]`, "All set.");
        assert((await page.locator(`${root} .z-stepper__nav`).count()) === 0, "sin botones al terminar");
      },
    },
    {
      name: "Breadcrumb colapsado: menú con las migas del medio y separador propio (React)",
      async run({ open }) {
        const page = await screen(open);
        const root = t("c-breadcrumb");
        const more = `${root} .z-breadcrumb__more`;
        assert((await page.locator(`${root} .z-breadcrumb__item`).count()) === 3, "Home, «…» y la actual");
        await expectText(page, `${root} .z-breadcrumb__separator >> nth=0`, "/");
        await page.focus(more);
        await press(page, "Enter");
        await activeMatches(page, ".z-menu .z-menu__item", "el foco entra en el menú");
        await press(page, "ArrowDown", "Enter");
        await expectText(page, t("c-breadcrumb-value"), "Projects");
        await activeMatches(page, more, "el foco vuelve al botón");
      },
    },
    {
      name: "Breadcrumb colapsado con href: las migas del menú son enlaces y Ctrl o ⌘ + clic abre otra pestaña (React)",
      async run({ open }) {
        const page = await screen(open);
        const root = t("c-breadcrumb-links");
        // Las mismas migas están en el HTML para un buscador, pero no existen para el teclado ni para un lector de pantalla.
        const copy = page.locator(`${root} [data-collapsed] ul[hidden] a`);
        assert((await copy.count()) === 3 && !(await copy.first().isVisible()), "migas ocultas en el HTML, sin verse");
        const nav = page.locator(`${root} nav`);
        const visible = await nav.getByRole("link").count();
        assert(visible === (await nav.locator("a.z-breadcrumb__link").count()), `${visible} enlaces accesibles: solo las migas visibles`);
        await page.locator(`${root} .z-breadcrumb__more`).focus();
        await press(page, "Tab");
        assert(!(await page.evaluate(() => document.activeElement?.closest("ul[hidden]"))), "Tab no entra en las migas ocultas");
        await page.click(`${root} .z-breadcrumb__more`);
        const items = page.locator('.z-menu [role="menuitem"]');
        await items.first().waitFor();
        const links = await items.evaluateAll((list) => list.map((a) => [a.tagName, a.getAttribute("href")]));
        assert(
          JSON.stringify(links) ===
            JSON.stringify([
              ["A", "?crumb=workspace"],
              ["A", "?crumb=projects"],
              ["A", "?crumb=atlas"],
            ]),
          `migas del menú: ${JSON.stringify(links)}`,
        );
        const before = page.url();
        const [tab] = await Promise.all([page.context().waitForEvent("page"), items.first().click({ modifiers: ["ControlOrMeta"] })]);
        await tab.waitForLoadState();
        assert(new URL(tab.url()).searchParams.get("crumb") === "workspace", `la pestaña nueva abre ${tab.url()}`);
        assert(page.url() === before, "la página de origen no navega");
        await tab.close();
      },
    },
    {
      name: "Accordion tarjeta: siempre una abierta, aria-disabled en la abierta e item deshabilitado (React)",
      async run({ open }) {
        const page = await screen(open);
        const trigger = (i) => `${t("c-accordion")} .z-accordion__trigger >> nth=${i}`;
        await expectAttr(page, trigger(0), "aria-disabled", "true");
        await page.locator(trigger(0)).click({ force: true });
        await expectText(page, t("c-accordion-value"), "plan", "la abierta no se cierra");
        await page.click(trigger(1));
        await expectText(page, t("c-accordion-value"), "seats");
        await expectAttr(page, trigger(1), "aria-disabled", "true");
        await page.focus(trigger(1));
        await press(page, "ArrowDown");
        await activeMatches(
          page,
          `${t("c-accordion")} .z-accordion__item[data-value="plan"] .z-accordion__trigger`,
          "salta la deshabilitada",
        );
        assert(await page.locator(trigger(2)).isDisabled(), "item deshabilitado");
      },
    },
    {
      name: "Icon effect=glass: capas, tono, ids únicos y vuelta a plano (React)",
      async run({ open }) {
        const page = await screen(open);
        const card = t("c-icons");
        const pick = (text) => page.locator(`${card} .z-segmented__item`, { hasText: new RegExp(`^\\s*${text}\\s*$`) }).click();
        const state = () =>
          page.evaluate((sel) => {
            const svgs = [...document.querySelectorAll(`${sel} .app-icon-row svg.z-icon[data-icon]`)];
            const ids = svgs.flatMap((s) => [...s.querySelectorAll("[id]")].map((el) => el.id));
            const foreign = svgs.flatMap((s) => {
              const own = new Set([...s.querySelectorAll("[id]")].map((el) => el.id));
              return [...s.querySelectorAll("use, [fill^='url'], [clip-path], [mask], [filter]")]
                .flatMap((el) => [
                  el.getAttribute("href"),
                  el.getAttribute("fill"),
                  el.getAttribute("clip-path"),
                  el.getAttribute("mask"),
                  el.getAttribute("filter"),
                ])
                .map((v) => v?.match(/^#(.+)$|^url\(#(.+)\)$/))
                .filter(Boolean)
                .map((m) => m[1] ?? m[2])
                .filter((id) => !own.has(id));
            });
            return {
              count: svgs.length,
              glass: svgs.filter((s) => s.dataset.effect === "glass").length,
              tones: [...new Set(svgs.map((s) => s.dataset.tone ?? "none"))],
              ids: ids.length,
              unique: new Set(ids).size,
              foreign,
              named: svgs.every((s) => s.getAttribute("role") === "img" && s.getAttribute("aria-label")),
            };
          }, card);
        const glass = await state();
        assert(glass.count === 30 && glass.glass === 30, `30 iconos de cristal: ${JSON.stringify(glass)}`);
        assert(glass.ids > 0 && glass.ids === glass.unique, `ids únicos: ${glass.unique} de ${glass.ids}`);
        assert(!glass.foreign.length, `referencias fuera de su SVG: ${glass.foreign.slice(0, 3)}`);
        assert(glass.named, "las capas no quitan el nombre accesible");
        await page.locator(`${card} select[aria-label="Tone"]`).selectOption("danger");
        await poll(async () => (await state()).tones.join() === "danger", "el tono pasa a danger");
        await pick("Solid");
        await poll(
          () => page.evaluate((sel) => document.querySelector(`${sel} svg[data-icon="calendar"]`)?.dataset.variant === "solid", card),
          "variante solid",
        );
        await pick("Flat");
        await poll(async () => {
          const s = await state();
          return s.glass === 0 && s.ids === 0 && s.tones.join() === "none";
        }, "vuelve a plano, sin capas ni ids");
      },
    },
  ];
}
