"use client";
import { useId, useRef, useState, type DragEvent, type PointerEvent, type ReactNode } from "react";
import { IconButton, Menu, type MenuEntry } from "@zuccadev-labs/zuix-zui";
import { cx } from "../cx";
import { dropEdge, movePane, neighborPane, paneIds, removePane, setSizesAt, splitPane, type DropEdge, type PaneNode } from "../logic";
import { inertProp } from "../react-compat";
import { PaneHeader } from "./PaneHeader";
import { ResizeHandle } from "./ResizeHandle";
import { Pane, SplitPane } from "./SplitPane";

export interface PaneInfo {
  title: string;
  icon?: ReactNode;
  subtitle?: ReactNode;
  /** Acciones propias del panel (van en su barra, antes del menú). */
  actions?: ReactNode;
  content: ReactNode;
  /** Se puede cerrar desde su menú. Por defecto, true si hay más de un panel. */
  closable?: boolean;
  /** Franja fija entre la cabecera y el contenido: una barra de búsqueda, un aviso. */
  banner?: ReactNode;
  /** Panel acoplado abajo, redimensionable desde su borde superior: procesos hijos, registros. */
  dock?: ReactNode;
  /** Alto del panel acoplado en px. Con `onDockSizeChange` es controlado; sin él, el inicial. Por defecto, 160. */
  dockSize?: number;
  /** Tono del borde y la cabecera. Los paneles de un mismo grupo comparten tono (p. ej. los que reciben la misma escritura). */
  tone?: PaneTone;
  /** `false`: sin cabecera, para un panel que dibuja la suya. No se arrastra ni tiene menú. */
  header?: boolean;
}

export type PaneTone = "accent" | "info" | "success" | "warning" | "danger";

const DOCK_SIZE = 160;
const DOCK_MIN = 48;

export interface PaneLayoutLabels {
  menu: (title: string) => string;
  splitRight: string;
  splitDown: string;
  moveLeft: string;
  moveRight: string;
  moveUp: string;
  moveDown: string;
  close: string;
  divider: string;
  moved: (title: string) => string;
  maximize: string;
  restore: string;
  dock: string;
}

const LABELS: PaneLayoutLabels = {
  menu: (title) => `${title} pane actions`,
  splitRight: "Split right",
  splitDown: "Split down",
  moveLeft: "Move left",
  moveRight: "Move right",
  moveUp: "Move up",
  moveDown: "Move down",
  close: "Close pane",
  divider: "Resize panes",
  moved: (title) => `${title} moved`,
  maximize: "Maximize",
  restore: "Restore",
  dock: "Resize docked panel",
};

