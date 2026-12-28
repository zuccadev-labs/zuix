// Lo que el editor dibuja sobre la página: contornos con sus asas, la línea de soltar, los huecos vacíos y la zona de
// añadir del final. Solo mira el documento y avisa de los gestos; quien cambia la página es el editor.
import { iconElement } from "@zuccadev-labs/zuix-zicon/dom";
import { type Canvas, isText, findNode, pathTo, slotsOf } from "@zuccadev-labs/zuix-zui/editor";
import { type FromCanvas, type ToCanvas, unwrap, wrap } from "./chrome-messages";
import { blockOf, type Box, catalog, type Drop, dropTarget, staysPut, titleOf } from "./model";

const THRESHOLD = 6;
const COLOR_TOKENS = [...new Set(["canvas", ...(catalog.style.color?.tokens ?? []), ...(catalog.style.background?.tokens ?? [])])];

type BoxKind = "parent" | "hover" | "select";

export function createChrome(canvas: Canvas, container: HTMLElement): void {
  const origin = new URL(location.href).origin;
  const say = (message: FromCanvas) => window.parent.postMessage(wrap(message), origin);
  const elementOf = (id: string) => container.querySelector<HTMLElement>(`[data-z-node="${CSS.escape(id)}"]`);
  const nodeAt = (target: EventTarget | null) =>
    (target as Element | null)?.closest?.("[data-z-node]")?.getAttribute("data-z-node") ?? null;
  const boxOf = (id: string | null): Box | null => {
    const r = (id === null ? container : elementOf(id))?.getBoundingClientRect();
    return r && r.width + r.height > 0 ? { x: r.x, y: r.y, width: r.width, height: r.height } : null;
  };
  const layoutOf = (id: string | null): string | null =>
    (id &&
      pathTo(canvas.document, id)
        ?.reverse()
        .find((step) => blockOf(findNode(canvas.document, step)?.type ?? "")?.layout)) ||
    null;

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
    const name = document.createElement("span");
    name.className = "ze-box__name";
    const bar = document.createElement("div");
    bar.className = "ze-box__bar";
    bar.append(
      handle("plus", "Añadir una sección delante", "add"),
      handle("hand", "Arrastrar", "drag"),
      handle("x-mark", "Borrar", "remove"),
    );
    box.append(name, bar);
    layer.append(box);
    return { box, name, id: null as string | null };
  };
  const boxes = { parent: makeBox("parent"), hover: makeBox("hover"), select: makeBox("select") };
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
    const busy = drag?.moved || palette || editing;
    const parent = layoutOf(hovered);
    const targets: Record<BoxKind, string | null> = {
      select: editing ? null : canvas.selected,
      hover: busy || hovered === canvas.selected ? null : hovered,
      parent: busy || parent === hovered || parent === canvas.selected ? null : parent,
    };
    for (const kind of Object.keys(boxes) as BoxKind[]) {
      const b = boxes[kind];
      const id = targets[kind];
      const node = id ? findNode(canvas.document, id) : null;
      const r = node && id ? boxOf(id) : null;
      b.box.hidden = !r;
      b.id = r ? id : null;
      if (!r || !node) continue;
      b.name.textContent = titleOf(node.type);
      b.box.dataset.layout = String(Boolean(blockOf(node.type)?.layout));
      // Pegado al borde de arriba no hay sitio para las asas encima: van por dentro.
      b.box.dataset.flush = String(r.y < 24);
      b.box.style.translate = `${r.x}px ${r.y}px`;
      b.box.style.width = `${r.width}px`;
      b.box.style.height = `${r.height}px`;
    }
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(place);
  };

  /** Marca los contenedores vacíos para que se vean y se pueda soltar en ellos. */
  const markEmpty = () => {
    for (const el of container.querySelectorAll<HTMLElement>("[data-z-node]")) {
      const node = findNode(canvas.document, nodeAt(el) ?? "");
      const rule = node && !isText(node) ? blockOf(node.type)?.children : undefined;
      const empty = Boolean(node && rule?.accepts?.includes("flow") && !slotsOf(node).some(([, kids]) => kids.length));
      el.toggleAttribute("data-ze-empty", empty);
    }
    const image = container.querySelectorAll<HTMLImageElement>("img[data-z-node]");
    for (const el of image) el.toggleAttribute("data-ze-empty", !el.getAttribute("src"));
    document.documentElement.toggleAttribute("data-ze-blank", !canvas.document.body.length);
    schedule();
  };

  // ── Zona de añadir ──
  const add = document.createElement("section");
  add.className = "ze-add";
  add.setAttribute("aria-label", "Añadir a la página");
  const addButton = (icon: string, label: string, message: FromCanvas) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "z-btn z-btn--icon z-btn--secondary";
    button.dataset.size = "md";
    button.setAttribute("aria-label", label);
    button.title = label;
    const svg = iconElement(icon as never, { size: 20 });
    if (svg) button.append(svg);
    button.addEventListener("click", () => say(message));
    return button;
  };
  const actions = document.createElement("div");
  actions.className = "ze-add__actions";
  actions.append(addButton("plus", "Añadir una sección", { t: "add" }), addButton("folder", "Usar una plantilla", { t: "templates" }));
  const hint = document.createElement("p");
  hint.textContent = "Arrastra un bloque aquí";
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
    const inside = point.x >= 0 && point.y >= 0 && point.x <= innerWidth && point.y <= innerHeight;
    drop =
      block && inside
        ? dropTarget(canvas.document, {
            over: nodeAt(document.elementFromPoint(point.x, point.y)),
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

  on("pointerdown", (event) => {
    swallow = false;
    const target = event.target as Element;
    if (event.button !== 0 || editing?.el.contains(target)) return;
    const bar = target.closest<HTMLElement>("[data-act]");
    if (bar) {
      const box = Object.values(boxes).find((b) => b.box.contains(bar));
      if (!box?.id) return;
      event.preventDefault();
      if (bar.dataset.act === "drag") drag = { id: box.id, x: event.clientX, y: event.clientY, moved: false };
      return;
    }
    // Con el dedo se desplaza la página: ahí se arrastra desde el asa. Las piezas de un diseño adaptable van por áreas.
    if (event.pointerType !== "mouse" || target.closest(".z-adaptive__grid")) return;
    const id = container.contains(target) ? nodeAt(target) : null;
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
    } else if (act) {
      const id = Object.values(boxes).find((b) => b.box.contains(act))?.id;
      if (id)
        say(act.dataset.act === "drag" ? { t: "select", id } : act.dataset.act === "add" ? { t: "add", before: id } : { t: "remove", id });
    } else if (target.hasAttribute("data-ze-empty") && target.tagName !== "IMG") {
      const id = nodeAt(target);
      if (id) say({ t: "fill", id });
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
    else if (message?.t === "reveal") elementOf(message.id)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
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
