// Lo que el editor dibuja sobre la página: contornos con sus asas, la línea de soltar, los huecos vacíos y la zona de
// añadir del final. Solo mira el documento y avisa de los gestos; quien cambia la página es el editor.
import { iconElement } from "@zuccadev-labs/zuix-zicon/dom";
import { closeDrawers, setPanelOpen } from "@zuccadev-labs/zuix-zout/dom";
import {
  type Canvas,
  CHILDREN,
  isText,
  findNode,
  locate,
  nodeIdAt,
  pathTo,
  slotOf,
  slotsOf,
  visibleNodes,
} from "@zuccadev-labs/zuix-zui/editor";
import { type FromCanvas, showBrand, type ToCanvas, unwrap, wrap } from "./chrome-messages";
import { blockOf, type Box, catalog, type Drop, dropTarget, staysPut, titleOf } from "./model";

const THRESHOLD = 6;
const COLOR_TOKENS = [
  ...new Set(["canvas", "accent", ...(catalog.style.color?.tokens ?? []), ...(catalog.style.background?.tokens ?? [])]),
];

/** Donde van los bloques de un contenedor que además lleva título, etiqueta, cinta u otras zonas. */
const BODY = [
  ".z-accordion__body",
  ".z-collapsible__content",
  ".z-fieldset__body",
  ".z-field__body",
  ".z-card-banner__card",
  ".z-modal__body",
  ".z-drawer__body",
  ".z-popover__body",
  ".z-popover:not([data-arrow])",
  ".z-hovercard",
  ".z-folder-card__body",
  ".z-searchview__results",
  ".z-floatpanel__body",
  ".z-backdrop__content",
  ".z-wallpaper__content",
  ".z-shell__content",
  ".z-sidebar__sections",
  ".z-sidebar__body",
  ".z-rail__items",
  ".z-titlebar__center",
  ".z-sidepanel__body",
  ".z-pane__body",
  ".z-page__body",
  ".z-dashboard-layout__content",
  ".z-settings-layout__content",
  ".z-docs-layout__article",
  ".z-auth-layout__body",
  ".z-profile-layout__content",
  ".z-kanban-layout__board",
  ".z-chat-layout__main",
].join();
/** Zonas obligatorias, que se pintan aunque estén vacías. */
const ZONES = { ".z-mail-layout__list": "list", ".z-mail-layout__reader": "reader", ".z-profile-layout__header": "header" };
/** La parte de un bloque que cumple el selector, sin mirar en los que lleva dentro. */
const partOf = (el: Element, selector: string) =>
  [...el.querySelectorAll<HTMLElement>(selector)].find((part) => part.closest("[data-z-node]") === el);

type BoxKind = "hover" | "select";
/** Aire entre un bloque y su barra, y entre la barra y el borde de la página. */
const GAP = 6;

/** Abre el cajón del Shell que tapa un elemento. El foco se queda donde esté: en el panel, casi siempre. */
export function openDrawerOf(el: Element | null): void {
  const side = el?.closest<HTMLElement>(".z-shell__side, .z-shell__inspector");
  const shell = side?.closest<HTMLElement>(".z-shell");
  if (!side || !shell) return;
  side.focus = () => {};
  setPanelOpen(shell, side.matches(".z-shell__side") ? "sidebar" : "inspector", true);
}

const LAYER =
  ".z-modal, .z-drawer, .z-popover[popover], .z-hovercard, .z-toggletip[popover], .z-menu[popover]:not(.z-menu .z-menu), dialog.z-palette, .z-searchview__view, .z-floatpanel";
