"use client";
// Editor de una página zuix. El lienzo (iframe aislado) guarda el documento y su historial; aquí están la paleta, la
// estructura, el panel del bloque y la sesión con el archivo del proyecto.
import { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import type { IconName } from "@zuccadev-labs/zuix-zicon";
import { Icon } from "@zuccadev-labs/zuix-zicon";
import "@zuccadev-labs/zuix-zicon/all";
import { Shell, SidePanel, TitleBar } from "@zuccadev-labs/zuix-zout";
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  IconButton,
  LocaleProvider,
  Modal,
  SearchInput,
  SegmentedControl,
  Tabs,
  ToastProvider,
  Tree,
  useToast,
} from "@zuccadev-labs/zuix-zui";
import {
  type CanvasConnection,
  type CatalogBlock,
  connectCanvas,
  createDocument,
  type ElementNode,
  findNode,
  idGenerator,
  type Issue,
  isSizeClass,
  locate,
  type PageDocument,
  pathTo,
  type SizeClass,
  toHTML,
  withNewIds,
} from "@zuccadev-labs/zuix-zui/editor";
import { Inspector, type Send } from "./inspector";
import { catalog, dropLocation, insertionPoint, palette, structure, type StructureNode } from "./model";
import { createSession, type SyncState } from "./session";
import "./editor.css";

const SIZES: { value: SizeClass | "auto"; label: string; icon: IconName }[] = [
  { value: "auto", label: "Automático", icon: "arrows-right-left" },
  { value: "compact", label: "Móvil", icon: "mobile" },
  { value: "medium", label: "Tableta", icon: "tablet" },
  { value: "expanded", label: "Portátil", icon: "computer-desktop" },
  { value: "large", label: "Escritorio", icon: "computer" },
  { value: "xlarge", label: "Pantalla ancha", icon: "tv" },
];
const SYNC: Record<SyncState, { label: string; tone: "neutral" | "success" | "warning" | "danger" }> = {
  saved: { label: "Guardado", tone: "success" },
  saving: { label: "Guardando…", tone: "neutral" },
  conflict: { label: "El archivo cambió", tone: "warning" },
  invalid: { label: "Archivo con errores", tone: "danger" },
  offline: { label: "Sin conexión con el editor", tone: "danger" },
};
const nextId = idGenerator();

const idsOf = (nodes: StructureNode[]): string[] => nodes.flatMap((n) => (n.children ? [n.id, ...idsOf(n.children)] : []));

