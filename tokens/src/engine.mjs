// Reglas de una marca: resuelve sus tokens, comprueba el archivo, deriva los acentos con nombre, mide el contraste y
// escribe el CSS. No toca el disco ni guarda nada entre marcas distintas: recibe los datos (base.json, esquema, usos de
// color de las hojas) y vale igual en src/build.mjs, en el comando `zuix-brand` y en el editor de zui.
import { gradientProblem, parseColor } from "./color.mjs";
import { measure } from "./contrast.mjs";
import { brandFamilies } from "./families.mjs";
import { unbalanced, validate as validateSchema } from "./schema.mjs";

export { parseColor };
export const THEMES = ["dark", "light"];
const own = (object, key) => (object && Object.hasOwn(object, key) ? object[key] : undefined);
const REF = /\{([a-z0-9.-]+)\}/gi;

// Tokens de la familia del acento. Con un acento con nombre se derivan con la fórmula de la marca para su acento
// principal en ese tema; si la marca les da un valor fijo (un primitivo, sin pasar por `accent`), con la de
// base.json. `solid` y `text` del acento sustituyen a accent-solid y accent-text.
export const ACCENT_FAMILY = ["accent-hover", "accent-solid", "accent-solid-hover", "accent-text", "accent-soft", "accent-ring"];
const ACCENT_NAME = /^[a-z][a-z0-9-]*$/;
const refsOf = (raw) => [...String(raw).matchAll(REF)].map((m) => m[1]).filter((ref) => !ref.startsWith("p."));

/** Fila de contraste que no llega, como la leen una persona y un agente. */
const failureText = (r) => `${r.what}: ${r.ratio.toFixed(2)} (mín. ${r.min})`;

/**
 * Tokens de marca y tema que un estilo visual puede cambiar. Su valor de partida se declara además como --z-base-*, solo
 * en :root, para que [data-skin] pueda volver a él en cualquier elemento.
 */
const SKIN_BASE = [
  "canvas",
  "canvas-gradient",
  "surface-solid",
  "glass-bg",
  "glass-border",
  "glass-highlight",
  "glass-specular",
  "glass-shadow",
  "overlay",
  "line-strong",
  "row-hover",
  "shadow-sm",
  "shadow-md",
  "shadow-lg",
  "danger",
  "danger-text",
  "font-display",
  "font-sans",
];

/**
 * Motor de marcas sobre unos datos: `base` (src/base.json), `schema` (brand.schema.json), `uses` (usos de color de las
 * hojas), `skins` (src/skins.json, solo para escribir y medir los estilos), `pending` (claves de contraste anotadas) y `colors` (tokens que tienen que ser un color que se pueda medir).
 * Un problema es { code, path, message, theme?, accent?, what?, ratio?, min? }.
 */
