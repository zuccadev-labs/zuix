// Tablero kanban: mover una tarjeta entre columnas y posiciones, destino de una tecla con la tarjeta cogida, la
// tarjeta vecina al navegar sin cogerla y el texto de los anuncios. Sin documento: listas de entrada, listas nuevas
// de salida (no se muta nada).
import { format } from "./locale";

export interface KanbanLabel {
  text: string;
  tone?: "accent" | "success" | "warning" | "danger" | "info" | "neutral";
}

export interface KanbanPerson {
  name: string;
  avatar?: string;
  /** Persona o agente. Un agente se pinta con avatar cuadrado y su icono, y el lector lo dice. Por defecto, persona. */
  kind?: "person" | "agent";
}

/** Estado de una tarjeta (de ejecución, de revisión): insignia arriba de la tarjeta, distinta de las etiquetas. */
export interface KanbanStatus {
  text: string;
  tone?: KanbanLabel["tone"];
  /** Nombre de un icono registrado en zicon. */
  icon?: string;
  /** En marcha (un agente trabajando): un indicador de actividad en lugar del icono. */
  busy?: boolean;
}

export interface KanbanCard {
  id: string;
  title: string;
  description?: string;
  labels?: readonly KanbanLabel[];
  assignees?: readonly KanbanPerson[];
  /** Texto de la fecha («Nov 28»); con `dueISO` va en `<time>`. */
  due?: string;
  dueISO?: string;
  /** Prioridad, dicha con texto e icono. */
  priority?: "low" | "medium" | "high" | "urgent";
  /** Estado, como insignia arriba de la tarjeta. */
  status?: KanbanStatus;
}

export interface KanbanColumn {
  id: string;
  title: string;
  cards: readonly KanbanCard[];
  /** Límite de trabajo en curso: la cabecera lo muestra y avisa al pasarse. */
  limit?: number;
  tone?: KanbanLabel["tone"];
}

export interface CardPlace {
  column: number;
  index: number;
}

/** Columna e índice de una tarjeta, o `null`. */
export function locateCard(columns: readonly KanbanColumn[], cardId: string): CardPlace | null {
  for (let c = 0; c < columns.length; c++) {
    const index = columns[c]!.cards.findIndex((card) => card.id === cardId);
    if (index >= 0) return { column: c, index };
  }
  return null;
}

/**
 * Mueve una tarjeta a la columna `to` en la posición `index` de la lista final (acotada). Sin la tarjeta o la
 * columna, devuelve las mismas columnas.
 */
export function moveCard(columns: readonly KanbanColumn[], cardId: string, to: number, index: number): KanbanColumn[] {
  const from = locateCard(columns, cardId);
  if (!from || to < 0 || to >= columns.length) return [...columns];
  const card = columns[from.column]!.cards[from.index]!;
  const without = columns.map((col, c) => (c === from.column ? { ...col, cards: col.cards.filter((x) => x.id !== cardId) } : col));
  const target = without[to]!;
  const at = Math.max(0, Math.min(target.cards.length, Math.round(index)));
  const cards = [...target.cards];
  cards.splice(at, 0, card);
  return without.map((col, c) => (c === to ? { ...col, cards } : col));
}

/**
 * Destino de una flecha con la tarjeta cogida: arriba y abajo dentro de la columna; izquierda y derecha a la columna
 * vecina en la misma altura (acotada). En RTL las flechas horizontales se invierten. `null` si no hay a dónde ir.
 */
export function keyTarget(columns: readonly KanbanColumn[], cardId: string, key: string, rtl = false): CardPlace | null {
  const at = locateCard(columns, cardId);
  if (!at) return null;
  const len = columns[at.column]!.cards.length;
  if (key === "ArrowUp") return at.index > 0 ? { column: at.column, index: at.index - 1 } : null;
  if (key === "ArrowDown") return at.index < len - 1 ? { column: at.column, index: at.index + 1 } : null;
  if (key === "Home") return at.index > 0 ? { column: at.column, index: 0 } : null;
  if (key === "End") return at.index < len - 1 ? { column: at.column, index: len - 1 } : null;
  const step = key === "ArrowRight" ? (rtl ? -1 : 1) : key === "ArrowLeft" ? (rtl ? 1 : -1) : 0;
  if (!step) return null;
  const column = at.column + step;
  if (column < 0 || column >= columns.length) return null;
  return { column, index: Math.min(at.index, columns[column]!.cards.length) };
}

/** Tarjeta a la que va el foco con una flecha sin cogerla (las columnas vacías se saltan), o `null`. */
export function neighborCard(columns: readonly KanbanColumn[], cardId: string, key: string, rtl = false): string | null {
  const at = locateCard(columns, cardId);
  if (!at) return null;
  const col = columns[at.column]!;
  if (key === "ArrowUp") return col.cards[at.index - 1]?.id ?? null;
  if (key === "ArrowDown") return col.cards[at.index + 1]?.id ?? null;
  if (key === "Home") return col.cards[0]?.id ?? null;
  if (key === "End") return col.cards[col.cards.length - 1]?.id ?? null;
  const step = key === "ArrowRight" ? (rtl ? -1 : 1) : key === "ArrowLeft" ? (rtl ? 1 : -1) : 0;
  if (!step) return null;
  for (let c = at.column + step; c >= 0 && c < columns.length; c += step) {
    const cards = columns[c]!.cards;
    if (cards.length) return cards[Math.min(at.index, cards.length - 1)]!.id;
  }
  return null;
}