function Palette({ within, onInsert }: { within: string[]; onInsert: (block: CatalogBlock) => void }) {
  const [query, setQuery] = useState("");
  const groups = palette(query, within);
  return (
    <div className="ze-panel">
      <SearchInput size="sm" placeholder="Buscar bloque" aria-label="Buscar bloque" value={query} onValueChange={setQuery} />
      {groups.length ? null : <EmptyState size="sm" icon="magnifying-glass" title="Ningún bloque coincide" />}
      {groups.map((group) => (
        <section key={group.id} className="ze-fields" aria-labelledby={`ze-g-${group.id}`}>
          <h3 className="ze-heading" id={`ze-g-${group.id}`}>
            {group.label}
          </h3>
          <ul className="ze-blocks">
            {group.blocks.map((block) => (
              <li key={block.type}>
                <button type="button" className="ze-block" title={block.description} onClick={() => onInsert(block)}>
                  <Icon name={block.icon as IconName} size={20} />
                  {block.title}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Editor() {
  const { toast } = useToast();
  const frame = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<CanvasConnection | null>(null);
  const session = useRef<ReturnType<typeof createSession> | null>(null);
  const [name, setName] = useState("");
  const [doc, setDoc] = useState<PageDocument>(createDocument);
  const [selected, setSelected] = useState<string | null>(null);
  const [history, setHistory] = useState({ canUndo: false, canRedo: false });
  const [warnings, setWarnings] = useState<Issue[]>([]);
  const [sync, setSync] = useState<{ state: SyncState; message?: string }>({ state: "saving" });
  const [size, setSize] = useState<SizeClass | "auto">("auto");
  const [sizeClass, setSizeClass] = useState<SizeClass>("expanded");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [collapsed, setCollapsed] = useState<string[]>([]);
  // En una pantalla estrecha los paneles van encima de la página: se empieza viéndola a ella.
  const [panels, setPanels] = useState(() => {
    const wide = matchMedia("(min-width: 1024px)").matches;
    return { sidebar: wide, inspector: wide };
  });
  const [failure, setFailure] = useState("");

  useEffect(() => {
    let alive = true;
    let current: string | null = null;
    // Elegir con un clic deja el foco dentro del iframe y los atajos no llegarían aquí. El foco y el aviso vienen por
    // caminos distintos, en cualquier orden: se mira con los dos. Entrar con el tabulador no es elegir y se respeta.
    let selectedAt = Number.NEGATIVE_INFINITY;
    const reclaimFocus = () => {
      if (document.activeElement !== frame.current || performance.now() - selectedAt > 1000) return;
      selectedAt = Number.NEGATIVE_INFINITY;
      // Con blur() no basta en WebKit: el teclado solo vuelve si el foco lo recibe un elemento de este documento.
      stage.current?.focus({ preventScroll: true });
    };
    // En el turno siguiente: durante el propio blur, Chromium da el foco al elemento pero sigue mandando las teclas al iframe.
    const onBlur = () => setTimeout(reclaimFocus);
    window.addEventListener("blur", onBlur);
    connectCanvas(frame.current as HTMLIFrameElement, { origin: "null", zuix: catalog.zuix })
      .then((connection) => {
        if (!alive) return connection.close();
        canvas.current = connection;
        connection.on("changed", (change) => {
          setDoc(change.document);
          setHistory(change);
          setWarnings(change.warnings);
          if (current && !findNode(change.document, current)) {
            current = null;
            setSelected(null);
          }
          if (change.reason !== "load") session.current?.save(change.document);
        });
        connection.on("selected", ({ id }) => {
          current = id;
          setSelected(id);
          selectedAt = performance.now();
          reclaimFocus();
        });
        connection.on("viewportChanged", (viewport) => setSizeClass(viewport.sizeClass));
        void connection.request("viewport", {});
        session.current = createSession({
          onState: (state, message) => setSync({ state, message }),
          onPage: async (page) => {
            setName(page.name);
            document.title = `${page.name} · Editor de Zuix`;
            const keep = current;
            const { brand, theme: pageTheme, tokens } = page.document.theme ?? {};
            await connection.request("theme", {
              ...(brand ? { brand } : {}),
              ...(pageTheme ? { theme: pageTheme } : {}),
              ...(tokens ? { tokens } : {}),
            });
            if (pageTheme) setTheme(pageTheme);
            await connection.request("load", { document: page.document });
            if (keep && findNode(page.document, keep)) await connection.request("select", { id: keep });
          },
        });
      })
      .catch((error: Error) => alive && setFailure(error.message));
    const leave = (event: BeforeUnloadEvent) => session.current?.dirty && event.preventDefault();
    window.addEventListener("beforeunload", leave);
    return () => {
      alive = false;
      window.removeEventListener("beforeunload", leave);
      window.removeEventListener("blur", onBlur);
      session.current?.close();
      canvas.current?.close();
    };
  }, []);

  /** Pide un cambio al lienzo; si no lo admite (un bloque que no puede ir ahí), se dice por qué. */
  const send = useCallback<Send>(
    async (type, payload) => {
      try {
        await canvas.current?.request(type, payload);
        return true;
      } catch (error) {
        toast({ intent: "danger", title: "No se puede hacer ese cambio", description: (error as Error).message });
        return false;
      }
    },
    [toast],
  );
  const select = (id: string | null) => void canvas.current?.request("select", { id });

  const insert = async (block: CatalogBlock) => {
    const preset = block.presets.find((p) => p.node)?.node;
    if (!preset) return;
    const node = withNewIds(preset, nextId);
    if (await send("insert", { node, at: insertionPoint(doc, selected, block) })) select(node.id);
  };
  const duplicate = async () => {
    const node = selected && findNode(doc, selected);
    const at = selected && locate(doc, selected);
    if (!node || !at) return;
    const copy = withNewIds(node, nextId);
    if (await send("insert", { node: copy, at: { ...at, index: at.index + 1 } })) select(copy.id);
  };
  // shortcut: el puente no cambia el ejemplo de un bloque; se inserta otro y se quita este (dos pasos al deshacer).
  const changePreset = async (preset: string) => {
    const node = selected && (findNode(doc, selected) as ElementNode | null);
    const at = selected && locate(doc, selected);
    if (!node || !at) return;
    const id = nextId();
    if ((await send("insert", { node: { ...node, id, preset }, at })) && (await send("remove", { id: node.id }))) select(id);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement).closest("input, textarea, [contenteditable], dialog")) return;
      const key = event.key.toLowerCase();
      if ((event.ctrlKey || event.metaKey) && (key === "z" || key === "y")) {
        event.preventDefault();
        const redo = key === "y" || event.shiftKey;
        if (redo ? history.canRedo : history.canUndo) void send(redo ? "redo" : "undo", {});
        // En un desplegable, Esc y Supr son suyos: no quitan la selección ni borran el bloque.
      } else if ((event.target as HTMLElement).closest('[role="combobox"], [popover]')) return;
      else if (event.key === "Delete" && selected) {
        event.preventDefault();
        void send("remove", { id: selected });
      } else if (event.key === "Escape" && selected && !event.defaultPrevented) void canvas.current?.request("select", { id: null });
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [history, selected, send]);

  const tree = structure(doc.body);
  const open = selected ? (pathTo(doc, selected) ?? []) : [];
  const expanded = idsOf(tree).filter((id) => !collapsed.includes(id) || open.slice(0, -1).includes(id));
  const sizeLabel = SIZES.find((s) => s.value === sizeClass)?.label ?? sizeClass;
  const status = SYNC[sync.state];

  const copyHtml = async () => {
    await navigator.clipboard.writeText(toHTML(doc, { catalog }));
    toast({ intent: "success", title: "HTML copiado" });
  };

  return (
    <Shell
      titlebar={
        <TitleBar
          brand={
            <>
              <IconButton
                size="sm"
                variant="ghost"
                icon="bars-3"
                label="Bloques y estructura"
                aria-expanded={panels.sidebar}
                onClick={() => setPanels((p) => ({ ...p, sidebar: !p.sidebar }))}
              />
              <h1 className="ze-file">{name || "Editor de Zuix"}</h1>
              <span role="status">
                <Badge tone={status.tone} dot>
                  {status.label}
                </Badge>
              </span>
            </>
          }
          actions={
            <>
              <IconButton
                size="sm"
                variant="ghost"
                icon="arrow-uturn-up-left"
                label="Deshacer"
                disabled={!history.canUndo}
                onClick={() => send("undo", {})}
              />
              <IconButton
                size="sm"
                variant="ghost"
                icon="arrow-uturn-up-right"
                label="Rehacer"
                disabled={!history.canRedo}
                onClick={() => send("redo", {})}
              />
              <IconButton
                size="sm"
                variant="ghost"
                icon={theme === "dark" ? "sun" : "moon"}
                label={theme === "dark" ? "Ver en claro" : "Ver en oscuro"}
                onClick={() => {
                  const next = theme === "dark" ? "light" : "dark";
                  setTheme(next);
                  void canvas.current?.request("theme", { theme: next });
                }}
              />
              <IconButton size="sm" variant="ghost" icon="code-bracket" label="Copiar HTML" onClick={copyHtml} />
              <IconButton
                size="sm"
                variant="ghost"
                icon="adjustments-horizontal"
                label="Propiedades"
                aria-expanded={panels.inspector}
                onClick={() => setPanels((p) => ({ ...p, inspector: !p.inspector }))}
              />
            </>
          }
        />
      }
      sidebar={{
        label: "Bloques y estructura",
        open: panels.sidebar,
        onOpenChange: (sidebar) => setPanels((p) => ({ ...p, sidebar })),
        content: (
          <SidePanel>
            <Tabs
              label="Panel izquierdo"
              size="sm"
              items={[
                {
                  value: "blocks",
                  label: "Bloques",
                  content: <Palette within={open.map((id) => findNode(doc, id)?.type ?? "")} onInsert={insert} />,
                },
                {
                  value: "structure",
                  label: "Estructura",
                  content: tree.length ? (
                    <Tree
                      label="Estructura de la página"
                      nodes={tree}
                      selected={selected}
                      onSelect={select}
                      expanded={expanded}
                      onExpandedChange={(ids) => setCollapsed(idsOf(tree).filter((id) => !ids.includes(id)))}
                      draggable
                      onMove={(drop) => {
                        const at = dropLocation(doc, drop.target, drop.position);
                        if (at) void send("move", { id: drop.id, at });
                      }}
                    />
                  ) : (
                    <EmptyState
                      size="sm"
                      icon="rectangle-stack"
                      title="La página está vacía"
                      description="Añade un bloque desde la otra pestaña."
                    />
                  ),
                },
              ]}
            />
          </SidePanel>
        ),
      }}
      inspector={{
        label: "Propiedades",
        open: panels.inspector,
        onOpenChange: (inspector) => setPanels((p) => ({ ...p, inspector })),
        content: (
          <SidePanel title={selected ? (findNode(doc, selected)?.type.replace("#text", "Texto") ?? "") : "Página"}>
            <div className="ze-panel">
              {selected ? (
                <Inspector
                  key={selected}
                  doc={doc}
                  id={selected}
                  sizeClass={sizeClass}
                  sizeLabel={sizeLabel}
                  send={send}
                  nextId={nextId}
                  onDuplicate={duplicate}
                  onPreset={changePreset}
                />
              ) : (
                <>
                  <p className="ze-note">Elige un bloque en el lienzo o en la estructura para cambiarlo.</p>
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
                                  <Button size="xs" variant="ghost" onClick={() => select(issue.nodeId ?? null)}>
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
                </>
              )}
            </div>
          </SidePanel>
        ),
      }}
    >
      <div className="ze-stage" ref={stage} tabIndex={-1}>
        <SegmentedControl
          className="ze-sizes"
          size="sm"
          label="Tamaño de la vista previa"
          value={size}
          onValueChange={(value) => {
            setSize(value);
            void canvas.current?.request("viewport", { sizeClass: isSizeClass(value) ? value : null });
          }}
          items={SIZES.map((s) => ({ ...s, ariaLabel: s.label, label: s.value === size ? s.label : "" }))}
        />
        {failure ? (
          <Alert tone="danger" title="El lienzo no responde">
            {failure}
          </Alert>
        ) : null}
        {sync.state === "invalid" ? (
          <Alert tone="danger" title="El archivo tiene errores">
            {sync.message} Sigues viendo la última versión correcta; en cuanto el archivo se arregle, se carga solo.
          </Alert>
        ) : null}
        <iframe ref={frame} className="ze-canvas" title="Página" src="/canvas.html" sandbox="allow-scripts" />
      </div>
      <Modal
        open={sync.state === "conflict"}
        dismissible={false}
        hideClose
        size="sm"
        title="El archivo cambió mientras editabas"
        description="Alguien, quizá el agente, guardó otra versión antes que tú. Elige con cuál sigues: la otra se pierde."
        footer={
          <>
            <Button onClick={() => session.current?.resolve("mine")}>Guardar la mía encima</Button>
            <Button variant="primary" onClick={() => session.current?.resolve("file")}>
              Usar la del archivo
            </Button>
          </>
        }
      />
    </Shell>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <LocaleProvider locale="es">
    <ToastProvider>
      <Editor />
    </ToastProvider>
  </LocaleProvider>,
);
