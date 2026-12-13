// OTPInput: lo que comparten React y el modo sin framework. Limpieza del código, separadores y el movimiento de la
// superficie de cristal (el halo que sigue al foco y la entrada de cada carácter).

export type OtpMode = "numeric" | "text";

/** Milisegundos entre una casilla y la siguiente cuando se llenan de golpe (pegado, autocompletado). */
export const OTP_STAGGER_MS = 45;

/** Deja solo lo que admite el modo: dígitos en `numeric`, letras y dígitos en `text`. */
export function otpClean(text: string, mode: OtpMode): string {
  return text.replace(mode === "numeric" ? /\D/g : /[^a-zA-Z0-9]/g, "");
}

/** Posiciones tras las que va un separador: el fin de cada grupo salvo el último, dentro del código. */
export function otpBreaks(length: number, groups?: ReadonlyArray<number>): Set<number> {
  const breaks = new Set<number>();
  if (!groups?.length) return breaks;
  let at = 0;
  for (const size of groups.slice(0, -1)) {
    at += size;
    if (at > 0 && at < length) breaks.add(at);
  }
  return breaks;
}

/**
 * Casillas que ganan un carácter al pasar de `before` a `after`, con el retraso de su entrada. Las que se llenan a
 * la vez (un pegado) entran en cascada; una sola casilla entra sin espera. Borrar no anima: los caracteres que
 * se corren a la izquierda no son nuevos.
 */
export function otpEntries(before: string, after: string): Array<{ index: number; delay: number }> {
  if (after.length < before.length) return [];
  const changed: number[] = [];
  for (let i = 0; i < after.length; i++) if (after[i] !== before[i]) changed.push(i);
  return changed.map((index, order) => ({ index, delay: order * OTP_STAGGER_MS }));
}

/** Pone el halo de un OTPInput de cristal sobre la casilla `cell` (o sobre la que tiene el foco). */
export function placeOtpGlow(group: HTMLElement, cell?: HTMLElement | null): void {
  const glow = group.querySelector<HTMLElement>(":scope > .z-otp__glow");
  const target = cell ?? (group.contains(document.activeElement) ? (document.activeElement as HTMLElement | null) : null) ?? null;
  if (!glow || !target?.matches(".z-otp__cell")) return;
  // offsetLeft y offsetTop no cuentan las transformaciones: la entrada de la casilla no mueve el halo.
  glow.style.setProperty("--z-otp-glow-x", `${target.offsetLeft}px`);
  glow.style.setProperty("--z-otp-glow-y", `${target.offsetTop}px`);
  glow.style.setProperty("--z-otp-glow-w", `${target.offsetWidth}px`);
  glow.style.setProperty("--z-otp-glow-h", `${target.offsetHeight}px`);
  // La primera vez aparece en su sitio; después se desliza entre casillas.
  if (!glow.hasAttribute("data-placed")) {
    glow.setAttribute("data-placed", "");
    glow.setAttribute("data-instant", "");
    requestAnimationFrame(() => requestAnimationFrame(() => glow.removeAttribute("data-instant")));
  }
}

/** Vuelve a lanzar la entrada de un carácter en una casilla, con `delay` milisegundos de espera. */
export function popOtpCell(cell: HTMLElement, delay = 0): void {
  cell.style.setProperty("--z-otp-delay", `${delay}ms`);
  cell.removeAttribute("data-pop");
  // Leer el ancho fuerza el estilo sin el atributo: así la animación empieza otra vez aunque ya estuviera puesta.
  void cell.offsetWidth;
  cell.setAttribute("data-pop", "");
}

/** Lanza la entrada de las casillas que cambian de `before` a `after`. */
export function popOtpEntries(cells: ReadonlyArray<HTMLElement | null | undefined>, before: string, after: string): void {
  for (const { index, delay } of otpEntries(before, after)) {
    const cell = cells[index];
    if (cell) popOtpCell(cell, delay);
  }
}
