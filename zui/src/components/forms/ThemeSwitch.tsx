"use client";
import { useRef, type ComponentProps, type CSSProperties, type Ref } from "react";
import { cx } from "../../cx";
import { otherTheme, THEME_SWITCH_LABELS, themeValue, type ThemeValue } from "../../core/theme-switch";
import { playThemeSwitch, stopThemeSwitch, themeSwitchParticles } from "../../core/theme-switch-runtime";
import { useLocale } from "../../locale";
import { useControllable, useIsoLayoutEffect } from "../../primitives/hooks";
import { withRef } from "../../react-compat";
import { useMergedRef } from "../../refs";

export interface ThemeSwitchProps extends Omit<ComponentProps<"button">, "value" | "defaultValue" | "onChange" | "children"> {
  /** Tema mostrado (controlado). */
  value?: ThemeValue;
  /** Tema inicial cuando no se controla. */
  defaultValue?: ThemeValue;
  /** Avisa del tema elegido. El componente no cambia el tema de la página: lo decide la aplicación. */
  onValueChange?: (value: ThemeValue) => void;
  /** Nombre accesible. Describe el estado activado (por defecto, «Dark theme» en el idioma activo). */
  label?: string;
  size?: "sm" | "md" | "lg";
  ref?: Ref<HTMLButtonElement>;
}

/**
 * Interruptor de tema: luna de píxeles en oscuro, sol en claro. Es un `role="switch"` cuyo estado activado es el tema
 * oscuro. Al cambiar, los píxeles se dispersan y se reagrupan en el otro icono mientras el pulgar se desliza.
 */
export const ThemeSwitch = withRef(function ThemeSwitch({
  value: valueProp,
  defaultValue = "dark",
  onValueChange,
  label,
  size = "md",
  className,
  disabled,
  onClick,
  ref,
  ...rest
}: ThemeSwitchProps) {
  const labels = useLocale().messages("themeSwitch", THEME_SWITCH_LABELS);
  // Un valor que no es "light" se lee como oscuro; `null` (sin valor) deja el interruptor sin controlar.
  const controlled = valueProp === undefined || valueProp === null ? undefined : themeValue(valueProp);
  const [value, setValue] = useControllable<ThemeValue>(controlled, themeValue(defaultValue), onValueChange);
  const own = useRef<HTMLButtonElement>(null);
  const merged = useMergedRef(own, ref);
  const shown = useRef(value);
  useIsoLayoutEffect(() => {
    const el = own.current;
    if (el && shown.current !== value) playThemeSwitch(el, shown.current, value);
    shown.current = value;
  }, [value]);
  useIsoLayoutEffect(
    () => () => {
      if (own.current) stopThemeSwitch(own.current);
    },
    [],
  );
  return (
    <button
      type="button"
      role="switch"
      aria-label={label ?? labels.label}
      {...rest}
      ref={merged}
      aria-checked={value === "dark"}
      className={cx("z-theme-switch", className)}
      data-state={value}
      data-size={size}
      disabled={disabled}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) setValue(otherTheme(value));
      }}
    >
      <span className="z-theme-switch__thumb" aria-hidden="true">
        <span className="z-theme-switch__rim" />
        <span className="z-theme-switch__icon">
          {themeSwitchParticles().map((p, i) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: las partículas son fijas; cada una es su posición.
              key={i}
              className="z-theme-switch__px"
              style={
                {
                  "--z-mx": p.moon.x,
                  "--z-my": p.moon.y,
                  "--z-mo": p.moon.tone,
                  "--z-sx": p.sun.x,
                  "--z-sy": p.sun.y,
                  "--z-so": p.sun.tone,
                } as CSSProperties
              }
            />
          ))}
        </span>
      </span>
    </button>
  );
});
