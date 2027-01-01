// Sin framework: estilos visuales (`data-skin`), menú en arco y anillo de partículas.
export default async function ({ page, test, ok, card, settle }) {
  await test("ArcMenu: abre sin código, Escape devuelve el foco y elegir un destino lo cierra", async () => {
    const menu = card("ArcMenu").locator(".z-arc-menu").first();
    const handle = menu.locator(".z-arc-menu__handle");
    const isOpen = () => menu.locator(".z-arc-menu__panel").evaluate((el) => el.matches(":popover-open"));
    await handle.focus();
    await page.keyboard.press("Enter");
    await settle();
    ok(await isOpen(), "Intro lo abre");
    await page.keyboard.press("Escape");
    await settle();
    ok(!(await isOpen()), "Escape lo cierra");
    ok(await handle.evaluate((el) => document.activeElement === el), "el foco vuelve al botón");
    await handle.click();
    await settle();
    await menu.locator(".z-arc-menu__item").first().click();
    await settle();
    ok(!(await isOpen()), "elegir lo cierra");
  });
  await test("ParticleRing: el modo DOM pinta las partículas y las oculta al lector", async () => {
    const svg = card("ParticleRing").locator(".z-particle-ring__svg").first();
    ok((await svg.locator(".z-particle-ring__layer").first().getAttribute("d")).length > 500, "partículas");
    ok(await svg.evaluate((el) => !!el.closest('[aria-hidden="true"]')), "decorativo");
  });
  await test("data-skin: confirm() toma el estilo de la zona desde la que se abre", async () => {
    await page.evaluate(async () => {
      const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href: "/tokens/dist/skins.css" });
      await new Promise((resolve) => {
        link.onload = resolve;
        document.head.append(link);
      });
      const zone = document.createElement("div");
      zone.id = "skin-zone";
      zone.dataset.skin = "brutal";
      zone.innerHTML = '<button type="button" class="z-btn">Delete</button>';
      document.body.append(zone);
      zone.firstElementChild.focus();
      const { confirm } = await import("/zui/dist/zui.dom.js");
      void confirm({ title: "Delete?" });
    });
    await settle();
    const dialog = page.locator("dialog.z-confirm[open]");
    ok((await dialog.getAttribute("data-skin")) === "brutal", "hereda el estilo");
    ok((await dialog.evaluate((el) => getComputedStyle(el).borderTopLeftRadius)) === "0px", "y lo aplica");
    await page.keyboard.press("Escape");
    await page.evaluate(() => document.getElementById("skin-zone").remove());
  });
}
