// Acabado de cristal de <z-icon> (effect="glass"), sin framework: el atributo, la propiedad CSS --z-icon-effect
// heredada de un contenedor, los cambios en vivo de effect y tone, ids únicos entre iconos de la misma página, que
// el cristal pinta color de verdad, y colores forzados (vuelve al icono plano en currentColor).
export default async function ({ page, test, ok, browserName, Unverifiable }) {
  const host = async (html) =>
    page.evaluate((markup) => {
      document.getElementById("glass-host")?.remove();
      const div = document.createElement("div");
      div.id = "glass-host";
      // En la capa superior: en la pasada completa, lo fijo o pegajoso que dejan otros casos taparía la captura.
      div.popover = "manual";
      div.style.cssText =
        "position: fixed; inset: 0 auto auto 0; margin: 0; border: 0; padding: 8px; background: var(--z-canvas); color: var(--z-fg)";
      div.innerHTML = markup;
      document.body.append(div);
      div.showPopover();
    }, html);
  /** Estado de cada <z-icon> del anfitrión: acabado, tono y número de capas. */
  const icons = () =>
    page.evaluate(() =>
      [...document.querySelectorAll("#glass-host z-icon")].map((el) => {
        const svg = el.querySelector("svg");
        return {
          id: el.id,
          effect: svg?.getAttribute("data-effect") ?? "flat",
          tone: svg?.getAttribute("data-tone") ?? null,
          uses: svg?.querySelectorAll("use").length ?? 0,
        };
      }),
    );
  const byId = async (id) => (await icons()).find((i) => i.id === id);

  await test("cristal · effect=glass dibuja las capas; sin effect sigue plano", async () => {
    await host('<z-icon id="a" name="calendar" size="48" effect="glass"></z-icon><z-icon id="b" name="calendar" size="48"></z-icon>');
    const [a, b] = await icons();
    ok(a.effect === "glass" && a.tone === "accent" && a.uses >= 6, `glass: ${JSON.stringify(a)}`);
    ok(b.effect === "flat" && b.uses === 0, `plano: ${JSON.stringify(b)}`);
    const plain = await page.evaluate(() => document.querySelector("#glass-host #b svg").outerHTML);
    ok(!/<defs|data-effect/.test(plain), "el icono plano no lleva capas");
  });

  await test("cristal · --z-icon-effect: glass en un contenedor pasa a cristal los iconos sin effect propio", async () => {
    await host(`<div style="--z-icon-effect: glass">
        <z-icon id="in" name="clock" size="48"></z-icon>
        <z-icon id="own" name="clock" size="48" effect="flat"></z-icon>
        <span><z-icon id="deep" name="user" size="48" tone="info"></z-icon></span>
      </div>
      <z-icon id="out" name="clock" size="48"></z-icon>`);
    await page.waitForFunction(() => document.querySelector("#glass-host #in svg")?.getAttribute("data-effect") === "glass");
    ok((await byId("in")).effect === "glass", "hereda el cristal");
    ok((await byId("own")).effect === "flat", "effect=flat manda sobre la propiedad");
    const deep = await byId("deep");
    ok(deep.effect === "glass" && deep.tone === "info", `anidado, con su tono: ${JSON.stringify(deep)}`);
    ok((await byId("out")).effect === "flat", "fuera del contenedor sigue plano");
    // Un icono que entra después en el contenedor también lo lee.
    await page.evaluate(() => {
      const el = document.createElement("z-icon");
      el.id = "late";
      el.setAttribute("name", "bell");
      el.setAttribute("size", "48");
      document.querySelector('#glass-host [style*="--z-icon-effect"]').append(el);
    });
    await page.waitForFunction(() => document.querySelector("#glass-host #late svg")?.getAttribute("data-effect") === "glass");
  });

  await test("cristal · --z-icon-tone da el tono a los iconos sin tone propio, hereden o pidan el cristal", async () => {
    await host(`<div style="--z-icon-effect: glass; --z-icon-tone: success">
        <z-icon id="t-in" name="clock" size="48"></z-icon>
        <z-icon id="t-own" name="clock" size="48" tone="danger"></z-icon>
        <z-icon id="t-effect" name="clock" size="48" effect="glass"></z-icon>
      </div>`);
    await page.waitForFunction(() => document.querySelector("#glass-host #t-effect svg")?.getAttribute("data-tone") === "success");
    ok((await byId("t-in")).tone === "success", "hereda el tono");
    ok((await byId("t-own")).tone === "danger", "el atributo manda");
  });

  await test("cristal · cambiar effect y tone en vivo vuelve a dibujar", async () => {
    await host('<z-icon id="live" name="camera" size="48"></z-icon>');
    ok((await byId("live")).effect === "flat", "empieza plano");
    await page.evaluate(() => document.querySelector("#glass-host #live").setAttribute("effect", "glass"));
    ok((await byId("live")).effect === "glass", "pasa a cristal");
    await page.evaluate(() => document.querySelector("#glass-host #live").setAttribute("tone", "danger"));
    ok((await byId("live")).tone === "danger", "cambia de tono");
    await page.evaluate(() => document.querySelector("#glass-host #live").setAttribute("tone", "nope"));
    ok((await byId("live")).tone === "accent", "un tono desconocido vale accent");
    await page.evaluate(() => document.querySelector("#glass-host #live").removeAttribute("effect"));
    await page.waitForTimeout(50);
    ok((await byId("live")).effect === "flat", "sin effect vuelve a plano");
  });

  await test("cristal · ids únicos entre todos los iconos de la página y referencias dentro de su SVG", async () => {
    await host(
      ["accent", "success", "warning", "danger", "info"]
        .flatMap((tone) =>
          ["calendar", "chart-bar", "sparkles"].map((n) => `<z-icon name="${n}" size="48" effect="glass" tone="${tone}"></z-icon>`),
        )
        .join(""),
    );
    const report = await page.evaluate(() => {
      // Ids del cristal: no se repiten entre sí ni con ningún otro id de la página.
      const glass = [...document.querySelectorAll('svg[data-effect="glass"] [id]')].map((el) => el.id);
      const all = [...document.querySelectorAll("[id]")].map((el) => el.id);
      const dupes = glass.filter((id) => all.indexOf(id) !== all.lastIndexOf(id));
      const foreign = [];
      for (const svg of document.querySelectorAll('#glass-host svg[data-effect="glass"]')) {
        const own = new Set([...svg.querySelectorAll("[id]")].map((el) => el.id));
        for (const el of svg.querySelectorAll("*"))
          for (const attr of el.attributes) {
            const m = attr.value.match(/^url\(#(.+)\)$|^#(.+)$/);
            const id = m?.[1] ?? m?.[2];
            if (id && !own.has(id)) foreign.push(id);
          }
      }
      return { dupes, foreign };
    });
    ok(!report.dupes.length, `ids repetidos: ${report.dupes.slice(0, 5).join(", ")}`);
    ok(!report.foreign.length, `referencias a otro SVG: ${report.foreign.slice(0, 5).join(", ")}`);
  });

  await test("cristal · pinta el degradado del tono (no sale vacío ni negro)", async () => {
    await host('<z-icon id="paint" name="chart-bar" size="96" effect="glass" tone="success"></z-icon>');
    const shot = await page.locator("#glass-host #paint svg").screenshot();
    const stats = await page.evaluate(async (b64) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const x = c.getContext("2d");
      x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data;
      let colored = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 1] - Math.max(d[i], d[i + 2]) > 40) colored++;
      // Para el mensaje de fallo: unos píxeles de muestra en la diagonal.
      const sample = [0.3, 0.5, 0.7].map((f) => {
        const i = (Math.floor(c.height * f) * c.width + Math.floor(c.width * f)) * 4;
        return `rgba(${d[i]},${d[i + 1]},${d[i + 2]},${d[i + 3]})`;
      });
      return { colored, total: d.length / 4, sample };
    }, shot.toString("base64"));
    if (stats.colored <= stats.total * 0.05) {
      const why = await page.evaluate(() => {
        const svg = document.querySelector("#glass-host #paint svg");
        const stop = svg?.querySelector("stop");
        const box = svg?.getBoundingClientRect();
        const top = box ? document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2) : null;
        return {
          token: getComputedStyle(document.documentElement).getPropertyValue("--z-icon-glass-success-from"),
          stop: stop ? getComputedStyle(stop).stopColor : null,
          box: box ? [box.x, box.y, box.width, box.height].map(Math.round) : null,
          top: top ? `${top.tagName.toLowerCase()}#${top.id}.${top.getAttribute("class") ?? ""}` : null,
          effect: svg?.getAttribute("data-effect"),
        };
      });
      ok(false, `poco color del tono: ${stats.colored} de ${stats.total} píxeles; muestra ${stats.sample}; ${JSON.stringify(why)}`);
    }
  });

  await test("cristal · con colores forzados vuelve al icono plano en currentColor", async () => {
    await host('<z-icon id="forced" name="clock" size="48" effect="glass"></z-icon>');
    try {
      await page.emulateMedia({ forcedColors: "active" });
    } catch (error) {
      throw new Unverifiable(`${browserName} no emula forced-colors: ${String(error.message).split("\n")[0]}`);
    }
    try {
      if (!(await page.evaluate(() => matchMedia("(forced-colors: active)").matches)))
        throw new Unverifiable(`${browserName} no aplica forced-colors emulado`);
      const layers = await page.evaluate(() => {
        const svg = document.querySelector("#glass-host #forced svg");
        const [glass, flat] = [svg.querySelector(":scope > g"), svg.querySelector(":scope > use")];
        return { glass: getComputedStyle(glass).opacity, flat: getComputedStyle(flat).opacity, fill: getComputedStyle(flat).fill };
      });
      ok(layers.glass === "0" && layers.flat === "1", `capas con colores forzados: ${JSON.stringify(layers)}`);
    } finally {
      await page.emulateMedia({ forcedColors: null });
    }
    const normal = await page.evaluate(() => {
      const svg = document.querySelector("#glass-host #forced svg");
      return [getComputedStyle(svg.querySelector(":scope > g")).opacity, getComputedStyle(svg.querySelector(":scope > use")).opacity];
    });
    ok(normal[0] === "1" && normal[1] === "0", `capas sin colores forzados: ${normal}`);
    await page.evaluate(() => document.getElementById("glass-host")?.remove());
  });
}