export interface PaneLayoutProps {
  /** Árbol de divisiones (controlado): `{ type: "pane", id }` o `{ type: "split", direction, sizes, children }`. */
  layout: PaneNode;
  onLayoutChange: (layout: PaneNode) => void;
  /** Contenido y cabecera de cada panel por su id. */
  panes: Record<string, PaneInfo>;
  /** Dividir un panel: devuelve el id del panel nuevo (y lo añade a `panes`). Sin él, el menú no ofrece dividir. */
  onSplit?: (id: string, direction: "row" | "column") => string | undefined;
  /** Se llama al cerrar un panel desde su menú (ya retirado del árbol). */
  onClose?: (id: string) => void;
  /** Panel con el foco (controlado); sin valor, el último pulsado o enfocado. */
  focusedId?: string;
  onFocusedChange?: (id: string) => void;
  labels?: Partial<PaneLayoutLabels>;
  /**
   * Soltar contenido externo (archivos, texto) sobre un panel: recibe el panel, los datos y el borde marcado, igual
   * que al arrastrar una cabecera (`center` si cae en medio). Sin él, el mosaico no acepta lo que llega de fuera.
   */
  onDropExternal?: (id: string, data: DataTransfer, edge: DropEdge) => void;
  /** Panel maximizado (controlado): ocupa todo el mosaico sin perder el árbol ni desmontar los demás. `null`, ninguno. */
  maximizedId?: string | null;
  /** Con él, el menú de cada panel ofrece maximizar y restaurar. */
  onMaximizedChange?: (id: string | null) => void;
  /** Nuevo alto del panel acoplado de `id` al redimensionarlo. */
  onDockSizeChange?: (id: string, size: number) => void;
  /** Nivel de encabezado del título de cada panel (`h2`…`h6`). Sin valor, el título es texto, como en `PaneHeader`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  className?: string;
}

const DIRECTIONS = { moveLeft: "left", moveRight: "right", moveUp: "up", moveDown: "down" } as const;

/**
 * Mosaico de paneles redimensionables: un árbol de divisiones con divisores (puntero y teclado), cabecera por panel y
 * menú para dividir, mover junto al vecino de cada lado o cerrar. Arrastrar la cabecera de un panel sobre otro lo deja
 * en el borde que se señala, o lo intercambia en el centro. Origen: `PaneTree` y `PaneDropZone` de zutool.
 */
export function PaneLayout({
  layout,
  onLayoutChange,
  panes,
  onSplit,
  onClose,
  focusedId,
  onFocusedChange,
  labels: labelsProp,
  onDropExternal,
  maximizedId,
  onMaximizedChange,
  onDockSizeChange,
  headingLevel,
  className,
}: PaneLayoutProps) {
  const labels = { ...LABELS, ...labelsProp };
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const [innerFocus, setInnerFocus] = useState<string | undefined>(undefined);
  const focused = focusedId ?? innerFocus ?? paneIds(layout)[0];
  const [announce, setAnnounce] = useState("");
  const [drop, setDrop] = useState<{ target: string; edge: DropEdge } | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const drag = useRef<{ id: string; pointerId: number; x: number; y: number; active: boolean } | null>(null);
  const count = paneIds(layout).length;
  const maximized = maximizedId && paneIds(layout).includes(maximizedId) ? maximizedId : null;
  const [dockSizes, setDockSizes] = useState<Record<string, number>>({});

  const focus = (id: string) => {
    if (id === focused) return;
    setInnerFocus(id);
    onFocusedChange?.(id);
  };
  const paneEl = (id: string) => root.current?.querySelector<HTMLElement>(`[data-pane-id="${CSS.escape(id)}"]`) ?? null;
  const rects = () =>
    paneIds(layout).flatMap((id) => {
      const el = paneEl(id);
      return el ? [{ id, rect: el.getBoundingClientRect() }] : [];
    });
  const refocusMenu = (id: string) =>
    requestAnimationFrame(() => paneEl(id)?.querySelector<HTMLElement>(".z-panelayout__menu")?.focus({ preventScroll: true }));

  const moveTo = (id: string, target: string, edge: DropEdge) => {
    const next = movePane(layout, id, target, edge);
    if (next === layout) return;
    onLayoutChange(next);
    setAnnounce(labels.moved(panes[id]?.title ?? id));
  };

  const menuFor = (id: string): MenuEntry[] => {
    const entries: MenuEntry[] = [];
    if (onSplit) {
      for (const [key, direction] of [
        ["splitRight", "row"],
        ["splitDown", "column"],
      ] as const)
        entries.push({
          id: key,
          label: labels[key],
          icon: direction === "row" ? "view-columns" : "bars-2",
          onSelect: () => {
            const created = onSplit(id, direction);
            if (created) onLayoutChange(splitPane(layout, id, created, direction));
          },
        });
      entries.push({ type: "separator" });
    }
    for (const key of ["moveLeft", "moveRight", "moveUp", "moveDown"] as const)
      entries.push({
        id: key,
        label: labels[key],
        onSelect: () => {
          const other = neighborPane(rects(), id, DIRECTIONS[key]);
          if (!other) return;
          moveTo(id, other, "center");
          refocusMenu(id);
        },
      });
    if (onMaximizedChange && count > 1) {
      entries.push({ type: "separator" });
      entries.push({
        id: maximized === id ? "restore" : "maximize",
        label: maximized === id ? labels.restore : labels.maximize,
        icon: maximized === id ? "arrows-pointing-in" : "arrows-pointing-out",
        onSelect: () => {
          onMaximizedChange(maximized === id ? null : id);
          refocusMenu(id);
        },
      });
    }
    if (panes[id]?.closable ?? count > 1) {
      entries.push({ type: "separator" });
      entries.push({
        id: "close",
        label: labels.close,
        icon: "x-mark",
        danger: true,
        onSelect: () => {
          const next = removePane(layout, id);
          if (!next) return;
          onLayoutChange(next);
          if (maximized === id) onMaximizedChange?.(null);
          onClose?.(id);
        },
      });
    }
    return entries;
  };

  /* ---- Arrastrar un panel por su cabecera ---- */
  const onHeaderDown = (id: string) => (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as Element).closest("button, a, input, select, textarea") || count < 2) return;
    drag.current = { id, pointerId: e.pointerId, x: e.clientX, y: e.clientY, active: false };
  };
  const onHeaderMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.pointerId) return;
    if (!d.active) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
      d.active = true;
      setDragging(d.id);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* puntero ya liberado */
      }
    }
    const hit = rects().find(
      ({ rect }) => e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom,
    );
    if (!hit || hit.id === d.id) return setDrop(null);
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    setDrop({ target: hit.id, edge: dropEdge(hit.rect, { x: e.clientX, y: e.clientY }, rtl) });
  };
  const onHeaderUp = (e: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.pointerId) return;
    drag.current = null;
    setDragging(null);
    setDrop(null);
    if (d.active && !cancelled && drop) moveTo(d.id, drop.target, drop.edge);
  };

  /* ---- Soltar contenido externo (arrastrar y soltar nativo; el de las cabeceras va por puntero) ---- */
  const externalEdge = (e: DragEvent<HTMLElement>) => {
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    return dropEdge(e.currentTarget.getBoundingClientRect(), { x: e.clientX, y: e.clientY }, rtl);
  };
  const externalProps = (id: string) =>
    onDropExternal
      ? {
          onDragOver: (e: DragEvent<HTMLElement>) => {
            e.preventDefault();
            const edge = externalEdge(e);
            if (drop?.target !== id || drop.edge !== edge) setDrop({ target: id, edge });
          },
          onDragLeave: (e: DragEvent<HTMLElement>) => {
            if (!(e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget))) setDrop(null);
          },
          onDrop: (e: DragEvent<HTMLElement>) => {
            e.preventDefault();
            const edge = externalEdge(e);
            setDrop(null);
            onDropExternal(id, e.dataTransfer, edge);
          },
        }
      : undefined;

  const body = (id: string, info: PaneInfo | undefined) => {
    if (!info?.banner && !info?.dock) return info?.content;
    const controlled = info.dockSize !== undefined && onDockSizeChange;
    const size = controlled ? (info.dockSize as number) : (dockSizes[id] ?? info.dockSize ?? DOCK_SIZE);
    const dockId = `${uid}-${id}-dock`;
    return (
      <div className="z-panelayout__body">
        {info.banner ? <div className="z-panelayout__banner">{info.banner}</div> : null}
        <div className="z-panelayout__content">{info.content}</div>
        {info.dock ? (
          <div className="z-panelayout__dock" id={dockId} style={{ blockSize: size }}>
            <ResizeHandle
              side="top"
              size={size}
              min={DOCK_MIN}
              defaultSize={info.dockSize ?? DOCK_SIZE}
              label={labels.dock}
              controls={dockId}
              onResize={(next) => {
                if (!controlled) setDockSizes((all) => ({ ...all, [id]: next }));
                onDockSizeChange?.(id, next);
              }}
            />
            {info.dock}
          </div>
        ) : null}
      </div>
    );
  };

  const render = (node: PaneNode, path: number[]): ReactNode => {
    if (node.type === "pane") {
      const info = panes[node.id];
      const titleId = `${uid}-${node.id}-title`;
      const hasHeader = info?.header !== false;
      const covered = maximized !== null && maximized !== node.id;
      return (
        <section
          key={node.id}
          className="z-panelayout__pane"
          data-pane-id={node.id}
          aria-labelledby={hasHeader ? titleId : undefined}
          aria-label={hasHeader ? undefined : (info?.title ?? node.id)}
          data-dragging={dragging === node.id || undefined}
          data-tone={info?.tone}
          data-maximized={maximized === node.id || undefined}
          inert={inertProp(covered)}
          onPointerDown={() => focus(node.id)}
          onFocus={() => focus(node.id)}
          {...externalProps(node.id)}
        >
          <Pane
            focused={count > 1 ? focused === node.id : undefined}
            header={
              hasHeader ? (
                <div
                  className="z-panelayout__grab"
                  onPointerDown={onHeaderDown(node.id)}
                  onPointerMove={onHeaderMove}
                  onPointerUp={(e) => onHeaderUp(e, false)}
                  onPointerCancel={(e) => onHeaderUp(e, true)}
                >
                  <PaneHeader
                    title={info?.title ?? node.id}
                    titleId={titleId}
                    headingLevel={headingLevel}
                    icon={info?.icon}
                    subtitle={info?.subtitle}
                    focused={count > 1 ? focused === node.id : undefined}
                    actionsLabel={labels.menu(info?.title ?? node.id)}
                    actions={info?.actions}
                    menu={
                      <Menu
                        label={labels.menu(info?.title ?? node.id)}
                        items={menuFor(node.id)}
                        trigger={
                          <IconButton
                            icon="ellipsis-horizontal"
                            label={labels.menu(info?.title ?? node.id)}
                            size="sm"
                            className="z-panelayout__menu"
                          />
                        }
                      />
                    }
                  />
                </div>
              ) : undefined
            }
          >
            {body(node.id, info)}
          </Pane>
          {drop?.target === node.id ? <div className="z-panelayout__drop" data-edge={drop.edge} aria-hidden="true" /> : null}
        </section>
      );
    }
    return (
      <SplitPane
        key={paneIds(node).join("|")}
        direction={node.direction}
        sizes={node.sizes}
        onSizesChange={(sizes) => onLayoutChange(setSizesAt(layout, path, sizes))}
        dividerLabel={labels.divider}
      >
        {node.children.map((child, i) => render(child, [...path, i]))}
      </SplitPane>
    );
  };

  return (
    <div
      ref={root}
      className={cx("z-panelayout", className)}
      data-dragging={dragging ? "" : undefined}
      data-maximized={maximized ?? undefined}
      data-drop-external={onDropExternal ? "" : undefined}
    >
      {render(layout, [])}
      <span className="z-panelayout__status z-sr-only" role="status">
        {announce}
      </span>
    </div>
  );
}
