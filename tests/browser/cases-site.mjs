// Binding de React (pantalla `?screen=site` de examples/app): Navbar, NavigationMenu, SkipLink,
// BottomNavigation, DotMatrix, Spinner con formas y efectos. Exporta una función que recibe los ayudantes de cases.mjs.
export default function ({ t, assert, poll, expectAttr, expectText }) {
  const screen = (open, options) => open("site", options);
  const isOpen = (page, selector) =>
    page
      .locator(selector)
      .first()
      .evaluate((el) => el.matches(":popover-open"));
  const focusMatches = (page, selector) => page.evaluate((s) => document.activeElement?.matches(s) ?? false, selector);

  return [
    {
      // Una captura de página entera de Chrome cambia el ancho a mitad (sin barra de desplazamiento, a 1440…). Desde el
      // cajón, cada ensanche vuelve a medir: la fila se mide con la lista en horizontal, no con la del cajón, y nunca
      // queda en fila desbordando.
      name: "Navbar: tras ensanchar poco a poco o pasar por 1440 px, en 390 no queda en fila desbordando (React)",
      async run({ open }) {
        const page = await screen(open, { width: 390, height: 800 });
        const nav = `${t("s-navbar")} .z-navbar`;
        const collapsed = async () => (await page.locator(nav).getAttribute("data-collapsed")) !== null;
        const overflow = () => page.locator(`${nav} .z-navbar__inner`).evaluate((el) => el.scrollWidth - el.clientWidth);
        const frames = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
        await poll(collapsed, "plegado en estrecho");
        for (let width = 400; width <= 700; width += 20) {
          await page.setViewportSize({ width, height: 800 });
          await frames();
          const over = await overflow();
          assert((await collapsed()) || over <= 1, `en fila a ${width} px y desborda ${over} px`);
        }
        for (const settle of [true, false]) {
          await page.setViewportSize({ width: 1440, height: 800 });
          if (settle) await poll(async () => !(await collapsed()), "en fila a 1440");
          await page.setViewportSize({ width: 390, height: 800 });
          await poll(collapsed, "plegado de nuevo a 390");
          await frames();
          assert(await collapsed(), "sigue plegado a 390 tras unos fotogramas");
        }
      },
    },
    {
      // Plegada y quieta, la barra no vuelve a medirse sola. Medir quita y repone `popover` en el menú: si el estilo con
      // la lista en `display: contents` se calcula midiendo y el siguiente ya sin `data-measuring`, arranca la
      // transición `display` del cajón (de contents a none), la lista ocupa sitio, el observador mide otra vez y así
      // sin parar (unas 11 veces por segundo en 0.6.0, con el cajón cerrado pintado en línea).
      name: "Navbar: plegada y sin cambios no vuelve a medirse en bucle ni anima el cajón cerrado (React)",
      async run({ open }) {
        const page = await screen(open, { width: 390, height: 800 });
        const nav = `${t("s-navbar")} .z-navbar`;
        await poll(async () => (await page.locator(nav).getAttribute("data-collapsed")) !== null, "plegado a 390");
        await page.waitForTimeout(1000);
        const { measures, running, shown } = await page.locator(nav).evaluate(async (header) => {
          let measures = 0;
          const mo = new MutationObserver((records) => {
            for (const r of records) if (r.oldValue === null) measures++;
          });
          // Medir pone y quita `data-measuring` en la misma tarea: se cuenta cada vez que se pone.
          mo.observe(header, { attributes: true, attributeFilter: ["data-measuring"], attributeOldValue: true });
          let running = 0;
          const menu = header.querySelector(".z-navbar__menu");
          const end = performance.now() + 1500;
          while (performance.now() < end) {
            await new Promise((r) => requestAnimationFrame(r));
            if (menu?.getAnimations().length) running++;
          }
          mo.disconnect();
          return { measures, running, shown: menu ? getComputedStyle(menu).display : "" };
        });
        assert(measures <= 1, `se midió ${measures} veces en 1,5 s sin cambiar nada`);
        assert(running === 0, `el cajón cerrado estuvo animándose en ${running} fotogramas`);
        assert(shown === "none", `el cajón cerrado se pinta con display: ${shown}`);
      },
    },
    {
      // En fila, la lista es `display: contents` y no tiene caja que observar: un cambio de contenido sin cambio de ancho
      // (una fuente que llega tarde, acciones que se cargan después) tiene que volver a medir la barra.
      name: "Navbar: vuelve a medir cuando el contenido crece o mengua sin cambiar el ancho (React)",
      async run({ open }) {
        const page = await screen(open, { width: 1440, height: 800 });
        const nav = `${t("s-navbar")} .z-navbar`;
        await poll(async () => (await page.locator(nav).getAttribute("data-collapsed")) === null, "en fila a 1440");
        await page.locator(`${nav} .z-navbar__actions`).evaluate((el) => {
          const wide = document.createElement("span");
          wide.className = "test-wide";
          wide.style.display = "inline-block";
          wide.style.inlineSize = "1600px";
          el.append(wide);
        });
        await poll(async () => (await page.locator(nav).getAttribute("data-collapsed")) !== null, "se pliega al crecer el contenido");
        await page.locator(`${nav} .test-wide`).evaluate((el) => el.remove());
        await poll(async () => (await page.locator(nav).getAttribute("data-collapsed")) === null, "vuelve a la fila al menguar");
      },
    },
    {
      name: "NavigationMenu: panel popover con aria-expanded, Escape devuelve el foco y salir lo cierra (React)",
      async run({ open }) {
        const page = await screen(open);
        const trigger = `${t("s-navmenu")} .z-navmenu__trigger >> nth=0`;
        await page.locator(t("s-navmenu")).scrollIntoViewIfNeeded();
        await page.focus(trigger);
        await page.keyboard.press("Enter");
        const panel = `${t("s-navmenu")} .z-navmenu__panel >> nth=0`;
        await poll(() => isOpen(page, panel), "el panel se abre");
        await expectAttr(page, trigger, "aria-expanded", "true");
        const box = await page.locator(panel).boundingBox();
        const tb = await page.locator(trigger).boundingBox();
        assert(box && tb && box.y >= tb.y + tb.height && box.y - (tb.y + tb.height) < 16, "el panel queda bajo su botón");
        await page.keyboard.press("Tab");
        assert(await focusMatches(page, ".z-navmenu__card"), "Tab entra en los enlaces del panel");
        await page.keyboard.press("Escape");
        await poll(async () => !(await isOpen(page, panel)), "Escape cierra");
        await poll(() => focusMatches(page, ".z-navmenu__trigger"), "el foco vuelve al botón");
        await expectAttr(page, trigger, "aria-expanded", "false");
        assert((await page.locator(`${t("s-navmenu")} [role=menu], ${t("s-navmenu")} [role=menuitem]`).count()) === 0, "sin roles de menú");
      },
    },
    {
      name: "Navbar: en fila a 1440 y en cajón a 390, con el NavigationMenu en vertical (React)",
      async run({ open }) {
        const wide = await screen(open);
        await expectAttr(wide, `${t("s-navbar")} .z-navbar`, "data-collapsed", null);
        assert(!(await wide.locator(`${t("s-navbar")} .z-navbar__toggle`).isVisible()), "sin botón de menú en ancho");
        const page = await screen(open, { width: 390, height: 800 });
        const nav = `${t("s-navbar")} .z-navbar`;
        await poll(async () => (await page.locator(nav).getAttribute("data-collapsed")) !== null, "plegado en estrecho");
        const toggle = `${t("s-navbar")} .z-navbar__toggle`;
        await page.click(toggle);
        const menu = `${t("s-navbar")} .z-navbar__menu`;
        await poll(() => isOpen(page, menu), "el cajón se abre");
        await expectAttr(page, toggle, "aria-expanded", "true");
        await expectAttr(page, `${menu} .z-navmenu`, "data-orientation", "vertical");
        const group = `${menu} .z-navmenu__trigger >> nth=0`;
        await page.click(group);
        await expectAttr(page, group, "aria-expanded", "true");
        assert(await page.locator(`${menu} .z-navmenu__card >> nth=0`).isVisible(), "el grupo se despliega en su sitio");
        await page.click(`${menu} .z-navmenu__card >> nth=0`);
        await poll(async () => !(await isOpen(page, menu)), "seguir un enlace cierra el cajón");
        await expectAttr(page, toggle, "aria-expanded", "false");
      },
    },
    {
      name: "SkipLink visible con el foco y lleva el foco al contenido; BottomNavigation mueve aria-current (React)",
      async run({ open }) {
        const page = await screen(open);
        const skip = t("s-skip");
        await page.focus(skip);
        await poll(async () => (await page.locator(skip).evaluate((el) => getComputedStyle(el).opacity)) === "1", "visible al enfocarse");
        await page.keyboard.press("Enter");
        await poll(() => page.evaluate(() => document.activeElement?.id === "site-main"), "el foco entra en el destino");
        await expectAttr(page, "#site-main", "tabindex", "-1");
        const items = `${t("s-bottomnav")} .z-bottomnav__item`;
        await expectAttr(page, `${items} >> nth=0`, "aria-current", "page");
        await page.click(`${items} >> nth=1`);
        await expectText(page, t("s-tab"), "search");
        await expectAttr(page, `${items} >> nth=1`, "aria-current", "page");
        await expectAttr(page, `${items} >> nth=0`, "aria-current", null);
        const name = await page.locator(`${items} >> nth=2`).evaluate((el) => el.textContent);
        assert(name.includes("3 unread"), `insignia con texto para lectores: ${name}`);
      },
    },
    {
      name: "DotMatrix y Spinner: estado con nombre, animación solo sin movimiento reducido (React)",
      async run({ open }) {
        const page = await screen(open);
        const mats = page.locator(`${t("s-dots")} .z-dotmatrix`);
        assert((await mats.count()) === 18, "18 patrones");
        assert((await mats.first().getAttribute("role")) === "status", "role=status");
        assert((await mats.first().locator(".z-dotmatrix__dot").count()) === 25, "rejilla 5 × 5");
        const running = (p) =>
          p
            .locator(`${t("s-dots")} .z-dotmatrix__dot:not([data-off])`)
            .first()
            .evaluate((el) => el.getAnimations().length);
        assert((await running(page)) > 0, "anima sin preferencia");
        const still = await screen(open, { reducedMotion: "reduce" });
        assert((await running(still)) === 0, "quieto con movimiento reducido");
        const rest = await still
          .locator(`${t("s-dots")} .z-dotmatrix__dot`)
          .evaluateAll((els) => new Set(els.slice(0, 25).map((e) => getComputedStyle(e).opacity)).size);
        assert(rest > 1, "el fotograma quieto conserva el dibujo del patrón");
      },
    },
    {
      name: "Efectos: texto entero para lectores, capas aria-hidden y pausa fuera de pantalla (React)",
      async run({ open }) {
        const page = await screen(open, { height: 400 });
        const text = t("s-text");
        await expectText(page, `${text} .z-sr-only`, "Interfaces that feel native");
        await expectAttr(page, `${text} .z-texteffect__text`, "aria-hidden", "true");
        await expectAttr(page, `${t("s-beam")} .z-beam__ring`, "aria-hidden", "true");
        await expectAttr(page, `${t("s-backdrop")} .z-backdrop__layer`, "aria-hidden", "true");
        await page.locator(t("s-navbar")).scrollIntoViewIfNeeded();
        await poll(async () => (await page.locator(t("s-beam")).getAttribute("data-offscreen")) !== null, "en pausa fuera de pantalla");
        await page.locator(t("s-beam")).scrollIntoViewIfNeeded();
        await poll(async () => (await page.locator(t("s-beam")).getAttribute("data-offscreen")) === null, "se reanuda al verse");
        const glow = page.locator(t("s-glow"));
        const b = await glow.boundingBox();
        await page.mouse.move(b.x + 30, b.y + 20);
        await page.mouse.move(b.x + 40, b.y + 24);
        await poll(
          async () => (await glow.evaluate((el) => el.style.getPropertyValue("--z-glow-x"))) === "40px",
          "el brillo sigue al puntero",
        );
      },
    },
  ];
}
