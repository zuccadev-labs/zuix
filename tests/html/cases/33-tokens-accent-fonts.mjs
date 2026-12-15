// Tokens: acento con nombre (`data-accent`) y hoja de fuentes por marca (`fonts/<marca>.css`).
// El acento se prueba con una marca de prueba: la hoja de zuccadev y, encima, el CSS que el build genera para un
// acento inventado (no es el de ninguna aplicación). Lo que se mide es la cascada: en un descendiente cambian el
// acento y todo lo que se calcula con él; el resto de tokens sigue igual. Cada caso abre su propia página.
import { accentBlocks, loadAll, resolveAccents } from "../../../tokens/src/build.mjs";

const VIEWPORT = { width: 900, height: 600 };
const ACCENT = { dark: "#22C55E", light: "#15803D", solid: { dark: "#15803D" } };

export default async function ({ page, test, ok }) {
  const origin = new URL(page.url()).origin;
  const browser = page.context().browser();

  async function open(html, { colorScheme = "dark" } = {}) {
    const p = await browser.newPage({ viewport: VIEWPORT, colorScheme });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(`${r.status()}: ${r.url()}`);
    });
    // Una página del mismo origen que el servidor de la prueba, para que las hojas carguen con rutas relativas.
    await p.goto(`${origin}/examples/html/page.css`);
    await p.setContent(html, { waitUntil: "load" });
    return { p, errors };
  }

  await test("tokens · acento con nombre: en un descendiente cambian el acento y sus derivados, y nada más", async () => {
    const brand = { ...structuredClone(loadAll().brands.find((b) => b.name === "zuccadev")), accents: { prueba: ACCENT } };
    const { problems } = resolveAccents(brand);
    ok(problems.length === 0, `la marca de prueba no pasa el contraste: ${problems.join(" · ")}`);
    const probe = `<span class="probe" style="color: var(--z-accent-text); background: var(--z-button-primary-bg); border: 2px solid var(--z-accent); outline: 2px solid var(--z-fg-on-accent); box-shadow: var(--z-focus-ring); text-decoration-color: var(--z-card-tinted-bg); caret-color: var(--z-fg); column-rule-color: var(--z-surface-solid); accent-color: var(--z-success)">Aa</span>`;
    const html = `<!doctype html><html data-theme="dark"><head>
      <link rel="stylesheet" href="/tokens/dist/brands/zuccadev.css">
      <style>${accentBlocks(brand, [":root"])}</style>
    </head><body><div id="plain">${probe}</div><div id="panel" data-accent="prueba">${probe}</div></body></html>`;
    const { p, errors } = await open(html);
    try {
      const read = () =>
        p.evaluate(() => {
          const props = [
            "color",
            "backgroundColor",
            "borderTopColor",
            "outlineColor",
            "boxShadow",
            "textDecorationColor",
            "caretColor",
            "columnRuleColor",
            "accentColor",
          ];
          const of = (id) => {
            const s = getComputedStyle(document.querySelector(`#${id} .probe`));
            return Object.fromEntries(props.map((k) => [k, s[k]]));
          };
          return { plain: of("plain"), panel: of("panel") };
        });
      const derived = ["color", "backgroundColor", "borderTopColor", "boxShadow", "textDecorationColor"];
      const same = ["caretColor", "columnRuleColor", "accentColor"];
      const check = (label, { plain, panel }, expect) => {
        for (const k of derived) ok(plain[k] !== panel[k], `${label}: ${k} no cambia con data-accent (${plain[k]})`);
        for (const k of same) ok(plain[k] === panel[k], `${label}: ${k} cambia y no depende del acento (${plain[k]} → ${panel[k]})`);
        ok(panel.borderTopColor === expect.accent, `${label}: accent ${panel.borderTopColor}, se esperaba ${expect.accent}`);
        ok(panel.backgroundColor === expect.solid, `${label}: accent-solid ${panel.backgroundColor}, se esperaba ${expect.solid}`);
        ok(panel.outlineColor === "rgb(255, 255, 255)", `${label}: fg-on-accent ${panel.outlineColor}`);
      };
      // Tema oscuro: accent #22C55E, accent-solid propio #15803D.
      check("oscuro", await read(), { accent: "rgb(34, 197, 94)", solid: "rgb(21, 128, 61)" });
      // Tema claro: accent #15803D y accent-solid derivado del acento (la marca lo deriva igual).
      await p.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
      check("claro", await read(), { accent: "rgb(21, 128, 61)", solid: "rgb(21, 128, 61)" });
      // Sin data-theme manda el sistema: con preferencia clara, el bloque claro del acento.
      await p.emulateMedia({ colorScheme: "light" });
      await p.evaluate(() => document.documentElement.removeAttribute("data-theme"));
      check("sistema claro", await read(), { accent: "rgb(21, 128, 61)", solid: "rgb(21, 128, 61)" });
      // En <html> el acento vale para toda la página.
      await p.emulateMedia({ colorScheme: "dark" });
      await p.evaluate(() => document.documentElement.setAttribute("data-accent", "prueba"));
      const root = await read();
      ok(
        JSON.stringify(root.plain) === JSON.stringify(root.panel),
        `con data-accent en <html> las dos zonas deben coincidir: ${JSON.stringify(root)}`,
      );
      ok(root.plain.borderTopColor === "rgb(34, 197, 94)", `acento en <html>: ${root.plain.borderTopColor}`);
      ok(errors.length === 0, errors.join(" · "));
    } finally {
      await p.close();
    }
  });

  await test("tokens · fuentes: fonts/dazlabs.css carga DM Sans y el texto se pinta con ella", async () => {
    const html = `<!doctype html><html><head>
      <link rel="stylesheet" href="/tokens/dist/brands/dazlabs.css">
      <link rel="stylesheet" href="/tokens/dist/fonts/dazlabs.css">
      <style>span { font-size: 32px; white-space: nowrap } </style>
    </head><body>
      <span id="token" style="font-family: var(--z-font-sans)">Hamburgefonstiv 0123 ñ ą</span><br>
      <span id="system" style="font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif">Hamburgefonstiv 0123 ñ ą</span><br>
      <span id="mono" style="font-family: var(--z-font-mono)">Hamburgefonstiv 0123</span><br>
      <span id="mono-system" style="font-family: ui-monospace, SFMono-Regular, Menlo, monospace">Hamburgefonstiv 0123</span>
    </body></html>`;
    const { p, errors } = await open(html);
    try {
      const r = await p.evaluate(async () => {
        const loaded = await document.fonts.load('16px "DM Sans"', "Hamburgefonstiv ñ ą");
        const mono = await document.fonts.load('16px "JetBrains Mono"', "Hamburgefonstiv");
        await document.fonts.ready;
        const width = (id) => document.getElementById(id).getBoundingClientRect().width;
        return {
          faces: loaded.map((f) => `${f.family} ${f.status} ${f.unicodeRange.slice(0, 12)}`),
          mono: mono.map((f) => `${f.family} ${f.status}`),
          check: document.fonts.check('16px "DM Sans"'),
          checkMono: document.fonts.check('16px "JetBrains Mono"'),
          token: width("token"),
          system: width("system"),
          monoToken: width("mono"),
          monoSystem: width("mono-system"),
          display: [...document.fonts].filter((f) => f.family.replace(/"/g, "") === "DM Sans").map((f) => f.display),
        };
      });
      // check() da true también si no hay ninguna @font-face con ese nombre: por eso se exige además la carga.
      ok(r.faces.length >= 1 && r.faces.every((f) => f.includes("loaded")), `DM Sans no cargó: ${JSON.stringify(r.faces)}`);
      ok(r.faces.length === 2, `«ñ» (latin) y «ą» (latin-ext) cargan los dos subconjuntos: ${JSON.stringify(r.faces)}`);
      ok(r.check && r.checkMono, `document.fonts.check: DM Sans ${r.check}, JetBrains Mono ${r.checkMono}`);
      ok(r.mono.length >= 1 && r.mono.every((f) => f.includes("loaded")), `JetBrains Mono no cargó: ${JSON.stringify(r.mono)}`);
      ok(r.display.length === 2 && r.display.every((d) => d === "swap"), `font-display: ${r.display}`);
      ok(
        Math.abs(r.token - r.system) > 1,
        `el texto con --z-font-sans mide lo mismo que con la fuente del sistema (${r.token} px): no se pinta con DM Sans`,
      );
      ok(Math.abs(r.monoToken - r.monoSystem) > 1, `--z-font-mono mide lo mismo que la monoespaciada del sistema (${r.monoToken} px)`);
      ok(errors.length === 0, errors.join(" · "));
    } finally {
      await p.close();
    }
  });
}
