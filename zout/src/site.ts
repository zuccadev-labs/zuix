// Navegación de sitio: NavigationMenu, Navbar y SkipLink. Un solo comportamiento para el binding de React
// y el modo sin framework: los dos llaman a estas funciones sobre el marcado del contrato. Sin efectos al importar.
//
// Es navegación, no un menú de aplicación: los enlaces siguen en el orden de Tab, sin role=menu ni
// flechas. Cada grupo es un disclosure: un <button aria-expanded aria-controls> seguido de su panel.
//   - Horizontal: el panel es `popover="auto"` y el botón lo abre con `popovertarget` (funciona sin JavaScript);
//     aquí se coloca bajo el botón, se sincroniza aria-expanded con `toggle`, se previsualiza al pasar el puntero y
//     se cierra al salir el foco del grupo.
//   - Vertical (el cajón del Navbar estrecho): sin popover; el botón alterna aria-expanded y el CSS muestra el panel.
// Navbar: mide si la fila entera cabe (sin punto de corte fijo). Si no cabe, `data-collapsed` y la lista pasa a un
// cajón `popover="auto"` que abre el botón de menú; dentro, el NavigationMenu en vertical.
import { navbarShouldMeasure } from "./logic";
import { popoverOpen, showPopover } from "./popover";

const GAP = 8;
const hoverable = () => typeof matchMedia === "function" && matchMedia("(hover: hover)").matches;
const isOpen = popoverOpen;
const rtl = (el: Element) => getComputedStyle(el).direction === "rtl";

/** Disparadores y paneles de un NavigationMenu (sin los de un menú anidado en otro). */
function groups(menu: HTMLElement): { trigger: HTMLButtonElement; panel: HTMLElement }[] {
  const out: { trigger: HTMLButtonElement; panel: HTMLElement }[] = [];
  for (const trigger of menu.querySelectorAll<HTMLButtonElement>(".z-navmenu__trigger")) {
    if (trigger.closest(".z-navmenu") !== menu) continue;
    const panel = trigger.nextElementSibling;
    if (panel instanceof HTMLElement && panel.classList.contains("z-navmenu__panel")) out.push({ trigger, panel });
  }
  return out;
}

export const navMenuOrientation = (menu: HTMLElement): "horizontal" | "vertical" =>
  menu.dataset.orientation === "vertical" ? "vertical" : "horizontal";

/** Coloca el panel bajo su botón, alineado al inicio de línea y dentro del viewport. */
export function placeNavPanel(trigger: HTMLElement, panel: HTMLElement): void {
  const t = trigger.getBoundingClientRect();
  const width = panel.offsetWidth || 0;
  const vw = document.documentElement.clientWidth || window.innerWidth;
  const start = rtl(trigger) ? t.right - width : t.left;
  const left = Math.max(GAP, Math.min(start, vw - width - GAP));
  panel.style.position = "fixed";
  panel.style.margin = "0";
  panel.style.inset = "auto";
  panel.style.top = `${Math.round(t.bottom + GAP)}px`;
  panel.style.left = `${Math.round(left)}px`;
}

/** Pone cada grupo en el modo de su orientación, cerrado. */
export function syncNavMenu(menu: HTMLElement): void {
  const horizontal = navMenuOrientation(menu) === "horizontal";
  for (const { trigger, panel } of groups(menu)) {
    if (isOpen(panel)) panel.hidePopover();
    if (horizontal) {
      panel.setAttribute("popover", "auto");
      if (panel.id) trigger.setAttribute("popovertarget", panel.id);
    } else {
      panel.removeAttribute("popover");
      trigger.removeAttribute("popovertarget");
      for (const p of ["position", "margin", "inset", "top", "left"]) panel.style.removeProperty(p);
    }
    trigger.setAttribute("aria-expanded", "false");
    delete panel.dataset.preview;
  }
}

