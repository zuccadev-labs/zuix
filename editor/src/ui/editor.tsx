"use client";
// Editor de una página zuix. El lienzo (iframe aislado) guarda el documento y su historial; aquí están los elementos, el
// panel del bloque, la estructura, los atajos y la sesión con el archivo del proyecto.
import { type MouseEvent, useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Icon, type IconName } from "@zuccadev-labs/zuix-zicon";
import "@zuccadev-labs/zuix-zicon/all";
import { Shell, SidePanel, TitleBar } from "@zuccadev-labs/zuix-zout";
import {
  Alert,
  Button,
  CommandPalette,
  EmptyState,
  IconButton,
  Kbd,
  LocaleProvider,
  Menu,
  type MenuEntry,
  Modal,
  SegmentedControl,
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
  isText,
  type Location,
  locate,
  type NodeStyle,
  type PageDocument,
  type PageNode,
  pathTo,
  SIZE_CLASS_PREVIEW,
  type SizeClass,
  slotOf,
  toHTML,
  withNewIds,
} from "@zuccadev-labs/zuix-zui/editor";
import { NO_COLOR } from "./accent";
import { type FromCanvas, type ToCanvas, unwrap, wrap } from "./chrome-messages";
import { Inspector, type InspectorTab, type Send } from "./inspector";
import "./locales";
import { blockOf, catalog, dropLocation, iconOf, insertionPoint, palette, structure, type StructureNode, titleOf } from "./model";
import { Elements, History, Library, type LibraryTab, type PageMeta, PageSettings } from "./panels";
import { freshNode } from "./starters";
import { createSession, type SyncState } from "./session";
import { follow, opened, record, same, type Timeline } from "./timeline";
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

const flat = (nodes: StructureNode[]): StructureNode[] => nodes.flatMap((n) => [n, ...flat(n.children ?? [])]);
const structureOf = (doc: PageDocument, parent: string, slot: string) => {
  const node = findNode(doc, parent);
  return node && slotOf(node, slot);
};
const idsOf = (nodes: StructureNode[]): string[] => nodes.flatMap((n) => (n.children ? [n.id, ...idsOf(n.children)] : []));

type PanelView = "elements" | "block" | "page" | "history";
const VIEW_TITLES: Record<Exclude<PanelView, "block">, string> = {
  elements: "Elementos",
  page: "Ajustes de la página",
  history: "Historial",
};

const SHORTCUTS: [string, string][] = [
  ["Ctrl Z", "Deshacer"],
  ["Ctrl Shift Z", "Rehacer"],
  ["Ctrl C", "Copiar el bloque"],
  ["Ctrl V", "Pegar"],
  ["Ctrl Shift V", "Pegar solo el estilo"],
  ["Ctrl D", "Duplicar"],
  ["Delete", "Borrar"],
  ["Esc", "Quitar la selección"],
  ["Ctrl E", "Buscar un bloque o una acción"],
  ["Ctrl I", "Estructura"],
  ["Ctrl P", "Mostrar u ocultar los paneles"],
  ["Ctrl Shift H", "Historial"],
  ["Ctrl Shift Y", "Ajustes de la página"],
  ["Ctrl Shift L", "Plantillas"],
  ["Ctrl Shift M", "Cambiar de tamaño de pantalla"],
  ["Ctrl S", "Guardar ahora"],
];

const LABELS: Record<Parameters<Send>[0], string> = {
  insert: "Añadido",
  move: "Movido",
  remove: "Borrado",
  update: "Editado",
  adapt: "Adaptado",
  undo: "",
  redo: "",
};

/** Por debajo, los paneles van encima de la página y de uno en uno. */
const narrow = matchMedia("(max-width: 1023px)");

