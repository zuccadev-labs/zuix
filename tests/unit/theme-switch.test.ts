// ThemeSwitch (core/theme-switch): iconos de píxeles, reparto en partículas, vuelo y giro del brillo.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  arriveOrder,
  glowTurn,
  leaveOrder,
  MOON,
  otherTheme,
  SUN,
  THEME_GRID,
  THEME_SWITCH_LABELS,
  themeFlight,
  themeParticles,
  themeValue,
  type ThemePixel,
} from "../../zui/src/core/theme-switch.ts";

const key = (p: ThemePixel) => `${p.x},${p.y}`;
const inGrid = (p: ThemePixel) => Math.abs(p.x) <= THEME_GRID && Math.abs(p.y) <= THEME_GRID;

describe("ThemeSwitch · iconos", () => {
  test("luna y sol dentro de la rejilla de 17 × 17, sin píxeles repetidos", () => {
    for (const icon of [MOON, SUN]) {
      assert.ok(icon.every(inGrid));
      assert.equal(new Set(icon.map(key)).size, icon.length);
      assert.ok(icon.every((p) => p.tone > 0 && p.tone <= 1));
    }
  });
  test("luna: disco de 13 celdas con la sombra en damero, más destellos arriba a la derecha", () => {
    const lit = MOON.filter((p) => p.tone === 1);
    const shade = MOON.filter((p) => p.tone === 0.3);
    assert.equal(lit.length, 81);
    assert.equal(shade.length, 29);
    // Damero: ningún par de píxeles de sombra se toca por un lado.
    const shadeKeys = new Set(shade.map(key));
    assert.ok(shade.every((p) => !shadeKeys.has(`${p.x + 1},${p.y}`) && !shadeKeys.has(`${p.x},${p.y + 1}`)));
    // El disco (iluminado + sombra) cabe en un círculo de radio 6,5 centrado.
    assert.ok([...lit, ...shade].every((p) => Math.hypot(p.x, p.y) <= 6.5 + 1e-9));
    const sparks = MOON.filter((p) => p.tone !== 1 && p.tone !== 0.3);
    assert.ok(sparks.length > 0 && sparks.every((p) => p.x >= 3 && p.y <= -3));
  });
  test("sol: núcleo de 45 píxeles y ocho rayos simétricos", () => {
    const core = SUN.filter((p) => p.tone === 1);
    assert.equal(core.length, 45);
    assert.ok(core.every((p) => Math.abs(p.x) <= 3 && Math.abs(p.y) <= 3));
    const rays = SUN.filter((p) => p.tone < 1);
    assert.equal(rays.length, 20);
    const keys = new Set(SUN.map(key));
    assert.ok(SUN.every((p) => keys.has(`${-p.x},${p.y}`) && keys.has(`${p.x},${-p.y}`) && keys.has(`${p.y},${p.x}`)));
  });
});

describe("ThemeSwitch · partículas", () => {
  test("tantas como píxeles tiene la luna; cada píxel de los dos iconos tiene exactamente una partícula propia", () => {
    const ps = themeParticles();
    assert.equal(ps.length, Math.max(MOON.length, SUN.length));
    const moonOwned = ps.filter((p) => p.moon.tone > 0).map((p) => key(p.moon));
    const sunOwned = ps.filter((p) => p.sun.tone > 0).map((p) => key(p.sun));
    assert.deepEqual(new Set(moonOwned), new Set(MOON.map(key)));
    assert.equal(moonOwned.length, MOON.length);
    assert.deepEqual(new Set(sunOwned), new Set(SUN.map(key)));
    assert.equal(sunOwned.length, SUN.length);
    // Las que sobran en el sol se posan en un píxel del sol (se funden con él), no fuera de él.
    const sunKeys = new Set(SUN.map(key));
    assert.ok(ps.every((p) => sunKeys.has(key(p.sun))));
  });
  test("determinista: el mismo reparto en cada llamada", () => {
    assert.deepEqual(themeParticles(), themeParticles());
  });
});

