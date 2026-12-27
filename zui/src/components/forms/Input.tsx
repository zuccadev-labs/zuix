"use client";
import type { InputHTMLAttributes, ReactNode, Ref } from "react";
import { Icon, type IconName } from "@zuccadev-labs/zuix-zicon/core";
import { cx } from "../../cx";
import { ICON_SIZE, type ControlSize } from "../actions/types";
import { useFieldControl, useFieldFloating } from "./Field";
import { withRef } from "../../react-compat";

/** Aspecto de un campo de texto: contorno, relleno con línea de base o solo la línea. */
export type FieldVariant = "outline" | "filled" | "underline";

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> {
  size?: ControlSize;
  /** Tipo de campo: `outline` (por defecto), `filled` o `underline`. */
  variant?: FieldVariant;
  invalid?: boolean;
  /** Icono decorativo a la izquierda. */
  icon?: IconName;
  /** Contenido a la derecha (unidad, botón, atajo). */
  trailing?: ReactNode;
  /** Tipografía monoespaciada (rutas, claves, códigos). */
  mono?: boolean;
  /** Clase del `<input>`; `className` va a la envoltura. */
  inputClassName?: string;
  ref?: Ref<HTMLInputElement>;
}

export const Input = withRef(function Input({
  size = "md",
  variant = "outline",
  invalid,
  icon,
  trailing,
  mono,
  className,
  inputClassName,
  id,
  required,
  "aria-describedby": describedBy,
  ...rest
}: InputProps) {
  const { invalid: isInvalid, ...control } = useFieldControl({ id, invalid, required, "aria-describedby": describedBy });
  // Con etiqueta flotante, un marcador vacío deja a CSS saber si el campo está vacío (`:placeholder-shown`).
  const floating = useFieldFloating();
  return (
    <span
      className={cx("z-input", className)}
      data-size={size}
      data-variant={variant === "outline" ? undefined : variant}
      data-invalid={isInvalid || undefined}
      data-disabled={rest.disabled || undefined}
      data-mono={mono || undefined}
    >
      {icon ? (
        <span className="z-input__icon">
          <Icon name={icon} size={ICON_SIZE[size]} />
        </span>
      ) : null}
      <input
        {...rest}
        {...control}
        placeholder={rest.placeholder ?? (floating ? " " : undefined)}
        className={cx("z-input__control", inputClassName)}
      />
      {trailing ? <span className="z-input__trailing">{trailing}</span> : null}
    </span>
  );
});