/** Los bloques que llevan dentro algo que se abre. Un campo de fecha también abre un panel, pero no se edita en él. */
const OPENS = new Set([
  "Modal",
  "Drawer",
  "Popover",
  "Popconfirm",
  "HoverCard",
  "Toggletip",
  "ContextMenu",
  "Menu",
  "SplitButton",
  "FabMenu",
  "AccountMenu",
  "CommandPalette",
  "SearchView",
  "FloatingPanel",
]);
/** Despliega en su sitio lo que abre el bloque elegido, o el bloque en el que está, y recoge lo demás. */
export function openLayersOf(canvas: Canvas, container: HTMLElement): void {
  const path = (canvas.selected && pathTo(canvas.document, canvas.selected)) || [];
  const open = new Set(path);
  for (const layer of container.querySelectorAll<HTMLElement>(LAYER)) {
    const id = nodeIdAt(layer) ?? "";
    const node = findNode(canvas.document, id);
    const shown = Boolean(open.has(id) && node && !isText(node) && OPENS.has(node.type));
    layer.toggleAttribute("data-ze-open", shown);
    // Con `open` y sin `showModal()` se ve, y el resto de la página sigue viva.
    if (layer.localName === "dialog") layer.toggleAttribute("open", shown);
  }
}

export function createChrome(canvas: Canvas, container: HTMLElement): void {
  const origin = new URL(location.href).origin;
  const say = (message: FromCanvas) => window.parent.postMessage(wrap(message), origin);
  const elementOf = (id: string) => container.querySelector<HTMLElement>(`[data-z-node="${CSS.escape(id)}"]`);
  const nodeAt = nodeIdAt;
  const boxOf = (id: string | null): Box | null => {
    const r = (id === null ? container : elementOf(id))?.getBoundingClientRect();
    return r && r.width + r.height > 0 ? { x: r.x, y: r.y, width: r.width, height: r.height } : null;
  };
  /** Zona del bloque `id` en la que está `target`: la de su cuerpo o la de los bloques que comparten esa parte con él. */
  const slotAt = (target: Element | null, id: string | null): string | undefined => {
    const root = id ? elementOf(id) : null;
    if (!root?.contains(target)) return undefined;
    for (let at = target; at && at !== root; at = at.parentElement) {
      const zone = Object.entries(ZONES).find(([selector]) => at?.matches(selector));
      if (zone) return zone[1];
      if (at.matches(BODY)) return CHILDREN;
      const slots = new Set(
        [...at.querySelectorAll("[data-z-node]")].flatMap((el) => {
          const place = locate(canvas.document, nodeAt(el) ?? "");
          return place?.parent === id ? [place.slot] : [];
        }),
      );
      if (slots.size) return slots.size === 1 ? [...slots][0] : undefined;
    }
    return undefined;
  };
  // ── Capa de contornos ──
  const layer = document.createElement("div");
  layer.className = "ze-layer";
  layer.dir = "ltr";
  // Las asas son del puntero. Con teclado, lo mismo está en el panel, en el menú del bloque y en la estructura.
  layer.setAttribute("aria-hidden", "true");
  const handle = (icon: string, title: string, act: string) => {
    const button = document.createElement("button");
    button.type = "button";
    button.tabIndex = -1;
    button.title = title;
    button.dataset.act = act;
    const svg = iconElement(icon as never, { size: 16 });
    if (svg) button.append(svg);
    return button;
  };
  const makeBox = (kind: BoxKind) => {
    const box = document.createElement("div");
    box.className = "ze-box";
    box.dataset.kind = kind;
    layer.append(box);
    return box;
  };
  const boxes: Record<BoxKind, HTMLElement> = { hover: makeBox("hover"), select: makeBox("select") };
  // Una sola barra, la del bloque elegido: dos se montarían una sobre otra en cuanto un bloque llena su contenedor.
  const bar = document.createElement("div");
  bar.className = "ze-bar";
  const barName = document.createElement("span");
  barName.className = "ze-bar__name";
  const addBefore = handle("plus", "Añadir una sección delante", "add");
  const toParent = handle("arrow-turn-left-up", "Elegir el contenedor", "parent");
  bar.append(
    barName,
    toParent,
    handle("hand", "Arrastrar", "drag"),
    addBefore,
    handle("document-duplicate", "Duplicar", "duplicate"),
    handle("trash", "Borrar", "remove"),
    handle("ellipsis-horizontal", "Más acciones", "menu"),
  );
  const tag = document.createElement("span");
  tag.className = "ze-tag";
  layer.append(tag, bar);
  const line = document.createElement("div");
  line.className = "ze-line";
  line.hidden = true;
  layer.append(line);
  document.body.append(layer);

  let hovered: string | null = null;
  let editing: { el: HTMLElement; id: string; before: string } | null = null;
  let waiting: { el: HTMLElement; id: string } | null = null;
  let frame = 0;

  const place = () => {
    frame = 0;
    openLayersOf(canvas, container);
    const busy = Boolean(drag?.moved || palette || editing);
    const targets: Record<BoxKind, string | null> = {
      select: editing ? null : canvas.selected,
      hover: busy || hovered === canvas.selected ? null : hovered,
    };
    const rects = {} as Record<BoxKind, Box | null>;
    for (const kind of Object.keys(boxes) as BoxKind[]) {
      const id = targets[kind];
      const r = id && findNode(canvas.document, id) ? boxOf(id) : null;
      rects[kind] = r;
      boxes[kind].hidden = !r;
      if (!r) continue;
      boxes[kind].style.translate = `${r.x}px ${r.y}px`;
      boxes[kind].style.width = `${r.width}px`;
      boxes[kind].style.height = `${r.height}px`;
    }

    const own = rects.select;
    // Con su bloque fuera de la vista, la barra taparía a otro.
    const seen = own && own.y < innerHeight && own.y + own.height > 0 && own.x < innerWidth && own.x + own.width > 0;
    bar.hidden = !seen || busy;
    let at = { x: 0, y: 0, width: 0, height: 0 };
    if (own && !bar.hidden) {
      const id = canvas.selected as string;
      const type = findNode(canvas.document, id)?.type ?? "";
      barName.textContent = titleOf(type);
      addBefore.hidden = !blockOf(type)?.layout;
      toParent.hidden = (pathTo(canvas.document, id)?.length ?? 1) < 2;
      const { offsetWidth: width, offsetHeight: height } = bar;
      const above = own.y - height - GAP;
      const below = own.y + own.height + GAP;
      // Encima; si no cabe, debajo; y si el bloque llena la pantalla, dentro y siempre a la vista.
      const y = above >= GAP ? above : below + height + GAP <= innerHeight ? below : Math.max(own.y, 0) + GAP;
      at = { x: Math.max(GAP, Math.min(own.x, innerWidth - width - GAP)), y: Math.min(y, innerHeight - height - GAP), width, height };
      bar.style.translate = `${at.x}px ${at.y}px`;
    }

    const over = rects.hover;
    tag.hidden = !over;
    if (over && targets.hover) {
      tag.textContent = titleOf(findNode(canvas.document, targets.hover)?.type ?? "");
      const y = Math.max(over.y - tag.offsetHeight, 0);
      // El nombre cede el sitio a la barra.
      tag.hidden =
        !bar.hidden &&
        over.x < at.x + at.width + GAP &&
        over.x + tag.offsetWidth + GAP > at.x &&
        y < at.y + at.height + GAP &&
        y + 24 > at.y;
      tag.style.translate = `${over.x}px ${y}px`;
    }
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(place);
  };

  /** Marca los contenedores vacíos para que se vean y se pueda soltar en ellos. */
  const markEmpty = () => {
    // Un contenedor con todo oculto se ve vacío.
    const shown = { ...canvas.document, body: visibleNodes(canvas.document.body) };
    for (const el of container.querySelectorAll<HTMLElement>("[data-z-node]")) {
      const node = findNode(shown, nodeAt(el) ?? "");
      const rule = node && !isText(node) ? blockOf(node.type)?.children : undefined;
      // Una sección lleva su título en un hueco y lo que se llena es su cuerpo.
      const body = partOf(el, BODY) ?? (el.matches(".z-tabs__panel") ? el : null);
      const filled = body && node ? slotOf(node).length > 0 : Boolean(node && slotsOf(node).some(([, kids]) => kids.length));
      (body ?? el).toggleAttribute(
        "data-ze-empty",
        Boolean(node && rule?.accepts?.includes("flow") && !filled && !el.matches(".z-stepper__step, .z-profile-editor")),
      );
      for (const [selector, slot] of Object.entries(ZONES))
        if (node && !isText(node)) partOf(el, selector)?.toggleAttribute("data-ze-empty", !slotOf(node, slot).length);
    }
    const image = container.querySelectorAll<HTMLImageElement>("img[data-z-node]");
    for (const el of image) el.toggleAttribute("data-ze-empty", !el.getAttribute("src"));
    document.documentElement.toggleAttribute("data-ze-blank", !shown.body.length);
    schedule();
  };

  // ── Zona de añadir ──
  const add = document.createElement("section");
  add.className = "ze-add";
  add.setAttribute("aria-label", "Añadir a la página");
  const addButton = (icon: string, label: string, message: FromCanvas) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "ze-add__button";
    const svg = iconElement(icon as never, { size: 20 });
    if (svg) button.append(svg);
    button.append(label);
    button.addEventListener("click", () => say(message));
    return button;
  };
  const actions = document.createElement("div");
  actions.className = "ze-add__actions";
  actions.append(addButton("plus", "Añadir una sección", { t: "add" }), addButton("folder", "Usar una plantilla", { t: "templates" }));
  const hint = document.createElement("p");
  hint.textContent = "También puedes arrastrar un bloque hasta aquí";
  add.append(actions, hint);
  container.after(add);

  // ── Arrastrar ──
  let drag: { id: string; x: number; y: number; moved: boolean } | null = null;
  let palette: string | null = null;
  let drop: Drop | null = null;
  let point = { x: 0, y: 0 };
  let scrolling = 0;
  let swallow = false;

  const showDrop = () => {
    const type = drag ? findNode(canvas.document, drag.id)?.type : palette;
    const block = type ? blockOf(type) : undefined;
    const target = document.elementFromPoint(point.x, point.y);
    const over = nodeAt(target);
    const inside = point.x >= 0 && point.y >= 0 && point.x <= innerWidth && point.y <= innerHeight;
    drop =
      block && inside
        ? dropTarget(canvas.document, {
            over,
            slot: slotAt(target, over),
            block,
            x: point.x,
            y: point.y,
            moving: drag?.id,
            rtl: getComputedStyle(container).direction === "rtl",
            boxOf,
          })
        : null;
    for (const el of container.querySelectorAll("[data-ze-into]")) el.removeAttribute("data-ze-into");
    if (drop?.parent) elementOf(drop.parent)?.setAttribute("data-ze-into", "");
    line.hidden = !drop;
    if (drop) {
      line.style.translate = `${drop.line.x}px ${drop.line.y}px`;
      line.style.width = `${drop.line.width}px`;
      line.style.height = `${drop.line.height}px`;
    }
  };
  /** Cerca del borde de arriba o de abajo, la página avanza mientras dura el arrastre. */
  const autoscroll = () => {
    scrolling = 0;
    if (!drag?.moved && !palette) return;
    const inside = point.y >= 0 && point.y <= innerHeight && point.x >= 0 && point.x <= innerWidth;
    const step = !inside ? 0 : point.y < 48 ? -12 : point.y > innerHeight - 48 ? 12 : 0;
    if (step) {
      scrollBy({ top: step, behavior: "instant" });
      showDrop();
    }
    scrolling = requestAnimationFrame(autoscroll);
  };
  const dragTo = (x: number, y: number) => {
    point = { x, y };
    document.documentElement.setAttribute("data-ze-dragging", "");
    showDrop();
    schedule();
    if (!scrolling) scrolling = requestAnimationFrame(autoscroll);
  };
  const endDrag = (): Drop | null => {
    const result = drop;
    if (drag) elementOf(drag.id)?.removeAttribute("data-ze-moving");
    drag = null;
    palette = null;
    drop = null;
    line.hidden = true;
    for (const el of container.querySelectorAll("[data-ze-into]")) el.removeAttribute("data-ze-into");
    document.documentElement.removeAttribute("data-ze-dragging");
    schedule();
    return result;
  };

  // ── Escribir sobre la página ──
  /** El texto bajo el puntero, si su elemento solo tiene ese texto. */
  const textAt = (target: EventTarget | null) => {
    const el = target as HTMLElement | null;
    const node = findNode(canvas.document, nodeAt(el) ?? "");
    if (!el?.childNodes.length || !node || [...el.childNodes].some((n) => n.nodeType !== Node.TEXT_NODE)) return null;
    const text = slotsOf(node)
      .flatMap(([, kids]) => kids)
      .find((kid) => isText(kid) && kid.text === el.textContent);
    return text ? { el, id: text.id } : null;
  };
  const finish = (save: boolean) => {
    if (!editing) return;
    const { el, id, before } = editing;
    editing = null;
    const text = (el.textContent ?? "").replace(/\s+/g, " ").trim();
    el.removeAttribute("contenteditable");
    const changed = save && text !== "" && text !== before;
    if (!changed) el.textContent = before;
    say({ t: "edited", id, ...(changed ? { text } : {}) });
    schedule();
  };
  const startEditing = () => {
    if (!waiting?.el.isConnected) return;
    const { el, id } = waiting;
    waiting = null;
    editing = { el, id, before: el.textContent ?? "" };
    el.setAttribute("contenteditable", "plaintext-only");
    // Firefox antiguo no conoce ese valor: ahí se pega como texto igual (ver `paste`).
    if (el.contentEditable !== "plaintext-only") el.setAttribute("contenteditable", "true");
    el.focus();
    getSelection()?.selectAllChildren(el);
    el.addEventListener("blur", () => finish(true), { once: true });
    schedule();
  };

  // ── Eventos ── En captura y sobre la ventana: van antes que los del conector y los de los propios bloques.
  const on = <K extends keyof WindowEventMap>(type: K, fn: (event: WindowEventMap[K]) => void) =>
    window.addEventListener(type, fn, { capture: true });

  let pressed: { id: string; el: Element } | null = null;
  on("pointerdown", (event) => {
    swallow = false;
    pressed = null;
    const target = event.target as Element;
    if (event.button !== 0 || editing?.el.contains(target)) return;
    if (bar.contains(target)) {
      event.preventDefault();
      if (target.closest('[data-act="drag"]') && canvas.selected)
        drag = { id: canvas.selected, x: event.clientX, y: event.clientY, moved: false };
      return;
    }
    const id = container.contains(target) ? nodeAt(target) : null;
    if (id) pressed = { id, el: target };
    // Con el dedo se desplaza la página: ahí se arrastra desde el asa. Las piezas de un diseño adaptable van por áreas.
    if (event.pointerType !== "mouse" || target.closest(".z-adaptive__grid")) return;
    if (id) drag = { id, x: event.clientX, y: event.clientY, moved: false };
  });
  on("pointermove", (event) => {
    if (drag) {
      if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > THRESHOLD) {
        drag.moved = true;
        document.body.setPointerCapture(event.pointerId);
        elementOf(drag.id)?.setAttribute("data-ze-moving", "");
      }
      if (drag.moved) dragTo(event.clientX, event.clientY);
      return;
    }
    if (palette || layer.contains(event.target as Node)) return;
    hovered = container.contains(event.target as Node) ? nodeAt(event.target) : null;
    schedule();
  });
  on("pointerup", () => {
    if (!drag?.moved) {
      drag = null;
      // La página se pintó entre pulsar y soltar (guardó el agente): el clic caería en el fondo y quitaría la selección.
      if (pressed && !pressed.el.isConnected && findNode(canvas.document, pressed.id)) {
        swallow = true;
        say({ t: "select", id: pressed.id });
      }
      return;
    }
    swallow = true;
    const { id } = drag;
    const result = endDrag();
    if (result && !staysPut(canvas.document, id, result.at)) say({ t: "move", id, at: result.at });
  });
  on("pointercancel", () => void (drag && endDrag()));
  on("click", (event) => {
    const target = event.target as HTMLElement;
    const act = target.closest<HTMLElement>("[data-act]");
    if (swallow || editing?.el.contains(target)) {
      swallow = false;
      event.preventDefault();
      event.stopImmediatePropagation();
    } else if (act && canvas.selected) {
      const id = canvas.selected;
      const parent = pathTo(canvas.document, id)?.at(-2);
      const r = act.getBoundingClientRect();
      const messages: Record<string, FromCanvas | undefined> = {
        parent: parent ? { t: "select", id: parent } : undefined,
        add: { t: "add", before: id },
        duplicate: { t: "duplicate", id },
        remove: { t: "remove", id },
        menu: { t: "menu", id, x: r.x, y: r.bottom + 4 },
      };
      const message = messages[act.dataset.act ?? ""];
      if (message) say(message);
    } else if (target.hasAttribute("data-ze-empty") && target.tagName !== "IMG") {
      const id = nodeAt(target);
      const slot = slotAt(target, id);
      if (id) say({ t: "fill", id, ...(slot && slot !== CHILDREN ? { slot } : {}) });
    }
    schedule();
  });
  on("dblclick", (event) => {
    if (editing) return;
    waiting = textAt(event.target);
    if (!waiting) return;
    event.preventDefault();
    say({ t: "edit", id: waiting.id });
  });
  on("contextmenu", (event) => {
    if (editing) return;
    const id = container.contains(event.target as Node) ? nodeAt(event.target) : null;
    if (!id) return;
    event.preventDefault();
    say({ t: "menu", id, x: event.clientX, y: event.clientY });
  });
  // El navegador arrastraría por su cuenta los enlaces y las imágenes, y seleccionaría el texto.
  on("dragstart", (event) => event.preventDefault());
  on("selectstart" as keyof WindowEventMap, (event) => {
    if (!editing) event.preventDefault();
  });
  on("paste" as keyof WindowEventMap, (event) => {
    if (!editing) return;
    event.preventDefault();
    document.execCommand("insertText", false, (event as ClipboardEvent).clipboardData?.getData("text/plain").replace(/\s+/g, " ") ?? "");
  });
  on("keydown", (event) => {
    if (editing) {
      event.stopImmediatePropagation();
      if (event.key === "Enter" || event.key === "Escape") {
        event.preventDefault();
        finish(event.key === "Enter");
      } else if (event.key === " " && editing.el.closest("button, summary")) {
        // En un botón, el espacio lo pulsaría en vez de escribirse.
        event.preventDefault();
        document.execCommand("insertText", false, " ");
      }
      return;
    }
    if (event.key === "Escape" && drag) return void endDrag();
    const ctrl = event.ctrlKey || event.metaKey;
    if (!ctrl && event.key !== "Delete" && event.key !== "Escape") return;
    if (ctrl && ["Control", "Meta"].includes(event.key)) return;
    event.preventDefault();
    say({ t: "key", key: event.key, ctrl, shift: event.shiftKey });
  });
  on("keyup", (event) => {
    if (editing) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  });
  on("scroll", schedule);
  on("resize", schedule);
  on("pointerout", (event) => {
    if (event.relatedTarget) return;
    hovered = null;
    schedule();
  });
  on("message", (event) => {
    if (event.source !== window.parent || event.origin !== origin) return;
    const message = unwrap<ToCanvas>(event.data);
    if (message?.t === "drag") {
      palette = message.type;
      dragTo(message.x, message.y);
    } else if (message?.t === "drag-end") {
      const result = endDrag();
      if (message.drop) say({ t: "drop", at: result?.at ?? null });
    } else if (message?.t === "edit") startEditing();
    else if (message?.t === "place") schedule();
    else if (message?.t === "brand") {
      showBrand(message.css);
      colors();
      schedule();
    } else if (message?.t === "reveal") {
      const el = elementOf(message.id);
      const shell = el?.closest<HTMLElement>(".z-shell");
      if (el?.closest(".z-shell__side, .z-shell__inspector")) openDrawerOf(el);
      else if (shell) closeDrawers(shell);
      el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  });

  // Cada cambio vuelve a pintar la página entera. Si pilla escribiendo, lo escrito no se pierde.
  new MutationObserver(() => {
    if (editing && !editing.el.isConnected) finish(true);
    markEmpty();
  }).observe(container, { childList: true });
  new ResizeObserver(schedule).observe(container);
  // Los colores de la página, para que las muestras del panel sean las suyas y no las del editor.
  const colors = () => {
    const style = getComputedStyle(document.documentElement);
    say({ t: "colors", values: Object.fromEntries(COLOR_TOKENS.map((name) => [name, style.getPropertyValue(`--z-${name}`).trim()])) });
  };
  new MutationObserver(colors).observe(document.documentElement, { attributeFilter: ["data-theme", "data-brand", "style"] });
  colors();
  markEmpty();
}