/** Mueve una columna a la posición `index` (acotada). Sin la columna, devuelve las mismas columnas. */
export function moveColumn(columns: readonly KanbanColumn[], columnId: string, index: number): KanbanColumn[] {
  const from = columns.findIndex((col) => col.id === columnId);
  if (from < 0) return [...columns];
  const rest = columns.filter((col) => col.id !== columnId);
  const at = Math.max(0, Math.min(rest.length, Math.round(index)));
  rest.splice(at, 0, columns[from]!);
  return rest;
}

/**
 * Posición de destino de una columna cogida con el teclado: una a la izquierda o a la derecha (en RTL al revés), o al
 * principio y al final con Inicio y Fin. `null` si no se mueve.
 */
export function columnKeyTarget(columns: readonly KanbanColumn[], columnId: string, key: string, rtl = false): number | null {
  const at = columns.findIndex((col) => col.id === columnId);
  if (at < 0) return null;
  const last = columns.length - 1;
  if (key === "Home") return at > 0 ? 0 : null;
  if (key === "End") return at < last ? last : null;
  const step = key === "ArrowRight" ? (rtl ? -1 : 1) : key === "ArrowLeft" ? (rtl ? 1 : -1) : 0;
  if (!step) return null;
  const to = at + step;
  return to < 0 || to > last ? null : to;
}

/** Cambia el título de una columna. Un título vacío (o solo espacios) no cambia nada. */
export function renameColumn(columns: readonly KanbanColumn[], columnId: string, title: string): KanbanColumn[] {
  const text = title.trim();
  return columns.map((col) => (col.id === columnId && text ? { ...col, title: text } : col));
}

/** Índice de inserción en una lista según la coordenada del puntero y los centros de las tarjetas (sin la arrastrada). */
export function dropIndexAt(pointer: number, centers: readonly number[]): number {
  const i = centers.findIndex((c) => pointer < c);
  return i < 0 ? centers.length : i;
}

export interface KanbanLabels {
  /** «{card} moved to {column}, position {position} of {total}» */
  moved: string;
  /** «{card} grabbed in {column}, position {position} of {total}. Arrows move it, Enter or Space drops, Escape cancels.» */
  grabbed: string;
  /** «{card} returned to {column}, position {position}» */
  cancelled: string;
  /** Descripción de cada tarjeta para el lector. */
  instructions: string;
  /** «{count} cards» */
  count: string;
  /** «{count} of {limit}» con límite. */
  countLimit: string;
  /** Aviso con el límite superado. */
  overLimit: string;
  /** «Add card to {column}» */
  add: string;
  /** Columna vacía. */
  empty: string;
  /** Prioridades. */
  low: string;
  medium: string;
  high: string;
  urgent: string;
  /** «Due {date}» */
  due: string;
  /** «Assigned to {names}» */
  assigned: string;
  /** Nombre de un agente en la lista de asignados: «{name} (agent)». */
  agent: string;
  /** Asa de una columna: «Move column {column}». */
  moveColumn: string;
  /** «{column} grabbed, position {position} of {total}. Arrows move it, Enter or Space drops it, Escape cancels.» */
  columnGrabbed: string;
  /** «{column} moved to position {position} of {total}» */
  columnMoved: string;
  /** «{column} returned to position {position}» */
  columnCancelled: string;
  /** Título de una columna que se puede renombrar: «Rename column {column}». */
  renameColumn: string;
  /** Campo del nombre al renombrar: «Column name». */
  columnName: string;
}

export const KANBAN_LABELS: KanbanLabels = {
  moved: "{card} moved to {column}, position {position} of {total}",
  grabbed: "{card} grabbed in {column}, position {position} of {total}. Arrows move it, Enter or Space drops it, Escape cancels.",
  cancelled: "{card} returned to {column}, position {position}",
  instructions: "Press Space to pick up and move with the arrow keys; Enter opens the card.",
  count: "{count} cards",
  countLimit: "{count} of {limit}",
  overLimit: "Over the limit",
  add: "Add card to {column}",
  empty: "Drop cards here",
  low: "Low priority",
  medium: "Medium priority",
  high: "High priority",
  urgent: "Urgent",
  due: "Due {date}",
  assigned: "Assigned to {names}",
  agent: "{name} (agent)",
  moveColumn: "Move column {column}",
  columnGrabbed: "{column} grabbed, position {position} of {total}. Arrows move it, Enter or Space drops it, Escape cancels.",
  columnMoved: "{column} moved to position {position} of {total}",
  columnCancelled: "{column} returned to position {position}",
  renameColumn: "Rename column {column}",
  columnName: "Column name",
};

const put = (t: string, v: Record<string, string | number>) => format(t, v, { missing: () => "" });

/** Frase de posición de una tarjeta en su columna, con la plantilla dada. */
export function placeText(columns: readonly KanbanColumn[], cardId: string, template: string): string {
  const at = locateCard(columns, cardId);
  if (!at) return "";
  const col = columns[at.column]!;
  return put(template, { card: col.cards[at.index]!.title, column: col.title, position: at.index + 1, total: col.cards.length });
}

/** Frase de posición de una columna en el tablero, con la plantilla dada. */
export function columnPlaceText(columns: readonly KanbanColumn[], columnId: string, template: string): string {
  const at = columns.findIndex((col) => col.id === columnId);
  if (at < 0) return "";
  return put(template, { column: columns[at]!.title, position: at + 1, total: columns.length });
}
