import type { HTMLAttributes } from "react";

/**
 * Atributos para una pieza interna de un layout (una región, un botón, un cuerpo): `data-*`, `aria-*`, `id`,
 * `title` o manejadores. La clase se suma a la propia; lo que el layout necesita para funcionar (su `id`, su
 * `hidden`, su `aria-expanded`) no se sobrescribe.
 */
export type PartAttributes = HTMLAttributes<HTMLElement> & {
  [attribute: `data-${string}`]: string | number | boolean | undefined;
};
