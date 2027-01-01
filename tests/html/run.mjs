#!/usr/bin/env node
// Prueba el contrato HTML sin framework: sirve el repo, abre examples/html/index.html y ejercita
// @zuccadev-labs/zuix-zui/dom y @zuccadev-labs/zuix-zout/dom. Sale con código ≠ 0 si algo falla. Capturas en tests/html/shots/<navegador>/.
// Uso: node tests/html/run.mjs [filtro] [--repeat=N]      BROWSER=chromium|firefox|webkit|all (por defecto chromium)   NO_WEBGL=1 sin WebGL
//   ZUIX_CASE_TIMEOUT=ms corta un caso colgado (por defecto 300000; un caso largo pide más con test(nombre, fn, { timeout })).
//   El mismo límite vale entre casos (código de un archivo fuera de test()). Un archivo colgado se diagnostica (memoria,
//   procesos) y se repite una vez con el navegador relanzado, con aviso; si se cuelga otra vez, la pasada se corta.
//   --repeat=N repite N veces la pasada completa de cada navegador, con una página nueva cada vez (los casos comparten página).
// Los casos viven en tests/html/cases/*.mjs: cada archivo exporta `default async (ctx)` y registra casos
// con ctx.test(nombre, fn, { timeout? }). ctx = { page, test, ok, card, settle, shots, browserName, note, Unverifiable }.
// `throw new Unverifiable(motivo)` marca el caso como no verificable en ese motor (no cuenta como fallo);
// `note(texto)` deja una observación bajo el caso en curso.
import "../own-network.mjs";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdirSync, readFileSync, readdirSync } from "node:fs";
import { dirname, extname, join, normalize, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium, firefox, webkit } from "playwright-core";
import { applyNoWebgl, noWebglLaunch } from "../webgl.mjs";
import { shiftClock } from "../clock.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const here = dirname(fileURLToPath(import.meta.url));
const filter = process.argv
  .slice(2)
  .find((a) => !a.startsWith("--"))
  ?.toLowerCase();
const CASE_TIMEOUT = Number(process.env.ZUIX_CASE_TIMEOUT) || 300000;
const repeat = Math.max(1, Number(process.argv.find((a) => a.startsWith("--repeat="))?.slice(9)) || 1);
const TYPES = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".svg": "image/svg+xml",
  ".json": "application/json",
  ".woff2": "font/woff2",
};
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  // Las imágenes de muestra de los ejemplos (`/img/…`) son las del sitio: viven en zudocs/static/img.
  const file = path.startsWith("/img/") ? join(root, "zudocs/static", normalize(path)) : join(root, normalize(path));
  // Se lee sin comprobar antes si existe: un archivo que falta o una carpeta fallan en la propia lectura.
  let body;
  try {
    if (!file.startsWith(root + sep)) throw new Error("fuera del repositorio");
    body = readFileSync(file);
  } catch {
    res.writeHead(404);
    return res.end();
  }
  res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
  res.end(body);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const url = `http://127.0.0.1:${server.address().port}/examples/html/index.html`;

// NO_WEBGL=1 lanza los motores sin WebGL, como el Firefox de los runners de CI (tests/webgl.mjs).
const ENGINES = {
  chromium: () => chromium.launch({ channel: "chrome", headless: true, ...noWebglLaunch("chromium") }),
  firefox: () => firefox.launch({ headless: true, ...noWebglLaunch("firefox") }),
  webkit: () => webkit.launch({ headless: true, ...noWebglLaunch("webkit") }),
};
const engines = (process.env.BROWSER ?? "chromium") === "all" ? Object.keys(ENGINES) : (process.env.BROWSER ?? "chromium").split(",");
const wanted = Array.from({ length: repeat }, () => engines).flat();
const caseFiles = readdirSync(join(here, "cases"))
  .filter((f) => f.endsWith(".mjs"))
  .sort();
