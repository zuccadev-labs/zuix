// KanbanBoard como pieza (core/widget): columnas con cabecera (título, contador con límite y «añadir») y tarjetas
// (título, etiquetas, prioridad, fecha y personas). Una sola parada de tabulación para todo el tablero: las flechas
// van de tarjeta en tarjeta; Espacio coge la tarjeta, las flechas la llevan de posición y de columna, Intro o Espacio
// la sueltan, Escape la devuelve y perder el foco la suelta. Con el puntero se arrastra la tarjeta (captura de
// puntero, un solo puntero, umbral de 4 px para no robar el clic) y un hueco marca el destino. Cada paso se dice en la
// región viva central; el orden del DOM es siempre el de las columnas.
import { type HeadingLevel, headingLevel, headingTag } from "./heading";
import { localize, formatList } from "./locale";

import { announce } from "./announcer";
import { followScrollEdges } from "./edges";
import { initialsOf } from "./initials";
import { safeSrc } from "./linkify";
import {
  columnKeyTarget,
  columnPlaceText,
  dropIndexAt,
  KANBAN_LABELS,
  keyTarget,
  locateCard,
  moveCard,
  moveColumn,
  neighborCard,
  placeText,
  renameColumn,
  type CardPlace,
  type KanbanCard,
  type KanbanColumn,
  type KanbanLabels,
  type KanbanPerson,
} from "./kanban";
import { fill, h, icon, type VEl, type VNode } from "./vnode";
import type { Widget, WidgetHost } from "./widget";

export interface KanbanBoardProps {
  columns: readonly KanbanColumn[];
  /** Nombre del tablero. */
  label: string;
  /** Botón «añadir» en cada columna (emite `add`). */
  addable?: boolean;
  /** Nivel del título (`h2`–`h6`). Por defecto 3. Sin React, `data-heading-level`. */
  headingLevel?: HeadingLevel;
  /** Columnas que se reordenan: arrastrando la cabecera o con su asa y el teclado (emite `columnmove`). */
  columnsMovable?: boolean;
  /** Títulos de columna que se editan en sitio: doble clic, F2 o Intro (emite `columnrename`). */
  columnsRenamable?: boolean;
  labels?: Partial<KanbanLabels>;
}

interface Config {
  columns: readonly KanbanColumn[];
  label: string;
  addable: boolean;
  headingLevel: HeadingLevel;
  columnsMovable: boolean;
  columnsRenamable: boolean;
  labels: KanbanLabels;
}

/** Arrastre de una columna con el puntero: se reordena en vivo; `before` es el orden de antes, para Escape. */
interface ColumnDrag {
  id: string;
  pointer: number;
  startX: number;
  startY: number;
  active: boolean;
  before: readonly KanbanColumn[];
}

interface PointerDrag {
  id: string;
  pointer: number;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  active: boolean;
  target: CardPlace | null;
}

interface State {
  /** Columnas pintadas (copia local: la aplicación manda al cambiar `columns`). */
  columns: readonly KanbanColumn[];
  /** Firma de las columnas de la aplicación: el modo DOM las vuelve a leer en cada pintado (otro array, mismo contenido). */
  source: string;
  /** Tarjeta con la parada de tabulación. */
  active: string | null;
  /** Con la tarjeta cogida por teclado: las columnas de antes, para Escape. */
  grabbed: { id: string; before: readonly KanbanColumn[] } | null;
  drag: PointerDrag | null;
  /** Columna cogida con el teclado (su asa) y el orden de antes, para Escape. */
  columnGrab: { id: string; before: readonly KanbanColumn[] } | null;
  columnDrag: ColumnDrag | null;
  /** Columna con el título en edición. */
  renaming: string | null;
}
type Host = WidgetHost<Config, State>;

/** Pieza de la cabecera de una columna que recupera el foco en el siguiente pintado (en lugar de la tarjeta activa). */
type HeadPart = "handle" | "title" | "input";
const pendingHead = new WeakMap<HTMLElement, { id: string; part: HeadPart }>();
const HEAD_SELECTOR: Record<HeadPart, string> = { handle: "data-handle", title: "data-rename", input: "data-rename-input" };

const PRIORITY_ICON = { low: "chevron-down", medium: "minus", high: "chevron-up", urgent: "exclamation-triangle" } as const;