/** Abre o cierra un grupo (en los dos modos). */
export function setNavGroupOpen(trigger: HTMLElement, open: boolean, preview = false): void {
  const panel = trigger.nextElementSibling;
  const menu = trigger.closest<HTMLElement>(".z-navmenu");
  if (!(panel instanceof HTMLElement) || !menu) return;
  if (navMenuOrientation(menu) === "vertical" || !panel.hasAttribute("popover")) {
    trigger.setAttribute("aria-expanded", String(open));
    return;
  }
  if (open && !isOpen(panel)) {
    if (preview) panel.dataset.preview = "";
    placeNavPanel(trigger, panel);
    showPopover(panel);
  } else if (!open && isOpen(panel)) panel.hidePopover();
}

/**
 * Conecta un NavigationMenu: clic en modo vertical, `toggle` de los paneles, previsualización al pasar el puntero,
 * cierre al salir el foco y Escape. Devuelve la función que lo desconecta.
 */
export function wireNavMenu(menu: HTMLElement): () => void {
  const abort = new AbortController();
  const signal = abort.signal;
  syncNavMenu(menu);
  const vertical = () => navMenuOrientation(menu) === "vertical";
  menu.addEventListener(
    "click",
    (event) => {
      const trigger = (event.target as Element).closest<HTMLButtonElement>(".z-navmenu__trigger");
      if (!trigger || trigger.closest(".z-navmenu") !== menu) return;
      const panel = trigger.nextElementSibling as HTMLElement | null;
      if (vertical()) {
        setNavGroupOpen(trigger, trigger.getAttribute("aria-expanded") !== "true");
        return;
      }
      // Abierto solo por el puntero: el clic lo fija en vez de cerrarlo.
      if (panel && panel.dataset.preview !== undefined && isOpen(panel)) {
        event.preventDefault();
        delete panel.dataset.preview;
      } else if (panel && !trigger.hasAttribute("popovertarget")) {
        event.preventDefault();
        setNavGroupOpen(trigger, !isOpen(panel));
      }
    },
    { signal },
  );
  menu.addEventListener(
    "beforetoggle",
    (event) => {
      const panel = event.target as HTMLElement;
      const e = event as ToggleEvent;
      const trigger = panel.previousElementSibling as HTMLElement | null;
      if (!panel.classList.contains("z-navmenu__panel") || !trigger) return;
      if (e.newState === "open") placeNavPanel(trigger, panel);
    },
    { capture: true, signal },
  );
  menu.addEventListener(
    "toggle",
    (event) => {
      const panel = event.target as HTMLElement;
      const trigger = panel.previousElementSibling as HTMLElement | null;
      if (!panel.classList.contains("z-navmenu__panel") || !trigger) return;
      const open = (event as ToggleEvent).newState === "open";
      trigger.setAttribute("aria-expanded", String(open));
      if (open) placeNavPanel(trigger, panel);
      else delete panel.dataset.preview;
    },
    { capture: true, signal },
  );
  for (const { trigger, panel } of groups(menu)) {
    const item = trigger.parentElement;
    if (!item) continue;
    item.addEventListener(
      "pointerenter",
      (event) => {
        if (vertical() || event.pointerType === "touch" || !hoverable() || isOpen(panel)) return;
        setNavGroupOpen(trigger, true, true);
      },
      { signal },
    );
    item.addEventListener(
      "pointerleave",
      () => {
        if (panel.dataset.preview !== undefined) setNavGroupOpen(trigger, false);
      },
      { signal },
    );
    item.addEventListener(
      "focusout",
      (event) => {
        const next = event.relatedTarget;
        if (vertical() || !(next instanceof Node) || item.contains(next)) return;
        setNavGroupOpen(trigger, false);
      },
      { signal },
    );
    item.addEventListener(
      "keydown",
      (event) => {
        if (event.key !== "Escape" || trigger.getAttribute("aria-expanded") !== "true") return;
        event.preventDefault();
        event.stopPropagation();
        setNavGroupOpen(trigger, false);
        trigger.focus();
      },
      { signal },
    );
  }
  return () => abort.abort();
}

// ── Navbar ────────────────────────────────────────────────────────────────────────────────────────────────────

