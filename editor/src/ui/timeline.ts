// La lista de acciones del panel Historial. El lienzo guarda los pasos de deshacer pero no los nombra: aquí se nombran y
// se guarda cómo quedó la página en cada uno, para saber cuándo parar al volver a él.
import type { PageDocument } from "@zuccadev-labs/zuix-zui/editor";

export interface Step<D = PageDocument> {
  label: string;
  key?: string;
  at: number;
  document: D;
}
export interface Timeline<D = PageDocument> {
  steps: Step<D>[];
  /** El paso en el que está la página. */
  index: number;
}

// El lienzo funde los cambios seguidos de una misma prop durante 800 ms. Aquí un poco más: así un paso de esta lista
// siempre es un punto al que se llega deshaciendo, aunque los dos relojes no coincidan.
const MERGE = 1200;
const LIMIT = 100;

export const same = (a: PageDocument, b: PageDocument) => a === b || JSON.stringify(a.body) === JSON.stringify(b.body);
export const opened = <D>(document: D, now = Date.now()): Timeline<D> => ({
  steps: [{ label: "Página abierta", at: now, document }],
  index: 0,
});

/** Añade un cambio: quita lo rehacible y se funde con el anterior si sigue en lo mismo. */
export function record<D>(t: Timeline<D>, step: Omit<Step<D>, "at">, now = Date.now()): Timeline<D> {
  const steps = t.steps.slice(0, t.index + 1);
  const last = steps.at(-1);
  if (last && step.key && last.key === step.key && now - last.at <= MERGE) steps.pop();
  // La hora identifica el paso en la lista: dos en el mismo milisegundo no pueden compartirla.
  steps.push({ ...step, at: Math.max(now, (steps.at(-1)?.at ?? 0) + 1) });
  const kept = steps.slice(-LIMIT);
  return { steps: kept, index: kept.length - 1 };
}

/** Tras deshacer o rehacer: el paso que coincide con la página, buscando en la dirección en que se fue. */
export function follow(t: Timeline, document: PageDocument, reason: "undo" | "redo"): Timeline {
  const step = reason === "undo" ? -1 : 1;
  for (let i = t.index; i >= 0 && i < t.steps.length; i += step)
    if (same((t.steps[i] as Step).document, document)) return { ...t, index: i };
  return t;
}