function avatar(person: KanbanPerson, key: string): VEl {
  const agent = person.kind === "agent";
  return h(
    "span",
    {
      class: "z-avatar",
      key,
      "data-size": "xs",
      "data-shape": agent ? "rounded" : "circle",
      "data-kind": agent ? "agent" : undefined,
      "aria-hidden": "true",
    },
    safeSrc(person.avatar)
      ? h("img", { class: "z-avatar__image", src: safeSrc(person.avatar)!, alt: "" })
      : agent
        ? h("span", { class: "z-avatar__initials" }, icon("sparkles", 12))
        : h("span", { class: "z-avatar__initials" }, initialsOf(person.name)),
  );
}

function cardTree(card: KanbanCard, s: State, c: Config, uid: string): VEl {
  const l = c.labels;
  const grabbed = s.grabbed?.id === card.id;
  const dragging = s.drag?.active && s.drag.id === card.id;
  const people = card.assignees ?? [];
  const meta: VNode[] = [];
  if (card.priority)
    meta.push(
      h(
        "span",
        { class: "z-kanban__priority", "data-priority": card.priority, key: "p" },
        icon(PRIORITY_ICON[card.priority], 12),
        h("span", { class: "z-kanban__meta-text" }, l[card.priority]),
      ),
    );
  if (card.due)
    meta.push(
      h(
        "span",
        { class: "z-kanban__due", key: "d" },
        icon("calendar", 12),
        card.dueISO ? h("time", { datetime: card.dueISO }, fill(l.due, { date: card.due })) : fill(l.due, { date: card.due }),
      ),
    );
  const status = card.status
    ? h(
        "span",
        { class: "z-kanban__status", "data-tone": card.status.tone ?? "neutral", "data-busy": card.status.busy ? "" : undefined },
        card.status.busy
          ? h("span", { class: "z-spinner", "data-size": "sm", "aria-hidden": "true" })
          : card.status.icon
            ? icon(card.status.icon, 12)
            : null,
        h("span", { class: "z-kanban__status-text" }, card.status.text),
      )
    : null;
  return h(
    "li",
    {
      key: card.id,
      class: "z-kanban__card",
      "data-id": card.id,
      tabindex: s.active === card.id ? 0 : -1,
      "aria-describedby": `${uid}-hint`,
      "data-grabbed": grabbed ? "key" : dragging ? "pointer" : undefined,
      s: dragging ? { "--z-drag-x": `${s.drag!.dx}px`, "--z-drag-y": `${s.drag!.dy}px` } : undefined,
    },
    status,
    card.labels?.length
      ? h(
          "span",
          { class: "z-kanban__labels" },
          ...card.labels.map((lab, i) =>
            h("span", { class: "z-kanban__label", key: String(i), "data-tone": lab.tone ?? "neutral" }, lab.text),
          ),
        )
      : null,
    h("span", { class: "z-kanban__title" }, card.title),
    card.description ? h("span", { class: "z-kanban__description" }, card.description) : null,
    meta.length || people.length
      ? h(
          "span",
          { class: "z-kanban__foot" },
          h("span", { class: "z-kanban__meta" }, ...meta),
          people.length
            ? h(
                "span",
                { class: "z-kanban__people" },
                h(
                  "span",
                  { class: "z-avatar-group", "data-size": "xs", "aria-hidden": "true" },
                  ...people.slice(0, 3).map((p, i) => avatar(p, String(i))),
                ),
                h(
                  "span",
                  { class: "z-sr-only" },
                  fill(l.assigned, {
                    names: formatList(people.map((p) => (p.kind === "agent" ? fill(l.agent, { name: p.name }) : p.name))),
                  }),
                ),
              )
            : null,
        )
      : null,
  );
}