let failedTotal = 0;
/** Señal de "no verificable en este motor": el caso no cuenta como fallo. */
class Unverifiable extends Error {}

for (const browserName of wanted) {
  const shots = join(here, "shots", browserName);
  mkdirSync(shots, { recursive: true });
  let browser;
  try {
    browser = applyNoWebgl(await ENGINES[browserName](), browserName);
  } catch (error) {
    console.log(`✗ ${browserName}: no se pudo lanzar (${String(error.message).split("\n")[0]})`);
    failedTotal += 1;
    continue;
  }
  const problems = [];
  let page;
  // La página compartida, con sus vigías de errores. Es una función porque, tras un cuelgue del motor, el navegador se
  // relanza y la página se abre de nuevo.
  async function openPage() {
    const p = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    p.setDefaultTimeout(15000);
    await shiftClock(p);
    p.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
    p.on("console", (m) => {
      if (m.type() === "error" && !m.text().includes("Failed to load resource")) problems.push(`console: ${m.text()}`);
    });
    p.on("requestfailed", (r) => {
      // WebKit pide un audio, cancela esa petición y lo vuelve a pedir por rangos: no es un fallo de red.
      // Playwright no siempre la clasifica como `media`: se reconoce por la extensión del archivo de audio.
      const audio = r.resourceType() === "media" || /\.(wav|mp3|ogg|oga|webm|m4a)(\?|$)/i.test(r.url());
      if (audio && /cancel|abort/i.test(r.failure()?.errorText ?? "")) return;
      // Un iframe que se retira o cambia de dirección mientras carga cancela su petición (WebPreview navega y se quita
      // enseguida): no es un fallo de red. Solo peticiones de documento de un marco que no es la página.
      if (r.resourceType() === "document" && r.frame() !== p.mainFrame() && /cancel|abort|interrupt/i.test(r.failure()?.errorText ?? ""))
        return;
      problems.push(`request: ${r.url()}`);
    });
    p.on("response", (r) => {
      if (r.status() >= 400) problems.push(`${r.status()}: ${r.url()}`);
    });
    // La página de ejemplos es grande (cientos de tarjetas): su carga no usa el límite de 15 s de las acciones.
    await p.goto(url, { timeout: 60000 });
    await p.waitForFunction(() => customElements.get("z-icon"));
    page = p;
  }
  await openPage();

  const results = [];
  let notes = [];
  const note = (text) => notes.push(text);
  // Un caso colgado (el motor deja de responder) se corta a los CASE_TIMEOUT ms (o su `timeout`) con su nombre, y el resto
  // del archivo no corre: la página compartida ya no es fiable. Sin este límite, el job se quedaba mudo hasta el timeout de la CI.
  let hung = false;
  // Vigilante entre casos: el código de un archivo que va fuera de test() (un page.evaluate de preparación, un goto)
  // no tiene límite, y si el motor deja de responder ahí el job se quedaba mudo hasta que la CI lo cancelaba (dos
  // horas y media en WebKit). `deadline` se mueve con cada caso: el límite del que está en marcha o, entre casos,
  // CASE_TIMEOUT desde que terminó el último. Pasado, el archivo se da por colgado y dice tras qué caso se quedó.
  let deadline = Date.now() + CASE_TIMEOUT;
  let lastDone = "(ninguno)";
  let current = "";
  // Vigilante de un intento: avisa cuando pasa `deadline` y mide cuánto se retrasa su propio temporizador. Un retraso
  // grande dice que el proceso de Node estuvo parado, no solo la página (la máquina sin CPU o sin memoria).
  function stallWatch() {
    let resolveStall;
    const stalled = new Promise((resolve) => {
      resolveStall = resolve;
    });
    let last = Date.now();
    let lag = 0;
    const timer = setInterval(() => {
      const now = Date.now();
      lag = Math.max(lag, now - last - 5000);
      last = now;
      if (now > deadline) resolveStall(true);
    }, 5000);
    return { stalled, stop: () => clearInterval(timer), lag: () => lag };
  }
  // Lo que hacía la máquina al colgarse: memoria y procesos con más CPU. Solo en Linux (la CI) y sin romper nada si falla.
  function diagnose(lag) {
    console.log(`  diagnóstico: el temporizador del runner llegó a retrasarse ${Math.round(lag / 1000)} s`);
    if (process.platform !== "linux") return;
    try {
      const run = (cmd, args) => execFileSync(cmd, args, { encoding: "utf8", timeout: 5000 }).trimEnd().split("\n");
      const lines = [...run("free", ["-m"]), ...run("ps", ["-eo", "pid,pcpu,pmem,rss,etime,comm", "--sort=-pcpu"]).slice(0, 8)];
      for (const line of lines) console.log(`      ${line}`);
    } catch (error) {
      console.log(`      (sin diagnóstico: ${String(error.message).split("\n")[0]})`);
    }
  }
  // Cierra el navegador colgado (close() puede no volver nunca) y abre otro con la página de nuevo.
  async function relaunch() {
    await Promise.race([browser.close().catch(() => {}), new Promise((r) => setTimeout(r, 10000))]);
    browser = applyNoWebgl(await ENGINES[browserName](), browserName);
    await openPage();
  }
  async function test(name, fn, { timeout = CASE_TIMEOUT } = {}) {
    if (filter && !filter.split("|").some((f) => name.toLowerCase().includes(f))) return;
    if (hung) return;
    notes = [];
    current = name;
    const started = Date.now();
    deadline = started + timeout + 30000;
    let timer;
    try {
      await Promise.race([
        fn(),
        new Promise((_, reject) => {
          timer = setTimeout(() => {
            hung = true;
            reject(new Error(`se colgó: más de ${timeout / 1000} s sin terminar`));
          }, timeout);
        }),
      ]);
      results.push([true, name, notes]);
    } catch (error) {
      if (error instanceof Unverifiable) {
        results.push([null, `${name} — ${error.message}`, notes]);
        return;
      }
      if (hung) {
        results.push([false, `${name} — ${error.message}`, notes]);
        return;
      }
      await page.screenshot({ path: join(shots, `FAIL-${results.length}.png`) }).catch(() => {});
      results.push([
        false,
        // Una acción que agota el tiempo (un clic tapado, un elemento que no llega a estar estable) lleva el registro
        // de Playwright: dice qué esperaba y qué lo impidió. Sale siempre, recortado, porque un fallo que solo ocurre
        // en la CI no se puede repetir en local para verlo; el resto de errores, en una línea (con DEBUG, enteros).
        `${name} — ${String(error.message)
          .split("\n")
          .slice(0, process.env.DEBUG ? 30 : /Call log:/.test(String(error.message)) ? 16 : 1)
          .join("\n")}`,
        notes,
      ]);
      await page.keyboard.press("Escape").catch(() => {});
    } finally {
      clearTimeout(timer);
      deadline = Date.now() + CASE_TIMEOUT;
      lastDone = name;
      // Progreso en vivo: si algo se cuelga, el registro dice cuál fue el último caso que terminó.
      const last = results.at(-1);
      console.log(`  ${last[0] ? "ok" : last[0] === null ? "n/v" : "FAIL"} ${name} (${Date.now() - started} ms)`);
    }
  }
  const ok = (cond, msg) => {
    if (!cond) throw new Error(msg);
  };
  const card = (name) => page.locator(`[data-component="${name}"]`);
  // 350 ms y, si la máquina va lenta, lo que falte para que acaben las animaciones cortas: medir a media entrada fallaba.
  const settle = async () => {
    await page.waitForTimeout(350);
    await page.evaluate(() => {
      const short = document.getAnimations().filter((a) => a.playState === "running" && a.effect?.getComputedTiming().endTime <= 1000);
      return Promise.race([Promise.allSettled(short.map((a) => a.finished)), new Promise((r) => setTimeout(r, 2000))]).then(() => {});
    });
  };

  // Un archivo de casos que se cuelga o falla fuera de un caso (el motor deja de responder y a veces arrastra al proceso entero: en la CI, WebKit
  // ha parado la máquina minutos) se diagnostica, el navegador se relanza y el archivo se repite una vez, con aviso.
  // Si se cuelga otra vez, falla y la pasada se corta. Un caso que falla sin colgarse no se repite nunca.
  const retried = [];
  let attempt = 0;
  files: for (const file of caseFiles) {
    for (let tries = 1; ; tries++) {
      attempt += 1;
      const mine = attempt;
      const before = results.length;
      hung = false;
      current = "";
      deadline = Date.now() + CASE_TIMEOUT;
      // Lo que quede de un intento colgado no vuelve a correr casos: su `test` ya no es el vigente.
      const ctx = {
        page,
        test: (name, fn, options) => (mine === attempt ? test(name, fn, options) : Promise.resolve()),
        ok,
        card,
        settle,
        shots,
        browserName,
        note,
        Unverifiable,
      };
      const watch = stallWatch();
      const run = (async () => (await import(pathToFileURL(join(here, "cases", file)).href)).default(ctx))();
      // Un error fuera de test() (un goto de preparación que agota el tiempo con la máquina cargada) no tumba el runner:
      // se trata como un cuelgue, porque la página compartida queda en un estado desconocido.
      let thrown = null;
      const stalled = await Promise.race([run.then(() => false), watch.stalled])
        .catch((error) => {
          thrown = error;
          return false;
        })
        .finally(watch.stop);
      if (!stalled && !hung && !thrown) break;
      const where = thrown
        ? `falló fuera de un caso, después de «${lastDone}»: ${String(thrown.message).split("\n")[0]}`
        : stalled
          ? `se colgó fuera de un caso, después de «${lastDone}»`
          : `se colgó en «${current}»`;
      diagnose(watch.lag());
      if (tries === 1) {
        console.log(`  ${file}: ${where}; se relanza ${browserName} y el archivo se repite una vez`);
        retried.push(`${file}: ${where}`);
        results.length = before;
        await relaunch();
        continue;
      }
      hung = true;
      results.push([false, `${file}: ${where}, también al repetirlo; la pasada se corta aquí`, []]);
      console.log(`  FAIL ${file}: ${where}, también al repetirlo`);
      break files;
    }
  }
  if (!hung) {
    await page.mouse.move(5, 5);
    await page.screenshot({ path: join(shots, "page-dark.png"), fullPage: true }).catch(() => {});
    await test("sin errores de consola ni de red", async () => ok(problems.length === 0, problems.slice(0, 5).join(" | ")));
  }
  // Con el motor colgado, close() puede no volver nunca.
  await Promise.race([browser.close().catch(() => {}), new Promise((r) => setTimeout(r, 10000))]);

  // Un archivo repetido tras un cuelgue pasa, pero se avisa: en la CI, como anotación del job.
  for (const line of retried) {
    console.log(`! [${browserName}] repetido tras un cuelgue del motor: ${line}`);
    if (process.env.GITHUB_ACTIONS) console.log(`::warning title=Cuelgue de ${browserName} (repetido)::${line}`);
  }
  for (const [pass, name, extra = []] of results) {
    console.log(`${pass ? "✓" : pass === null ? "–" : "✗"} [${browserName}] ${name}`);
    for (const line of extra) console.log(`      · ${line}`);
  }
  const failed = results.filter(([pass]) => pass === false).length;
  const skipped = results.filter(([pass]) => pass === null).length;
  failedTotal += failed;
  console.log(
    failed
      ? `✗ ${browserName}: ${failed} de ${results.length} fallan`
      : `✓ ${browserName}: ${results.length} casos${skipped ? ` (${skipped} no verificables)` : ""} · contrato HTML sin framework`,
  );
}
server.close();
process.exit(failedTotal ? 1 : 0);
