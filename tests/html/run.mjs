#!/usr/bin/env node
// Prueba el contrato HTML sin framework: sirve el repo, abre examples/html/index.html y ejercita
// @zuccadev-labs/zuix-zui/dom y @zuccadev-labs/zuix-zout/dom. Sale con código ≠ 0 si algo falla. Capturas en tests/html/shots/<navegador>/.
// Uso: node tests/html/run.mjs [filtro] [--repeat=N]      BROWSER=chromium|firefox|webkit|all (por defecto chromium)   NO_WEBGL=1 sin WebGL
//   ZUIX_CASE_TIMEOUT=ms corta un caso colgado (por defecto 300000; un caso largo pide más con test(nombre, fn, { timeout })).
//   El mismo límite vale entre casos: si el código de un archivo fuera de test() no avanza, la pasada se corta y dice tras qué caso.
//   --repeat=N repite N veces la pasada completa de cada navegador, con una página nueva cada vez (los casos comparten página).
// Los casos viven en tests/html/cases/*.mjs: cada archivo exporta `default async (ctx)` y registra casos
// con ctx.test(nombre, fn, { timeout? }). ctx = { page, test, ok, card, settle, shots, browserName, note, Unverifiable }.
// `throw new Unverifiable(motivo)` marca el caso como no verificable en ese motor (no cuenta como fallo);
// `note(texto)` deja una observación bajo el caso en curso.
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
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".json": "application/json" };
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
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.setDefaultTimeout(15000);
  await shiftClock(page);
  const problems = [];
  page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error" && !m.text().includes("Failed to load resource")) problems.push(`console: ${m.text()}`);
  });
  page.on("requestfailed", (r) => {
    // WebKit pide un audio, cancela esa petición y lo vuelve a pedir por rangos: no es un fallo de red.
    // Playwright no siempre la clasifica como `media`: se reconoce por la extensión del archivo de audio.
    const audio = r.resourceType() === "media" || /\.(wav|mp3|ogg|oga|webm|m4a)(\?|$)/i.test(r.url());
    if (audio && /cancel|abort/i.test(r.failure()?.errorText ?? "")) return;
    // Un iframe que se retira o cambia de dirección mientras carga cancela su petición (WebPreview navega y se quita
    // enseguida): no es un fallo de red. Solo peticiones de documento de un marco que no es la página.
    if (r.resourceType() === "document" && r.frame() !== page.mainFrame() && /cancel|abort|interrupt/i.test(r.failure()?.errorText ?? ""))
      return;
    problems.push(`request: ${r.url()}`);
  });
  page.on("response", (r) => {
    if (r.status() >= 400) problems.push(`${r.status()}: ${r.url()}`);
  });

  const results = [];
  let notes = [];
  const note = (text) => notes.push(text);
  // Un caso colgado (el motor deja de responder) se corta a los CASE_TIMEOUT ms (o su `timeout`) con su nombre, y la pasada termina
  // ahí: la página compartida ya no es fiable. Sin este límite, el job se quedaba mudo hasta el timeout de la CI.
  let hung = false;
  // Vigilante entre casos: el código de un archivo que va fuera de test() (un page.evaluate de preparación, un goto)
  // no tiene límite, y si el motor deja de responder ahí el job se quedaba mudo hasta que la CI lo cancelaba (dos
  // horas y media en WebKit). `deadline` se mueve con cada caso: el límite del que está en marcha o, entre casos,
  // CASE_TIMEOUT desde que terminó el último. Pasado, la pasada se corta y dice tras qué caso se quedó.
  let deadline = Date.now() + CASE_TIMEOUT;
  let lastDone = "(ninguno)";
  async function test(name, fn, { timeout = CASE_TIMEOUT } = {}) {
    if (filter && !filter.split("|").some((f) => name.toLowerCase().includes(f))) return;
    if (hung) return;
    notes = [];
    const started = Date.now();
    deadline = started + timeout + 30000;
    let timer;
    try {
      await Promise.race([
        fn(),
        new Promise((_, reject) => {
          timer = setTimeout(() => {
            hung = true;
            reject(new Error(`se colgó: más de ${timeout / 1000} s sin terminar; la pasada se corta aquí`));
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
  const settle = () => page.waitForTimeout(350);

  await page.goto(url);
  await page.waitForFunction(() => customElements.get("z-icon"));
  const ctx = { page, test, ok, card, settle, shots, browserName, note, Unverifiable };
  let watch;
  const stalled = new Promise((resolve) => {
    watch = setInterval(() => {
      if (Date.now() > deadline) resolve(true);
    }, 5000);
  });
  for (const file of caseFiles) {
    const run = (async () => (await import(pathToFileURL(join(here, "cases", file)).href)).default(ctx))();
    if (await Promise.race([run.then(() => false), stalled])) {
      hung = true;
      results.push([false, `${file}: se colgó fuera de un caso, después de «${lastDone}»; la pasada se corta aquí`, []]);
      console.log(`  FAIL ${file}: se colgó fuera de un caso, después de «${lastDone}»`);
      break;
    }
  }
  clearInterval(watch);
  if (!hung) {
    await page.mouse.move(5, 5);
    await page.screenshot({ path: join(shots, "page-dark.png"), fullPage: true }).catch(() => {});
    await test("sin errores de consola ni de red", async () => ok(problems.length === 0, problems.slice(0, 5).join(" | ")));
  }
  // Con el motor colgado, close() puede no volver nunca.
  await Promise.race([browser.close().catch(() => {}), new Promise((r) => setTimeout(r, 10000))]);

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
