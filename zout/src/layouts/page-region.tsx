"use client";
// Page: la región desplazable del área principal del Shell. Su nombre accesible sigue el idioma de LocaleProvider.
import type { ReactNode } from "react";
import { cx } from "../cx";
import { useZoutLocale } from "../locale";
import { PAGE_LABELS } from "../pages";
import { Container, type ContainerProps } from "./Page";

export interface PageProps {
  header?: ReactNode;
  children: ReactNode;
  width?: ContainerProps["width"];
  /**
   * Nombre accesible de la región desplazable. La página es enfocable (`tabindex="0"`) para que el teclado pueda
   * desplazarla aunque no tenga controles. Por defecto, el texto `page.content` del idioma vigente
   * («Page content» en inglés, «Contenido de la página» en español).
   */
  label?: string;
  className?: string;
}

/** Página con desplazamiento propio dentro del área principal del Shell. */
export function Page({ header, children, width = "content", label, className }: PageProps) {
  const { content } = useZoutLocale().messages("page", PAGE_LABELS);
  const name = label ?? content;
  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: región desplazable; sin foco el teclado no podría desplazarla (WCAG 2.1.1).
    <div className={cx("z-page", className)} role="region" aria-label={name} tabIndex={0}>
      <Container width={width}>
        {header}
        <div className="z-page__body">{children}</div>
      </Container>
    </div>
  );
}