const parts = (header: HTMLElement) => ({
  inner: header.querySelector<HTMLElement>(".z-navbar__inner"),
  menu: header.querySelector<HTMLElement>(".z-navbar__menu"),
  toggle: header.querySelector<HTMLElement>(".z-navbar__toggle"),
  nav: header.querySelector<HTMLElement>(".z-navbar__menu .z-navmenu"),
});

/** Pone el Navbar en modo cajón (`collapsed`) o en fila, con su NavigationMenu en la orientación que toca. */
export function applyNavbar(header: HTMLElement, collapsed: boolean): void {
  const { menu, toggle, nav } = parts(header);
  const was = header.hasAttribute("data-collapsed");
  header.toggleAttribute("data-collapsed", collapsed);
  if (menu) {
    if (collapsed) menu.setAttribute("popover", "auto");
    else {
      if (isOpen(menu)) menu.hidePopover();
      menu.removeAttribute("popover");
    }
  }
  toggle?.setAttribute("aria-expanded", "false");
  if (nav && (was !== collapsed || nav.dataset.orientation !== (collapsed ? "vertical" : "horizontal"))) {
    nav.dataset.orientation = collapsed ? "vertical" : "horizontal";
    syncNavMenu(nav);
  }
}

const settling = new WeakMap<HTMLElement, number>();

/**
 * Quita `data-measuring` cuando ya se ha pintado un fotograma con él. Medir pone la lista en `display: contents` y lee
 * su ancho, lo que obliga a calcular ese estado. Si el primer fotograma se pinta ya sin `data-measuring`, el navegador
 * ve el paso de contents a none del cajón cerrado y lo anima (`display … allow-discrete`): la lista ocupa sitio mientras
 * dura, el observador de contenido mide otra vez y la barra entra en bucle. Con ese fotograma pintado aún midiendo
 * (sin transiciones), quitarlo después ya no cambia nada que animar. Una medida nueva aplaza la anterior.
 */
function endMeasuring(header: HTMLElement): void {
  cancelAnimationFrame(settling.get(header) ?? 0);
  settling.set(
    header,
    requestAnimationFrame(() =>
      settling.set(
        header,
        requestAnimationFrame(() => {
          settling.delete(header);
          header.removeAttribute("data-measuring");
        }),
      ),
    ),
  );
}

/** Verdadero si la fila entera (marca, enlaces y acciones) cabe sin plegarse. Mide en fila y deja todo como estaba. */
export function navbarFits(header: HTMLElement): boolean {
  const { inner, menu, nav } = parts(header);
  if (!inner) return true;
  const collapsed = header.hasAttribute("data-collapsed");
  const wasOpen = menu ? isOpen(menu) : false;
  const hadPopover = menu?.hasAttribute("popover") ?? false;
  // Plegada, la lista está en vertical (una columna estrecha) y sus grupos sin popover: se mide como quedaría en la fila,
  // en horizontal y con los paneles fuera, o una barra apenas más ancha daría por buena una fila que no cabe.
  const vertical = nav?.dataset.orientation === "vertical";
  const panels = nav && vertical ? [...nav.querySelectorAll<HTMLElement>(".z-navmenu__panel:not([popover])")] : [];
  header.setAttribute("data-measuring", "");
  header.removeAttribute("data-collapsed");
  if (menu && hadPopover) menu.removeAttribute("popover");
  if (nav && vertical) nav.dataset.orientation = "horizontal";
  for (const panel of panels) panel.style.setProperty("display", "none");
  const fits = inner.scrollWidth <= inner.clientWidth + 1;
  for (const panel of panels) panel.style.removeProperty("display");
  if (nav && vertical) nav.dataset.orientation = "vertical";
  header.toggleAttribute("data-collapsed", collapsed);
  if (menu && hadPopover) {
    menu.setAttribute("popover", "auto");
    if (wasOpen) showPopover(menu);
  }
  endMeasuring(header);
  return fits;
}

/**
 * Conecta un Navbar: mide al cambiar de tamaño (ResizeObserver en la barra y en la lista), sincroniza el botón de
 * menú con el cajón y cierra el cajón al seguir un enlace. `onChange` recibe el modo cada vez que cambia.
 */
