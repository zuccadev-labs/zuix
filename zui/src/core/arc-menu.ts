// ArcMenu: reparto de los destinos sobre el arco. Sin documento: lo usan el binding de React y el contrato HTML.

/** Abertura máxima del arco, en grados a cada lado de las 12: más allá, el disco ya queda bajo el borde de la ventana. */
const SPREAD = 55;
/** Separación entre dos destinos cuando caben holgados. */
const STEP = 27;

/** Posición de cada destino sobre un círculo de radio 1 con centro en el del disco (`x` hacia el final, `y` hacia arriba). */
export function arcPositions(count: number): { x: number; y: number }[] {
  // shortcut: con más de 7 destinos se tocan; si hace falta, un segundo arco.
  const step = count > 1 ? Math.min(STEP, (SPREAD * 2) / (count - 1)) : 0;
  const r3 = (n: number) => Math.round(n * 1000) / 1000 || 0;
  return Array.from({ length: count }, (_, i) => {
    const angle = ((i - (count - 1) / 2) * step * Math.PI) / 180;
    return { x: r3(Math.sin(angle)), y: r3(Math.cos(angle)) };
  });
}
