"use client";
import type { HTMLAttributes, ReactNode, Ref } from "react";
import { cx } from "../../cx";
import type { PatternName } from "../../core/pattern";
import { withRef } from "../../react-compat";
import { Backdrop, type BackdropMotion, type BackdropProps } from "./Backdrop";

export interface WallpaperProps extends HTMLAttributes<HTMLDivElement> {
  /** Dibujo de la escena (core/pattern). Por defecto, triángulos. */
  pattern?: PatternName;
  /** Semilla del dibujo: la misma da siempre el mismo. */
  seed?: number | string;
  /** Movimiento de la escena (`parallax` por defecto). Nunca con movimiento reducido; en pausa fuera de pantalla. */
  motion?: BackdropMotion;
  /** Escena quieta. */
  still?: boolean;
  /** Cuánto se nota el dibujo: `strong` bajo un cristal y `subtle` sin él, por defecto. */
  intensity?: BackdropProps["intensity"];
  /**
   * Cristal sobre la escena: `emerald` (por defecto, teñido del tono `wallpaper-hue`), `clear` (el cristal de la
   * suite) o `none` (sin cristal: el contenido va en sus propias superficies).
   */
  glass?: "emerald" | "clear" | "none";
  /** Fija la escena y el cristal a la ventana: fondo de pantalla de la página entera, quieto al desplazarse. */
  fixed?: boolean;
  children?: ReactNode;
  ref?: Ref<HTMLDivElement>;
}

/**
 * Fondo de pantalla: una escena animada (patrón con semilla sobre el lienzo, con dos resplandores del tono) detrás de
 * un cristal esmeralda, y el contenido encima. Sirve para una tarjeta, una sección o, con `fixed`, la página entera.
 * La escena y el cristal son `aria-hidden` y no reciben el puntero.
 */
export const Wallpaper = withRef(function Wallpaper({
  pattern = "triangles",
  seed,
  motion = "parallax",
  still,
  intensity,
  glass = "emerald",
  fixed,
  className,
  children,
  ref,
  ...rest
}: WallpaperProps) {
  return (
    <div {...rest} ref={ref} className={cx("z-wallpaper", className)} data-glass={glass} data-fixed={fixed ? "" : undefined}>
      <Backdrop
        className="z-wallpaper__scene"
        aria-hidden="true"
        pattern={pattern}
        seed={seed}
        intensity={intensity ?? (glass === "none" ? "subtle" : "strong")}
        fade="none"
        animated={!still}
        motion={motion}
      />
      {glass === "none" ? null : <div className="z-wallpaper__glass" aria-hidden="true" />}
      <div className="z-wallpaper__content">{children}</div>
    </div>
  );
});
