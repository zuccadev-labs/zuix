// Fondos animados sin framework: los movimientos de Backdrop (`data-motion`) y Wallpaper (escena tras el cristal
// esmeralda). Solo se anima con movimiento permitido, se detiene fuera de pantalla y desaparece con colores forzados.

export default async function ({ page, test, ok, card, settle }) {
  /** Animación, opacidad y presencia de las dos capas del dibujo de una escena. */
  const layers = (scene) =>
    scene.evaluate((el) => {
      const layer = el.querySelector(".z-backdrop__layer");
      const before = getComputedStyle(layer, "::before");
      const after = getComputedStyle(layer, "::after");
      return {
        before: before.animationName,
        beforeState: before.animationPlayState,
        after: after.content === "none" ? null : after.animationName,
        afterOpacity: after.opacity,
        layer: getComputedStyle(layer).animationName,
        display: getComputedStyle(layer).display,
      };
    });

  await test("Backdrop: parallax mueve dos capas, twinkle las alterna y breathe respira; nada con movimiento reducido", async () => {
    const box = await page.evaluate(() => {
      const host = document.createElement("div");
      host.id = "bg-motion";
      host.setAttribute("data-z-dom", "");
      host.innerHTML = ["parallax", "twinkle", "breathe", "drift"]
        .map(
          (m) =>
            `<div class="z-backdrop" data-pattern="stars" data-seed="5" data-animated data-motion="${m}" style="block-size:120px"><div class="z-backdrop__layer" aria-hidden="true"></div><div class="z-backdrop__content"></div></div>`,
        )
        .join("");
      document.querySelector('[data-component="Wallpaper"]').append(host);
      return host.id;
    });
    const host = page.locator(`#${box}`);
    await host.scrollIntoViewIfNeeded();
    await page.evaluate(async () => (await import("/zui/dist/zui.dom.js")).hydrate(document.getElementById("bg-motion")));
    const [parallax, twinkle, breathe] = await Promise.all([0, 1, 2].map((i) => layers(host.locator(".z-backdrop").nth(i))));
    ok(parallax.before === "z-backdrop-drift" && parallax.after === "z-backdrop-drift-far", `parallax: ${JSON.stringify(parallax)}`);
    ok(twinkle.before === "z-backdrop-twinkle" && twinkle.after === "z-backdrop-twinkle", `twinkle: ${JSON.stringify(twinkle)}`);
    ok(
      breathe.layer === "z-backdrop-breathe" && breathe.before === "z-backdrop-swell" && breathe.after === null,
      `breathe: ${JSON.stringify(breathe)}`,
    );
    await page.emulateMedia({ reducedMotion: "reduce" });
    try {
      const still = await Promise.all([0, 1, 2].map((i) => layers(host.locator(".z-backdrop").nth(i))));
      ok(
        still.every((l) => l.before === "none" && l.layer === "none" && (l.after === null || l.after === "none")),
        `con movimiento reducido no se anima: ${JSON.stringify(still)}`,
      );
      ok(Number(still[1].afterOpacity) === 0, `twinkle quieto no dobla el dibujo (opacidad ${still[1].afterOpacity})`);
    } finally {
      await page.emulateMedia({ reducedMotion: null });
      await host.evaluate((el) => el.remove());
    }
  });

  await test("Wallpaper: escena animada tras el cristal esmeralda, en pausa fuera de pantalla y fuera con colores forzados", async () => {
    const walls = card("Wallpaper").locator(".z-wallpaper");
    const first = walls.first();
    await first.scrollIntoViewIfNeeded();
    await settle();
    const info = await first.evaluate((el) => {
      const scene = el.querySelector(":scope > .z-wallpaper__scene");
      const glass = el.querySelector(":scope > .z-wallpaper__glass");
      return {
        hidden: [scene?.getAttribute("aria-hidden"), glass?.getAttribute("aria-hidden")],
        motion: scene?.dataset.motion,
        tile: scene?.style.getPropertyValue("--z-pattern-tile").includes("data:image/svg+xml"),
        glassBg: glass ? getComputedStyle(glass).backgroundColor : null,
        pointer: glass ? getComputedStyle(glass).pointerEvents : null,
        order: [...el.children].map((c) => c.className),
      };
    });
    ok(
      info.hidden.every((v) => v === "true"),
      `escena y cristal aria-hidden (${info.hidden})`,
    );
    ok(info.motion === "parallax" && info.tile, `parallax con la tesela de la semilla (${JSON.stringify(info)})`);
    ok(info.glassBg && info.glassBg !== "rgba(0, 0, 0, 0)" && info.pointer === "none", `cristal teñido y sin puntero (${info.glassBg})`);
    ok(info.order.at(-1) === "z-wallpaper__content", `el contenido va encima (${info.order})`);
    const live = await layers(first.locator(".z-wallpaper__scene"));
    ok(live.before === "z-backdrop-drift" && live.beforeState === "running", `la escena se mueve (${JSON.stringify(live)})`);

    const noGlass = await walls.evaluateAll(
      (all) => all.find((w) => w.dataset.glass === "none")?.querySelector(".z-wallpaper__glass") ?? "sin",
    );
    ok(noGlass === "sin", "glass=none no pinta cristal");

    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForFunction(
      () => document.querySelector('[data-component="Wallpaper"] .z-wallpaper__scene')?.hasAttribute("data-offscreen"),
      null,
      { timeout: 5000 },
    );
    const paused = await layers(first.locator(".z-wallpaper__scene"));
    ok(paused.beforeState === "paused", `fuera de pantalla en pausa (${paused.beforeState})`);

    await first.scrollIntoViewIfNeeded();
    await page.emulateMedia({ forcedColors: "active" });
    try {
      const shown = await first.evaluate((el) =>
        [":scope > .z-wallpaper__scene", ":scope > .z-wallpaper__glass"].map((s) => getComputedStyle(el.querySelector(s)).display),
      );
      ok(
        shown.every((d) => d === "none"),
        `con colores forzados no hay escena ni cristal (${shown})`,
      );
    } finally {
      await page.emulateMedia({ forcedColors: null });
    }
  });
}
