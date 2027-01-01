// ParticleRing: nube de puntos en corona, como un dibujo SVG fijo que la hoja hace girar. Determinista: el servidor y el
// navegador pintan lo mismo. Sin documento ni lienzo.
import { random } from "./pattern";
import { h, type VEl } from "./vnode";

/** Grosor del punto de cada capa, de la más fina a la más gruesa. */
const LAYERS = [0.7, 1, 1.3, 1.8];
const DOTS = [480, 300, 150, 60];

/** Dibujo de la corona en un lienzo de 200 × 200: cuatro capas de puntos sobre un borde ondulado. */
export function particleRingTree(): VEl {
  const rand = random(7);
  return h(
    "svg",
    { class: "z-particle-ring__svg", viewBox: "0 0 200 200", "aria-hidden": "true", focusable: "false" },
    ...LAYERS.map((width, layer) => {
      let d = "";
      for (let i = 0; i < DOTS[layer]!; i++) {
        const angle = rand() * Math.PI * 2;
        // Dos tiradas sumadas: los puntos se amontonan en el centro de la banda y se dispersan hacia los lados.
        const spread = (rand() + rand() - 1) * (14 - layer * 2);
        const r = 78 + 4 * Math.sin(angle * 3 + layer) + 2.5 * Math.sin(angle * 7 + layer * 2) + spread;
        d += `M${(100 + r * Math.cos(angle)).toFixed(1)} ${(100 + r * Math.sin(angle)).toFixed(1)}h0`;
      }
      return h("path", { key: String(layer), class: "z-particle-ring__layer", "stroke-width": width, d });
    }),
  );
}
