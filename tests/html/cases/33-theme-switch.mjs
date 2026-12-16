// Sin React, ThemeSwitch desde el contrato HTML: clic, Espacio e Intro alternan el tema (aria-checked, data-state y
// z:change { value, checked }), desactivado no responde, el pulgar va al inicio en oscuro (también en RTL), los
// píxeles vuelan con Web Animations y vuelven a su sitio, con movimiento reducido no hay vuelo, un marcado sin pulgar
// se completa, setThemeSwitchValue lo mueve sin evento y --z-theme-switch-glow regula el brillo.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const contract = JSON.parse(readFileSync(join(here, "../../../zui/html.json"), "utf8")).components;

export default async function ({ page, test, ok }) {
  const example = (title) => {
    const hit = contract.ThemeSwitch.examples.find((e) => e.title === title);
    if (!hit) throw new Error(`ThemeSwitch: no hay ejemplo «${title}»`);
    return hit.html;
  };
  const inject = async (markup, dir = "ltr") => {
    await page.evaluate(
      async ([raw, d]) => {
        for (const old of document.querySelectorAll("[data-ts-layer]")) old.remove();
        const box = document.createElement("div");
        box.id = "ts-box";
        box.dir = d;
        box.setAttribute("data-z-dom", "");
        box.setAttribute("data-ts-layer", "");
        box.innerHTML = raw;
        Object.assign(box.style, { position: "fixed", inset: "0", zIndex: "2147483000", padding: "24px", background: "Canvas" });
        document.querySelector(".page__main").append(box);
        (await import("/zui/dist/zui.dom.js")).hydrate(box);
        window.__tsEvents = [];
        box.addEventListener("z:change", (e) => window.__tsEvents.push(e.detail));
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      },
      [markup, dir],
    );
    return page.locator("#ts-box .z-theme-switch").first();
  };
  const state = (el) =>
    el.evaluate((b) => ({
      checked: b.getAttribute("aria-checked"),
      state: b.dataset.state,
      label: b.getAttribute("aria-label"),
      role: b.getAttribute("role"),
      tag: b.tagName,
    }));
  const finish = () =>
    page.evaluate(() => {
      for (const a of document.querySelector("#ts-box .z-theme-switch").getAnimations({ subtree: true })) a.finish();
    });
  // Centro del pulgar respecto al centro de la pista: negativo a la izquierda.
  const thumbSide = (el) =>
    el.evaluate((b) => {
      const t = b.querySelector(".z-theme-switch__thumb").getBoundingClientRect();
      const r = b.getBoundingClientRect();
      return t.left + t.width / 2 - (r.left + r.width / 2);
    });
  const events = () => page.evaluate(() => window.__tsEvents);

  await test("ThemeSwitch sin React · contrato: button role=switch con nombre del idioma, 117 píxeles decorativos y el pulgar al inicio en oscuro", async () => {
    const el = await inject(example("Controlado por la aplicación"));
    const s = await state(el);
    ok(s.tag === "BUTTON" && s.role === "switch", `es un button con role switch: ${JSON.stringify(s)}`);
    ok(s.checked === "true" && s.state === "dark", `oscuro = aria-checked true: ${JSON.stringify(s)}`);
    ok(s.label === "Dark theme", `nombre accesible por defecto: ${s.label}`);
    const parts = await el.evaluate((b) => ({
      hidden: b.querySelector(".z-theme-switch__thumb").getAttribute("aria-hidden"),
      px: b.querySelectorAll(".z-theme-switch__px").length,
      visible: [...b.querySelectorAll(".z-theme-switch__px")].filter((p) => Number(getComputedStyle(p).opacity) > 0).length,
    }));
    ok(parts.hidden === "true" && parts.px === 117, `pulgar decorativo con 117 partículas: ${JSON.stringify(parts)}`);
    ok(parts.visible === 117, `en oscuro se ven todas (la luna): ${parts.visible}`);
    ok((await thumbSide(el)) < 0, "pulgar a la izquierda en oscuro");
  });

  await test("ThemeSwitch sin React · clic, Espacio e Intro alternan, mueven el pulgar, emiten z:change y los píxeles vuelan y vuelven a su sitio", async () => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.waitForFunction(() => !matchMedia("(prefers-reduced-motion: reduce)").matches);
    const el = await inject(example("Controlado por la aplicación"));
    const before = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
    await el.click();
    const flying = await page.evaluate(
      () =>
        document.querySelectorAll("#ts-box .z-theme-switch__px").length &&
        [...document.querySelectorAll("#ts-box .z-theme-switch__px")].filter((p) => p.getAnimations().length).length,
    );
    ok(flying === 117, `cada píxel tiene su vuelo: ${flying}`);
    let s = await state(el);
    ok(s.checked === "false" && s.state === "light", `clic: claro (${JSON.stringify(s)})`);
    await finish();
    ok((await thumbSide(el)) > 0, "pulgar a la derecha en claro");
    const sun = await el.evaluate(
      (b) => [...b.querySelectorAll(".z-theme-switch__px")].filter((p) => Number(getComputedStyle(p).opacity) > 0).length,
    );
    ok(sun === 65, `en claro se ven los 65 píxeles del sol: ${sun}`);
    const settled = await el.evaluate((b) => [...b.querySelectorAll(".z-theme-switch__px")].every((p) => p.getAnimations().length === 0));
    ok(settled, "al acabar no queda ninguna animación");
    await el.focus();
    await page.keyboard.press("Space");
    s = await state(el);
    ok(s.checked === "true" && s.state === "dark", `Espacio: oscuro (${JSON.stringify(s)})`);
    await page.keyboard.press("Enter");
    s = await state(el);
    ok(s.checked === "false" && s.state === "light", `Intro: claro (${JSON.stringify(s)})`);
    await finish();
    const log = await events();
    ok(
      JSON.stringify(log) ===
        JSON.stringify([
          { value: "light", checked: false },
          { value: "dark", checked: true },
          { value: "light", checked: false },
        ]),
      `z:change con { value, checked }: ${JSON.stringify(log)}`,
    );
    const after = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
    ok(after === before, `no toca el tema de la página: ${before} → ${after}`);
  });

  await test("ThemeSwitch sin React · desactivado no cambia ni emite", async () => {
    const el = await inject(example("Pequeño, desactivado"));
    await el.click({ force: true });
    await el.dispatchEvent("click");
    const s = await state(el);
    ok(s.checked === "true" && s.state === "dark", `sigue oscuro: ${JSON.stringify(s)}`);
    ok((await events()).length === 0, "sin z:change");
  });

  await test("ThemeSwitch sin React · RTL: el oscuro al inicio (derecha) y el claro al final (izquierda)", async () => {
    const el = await inject(example("Controlado por la aplicación"), "rtl");
    ok((await thumbSide(el)) > 0, "oscuro a la derecha en RTL");
    await el.click();
    await finish();
    ok((await thumbSide(el)) < 0, "claro a la izquierda en RTL");
    // El icono no se refleja: el sol sigue centrado y la luna volvería con la sombra a la derecha.
    await el.click();
    await finish();
    const shadeRight = await el.evaluate((b) => {
      const thumb = b.querySelector(".z-theme-switch__thumb").getBoundingClientRect();
      const mid = thumb.left + thumb.width / 2;
      const shade = [...b.querySelectorAll(".z-theme-switch__px")].filter(
        (p) => Math.abs(Number(getComputedStyle(p).opacity) - 0.3) < 0.01,
      );
      return shade.filter((p) => p.getBoundingClientRect().left > mid).length / shade.length;
    });
    ok(shadeRight > 0.6, `la sombra de la luna sigue a la derecha (${shadeRight})`);
  });

  await test("ThemeSwitch sin React · movimiento reducido: sin vuelo de partículas y con cambio corto", async () => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    try {
      // WebKit tarda un fotograma en dar la preferencia nueva a matchMedia.
      await page.waitForFunction(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
      const el = await inject(example("Controlado por la aplicación"));
      await el.click();
      const info = await el.evaluate((b) => ({
        // El vuelo es de Web Animations; las transiciones de la hoja (que .z-root acorta a 0,01 ms) no cuentan.
        flying: [...b.querySelectorAll(".z-theme-switch__px")].filter((p) =>
          p.getAnimations().some((a) => !(a instanceof CSSTransition) && !(a instanceof CSSAnimation)),
        ).length,
        longest: Math.max(
          0,
          ...b.getAnimations({ subtree: true }).map((a) => {
            const t = a.effect.getComputedTiming();
            return Number(t.delay) + Number(t.duration);
          }),
        ),
      }));
      ok(info.flying === 0, `sin vuelo: ${info.flying}`);
      ok(info.longest <= 200, `todo acaba en 200 ms o menos: ${info.longest}`);
      const s = await state(el);
      ok(s.state === "light", "y cambia igual");
    } finally {
      await page.emulateMedia({ reducedMotion: "no-preference" });
    }
  });

  await test("ThemeSwitch sin React · un button vacío se completa (pulgar, píxeles y nombre) y setThemeSwitchValue lo mueve sin evento", async () => {
    const el = await inject('<button type="button" class="z-theme-switch" role="switch" data-state="light" data-size="lg"></button>');
    const info = await el.evaluate((b) => ({
      px: b.querySelectorAll(".z-theme-switch__thumb .z-theme-switch__icon .z-theme-switch__px").length,
      rim: b.querySelectorAll(".z-theme-switch__rim").length,
      checked: b.getAttribute("aria-checked"),
      label: b.getAttribute("aria-label"),
    }));
    ok(info.px === 117 && info.rim === 1, `partes creadas: ${JSON.stringify(info)}`);
    ok(info.checked === "false" && info.label === "Dark theme", `aria-checked y nombre: ${JSON.stringify(info)}`);
    await page.evaluate(async () => {
      const dom = await import("/zui/dist/zui.dom.js");
      dom.setThemeSwitchValue(document.querySelector("#ts-box .z-theme-switch"), "dark", { animate: false });
    });
    const s = await state(el);
    ok(s.checked === "true" && s.state === "dark", `movido a oscuro: ${JSON.stringify(s)}`);
    ok((await events()).length === 0, "sin evento");
    const flying = await el.evaluate((b) => [...b.querySelectorAll(".z-theme-switch__px")].filter((p) => p.getAnimations().length).length);
    ok(flying === 0, "sin animación con animate: false");
  });

  await test("ThemeSwitch sin React · --z-theme-switch-glow regula el brillo: 0 lo quita, 1 es el de siempre y 2 lo refuerza", async () => {
    const el = await inject(example("Controlado por la aplicación"));
    // Alfa de cada color calculado de una propiedad, en orden de aparición.
    const glow = (value) =>
      el.evaluate((b, v) => {
        const box = b.closest("#ts-box");
        if (v === null) box.style.removeProperty("--z-theme-switch-glow");
        else box.style.setProperty("--z-theme-switch-glow", v);
        // La sombra del pulgar tiene transición: se lee su valor final.
        for (const a of b.getAnimations({ subtree: true })) a.finish();
        const alphas = (css) =>
          [...css.matchAll(/(?:color\(srgb|rgba?\()([^)]*)\)/g)].map((m) => {
            const slash = m[1].split("/")[1];
            if (slash !== undefined) return Number(slash);
            const parts = m[1].split(",");
            return parts.length === 4 ? Number(parts[3]) : 1;
          });
        const thumb = b.querySelector(".z-theme-switch__thumb");
        const shadow = alphas(getComputedStyle(thumb).boxShadow);
        return {
          // El halo se atenúa con su opacidad y se refuerza con una segunda capa del degradado.
          halo:
            Number(getComputedStyle(thumb, "::before").opacity) *
            alphas(getComputedStyle(thumb, "::before").backgroundImage).reduce((a, n) => a + n, 0),
          // Capas de la sombra: reflejo interior, brillo, refuerzo del brillo y sombra oscura.
          beam: shadow[1],
          boost: shadow[2],
          rim: Number(getComputedStyle(b.querySelector(".z-theme-switch__rim")).opacity),
        };
      }, value);
    const base = await glow(null);
    ok(
      base.halo > 1.2 && base.beam === 1 && base.boost === 0 && base.rim === 1,
      `por defecto, brillo sin refuerzo: ${JSON.stringify(base)}`,
    );
    const off = await glow("0");
    ok(
      off.halo === 0 && off.beam === 0 && off.boost === 0 && off.rim === 0,
      `con 0 no queda halo, sombra ni canto: ${JSON.stringify(off)}`,
    );
    const strong = await glow("2");
    ok(
      strong.halo > base.halo && strong.beam === 1 && strong.boost === 1 && strong.rim === 1,
      `con 2, más halo y la segunda sombra: ${JSON.stringify(strong)}`,
    );
    await glow(null);
  });

  await test("ThemeSwitch sin React · los píxeles que crea el módulo (CSSOM, sin atributo style) se ven igual que los del contrato", async () => {
    // El contrato trae cada píxel con `style="--z-mx:…"` (lo que el modo DOM escribía antes como marcado). Ahora el
    // módulo los crea con `style.setProperty`: mismas variables y la misma imagen, píxel a píxel, en oscuro y en claro.
    for (const [title, empty] of [
      [
        "Controlado por la aplicación",
        '<button type="button" role="switch" aria-label="Dark theme" aria-checked="true" class="z-theme-switch" data-state="dark" data-size="md"></button>',
      ],
      [
        "Claro, grande",
        '<button type="button" role="switch" aria-label="Dark theme" aria-checked="false" class="z-theme-switch" data-state="light" data-size="lg"></button>',
      ],
    ]) {
      const vars = (el) =>
        el.evaluate((b) =>
          [...b.querySelectorAll(".z-theme-switch__px")].map((p) =>
            ["--z-mx", "--z-my", "--z-mo", "--z-sx", "--z-sy", "--z-so"].map((n) => p.style.getPropertyValue(n).trim()).join(","),
          ),
        );
      const fromContract = await inject(example(title));
      const before = { vars: await vars(fromContract), shot: await fromContract.screenshot({ animations: "disabled" }) };
      const built = await inject(empty);
      const after = { vars: await vars(built), shot: await built.screenshot({ animations: "disabled" }) };
      ok(JSON.stringify(after.vars) === JSON.stringify(before.vars), `${title}: variables distintas de las del contrato`);
      ok(after.shot.equals(before.shot), `${title}: la imagen no coincide con la del contrato`);
    }
  });

  await page.evaluate(() => {
    for (const old of document.querySelectorAll("[data-ts-layer]")) old.remove();
  });
}