describe("ThemeSwitch · vuelo", () => {
  const ps = themeParticles();
  test("cada partícula sale de su píxel y acaba en el del otro icono, con la intensidad de cada uno", () => {
    const flights = themeFlight(ps, "dark", "light", { seed: 3 });
    assert.equal(flights.length, ps.length);
    flights.forEach((frames, i) => {
      const p = ps[i];
      assert.ok(p);
      const first = frames[0];
      const last = frames[frames.length - 1];
      assert.ok(first && last);
      assert.deepEqual([first.offset, first.x, first.y, first.opacity], [0, p.moon.x, p.moon.y, p.moon.tone]);
      assert.deepEqual([last.offset, last.x, last.y, last.opacity], [1, p.sun.x, p.sun.y, p.sun.tone]);
      // Fotogramas en orden y dentro de [0, 1].
      for (let k = 1; k < frames.length; k++) assert.ok((frames[k]?.offset ?? 0) >= (frames[k - 1]?.offset ?? 0));
      assert.ok(frames.every((f) => f.offset >= 0 && f.offset <= 1 && f.opacity >= 0 && f.opacity <= 1));
    });
  });
  test("al revés, de sol a luna; la misma semilla da el mismo vuelo y otra, otro", () => {
    const back = themeFlight(ps, "light", "dark", { seed: 3 });
    assert.ok(back.every((frames, i) => frames[frames.length - 1]?.x === ps[i]?.moon.x && frames[0]?.x === ps[i]?.sun.x));
    assert.deepEqual(themeFlight(ps, "dark", "light", { seed: 9 }), themeFlight(ps, "dark", "light", { seed: 9 }));
    assert.notDeepEqual(themeFlight(ps, "dark", "light", { seed: 9 }), themeFlight(ps, "dark", "light", { seed: 10 }));
    assert.deepEqual(themeFlight(ps, "dark", "light"), themeFlight(ps, "dark", "light", { seed: 1 }));
  });
  test("la nube se abre más allá del icono y las partículas encogen en ella", () => {
    const flights = themeFlight(ps, "dark", "light", { seed: 5 });
    const cloud = flights.map((f) => f[2]).filter((f) => f !== undefined);
    assert.ok(cloud.some((f) => Math.hypot(f.x, f.y) > 7));
    assert.ok(cloud.every((f) => f.scale < 1));
  });
  test("orden: la luna se deshace desde el damero (derecha) y se forma desde el borde iluminado; el sol, de fuera adentro y de dentro afuera", () => {
    assert.ok(leaveOrder({ x: 6, y: 0, tone: 0.3 }, "dark") < leaveOrder({ x: -6, y: 0, tone: 1 }, "dark"));
    assert.ok(arriveOrder({ x: -6, y: 0, tone: 1 }, "dark") < arriveOrder({ x: 4, y: 0, tone: 0.3 }, "dark"));
    assert.ok(arriveOrder({ x: 5, y: 2, tone: 1 }, "dark") < arriveOrder({ x: -6, y: 0, tone: 0.3 }, "dark"));
    assert.ok(leaveOrder({ x: 8, y: 0, tone: 0.72 }, "light") < leaveOrder({ x: 0, y: 0, tone: 1 }, "light"));
    assert.ok(arriveOrder({ x: 0, y: 0, tone: 1 }, "light") < arriveOrder({ x: 0, y: 8, tone: 0.72 }, "light"));
  });
});

describe("ThemeSwitch · valores y brillo", () => {
  test("normaliza el valor y alterna", () => {
    assert.equal(themeValue("light"), "light");
    for (const raw of ["dark", "", null, undefined, "LIGHT", "auto"]) assert.equal(themeValue(raw), "dark");
    assert.equal(otherTheme("dark"), "light");
    assert.equal(otherTheme("light"), "dark");
  });
  test("el brillo gira siempre en el mismo sentido y acaba en el ángulo de reposo (225° oscuro, 90° claro)", () => {
    const [a, b] = glowTurn("dark", "light");
    const [c, d] = glowTurn("light", "dark");
    assert.ok(b < a && d < c, "decrece en los dos cambios");
    assert.equal(a, 225);
    assert.equal(b, 90);
    assert.equal(c, 90);
    assert.equal(((d % 360) + 360) % 360, 225);
    assert.deepEqual(glowTurn("dark", "dark"), [225, 225]);
    assert.deepEqual(glowTurn("light", "light"), [90, 90]);
  });
  test("texto por defecto en inglés", () => {
    assert.equal(THEME_SWITCH_LABELS.label, "Dark theme");
  });
});
