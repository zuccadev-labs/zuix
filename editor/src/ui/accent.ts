/** Los tokens que fija el color principal, sin valor: así se quitan. */
export const NO_COLOR = { accent: null, "accent-solid": null, "fg-on-accent": null };

/** El color principal de la página, con el texto que se lee encima: blanco o negro, el que más contraste. */
export function withAccent(tokens: Record<string, string> | undefined, accent: string | null): Record<string, string> | undefined {
  const rest = Object.fromEntries(Object.entries(tokens ?? {}).filter(([name]) => !(name in NO_COLOR)));
  if (!accent) return Object.keys(rest).length ? rest : undefined;
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const c = Number.parseInt(accent.slice(at, at + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  // 0,179: la luminancia en la que el blanco y el negro contrastan lo mismo.
  return { ...rest, accent, "accent-solid": accent, "fg-on-accent": light > 0.179 ? "#000000" : "#FFFFFF" };
}