export function createEngine({ base, schema = null, uses = { text: [], borders: [] }, pending = [], colors = [], skins = null }) {
  const pendingKeys = new Set(pending);
  const isPending = (r) => Boolean(r.key && pendingKeys.has(r.key));

  /** Valor sin resolver de un token para una marca y tema, con la misma precedencia que la cascada de tokens.css. */
  function rawToken(name, brand, theme) {
    if (/^font-(display|sans|mono)$/.test(name))
      return name === "font-display" ? (brand.fonts.display ?? brand.fonts.sans) : brand.fonts[name.slice(5)];
    return (
      own(brand.themes[theme], name) ??
      own(base.semantic, name) ??
      own(brand.component, name) ??
      own(base.component, name) ??
      own(brand.scale, name) ??
      own(base.scale, name)
    );
  }

  /**
   * Valor de un token con sus referencias `{nombre}` y `{p.primitivo}` sustituidas, o `null` si no existe.
   * Lanza un error si las referencias forman un ciclo.
   */
  function expandToken(name, brand, theme, trail = []) {
    const raw = rawToken(name, brand, theme);
    if (raw == null) return null;
    if (trail.includes(name)) throw new Error(`referencia circular: ${[...trail, name].join(" → ")}`);
    return String(raw).replace(/\{([a-z0-9.-]+)\}/gi, (all, ref) =>
      ref.startsWith("p.") ? (own(brand.primitives, ref.slice(2)) ?? all) : (expandToken(ref, brand, theme, [...trail, name]) ?? all),
    );
  }

  /** Nombres de token que define una marca en un tema (los de la base y los suyos). */
  const tokenNames = (brand, theme) => [
    ...new Set([
      ...Object.keys(base.scale),
      ...Object.keys(base.semantic),
      ...Object.keys(base.component),
      ...Object.keys(brand.scale ?? {}),
      ...Object.keys(brand.component ?? {}),
      ...Object.keys(brand.themes[theme]),
    ]),
  ];

  /** Todas las claves --z-* que existen para una marca (para validar referencias). */
  const knownNames = (brand) => new Set([...THEMES.flatMap((t) => tokenNames(brand, t)), "font-display", "font-sans", "font-mono"]);

  /** Valor con sus referencias como variables de CSS. Lo que no existe se da a `report`, que por defecto no hace nada. */
  function css(value, brand, where, report = () => {}) {
    const names = knownNames(brand);
    return String(value).replace(REF, (_, ref) => {
      if (ref.startsWith("p.")) {
        const key = ref.slice(2);
        if (!Object.hasOwn(brand.primitives, key)) report(`${where} referencia el primitivo inexistente "${key}"`);
        return `var(--zp-${key})`;
      }
      if (!names.has(ref)) report(`${where} referencia el token inexistente "${ref}"`);
      return `var(--z-${ref})`;
    });
  }

  const decl = (obj, brand, prefix = "--z-") =>
    Object.entries(obj)
      .map(([k, v]) => `  ${prefix}${k}: ${css(v, brand, k)};`)
      .join("\n");

  /** Problemas de forma: esquema y paréntesis. Con alguno, el resto de funciones no puede usar la marca. */
  function shapeProblems(brand) {
    return [...validateSchema(brand, schema), ...unbalanced(brand)].map((text) => {
      const at = text.indexOf(": ");
      return { code: "schema", path: text.slice(0, at), message: text.slice(at + 2) };
    });
  }

  /** Problemas que no dependen del contraste: obligatorios, simetría entre temas, referencias y ciclos. */
  function checkBrand(brand) {
    const problems = [];
    const add = (code, path, message, theme) => {
      if (!problems.some((p) => p.message === message)) problems.push({ code, path, message, ...(theme ? { theme } : {}) });
    };
    for (const t of THEMES)
      for (const key of base.required)
        if (!(key in brand.themes[t])) add("token", `themes.${t}.${key}`, `falta "${key}" en el tema ${t}`, t);
    // `:root` lleva el tema oscuro: un token que solo define un tema se heredaría en el otro con el valor equivocado.
    for (const [a, b] of [
      ["dark", "light"],
      ["light", "dark"],
    ])
      for (const key of Object.keys(brand.themes[a]))
        if (!(key in brand.themes[b]) && !(key in base.semantic))
          add("token", `themes.${b}.${key}`, `"${key}" está en el tema ${a} y falta en el tema ${b}`, b);
    for (const key of Object.keys(brand.scale ?? {}))
      if (!Object.hasOwn(base.scale, key)) add("token", `scale.${key}`, `scale."${key}" no es una clave de la escala común`);
    for (const [path, values, theme] of [
      ["primitives", brand.primitives],
      ["scale", brand.scale],
      ["component", brand.component],
      ...THEMES.map((t) => [`themes.${t}`, brand.themes[t], t]),
    ])
      for (const [key, value] of Object.entries(values ?? {}))
        css(value, brand, key, (message) => add("reference", `${path}.${key}`, message, theme));
    for (const t of THEMES)
      for (const name of tokenNames(brand, t)) {
        try {
          expandToken(name, brand, t);
        } catch (error) {
          add("reference", `themes.${t}.${name}`, error.message, t);
        }
      }
    return problems;
  }

  /**
   * Tokens que la medida de contraste no sabría leer. Se saltarían en silencio (la medida ignora lo que no es un color,
   * porque una hoja puede usar un degradado), así que en una marca de fuera son un error.
   */
  function colorProblems(brand) {
    const problems = [];
    for (const theme of THEMES) {
      const add = (name, why) => {
        const path = Object.hasOwn(brand.themes[theme], name)
          ? `themes.${theme}.${name}`
          : own(brand.component, name)
            ? `component.${name}`
            : name;
        problems.push({ code: "color", path, theme, message: `"${name}" ${why}` });
      };
      const bad = new Map(colors.map((name) => [name, expandToken(name, brand, theme)]).filter(([, v]) => v == null || !parseColor(v)));
      // Solo el origen: lo que se deriva de un token ilegible también lo es, y repetirlo tapa la causa.
      for (const [name, value] of bad)
        if (!refsOf(rawToken(name, brand, theme)).some((ref) => bad.has(ref)))
          add(name, `no es un color que se pueda medir (${value}): hexadecimal, rgb(), color-mix() en srgb o una referencia a uno`);
      const why = gradientProblem(expandToken("canvas-gradient", brand, theme));
      if (why) add("canvas-gradient", why);
    }
    return problems;
  }

  /** Filas de contraste de una marca en un tema. Lanza un error si un token que la medida necesita no es un color. */
  const contrastRows = (brand, theme, where = `${brand.name}/${theme}`) =>
    measure({ spec: base.contrast, expand: (name) => expandToken(name, brand, theme), uses, where });

  /** Tokens de una marca en un tema cuyo valor depende, directa o indirectamente, de alguno de `seeds` (incluidos). */
  function dependents(brand, theme, seeds) {
    const names = tokenNames(brand, theme);
    const out = new Set(seeds);
    for (let grew = true; grew; ) {
      grew = false;
      for (const name of names)
        if (!out.has(name) && refsOf(rawToken(name, brand, theme)).some((ref) => out.has(ref))) {
          out.add(name);
          grew = true;
        }
    }
    return out;
  }

  const withTheme = (brand, theme, values) => ({ ...brand, themes: { ...brand.themes, [theme]: values } });

  /** Tema de la marca con un acento con nombre aplicado y `onAccent` como fg-on-accent. */
  function accentTheme(brand, accent, theme, onAccent) {
    const own = brand.themes[theme];
    const derived = dependents(brand, theme, ["accent"]);
    const values = { ...own, accent: accent[theme] };
    for (const key of ACCENT_FAMILY) if (key in own && !derived.has(key)) delete values[key];
    if (accent.solid?.[theme]) values["accent-solid"] = accent.solid[theme];
    if (accent.text?.[theme]) values["accent-text"] = accent.text[theme];
    values["fg-on-accent"] = onAccent;
    return values;
  }

  const ownFailures = new WeakMap();
  /** Pares que no llegan a su mínimo con el acento y sí llegan con el acento principal de la marca. */
  function accentFailures(variant, brand, theme, where) {
    const failing = (b, w) => contrastRows(b, theme, w).rows.filter((r) => r.ratio < r.min && !isPending(r));
    if (!ownFailures.has(brand)) ownFailures.set(brand, {});
    const cache = ownFailures.get(brand);
    cache[theme] ??= new Set(failing(brand, theme).map((r) => r.what));
    return failing(variant, where).filter((r) => !cache[theme].has(r.what));
  }

  const resolved = new WeakMap();
  /**
   * Acentos con nombre de una marca, con su contraste ya medido. Para cada acento y tema se elige fg-on-accent: el
   * de la marca, blanco o el `fg` oscuro de la marca (el de su tema claro), el primero con el que todos los pares
   * del contrato llegan a su mínimo. Devuelve { accents: [{ name, variants: { dark, light }, tokens }], problems }:
   * `variants` es la marca con el acento aplicado en ese tema y `tokens`, los que el bloque `[data-accent]` redeclara.
   */
  function resolveAccents(brand) {
    if (resolved.has(brand)) return resolved.get(brand);
    const accents = [];
    const problems = [];
    const add = (p) => problems.push({ code: "accent", path: `accents.${p.accent}`, ...p });
    for (const [name, accent] of Object.entries(brand.accents ?? {})) {
      if (!ACCENT_NAME.test(name)) {
        add({ accent: name, message: `acento "${name}": el nombre debe cumplir ${ACCENT_NAME.source} (es el valor de data-accent)` });
        continue;
      }
      const variants = {};
      for (const theme of THEMES) {
        const where = `${brand.name}·${name}/${theme}`;
        // El acento y sus sustitutos son colores (literales o primitivos): se comprueba antes de medir nada.
        const unreadable = [
          ["", accent[theme]],
          [".solid", accent.solid?.[theme]],
          [".text", accent.text?.[theme]],
        ].filter(
          ([, raw]) =>
            raw != null && !parseColor(String(raw).replace(/\{p\.([a-z0-9.-]+)\}/gi, (all, k) => own(brand.primitives, k) ?? all)),
        );
        if (unreadable.length) {
          for (const [key, raw] of unreadable)
            add({
              code: "color",
              path: `accents.${name}${key}.${theme}`,
              accent: name,
              theme,
              message: `acento "${name}"${key}, tema ${theme}: "${raw}" no es un color que el build sepa leer (hex, rgb(), color-mix() en srgb o {p.primitivo})`,
            });
          continue;
        }
        const candidates = [brand.themes[theme]["fg-on-accent"], "#FFFFFF", brand.themes.light.fg];
        const seen = new Set();
        let best = null;
        try {
          for (const onAccent of candidates) {
            const variant = withTheme(brand, theme, accentTheme(brand, accent, theme, onAccent));
            const value = expandToken("fg-on-accent", variant, theme).toLowerCase();
            if (seen.has(value)) continue;
            seen.add(value);
            const fails = accentFailures(variant, brand, theme, where);
            if (!best || fails.length < best.fails.length) best = { variant, fails, value };
            if (!fails.length) break;
          }
        } catch (error) {
          add({ accent: name, theme, message: `acento "${name}", tema ${theme}: ${error.message}` });
          continue;
        }
        if (best.fails.length) {
          const list = best.fails
            .slice(0, 8)
            .map((r) => `\n    ${failureText(r)}`)
            .join("");
          const more = best.fails.length > 8 ? `\n    … y ${best.fails.length - 8} más` : "";
          const worst = best.fails.reduce((a, r) => (r.ratio / r.min < a.ratio / a.min ? r : a));
          add({
            code: "contrast",
            path: `accents.${name}.${theme}`,
            accent: name,
            theme,
            what: worst.what,
            ratio: worst.ratio,
            min: worst.min,
            message: `acento "${name}", tema ${theme}: ${best.fails.length} pares no llegan a su mínimo ni con fg-on-accent blanco ni con el fg oscuro de la marca (el mejor, ${best.value}):${list}${more}\n    Ajusta el color del acento en ese tema o declara "solid" o "text" para ese tema.`,
          });
        }
        variants[theme] = best.variant;
      }
      if (variants.dark && variants.light) {
        const seeds = ["accent", "fg-on-accent", ...ACCENT_FAMILY];
        const all = new Set(THEMES.flatMap((t) => [...dependents(variants[t], t, seeds)]));
        // Primero la familia del acento; después, en el orden del contrato, lo que se calcula a partir de ella.
        const tokens = [...seeds, ...THEMES.flatMap((t) => tokenNames(variants[t], t)).filter((n) => all.has(n) && !seeds.includes(n))];
        accents.push({ name, variants, tokens: [...new Set(tokens)] });
      }
    }
    const result = { accents, problems };
    resolved.set(brand, result);
    return result;
  }

  /**
   * CSS de los acentos con nombre de una marca. `roots` son los selectores de :root de la marca (`:root`, o
   * `:root[data-brand="x"]`). Cada acento redeclara, en el elemento con `data-accent` (sea :root o un descendiente),
   * todos los tokens que dependen del acento: una variable calculada en :root no se recalcula en un descendiente,
   * así que hay que volver a declararla donde cambia el acento.
   */
  function accentBlocks(brand, roots = [":root"]) {
    const label = brand.label ?? brand.name;
    const out = [];
    for (const a of resolveAccents(brand).accents) {
      const attr = `[data-accent="${a.name}"]`;
      const sels = (theme) => roots.flatMap((r) => [`${r}${theme}${attr}`, `${r}${theme} ${attr}`]);
      const body = (theme, names = a.tokens) =>
        decl(Object.fromEntries(names.map((n) => [n, rawToken(n, a.variants[theme], theme)])), a.variants[theme]);
      const indent = (text) => text.replace(/^/gm, "  ");
      out.push(
        `/* ${label}: acento «${a.name}» (data-accent), tema oscuro */`,
        `${sels("").join(",\n")} {\n${body("dark")}\n}`,
        `/* ${label}: acento «${a.name}», tema claro */`,
        `${sels('[data-theme="light"]').join(",\n")} {\n${body("light")}\n}`,
        `@media (prefers-color-scheme: light) {\n${indent(`${sels(":not([data-theme])").join(",\n")} {\n${body("light")}\n}`)}\n}`,
      );
      // Una preferencia del sistema que cambia un token del acento se repite aquí: el bloque del acento, más
      // específico, la taparía.
      const every = [...sels(""), ...sels('[data-theme="light"]'), ...sels(":not([data-theme])")].join(",\n");
      for (const [query, set] of [
        ["(prefers-contrast: more)", base.moreContrast],
        ["(forced-colors: active)", base.forcedColors],
      ]) {
        const keys = a.tokens.filter((n) => n in set);
        if (keys.length)
          out.push(`@media ${query} {\n${indent(`${every} {\n${decl(Object.fromEntries(keys.map((k) => [k, set[k]])), brand)}\n}`)}\n}`);
      }
    }
    return out.join("\n");
  }

  /** Tokens que algún estilo cambia, con todo lo que se calcula a partir de ellos. */
  const skinTokens = (() => {
    if (!skins) return null;
    const seeds = new Set(
      [...Object.values(skins.groups), ...Object.values(skins.skins).flatMap((s) => [s.tokens, s.dark, s.light])].flatMap((t) =>
        Object.keys(t ?? {}),
      ),
    );
    const known = new Set([...Object.keys(base.scale), ...Object.keys(base.semantic), ...Object.keys(base.component), ...base.required]);
    const shared = { ...base.scale, ...base.semantic, ...base.component };
    const fonts = ["font-display", "font-sans"];
    const all = new Set([...seeds, ...fonts]);
    for (let grew = true; grew; ) {
      grew = false;
      for (const [name, raw] of Object.entries(shared))
        if (!all.has(name) && refsOf(raw).some((ref) => all.has(ref))) {
          all.add(name);
          grew = true;
        }
    }
    const list = [...all];
    const perBrand = list.filter((n) => fonts.includes(n) || (known.has(n) && !(n in shared)));
    const missing = [...perBrand, "danger-text"].filter((n) => !SKIN_BASE.includes(n));
    if (missing.length) throw new Error(`skins.json cambia tokens de marca que no están en SKIN_BASE: ${missing.join(", ")}`);
    return {
      shared,
      perBrand: SKIN_BASE,
      formula: list.filter((n) => n in shared && !SKIN_BASE.includes(n)),
      own: list.filter((n) => !known.has(n) && !fonts.includes(n)),
    };
  })();
  const baseOf = (values) => Object.fromEntries(SKIN_BASE.filter((n) => n in values).map((n) => [`base-${n}`, values[n]]));

  /** Tokens de un estilo en un tema, con sus grupos ya sumados. */
  function skinValues(name, theme) {
    const skin = skins.skins[name];
    return Object.assign({}, ...(skin.use ?? []).map((g) => skins.groups[g]), skin.tokens, skin[theme]);
  }

  /** La marca con un estilo aplicado en los dos temas: sirve para medir su contraste. */
  function skinnedBrand(brand, name) {
    const fonts = { "font-display": brand.fonts.display ?? brand.fonts.sans, "font-sans": brand.fonts.sans };
    const themes = Object.fromEntries(
      THEMES.map((t) => [t, { ...brand.themes[t], ...baseOf({ ...fonts, ...brand.themes[t] }), ...skinValues(name, t) }]),
    );
    return { ...brand, themes };
  }

  /**
   * Hoja de estilos visuales (`data-skin`). No depende de la marca. El primer bloque vuelve a declarar en el elemento
   * todo lo que un estilo puede cambiar, con su valor de partida: así se recalcula lo derivado y un estilo dentro de
   * otro empieza limpio. Después, cada estilo pone solo lo suyo. `:not(#z)` le da la especificidad que hace falta para
   * ganar a los temas y a los acentos de una marca cuando el atributo va en :root.
   */
  function skinBlocks() {
    const every = "[data-skin]:not(#z)";
    const block = (selector, tokens) =>
      `${selector} {\n${Object.entries(tokens)
        .map(([k, v]) => `  --z-${k}: ${String(v).replace(REF, "var(--z-$1)")};`)
        .join("\n")}\n}`;
    const indent = (text) => text.replace(/^/gm, "  ");
    const start = {
      ...Object.fromEntries(skinTokens.perBrand.map((n) => [n, `{base-${n}}`])),
      ...Object.fromEntries(skinTokens.formula.map((n) => [n, skinTokens.shared[n]])),
      ...Object.fromEntries(skinTokens.own.map((n) => [n, "initial"])),
    };
    const out = [`/* Punto de partida: lo que un estilo puede cambiar, con el valor de la marca */`, block(every, start)];
    for (const [name, skin] of Object.entries(skins.skins)) {
      const dark = skinValues(name, "dark");
      const light = skinValues(name, "light");
      const only = new Set([...Object.keys(skin.dark ?? {}), ...Object.keys(skin.light ?? {})]);
      const attr = `[data-skin="${name}"]:not(#z)`;
      if (Object.keys(dark).length) out.push(`/* ${skin.label} */`, block(attr, dark));
      if (!only.size) continue;
      const values = Object.fromEntries([...only].map((n) => [n, light[n] ?? start[n]]));
      const themed = (root) => [`${root}${attr}`, `${root} ${attr}`].join(",\n");
      out.push(
        block(themed(':root[data-theme="light"]'), values),
        `@media (prefers-color-scheme: light) {\n${indent(block(themed(":root:not([data-theme])"), values))}\n}`,
      );
    }
    // Al final: lo que la persona pide al sistema manda sobre cualquier estilo.
    const touched = new Set([...skinTokens.perBrand, ...skinTokens.formula]);
    for (const [query, set] of [
      ["(prefers-contrast: more)", base.moreContrast],
      ["(forced-colors: active)", base.forcedColors],
    ]) {
      const keys = Object.keys(set).filter((n) => touched.has(n));
      const strong = [":root", ":root[data-theme]"].flatMap((r) => [`${r}${every}`, `${r} ${every}`]).join(",\n");
      out.push(`@media ${query} {\n${indent(block(strong, Object.fromEntries(keys.map((k) => [k, set[k]]))))}\n}`);
    }
    return out.join("\n");
  }

  function brandBlocks(brand, scope, accentRoots = [scope]) {
    const accents = resolveAccents(brand);
    const fonts = { "font-display": brand.fonts.display ?? brand.fonts.sans, "font-sans": brand.fonts.sans, "font-mono": brand.fonts.mono };
    const sel = (theme) => `${scope}[data-theme="${theme}"]`;
    const themeBody = (t) =>
      `  color-scheme: ${t};\n${decl({ ...base.semantic, ...brand.themes[t], ...baseOf({ ...base.semantic, ...brand.themes[t] }) }, brand)}`;
    // Mismos selectores que los temas, para que estas preferencias ganen a cualquiera de ellos.
    const everyTheme = [scope, sel("dark"), sel("light")].join(",\n");
    const preference = (query, tokens) =>
      `@media ${query} {\n${`${everyTheme} {\n${decl({ ...tokens, ...baseOf(tokens) }, brand)}\n}`.replace(/^/gm, "  ")}\n}`;
    return [
      `/* ${brand.label ?? brand.name}: primitivos, fuentes, escala y tokens de componente */`,
      `${scope} {`,
      decl(brand.primitives, brand, "--zp-"),
      decl({ ...fonts, ...baseOf(fonts) }, brand),
      decl({ ...base.scale, ...(brand.scale ?? {}) }, brand),
      decl({ ...base.component, ...(brand.component ?? {}) }, brand),
      `}`,
      `/* ${brand.label ?? brand.name}: tema oscuro (por defecto) */`,
      `${scope},\n${sel("dark")} {\n${themeBody("dark")}\n}`,
      `/* ${brand.label ?? brand.name}: tema claro */`,
      `${sel("light")} {\n${themeBody("light")}\n}`,
      `@media (prefers-color-scheme: light) {\n${`${scope}:not([data-theme]) {\n${themeBody("light")}\n}`.replace(/^/gm, "  ")}\n}`,
      // Va en el mismo selector que la escala de la marca: con uno más débil, `--z-touch-target: 0px` de la marca ganaría.
      `/* ${brand.label ?? brand.name}: puntero principal grueso (dedo). Los controles sm y md crecen hasta el objetivo táctil */`,
      `@media (pointer: coarse) {\n${`${scope} {\n${decl(base.coarse, brand)}\n}`.replace(/^/gm, "  ")}\n}`,
      `/* ${brand.label ?? brand.name}: más contraste a petición de la persona (prefers-contrast: more) */`,
      preference("(prefers-contrast: more)", base.moreContrast),
      `/* ${brand.label ?? brand.name}: colores forzados (alto contraste de Windows). El sistema pone los colores; aquí se retira lo que no fuerza */`,
      preference("(forced-colors: active)", base.forcedColors),
      // Al final: cada acento gana a los temas de la marca por especificidad (lleva además [data-accent]).
      ...(accents.accents.length ? [accentBlocks(brand, accentRoots)] : []),
    ].join("\n");
  }

  /**
   * Una marca completa: comprueba, mide y escribe. Con cualquier problema `css` es null. `families` son las familias
   * que la marca pide primero en cada pila; cargarlas es cosa de quien llama.
   */
  function compile(input, header = "") {
    const result = (problems, contrast = { checked: 0, failures: [] }) => ({ css: null, families: [], problems, contrast });
    const shape = shapeProblems(input);
    if (shape.length) return result(shape);
    // Copia propia: las cachés van por objeto y quien llama puede seguir editando el suyo.
    const brand = structuredClone(input);
    const problems = [...checkBrand(brand)];
    if (!problems.length) problems.push(...colorProblems(brand));
    if (!problems.length) problems.push(...resolveAccents(brand).problems.filter((p) => p.code !== "contrast"));
    if (problems.length) return result(problems);
    const contrast = checkContrast(brand);
    for (const f of contrast.failures)
      if (!f.accent)
        problems.push({
          code: "contrast",
          path: `themes.${f.theme}`,
          theme: f.theme,
          what: f.what,
          ratio: f.ratio,
          min: f.min,
          message: failureText(f),
        });
    problems.push(...resolveAccents(brand).problems);
    if (problems.length) return result(problems, contrast);
    // Mismas raíces que la marca por defecto en tokens.css: el acento propio empata en especificidad con el de esa hoja
    // y gana por orden cuando se carga detrás del paraguas.
    const roots = [":root:not([data-brand])", `:root[data-brand="${brand.name}"]`];
    return {
      css: `${header}\n${brandBlocks(brand, ":root", roots)}\n`,
      families: brandFamilies(brand).map((f) => f.family),
      problems,
      contrast,
    };
  }

  /** Contraste de una marca y de sus acentos con nombre, en los dos temas. */
  function checkContrast(brand) {
    const rows = THEMES.flatMap((theme) => contrastRows(brand, theme).rows.map((r) => ({ theme, ...r })));
    const { accents, problems } = resolveAccents(brand);
    const unreadable = problems.find((p) => p.code !== "contrast");
    if (unreadable) throw new Error(`${brand.name}: ${unreadable.message}`);
    for (const a of accents)
      for (const theme of THEMES)
        rows.push(
          ...contrastRows(a.variants[theme], theme, `${brand.name}·${a.name}/${theme}`).rows.map((r) => ({ theme, accent: a.name, ...r })),
        );
    const failures = rows.filter((r) => r.ratio < r.min);
    return { checked: rows.length, rows, failures: failures.filter((r) => !isPending(r)), pending: failures.filter(isPending) };
  }

  return {
    accentBlocks,
    brandBlocks,
    skinBlocks,
    skinnedBrand,
    checkBrand,
    checkContrast,
    compile,
    css,
    expandToken,
    knownNames,
    rawToken,
    resolveAccents,
    shapeProblems,
    tokenNames,
  };
}
