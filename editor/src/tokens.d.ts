// Piezas de tokens/ sin tipos: el editor vive en el mismo repositorio y las toma de la fuente.
declare module "*/tokens/src/fonts.mjs" {
  import type { BrandFile } from "@zuccadev-labs/zuix-zui/editor";
  export function externalFonts(
    brand: BrandFile,
    dir: string,
    shipped: string,
  ): { css: string; files: Record<string, Uint8Array>; problems: { message: string }[] };
}
declare module "*/tokens/dist/brand-data.js" {
  import type { EngineData } from "@zuccadev-labs/zuix-tokens/brand/engine";
  const data: EngineData;
  export default data;
}
