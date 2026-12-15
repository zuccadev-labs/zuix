// Medida de contraste de una marca en un tema (WCAG 2.2). La usan src/validate.mjs, para las marcas, y
// src/build.mjs, para los acentos con nombre: los dos miden los mismos pares con el mismo código.
//   1. Matriz del contrato: cada token de texto sobre cada superficie (1.4.3, 4.5:1) y el texto de `canvas`.
//   2. Pares declarados en src/base.json (`contrast.pairs`).
//   3. Pares reales: los que usan las hojas de zui y zout (se leen de ../zui y ../zout si están; fuera del
//      monorepo este paso se omite). Texto 4.5:1; gráficos (iconos, indicadores) 3:1 (1.4.11).
//   4. No texto (1.4.11, 3:1): bordes de control e indicador de foco frente a la superficie que los rodea.
// Las superficies translúcidas se componen sobre el fondo de aplicación, incluidos los extremos de su degradado
// (cota conservadora).
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { canvasCandidates, contrast, flatten, over, parseColor } from "./color.mjs";
import { extractUses, parseRules } from "./pairs.mjs";

/**
 * Hojas de los componentes y del tema del sitio de documentación, si el paquete de tokens (`root`) está dentro
 * del monorepo, y los usos de color que se leen de ellas. `isToken(nombre)` dice si un nombre es del contrato.
 */
export function loadUses(root, isToken) {
  const sheets = [];
  for (const [pkg, dir] of [
    ["zui", "zui/src/styles"],
    ["zout", "zout/src/styles"],
    ["zudocs", "zudocs/src/css"],
  ]) {
    const abs = join(root, "..", dir);
    if (!existsSync(abs)) continue;
    for (const f of readdirSync(abs)
      .filter((f) => f.endsWith(".css"))
      .sort())
      sheets.push({ pkg, file: `${dir}/${f}`, css: readFileSync(join(abs, f), "utf8") });
  }
  const rules = sheets.flatMap((s) => parseRules(s.css, s.file));
  return { sheets, uses: extractUses(rules, isToken) };
}

/**
 * Filas de contraste de una marca en un tema: [{ where, what, ratio, min, key?, file? }]. Una fila está por
 * debajo de su mínimo si `ratio < min`. `expand(nombre)` da el valor resuelto de un token (o null).
 * Lanza un error si un token que la medida necesita no se resuelve a un color.
 */
export function measure({ spec, expand, uses, where }) {
  const color = (name) => {
    const v = expand(name);
    return v == null ? null : parseColor(v);
  };
  const need = (name) => {
    const c = color(name);
    if (!c) throw new Error(`${where}: "${name}" no se resuelve a un color (${expand(name)})`);
    return c;
  };
  const ignored = (u) => spec.ignore.find((i) => u.selector.includes(i.selector) && (!i.fg || i.fg === u.fg));
  const canvas = canvasCandidates(need("canvas"), expand("canvas-gradient"));
  // Cada superficie: lista de colores opacos posibles (uno por candidato de fondo de aplicación).
  const surfaces = {};
  for (const [name, s] of Object.entries(spec.surfaces)) {
    const bottoms = s.over === "canvas" ? canvas : [null];
    surfaces[name] = bottoms.map((b) => flatten([...(b ? [b] : []), ...s.layers.map(need)]));
  }
  /** Peor contraste de `fg` (y su fondo propio opcional) sobre una lista de fondos opacos. */
  const worst = (fg, own, backs) => {
    let min = Infinity;
    for (const back of backs) {
      const bg = own ? over(own, back) : back;
      min = Math.min(min, contrast(over(fg, bg), bg));
    }
    return min;
  };
  const rows = [];
  const check = (what, ratio, min, extra = {}) => rows.push({ where, what, ratio: Math.round(ratio * 100) / 100, min, ...extra });

  // 1. Matriz del contrato.
  for (const token of spec.text)
    for (const [name, backs] of Object.entries(surfaces)) check(`${token} sobre ${name}`, worst(need(token), null, backs), 4.5);
  for (const token of spec.canvasText) check(`${token} sobre canvas`, worst(need(token), null, canvas), 4.5);
  // 2. Pares declarados.
  for (const pair of spec.pairs) {
    const bg = need(pair.bg);
    const backs = bg[3] < 1 ? Object.values(surfaces).flat() : [bg];
    check(`${pair.fg} sobre ${pair.bg}`, worst(need(pair.fg), bg[3] < 1 ? bg : null, backs), pair.min);
  }
  // 3. Pares reales de las hojas.
  const allSurfaces = Object.values(surfaces).flat();
  for (const u of uses.text) {
    if (ignored(u)) continue;
    const fg = color(u.fg),
      own = u.bg ? color(u.bg) : null;
    if (!fg || (u.bg && !own)) continue; // no es un color (p. ej. un degradado): fuera de esta medida
    const onCanvas = spec.canvasText.includes(u.fg);
    if (!u.bg && !onCanvas && spec.text.includes(u.fg)) continue; // ya medido en la matriz
    const backs = own && own[3] === 1 ? [own] : onCanvas ? canvas : allSurfaces;
    const pkg = u.file.split("/")[0];
    check(
      `${u.fg} sobre ${u.bg ?? "la superficie"} · ${u.selector}`,
      worst(fg, own && own[3] < 1 ? own : null, backs),
      u.graphic ? 3 : 4.5,
      {
        key: `${pkg}:${u.fg}/${u.bg ?? "*"}`,
        file: u.file,
      },
    );
  }
  // 4. No texto: bordes de control e indicador de foco, frente a la superficie que los rodea.
  for (const token of spec.nonText) check(`${token} (no texto) frente a la superficie`, worst(need(token), null, allSurfaces), 3);
  for (const u of uses.borders) {
    if (spec.nonText.includes(u.border)) continue;
    check(`${u.border} (borde) · ${u.selector}`, worst(need(u.border), null, allSurfaces), 3, {
      key: `${u.file.split("/")[0]}:${u.border}/border`,
      file: u.file,
    });
  }
  return { rows, canvas };
}
