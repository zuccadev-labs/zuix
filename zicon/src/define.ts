// Elemento <z-icon name="plus" variant="solid" size="20" label="Add">: iconos en HTML, Vue, Svelte, Angular o Astro.
// Dibuja en el DOM normal (sin shadow) para que el CSS de la suite y `currentColor` funcionen igual que con <Icon>.
// `effect="glass"` y `tone` piden el acabado de cristal; sin `effect`, el elemento hereda `--z-icon-effect` del CSS y, sin `tone`, `--z-icon-tone`.
import { type IconTone, iconEffect } from "./glass";
import { getIcon, onIconsRegistered } from "./registry";
import { iconElement } from "./svg";
import type { IconVariant } from "./types";

/** Propiedad CSS que pasa a cristal los `<z-icon>` sin `effect` propio: `--z-icon-effect: glass` en un contenedor. */
const iconEffectProperty = "--z-icon-effect";
/** Propiedad CSS con el tono de los `<z-icon>` de cristal sin `tone` propio: `--z-icon-tone: success` en un contenedor. */
const iconToneProperty = "--z-icon-tone";

/** Registra el elemento personalizado. Idempotente; no hace nada fuera del navegador. */
export function defineIconElement(tag = "z-icon"): void {
  if (typeof customElements === "undefined" || customElements.get(tag)) return;

  // Elementos conectados cuyo icono aún no está registrado: se dibujan en cuanto se registre.
  const pending = new Set<ZIconElement>();
  // Elementos sin `effect` o sin `tone` que deben leer las dos propiedades. Se leen todos juntos en una microtarea: un solo cálculo
  // de estilo para cualquier número de iconos, y antes de pintar, así que el icono no parpadea de plano a cristal.
  const inheriting = new Set<ZIconElement>();
  let queued = false;
  const readInherited = () => {
    queued = false;
    const batch = [...inheriting].filter((el) => el.isConnected);
    inheriting.clear();
    // Primero se lee todo y después se escribe, para no forzar un cálculo de estilo por icono.
    const changed = batch.filter((el) => {
      const style = getComputedStyle(el);
      const glass = style.getPropertyValue(iconEffectProperty).trim() === "glass";
      const tone = style.getPropertyValue(iconToneProperty).trim();
      if (glass === el.inheritedGlass && tone === el.inheritedTone) return false;
      el.inheritedGlass = glass;
      el.inheritedTone = tone;
      return true;
    });
    for (const el of changed) el.render(false);
  };

  class ZIconElement extends HTMLElement {
    static observedAttributes = ["name", "variant", "size", "label", "hidden", "effect", "tone"];
    /** Último valor leído de `--z-icon-effect`. */
    inheritedGlass = false;
    /** Último valor leído de `--z-icon-tone`. */
    inheritedTone = "";
    connectedCallback() {
      this.render();
    }
    disconnectedCallback() {
      pending.delete(this);
      inheriting.delete(this);
    }
    attributeChangedCallback(_name: string, before: string | null, after: string | null) {
      if (this.isConnected && before !== after) this.render();
    }
    /** Dibuja el icono. `inherit` vuelve a leer del CSS lo que el elemento no lleva como atributo. */
    render(inherit = true) {
      // `display: contents`: el SVG interior se comporta como hijo directo del contenedor. Con `hidden` se oculta de forma explícita,
      // porque `display: contents` (aquí o en la hoja) ganaría a la regla del navegador para `hidden`.
      this.style.display = this.hasAttribute("hidden") ? "none" : "contents";
      const name = this.getAttribute("name") ?? "";
      const variant: IconVariant = this.getAttribute("variant") === "solid" ? "solid" : "outline";
      if (name && !getIcon(name)) pending.add(this);
      else pending.delete(this);
      const own = this.getAttribute("effect");
      if (inherit && (own === null || (iconEffect(own) === "glass" && !this.hasAttribute("tone")))) {
        inheriting.add(this);
        if (!queued) {
          queued = true;
          queueMicrotask(readInherited);
        }
      }
      const effect = own === null ? (this.inheritedGlass ? "glass" : "flat") : iconEffect(own);
      // Con el DOM, no con `innerHTML`: funciona bajo Trusted Types y ningún atributo se interpreta como marcado.
      this.replaceChildren(
        iconElement(name, {
          variant,
          size: this.getAttribute("size") || 16,
          label: this.getAttribute("label") || undefined,
          effect,
          tone: (this.getAttribute("tone") ?? this.inheritedTone) as IconTone | undefined,
        }),
      );
    }
  }
  onIconsRegistered(() => {
    for (const el of [...pending]) if (getIcon(el.getAttribute("name") ?? "")) el.render();
  });
  customElements.define(tag, ZIconElement);
}
