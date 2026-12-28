// Tarjetas de la 0.5 sin framework: portadas con semilla (la tesela viene en el marcado; setBackdropPattern la cambia
// y hydrate la escribe si falta), enlace extendido de FeatureCard y ModelPicker sobre el Menu de `zui/dom`
// (interruptor con Espacio sin cerrar, opción elegida con la marca al final).

export default async function ({ page, test, ok, card, settle }) {
  await test("Backdrop sin React: tesela de la semilla, hydrate la escribe si falta y setBackdropPattern la cambia", async () => {
    const result = await page.evaluate(async () => {
      const dom = await import("/zui/dist/zui.dom.js");
      const box = document.createElement("div");
      box.setAttribute("data-z-dom", "");
      box.innerHTML =
        '<div class="z-backdrop" data-pattern="stars" data-seed="7"><div class="z-backdrop__layer" aria-hidden="true"></div><div class="z-backdrop__content"></div></div>';
      document.body.append(box);
      dom.hydrate(box);
      const el = box.firstElementChild;
      const first = el.style.getPropertyValue("--z-pattern-tile");
      dom.setBackdropPattern(el, "contours", 3);
      const second = el.style.getPropertyValue("--z-pattern-tile");
      dom.setBackdropPattern(el, "mesh", 3);
      const mesh = [el.style.getPropertyValue("--z-mesh-x1"), el.style.getPropertyValue("--z-pattern-tile")];
      dom.setBackdropPattern(el, "grid");
      const cleared = el.style.getPropertyValue("--z-mesh-x1") + el.style.getPropertyValue("--z-pattern-tile");
      box.remove();
      return { first, second, mesh, cleared, pattern: el.dataset.pattern, seed: el.dataset.seed ?? null };
    });
    ok(result.first.includes("data:image/svg+xml"), "hydrate escribe la tesela de la semilla");
    ok(result.second && result.second !== result.first, "otro patrón, otra tesela");
    ok(/%$/.test(result.mesh[0]) && !result.mesh[1], `malla: manchas sin tesela (${result.mesh})`);
    ok(result.cleared === "" && result.pattern === "grid" && result.seed === null, "sin semilla vuelve a la hoja");
    const stars = card("FeatureCard").locator(".z-backdrop").first();
    const inline = await stars.evaluate((el) => el.style.getPropertyValue("--z-pattern-tile"));
    ok(inline.includes("data:image/svg+xml"), "el contrato trae la tesela en el marcado");
  });

  await test("FeatureCard sin React: un solo enlace cuya zona de clic cubre la tarjeta", async () => {
    const feature = card("FeatureCard").locator(".z-feature-card").first();
    await feature.scrollIntoViewIfNeeded();
    ok((await feature.locator("a").count()) === 1, "un solo enlace");
    const box = await feature.boundingBox();
    const hit = await page.evaluate(
      ([x, y]) => document.elementFromPoint(x, y)?.closest("a")?.className ?? "",
      [box.x + box.width * 0.8, box.y + 12],
    );
    ok(hit.includes("z-card__link"), `la portada pertenece al enlace (${hit})`);
  });

  await test("PricingComparison sin React: cabeceras por plan, fila y sección, y la primera columna queda fija al desplazar", async () => {
    const wrap = card("PricingComparison").locator(".z-pricing-comparison__wrap").first();
    await wrap.scrollIntoViewIfNeeded();
    const result = await wrap.evaluate((el) => {
      const width = el.style.width;
      el.style.width = "340px";
      el.scrollLeft = 120;
      const feature = el.querySelector(".z-pricing-comparison__feature");
      const out = {
        scopes: ["col", "row", "rowgroup"].map((s) => el.querySelectorAll(`th[scope="${s}"]`).length),
        moved: el.scrollLeft,
        offset: Math.round(feature.getBoundingClientRect().left - el.getBoundingClientRect().left - el.clientLeft),
        opaque: getComputedStyle(feature).backgroundColor,
        excluded: el.querySelector("td:not([data-included]) .z-sr-only")?.textContent,
      };
      el.scrollLeft = 0;
      el.style.width = width;
      return out;
    });
    ok(result.scopes.join() === "4,5,2", `cabeceras: ${result.scopes}`);
    ok(result.moved === 120 && result.offset === 0, `columna fija: ${JSON.stringify(result)}`);
    ok(/^rgb\(/.test(result.opaque), `columna opaca: ${result.opaque}`);
    ok(result.excluded === "Not included", "la raya se lee");
  });

  await test("tabla cortada: entra en el orden de tabulación solo si esconde columnas y no tiene nada enfocable dentro", async () => {
    const wrap = card("PricingComparison").locator(".z-pricing-comparison__wrap").first();
    await wrap.scrollIntoViewIfNeeded();
    // Con la máquina cargada el ResizeObserver llega después de `settle`: espera al valor y, si no llega, da las medidas.
    const tab = async (width, expected, message) => {
      await wrap.evaluate((el, w) => {
        el.style.width = w;
      }, width);
      await settle();
      const handle = await wrap.elementHandle();
      const reached = await page
        .waitForFunction(([el, value]) => el.getAttribute("tabindex") === value, [handle, expected], { timeout: 3000 })
        .catch(() => null);
      const seen = await wrap.evaluate((el) => [el.getAttribute("tabindex"), el.scrollWidth, el.clientWidth]);
      ok(reached, `${message}: tabindex, contenido y ancho ${JSON.stringify(seen)}`);
    };
    await tab("340px", null, "con botones dentro, sin parada propia");
    await wrap.evaluate((el) => {
      for (const action of el.querySelectorAll(".z-pricing-comparison__action")) action.remove();
    });
    await tab("341px", "0", "sin nada enfocable, se enfoca");
    await wrap.evaluate((el) => {
      el.style.minWidth = "1200px";
    });
    await tab("1200px", null, "al caber, deja de enfocarse");
  });

  await test("Rating, ReviewSummary y PricingCard sin React: el icono lleva su color y no el del texto", async () => {
    const same = await page.evaluate(() =>
      [".z-rating__layer--filled", ".z-review-summary__star", ".z-pricing-card__feature[data-included]"].filter((selector) => {
        const icon = document.querySelector(`${selector} > z-icon`);
        return !icon || getComputedStyle(icon).color === getComputedStyle(icon.parentElement).color;
      }),
    );
    ok(!same.length, `con el color del texto: ${same}`);
  });

  await test("ModelPicker sin React: Espacio cambia un interruptor sin cerrar y la opción elegida lleva la marca al final", async () => {
    await page.reload();
    await page.waitForFunction(() => customElements.get("z-icon") && document.querySelector('[data-component="ModelPicker"]'));
    await settle();
    const trigger = card("ModelPicker").locator("button.z-model-picker");
    await trigger.scrollIntoViewIfNeeded();
    await trigger.click();
    await page.waitForFunction(() => document.querySelector("#models")?.matches(":popover-open"), null, { timeout: 3000 });
    const auto = page.locator('#models [role="menuitemcheckbox"]', { hasText: "Auto" });
    ok((await auto.getAttribute("aria-checked")) === "false", "Auto apagado");
    await auto.focus();
    await page.keyboard.press(" ");
    await page.waitForFunction(
      () => document.querySelector('#models [role="menuitemcheckbox"]')?.getAttribute("aria-checked") === "true",
      null,
      {
        timeout: 3000,
      },
    );
    ok(await page.locator("#models").evaluate((el) => el.matches(":popover-open")), "el menú sigue abierto");
    const chosen = page.locator('#models [role="menuitemradio"][aria-checked="true"]');
    ok((await chosen.locator(".z-menu__check[data-end]").count()) === 1, "marca al final del elegido");
    await page.keyboard.press("Escape");
  });
}
