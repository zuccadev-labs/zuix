import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../cx";
import type { PartAttributes } from "./parts";

export type TitleBarRegion = "brand" | "center" | "actions" | "window";

export interface TitleBarProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
  /** Logo, a la izquierda. */
  brand?: ReactNode;
  /** Contenido central: pestañas, título o buscador. */
  children?: ReactNode;
  /** Acciones a la derecha. */
  actions?: ReactNode;
  /** Botones de ventana (minimizar, maximizar, cerrar); los aporta la aplicación. */
  windowControls?: ReactNode;
  /**
   * Elemento raíz. `header` (por defecto) es la cabecera de la aplicación: fuera de `main`, `section` o
   * `article` el navegador la expone como región `banner`. `div` para una barra que no lo es (un Shell
   * anidado, una segunda ventana en la misma página).
   */
  as?: "header" | "div";
  /** Atributos de cada envoltura de región (`.z-titlebar__brand`, `__center`, `__actions`, `__window`). */
  regionProps?: Partial<Record<TitleBarRegion, PartAttributes>>;
  /**
   * Atributo de zona de arrastre de la ventana, p. ej. `"data-tauri-drag-region"`. Se pone en la raíz y en las
   * envolturas de región: un atributo de arrastre que no es recursivo solo actúa sobre el elemento que recibe el
   * clic, y así el relleno de la barra y los huecos entre regiones también mueven la ventana.
   */
  dragRegion?: `data-${string}`;
}

/**
 * Barra de título para ventanas sin marco. Transparente sobre el fondo de la aplicación.
 * La zona de arrastre se marca con `dragRegion`, o con atributos en la raíz y en `regionProps`.
 * Origen: barra de título de zutool.
 */
export function TitleBar({
  brand,
  children,
  actions,
  windowControls,
  as: Tag = "header",
  regionProps,
  dragRegion,
  className,
  ...rest
}: TitleBarProps) {
  const drag = dragRegion ? { [dragRegion]: "" } : undefined;
  const region = (name: TitleBarRegion, content: ReactNode) => {
    const own = regionProps?.[name];
    return (
      <div {...drag} {...own} className={cx(`z-titlebar__${name}`, own?.className)}>
        {content}
      </div>
    );
  };
  return (
    <Tag {...drag} {...rest} className={cx("z-titlebar", className)}>
      {brand ? region("brand", brand) : null}
      {region("center", children)}
      {actions ? region("actions", actions) : null}
      {windowControls ? region("window", windowControls) : null}
    </Tag>
  );
}
