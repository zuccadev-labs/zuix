// La marca del proyecto en el editor: cambiar un valor, volver al que había y sacar la hoja que se ve en el lienzo.
// La hoja sale del motor de `zuix-brand`, así que lo que se ve es lo que genera el comando.
import { compileBrand } from "@zuccadev-labs/zuix-tokens/brand";
import { createEngine } from "@zuccadev-labs/zuix-tokens/brand/engine";
import { type BrandFile, createBrandEditor, parseCssColor, type Theme, type TokenSpec } from "@zuccadev-labs/zuix-zui/editor";
import data from "../../../tokens/dist/brand-data.js";
import { catalog } from "./model";

const { tokens } = catalog;
const engine = createEngine(data);
export const specOf = new Map(tokens.tokens.map((spec) => [spec.name, spec]));

/** Hoja de la marca para el lienzo. A diferencia del comando, también sale con el contraste a medias. */
export const brandSheet = (brand: BrandFile) =>
  // Misma especificidad que los acentos de la marca por defecto: al ir detrás, ganan los de esta.
  engine.brandBlocks(structuredClone(brand), ":root", [":root[data-brand]"]);

/** Lo que impediría a `zuix-brand` escribir la hoja. */
export const brandProblems = (brand: BrandFile) => compileBrand(brand).problems;

const THEMES = { dark: "oscuro", light: "claro" };
/** Una línea por arreglo: un color que no se lee falla sobre muchas superficies y basta con la peor. */
export function problemLines(problems: ReturnType<typeof brandProblems>): string[] {
  const groups = new Map<string, typeof problems>();
  for (const p of problems) {
    const key = p.code === "contrast" ? `${p.theme}:${p.accent}:${p.what?.split(" sobre ")[0]}` : p.message;
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }
  return [...groups.values()].map((group) => {
    const worst = group.reduce((a, b) => ((b.ratio ?? 0) < (a.ratio ?? 0) ? b : a));
    const more = group.length > 1 ? `, y ${group.length - 1} más` : "";
    return `${worst.theme ? `Tema ${THEMES[worst.theme]}: ` : ""}${worst.message}${more}`;
  });
}

/** Cambia un token. Si el valor no vale, dice por qué y la marca se queda como estaba. */
export function setToken(brand: BrandFile, name: string, value: string, theme: Theme): { brand: BrandFile } | { problem: string } {
  const editor = createBrandEditor(tokens, brand);
  const [problem] = editor.set(name, value, specOf.get(name)?.scope === "theme" ? theme : undefined);
  return problem ? { problem: problem.message } : { brand: editor.export() };
}

/** Dónde escribe la marca un token y con qué nombre. */
function bucketOf(brand: BrandFile, spec: TokenSpec, theme: Theme): [Record<string, string>, string] {
  if (spec.type === "font") return [brand.fonts as unknown as Record<string, string>, spec.name.slice("font-".length)];
  if (spec.scope === "theme") return [brand.themes[theme], spec.name];
  brand[spec.scope] ??= {};
  return [brand[spec.scope] as Record<string, string>, spec.name];
}
const written = (brand: BrandFile, spec: TokenSpec, theme: Theme) => {
  const [bucket, key] = bucketOf(structuredClone(brand), spec, theme);
  return bucket[key];
};
export const isChanged = (brand: BrandFile, base: BrandFile, spec: TokenSpec, theme: Theme) =>
  written(brand, spec, theme) !== written(base, spec, theme);

/** Devuelve un token a como estaba al abrir la marca: su valor, o ninguno si lo heredaba. */
export function resetToken(brand: BrandFile, base: BrandFile, spec: TokenSpec, theme: Theme): BrandFile {
  const next = structuredClone(brand);
  const [bucket, key] = bucketOf(next, spec, theme);
  const before = written(base, spec, theme);
  if (before === undefined) delete bucket[key];
  else bucket[key] = before;
  for (const scope of ["scale", "component"] as const) if (!Object.keys(next[scope] ?? {}).length) delete next[scope];
  return next;
}

/** Empieza otra vez desde una marca de serie, con el nombre de esta. */
export const startFrom = (brand: BrandFile, name: string): BrandFile => ({
  ...structuredClone(tokens.brandFiles[name] as BrandFile),
  name: brand.name,
  label: brand.label,
});

const same = (a: string, b: string) => parseCssColor(a)?.join() === parseCssColor(b)?.join();
/** Un color de la paleta se escribe como referencia: si la paleta cambia, cambia con ella. */
export function colorValue(brand: BrandFile, picked: string): string {
  const name = Object.keys(brand.primitives).find((key) => same(brand.primitives[key] as string, picked));
  return name ? `{p.${name}}` : picked;
}
/** De dónde sale un valor: el nombre de la paleta, «calculado» o nada si es un color escrito. */
export function sourceOf(value: string | undefined): string | undefined {
  const name = /^\{p\.([a-z0-9-]+)\}$/.exec(value ?? "")?.[1];
  return name ?? (value?.includes("{") ? "calculado" : undefined);
}

/** Las pilas de las marcas de serie: sus fuentes ya vienen con zuix. */
export const FONTS = (["sans", "display", "mono"] as const).flatMap((role) =>
  Object.values(tokens.brandFiles).map((brand) => brand.fonts[role] ?? brand.fonts.sans),
);
export const familyOf = (stack: string) =>
  (stack.split(",")[0] ?? "")
    .replace(/["']/g, "")
    .replace(/ Variable$/, "")
    .trim();
