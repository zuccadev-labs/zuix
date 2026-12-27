import type { ZudocsContext } from "./config.mjs";
export function siteIcons(ctx: ZudocsContext): { common: string[]; pages: Record<string, string[]> };
export function componentIcons(input: {
  catalog: { name: string; examples: object[]; htmlOnly: object[] }[];
  demos: Set<string>;
  examples: Map<string, string>;
  common: string[];
}): { shared: string[]; pages: Map<string, string[]> };
export function iconsModule(names: string[]): string;
