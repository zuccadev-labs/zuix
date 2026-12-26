// Sin React: dashboard y tableros (indicadores, Tracker, DashboardGrid, KanbanBoard) y usuarios y perfiles
// (MemberList, ProfileEditor, AvatarGroup con lista), desde el contrato HTML de zui/html.json y zout/html.json.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const zui = JSON.parse(readFileSync(join(here, "../../../zui/html.json"), "utf8")).components;
const zout = JSON.parse(readFileSync(join(here, "../../../zout/html.json"), "utf8")).components;

export default async function ({ page, test, ok }) {
  let seq = 0;
  const inject = async (raw, width = "min(1100px, 100vw)") => {
    const id = `dp-${++seq}`;
    const html = raw
      .replace(/(?<![\w-])id="([^"]+)"/g, `id="$1-${id}"`)
      .replace(
        /\b(aria-controls|aria-describedby|aria-labelledby)="([^"]+)"/g,
        (_, a, v) =>
          `${a}="${v
            .split(/\s+/)
            .map((x) => `${x}-${id}`)
            .join(" ")}"`,
      )
      .replace(/\bdata-z-open="#([^"]+)"/g, `data-z-open="#$1-${id}"`);
    await page.evaluate(
      async ([markup, wrap, w]) => {
        for (const old of document.querySelectorAll("[data-dp-layer]")) old.remove();
        const box = document.createElement("div");
        box.id = wrap;
        box.setAttribute("data-z-dom", "");
        box.setAttribute("data-dp-layer", "");
        box.innerHTML = markup;
        Object.assign(box.style, {
          position: "fixed",
          insetBlockStart: "0",
          insetInlineStart: "0",
          zIndex: "2147483000",
          inlineSize: w,
          maxBlockSize: "100vh",
          overflow: "auto",
          padding: "24px",
          background: "Canvas",
        });
        document.querySelector(".page__main").append(box);
        window.__dp = [];
        for (const type of [
          "z:layoutchange",
          "z:move",
          "z:open",
          "z:add",
          "z:columnmove",
          "z:columnrename",
          "z:rolechange",
          "z:remove",
          "z:invite",
          "z:submit",
        ])
          box.addEventListener(type, (event) => window.__dp.push([type, JSON.parse(JSON.stringify(event.detail ?? null))]));
        (await import("/zui/dist/zui.dom.js")).hydrate(box);
        (await import("/zout/dist/zout.dom.js")).hydrate(box);
      },
      [html, id, width],
    );
    return page.locator(`#${id}`);
  };
  const ui = (name, i = 0) => zui[name].examples[i].html;
  const events = () => page.evaluate(() => window.__dp.splice(0));
  const until = async (fn, message, tries = 60) => {
    for (let i = 0; i < tries; i++) {
      if (await fn()) return;
      await page.waitForTimeout(50);
    }
    ok(false, message);
  };

  await test("Dashboard · Indicadores sin React: meter con zona, variación hablada, meta con ritmo y embudo como lista", async () => {
    const box = await inject(`${ui("Gauge")}${ui("DeltaBadge")}${ui("ProgressGoal")}${ui("FunnelChart")}${ui("BarList")}`);
    const gauge = box.locator(".z-gauge");
    ok((await gauge.getAttribute("role")) === "meter", "Gauge es meter");
    ok((await gauge.getAttribute("aria-valuetext")) === "72, Warning", `valuetext: ${await gauge.getAttribute("aria-valuetext")}`);
    ok((await box.locator(".z-gauge__zone").count()) === 3, "tres zonas");
    ok((await box.locator(".z-delta .z-sr-only").first().textContent()) === "up 12.4%, better than last month", "frase de la variación");
    ok((await box.locator(".z-delta").first().getAttribute("data-sentiment")) === "good", "sentimiento");
    const goal = box.locator(".z-progress-goal__track");
    ok(/of goal, Behind pace$/.test((await goal.getAttribute("aria-valuetext")) ?? ""), "ritmo en el valor");
    ok((await box.locator(".z-funnel__stage").count()) === 3, "tres etapas");
    ok((await box.locator(".z-bar-list__row").first().textContent())?.includes("Google"), "BarList ordenada");
  });

  await test("Dashboard · Gauge de 240° con aguja sin React: la cifra queda bajo el cubo, fuera del recorrido de la aguja", async () => {
    const box = await inject(
      '<div class="z-gauge" data-value="8.4" data-max="10" data-arc="240" data-needle data-label="Score" data-zones="4:danger:Poor|7:warning:Fair|10:success:Great"></div>',
      "320px",
    );
    const [number, hub, low] = await box.locator(".z-gauge").evaluate((el) => {
      const rect = (node) => node.getBoundingClientRect().toJSON();
      const svg = el.querySelector(".z-gauge__svg");
      // Punta de la aguja en el valor mínimo (el extremo izquierdo del arco), en píxeles de la página.
      const m = svg.getScreenCTM();
      const p = new DOMPoint(50 + 34 * Math.sin((240 * Math.PI) / 180), 50 - 34 * Math.cos((240 * Math.PI) / 180)).matrixTransform(m);
      return [rect(el.querySelector(".z-gauge__number")), rect(el.querySelector(".z-gauge__hub")), { y: p.y }];
    });
    ok(number.top >= hub.bottom, `la cifra empieza bajo el cubo: ${number.top} ≥ ${hub.bottom}`);
    ok(number.top >= low.y, `y bajo la punta de la aguja en el mínimo: ${number.top} ≥ ${low.y}`);
  });

  await test("Dashboard · Tracker sin React: una parada, flechas entre días y etiqueta del día activo", async () => {
    const box = await inject(ui("Tracker"));
    const bars = box.locator(".z-tracker__bar");
    ok((await box.locator('.z-tracker__bar[tabindex="0"]').count()) === 1, "una sola parada");
    await bars.last().focus();
    await page.keyboard.press("ArrowLeft");
    await until(async () => (await bars.nth(6).getAttribute("tabindex")) === "0", "la parada pasa al día anterior");
    ok(await page.evaluate(() => document.activeElement?.classList.contains("z-tracker__bar")), "el foco sigue en una barra");
    ok((await box.locator(".z-tracker__tip-text").textContent()) === "Nov 7: Maintenance", "etiqueta del día activo");
    await page.keyboard.press("Home");
    await until(async () => (await box.locator(".z-tracker__tip-text").textContent()) === "Nov 1: Operational", "Inicio va al primero");
    await page.keyboard.press("Escape");
    await until(async () => (await box.locator(".z-tracker__tip").count()) === 0, "Escape oculta la etiqueta");
  });

  await test("Dashboard · DashboardGrid sin React: coger con Espacio, mover con flechas, soltar con Intro y orden del DOM al día", async () => {
    const box = await inject(ui("DashboardGrid"), "1200px");
    const handle = box.locator('.z-dashboard-grid__item[data-id="revenue"] .z-dashboard-grid__handle');
    await handle.focus();
    await page.keyboard.press("Space");
    ok((await handle.getAttribute("aria-pressed")) === "true", "aria-pressed al coger");
    ok((await box.locator(".z-dashboard-grid__canvas[data-drop]").count()) === 1, "hueco de destino");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    const got = await events();
    const change = got.find(([t]) => t === "z:layoutchange");
    ok(change, "z:layoutchange al soltar");
    const revenue = change[1].layout.find((i) => i.id === "revenue");
    const sources = change[1].layout.find((i) => i.id === "sources");
    ok(revenue.y === 3 && sources.y === 0, `intercambio con la de debajo: ${JSON.stringify(change[1].layout)}`);
    const order = await box.locator(".z-dashboard-grid__item").evaluateAll((els) => els.map((e) => e.dataset.id));
    ok(order[0] === "sources", `el DOM sigue el orden de lectura: ${order}`);
    await until(
      () => page.evaluate(() => document.activeElement?.closest(".z-dashboard-grid__item")?.dataset.id === "revenue"),
      "el foco vuelve al asa",
    );
    // Escape devuelve la pieza.
    await page.keyboard.press("Space");
    await page.keyboard.press("Shift+ArrowLeft");
    await page.keyboard.press("Escape");
    ok((await events()).length === 0, "cancelar no emite");
    ok((await box.locator('.z-dashboard-grid__item[data-id="revenue"]').getAttribute("data-w")) === "8", "conserva el ancho");
  });

  await test("Dashboard · DashboardGrid sin React: arrastrar el asa con el puntero mueve la pieza", async () => {
    const box = await inject(ui("DashboardGrid"), "1200px");
    const handle = box.locator('.z-dashboard-grid__item[data-id="revenue"] .z-dashboard-grid__handle');
    const a = await handle.boundingBox();
    const from = await box.locator('.z-dashboard-grid__item[data-id="revenue"]').boundingBox();
    const to = await box.locator('.z-dashboard-grid__item[data-id="sources"]').boundingBox();
    const x = a.x + a.width / 2;
    const y = a.y + a.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + 30, { steps: 3 });
    await page.mouse.move(x, y + (to.y - from.y), { steps: 10 });
    ok((await box.locator(".z-dashboard-grid[data-dragging]").count()) === 1, "estado de arrastre");
    ok((await box.locator(".z-dashboard-grid__canvas[data-drop]").count()) === 1, "hueco de destino");
    await page.mouse.up();
    const change = (await events()).find(([t]) => t === "z:layoutchange");
    ok(change, "z:layoutchange al soltar");
    const revenue = change[1].layout.find((i) => i.id === "revenue");
    const sources = change[1].layout.find((i) => i.id === "sources");
    ok(revenue.y === 3 && sources.y === 0, `intercambio: ${JSON.stringify(change[1].layout)}`);
    ok((await box.locator(".z-dashboard-grid[data-dragging]").count()) === 0, "sin estado de arrastre al soltar");
  });

  await test("Kanban · Sin React: Espacio coge, flecha derecha cambia de columna, Intro suelta y z:move", async () => {
    const box = await inject(ui("KanbanBoard"), "1200px");
    const first = box.locator('.z-kanban__card[data-id="c1"]');
    ok((await box.locator('.z-kanban__card[tabindex="0"]').count()) === 1, "una sola parada");
    await first.focus();
    await page.keyboard.press("ArrowDown");
    await until(() => page.evaluate(() => document.activeElement?.dataset.id === "c2"), "flecha abajo va a la siguiente");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Space");
    await until(async () => (await box.locator('.z-kanban__card[data-id="c1"]').getAttribute("data-grabbed")) === "key", "cogida");
    await page.keyboard.press("ArrowRight");
    await until(
      async () => (await box.locator('[data-column="doing"] .z-kanban__card[data-id="c1"]').count()) === 1,
      "pasa a la columna siguiente",
    );
    ok(await page.evaluate(() => document.activeElement?.dataset.id === "c1"), "el foco sigue en la tarjeta");
    await page.keyboard.press("Enter");
    const move = (await events()).find(([t]) => t === "z:move");
    ok(move && move[1].toColumn === "doing" && move[1].fromColumn === "todo", `z:move: ${JSON.stringify(move?.[1] ?? null).slice(0, 120)}`);
    await page.keyboard.press("Space");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Escape");
    await until(async () => (await box.locator('[data-column="doing"] .z-kanban__card[data-id="c1"]').count()) === 1, "Escape la devuelve");
    ok(!(await events()).some(([t]) => t === "z:move"), "cancelar no emite");
  });

  await test("Kanban · Sin React: arrastrar una tarjeta a otra columna con el puntero", async () => {
    const box = await inject(ui("KanbanBoard"), "1200px");
    const card = box.locator('.z-kanban__card[data-id="c2"]');
    const done = box.locator('.z-kanban__column[data-column="done"]');
    const a = await card.boundingBox();
    const b = await done.boundingBox();
    await page.mouse.move(a.x + 20, a.y + 10);
    await page.mouse.down();
    await page.mouse.move(a.x + 40, a.y + 20, { steps: 3 });
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 10 });
    await until(async () => (await box.locator('[data-column="done"] .z-kanban__placeholder').count()) === 1, "hueco en el destino");
    await page.mouse.up();
    const move = (await events()).find(([t]) => t === "z:move");
    ok(move && move[1].toColumn === "done" && move[1].index === 0, `z:move: ${JSON.stringify(move?.[1] ?? null).slice(0, 120)}`);
    ok((await box.locator('[data-column="done"] .z-kanban__card[data-id="c2"]').count()) === 1, "la tarjeta está en Done");
  });

  await test("Kanban · Sin React: un clic sin arrastre abre la tarjeta y un arrastre no", async () => {
    const box = await inject(ui("KanbanBoard"), "1200px");
    await box.locator('.z-kanban__card[data-id="c1"] .z-kanban__title').click();
    const open = (await events()).filter(([t]) => t === "z:open");
    ok(open.length === 1 && open[0][1].cardId === "c1", `z:open con el clic: ${JSON.stringify(open)}`);
    const card = box.locator('.z-kanban__card[data-id="c2"]');
    const done = box.locator('.z-kanban__column[data-column="done"]');
    const a = await card.boundingBox();
    const b = await done.boundingBox();
    await page.mouse.move(a.x + 20, a.y + 10);
    await page.mouse.down();
    await page.mouse.move(a.x + 40, a.y + 20, { steps: 3 });
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 10 });
    await page.mouse.up();
    const after = await events();
    ok(
      after.some(([t]) => t === "z:move"),
      "el arrastre mueve",
    );
    ok(!after.some(([t]) => t === "z:open"), `el arrastre no abre: ${JSON.stringify(after.map(([t]) => t))}`);
  });

  await test("Kanban · Sin React: estado de la tarjeta (con actividad) y agente entre los asignados", async () => {
    const box = await inject(ui("KanbanBoard", 1), "1200px");
    const running = box.locator('.z-kanban__card[data-id="t2"]');
    ok(
      (await running.locator(".z-kanban__status[data-tone='accent'][data-busy] .z-spinner").count()) === 1,
      "estado en marcha con indicador",
    );
    ok((await running.locator(".z-kanban__status").textContent()).trim() === "Running", "texto del estado");
    ok((await box.locator('.z-kanban__card[data-id="t3"] .z-kanban__status svg').count()) === 1, "estado con icono");
    ok((await running.locator('.z-avatar[data-kind="agent"][data-shape="rounded"]').count()) === 1, "el agente, con avatar propio");
    ok((await running.locator('.z-avatar:not([data-kind])[data-shape="circle"]').count()) === 1, "la persona, con avatar redondo");
    const said = (await running.locator(".z-kanban__people .z-sr-only").textContent()) ?? "";
    ok(said.includes("Writer bot (agent)") && said.includes("Ana López") && !said.includes("Ana López (agent)"), `lector: ${said}`);
  });

  await test("Kanban · Sin React: columnas que se mueven con el asa y el teclado (Escape devuelve)", async () => {
    const box = await inject(ui("KanbanBoard", 1), "1200px");
    const order = () => box.locator(".z-kanban__column").evaluateAll((cols) => cols.map((c) => c.dataset.column).join(","));
    const handle = box.locator('[data-handle="queue"]');
    ok((await order()) === "queue,running,review", `orden inicial: ${await order()}`);
    await handle.focus();
    await page.keyboard.press("Space");
    await until(async () => (await handle.getAttribute("aria-pressed")) === "true", "Espacio coge la columna");
    await page.keyboard.press("ArrowRight");
    await until(async () => (await order()) === "running,queue,review", "flecha derecha la mueve");
    ok(await page.evaluate(() => document.activeElement?.getAttribute("data-handle") === "queue"), "el foco sigue en el asa");
    ok(!(await events()).some(([t]) => t === "z:columnmove"), "sin aviso hasta soltar");
    await page.keyboard.press("Enter");
    await until(async () => (await handle.getAttribute("aria-pressed")) === "false", "Intro la suelta");
    const move = (await events()).find(([t]) => t === "z:columnmove");
    ok(
      move && move[1].columnId === "queue" && move[1].index === 1 && move[1].columns.map((c) => c.id).join() === "running,queue,review",
      `z:columnmove: ${JSON.stringify(move?.[1] ?? null).slice(0, 160)}`,
    );
    await page.keyboard.press("Space");
    await page.keyboard.press("End");
    await until(async () => (await order()) === "running,review,queue", "Fin la lleva al final");
    await page.keyboard.press("Escape");
    await until(async () => (await order()) === "running,queue,review", "Escape la devuelve");
    ok(!(await events()).some(([t]) => t === "z:columnmove"), "cancelar no emite");
  });

  await test("Kanban · Sin React: arrastrar una columna por su cabecera", async () => {
    const box = await inject(ui("KanbanBoard", 1), "1200px");
    const order = () => box.locator(".z-kanban__column").evaluateAll((cols) => cols.map((c) => c.dataset.column).join(","));
    const head = await box.locator('.z-kanban__column[data-column="review"] .z-kanban__count').boundingBox();
    const first = await box.locator('.z-kanban__column[data-column="queue"]').boundingBox();
    await page.mouse.move(head.x + 4, head.y + 4);
    await page.mouse.down();
    await page.mouse.move(head.x - 20, head.y + 4, { steps: 3 });
    await page.mouse.move(first.x + 10, head.y + 4, { steps: 12 });
    await until(async () => (await order()) === "review,queue,running", `se reordena en vivo: ${await order()}`);
    await page.mouse.up();
    const move = (await events()).find(([t]) => t === "z:columnmove");
    ok(move && move[1].columnId === "review" && move[1].index === 0, `z:columnmove: ${JSON.stringify(move?.[1] ?? null).slice(0, 120)}`);
  });

  await test("Kanban · Sin React: renombrar una columna en sitio (doble clic, F2, Intro y Escape)", async () => {
    const box = await inject(ui("KanbanBoard", 1), "1200px");
    const name = box.locator('[data-rename="queue"]');
    const input = box.locator('[data-rename-input="queue"]');
    await name.dblclick();
    await until(() => input.evaluate((el) => el === document.activeElement), "doble clic abre el campo con el foco");
    ok((await input.inputValue()) === "Queue", "el campo trae el título");
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type("  Backlog ");
    await page.keyboard.press("Enter");
    await until(async () => ((await name.textContent()) ?? "").trim() === "Backlog", "Intro guarda el título");
    ok(await name.evaluate((el) => el === document.activeElement), "el foco vuelve al título");
    const rename = (await events()).filter(([t]) => t === "z:columnrename");
    ok(
      rename.length === 1 && rename[0][1].columnId === "queue" && rename[0][1].title === "Backlog",
      `z:columnrename: ${JSON.stringify(rename)}`,
    );
    ok(
      (await box.locator('.z-kanban__column[data-column="queue"]').getAttribute("aria-labelledby")) !== null &&
        (await box.locator('.z-kanban__column[data-column="queue"] h3').textContent()).trim() === "Backlog",
      "el encabezado de la columna dice el título nuevo",
    );
    await page.keyboard.press("F2");
    await until(() => input.evaluate((el) => el === document.activeElement), "F2 abre el campo");
    await page.keyboard.type("Nope");
    await page.keyboard.press("Escape");
    await until(async () => (await input.count()) === 0, "Escape cierra el campo");
    ok(((await name.textContent()) ?? "").trim() === "Backlog", "Escape no cambia el título");
    await page.keyboard.press("Enter");
    await until(() => input.evaluate((el) => el === document.activeElement), "Intro abre el campo");
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Enter");
    ok(((await name.textContent()) ?? "").trim() === "Backlog", "un título vacío no se guarda");
    ok(!(await events()).some(([t]) => t === "z:columnrename"), "ni Escape ni un título vacío emiten");
  });

  await test("Usuarios · MemberList sin React: búsqueda que anuncia, cambio de rol y quitar con el foco en la siguiente", async () => {
    const box = await inject(ui("MemberList"));
    await box.locator("[data-search]").fill("mar");
    await until(async () => (await box.locator(".z-member-list__row").count()) === 1, "filtra por nombre");
    await until(async () => (await box.locator(".z-member-list [data-live]").textContent()) === "1 results", "anuncia los resultados");
    await box.locator("[data-search]").fill("");
    await until(async () => (await box.locator(".z-member-list__row").count()) === 3, "vuelven todas");
    await box.locator('select[data-member="m2"]').selectOption("member");
    ok(
      (await events()).some(([t, d]) => t === "z:rolechange" && d.memberId === "m2" && d.role === "member"),
      "z:rolechange",
    );
    const remove = box.locator('[data-remove="m2"]');
    ok((await remove.getAttribute("aria-label")) === "Remove Marco Rossi", "nombre del botón");
    await remove.click();
    ok(
      (await events()).some(([t, d]) => t === "z:remove" && d.memberId === "m2"),
      "z:remove",
    );
    await until(async () => (await box.locator('[data-id="m2"]').count()) === 0, "la fila desaparece");
    ok(await page.evaluate(() => document.activeElement?.closest(".z-member-list") !== null), "el foco queda en la lista");
  });

  await test("Usuarios · ProfileEditor sin React: error tras salir del campo, foco al primero al guardar y z:submit", async () => {
    const box = await inject(ui("ProfileEditor"));
    const name = box.locator('input[name="name"]');
    await name.fill("");
    ok((await name.getAttribute("aria-invalid")) === null, "sin error mientras se escribe");
    await name.blur();
    await until(async () => (await name.getAttribute("aria-invalid")) === "true", "error al salir");
    const described = (await name.getAttribute("aria-describedby")) ?? "";
    ok(described.endsWith("-error"), `el error se une al campo: ${described}`);
    ok(
      (await box.locator(".z-profile-editor__error").first().textContent())?.includes("Enter your name."),
      "mensaje que dice cómo corregir",
    );
    await box.locator('input[name="handle"]').fill("1x");
    await box.locator('button[type="submit"]').click();
    await until(() => page.evaluate(() => document.activeElement?.getAttribute("name") === "name"), "el foco va al primero con error");
    ok((await box.locator(".z-profile-editor__status").textContent()) === "Fix 2 fields to save.", "cuántos errores");
    await name.fill("Ana López");
    await box.locator('input[name="handle"]').fill("ana_lopez");
    await box.locator('textarea[name="bio"]').fill("Hola");
    ok((await box.locator(".z-profile-editor__counter").textContent())?.trim() === "4 of 160", "contador");
    await box.locator('button[type="submit"]').click();
    const submit = (await events()).find(([t]) => t === "z:submit");
    ok(submit && submit[1].values.handle === "ana_lopez", "z:submit con los valores");
    ok((await name.getAttribute("aria-invalid")) === null, "sin errores");
  });

  await test("AvatarGroup: el siguiente avatar no tapa la presencia, tampoco en RTL", async () => {
    const avatar = (name) =>
      `<li class="z-avatar-group__item"><span class="z-avatar" data-size="md" data-shape="circle" role="img" aria-label="${name}"><span class="z-avatar__initials" aria-hidden="true">${name}</span><span class="z-avatar__status" data-status="online" role="img" aria-label="Available"></span></span></li>`;
    for (const dir of ["ltr", "rtl"]) {
      const box = await inject(
        `<div dir="${dir}"><ul class="z-avatar-group" data-size="md">${["AL", "MR", "YT"].map(avatar).join("")}</ul></div>`,
      );
      const covered = await box.locator(".z-avatar__status").evaluateAll(
        (all) =>
          all.filter((e) => {
            const r = e.getBoundingClientRect();
            return [0.2, 0.5, 0.8].some((x) => document.elementFromPoint(r.x + r.width * x, r.y + r.height / 2) !== e);
          }).length,
      );
      ok(covered === 0, `${dir}: ${covered} tapados`);
    }
  });

  await test("PriceBreakdown en 260 px: el importe va en la línea de su etiqueta", async () => {
    const box = await inject(
      `<div style="inline-size: 260px"><dl class="z-summary"><div class="z-summary__row"><dt class="z-summary__label">Weekly discount</dt><dd class="z-summary__value">€1,405.00</dd></div></dl></div>`,
    );
    const top = (s) => box.locator(s).evaluate((e) => e.getBoundingClientRect().top);
    ok(Math.abs((await top(".z-summary__label")) - (await top(".z-summary__value"))) < 4, "misma línea");
  });

  await test("Usuarios · AvatarGroup sin React: el +N abre la lista de sobrantes y Escape la cierra", async () => {
    const box = await inject(zui.AvatarGroup.examples.at(-1).html);
    const more = box.locator(".z-avatar-group__more");
    ok((await more.locator(".z-sr-only").textContent()) === "2 more", "nombre del botón");
    await more.click();
    await until(
      () => page.evaluate(() => document.querySelector(".z-avatar-group__popover")?.matches(":popover-open") ?? false),
      "se abre",
    );
    ok((await page.locator(".z-avatar-group__popover .z-persona").count()) === 2, "dos personas");
    await page.keyboard.press("Escape");
    await until(() => page.evaluate(() => !document.querySelector(".z-avatar-group__popover")?.matches(":popover-open")), "se cierra");
  });

  await test("Layouts · AppBar sin React: data-scrolled al desplazar su contenedor", async () => {
    const markup = `<div class="dp-scroller" style="block-size: 300px; overflow: auto">${zout.AppBar.examples[0].html}<div style="block-size: 1200px"></div></div>`;
    const box = await inject(markup);
    const bar = box.locator(".z-appbar");
    ok((await bar.getAttribute("data-scrolled")) === null, "sin desplazar");
    await box.locator(".dp-scroller").evaluate((el) => {
      el.scrollTop = 200;
    });
    await until(async () => (await bar.getAttribute("data-scrolled")) === "", "con algo desplazado");
  });
}
