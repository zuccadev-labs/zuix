// Bordes de una tira con desplazamiento horizontal (pestañas, listas en fila): marca en `data-scroll-edges` qué lado
// tiene contenido oculto ("start", "end" o los dos) para que la hoja difumine solo ese borde. Lógica pura más un
// observador sin efectos al importar; lo usan el binding de React y el modo DOM.

const EDGE_SLACK = 8;

/** Lados con contenido oculto. `scrollStart` es la distancia desplazada desde el inicio (positiva también en RTL). */
export function scrollEdges(scrollStart: number, scrollSize: number, viewSize: number, slack = EDGE_SLACK): string {
  // Menos de 8 px por esconder es holgura (el hueco final de la fila, un contorno), no contenido oculto.
  const hidden = scrollSize - viewSize;
  if (hidden <= slack) return "";
  const start = scrollStart > slack;
  const end = scrollStart < hidden - slack;
  return [start ? "start" : "", end ? "end" : ""].filter(Boolean).join(" ");
}

const FOCUSABLE = "a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]";

/** Mantiene `data-scroll-edges` al día al desplazar y al cambiar de tamaño. Devuelve la función que deja de vigilar. */
export function trackScrollEdges(el: HTMLElement): () => void {
  // Una tabla no tiene hueco final: su última columna llega al borde y 7 px escondidos ya cortan el texto de la celda.
  const table = el.classList.contains("z-table-wrap");
  const slack = table ? 1 : EDGE_SLACK;
  // Una tabla cortada y sin nada enfocable dentro no se podría desplazar con el teclado (WCAG 2.1.1).
  const ownsTab = table && !el.hasAttribute("tabindex");
  const update = () => {
    const value = scrollEdges(Math.abs(el.scrollLeft), el.scrollWidth, el.clientWidth, slack);
    if (value) el.setAttribute("data-scroll-edges", value);
    else el.removeAttribute("data-scroll-edges");
    if (!ownsTab) return;
    if (value && !el.querySelector(FOCUSABLE)) el.tabIndex = 0;
    else el.removeAttribute("tabindex");
  };
  update();
  el.addEventListener("scroll", update, { passive: true });
  const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
  ro?.observe(el);
  // El contenido cambia de ancho (carga de la fuente, un título nuevo) sin que cambie el de la tira.
  for (const child of el.children) ro?.observe(child);
  // Los hijos cambian (se añade o se cierra una pestaña) sin que cambie el tamaño de la tira.
  const mo = typeof MutationObserver === "undefined" ? null : new MutationObserver(update);
  mo?.observe(el, { childList: true });
  return () => {
    el.removeEventListener("scroll", update);
    ro?.disconnect();
    mo?.disconnect();
  };
}

const followed = new WeakMap<HTMLElement, { el: HTMLElement; stop: () => void }>();

/**
 * Sigue la tira `selector` de un widget que se repinta: si el repintado la sustituye o la quita, deja de vigilar la
 * anterior y vigila la nueva. Se llama tras cada pintado (`after`) y con `null` al desmontar.
 */
export function followScrollEdges(root: HTMLElement, selector: string | null): void {
  const el = selector ? root.querySelector<HTMLElement>(selector) : null;
  const prev = followed.get(root);
  if (prev?.el === el) return;
  prev?.stop();
  if (el) followed.set(root, { el, stop: trackScrollEdges(el) });
  else followed.delete(root);
}
