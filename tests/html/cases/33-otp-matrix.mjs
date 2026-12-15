// OTPInput sin framework: estado de verificación (data-status) en las tres variantes, la variante matrix (matriz de
// puntos, sello del estado verificado) y la de cristal (halo, entrada de cada carácter, barrido). Sobre los ejemplos de
// zui/html.json.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const contract = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../../../zui/html.json"), "utf8")).components;
const MATRIX = contract.OTPInput.examples.findIndex((ex) => ex.html.includes('data-variant="matrix"'));
const GLASS = contract.OTPInput.examples.findIndex((ex) => ex.html.includes('data-variant="glass"'));

export default async function ({ page, test, ok, shots }) {
  /** Copia un ejemplo del contrato en una caja propia (con `attrs` en la caja) y lo activa con hydrate(). */
  const mount = async (index, attrs = {}) => {
    await page.evaluate(
      async ([html, attrs]) => {
        document.querySelector("#otp-lab")?.remove();
        const box = document.createElement("div");
        box.id = "otp-lab";
        box.setAttribute("data-z-dom", "");
        for (const [k, v] of Object.entries(attrs)) box.setAttribute(k, v);
        Object.assign(box.style, { position: "fixed", inset: "0", zIndex: "2147483000", padding: "80px", background: "Canvas" });
        box.innerHTML = html;
        document.querySelector(".page__main").append(box);
        window.__said = [];
        window.__saidObserver?.disconnect();
        window.__saidObserver = new MutationObserver(() => {
          for (const r of document.querySelectorAll("[data-z-announcer] [aria-live]")) if (r.textContent) window.__said.push(r.textContent);
        });
        window.__saidObserver.observe(document.body, { subtree: true, childList: true, characterData: true });
        window.__otp = [];
        box.addEventListener("z:change", (event) => window.__otp.push(event.detail));
        (await import("/zui/dist/zui.dom.js")).hydrate(box);
      },
      [contract.OTPInput.examples[index].html, attrs],
    );
    return page.locator("#otp-lab .z-otp");
  };
  const until = async (fn, message, tries = 80) => {
    for (let i = 0; i < tries; i++) {
      if (await fn()) return;
      await page.waitForTimeout(50);
    }
    ok(false, message);
  };
  const lit = (otp) => otp.locator(".z-otp__slot").evaluateAll((slots) => slots.map((s) => s.querySelectorAll(".z-otp__lit").length));
  const said = () => page.evaluate(() => window.__said.join(" | "));
  const status = (otp, value) => otp.evaluate((el, v) => el.setAttribute("data-status", v), value);
  const finishAll = () =>
    page.evaluate(() => {
      for (const el of document.querySelectorAll("#otp-lab *")) for (const a of el.getAnimations()) a.finish();
    });
  const unmount = () => page.evaluate(() => document.querySelector("#otp-lab")?.remove());

  await test("OTPInput matrix: el contrato tiene casillas con su input; los puntos, el sello y la palabra los pone el módulo", async () => {
    ok(MATRIX > 0, "ejemplo matrix en el contrato");
    const otp = await mount(MATRIX);
    ok((await otp.getAttribute("data-variant")) === "matrix" && (await otp.getAttribute("data-status")) === "idle", "atributos");
    ok((await otp.locator(".z-otp__slot > .z-otp__cell").count()) === 6, "un input por casilla");
    ok((await otp.locator(".z-otp__slot > .z-otp__dots[aria-hidden='true']").count()) === 6, "matriz de puntos decorativa");
    ok(
      (await otp.locator(".z-otp__separator").count()) === 1 && (await otp.locator(".z-otp__seal[aria-hidden='true']").count()) === 1,
      "separador y sello",
    );
    ok((await otp.locator(".z-otp__cell").first().getAttribute("autocomplete")) === "one-time-code", "autocompletado");
    ok(
      (await otp.locator(".z-otp__label").textContent()) === "Verified" && !(await otp.locator(".z-otp__label").isVisible()),
      "palabra oculta en reposo",
    );
    ok(
      (await lit(otp)).every((n) => n === 0),
      "sin puntos encendidos",
    );
    // El input real cubre la casilla y recibe el clic; su texto no se ve.
    const box = await otp.locator(".z-otp__slot").first().boundingBox();
    const cell = await otp.locator(".z-otp__cell").first().boundingBox();
    ok(
      Math.abs(box.width - cell.width) < 3 && Math.abs(box.height - cell.height) < 3,
      `el input cubre la casilla: ${JSON.stringify([box, cell])}`,
    );
    ok(
      (await otp
        .locator(".z-otp__cell")
        .first()
        .evaluate((el) => getComputedStyle(el).color)) === "rgba(0, 0, 0, 0)",
      "texto transparente",
    );
  });

  await test("OTPInput matrix: escribir enciende el glifo en orden de trazo, el cursor avanza, Retroceso y pegado", async () => {
    const otp = await mount(MATRIX);
    const cells = otp.locator(".z-otp__cell");
    await cells.first().click();
    // El cursor: la fila de abajo encendida en la casilla activa vacía.
    const cursor = (i) =>
      otp
        .locator(".z-otp__dots")
        .nth(i)
        .evaluate((el) => getComputedStyle(el, "::after").opacity);
    await until(async () => (await cursor(0)) === "1" && (await cursor(1)) === "0", "cursor en la primera casilla");
    await page.keyboard.type("34x3");
    ok((await otp.getAttribute("data-value")) === "343", `valor: ${await otp.getAttribute("data-value")}`);
    ok(JSON.stringify(await lit(otp)) === JSON.stringify([14, 14, 14, 0, 0, 0]), `puntos: ${JSON.stringify(await lit(otp))}`);
    await until(async () => (await cursor(3)) === "1", "el cursor pasa a la cuarta casilla");
    const first = await otp
      .locator(".z-otp__slot")
      .first()
      .evaluate((slot) =>
        [...slot.querySelectorAll(".z-otp__lit")]
          .slice(0, 6)
          .map((d) => `${d.style.getPropertyValue("--z-otp-x")},${d.style.getPropertyValue("--z-otp-y")}`),
      );
    ok(first.join(" ") === "0,0 1,0 2,0 3,0 4,0 3,1", `el «3» empieza por la tapa: ${first}`);
    ok((await otp.locator(".z-otp__slot[data-filled]").count()) === 3, "casillas llenas");
    await page.keyboard.press("Backspace");
    ok(
      (await otp.getAttribute("data-value")) === "34" && JSON.stringify(await lit(otp)) === "[14,14,0,0,0,0]",
      "Retroceso apaga la casilla anterior",
    );
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.type("7");
    ok((await otp.getAttribute("data-value")) === "37" && (await lit(otp))[1] === 11, "escribir sobre una casilla cambia su glifo");
    await cells.first().evaluate((el) => {
      el.focus();
      const data = new DataTransfer();
      data.setData("text", "4815 16");
      el.dispatchEvent(
        new ClipboardEvent("paste", { clipboardData: data, dataType: "text/plain", data: "4815 16", bubbles: true, cancelable: true }),
      );
    });
    ok((await otp.getAttribute("data-value")) === "481516", `pegado: ${await otp.getAttribute("data-value")}`);
    ok((await otp.locator('input[type="hidden"]').inputValue()) === "481516", "campo oculto");
    const seen = await page.evaluate(() => window.__otp);
    ok(seen.at(-1)?.complete === true && seen.at(-1)?.value === "481516", `z:change completo: ${JSON.stringify(seen.at(-1))}`);
    await unmount();
  });

  await test("OTPInput: data-status en la variante por defecto (aria-busy, solo lectura, aria-invalid y avisos)", async () => {
    const otp = await mount(0);
    const cells = otp.locator(".z-otp__cell");
    await cells.first().click();
    await page.keyboard.type("123456");
    await status(otp, "verifying");
    await until(async () => (await otp.getAttribute("aria-busy")) === "true", "aria-busy al verificar");
    ok(await cells.evaluateAll((list) => list.every((c) => c.readOnly)), "solo lectura al verificar");
    await until(async () => (await said()).includes("Verifying code"), `aviso al verificar: ${await said()}`);
    await cells.last().focus();
    await page.keyboard.press("Backspace");
    ok((await otp.getAttribute("data-value")) === "123456", "verificando no se borra");
    await status(otp, "error");
    await until(async () => (await cells.first().getAttribute("aria-invalid")) === "true", "aria-invalid en error");
    ok((await otp.getAttribute("aria-busy")) === null && !(await cells.first().evaluate((c) => c.readOnly)), "en error se puede corregir");
    await page.keyboard.press("Backspace");
    ok((await otp.getAttribute("data-value")) === "12345", "en error se borra");
    await status(otp, "idle");
    await until(async () => (await cells.first().getAttribute("aria-invalid")) === null, "idle quita aria-invalid");
    await page.keyboard.type("6");
    await status(otp, "verified");
    await until(async () => (await said()).includes("Verified"), `aviso al quedar verificado: ${await said()}`);
    ok(await cells.evaluateAll((list) => list.every((c) => c.readOnly)), "verificado: solo lectura");
    ok((await otp.locator(".z-otp__seal, .z-otp__label").count()) === 0, "la variante por defecto no tiene sello");
    await unmount();
  });

  await test("OTPInput matrix: error en tono de peligro; verified vuela al check y muestra la palabra", async () => {
    const otp = await mount(MATRIX);
    await otp.locator(".z-otp__cell").first().click();
    await page.keyboard.type("343434");
    await status(otp, "error");
    await until(async () => (await otp.locator(".z-otp__cell").first().getAttribute("aria-invalid")) === "true", "aria-invalid");
    const tone = await otp.evaluate((el) => {
      const probe = document.createElement("i");
      probe.style.color = "var(--z-danger)";
      el.append(probe);
      const danger = getComputedStyle(probe).color;
      probe.remove();
      const dot = el.querySelector(".z-otp__lit");
      for (const a of dot.getAnimations()) a.finish();
      return [getComputedStyle(dot).backgroundColor, danger];
    });
    ok(tone[0] === tone[1], `puntos en tono de peligro: ${tone}`);
    await status(otp, "verifying");
    await until(async () => (await otp.getAttribute("aria-busy")) === "true", "aria-busy");
    await status(otp, "verified");
    await until(async () => (await otp.getAttribute("data-seal")) !== null, "sello montado");
    ok(
      (await otp.locator(".z-otp__fly").count()) === 84,
      `vuela un punto por cada punto de los dígitos: ${await otp.locator(".z-otp__fly").count()}`,
    );
    ok(!(await otp.locator(".z-otp__lit").first().isVisible()), "los puntos de las casillas se ocultan");
    ok(await otp.locator(".z-otp__label").isVisible(), "la palabra se ve");
    await until(async () => (await said()).includes("Verified"), `aviso: ${await said()}`);
    // Al final, el grupo check + palabra queda centrado en el componente.
    await finishAll();
    const geo = await otp.evaluate((el) => {
      const box = el.getBoundingClientRect();
      const dots = [...el.querySelectorAll(".z-otp__fly")].map((d) => d.getBoundingClientRect());
      const label = el.querySelector(".z-otp__label").getBoundingClientRect();
      const left = Math.min(...dots.map((r) => r.left));
      const right = Math.max(...dots.map((r) => r.right));
      return { center: box.left + box.width / 2, left, right, labelLeft: label.left, labelRight: label.right };
    });
    ok(geo.right < geo.labelLeft, `la palabra va tras el check: ${JSON.stringify(geo)}`);
    ok(Math.abs((geo.left + geo.labelRight) / 2 - geo.center) < 4, `grupo centrado: ${JSON.stringify(geo)}`);
    await otp.screenshot({ path: join(shots, "otp-matrix-verified.png") });
    await status(otp, "idle");
    await until(async () => (await otp.getAttribute("data-seal")) === null, "volver a idle retira el sello");
    ok((await otp.locator(".z-otp__fly").count()) === 0 && (await otp.locator(".z-otp__lit").first().isVisible()), "vuelven los dígitos");
    await unmount();
  });

  await test("OTPInput matrix: RTL, idioma activo y data-labels", async () => {
    await page.evaluate(async () => (await import("/zui/dist/zui.dom.js")).loadLocale("es"));
    const otp = await mount(MATRIX, { dir: "rtl", lang: "es" });
    ok(
      (await otp.locator(".z-otp__label").textContent()) === "Verificado",
      `palabra en el idioma activo: ${await otp.locator(".z-otp__label").textContent()}`,
    );
    const xs = await otp.locator(".z-otp__slot").evaluateAll((slots) => slots.map((s) => s.getBoundingClientRect().left));
    ok(
      xs.every((x, i) => i === 0 || x > xs[i - 1]),
      "el código se lee de izquierda a derecha también en RTL",
    );
    await otp.locator(".z-otp__cell").first().click();
    await page.keyboard.type("123456");
    await status(otp, "verified");
    await until(async () => (await otp.getAttribute("data-seal")) !== null, "sello en RTL");
    await finishAll();
    const order = await otp.evaluate((el) => {
      const dots = [...el.querySelectorAll(".z-otp__fly")].map((d) => d.getBoundingClientRect().right);
      return [Math.max(...dots), el.querySelector(".z-otp__label").getBoundingClientRect().left];
    });
    ok(order[0] < order[1], `check y palabra en el orden del código: ${order}`);
    await until(async () => (await said()).includes("Verificado"), `aviso en español: ${await said()}`);
    await unmount();
    const custom = await mount(MATRIX, { lang: "en" });
    await custom.evaluate((el) => {
      el.setAttribute("data-labels", JSON.stringify({ verified: "Done" }));
      el.setAttribute("data-status", "verified");
    });
    await until(async () => (await custom.locator(".z-otp__label").textContent()) === "Done", "data-labels sustituye la palabra");
    await unmount();
  });

  await test("OTPInput matrix: con movimiento reducido no hay vuelo, solo un fundido", async () => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    try {
      const otp = await mount(MATRIX);
      await otp.locator(".z-otp__cell").first().click();
      await page.keyboard.type("123456");
      const typing = await otp.evaluate((el) => el.querySelectorAll(".z-otp__lit")[0].getAnimations().length);
      ok(typing === 0, "sin cascada al escribir");
      await status(otp, "verified");
      await until(async () => (await otp.getAttribute("data-seal")) !== null, "sello");
      // Lo que declara la hoja (una animación corta ya terminada no sale en getAnimations()).
      const names = await otp.evaluate((el) =>
        [".z-otp__fly", ".z-otp__mark", ".z-otp__label"].map((s) => getComputedStyle(el.querySelector(s)).animationName),
      );
      ok(names[0] === "none", `sin vuelo ni brillo: ${names}`);
      ok(names[1] === "z-otp-fade" && names[2] === "z-otp-fade", `fundido: ${names}`);
      await finishAll();
      ok(await otp.locator(".z-otp__label").isVisible(), "la palabra se ve");
      await unmount();
    } finally {
      await page.emulateMedia({ reducedMotion: null });
    }
  });

  await test("OTPInput de cristal: halo que sigue al foco, entrada de cada carácter, cascada al pegar y barrido", async () => {
    ok(GLASS > 0, "ejemplo de cristal en el contrato");
    let otp = await mount(GLASS);
    const cells = () => otp.locator(".z-otp__cell");
    const glow = () => otp.locator(".z-otp__glow");
    ok(
      JSON.stringify(await cells().evaluateAll((list) => list.map((el) => el.style.getPropertyValue("--z-otp-i")))) ===
        '["0","1","2","3","4","5"]',
      "hydrate da a cada casilla su posición",
    );
    // Sin el halo en el marcado, hydrate lo añade, decorativo.
    await glow().evaluate((el) => el.remove());
    await page.evaluate(async () => (await import("/zui/dist/zui.dom.js")).hydrate(document.querySelector("#otp-lab")));
    ok((await glow().count()) === 1 && (await glow().getAttribute("aria-hidden")) === "true", "halo añadido");

    await cells().nth(0).focus();
    await until(async () => glow().evaluate((el) => el.hasAttribute("data-placed") && !el.hasAttribute("data-instant")), "halo colocado");
    const placed = () =>
      glow().evaluate((el) => ({ x: el.style.getPropertyValue("--z-otp-glow-x"), w: el.style.getPropertyValue("--z-otp-glow-w") }));
    const at = (i) =>
      cells()
        .nth(i)
        .evaluate((el) => ({ x: `${el.offsetLeft}px`, w: `${el.offsetWidth}px` }));
    let seen = await placed();
    let want = await at(0);
    ok(seen.x === want.x && seen.w === want.w, `halo en la primera casilla: ${JSON.stringify(seen)} ${JSON.stringify(want)}`);
    ok(
      (await cells()
        .first()
        .evaluate((el) => getComputedStyle(el).caretColor)) === "rgba(0, 0, 0, 0)",
      "el cursor del sistema se oculta: dibuja el suyo el halo",
    );

    await page.keyboard.type("12");
    seen = await placed();
    want = await at(2);
    ok(seen.x === want.x, `el halo sigue al foco: ${seen.x} frente a ${want.x}`);
    const state = () =>
      cells().evaluateAll((list) =>
        list.map((el) => `${el.hasAttribute("data-filled") ? "f" : "_"}${el.hasAttribute("data-pop") ? "p" : "_"}`).join(" "),
      );
    ok((await state()) === "fp fp __ __ __ __", `cada carácter entra: ${await state()}`);

    await cells()
      .nth(2)
      .evaluate((el) => {
        const data = new DataTransfer();
        data.setData("text", "345678");
        el.dispatchEvent(
          new ClipboardEvent("paste", { clipboardData: data, dataType: "text/plain", data: "345678", bubbles: true, cancelable: true }),
        );
      });
    // Pegar sustituye el código entero: entran en cascada las casillas que cambian.
    const delays = await cells().evaluateAll((list) => list.map((el) => el.style.getPropertyValue("--z-otp-delay")));
    ok(JSON.stringify(delays) === '["0ms","45ms","90ms","135ms","180ms","225ms"]', `cascada: ${JSON.stringify(delays)}`);
    ok((await otp.getAttribute("data-complete")) === "", "completo");
    const names = () =>
      cells()
        .nth(0)
        .evaluate((el) => getComputedStyle(el).animationName);
    ok((await names()).includes("z-otp-glass-sweep"), `barrido al completar: ${await names()}`);
    await unmount();

    // La variante por defecto no lleva el halo ni los atributos de cristal.
    otp = await mount(0);
    await cells().first().click();
    await page.keyboard.type("123456");
    ok(
      (await otp.locator(".z-otp__glow").count()) === 0 &&
        (await otp.getAttribute("data-complete")) === null &&
        (await otp.locator(".z-otp__cell[data-filled]").count()) === 0,
      "sin halo ni data-complete fuera del cristal",
    );
    await unmount();
  });

  await test("OTPInput de cristal: verifying repite el barrido, verified da el pulso de éxito y error sacude", async () => {
    const otp = await mount(GLASS);
    const cells = otp.locator(".z-otp__cell");
    const name = (sel) => otp.evaluate((el, s) => getComputedStyle(s ? el.querySelector(s) : el).animationName, sel);
    const tone = (token) =>
      otp.evaluate((el, t) => {
        const probe = document.createElement("i");
        probe.style.color = `var(${t})`;
        el.append(probe);
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color;
      }, token);
    await cells.first().click();
    await page.keyboard.type("123456");
    await status(otp, "verifying");
    await until(async () => (await otp.getAttribute("aria-busy")) === "true", "aria-busy al verificar");
    ok((await name(".z-otp__cell")) === "z-otp-glass-scan", `barrido en bucle: ${await name(".z-otp__cell")}`);
    ok(
      (await cells.first().evaluate((el) => getComputedStyle(el).animationIterationCount)) === "infinite",
      "el barrido de verifying se repite",
    );
    ok(await cells.evaluateAll((list) => list.every((c) => c.readOnly)), "solo lectura al verificar");
    await status(otp, "verified");
    await until(async () => (await said()).includes("Verified"), `aviso: ${await said()}`);
    ok((await name(".z-otp__cell")) === "z-otp-glass-success", `pulso de éxito: ${await name(".z-otp__cell")}`);
    const success = await tone("--z-success");
    // El borde cambia con una transición: se espera a que llegue.
    const border = () => cells.first().evaluate((el) => getComputedStyle(el).borderTopColor);
    await until(async () => (await border()) === success, `borde de éxito: ${await border()} frente a ${success}`);
    ok((await otp.locator(".z-otp__seal, .z-otp__label").count()) === 0, "el cristal no tiene sello");
    await status(otp, "error");
    await until(async () => (await cells.first().getAttribute("aria-invalid")) === "true", "aria-invalid en error");
    ok((await name()) === "z-otp-shake", `sacudida en error: ${await name()}`);
    const danger = await tone("--z-danger");
    await until(async () => (await border()) === danger, `borde de peligro: ${await border()} frente a ${danger}`);
    await status(otp, "idle");
    await otp.evaluate((el) => el.setAttribute("data-invalid", ""));
    ok((await name()) === "z-otp-shake", `sacudida con data-invalid: ${await name()}`);
    await otp.evaluate((el) => el.removeAttribute("data-invalid"));

    // Movimiento reducido: los mismos estados, sin animación ni deslizamiento.
    await page.emulateMedia({ reducedMotion: "reduce" });
    try {
      await status(otp, "verified");
      await until(async () => (await cells.first().evaluate((c) => c.readOnly)) === true, "verificado");
      ok(
        (await name(".z-otp__cell")) === "none" &&
          Number.parseFloat(await otp.locator(".z-otp__glow").evaluate((el) => getComputedStyle(el).transitionDuration)) < 0.001,
        `sin animaciones con movimiento reducido: ${await name(".z-otp__cell")}`,
      );
      await until(async () => (await border()) === success, "el estado de éxito se sigue viendo");
    } finally {
      await page.emulateMedia({ reducedMotion: null });
    }
    await status(otp, "idle");
    await otp.screenshot({ path: join(shots, "otp-glass.png") });
    await unmount();
  });
}
