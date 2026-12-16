"use client";
import { Icon } from "@zuccadev-labs/zuix-zicon/core";
import { Fragment, type MouseEvent, type ReactNode } from "react";
import { clampPage, pageRange, pageTotal } from "../../core/pagination";
import { cx } from "../../cx";

export interface PaginationProps {
  /** Página actual, desde 1. */
  page: number;
  pageCount: number;
  /**
   * Se llama al elegir una página. Con `getHref`, un clic sin teclas modificadoras se queda en la aplicación (navegación
   * en cliente) y Ctrl, ⌘, Mayús o el botón central siguen el enlace como siempre.
   */
  onPageChange?: (page: number) => void;
  /**
   * URL de cada página. Con ella la paginación son enlaces (`<a href>`) que un buscador puede seguir y que funcionan sin
   * JavaScript; anterior y siguiente llevan `rel="prev"` y `rel="next"`. Sin ella, botones.
   */
  getHref?: (page: number) => string;
  /** Páginas visibles a cada lado de la actual. */
  siblingCount?: number;
  size?: "sm" | "md";
  label?: string;
  previousLabel?: string;
  nextLabel?: string;
  /** Nombre accesible de cada botón de página. */
  pageLabel?: (page: number) => string;
  className?: string;
}

export function Pagination({
  page,
  pageCount,
  onPageChange,
  getHref,
  siblingCount = 1,
  size = "md",
  label = "Pagination",
  previousLabel = "Previous page",
  nextLabel = "Next page",
  pageLabel = (n) => `Page ${n}`,
  className,
}: PaginationProps) {
  // Un total no numérico cuenta como una página; la página se redondea y se acota, igual que `setPage` en el modo DOM.
  const count = pageTotal(pageCount);
  const current = clampPage(page, count);
  const go = (next: number) => {
    if (next !== current && next >= 1 && next <= count) onPageChange?.(next);
  };
  // Un clic normal sobre un enlace se queda en la aplicación si ella gestiona el cambio; con modificadores, el enlace manda.
  const follow = (next: number) => (event: MouseEvent) => {
    if (!onPageChange || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    go(next);
  };
  const control = (n: number, props: { label: string; current?: boolean; disabled?: boolean; rel?: string }, children: ReactNode) => {
    if (getHref)
      return (
        // Un extremo sin destino es un enlace sin href, fuera del orden de tabulación, como un botón deshabilitado.
        <a
          className="z-pagination__btn"
          href={props.disabled ? undefined : getHref(n)}
          rel={props.disabled ? undefined : props.rel}
          role={props.disabled ? "link" : undefined}
          aria-label={props.label}
          aria-current={props.current ? "page" : undefined}
          aria-disabled={props.disabled ? "true" : undefined}
          onClick={props.disabled ? undefined : follow(n)}
        >
          {children}
        </a>
      );
    return (
      <button
        type="button"
        className="z-pagination__btn"
        aria-label={props.label}
        aria-current={props.current ? "page" : undefined}
        disabled={props.disabled}
        onClick={() => go(n)}
      >
        {children}
      </button>
    );
  };
  // Un hueco se identifica por la página que lo precede: es el mismo hueco mientras siga en el mismo punto de la serie.
  const entries: Array<{ key: string; n: number }> = [];
  for (const n of pageRange(current, count, Math.max(0, Math.floor(siblingCount) || 0))) {
    entries.push({ key: n === 0 ? `gap-after-${entries[entries.length - 1]?.n ?? 0}` : `page-${n}`, n });
  }
  return (
    <nav aria-label={label} className={cx("z-pagination", className)} data-size={size}>
      {control(current - 1, { label: previousLabel, disabled: current <= 1, rel: "prev" }, <Icon name="chevron-left" size={14} />)}
      {entries.map(({ key, n }) =>
        n === 0 ? (
          <span key={key} className="z-pagination__gap" aria-hidden="true">
            …
          </span>
        ) : (
          <Fragment key={key}>{control(n, { label: pageLabel(n), current: n === current }, n)}</Fragment>
        ),
      )}
      {control(current + 1, { label: nextLabel, disabled: current >= count, rel: "next" }, <Icon name="chevron-right" size={14} />)}
    </nav>
  );
}
