// Verifica el contraste de cada marca y tema (WCAG 2.2), y de cada acento con nombre de una marca. Código de
// salida 1 si algo no llega a su mínimo. Qué se mide y cómo: src/contrast.mjs. Un par que falla y depende de
// otra hoja se anota en src/contrast-baseline.json con su motivo: no rompe la generación y se lista como
// pendiente; cuando deja de fallar, un aviso pide quitarlo de ahí.
// Uso: node src/validate.mjs [--verbose] [--json]
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadAll, expandToken } from "./build.mjs";
import { toHex } from "./color.mjs";
import { measure } from "./contrast.mjs";
import { loadUses } from "./uses.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const verbose = process.argv.includes("--verbose");
const asJson = process.argv.includes("--json");
const { base, brands, accents, skins } = loadAll();
const spec = base.contrast;
const baselineFile = join(root, "src/contrast-baseline.json");
const baseline = existsSync(baselineFile) ? JSON.parse(readFileSync(baselineFile, "utf8")).pending : [];
const THEMES = ["dark", "light"];

const isToken = (name) => brands.some((b) => THEMES.some((t) => expandToken(name, b, t) != null));
const { sheets, uses } = loadUses(root, isToken);

const failures = []; // { where, what, ratio, min, key? }
const report = []; // filas para --verbose / --json
let checked = 0;

// Cada marca en cada tema y, con ella, cada acento con nombre que declara (la marca con ese acento aplicado).
const targets = [
  ...brands.flatMap((brand) => THEMES.map((theme) => ({ brand, theme, where: `${brand.name}/${theme}` }))),
  // La trama de puntos del lienzo no es un degradado que se pueda medir: se mide el color de debajo.
  ...skins.flatMap(({ brand, name }) =>
    THEMES.map((theme) => ({
      brand:
        name === "dots" ? { ...brand, themes: { ...brand.themes, [theme]: { ...brand.themes[theme], "canvas-gradient": "none" } } } : brand,
      theme,
      where: `${brand.name}+${name}/${theme}`,
    })),
  ),
  ...accents.flatMap((a) => THEMES.map((theme) => ({ brand: a.variants[theme], theme, where: `${a.brand.name}·${a.name}/${theme}` }))),
];
for (const { brand, theme, where } of targets) {
  const { rows, canvas } = measure({ spec, expand: (name) => expandToken(name, brand, theme), uses, where });
  for (const row of rows) {
    checked += 1;
    report.push(row);
    if (row.ratio < row.min) failures.push(row);
  }
  if (verbose && !asJson) console.log(`${where}: canvas ${canvas.map(toHex).join(" ")}`);
}

// Pendientes conocidos (otra hoja tiene que cambiar) frente a fallos nuevos.
const pendingKeys = new Map(baseline.map((b) => [b.key, b]));
const pending = failures.filter((f) => f.key && pendingKeys.has(f.key));
const broken = failures.filter((f) => !(f.key && pendingKeys.has(f.key)));
const stale = baseline.filter((b) => !failures.some((f) => f.key === b.key));

if (asJson) {
  console.log(
    JSON.stringify(
      { checked, sheets: sheets.map((s) => s.file), failures: broken, pending, stale: stale.map((s) => s.key), rows: report },
      null,
      1,
    ),
  );
} else {
  if (verbose)
    for (const r of report) console.log(`  ${r.ratio >= r.min ? "✓" : "✗"}  ${r.where} · ${r.what}: ${r.ratio.toFixed(2)} (mín. ${r.min})`);
  const group = (list) => {
    const by = new Map();
    for (const f of list) {
      const e = by.get(f.what) ?? { min: f.min, rows: [] };
      e.rows.push(`${f.where} ${f.ratio.toFixed(2)}`);
      by.set(f.what, e);
    }
    return [...by].map(([what, e]) => `  ${what} (mín. ${e.min}): ${e.rows.join(" · ")}`).join("\n");
  };
  console.log(
    `contraste: ${checked} comprobaciones en ${brands.length} marcas${accents.length ? ` y ${accents.length} acentos con nombre` : ""} × ${THEMES.length} temas · ${uses.text.length} usos de texto y ${uses.borders.length} bordes de control leídos de ${sheets.length} hojas${sheets.length ? "" : " (fuera del monorepo: solo el contrato de tokens)"}`,
  );
  if (pending.length) {
    console.log(`\n– ${new Set(pending.map((p) => p.key)).size} pares pendientes, anotados en src/contrast-baseline.json:`);
    for (const b of baseline.filter((b) => pending.some((p) => p.key === b.key))) {
      const rows = pending.filter((p) => p.key === b.key);
      console.log(
        `  ${b.key}: peor ${Math.min(...rows.map((r) => r.ratio)).toFixed(2)} (mín. ${rows[0].min}) en ${new Set(rows.map((r) => r.where)).size} temas · ${b.fix}`,
      );
    }
  }
  if (stale.length)
    console.log(
      `\naviso  src/contrast-baseline.json: estos pares ya llegan a su mínimo; quita su entrada: ${stale.map((s) => s.key).join(", ")}`,
    );
  if (broken.length) console.log(`\n✗ ${broken.length} comprobaciones por debajo del mínimo:\n${group(broken)}`);
  if (!broken.length)
    console.log(`\n✓ contraste correcto en todas las marcas y temas${pending.length ? " (salvo los pendientes anotados)" : ""}`);
}
process.exit(broken.length ? 1 : 0);
