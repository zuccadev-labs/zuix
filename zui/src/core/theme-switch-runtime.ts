// Animación de ThemeSwitch, compartida por el binding de React y el modo sin framework. El CSS ya coloca cada píxel
// en su sitio del estado nuevo; aquí se añade, con Web Animations sobre `translate` y `opacity` (en el
// compositor), el vuelo desde el icono anterior, y se gira el brillo siempre en el mismo sentido. Con movimiento reducido no hay vuelo:
// el icono aparece con un fundido corto. Toca el documento solo al llamarse.
import { reducedMotion } from "./presence";
import { glowTurn, themeFlight, themeParticles, type ThemeParticle, type ThemeValue } from "./theme-switch";

/** Relación entre el paso de la rejilla y el lado del pulgar (la misma que usa la hoja). */
const PITCH = 0.0295;

let particles: ThemeParticle[] | undefined;
/** Partículas del interruptor (calculadas una vez). */
export const themeSwitchParticles = (): ThemeParticle[] => {
  particles ??= themeParticles();
  return particles;
};

const running = new WeakMap<HTMLElement, Animation[]>();

/** Duración de la transición: `--z-theme-switch-t`, registrada como `<time>`; sin registro, 640 ms. */
function durationOf(root: HTMLElement): number {
  const raw = getComputedStyle(root).getPropertyValue("--z-theme-switch-t").trim();
  const n = Number.parseFloat(raw);
  if (!Number.isFinite(n)) return 640;
  return raw.endsWith("ms") ? n : n * 1000;
}

/** Detiene la animación en curso de un interruptor (los píxeles quedan en el sitio que les da el CSS). */
export function stopThemeSwitch(root: HTMLElement): void {
  for (const a of running.get(root) ?? []) a.cancel();
  running.delete(root);
}

/**
 * Anima el cambio de `from` a `to`. Llamar después de poner el estado nuevo en el marcado (`data-state`).
 * Devuelve una función que la detiene.
 */
export function playThemeSwitch(root: HTMLElement, from: ThemeValue, to: ThemeValue): () => void {
  stopThemeSwitch(root);
  const stop = () => stopThemeSwitch(root);
  if (from === to || typeof root.animate !== "function") return stop;
  const icon = root.querySelector<HTMLElement>(".z-theme-switch__icon");
  const thumb = root.querySelector<HTMLElement>(".z-theme-switch__thumb");
  if (!icon || !thumb) return stop;
  const list: Animation[] = [];
  if (reducedMotion()) {
    list.push(icon.animate([{ opacity: 0 }, { opacity: 1 }], { duration: durationOf(root), easing: "ease-out" }));
    running.set(root, list);
    return stop;
  }
  const duration = durationOf(root);
  const pitch = thumb.offsetWidth * PITCH;
  const cells = [...icon.children] as HTMLElement[];
  const flights = themeFlight(themeSwitchParticles(), from, to, { seed: Math.floor(Math.random() * 1e6) });
  // El primer tramo sale despacio, la nube deriva sin aceleración y la llegada se pasa un poco y vuelve, como un imán.
  const EASE = ["linear", "cubic-bezier(0.4, 0, 0.7, 1)", "linear", "cubic-bezier(0.25, 1.35, 0.5, 1)", "linear", "linear"];
  cells.forEach((cell, i) => {
    const frames = flights[i];
    if (!frames) return;
    list.push(
      cell.animate(
        frames.map((f, k) => ({
          offset: f.offset,
          easing: EASE[k],
          opacity: f.opacity,
          translate: `${(f.x * pitch).toFixed(2)}px ${(f.y * pitch).toFixed(2)}px`,
          // La hoja dibuja el píxel diez veces mayor y lo reduce con `transform: scale(0.1)`.
          transform: `scale(${(f.scale / 10).toFixed(3)})`,
        })),
        { duration },
      ),
    );
  });
  // Brillo: en RTL el giro es el reflejo (lo hace la hoja); aquí solo el recorrido, siempre en el mismo sentido.
  const [a, b] = glowTurn(from, to);
  try {
    list.push(
      root.animate([{ "--z-theme-switch-angle": `${a}deg` }, { "--z-theme-switch-angle": `${b}deg` }], {
        duration: duration * 0.75,
        delay: duration * 0.2,
        easing: "cubic-bezier(0.45, 0, 0.3, 1)",
        fill: "backwards",
      }),
    );
  } catch {
    // Sin propiedades registradas animables: el brillo cambia de lado con la transición de color.
  }
  running.set(root, list);
  const last = list[0];
  if (last) last.finished.then(() => running.get(root) === list && running.delete(root)).catch(() => {});
  return stop;
}
