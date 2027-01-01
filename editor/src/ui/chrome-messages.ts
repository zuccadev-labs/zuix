// Lo que se dicen el editor y las asas del lienzo, aparte del protocolo público del conector: gestos del puntero y del
// teclado dentro del iframe. Los cambios de la página siguen yendo todos por el conector, que los valida.
import type { Location, PageDocument } from "@zuccadev-labs/zuix-zui/editor";

export type FromCanvas =
  | { t: "select"; id: string }
  | { t: "move"; id: string; at: Location }
  /** Respuesta a `drag-end`: dónde quedó el bloque arrastrado desde el panel. */
  | { t: "drop"; at: Location | null }
  /** Se va a escribir sobre este texto: el editor cede el foco y contesta `edit`. */
  | { t: "edit"; id: string }
  /** Se terminó de escribir; `text` si cambió. */
  | { t: "edited"; id: string; text?: string }
  | { t: "menu"; id: string; x: number; y: number }
  | { t: "remove"; id: string }
  | { t: "duplicate"; id: string }
  /** Abrir las estructuras: delante de ese bloque, o al final. */
  | { t: "add"; before?: string }
  | { t: "templates" }
  /** Un contenedor vacío, o una de sus zonas: enseñar los bloques para llenarlo. */
  | { t: "fill"; id: string; slot?: string }
  | { t: "key"; key: string; ctrl: boolean; shift: boolean }
  | { t: "colors"; values: Record<string, string> }
  | { t: "ready" };

export type ToCanvas =
  | { t: "drag"; type: string; x: number; y: number }
  | { t: "drag-end"; drop: boolean }
  | { t: "edit" }
  /** Lo elegido cambió desde el panel: recoloca la barra. */
  | { t: "place" }
  /** Lleva la página hasta ese bloque. */
  | { t: "reveal"; id: string }
  /** La hoja de la marca del proyecto. */
  | { t: "brand"; css: string }
  | { t: "show"; document: PageDocument; brand: string };

/** Pone o cambia la hoja de la marca del proyecto, detrás de las demás. */
export function showBrand(css: string) {
  let style = document.getElementById("ze-brand");
  if (!style) {
    style = document.createElement("style");
    style.id = "ze-brand";
    document.head.append(style);
  }
  style.textContent = css;
}

export const CHROME = "zuix-editor-chrome";
export const wrap = <T extends FromCanvas | ToCanvas>(message: T) => ({ channel: CHROME, message });
export const unwrap = <T extends FromCanvas | ToCanvas>(data: unknown): T | null => {
  const d = data as { channel?: string; message?: T } | null;
  return d?.channel === CHROME && d.message ? d.message : null;
};
