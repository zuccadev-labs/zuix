// ThemeSwitch sin framework: <button class="z-theme-switch" role="switch" aria-checked data-state="dark|light">. Un
// clic (o Espacio o Intro, que el botón convierte en clic) alterna el tema, mueve `aria-checked` y `data-state`, anima
// el cambio y emite z:change { value, checked }. No toca el tema de la página: lo decide quien escucha el evento.
// Si el pulgar llega sin píxeles, los dibuja; sin nombre accesible, pone el del idioma activo.
import { localize } from "../core/locale";
import { otherTheme, THEME_SWITCH_LABELS, themeValue, type ThemeValue } from "../core/theme-switch";
import { playThemeSwitch, themeSwitchParticles } from "../core/theme-switch-runtime";
import { all, emit, inDom } from "./forms-popup";
import { localeOf } from "./locale";
import type { Listen } from "./shared";

const SELECTOR = ".z-theme-switch";

/**
 * Los píxeles del pulgar. Sus posiciones van por CSSOM (`style.setProperty`) y no en un atributo `style` escrito como
 * texto: así se dibujan también con una CSP sin `unsafe-inline` en `style-src-attr`.
 */
const pixels = (doc: Document) =>
  themeSwitchParticles().map((p) => {
    const px = doc.createElement("span");
    px.className = "z-theme-switch__px";
    const vars: Record<string, number> = {
      "--z-mx": p.moon.x,
      "--z-my": p.moon.y,
      "--z-mo": p.moon.tone,
      "--z-sx": p.sun.x,
      "--z-sy": p.sun.y,
      "--z-so": p.sun.tone,
    };
    for (const [name, value] of Object.entries(vars)) px.style.setProperty(name, String(value));
    return px;
  });

/** Construye el pulgar con el aro y los píxeles si el marcado llega sin ellos. */
function ensureParts(el: HTMLElement): void {
  let thumb = el.querySelector<HTMLElement>(".z-theme-switch__thumb");
  if (!thumb) {
    thumb = document.createElement("span");
    thumb.className = "z-theme-switch__thumb";
    thumb.setAttribute("aria-hidden", "true");
    el.append(thumb);
  }
  if (!thumb.querySelector(".z-theme-switch__rim")) {
    const rim = document.createElement("span");
    rim.className = "z-theme-switch__rim";
    thumb.prepend(rim);
  }
  let icon = thumb.querySelector<HTMLElement>(".z-theme-switch__icon");
  if (!icon) {
    icon = document.createElement("span");
    icon.className = "z-theme-switch__icon";
    thumb.append(icon);
  }
  if (!icon.children.length) {
    icon.append(...pixels(el.ownerDocument));
  }
}

function sync(el: HTMLElement, value: ThemeValue): void {
  el.dataset.state = value;
  el.setAttribute("aria-checked", String(value === "dark"));
}

const isDisabled = (el: HTMLElement) => (el as HTMLButtonElement).disabled || el.getAttribute("aria-disabled") === "true";

/**
 * Pone el tema de un ThemeSwitch sin emitir evento (para seguir a la aplicación, por ejemplo al tema del sistema).
 * Con `animate: false` cambia sin animación.
 */
export function setThemeSwitchValue(el: HTMLElement, value: ThemeValue, options: { animate?: boolean } = {}): void {
  const from = themeValue(el.dataset.state);
  const to = themeValue(value);
  if (from === to) return;
  ensureParts(el);
  sync(el, to);
  if (options.animate !== false) playThemeSwitch(el, from, to);
}

export function setup(on: Listen): void {
  on(document, "click", (event) => {
    const target = event.target;
    const el = target instanceof Element ? target.closest<HTMLElement>(SELECTOR) : null;
    if (!el || !inDom(el) || isDisabled(el) || event.defaultPrevented) return;
    const next = otherTheme(themeValue(el.dataset.state));
    setThemeSwitchValue(el, next);
    emit(el, "change", { value: next, checked: next === "dark" });
  });
}

export function hydrate(root: ParentNode): void {
  for (const el of all(root, SELECTOR)) {
    ensureParts(el);
    sync(el, themeValue(el.dataset.state));
    if (!el.hasAttribute("aria-label") && !el.hasAttribute("aria-labelledby"))
      el.setAttribute("aria-label", localize("themeSwitch", THEME_SWITCH_LABELS, localeOf(el)).label);
  }
}
