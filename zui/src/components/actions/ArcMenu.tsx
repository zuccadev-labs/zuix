"use client";
import { useId, useRef, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { Icon, type IconName } from "@zuccadev-labs/zuix-zicon/core";
import { arcPositions } from "../../core/arc-menu";
import { colorVar } from "../../core/diagram";
import { cx } from "../../cx";
import { popoverTarget } from "../../react-compat";

export interface ArcMenuItem {
  value: string;
  /** Nombre del destino: se lee siempre y se ve en el centro del disco al señalarlo. */
  label: string;
  icon: IconName;
  /** Trazo del icono. Por defecto `outline`. */
  iconVariant?: "outline" | "solid";
  /** Dibujo propio en lugar del icono (un avatar, un logotipo). Decorativo: el nombre lo da `label`. */
  media?: ReactNode;
  /** Color del botón: tono (`accent`, `success`…), token (`chart-3`) o color libre. */
  color?: string;
  /** Con `href`, el destino es un enlace. */
  href?: string;
  disabled?: boolean;
  onSelect?: () => void;
}

export interface ArcMenuProps {
  /** De tres a siete destinos. */
  items: ArcMenuItem[];
  /** Destino actual: va relleno y su nombre se ve en el centro. */
  value?: string;
  onValueChange?: (value: string) => void;
  /** Nombre de la navegación y del botón que la abre. */
  label: string;
  /** Nombre del botón que la cierra. */
  closeLabel?: string;
  /** Icono del botón fino. */
  icon?: IconName;
  /** Forma de los botones del arco. */
  shape?: "circle" | "rounded";
  /** `fixed` (por defecto): el botón fino va pegado al borde inferior de la ventana (móntalo fuera de un panel con desenfoque o `transform`, que pasaría a ser su referencia); `static`, en su sitio. */
  position?: "fixed" | "static";
  className?: string;
  id?: string;
}

/**
 * Menú en arco: un botón fino en el borde inferior abre medio disco con los destinos repartidos sobre su curva. Es una
 * navegación en un `[popover]` nativo: Escape y un clic fuera la cierran y el foco vuelve al botón, sin código.
 */
export function ArcMenu({
  items,
  value,
  onValueChange,
  label,
  closeLabel = "Close",
  icon = "bars-2",
  shape = "circle",
  position = "fixed",
  className,
  id,
}: ArcMenuProps) {
  const auto = useId();
  const panelId = `${id ?? auto}-arc`;
  const panel = useRef<HTMLElement>(null);
  const spots = arcPositions(items.length);
  const pick = (item: ArcMenuItem) => (event: MouseEvent) => {
    item.onSelect?.();
    onValueChange?.(item.value);
    // Con una tecla modificadora el enlace se abre aparte: el menú sigue a la vista.
    if (!event.metaKey && !event.ctrlKey && !event.shiftKey) panel.current?.hidePopover();
  };
  return (
    <div className={cx("z-arc-menu", className)} id={id} data-position={position}>
      <button type="button" className="z-arc-menu__handle" aria-label={label} title={label} {...popoverTarget(panelId)}>
        <Icon name={icon} size={20} />
      </button>
      <nav ref={panel} id={panelId} popover="auto" className="z-arc-menu__panel" aria-label={label} data-shape={shape}>
        <button type="button" className="z-arc-menu__close" aria-label={closeLabel} title={closeLabel} {...popoverTarget(panelId, "hide")}>
          <Icon name={icon} size={20} />
        </button>
        <ul className="z-arc-menu__list">
          {items.map((item, i) => {
            const body = (
              <>
                <span className="z-arc-menu__icon" aria-hidden="true">
                  {item.media ?? <Icon name={item.icon} variant={item.iconVariant} size={22} />}
                </span>
                <span className="z-arc-menu__label">{item.label}</span>
              </>
            );
            const color = colorVar(item.color);
            const current = item.value === value ? "page" : undefined;
            const shared = { className: "z-arc-menu__item", "aria-current": current, onClick: pick(item) } as const;
            return (
              <li
                key={item.value}
                className="z-arc-menu__spot"
                style={{ "--x": spots[i]!.x, "--y": spots[i]!.y, ...(color ? { "--z-arc-color": color } : {}) } as CSSProperties}
                data-color={color ? "" : undefined}
              >
                {item.href && !item.disabled ? (
                  <a {...shared} href={item.href}>
                    {body}
                  </a>
                ) : (
                  <button {...shared} type="button" disabled={item.disabled}>
                    {body}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
