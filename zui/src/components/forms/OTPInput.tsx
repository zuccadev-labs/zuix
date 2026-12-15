"use client";
import { useEffect, useRef, useState, type ClipboardEvent, type CSSProperties, type KeyboardEvent } from "react";
import { announce } from "../../core/announcer";
import { otpBreaks, otpClean, placeOtpGlow, popOtpEntries } from "../../core/otp";
import { matrixGlyph, OTP_LABELS, type OtpLabels, type OtpStatus } from "../../core/otp-matrix";
import { playOtpSeal } from "../../core/otp-seal";
import { cx } from "../../cx";
import { useLocale } from "../../locale";
import { useIsoLayoutEffect } from "../../primitives/hooks";
import { useFieldControl, useFieldLabel } from "./Field";

export type { OtpLabels, OtpStatus };

export interface OTPInputProps {
  /** Número de casillas. */
  length?: number;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Se llama cuando todas las casillas están completas. */
  onComplete?: (value: string) => void;
  /** `numeric` admite solo dígitos; `text` admite letras y dígitos. */
  mode?: "numeric" | "text";
  /** Oculta los caracteres. */
  mask?: boolean;
  size?: "md" | "lg";
  invalid?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  /** Nombre accesible del grupo. */
  label?: string;
  /** Nombre accesible de cada casilla. */
  cellLabel?: (position: number, total: number) => string;
  /** Nombre del campo oculto para envío en formularios. */
  name?: string;
  /** Reparto en grupos con un separador entre ellos (por ejemplo `[3, 3]` para «123–456»). */
  groups?: ReadonlyArray<number>;
  /** Carácter que se ve en las casillas vacías (por ejemplo «·»). */
  placeholder?: string;
  /**
   * `matrix`: cada casilla es una matriz de 5×7 puntos y `verified` dibuja un check de puntos. `glass`: casillas de
   * cristal con movimiento (halo que sigue al foco, entrada de cada carácter, barrido al completar); `verifying`
   * repite el barrido, `verified` da un pulso de éxito y `error` una sacudida. Con movimiento reducido, los mismos
   * estados sin animación.
   */
  variant?: "default" | "matrix" | "glass";
  /** Estado de verificación que fija la aplicación: `verified` cuando su servidor confirma el código. */
  status?: OtpStatus;
  /** Textos del aviso al verificar y de la palabra del estado verificado; por defecto, los del idioma activo. */
  labels?: Partial<OtpLabels>;
  className?: string;
}

