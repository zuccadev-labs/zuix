// Acabado de cristal de zicon (`effect="glass"`): el plano no cambia ni un byte, el cristal trae sus capas con ids
// únicos por instancia y referencias que no salen del propio SVG, el tono sale de los tokens y el tamaño decide la
// versión simplificada. También la silueta llena que se saca de los trazados y el binding de React.
import "./helpers/dom.mjs";
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { React, renderToStaticMarkup } from "./helpers/react.mjs";
import "../../zicon/src/all.ts";
import { glassNodes, iconEffect, iconTone, isCompact, silhouetteOf } from "../../zicon/src/glass.ts";
import { Icon } from "../../zicon/src/Icon.tsx";
import { iconNames } from "../../zicon/src/names.ts";
import { registerIcons } from "../../zicon/src/registry.ts";
import { iconElement, iconGlassNodes, iconSvg } from "../../zicon/src/svg.ts";

registerIcons([{ name: "t-glass", o: ["M1 1h2"], s: ["M2 2L10 2L10 10L2 10Z"] }]);

/** Ids que define un marcado y referencias (`url(#…)`, `href="#…"`) que usa. */
const ids = (markup: string) => [...markup.matchAll(/ id="([^"]+)"/g)].map((m) => m[1] as string);
const refs = (markup: string) => [...markup.matchAll(/(?:url\(#|href="#)([^)"]+)/g)].map((m) => m[1] as string);

describe("effect ausente o flat: el icono de siempre", () => {
  const flat =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" focusable="false" aria-hidden="true" data-icon="t-glass" data-variant="outline" class="z-icon"><path d="M1 1h2"/></svg>';
  test("iconSvg da el mismo marcado sin effect, con flat y con un valor desconocido", () => {
    assert.equal(iconSvg("t-glass"), flat);
    assert.equal(iconSvg("t-glass", { effect: "flat", tone: "danger" }), flat);
    assert.equal(iconSvg("t-glass", { effect: "Glass" as never }), flat);
  });
  test("los 366 iconos, en las dos variantes, salen igual con y sin effect: flat", () => {
    for (const name of iconNames)
      for (const variant of ["outline", "solid"] as const) {
        const plain = iconSvg(name, { variant, size: 24 });
        assert.equal(iconSvg(name, { variant, size: 24, effect: "flat" }), plain);
        assert.doesNotMatch(plain, /data-effect|<defs|url\(/);
      }
  });
  test("iconElement y <Icon> tampoco cambian", () => {
    assert.equal(iconElement("t-glass").outerHTML, iconElement("t-glass", { effect: "flat" }).outerHTML);
    const a = renderToStaticMarkup(React.createElement(Icon, { name: "calendar" as never }));
    const b = renderToStaticMarkup(React.createElement(Icon, { name: "calendar" as never, effect: "flat", tone: "info" }));
    assert.equal(a, b);
    assert.doesNotMatch(a, /data-effect|data-tone|<defs/);
  });
});

describe("effect: glass", () => {
  test("marca el SVG y conserva su contrato (clase, tamaño, accesibilidad)", () => {
    const svg = iconSvg("calendar", { effect: "glass", size: 48, label: "Calendar" });
    assert.match(svg, /^<svg [^>]*data-icon="calendar" data-variant="outline" data-effect="glass" data-tone="accent" class="z-icon">/);
    assert.match(svg, /width="48" height="48"/);
    assert.match(svg, /role="img" aria-label="Calendar"/);
    // Las capas no llevan nombre propio: nada de role, aria-label ni title dentro.
    assert.equal(svg.match(/role=|aria-label=|<title/g)?.length, 2);
  });
  test("capas: degradado del tono, recorte, esmerilado, sombra interior, máscara y plano de respaldo", () => {
    const svg = iconSvg("camera", { effect: "glass", size: 48, tone: "success" });
    for (const piece of [
      "<defs>",
      "<linearGradient",
      'stop-color="var(--z-icon-glass-success-from, currentColor)"',
      'stop-color="var(--z-icon-glass-success-to, currentColor)"',
      "<clipPath",
      "<feGaussianBlur",
      "<feMorphology",
      'flood-color="var(--z-icon-glass-rim, transparent)"',
      'fill="var(--z-icon-glass-shade, transparent)"',
      'fill="var(--z-icon-glass-frost, transparent)"',
      'fill="var(--z-icon-glass-glyph, currentColor)"',
      'opacity="var(--z-icon-glass-on, 1)"',
      'opacity="var(--z-icon-glass-flat, 0)"',
    ])
      assert.ok(svg.includes(piece), `falta ${piece}`);
    // Ningún color literal ni estilo en línea: todo sale de tokens, así que vale con una CSP estricta.
    assert.doesNotMatch(svg, /#[0-9a-f]{3,8}\b|rgb\(|style=/i);
  });
  test("ids únicos por instancia, y cada referencia apunta a un id del mismo SVG", () => {
    const a = iconSvg("clock", { effect: "glass", size: 48 });
    const b = iconSvg("clock", { effect: "glass", size: 48 });
    assert.ok(ids(a).length >= 8);
    assert.equal(new Set(ids(a)).size, ids(a).length);
    for (const id of ids(a)) assert.ok(!ids(b).includes(id), `id repetido entre instancias: ${id}`);
    for (const ref of refs(a)) assert.ok(ids(a).includes(ref), `referencia a un id ajeno: ${ref}`);
  });
  test("un tono desconocido o hostil vale accent", () => {
    assert.equal(iconTone("purple"), "accent");
    assert.equal(iconTone(undefined), "accent");
    assert.equal(iconTone("danger"), "danger");
    const svg = iconSvg("user", { effect: "glass", tone: '"><script>' as never });
    assert.match(svg, /data-tone="accent"/);
    assert.match(svg, /--z-icon-glass-accent-from/);
    assert.doesNotMatch(svg, /<script/);
  });
  test("iconEffect solo acepta glass", () => {
    assert.equal(iconEffect("glass"), "glass");
    assert.equal(iconEffect("GLASS"), "flat");
    assert.equal(iconEffect(null), "flat");
  });
  test("a 20 px o menos el cristal se simplifica: sin desenfoque, con el dibujo interior", () => {
    assert.equal(isCompact(16), true);
    assert.equal(isCompact("20px"), true);
    assert.equal(isCompact(" 18 "), true);
    assert.equal(isCompact(24), false);
    assert.equal(isCompact("1.5rem"), false);
    assert.equal(isCompact("100%"), false);
    assert.equal(isCompact(undefined), false);
    const small = iconSvg("clock", { effect: "glass", size: 16 });
    const big = iconSvg("clock", { effect: "glass", size: 48 });
    assert.doesNotMatch(small, /feGaussianBlur stdDeviation="[\d.]+"\/><\/filter>/);
    assert.match(big, /-frost"/);
    assert.doesNotMatch(small, /-frost"/);
    assert.match(small, /<mask /);
  });
  test("solid: el dibujo interior son los huecos del macizo", () => {
    const outline = iconSvg("calendar", { effect: "glass", size: 48 });
    const solid = iconSvg("calendar", { effect: "glass", size: 48, variant: "solid" });
    assert.match(solid, /<mask [^>]*>.*fill="black".*<\/mask>/);
    assert.doesNotMatch(outline, /fill="black"/);
    assert.match(solid, /data-variant="solid"/);
  });
  test("un icono sin registrar sale vacío, como en plano", () => {
    assert.deepEqual(iconGlassNodes("no-such-icon", { uid: "x" }), []);
    assert.match(iconSvg("no-such-icon", { effect: "glass" }), /class="z-icon"><\/svg>$/);
  });
  test("iconElement construye las mismas capas con el DOM", () => {
    const el = iconElement("chart-bar", { effect: "glass", size: 48, tone: "warning" });
    assert.equal(el.getAttribute("data-effect"), "glass");
    assert.equal(el.getAttribute("data-tone"), "warning");
    const markup = el.outerHTML;
    assert.ok(markup.includes("--z-icon-glass-warning-from"));
    assert.equal(new Set(ids(markup)).size, ids(markup).length);
    for (const ref of refs(markup)) assert.ok(ids(markup).includes(ref));
    assert.equal(el.querySelectorAll("use").length >= 6, true);
  });
  test("caja de otro tamaño: la geometría escala con ella", () => {
    const nodes = glassNodes([{ d: "M4 4L44 4L44 44L4 44Z", evenodd: false }], [], { uid: "big", viewBox: "0 0 48 48" });
    const json = JSON.stringify(nodes);
    assert.match(json, /"stdDeviation":"3"/);
    assert.match(json, /"x":"0","y":"0","width":"48","height":"48"/);
  });
  test("el prefijo de ids se limpia para url(#…)", () => {
    const json = JSON.stringify(glassNodes([{ d: "M2 2L9 2L9 9Z", evenodd: false }], [], { uid: "«r1»:x" }));
    assert.match(json, /"id":"_r1__x-shape"/);
  });
});

describe("silueta llena", () => {
  test("descarta los huecos y lo que queda dentro, conserva las piezas sueltas", () => {
    const ring = "M2 2L22 2L22 22L2 22ZM6 6L18 6L18 18L6 18Z";
    assert.deepEqual(silhouetteOf([{ d: ring, evenodd: true }]), [{ d: "M2 2L22 2L22 22L2 22Z", evenodd: false }]);
    const apart = "M1 1L5 1L5 5L1 5ZM10 10L14 10L14 14L10 14Z";
    assert.equal(silhouetteOf([{ d: apart, evenodd: false }])[0]?.d, apart);
    assert.deepEqual(silhouetteOf([{ d: "M1 1L2 2", evenodd: false }]), []);
    assert.deepEqual(glassNodes([], [], { uid: "e" }), []);
  });
  test("se recuerda: la segunda vez devuelve el mismo objeto", () => {
    const parts = [{ d: "M3 3L9 3L9 9Z", evenodd: false }];
    assert.equal(silhouetteOf(parts), silhouetteOf(parts));
  });
  test("todos los iconos del set tienen silueta con cristal", () => {
    for (const name of iconNames) assert.ok(iconGlassNodes(name, { uid: "a", size: 48 }).length === 3, name);
  });
});

describe('<Icon effect="glass">', () => {
  test("dos iconos en el mismo árbol no comparten ids", () => {
    const markup = renderToStaticMarkup(
      React.createElement(
        "div",
        null,
        React.createElement(Icon, { name: "calendar" as never, effect: "glass", size: 48 }),
        React.createElement(Icon, { name: "calendar" as never, effect: "glass", size: 48, tone: "info", label: "Due" }),
      ),
    );
    assert.equal((markup.match(/data-effect="glass"/g) ?? []).length, 2);
    assert.match(markup, /data-tone="accent"/);
    assert.match(markup, /data-tone="info"/);
    assert.equal(new Set(ids(markup)).size, ids(markup).length);
    for (const ref of refs(markup)) assert.ok(ids(markup).includes(ref), ref);
    // React escribe los atributos SVG con su nombre de SVG.
    assert.match(markup, /stop-color="var\(--z-icon-glass-info-from, currentColor\)"/);
    assert.match(markup, /color-interpolation-filters="sRGB"/);
    assert.match(markup, /role="img" aria-label="Due"/);
  });
  test("el mismo dibujo que iconSvg, salvo los ids", () => {
    const react = renderToStaticMarkup(React.createElement(Icon, { name: "bell" as never, effect: "glass", size: 32 }));
    const dom = iconSvg("bell", { effect: "glass", size: 32 });
    const strip = (s: string) => s.replace(/(id="|url\(#|href="#)[^-"(#]+-/g, "$1-").replace(/ xmlns="[^"]+"/, "");
    assert.equal(strip(react).replace(/\/>/g, ">").length > 0, true);
    assert.equal(strip(react).match(/<use /g)?.length, strip(dom).match(/<use /g)?.length);
    assert.equal(strip(react).match(/<filter /g)?.length, strip(dom).match(/<filter /g)?.length);
  });
});