export const kanbanWidget: Widget<KanbanBoardProps, Config, State> = {
  root: "z-kanban",
  configure: (p) => ({
    columns: p.columns ?? [],
    label: p.label ?? "",
    addable: Boolean(p.addable),
    headingLevel: headingLevel(p.headingLevel, 3),
    columnsMovable: Boolean(p.columnsMovable),
    columnsRenamable: Boolean(p.columnsRenamable),
    labels: { ...localize("kanban", KANBAN_LABELS), ...p.labels },
  }),
  initial: (c) => ({
    columns: c.columns,
    source: JSON.stringify(c.columns),
    active: c.columns.find((col) => col.cards.length)?.cards[0]?.id ?? null,
    grabbed: null,
    drag: null,
    columnGrab: null,
    columnDrag: null,
    renaming: null,
  }),
  control(c, s) {
    const key = JSON.stringify(c.columns);
    if (key === s.source) return s;
    // Columnas nuevas de la aplicación: mandan, salvo durante un agarre (se aplican al soltar).
    if (s.grabbed || s.drag || s.columnGrab || s.columnDrag?.active) return { ...s, source: key };
    const active =
      s.active && locateCard(c.columns, s.active) ? s.active : (c.columns.find((col) => col.cards.length)?.cards[0]?.id ?? null);
    return { ...s, columns: c.columns, source: key, active };
  },
  tree(c, s, uid) {
    const l = c.labels;
    const target = s.drag?.active ? s.drag.target : null;
    return h(
      "div",
      {
        class: "z-kanban",
        role: "region",
        "aria-label": c.label,
        "data-dragging": s.drag?.active || s.columnDrag?.active ? "" : undefined,
      },
      h(
        "div",
        { class: "z-kanban__board" },
        ...s.columns.map((col, ci) => {
          const over = col.limit !== undefined && col.cards.length > col.limit;
          const items: VNode[] = col.cards.map((card) => cardTree(card, s, c, uid));
          if (target && target.column === ci) {
            // El hueco va en la posición de destino contando sin la tarjeta arrastrada.
            const visible = col.cards.filter((card) => card.id !== s.drag!.id);
            const before = visible[target.index];
            const at = before ? items.findIndex((n) => (n as VEl).k === before.id) : items.length;
            items.splice(at < 0 ? items.length : at, 0, h("li", { class: "z-kanban__placeholder", key: "__drop", "aria-hidden": "true" }));
          }
          return h(
            "section",
            {
              class: "z-kanban__column",
              key: col.id,
              "data-column": col.id,
              "data-tone": col.tone,
              "data-over": over ? "" : undefined,
              "data-grabbed":
                s.columnGrab?.id === col.id ? "key" : s.columnDrag?.active && s.columnDrag.id === col.id ? "pointer" : undefined,
              "aria-labelledby": `${uid}-${col.id}`,
            },
            h(
              "header",
              { class: "z-kanban__column-head" },
              c.columnsMovable
                ? h(
                    "button",
                    {
                      type: "button",
                      class: "z-btn z-btn--icon z-btn--ghost z-kanban__column-handle",
                      "data-size": "sm",
                      "data-handle": col.id,
                      "aria-label": fill(l.moveColumn, { column: col.title }),
                      "aria-pressed": s.columnGrab?.id === col.id ? "true" : "false",
                    },
                    icon("bars-3", 14),
                  )
                : null,
              h(
                headingTag(c.headingLevel),
                { class: "z-kanban__column-title", id: `${uid}-${col.id}` },
                s.renaming === col.id
                  ? h("input", {
                      class: "z-input__control z-kanban__column-input",
                      key: "edit",
                      "data-rename-input": col.id,
                      value: col.title,
                      "aria-label": l.columnName,
                      autocomplete: "off",
                      spellcheck: "false",
                    })
                  : c.columnsRenamable
                    ? h(
                        "button",
                        {
                          type: "button",
                          class: "z-kanban__column-rename",
                          key: "name",
                          "data-rename": col.id,
                          "aria-describedby": `${uid}-${col.id}-rename`,
                        },
                        col.title,
                      )
                    : col.title,
              ),
              c.columnsRenamable
                ? h("span", { class: "z-sr-only", id: `${uid}-${col.id}-rename` }, fill(l.renameColumn, { column: col.title }))
                : null,
              h(
                "span",
                {
                  class: "z-kanban__count",
                  "aria-label": over ? `${fill(l.countLimit, { count: col.cards.length, limit: col.limit! })}, ${l.overLimit}` : undefined,
                },
                col.limit !== undefined ? fill(l.countLimit, { count: col.cards.length, limit: col.limit }) : String(col.cards.length),
              ),
              c.addable
                ? h(
                    "button",
                    {
                      type: "button",
                      class: "z-btn z-btn--icon z-btn--ghost z-kanban__add",
                      "data-size": "sm",
                      "data-add": col.id,
                      "aria-label": fill(l.add, { column: col.title }),
                    },
                    icon("plus", 14),
                  )
                : null,
            ),
            h(
              "ol",
              { class: "z-kanban__cards", "data-column": col.id, "aria-labelledby": `${uid}-${col.id}` },
              ...items,
              col.cards.length === 0 && !(target && target.column === ci)
                ? h("li", { class: "z-kanban__empty", key: "__empty", "aria-hidden": "true" }, l.empty)
                : null,
            ),
          );
        }),
      ),
      h("span", { class: "z-sr-only", id: `${uid}-hint` }, l.instructions),
    );
  },
  attach(root, host: Host) {
    const doc = root.ownerDocument;
    const say = (text: string) => announce(text, { source: root });
    const cardOf = (t: EventTarget | null) => {
      const el = (t as HTMLElement | null)?.closest?.<HTMLElement>(".z-kanban__card");
      return el && root.contains(el) ? el : null;
    };
    const rtl = () => getComputedStyle(root).direction === "rtl";
    const emitMove = (id: string, before: readonly KanbanColumn[], after: readonly KanbanColumn[]) => {
      const from = locateCard(before, id);
      const to = locateCard(after, id);
      if (!from || !to || (from.column === to.column && from.index === to.index)) return false;
      host.emit("move", {
        cardId: id,
        fromColumn: before[from.column]!.id,
        toColumn: after[to.column]!.id,
        index: to.index,
        columns: after,
      });
      return true;
    };
    const drop = (commit: boolean) => {
      const s = host.state();
      if (!s.grabbed) return;
      const { id, before } = s.grabbed;
      const l = host.config().labels;
      if (!commit) {
        host.update({ grabbed: null, columns: before }, true);
        say(placeText(before, id, l.cancelled));
        return;
      }
      const after = s.columns;
      host.update({ grabbed: null }, true);
      if (emitMove(id, before, after)) say(placeText(after, id, l.moved));
    };

    const onKey = (event: KeyboardEvent) => {
      if (onHeadKey(event)) return;
      const card = cardOf(event.target);
      if (!card) return;
      const id = card.dataset.id!;
      const s = host.state();
      const l = host.config().labels;
      if (s.grabbed?.id === id) {
        if (event.key === "Escape") {
          event.preventDefault();
          drop(false);
          return;
        }
        if (event.key === " " || event.key === "Enter") {
          event.preventDefault();
          drop(true);
          return;
        }
        const to = keyTarget(s.columns, id, event.key, rtl());
        if (!to) {
          if (event.key.startsWith("Arrow")) event.preventDefault();
          return;
        }
        event.preventDefault();
        const next = moveCard(s.columns, id, to.column, to.index);
        host.update({ columns: next, active: id }, true);
        say(placeText(next, id, l.moved));
        return;
      }
      if (event.key === " ") {
        event.preventDefault();
        host.update({ grabbed: { id, before: s.columns }, active: id });
        say(placeText(s.columns, id, l.grabbed));
        return;
      }
      if (event.key === "Enter") {
        event.preventDefault();
        host.emit("open", { cardId: id });
        return;
      }
      const next = neighborCard(s.columns, id, event.key, rtl());
      if (next) {
        event.preventDefault();
        host.update({ active: next }, true);
      }
    };
    const onFocusOut = (event: FocusEvent) => {
      onHeadFocusOut(event);
      const s = host.state();
      if (!s.grabbed) return;
      // Al mover, el nodo de la tarjeta se vuelve a crear y el foco vuelve a ella en el mismo turno: solo una salida
      // real suelta la tarjeta.
      setTimeout(() => {
        const now = host.state();
        if (!now.grabbed) return;
        const focused = doc.activeElement as HTMLElement | null;
        if (focused?.closest?.(".z-kanban__card")?.getAttribute("data-id") !== now.grabbed.id) drop(true);
      }, 0);
    };
    const onFocusIn = (event: FocusEvent) => {
      const card = cardOf(event.target);
      if (card && card.dataset.id !== host.state().active && !host.state().grabbed) host.update({ active: card.dataset.id! });
    };
    // Tras un arrastre, el navegador emite un clic sobre la tarjeta (o la cabecera) soltada: no abre nada.
    let suppressClickUntil = 0;
    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      const add = target.closest?.<HTMLElement>("[data-add]");
      if (add && root.contains(add)) {
        host.emit("add", { columnId: add.dataset.add });
        return;
      }
      const card = cardOf(target);
      if (!card || performance.now() < suppressClickUntil) return;
      if (target.closest("a, button, input, select, textarea") !== null || host.state().grabbed) return;
      // Un clic sin arrastre abre la tarjeta, como Intro.
      host.emit("open", { cardId: card.dataset.id! });
    };

    /* Columnas: asa (coger y mover con el teclado) y título (renombrar en sitio) */
    const refocusHead = (id: string, part: HeadPart) => pendingHead.set(root, { id, part });
    const dropColumn = (commit: boolean) => {
      const s = host.state();
      if (!s.columnGrab) return;
      const { id, before } = s.columnGrab;
      const l = host.config().labels;
      refocusHead(id, "handle");
      if (!commit) {
        host.update({ columnGrab: null, columns: before }, true);
        say(columnPlaceText(before, id, l.columnCancelled));
        return;
      }
      host.update({ columnGrab: null }, true);
      emitColumnMove(id, before, s.columns, true);
    };
    const emitColumnMove = (id: string, before: readonly KanbanColumn[], after: readonly KanbanColumn[], speak: boolean) => {
      const from = before.findIndex((col) => col.id === id);
      const to = after.findIndex((col) => col.id === id);
      if (from < 0 || to < 0 || from === to) return;
      host.emit("columnmove", { columnId: id, index: to, columns: after });
      if (speak) say(columnPlaceText(after, id, host.config().labels.columnMoved));
    };
    const onHandleKey = (event: KeyboardEvent, id: string) => {
      const s = host.state();
      const l = host.config().labels;
      if (s.columnGrab?.id === id) {
        if (event.key === "Escape") {
          event.preventDefault();
          dropColumn(false);
          return;
        }
        if (event.key === " " || event.key === "Enter") {
          event.preventDefault();
          dropColumn(true);
          return;
        }
        const to = columnKeyTarget(s.columns, id, event.key, rtl());
        if (to === null) {
          if (event.key.startsWith("Arrow")) event.preventDefault();
          return;
        }
        event.preventDefault();
        const next = moveColumn(s.columns, id, to);
        refocusHead(id, "handle");
        host.update({ columns: next }, true);
        say(columnPlaceText(next, id, l.columnMoved));
        return;
      }
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        refocusHead(id, "handle");
        host.update({ columnGrab: { id, before: s.columns } }, true);
        say(columnPlaceText(s.columns, id, l.columnGrabbed));
      }
    };
    const startRename = (id: string) => {
      if (!host.config().columnsRenamable || host.state().renaming) return;
      refocusHead(id, "input");
      host.update({ renaming: id }, true);
    };
    const finishRename = (commit: boolean) => {
      const s = host.state();
      const id = s.renaming;
      if (!id) return;
      const input = root.querySelector<HTMLInputElement>(`[data-rename-input="${CSS.escape(id)}"]`);
      const title = (input?.value ?? "").trim();
      const current = s.columns.find((col) => col.id === id)?.title;
      const changed = commit && title !== "" && title !== current;
      const focusBack = input !== null && input === doc.activeElement;
      if (focusBack) refocusHead(id, "title");
      host.update({ renaming: null, columns: changed ? renameColumn(s.columns, id, title) : s.columns }, focusBack);
      if (changed) host.emit("columnrename", { columnId: id, title });
    };
    const onHeadKey = (event: KeyboardEvent): boolean => {
      const target = event.target as HTMLElement;
      const input = target.closest?.<HTMLInputElement>("[data-rename-input]");
      if (input && root.contains(input)) {
        if (event.key === "Enter") {
          event.preventDefault();
          finishRename(true);
        } else if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          finishRename(false);
        }
        return true;
      }
      const handle = target.closest?.<HTMLElement>("[data-handle]");
      if (handle && root.contains(handle)) {
        onHandleKey(event, handle.dataset.handle!);
        return true;
      }
      const name = target.closest?.<HTMLElement>("[data-rename]");
      if (name && root.contains(name)) {
        if (event.key === "F2" || event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          startRename(name.dataset.rename!);
        }
        return true;
      }
      return false;
    };
    const onDblClick = (event: MouseEvent) => {
      const name = (event.target as HTMLElement).closest?.<HTMLElement>("[data-rename]");
      if (name && root.contains(name)) startRename(name.dataset.rename!);
    };
    const onHeadFocusOut = (event: FocusEvent) => {
      const s = host.state();
      const target = event.target as HTMLElement;
      // Salir del campo guarda el nombre, como al pulsar Intro.
      if (s.renaming && target.matches?.("[data-rename-input]")) finishRename(true);
      // Salir del asa suelta la columna donde está.
      if (s.columnGrab && target.matches?.("[data-handle]")) {
        setTimeout(() => {
          const now = host.state();
          if (!now.columnGrab) return;
          const focused = doc.activeElement as HTMLElement | null;
          if (focused?.getAttribute?.("data-handle") !== now.columnGrab.id) dropColumn(true);
        }, 0);
      }
    };

    /* Puntero */
    const measureTarget = (x: number, y: number, id: string): CardPlace | null => {
      const cols = [...root.querySelectorAll<HTMLElement>(".z-kanban__cards")];
      if (!cols.length) return null;
      let best = 0;
      let bestDist = Infinity;
      cols.forEach((list, i) => {
        const r = list.closest(".z-kanban__column")!.getBoundingClientRect();
        const d = x < r.left ? r.left - x : x > r.right ? x - r.right : 0;
        if (d < bestDist) {
          best = i;
          bestDist = d;
        }
      });
      const cards = [...cols[best]!.querySelectorAll<HTMLElement>(":scope > .z-kanban__card")].filter((el) => el.dataset.id !== id);
      const centers = cards.map((el) => {
        const r = el.getBoundingClientRect();
        return r.top + r.height / 2;
      });
      return { column: best, index: dropIndexAt(y, centers) };
    };
    const columnCenters = (id: string) =>
      [...root.querySelectorAll<HTMLElement>(".z-kanban__column")]
        .filter((el) => el.dataset.column !== id)
        .map((el) => {
          const r = el.getBoundingClientRect();
          return r.left + r.width / 2;
        });
    const onDown = (event: PointerEvent) => {
      suppressClickUntil = 0;
      const s0 = host.state();
      if (event.button !== 0 || s0.drag || s0.grabbed || s0.columnDrag || s0.columnGrab || s0.renaming) return;
      const head = (event.target as HTMLElement).closest?.<HTMLElement>(".z-kanban__column-head");
      if (head && root.contains(head)) {
        if (!host.config().columnsMovable || (event.target as HTMLElement).closest("[data-add], input")) return;
        const column = head.closest<HTMLElement>(".z-kanban__column")?.dataset.column;
        if (!column) return;
        host.update({
          columnDrag: {
            id: column,
            pointer: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            active: false,
            before: s0.columns,
          },
        });
        return;
      }
      const card = cardOf(event.target);
      if (!card || (event.target as HTMLElement).closest("a, button, input, select, textarea")) return;
      host.update({
        drag: {
          id: card.dataset.id!,
          pointer: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          dx: 0,
          dy: 0,
          active: false,
          target: null,
        },
      });
    };
    const onColumnMove = (event: PointerEvent): boolean => {
      const s = host.state();
      const d = s.columnDrag;
      if (!d || d.pointer !== event.pointerId) return false;
      if (!d.active && Math.hypot(event.clientX - d.startX, event.clientY - d.startY) < 4) return true;
      if (!d.active) {
        root
          .querySelector<HTMLElement>(`.z-kanban__column[data-column="${CSS.escape(d.id)}"] .z-kanban__column-head`)
          ?.setPointerCapture?.(event.pointerId);
        doc.getSelection?.()?.removeAllRanges();
      }
      event.preventDefault();
      // Posición de destino: cuántas de las otras columnas quedan antes del puntero (en RTL, a su derecha).
      const centers = columnCenters(d.id);
      const index = rtl() ? centers.filter((c) => c > event.clientX).length : centers.filter((c) => c < event.clientX).length;
      const at = s.columns.findIndex((col) => col.id === d.id);
      host.update({ columnDrag: { ...d, active: true }, columns: index === at ? s.columns : moveColumn(s.columns, d.id, index) });
      return true;
    };
    const onColumnUp = (event: PointerEvent): boolean => {
      const s = host.state();
      const d = s.columnDrag;
      if (!d || d.pointer !== event.pointerId) return false;
      if (!d.active) {
        host.update({ columnDrag: null });
        return true;
      }
      suppressClickUntil = performance.now() + 400;
      if (event.type === "pointercancel") {
        host.update({ columnDrag: null, columns: d.before });
        return true;
      }
      host.update({ columnDrag: null });
      emitColumnMove(d.id, d.before, s.columns, true);
      return true;
    };
    const onMove = (event: PointerEvent) => {
      if (onColumnMove(event)) return;
      const d = host.state().drag;
      if (!d || d.pointer !== event.pointerId) return;
      const dx = event.clientX - d.startX;
      const dy = event.clientY - d.startY;
      if (!d.active && Math.hypot(dx, dy) < 4) return;
      if (!d.active) {
        const el = root.querySelector<HTMLElement>(`.z-kanban__card[data-id="${CSS.escape(d.id)}"]`);
        el?.setPointerCapture?.(event.pointerId);
        doc.getSelection?.()?.removeAllRanges();
      }
      event.preventDefault();
      host.update({ drag: { ...d, dx, dy, active: true, target: measureTarget(event.clientX, event.clientY, d.id) }, active: d.id });
    };
    const onUp = (event: PointerEvent) => {
      if (onColumnUp(event)) return;
      const s = host.state();
      const d = s.drag;
      if (!d || d.pointer !== event.pointerId) return;
      if (d.active) suppressClickUntil = performance.now() + 400;
      if (!d.active || !d.target || event.type === "pointercancel") {
        host.update({ drag: null });
        return;
      }
      // `target.index` cuenta sin la tarjeta; moveCard trabaja sobre la lista final, que tampoco la cuenta dos veces.
      const next = moveCard(s.columns, d.id, d.target.column, d.target.index);
      host.update({ drag: null, columns: next, active: d.id }, true);
      if (emitMove(d.id, s.columns, next)) say(placeText(next, d.id, host.config().labels.moved));
    };
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const s = host.state();
      if (s.drag) {
        event.preventDefault();
        suppressClickUntil = performance.now() + 400;
        host.update({ drag: null });
      } else if (s.columnDrag) {
        event.preventDefault();
        suppressClickUntil = performance.now() + 400;
        host.update({ columnDrag: null, columns: s.columnDrag.active ? s.columnDrag.before : s.columns });
      }
    };
    root.addEventListener("keydown", onKey);
    root.addEventListener("focusout", onFocusOut);
    root.addEventListener("focusin", onFocusIn);
    root.addEventListener("click", onClick);
    root.addEventListener("dblclick", onDblClick);
    root.addEventListener("pointerdown", onDown);
    doc.addEventListener("pointermove", onMove);
    doc.addEventListener("pointerup", onUp);
    doc.addEventListener("pointercancel", onUp);
    doc.addEventListener("keydown", onEscape);
    return () => {
      followScrollEdges(root, null);
      root.removeEventListener("keydown", onKey);
      root.removeEventListener("focusout", onFocusOut);
      root.removeEventListener("focusin", onFocusIn);
      root.removeEventListener("click", onClick);
      root.removeEventListener("dblclick", onDblClick);
      root.removeEventListener("pointerdown", onDown);
      doc.removeEventListener("pointermove", onMove);
      doc.removeEventListener("pointerup", onUp);
      doc.removeEventListener("pointercancel", onUp);
      doc.removeEventListener("keydown", onEscape);
    };
  },
  after(root, host, focus) {
    // El tablero desplaza en horizontal: el borde con columnas ocultas se difumina en lugar de cortar una en seco.
    followScrollEdges(root, ".z-kanban__board");
    if (!focus) return;
    const head = pendingHead.get(root);
    if (head) {
      pendingHead.delete(root);
      const el = root.querySelector<HTMLElement>(`[${HEAD_SELECTOR[head.part]}="${CSS.escape(head.id)}"]`);
      if (el) {
        if (el !== root.ownerDocument.activeElement) el.focus({ preventScroll: true });
        el.scrollIntoView?.({ block: "nearest", inline: "nearest" });
        if (el instanceof HTMLInputElement) el.select();
        return;
      }
    }
    const id = host.state().active;
    const el = id ? root.querySelector<HTMLElement>(`.z-kanban__card[data-id="${CSS.escape(id)}"]`) : null;
    if (el && el !== root.ownerDocument.activeElement) {
      el.focus({ preventScroll: true });
      el.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    }
  },
  fromDom(el, json) {
    const d = el.dataset;
    return {
      columns: Array.isArray(json.columns) ? (json.columns as KanbanColumn[]) : [],
      label: d.label ?? el.getAttribute("aria-label") ?? "",
      addable: d.addable !== undefined && d.addable !== "false",
      headingLevel: headingLevel(el.dataset.headingLevel, 3),
      columnsMovable: d.columnsMovable !== undefined && d.columnsMovable !== "false",
      columnsRenamable: d.columnsRenamable !== undefined && d.columnsRenamable !== "false",
      labels: json.labels as Partial<KanbanLabels> | undefined,
    };
  },
};
