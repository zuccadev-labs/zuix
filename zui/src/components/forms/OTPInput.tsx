"use client";
import { useEffect, useRef, useState, type ClipboardEvent, type CSSProperties, type KeyboardEvent } from "react";
import { otpBreaks, otpClean, placeOtpGlow, popOtpEntries } from "../../core/otp";
import { cx } from "../../cx";
import { useIsoLayoutEffect } from "../../primitives/hooks";
import { useFieldControl, useFieldLabel } from "./Field";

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
  /**
   * `glass`: casillas de cristal con movimiento (halo que sigue al foco, entrada de cada carácter, barrido al
   * completar, sacudida con `invalid`). Con movimiento reducido, los mismos estados sin animación.
   */
  surface?: "solid" | "glass";
  invalid?: boolean;
  /** Código aceptado: tinte de éxito y, en cristal, un pulso. */
  success?: boolean;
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
  className?: string;
}

/** Código de un solo uso en casillas: avance automático, retroceso, flechas y pegado. */
export function OTPInput({
  length = 6,
  value,
  defaultValue = "",
  onChange,
  onComplete,
  mode = "numeric",
  mask,
  size = "md",
  surface = "solid",
  invalid,
  success,
  disabled,
  autoFocus,
  label,
  cellLabel = (position, total) => `Character ${position} of ${total}`,
  name,
  groups,
  placeholder,
  className,
}: OTPInputProps) {
  // Posiciones tras las que va un separador (fin de cada grupo salvo el último).
  const breaks = otpBreaks(length, groups);
  const glass = surface === "glass";
  const { invalid: isInvalid, "aria-describedby": describedBy } = useFieldControl({ invalid });
  // Dentro de un Field con etiqueta, el grupo se nombra con ella; si no, con `label`.
  const fieldLabel = useFieldLabel();
  const named = label === undefined && fieldLabel ? { "aria-labelledby": fieldLabel } : { "aria-label": label ?? "Verification code" };
  const [inner, setInner] = useState(defaultValue);
  const cells = useRef<Array<HTMLInputElement | null>>([]);
  const group = useRef<HTMLDivElement | null>(null);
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
    const node = group.current;
    if (!glass || !node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => placeOtpGlow(node));
    observer.observe(node);
    return () => observer.disconnect();
  }, [glass]);

  const commit = (next: string) => {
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

  return (
    <div
      ref={group}
      role="group"
      {...named}
      aria-describedby={describedBy}
      className={cx("z-otp", className)}
      data-size={size}
      data-surface={glass ? "glass" : undefined}
      data-invalid={isInvalid || undefined}
      data-success={success || undefined}
      data-complete={current.length === length || undefined}
    >
      {Array.from({ length }, (_, index) => [
        // biome-ignore lint/suspicious/noArrayIndexKey: el separador va tras una posición fija del código.
        breaks.has(index) ? <span key={`separator-${index}`} className="z-otp__separator" aria-hidden="true" /> : null,
        <input
          // biome-ignore lint/suspicious/noArrayIndexKey: una casilla es su posición en el código; la lista solo cambia de longitud.
          key={index}
          ref={(node) => {
            cells.current[index] = node;
          }}
          className="z-otp__cell"
          // Posición de la casilla: retrasa su entrada en cascada al montarse.
          style={glass ? ({ "--z-otp-i": index } as CSSProperties) : undefined}
          data-filled={current[index] ? "" : undefined}
          type={mask ? "password" : "text"}
          inputMode={mode === "numeric" ? "numeric" : "text"}
          autoComplete={index === 0 ? "one-time-code" : "off"}
          // biome-ignore lint/a11y/noAutofocus: es opcional y lo decide quien usa el componente (prop `autoFocus`, desactivada por defecto), para pantallas cuyo único fin es escribir el código.
          autoFocus={autoFocus && index === 0}
          maxLength={length}
          value={current[index] ?? ""}
          disabled={disabled}
          aria-label={cellLabel(index + 1, length)}
          aria-invalid={isInvalid || undefined}
          onChange={(event) => handleInput(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={handlePaste}
          onFocus={(event) => {
            event.target.select();
            if (glass && group.current) placeOtpGlow(group.current, event.target);
          }}
          placeholder={placeholder}
        />,
      ])}
      {glass ? <span className="z-otp__glow" aria-hidden="true" /> : null}
      {name ? <input type="hidden" name={name} value={current} /> : null}
    </div>
  );
}
