"use client";
import { useId, useState, type HTMLAttributes, type ReactNode } from "react";
import { Icon } from "@zuccadev-labs/zuix-zicon/core";
import { cx } from "../cx";
import { SidebarContext } from "./sidebar-context";
import { useShellPanel } from "./shell-panel-context";
import type { PartAttributes } from "./parts";

export interface SidePanelProps {
  title?: ReactNode;
  subtitle?: ReactNode;
  /** Acciones a la derecha del título. */
  actions?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** Relleno interior del cuerpo. Por defecto, true. */
  padded?: boolean;
  className?: string;
}

/** Andamiaje de un panel lateral: barra de título, cuerpo con desplazamiento y pie. Origen: Panel de zutool. */
export function SidePanel({ title, subtitle, actions, children, footer, padded = true, className }: SidePanelProps) {
  return (
    <section className={cx("z-sidepanel", className)}>
      {title || actions ? (
        <div className="z-sidepanel__head">
          <div className="z-sidepanel__titles">
            {title ? <div className="z-sidepanel__title">{title}</div> : null}
            {subtitle ? <div className="z-sidepanel__subtitle">{subtitle}</div> : null}
          </div>
          {actions ? <div className="z-sidepanel__actions">{actions}</div> : null}
        </div>
      ) : null}
      <div className="z-sidepanel__body" data-padded={padded || undefined}>
        {children}
      </div>
      {footer ? <div className="z-sidepanel__foot">{footer}</div> : null}
    </section>
  );
}

export interface SidebarSectionProps extends Omit<HTMLAttributes<HTMLElement>, "title" | "children"> {
  title: ReactNode;
  /** Icono delante del título. */
  icon?: ReactNode;
  /** Contador junto al título. */
  count?: number;
  /** Cuándo se ve el contador: siempre (por defecto) o solo con la sección plegada. */
  countWhen?: "always" | "folded";
  actions?: ReactNode;
  children: ReactNode;
  /** Controlado. Sin valor, la sección gestiona su propio estado. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** La sección abierta reparte el alto libre con las demás. */
  grow?: boolean;
  /**
   * Sustituye el chevron de plegado. Una función recibe si la sección está abierta. Con un indicador propio, el
   * modo sin framework no lo cambia al plegar: si debe cambiar, que lo haga la aplicación o la hoja con `[data-open]`.
   */
  chevron?: ReactNode | ((open: boolean) => ReactNode);
  /**
   * Atributos del botón de plegar: `aria-label` o `title` distintos del título, anclas de un recorrido guiado.
   * `aria-expanded` y `aria-controls` los pone la sección.
   */
  foldProps?: PartAttributes;
  /** No monta los hijos mientras la sección está plegada (p. ej. si sondean datos). Por defecto se montan ocultos. */
  unmountWhenClosed?: boolean;
}

/** Sección plegable de una sidebar en acordeón. Origen: barra izquierda de zutool. */
export function SidebarSection({
  title,
  icon,
  count,
  countWhen = "always",
  actions,
  children,
  open,
  defaultOpen = true,
  onOpenChange,
  grow,
  chevron,
  foldProps,
  unmountWhenClosed,
  className,
  ...rest
}: SidebarSectionProps) {
  const [inner, setInner] = useState(defaultOpen);
  const isOpen = open ?? inner;
  const id = useId();
  const toggle = () => {
    const next = !isOpen;
    if (open === undefined) setInner(next);
    onOpenChange?.(next);
  };
  const indicator =
    chevron === undefined ? (
      <Icon name={isOpen ? "chevron-down-small" : "chevron-right-small"} size={12} />
    ) : typeof chevron === "function" ? (
      chevron(isOpen)
    ) : (
      chevron
    );
  return (
    <section {...rest} className={cx("z-sidebar__section", className)} data-open={isOpen || undefined} data-grow={grow || undefined}>
      <div className="z-sidebar__head">
        <button
          type="button"
          {...foldProps}
          className={cx("z-sidebar__fold", foldProps?.className)}
          aria-expanded={isOpen}
          aria-controls={id}
          onClick={(e) => {
            foldProps?.onClick?.(e);
            if (!e.defaultPrevented) toggle();
          }}
        >
          {indicator}
          {icon ? <span className="z-sidebar__icon">{icon}</span> : null}
          <span className="z-sidebar__title">{title}</span>
          {count !== undefined ? (
            <span className="z-sidebar__count" data-when={countWhen === "folded" ? "folded" : undefined}>
              {count}
            </span>
          ) : null}
        </button>
        {actions ? <div className="z-sidebar__actions">{actions}</div> : null}
      </div>
      <div className="z-sidebar__body" id={id} hidden={!isOpen}>
        {unmountWhenClosed && !isOpen ? null : children}
      </div>
    </section>
  );
}

export interface SidebarProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  children: ReactNode;
  footer?: ReactNode;
  /**
   * Plegada a iconos: los `SidebarItem` muestran solo el icono (con tooltip), las cabeceras de sección se ocultan y
   * un item con submenú lo abre como panel flotante. Se alterna con `SidebarTrigger`. Sin valor, se pliega cuando el
   * panel del Shell que la contiene está en la variante `rail` de sus ajustes por clase.
   */
  collapsed?: boolean;
  /** Id del contenedor: `SidebarTrigger` lo nombra en `aria-controls`. */
  id?: string;
  className?: string;
}

/** Contenedor de secciones de sidebar, con pie opcional fijo abajo. Plegable a iconos con `collapsed`. */
export function Sidebar({ children, footer, collapsed: collapsedProp, id, className, ...rest }: SidebarProps) {
  const { rail } = useShellPanel();
  const collapsed = collapsedProp ?? rail;
  return (
    <SidebarContext.Provider value={{ collapsed, depth: 0 }}>
      <div {...rest} id={id} className={cx("z-sidebar", className)} data-collapsed={collapsed || undefined}>
        <div className="z-sidebar__sections">{children}</div>
        {footer ? <div className="z-sidebar__foot">{footer}</div> : null}
      </div>
    </SidebarContext.Provider>
  );
}