/** Código de un solo uso en casillas: avance automático, retroceso, flechas y pegado; estado de verificación y variantes `matrix` y `glass`. */
export function OTPInput({
  length = 6,
  value,
  defaultValue = "",
  onChange,
  onComplete,
  mode = "numeric",
  mask,
  size = "md",
  invalid,
  disabled,
  autoFocus,
  label,
  cellLabel = (position, total) => `Character ${position} of ${total}`,
  name,
  groups,
  placeholder,
  variant = "default",
  status = "idle",
  labels: ownLabels,
  className,
}: OTPInputProps) {
  const matrix = variant === "matrix";
  const glass = variant === "glass";
  const labels = { ...useLocale().messages("otp", OTP_LABELS), ...ownLabels };
  const root = useRef<HTMLDivElement>(null);
  const settled = status === "verifying" || status === "verified";
  // Posiciones tras las que va un separador (fin de cada grupo salvo el último).
  const breaks = otpBreaks(length, groups);
  const { invalid: isInvalid, "aria-describedby": describedBy } = useFieldControl({ invalid });
  // `error` marca las casillas como no válidas; `data-invalid` queda para `invalid` (o el del Field), como en el modo DOM.
  const wrong = isInvalid || status === "error";
  // Dentro de un Field con etiqueta, el grupo se nombra con ella; si no, con `label`.
  const fieldLabel = useFieldLabel();
  const named = label === undefined && fieldLabel ? { "aria-labelledby": fieldLabel } : { "aria-label": label ?? "Verification code" };
  const [inner, setInner] = useState(defaultValue);
  const cells = useRef<Array<HTMLInputElement | null>>([]);
  const current = (value ?? inner).slice(0, length);
  const clean = (text: string) => otpClean(text, mode);

  // Cristal: cada carácter nuevo entra con su animación, también si el valor llega de fuera (controlado).
  const shown = useRef(current);
  useIsoLayoutEffect(() => {
    if (glass) popOtpEntries(cells.current, shown.current, current);
    shown.current = current;
  }, [current, glass]);
  // El halo sigue a la casilla con foco aunque cambie el ancho del grupo (columna estrecha, fuente que carga).
  useEffect(() => {
    const node = root.current;
    if (!glass || !node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => placeOtpGlow(node));
    observer.observe(node);
    return () => observer.disconnect();
  }, [glass]);

  const commit = (next: string) => {
    // Verificando o verificado, el código no cambia (las casillas son de solo lectura).
    if (settled) return;
    const trimmed = next.slice(0, length);
    setInner(trimmed);
    onChange?.(trimmed);
    if (trimmed.length === length) onComplete?.(trimmed);
  };
  const focusCell = (index: number) => {
    const node = cells.current[Math.max(0, Math.min(length - 1, index))];
    node?.focus();
    node?.select();
  };

  // El sello del estado verificado: los puntos de los dígitos vuelan al check (core/otp-seal, también en el modo DOM).
  useIsoLayoutEffect(() => {
    if (matrix && status === "verified" && root.current) return playOtpSeal(root.current);
  }, [matrix, status]);
  // Aviso al empezar a verificar y al quedar verificado; el estado de partida no se anuncia.
  const said = useRef(status);
  const { verifying: verifyingText, verified: verifiedText } = labels;
  useEffect(() => {
    if (said.current === status) return;
    said.current = status;
    if (status === "verifying") announce(verifyingText, { source: root.current });
    else if (status === "verified") announce(verifiedText, { source: root.current });
  }, [status, verifyingText, verifiedText]);

  const handleInput = (index: number, raw: string) => {
    const typed = clean(raw);
    if (!typed) return;
    // Escribir sobre una casilla sustituye su carácter; el resto se conserva.
    const next = (current.slice(0, index) + typed + current.slice(index + 1)).slice(0, length);
    commit(next);
    focusCell(Math.min(index + typed.length, length - 1));
  };
  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace") {
      event.preventDefault();
      if (current[index]) commit(current.slice(0, index) + current.slice(index + 1));
      else if (index > 0) {
        commit(current.slice(0, index - 1) + current.slice(index));
        focusCell(index - 1);
      }
    } else if (event.key === "Delete") {
      // Supr borra el carácter de la casilla sin mover el foco.
      event.preventDefault();
      if (current[index]) commit(current.slice(0, index) + current.slice(index + 1));
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      focusCell(index - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      focusCell(Math.min(index + 1, current.length));
    }
  };
  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const pasted = clean(event.clipboardData.getData("text"));
    if (!pasted) return;
    commit(pasted);
    focusCell(Math.min(pasted.length, length - 1));
  };

  const cell = (index: number) => (
    <input
      key={index}
      ref={(node) => {
        cells.current[index] = node;
      }}
      className="z-otp__cell"
      // Cristal: la posición de la casilla retrasa su entrada en cascada al montarse.
      style={glass ? ({ "--z-otp-i": index } as CSSProperties) : undefined}
      data-filled={glass && current[index] ? "" : undefined}
      type={mask ? "password" : "text"}
      inputMode={mode === "numeric" ? "numeric" : "text"}
      autoComplete={index === 0 ? "one-time-code" : "off"}
      // biome-ignore lint/a11y/noAutofocus: es opcional y lo decide quien usa el componente (prop `autoFocus`, desactivada por defecto), para pantallas cuyo único fin es escribir el código.
      autoFocus={autoFocus && index === 0}
      maxLength={length}
      value={current[index] ?? ""}
      disabled={disabled}
      readOnly={settled || undefined}
      aria-label={cellLabel(index + 1, length)}
      aria-invalid={wrong || undefined}
      onChange={(event) => handleInput(index, event.target.value)}
      onKeyDown={(event) => handleKeyDown(index, event)}
      onPaste={handlePaste}
      onFocus={(event) => {
        event.target.select();
        if (glass && root.current) placeOtpGlow(root.current, event.target);
      }}
      placeholder={placeholder}
    />
  );
  // Variante matrix: la casilla envuelve el campo y su matriz de puntos (decorativa).
  const slot = (index: number) => {
    const char = current[index];
    return (
      <span key={index} className="z-otp__slot" data-filled={char ? "" : undefined} style={{ "--z-otp-k": index } as CSSProperties}>
        {cell(index)}
        <span className="z-otp__dots" aria-hidden="true">
          {matrixGlyph(char, mask).map((dot) => (
            <i
              key={`${char}${dot.i}`}
              className="z-otp__lit"
              style={{ "--z-otp-x": dot.x, "--z-otp-y": dot.y, "--z-otp-i": dot.i } as CSSProperties}
            />
          ))}
        </span>
      </span>
    );
  };

  return (
    <div
      ref={root}
      role="group"
      {...named}
      aria-describedby={describedBy}
      aria-busy={status === "verifying" || undefined}
      className={cx("z-otp", className)}
      data-variant={variant === "default" ? undefined : variant}
      data-size={size}
      data-status={status === "idle" ? undefined : status}
      data-invalid={isInvalid || undefined}
      data-complete={glass && current.length === length ? "" : undefined}
    >
      {Array.from({ length }, (_, index) => [
        // biome-ignore lint/suspicious/noArrayIndexKey: el separador va tras una posición fija del código.
        breaks.has(index) ? <span key={`separator-${index}`} className="z-otp__separator" aria-hidden="true" /> : null,
        matrix ? slot(index) : cell(index),
      ])}
      {glass ? <span className="z-otp__glow" aria-hidden="true" /> : null}
      {name ? <input type="hidden" name={name} value={current} /> : null}
      {matrix ? <span className="z-otp__seal" aria-hidden="true" /> : null}
      {matrix ? <span className="z-otp__label">{labels.verified}</span> : null}
    </div>
  );
}
