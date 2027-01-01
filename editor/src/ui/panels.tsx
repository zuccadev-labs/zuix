"use client";
// Paneles de la columna izquierda que no dependen de un bloque: los elementos que se añaden, los ajustes de la página y
// el historial. Y el diálogo de estructuras y plantillas.
import { type PointerEvent, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@zuccadev-labs/zuix-zicon";
import "@zuccadev-labs/zuix-zicon/element";
import {
  Accordion,
  Alert,
  Button,
  EmptyState,
  Field,
  Input,
  Modal,
  SearchInput,
  SegmentedControl,
  Select,
  Tabs,
} from "@zuccadev-labs/zuix-zui";
import {
  type CatalogBlock,
  createDocument,
  type ElementNode,
  type Issue,
  type PageDocument,
  renderToDOM,
} from "@zuccadev-labs/zuix-zui/editor";
import { withAccent } from "./accent";
import { catalog, iconOf, palette, titleOf } from "./model";
import { type Starter, STRUCTURES, TEMPLATES } from "./starters";
import type { Timeline } from "./timeline";

export interface DragHandlers {
  onDrag: (block: CatalogBlock, x: number, y: number) => void;
  /** `drop` falso: se canceló con Esc o se soltó fuera. */
  onDragEnd: (block: CatalogBlock, drop: boolean) => void;
}

/** Un bloque de la paleta: se arrastra a la página o se pulsa para añadirlo junto a lo elegido. */
function Tile({ block, onInsert, onDrag, onDragEnd }: { block: CatalogBlock; onInsert: () => void } & DragHandlers) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const [ghost, setGhost] = useState<{ x: number; y: number } | null>(null);
  const moved = useRef(false);
  const end = (drop: boolean) => {
    start.current = null;
    if (!moved.current) return;
    document.documentElement.removeAttribute("data-ze-dragging");
    setGhost(null);
    onDragEnd(block, drop);
  };
  const title = titleOf(block.type);
  return (
    <>
      <button
        type="button"
        className="ze-tile"
        title={block.description}
        onClick={() => {
          // El clic que llega al soltar no añade otro.
          if (!moved.current) onInsert();
          moved.current = false;
        }}
        onPointerDown={(event: PointerEvent<HTMLButtonElement>) => {
          moved.current = false;
          // Con el dedo se desplaza la lista: ahí se añade pulsando.
          if (event.button === 0 && event.pointerType !== "touch") start.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerMove={(event) => {
          if (!start.current) return;
          const { clientX: x, clientY: y } = event;
          if (!moved.current && Math.hypot(x - start.current.x, y - start.current.y) < 6) return;
          if (!moved.current) {
            event.currentTarget.setPointerCapture(event.pointerId);
            // Sin esto, al entrar en el iframe de la página el puntero sería suyo y aquí no se sabría más de él.
            document.documentElement.setAttribute("data-ze-dragging", "");
          }
          moved.current = true;
          setGhost({ x, y });
          onDrag(block, x, y);
        }}
        onPointerUp={() => end(true)}
        onPointerCancel={() => end(false)}
        onKeyDown={(event) => {
          if (event.key !== "Escape" || !ghost) return;
          event.preventDefault();
          event.stopPropagation();
          end(false);
        }}
      >
        <Icon name={iconOf(block.type)} size={24} />
        <span>{title}</span>
      </button>
      {ghost
        ? createPortal(
            <div className="ze-ghost" style={{ translate: `${ghost.x}px ${ghost.y}px` }} aria-hidden="true">
              <Icon name={iconOf(block.type)} size={16} />
              {title}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

export function Elements({ within, onInsert, ...drag }: { within: string[]; onInsert: (block: CatalogBlock) => void } & DragHandlers) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(["structure", "basic", "media"]);
  const groups = palette(query, within);
  return (
    <>
      <div className="ze-search">
        <SearchInput placeholder="Buscar elemento" aria-label="Buscar elemento" value={query} onValueChange={setQuery} />
      </div>
      {groups.length ? (
        <Accordion
          type="multiple"
          headingLevel={3}
          // Buscando, todo lo que coincide está a la vista.
          value={query ? groups.map((g) => g.id) : open}
          onValueChange={(next) => query || setOpen(next)}
          items={groups.map((group) => ({
            value: group.id,
            title: group.label,
            content: (
              <ul className="ze-tiles">
                {group.blocks.map((block) => (
                  <li key={block.type}>
                    <Tile block={block} onInsert={() => onInsert(block)} {...drag} />
                  </li>
                ))}
              </ul>
            ),
          }))}
        />
      ) : (
        <EmptyState size="sm" icon="magnifying-glass" title="Ningún elemento coincide" description="Prueba con otra palabra." />
      )}
    </>
  );
}

export type PageMeta = Pick<PageDocument, "title" | "lang" | "theme">;

export function PageSettings({
  meta,
  brandAccent,
  onChange,
  warnings,
  onShow,
}: {
  meta: PageMeta;
  /** El color que se ve ahora en la página, de donde parte el selector. */
  brandAccent?: string;
  onChange: (meta: PageMeta) => void;
  warnings: Issue[];
  onShow: (id: string) => void;
}) {
  const theme = meta.theme ?? {};
  return (
    <div className="ze-fields">
      <Field label="Título de la página" hint="Sale en la pestaña del navegador y en los buscadores.">
        <Input size="sm" value={meta.title ?? ""} onChange={(event) => onChange({ ...meta, title: event.target.value || undefined })} />
      </Field>
      <Field label="Idioma" hint="Código corto: es, en, pt-BR.">
        <Input
          size="sm"
          defaultValue={meta.lang ?? ""}
          onBlur={(event) => {
            const lang = event.target.value.trim();
            if (!lang || /^[A-Za-z]{2,3}(-[A-Za-z0-9]+)*$/.test(lang)) onChange({ ...meta, lang: lang || undefined });
            else event.target.value = meta.lang ?? "";
          }}
        />
      </Field>
      <Field label="Marca">
        <Select
          size="sm"
          block
          value={theme.brand ?? ""}
          onValueChange={(brand) => onChange({ ...meta, theme: { ...theme, brand: brand || undefined } })}
          options={[{ value: "", label: "La del proyecto" }, ...catalog.tokens.brands.map((b) => ({ value: b, label: b }))]}
        />
      </Field>
      <Field label="Estilo visual">
        <Select
          size="sm"
          block
          value={theme.skin ?? ""}
          onValueChange={(skin) => onChange({ ...meta, theme: { ...theme, skin: skin || undefined } })}
          options={[{ value: "", label: "El de serie" }, ...catalog.tokens.skins.map((k) => ({ value: k.name, label: k.label }))]}
        />
      </Field>
      <div className="ze-row">
        <label htmlFor="ze-accent">Color principal</label>
        <span className="ze-scale__value">
          {theme.tokens?.accent ? (
            <Button
              size="xs"
              variant="ghost"
              onClick={() => onChange({ ...meta, theme: { ...theme, tokens: withAccent(theme.tokens, null) } })}
            >
              Quitar
            </Button>
          ) : (
            "El de la marca"
          )}
          <input
            id="ze-accent"
            className="ze-color"
            type="color"
            value={[theme.tokens?.accent, brandAccent].find((c) => /^#[0-9a-f]{6}$/i.test(c ?? "")) ?? "#808080"}
            onChange={(event) => onChange({ ...meta, theme: { ...theme, tokens: withAccent(theme.tokens, event.target.value) } })}
          />
        </span>
      </div>
      <div className="ze-row">
        <span id="ze-theme">Tema</span>
        <SegmentedControl
          size="sm"
          label="Tema"
          value={theme.theme ?? "dark"}
          onValueChange={(value) => onChange({ ...meta, theme: { ...theme, theme: value } })}
          items={[
            { value: "light" as const, label: "Claro", icon: "sun" },
            { value: "dark" as const, label: "Oscuro", icon: "moon" },
          ]}
        />
      </div>
      {warnings.length ? (
        <>
          <h3 className="ze-heading">Por revisar ({warnings.length})</h3>
          <ul className="ze-warnings">
            {warnings.map((issue) => (
              <li key={issue.pointer + issue.code}>
                <Alert
                  tone="warning"
                  actions={
                    issue.nodeId ? (
                      <Button size="xs" variant="ghost" onClick={() => onShow(issue.nodeId as string)}>
                        Ver
                      </Button>
                    ) : undefined
                  }
                >
                  {issue.message}
                </Alert>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}

const time = new Intl.DateTimeFormat("es", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

export function History({ timeline, onJump }: { timeline: Timeline; onJump: (index: number) => void }) {
  return (
    <>
      <p className="ze-note">Pulsa una acción para dejar la página como estaba justo después. Al recargar se vacía.</p>
      <ol className="ze-history">
        {timeline.steps
          .map((step, index) => (
            <li key={step.at}>
              <button
                type="button"
                className="ze-step"
                aria-current={index === timeline.index ? "step" : undefined}
                data-undone={index > timeline.index || undefined}
                onClick={() => onJump(index)}
              >
                <span>{step.label}</span>
                <time dateTime={new Date(step.at).toISOString()}>{time.format(step.at)}</time>
              </button>
            </li>
          ))
          .reverse()}
      </ol>
    </>
  );
}

export type LibraryTab = "structures" | "templates";

/** La sección de verdad, pintada a escala: se ve qué se va a añadir. */
function Thumb({ node }: { node: ElementNode }) {
  const page = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = page.current;
    const frame = el?.parentElement;
    if (!el || !frame) return;
    renderToDOM({ ...createDocument(), body: [node] }, el, { catalog, hydrate: false });
    const scale = frame.clientWidth / el.offsetWidth;
    el.style.scale = String(scale);
    frame.toggleAttribute("data-tall", el.offsetHeight * scale > frame.clientHeight);
  }, [node]);
  return (
    <div className="ze-thumb" aria-hidden="true" inert>
      <div className="ze-thumb__page" ref={page} />
    </div>
  );
}

/** Con qué empezar una sección: una estructura vacía o una sección ya montada. */
export function Library({
  tab,
  onTab,
  onClose,
  onPick,
}: {
  tab: LibraryTab | null;
  onTab: (tab: LibraryTab) => void;
  onClose: () => void;
  onPick: (node: ElementNode) => void;
}) {
  const list = (items: Starter[]) => (
    <ul className="ze-starters">
      {items.map((item) => (
        <li key={item.id}>
          <div className="ze-starter">
            {item.columns ? (
              <div className="ze-thumb ze-columns" data-row={item.id === "row" || undefined} aria-hidden="true">
                {Array.from({ length: item.columns }, (_, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: columnas iguales de un dibujo fijo.
                  <span key={i} />
                ))}
              </div>
            ) : (
              <Thumb node={item.node} />
            )}
            <button type="button" onClick={() => onPick(item.node)}>
              {item.title}
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
  return (
    <Modal open={tab !== null} onOpenChange={(open) => open || onClose()} title="Añadir una sección" size="lg">
      <Tabs
        label="Con qué empezar"
        value={tab ?? "structures"}
        onValueChange={(value) => onTab(value as LibraryTab)}
        items={[
          { value: "structures", label: "Estructura", icon: "view-columns", content: list(STRUCTURES) },
          { value: "templates", label: "Plantillas", icon: "folder", content: list(TEMPLATES) },
        ]}
      />
    </Modal>
  );
}
