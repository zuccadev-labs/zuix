// Sello de OTPInput `matrix` verificado: los puntos de los dígitos vuelan al check. Lo usan el binding de React y el
// modo sin framework. Toca el documento solo al llamarse.
//
// Cómo funciona: los puntos del check se crean ya en su sitio dentro de `.z-otp__seal`; se mide en una sola lectura
// dónde cae cada uno y de qué punto encendido de un dígito sale, y la diferencia queda en `--z-otp-from-x/y`. Al marcar
// el grupo con `data-seal`, el CSS oculta los puntos de las casillas y arranca las animaciones (vuelo, tinte, brillo,
// encogido y palabra), cada una con su retardo. Todo el movimiento es CSS: con `prefers-reduced-motion: reduce` el
// check y la palabra aparecen ya en su sitio con un fundido.
import { CHECK_DOTS, CHECK_HEIGHT, CHECK_SETTLED, CHECK_WIDTH, sealFlights, settleLayout } from "./otp-matrix";

const px = (n: number) => `${Math.round(n * 100) / 100}px`;

/** Monta el sello en `root` (`.z-otp[data-variant="matrix"]`). Devuelve la función que lo retira. */
export function playOtpSeal(root: HTMLElement): () => void {
  const seal = root.querySelector<HTMLElement>(".z-otp__seal");
  if (!seal) return () => {};
  const doc = root.ownerDocument;
  const box = seal.getBoundingClientRect();
  const center = (el: Element) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
  };
  const sources = [...root.querySelectorAll(".z-otp__lit")].map(center);
  const flights = sealFlights(sources.length ? sources : [{ x: box.width / 2, y: box.height / 2 }]);
  const mark = doc.createElement("span");
  mark.className = "z-otp__mark";
  const dots = flights.map((flight) => {
    const target = CHECK_DOTS[flight.target] ?? { x: 0, y: 0 };
    const dot = doc.createElement("i");
    dot.className = "z-otp__fly";
    dot.style.setProperty("--z-otp-x", String(target.x - CHECK_WIDTH / 2));
    dot.style.setProperty("--z-otp-y", String(target.y - CHECK_HEIGHT / 2));
    dot.style.setProperty("--z-otp-order", flight.order.toFixed(4));
    // El brillo recorre el check a velocidad constante: su turno es la posición horizontal.
    dot.style.setProperty("--z-otp-path", (target.x / CHECK_WIDTH).toFixed(4));
    mark.append(dot);
    return dot;
  });
  seal.replaceChildren(mark);

  // Una sola lectura de la maquetación: dónde cae cada punto del check y cuánto mide.
  const landed = dots.map(center);
  const from = flights.map((flight) => sources[flight.source] ?? { x: box.width / 2, y: box.height / 2 });
  const xs = landed.map((p) => p.x);
  const dot = dots[0]?.getBoundingClientRect().width ?? 0;
  const width = xs.length ? Math.max(...xs) - Math.min(...xs) + dot : 0;
  const label = root.querySelector<HTMLElement>(".z-otp__label");
  const gap = label ? Number.parseFloat(getComputedStyle(label).marginInlineStart) || 0 : 0;
  const { shift, labelStart } = settleLayout(width, label?.getBoundingClientRect().width ?? 0, gap);

  dots.forEach((el, n) => {
    const a = from[n];
    const b = landed[n];
    if (!a || !b) return;
    el.style.setProperty("--z-otp-from-x", px(a.x - b.x));
    el.style.setProperty("--z-otp-from-y", px(a.y - b.y));
  });
  mark.style.setProperty("--z-otp-check-w", px(width));
  mark.style.setProperty("--z-otp-shift", px(shift));
  mark.style.setProperty("--z-otp-settled", String(CHECK_SETTLED));
  // La palabra se coloca desde el centro del grupo; su margen ya cuenta en `labelStart`.
  label?.style.setProperty("--z-otp-label-x", px(labelStart - gap));
  root.setAttribute("data-seal", "");

  return () => {
    seal.replaceChildren();
    root.removeAttribute("data-seal");
    label?.style.removeProperty("--z-otp-label-x");
  };
}