export function wireNavbar(header: HTMLElement, onChange?: (collapsed: boolean) => void): () => void {
  const abort = new AbortController();
  const signal = abort.signal;
  const { menu, toggle, nav } = parts(header);
  const unwireNav = nav ? wireNavMenu(nav) : () => {};
  let lastWidth = 0;
  // `content`: cambió el tamaño de lo que va dentro (marca, lista, acciones) y no el de la barra. Se mide aunque esté
  // plegada y el ancho no haya crecido: unas acciones que menguan pueden devolverla a la fila.
  const measure = (content = false) => {
    const width = header.clientWidth;
    const collapsed = header.hasAttribute("data-collapsed");
    // Con el cajón abierto no se mide por contenido: medir quita y repone el popover, y eso lo cerraría con el foco dentro.
    const force = content && !(collapsed && menu && isOpen(menu));
    if (!force && !navbarShouldMeasure(collapsed, width, lastWidth)) {
      lastWidth = width;
      return;
    }
    lastWidth = width;
    const next = !navbarFits(header);
    if (next !== collapsed || nav?.dataset.orientation !== (next ? "vertical" : "horizontal")) {
      applyNavbar(header, next);
      onChange?.(next);
    }
  };
  // El botón y `data-open` siguen al cajón. No basta el evento `toggle`: medir quita y repone el atributo `popover`, y
  // si coincide con un cierre, Firefox puede perder ese evento y el botón se quedaría en «abierto».
  const syncOpen = (open = !!menu && isOpen(menu)) => {
    toggle?.setAttribute("aria-expanded", String(open));
    header.toggleAttribute("data-open", open);
  };
  // Primera medida: de cajón (el marcado sin JavaScript) a fila si cabe.
  applyNavbar(header, header.hasAttribute("data-collapsed"));
  lastWidth = 0;
  measure();
  let ro: ResizeObserver | undefined;
  let frame = 0;
  if (typeof ResizeObserver !== "undefined") {
    // La barra, y además su contenido: en fila la lista es `display: contents` y no tiene caja, así que una fuente que
    // llega tarde o unas acciones que se cargan después solo se notan en las barras y en la lista de enlaces.
    const content = [menu, nav, ...header.querySelectorAll<HTMLElement>(".z-navbar__bar")].filter((el): el is HTMLElement => !!el);
    // Un cambio de la barra se mide en el acto, como siempre. Un cambio del contenido se mide en el siguiente fotograma:
    // medir cambia el tamaño de esas mismas barras, y hacerlo dentro del aviso encadena otro antes de pintar (WebKit lo
    // da como error: «ResizeObserver loop completed with undelivered notifications»).
    ro = new ResizeObserver((entries) => {
      if (entries.some((entry) => entry.target === header)) measure();
      if (!entries.some((entry) => entry.target !== header) || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        measure(true);
        syncOpen();
      });
    });
    ro.observe(header);
    for (const el of content) ro.observe(el);
  }
  menu?.addEventListener(
    "toggle",
    (event) => {
      if (event.target !== menu) return;
      syncOpen((event as ToggleEvent).newState === "open");
    },
    { signal },
  );
  menu?.addEventListener(
    "click",
    (event) => {
      if (!header.hasAttribute("data-collapsed") || !menu || !isOpen(menu)) return;
      if (!(event.target as Element).closest("a[href]")) return;
      menu.hidePopover();
      syncOpen(false);
    },
    { signal },
  );
  return () => {
    abort.abort();
    ro?.disconnect();
    if (frame) cancelAnimationFrame(frame);
    unwireNav();
  };
}

// ── SkipLink ──────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Lleva el foco al destino de un enlace de salto. Si el destino no es enfocable, recibe `tabindex="-1"` (lo
 * pueden seguir las lupas de pantalla) sin entrar en el orden de Tab. Devuelve el destino o null.
 */
export function skipTo(link: HTMLAnchorElement): HTMLElement | null {
  const id = decodeURIComponent((link.getAttribute("href") ?? "").replace(/^#/, ""));
  const target = id ? link.ownerDocument.getElementById(id) : null;
  if (!target) return null;
  if (target.tabIndex < 0 && !target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
  target.focus();
  return target;
}