function Editor() {
  const { toast } = useToast();
  // Por referencia: la conexión con el lienzo se abre una vez y no puede depender de una función que cambia.
  const announce = useRef(() => {});
  announce.current = () =>
    toast({ title: "Página actualizada", description: "El archivo cambió fuera del editor: ya ves la última versión." });
  const frame = useRef<HTMLIFrameElement>(null);
  const preview = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<CanvasConnection | null>(null);
  const session = useRef<ReturnType<typeof createSession> | null>(null);
  /** Lo copiado: un bloque entero, del que también se puede pegar solo el estilo. */
  const clipboard = useRef<PageNode | null>(null);
  const dragged = useRef<CatalogBlock | null>(null);
  /** Escribiendo sobre la página: el foco es del lienzo. */
  const writing = useRef(false);
  const action = useRef<{ label: string; key?: string }>({ label: "Cambio en la página" });
  // El lienzo solo conoce el cuerpo: título, idioma y tema se llevan aquí y se juntan al guardar, sin perder el historial.
  const meta = useRef<PageMeta>({});
  const [name, setName] = useState("");
  const [doc, setDoc] = useState<PageDocument>(createDocument);
  const [selected, setSelected] = useState<string | null>(null);
  const [history, setHistory] = useState({ canUndo: false, canRedo: false });
  const [timeline, setTimeline] = useState<Timeline>(() => opened(createDocument()));
  const [warnings, setWarnings] = useState<Issue[]>([]);
  const [sync, setSync] = useState<{ state: SyncState; message?: string }>({ state: "saving" });
  const [size, setSize] = useState<SizeClass | "auto">("auto");
  const [sizeClass, setSizeClass] = useState<SizeClass>("expanded");
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const [colors, setColors] = useState<Record<string, string>>({});
  const [view, setView] = useState<PanelView>("elements");
  /** Zona vacía que se pulsó en la página: lo siguiente que se elija va ahí. */
  const filling = useRef<{ id: string; slot: string } | null>(null);
  const [tab, setTab] = useState<InspectorTab>("content");
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const [library, setLibrary] = useState<{ tab: LibraryTab; before?: string } | null>(null);
  const [finder, setFinder] = useState(false);
  const [help, setHelp] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  // En una pantalla estrecha los paneles van encima de la página: se empieza viéndola a ella.
  const [panels, setPanels] = useState(() => {
    return { sidebar: !narrow.matches, structure: matchMedia("(min-width: 1360px)").matches };
  });
  useEffect(() => {
    const fold = () => narrow.matches && setPanels({ sidebar: false, structure: false });
    narrow.addEventListener("change", fold);
    return () => narrow.removeEventListener("change", fold);
  }, []);
  const [widths, setWidths] = useState({ sidebar: 340, structure: 300 });
  const [theme, setTheme] = useState(() => localStorage.getItem("zuix-editor-theme") ?? "dark");
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("zuix-editor-theme", theme);
  }, [theme]);
  const [failure, setFailure] = useState("");

  const tell = useCallback((message: ToCanvas) => frame.current?.contentWindow?.postMessage(wrap(message), "*"), []);
  const show = useCallback((next: PanelView) => {
    setView(next);
    setPanels((p) => ({ structure: p.structure && !narrow.matches, sidebar: true }));
  }, []);

  useEffect(() => {
    let alive = true;
    let current: string | null = null;
    let seen = false;
    // Lo que se vuelve a elegir tras cargar la versión del agente, y lo que la persona eligió mientras tanto.
    let restoring: string | null = null;
    let picked: string | null = null;
    // Elegir con un clic deja el foco dentro del iframe y los atajos no llegarían aquí. El foco y el aviso vienen por
    // caminos distintos, en cualquier orden: se mira con los dos. Entrar con el tabulador no es elegir y se respeta.
    let selectedAt = Number.NEGATIVE_INFINITY;
    const reclaimFocus = () => {
      if (writing.current || document.activeElement !== frame.current || performance.now() - selectedAt > 1000) return;
      selectedAt = Number.NEGATIVE_INFINITY;
      // Con blur() no basta en WebKit: el teclado solo vuelve si el foco lo recibe un elemento de este documento.
      stage.current?.focus({ preventScroll: true });
    };
    const onChrome = (event: MessageEvent) => {
      const message = unwrap<FromCanvas>(event.data);
      if (!message) return;
      if (event.source === frame.current?.contentWindow) gesture.current(message);
      else if (event.source === preview.current?.contentWindow && message.t === "ready") gesture.current(message);
    };
    // En el turno siguiente: durante el propio blur, Chromium da el foco al elemento pero sigue mandando las teclas al iframe.
    const onBlur = () => setTimeout(reclaimFocus);
    window.addEventListener("blur", onBlur);
    connectCanvas(frame.current as HTMLIFrameElement, { origin: "null", zuix: catalog.zuix })
      .then((connection) => {
        if (!alive) return connection.close();
        canvas.current = connection;
        connection.on("changed", (change) => {
          setDoc({ ...change.document, ...meta.current });
          setHistory(change);
          const { reason } = change;
          setTimeline((t) =>
            reason === "load"
              ? opened(change.document)
              : reason === "undo" || reason === "redo"
                ? follow(t, change.document, reason)
                : record(t, { ...action.current, document: change.document }),
          );
          setWarnings(change.warnings);
          if (current && !findNode(change.document, current)) {
            current = null;
            setSelected(null);
            setView((v) => (v === "block" ? "elements" : v));
          }
          if (reason !== "load") session.current?.save({ ...change.document, ...meta.current });
        });
        connection.on("selected", ({ id }) => {
          const restored = restoring !== null && id === restoring;
          if (restored && picked) return;
          if (restoring !== null && !restored) picked = id;
          current = id;
          setSelected(id);
          // Volver a elegir lo mismo tras un cambio del agente no es un gesto: quien estaba arrastrando perdería el panel.
          if (restored) return;
          setView((v) => (id ? "block" : v === "block" ? "elements" : v));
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
            if (seen) announce.current();
            seen = true;
            const { title, lang, theme } = page.document;
            meta.current = { title, lang, theme };
            const { brand, theme: pageTheme, skin, tokens } = theme ?? {};
            await connection.request("theme", {
              ...(brand ? { brand } : {}),
              ...(pageTheme ? { theme: pageTheme } : {}),
              ...(skin ? { skin } : {}),
              ...(tokens ? { tokens } : {}),
            });
            await connection.request("load", { document: page.document });
            // Después de cargar: si la persona eligió otro bloque mientras tanto, es ese el que se conserva.
            const keep = current;
            if (keep && findNode(page.document, keep)) {
              restoring = keep;
              picked = null;
              await connection.request("select", { id: keep }).finally(() => {
                restoring = null;
              });
              if (picked) await connection.request("select", { id: picked });
              tell({ t: "place" });
            }
          },
        });
      })
      .catch((error: Error) => alive && setFailure(error.message));
    window.addEventListener("message", onChrome);
    const leave = (event: BeforeUnloadEvent) => session.current?.dirty && event.preventDefault();
    window.addEventListener("beforeunload", leave);
    return () => {
      alive = false;
      window.removeEventListener("beforeunload", leave);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("message", onChrome);
      session.current?.close();
      canvas.current?.close();
    };
  }, [tell]);
  // Qué hay elegido, para que el agente pueda preguntarlo (`zuix-editor selection`).
  useEffect(() => {
    void fetch("/api/state", { method: "PUT", body: JSON.stringify({ selected, sizeClass }) }).catch(() => {});
  }, [selected, sizeClass]);

  /** Pide un cambio al lienzo; si no lo admite (un bloque que no puede ir ahí), se dice por qué. */
  const send = useCallback<Send>(
    async (type, payload) => {
      const p = payload as { id?: string; node?: PageNode; props?: object; style?: object; sizeClass?: string; patch?: object };
      const node = p.node ?? (p.id ? findNode(doc, p.id) : null);
      // Un texto suelto se nombra por el bloque que lo lleva.
      const owner = node && isText(node) ? findNode(doc, locate(doc, node.id)?.parent ?? "") : node;
      if (LABELS[type])
        action.current = {
          label: `${owner ? titleOf(owner.type) : "Página"}: ${LABELS[type].toLowerCase()}`,
          ...(type === "update" || type === "adapt"
            ? { key: [type, p.id, p.sizeClass, Object.keys({ ...p.props, ...p.style, ...p.patch })].join(":") }
            : {}),
        };
      try {
        await canvas.current?.request(type, payload);
        return true;
      } catch (error) {
        toast({ intent: "danger", title: "No se puede hacer ese cambio", description: (error as Error).message });
        return false;
      }
    },
    [doc, toast],
  );
  const select = (id: string | null) => void canvas.current?.request("select", { id }).then(() => tell({ t: "place" }));
  /** Lleva la página hasta el bloque y lo elige. */
  const reveal = (id: string) => {
    select(id);
    tell({ t: "reveal", id });
  };

  const insertNode = async (node: PageNode, at: Location) => {
    const copy = withNewIds(node, nextId);
    if (!(await send("insert", { node: copy, at }))) return;
    reveal(copy.id);
  };
  const zoneOf = filling.current?.id === selected ? filling.current?.slot : undefined;
  const insert = (block: CatalogBlock, at: Location = insertionPoint(doc, selected, block, zoneOf)) => {
    const node = freshNode(block);
    filling.current = null;
    if (node) void insertNode(node, at);
  };
  const pickStarter = (node: ElementNode) => {
    const before = library?.before && locate(doc, library.before);
    // Una sección nueva va en el primer nivel: delante de la que se pidió, o al final.
    const top = library?.before ? pathTo(doc, library.before)?.[0] : undefined;
    const index = before && top ? doc.body.findIndex((n) => n.id === top) : doc.body.length;
    setLibrary(null);
    void insertNode(node, { parent: null, index });
  };
  const after = (id: string): Location | null => {
    const at = locate(doc, id);
    return at && { ...at, index: at.index + 1 };
  };
  const duplicate = (id: string) => {
    const node = findNode(doc, id);
    const at = after(id);
    if (node && at) void insertNode(node, at);
  };
  const copy = (id: string) => {
    clipboard.current = findNode(doc, id);
    if (clipboard.current) toast({ title: `${titleOf(clipboard.current.type)}: copiado` });
  };
  const paste = (id: string | null) => {
    const node = clipboard.current;
    const block = node && blockOf(node.type);
    if (node && block) void insertNode(node, insertionPoint(doc, id, block));
  };
  const setStyle = (id: string, style: NodeStyle) => {
    const node = findNode(doc, id);
    if (!node || isText(node)) return;
    const patch: Record<string, string | null> = Object.fromEntries(Object.keys(node.style ?? {}).map((key) => [key, null]));
    for (const [key, value] of Object.entries(style)) if (value) patch[key] = value;
    if (Object.keys(patch).length) void send("update", { id, style: patch });
  };
  const pasteStyle = (id: string) => {
    const from = clipboard.current;
    if (from && !isText(from)) setStyle(id, from.style ?? {});
  };
  const shift = (id: string, delta: 1 | -1) => {
    const at = locate(doc, id);
    if (at) void send("move", { id, at: { ...at, index: at.index + (delta > 0 ? 2 : -1) } });
  };
  // shortcut: el puente no cambia el ejemplo de un bloque; se inserta otro y se quita este (dos pasos al deshacer).
  const changePreset = async (preset: string) => {
    const node = selected && (findNode(doc, selected) as ElementNode | null);
    const at = selected && locate(doc, selected);
    if (!node || !at) return;
    const id = nextId();
    if ((await send("insert", { node: { ...node, id, preset }, at })) && (await send("remove", { id: node.id }))) select(id);
  };
  const changeMeta = (next: PageMeta) => {
    meta.current = next;
    const page = { ...doc, ...next };
    setDoc(page);
    session.current?.save(page);
    void canvas.current?.request("theme", {
      brand: next.theme?.brand ?? "dazlabs",
      theme: next.theme?.theme ?? "dark",
      skin: next.theme?.skin ?? null,
      tokens: { ...NO_COLOR, ...next.theme?.tokens },
    });
  };
  /** Vuelve a un paso del historial deshaciendo o rehaciendo hasta que la página coincide. */
  const jump = async (index: number) => {
    const target = timeline.steps[index]?.document;
    if (!target || index === timeline.index) return;
    try {
      for (let left = timeline.steps.length * 2; left > 0; left--) {
        const reply = await canvas.current?.request(index < timeline.index ? "undo" : "redo", {});
        if (reply?.type !== "changed" || same(reply.payload.document, target)) break;
      }
    } catch {
      // Ya no quedan pasos: el lienzo guarda los cien últimos.
    }
  };
  const changeSize = (value: SizeClass | "auto") => {
    setSize(value);
    void canvas.current?.request("viewport", { sizeClass: isSizeClass(value) ? value : null });
  };
  const copyHtml = async () => {
    await navigator.clipboard.writeText(toHTML(doc, { catalog }));
    toast({ intent: "success", title: "HTML copiado" });
  };
  /** Lo que hace falta para pedirle al agente un cambio en un bloque sin describir dónde está. */
  const copyReference = async (id: string) => {
    const label = flat(structure(doc.body)).find((n) => n.id === id)?.label ?? "";
    await navigator.clipboard.writeText(`${name}, bloque "${id}": ${label}`);
    toast({ intent: "success", title: "Referencia copiada", description: "Pégasela al agente y dile qué quieres cambiar." });
  };
  const togglePanels = () =>
    setPanels((p) => (p.sidebar || p.structure ? { sidebar: false, structure: false } : { sidebar: true, structure: !narrow.matches }));
  const toggleStructure = () => setPanels((p) => ({ sidebar: p.sidebar && !narrow.matches, structure: !p.structure }));

  // Lo que pasa en el lienzo. Por referencia: el oyente se pone una vez y siempre ve el estado de ahora.
  const gesture = useRef<(message: FromCanvas) => void>(() => {});
  gesture.current = (message) => {
    switch (message.t) {
      case "select":
        return select(message.id);
      case "move":
        return void send("move", { id: message.id, at: message.at }).then((moved) => moved && select(message.id));
      case "drop":
        if (message.at && dragged.current) insert(dragged.current, message.at);
        dragged.current = null;
        return;
      case "edit":
        writing.current = true;
        frame.current?.focus();
        return tell({ t: "edit" });
      case "edited":
        writing.current = false;
        if (message.text !== undefined) void send("update", { id: message.id, text: message.text });
        if (document.activeElement === frame.current) stage.current?.focus({ preventScroll: true });
        return;
      case "menu": {
        const box = frame.current?.getBoundingClientRect();
        select(message.id);
        return setMenu({ id: message.id, x: message.x + (box?.x ?? 0), y: message.y + (box?.y ?? 0) });
      }
      case "remove":
        return void send("remove", { id: message.id });
      case "duplicate":
        return duplicate(message.id);
      case "add":
        return setLibrary({ tab: "structures", before: message.before });
      case "templates":
        return setLibrary({ tab: "templates" });
      case "fill":
        filling.current = message.slot ? { id: message.id, slot: message.slot } : null;
        select(message.id);
        // Elegir abre sus ajustes; de un contenedor vacío lo que se quiere es llenarlo.
        return void setTimeout(() => show("elements"), 50);
      case "key":
        return void shortcut.current(message);
      case "colors":
        return setColors(message.values);
      case "ready":
        preview.current?.contentWindow?.postMessage(wrap({ t: "show", document: doc }), "*");
    }
  };

  /** Hace lo del atajo y dice si lo era. */
  const shortcut = useRef<(key: { key: string; ctrl: boolean; shift: boolean }) => boolean>(() => false);
  shortcut.current = ({ key: raw, ctrl, shift: shifted }) => {
    const key = raw.toLowerCase();
    const run = (fn: () => void) => {
      fn();
      return true;
    };
    if (!ctrl) {
      if (!selected) return false;
      if (key === "delete") return run(() => void send("remove", { id: selected }));
      if (key === "escape") return run(() => select(null));
      return false;
    }
    if ((key === "y" && !shifted) || (key === "z" && shifted)) return run(() => history.canRedo && void send("redo", {}));
    if (key === "z") return run(() => history.canUndo && void send("undo", {}));
    if (key === "s") return run(() => session.current?.flush());
    if (key === "e") return run(() => setFinder(true));
    if (key === "p") return run(togglePanels);
    if (key === "i" && !shifted) return run(toggleStructure);
    if (key === "h" && shifted) return run(() => show("history"));
    if (key === "y" && shifted) return run(() => show("page"));
    if (key === "l" && shifted) return run(() => setLibrary({ tab: "templates" }));
    if (key === "m" && shifted) {
      const at = SIZES.findIndex((s) => s.value === size);
      return run(() => changeSize((SIZES[(at + 1) % SIZES.length] as (typeof SIZES)[number]).value));
    }
    if (key === "v" && !shifted) return run(() => paste(selected));
    if (!selected) return false;
    if (key === "v") return run(() => pasteStyle(selected));
    if (key === "c" && !shifted) return run(() => copy(selected));
    if (key === "d") return run(() => duplicate(selected));
    return false;
  };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const ctrl = event.ctrlKey || event.metaKey;
      const writingHere = target.closest("input, textarea, [contenteditable]");
      if (event.defaultPrevented || target.closest("dialog")) return;
      // En un campo, los atajos de edición son del campo; los del editor (buscar, paneles) siguen valiendo.
      if (writingHere && (!ctrl || "zyxcva".includes(event.key.toLowerCase()))) return;
      // En un desplegable, Esc y Supr son suyos. Y copiar texto elegido con el ratón es copiar ese texto.
      if (!ctrl && target.closest('[role="combobox"], [popover]')) return;
      if (ctrl && event.key.toLowerCase() === "c" && String(getSelection())) return;
      if (shortcut.current({ key: event.key, ctrl, shift: event.shiftKey })) event.preventDefault();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const tree = structure(doc.body);
  const open = selected ? (pathTo(doc, selected) ?? []) : [];
  const expanded = idsOf(tree).filter((id) => !collapsed.includes(id) || open.slice(0, -1).includes(id));
  const within = open.map((id) => findNode(doc, id)?.type ?? "");
  const sizeLabel = SIZES.find((s) => s.value === sizeClass)?.label ?? sizeClass;
  const status = SYNC[sync.state];
  const node = selected ? findNode(doc, selected) : null;

  const menuFor = (id: string): MenuEntry[] => {
    const at = locate(doc, id);
    const target = findNode(doc, id);
    const parent = at?.parent ?? null;
    const siblings = at ? (parent === null ? doc.body : (structureOf(doc, parent, at.slot) ?? [])) : [];
    const styled = target && !isText(target) && target.style;
    return [
      { id: "edit", label: `Editar ${titleOf(target?.type ?? "").toLowerCase()}`, icon: "pencil", onSelect: () => show("block") },
      { type: "separator" },
      { id: "duplicate", label: "Duplicar", icon: "document-duplicate", shortcut: "Ctrl D", onSelect: () => duplicate(id) },
      { id: "copy", label: "Copiar", icon: "clipboard-document", shortcut: "Ctrl C", onSelect: () => copy(id) },
      { id: "paste", label: "Pegar", icon: "clipboard", shortcut: "Ctrl V", disabled: !clipboard.current, onSelect: () => paste(id) },
      {
        id: "paste-style",
        label: "Pegar estilo",
        icon: "paint-brush",
        shortcut: "Ctrl Shift V",
        disabled: !clipboard.current || isText(clipboard.current),
        onSelect: () => pasteStyle(id),
      },
      { id: "reference", label: "Copiar referencia para el agente", icon: "sparkles", onSelect: () => void copyReference(id) },
      { id: "reset-style", label: "Quitar el estilo", icon: "arrow-uturn-up-left", disabled: !styled, onSelect: () => setStyle(id, {}) },
      { type: "separator" },
      { id: "up", label: "Mover antes", icon: "arrow-up", disabled: !at?.index, onSelect: () => shift(id, -1) },
      {
        id: "down",
        label: "Mover después",
        icon: "arrow-down",
        disabled: !at || at.index >= siblings.length - 1,
        onSelect: () => shift(id, 1),
      },
      { id: "parent", label: "Elegir el contenedor", icon: "arrow-turn-left-up", disabled: !parent, onSelect: () => select(parent) },
      {
        id: "structure",
        label: "Estructura",
        icon: "square-3-stack-3d",
        shortcut: "Ctrl I",
        onSelect: () => setPanels((p) => ({ sidebar: p.sidebar && !narrow.matches, structure: true })),
      },
      { type: "separator" },
      { id: "remove", label: "Borrar", icon: "trash", shortcut: "Supr", danger: true, onSelect: () => void send("remove", { id }) },
    ];
  };

  const commands: { id: string; label: string; icon: IconName; shortcut?: string; onSelect: () => void }[] = [
    { id: "page", label: "Ajustes de la página", icon: "cog", shortcut: "Ctrl Shift Y", onSelect: () => show("page") },
    { id: "history", label: "Historial", icon: "clock", shortcut: "Ctrl Shift H", onSelect: () => show("history") },
    { id: "templates", label: "Plantillas", icon: "folder", shortcut: "Ctrl Shift L", onSelect: () => setLibrary({ tab: "templates" }) },
    { id: "copy-html", label: "Copiar HTML", icon: "code-bracket", onSelect: () => void copyHtml() },
    { id: "preview", label: "Vista previa", icon: "eye", onSelect: () => setPreviewing(true) },
    { id: "structure", label: "Estructura", icon: "square-3-stack-3d", shortcut: "Ctrl I", onSelect: toggleStructure },
    {
      id: "theme",
      label: theme === "dark" ? "Editor en claro" : "Editor en oscuro",
      icon: theme === "dark" ? "sun" : "moon",
      onSelect: () => setTheme(theme === "dark" ? "light" : "dark"),
    },
    { id: "help", label: "Atajos de teclado", icon: "command-line", onSelect: () => setHelp(true) },
  ];

  const icon = (label: string, name: IconName, onClick: () => void, more: { disabled?: boolean; pressed?: boolean } = {}) => (
    <IconButton
      variant="ghost"
      icon={name}
      label={label}
      title={label}
      disabled={more.disabled}
      active={more.pressed}
      aria-pressed={more.pressed}
      onClick={onClick}
    />
  );

  const railItem = (label: string, text: string, name: IconName, onClick: () => void, pressed?: boolean) => (
    <button type="button" aria-label={label} title={label} aria-pressed={pressed} onClick={onClick}>
      <Icon name={name} size={20} />
      {text}
    </button>
  );
  const onView = (next: PanelView) => panels.sidebar && view === next;

  return (
    <>
      <Shell
        className="ze-shell"
        surface="none"
        titlebar={
          <TitleBar
            className="ze-top"
            brand={
              <>
                <Menu
                  label="Menú del editor"
                  items={commands}
                  trigger={<IconButton variant="ghost" icon="bars-3" label="Menú del editor" title="Menú del editor" />}
                />
                <div className="ze-id">
                  <h1 className="ze-file">{name || "Editor de Zuix"}</h1>
                  <span className="ze-status" role="status" data-tone={status.tone}>
                    {status.label}
                  </span>
                </div>
              </>
            }
            actions={
              <>
                <div className="ze-group">
                  {icon("Deshacer", "arrow-uturn-up-left", () => void send("undo", {}), { disabled: !history.canUndo })}
                  {icon("Rehacer", "arrow-uturn-up-right", () => void send("redo", {}), { disabled: !history.canRedo })}
                </div>
                <div className="ze-group">
                  {icon("Buscar", "magnifying-glass", () => setFinder(true))}
                  {icon("Vista previa", "eye", () => setPreviewing(true))}
                  {icon("Estructura", "square-3-stack-3d", toggleStructure, { pressed: panels.structure })}
                </div>
                <Button variant="primary" onClick={() => void copyHtml()}>
                  Copiar HTML
                </Button>
              </>
            }
          >
            <SegmentedControl
              label="Tamaño de pantalla"
              value={size}
              onValueChange={changeSize}
              items={SIZES.map((s) => ({ ...s, ariaLabel: s.label, label: "" }))}
            />
          </TitleBar>
        }
        railBreakpoint={0}
        rail={
          <nav className="ze-rail" aria-label="Paneles">
            <div>
              {railItem("Añadir elementos", "Añadir", "plus", () => show("elements"), onView("elements"))}
              {railItem("Plantillas", "Plantillas", "folder", () => setLibrary({ tab: "templates" }))}
              {railItem("Ajustes de la página", "Página", "adjustments-horizontal", () => show("page"), onView("page"))}
              {railItem("Historial", "Historial", "clock", () => show("history"), onView("history"))}
            </div>
            <div>
              {railItem(
                theme === "dark" ? "Editor en claro" : "Editor en oscuro",
                theme === "dark" ? "Claro" : "Oscuro",
                theme === "dark" ? "sun" : "moon",
                () => setTheme(theme === "dark" ? "light" : "dark"),
              )}
              {railItem("Atajos de teclado", "Atajos", "command-line", () => setHelp(true))}
            </div>
          </nav>
        }
        sidebar={{
          label: "Panel del editor",
          open: panels.sidebar,
          width: widths.sidebar,
          onResize: (sidebar) => setWidths((w) => ({ ...w, sidebar })),
          minWidth: 300,
          maxWidth: 480,
          onOpenChange: (sidebar) => setPanels((p) => ({ ...p, sidebar })),
          content: (
            <SidePanel
              title={
                view === "block" && node ? `Editar ${titleOf(node.type).toLowerCase()}` : VIEW_TITLES[view === "block" ? "elements" : view]
              }
              actions={
                view === "elements" ? undefined : (
                  <IconButton
                    variant="ghost"
                    icon="squares-2x2"
                    label="Volver a los elementos"
                    title="Volver a los elementos"
                    onClick={() => show("elements")}
                  />
                )
              }
            >
              {view === "block" && node && selected ? (
                <Inspector
                  key={selected}
                  doc={doc}
                  id={selected}
                  tab={tab}
                  onTab={setTab}
                  sizeClass={sizeClass}
                  sizeLabel={sizeLabel}
                  colors={colors}
                  send={send}
                  nextId={nextId}
                  onPreset={changePreset}
                  onInsert={insertNode}
                />
              ) : view === "page" ? (
                <PageSettings
                  meta={{ title: doc.title, lang: doc.lang, theme: doc.theme }}
                  brandAccent={colors.accent}
                  onChange={changeMeta}
                  warnings={warnings}
                  onShow={reveal}
                />
              ) : view === "history" ? (
                <History timeline={timeline} onJump={(index) => void jump(index)} />
              ) : (
                <Elements
                  within={within}
                  onInsert={(block) => insert(block)}
                  onDrag={(block, x, y) => {
                    const box = frame.current?.getBoundingClientRect();
                    dragged.current = block;
                    tell({ t: "drag", type: block.type, x: x - (box?.x ?? 0), y: y - (box?.y ?? 0) });
                  }}
                  onDragEnd={(_block, drop) => {
                    if (!drop) dragged.current = null;
                    tell({ t: "drag-end", drop });
                  }}
                />
              )}
            </SidePanel>
          ),
        }}
        inspector={{
          label: "Estructura",
          open: panels.structure,
          width: widths.structure,
          onResize: (next) => setWidths((w) => ({ ...w, structure: next })),
          minWidth: 240,
          maxWidth: 420,
          onOpenChange: (next) => setPanels((p) => ({ ...p, structure: next })),
          content: (
            <SidePanel
              title="Estructura"
              actions={
                <>
                  {icon(
                    collapsed.length ? "Desplegar todo" : "Plegar todo",
                    collapsed.length ? "chevron-double-down" : "chevron-double-up",
                    () => setCollapsed(collapsed.length ? [] : idsOf(tree)),
                  )}
                  {icon("Cerrar la estructura", "x-mark", toggleStructure)}
                </>
              }
            >
              {tree.length ? (
                // biome-ignore lint/a11y/noStaticElementInteractions: el menú de cada fila; con teclado llega por la tecla de menú.
                <div
                  onContextMenu={(event: MouseEvent) => {
                    const row = (event.target as Element).closest<HTMLElement>("[role=treeitem]");
                    const id = row?.dataset.value;
                    if (!id) return;
                    event.preventDefault();
                    const box = row.getBoundingClientRect();
                    const byKey = event.clientX === 0 && event.clientY === 0;
                    select(id);
                    setMenu({ id, x: byKey ? box.x + 24 : event.clientX, y: byKey ? box.y + 24 : event.clientY });
                  }}
                >
                  <Tree
                    label="Estructura de la página"
                    nodes={tree}
                    selected={selected}
                    onSelect={reveal}
                    expanded={expanded}
                    onExpandedChange={(ids) => setCollapsed(idsOf(tree).filter((id) => !ids.includes(id)))}
                    draggable
                    onMove={(drop) => {
                      const at = dropLocation(doc, drop.target, drop.position);
                      if (at) void send("move", { id: drop.id, at });
                    }}
                  />
                </div>
              ) : (
                <EmptyState
                  size="sm"
                  icon="rectangle-stack"
                  title="La página está vacía"
                  description="Arrastra un elemento desde la izquierda."
                />
              )}
            </SidePanel>
          ),
        }}
      >
        <div className="ze-stage" ref={stage} tabIndex={-1}>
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
      </Shell>

      {menu ? (
        <Menu
          key={`${menu.id}-${menu.x}-${menu.y}`}
          open
          onOpenChange={(next) => next || setMenu(null)}
          label="Acciones del bloque"
          align="start"
          items={menuFor(menu.id)}
          trigger={
            <button
              type="button"
              className="ze-anchor"
              tabIndex={-1}
              aria-label="Acciones del bloque"
              style={{ translate: `${menu.x}px ${menu.y}px` }}
            />
          }
        />
      ) : null}
      <Library
        tab={library?.tab ?? null}
        onTab={(next) => setLibrary((l) => ({ ...l, tab: next }))}
        onClose={() => setLibrary(null)}
        onPick={pickStarter}
      />
      <CommandPalette
        open={finder}
        onOpenChange={setFinder}
        label="Buscar"
        placeholder="Busca un elemento, un bloque de la página o una acción"
        groups={[
          {
            heading: "Acciones",
            commands,
          },
          {
            heading: "En la página",
            commands: flat(tree).map((n) => ({ id: `n-${n.id}`, label: n.label, icon: n.icon, onSelect: () => reveal(n.id) })),
          },
          {
            heading: "Añadir",
            commands: palette("", within).flatMap((g) =>
              g.blocks.map((b) => ({
                id: `b-${b.type}`,
                label: titleOf(b.type),
                hint: g.label,
                icon: iconOf(b.type),
                keywords: [b.type],
                onSelect: () => insert(b),
              })),
            ),
          },
        ]}
      />
      <Modal open={help} onOpenChange={setHelp} title="Atajos de teclado" description="En Mac, con Cmd en lugar de Ctrl." size="sm">
        <dl className="ze-shortcuts">
          {SHORTCUTS.map(([keys, what]) => (
            <div key={keys}>
              <dt>{what}</dt>
              <dd>
                <Kbd keys={keys} />
              </dd>
            </div>
          ))}
        </dl>
      </Modal>
      {previewing ? (
        <dialog
          className="ze-preview"
          aria-label="Vista previa"
          ref={(dialog) => {
            if (dialog && !dialog.open) dialog.showModal();
          }}
          onClose={() => setPreviewing(false)}
        >
          <div className="ze-preview__bar">
            <span className="ze-file">Vista previa</span>
            <SegmentedControl
              label="Tamaño de pantalla"
              value={size}
              onValueChange={changeSize}
              items={SIZES.map((s) => ({ ...s, ariaLabel: s.label, label: "" }))}
            />
            <Button variant="primary" autoFocus icon="pencil" onClick={() => setPreviewing(false)}>
              Volver a editar
            </Button>
          </div>
          <iframe
            ref={preview}
            title="Vista previa de la página"
            src="/canvas.html?preview"
            sandbox="allow-scripts"
            style={{ inlineSize: isSizeClass(size) ? SIZE_CLASS_PREVIEW[size] : "100%" }}
          />
        </dialog>
      ) : null}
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
    </>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <LocaleProvider locale="es">
    <ToastProvider>
      <Editor />
    </ToastProvider>
  </LocaleProvider>,
);
