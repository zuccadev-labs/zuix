// Componentes disponibles en cualquier .mdx sin importarlos.
import { translate } from "@docusaurus/Translate";
import MDXComponents from "@theme-original/MDXComponents";
import { type ComponentProps, Fragment, useEffect, useRef, useState } from "react";
import { Icon } from "@zuccadev-labs/zuix-zicon/core";
import { Alert, Badge, Button, Callout, Card, CardHeader, Carousel, Kbd, Panel, StatTile, Stepper, Tabs } from "@zuccadev-labs/zuix-zui";
import "@zuccadev-labs/zuix-zui/styles/components/alert.css";
import "@zuccadev-labs/zuix-zui/styles/components/badge.css";
import "@zuccadev-labs/zuix-zui/styles/components/button.css";
import "@zuccadev-labs/zuix-zui/styles/components/callout.css";
import "@zuccadev-labs/zuix-zui/styles/components/card.css";
import "@zuccadev-labs/zuix-zui/styles/components/card-header.css";
import "@zuccadev-labs/zuix-zui/styles/components/carousel.css";
import "@zuccadev-labs/zuix-zui/styles/components/kbd.css";
import "@zuccadev-labs/zuix-zui/styles/components/panel.css";
import "@zuccadev-labs/zuix-zui/styles/components/stat-tile.css";
import "@zuccadev-labs/zuix-zui/styles/components/stepper.css";
import "@zuccadev-labs/zuix-zui/styles/components/tabs.css";
import { Grid, Inline, Stack } from "@zuccadev-labs/zuix-zout";
import { DocMeta } from "../components/DocMeta";
import { PackageInstall } from "../components/PackageInstall";

// Las casillas de una lista de tareas (`- [ ]`) llegan sin nombre accesible: un lector de pantalla solo
// diría "casilla, no disponible". Se les pone su estado como nombre.
function TaskCheckbox(props: ComponentProps<"input">) {
  if (props.type !== "checkbox") return <input {...props} />;
  const label = props.checked
    ? translate({ id: "zudocs.task.done", message: "Hecho", description: "Accessible name of a checked task list item" })
    : translate({ id: "zudocs.task.pending", message: "Pendiente", description: "Accessible name of an unchecked task list item" });
  return <input {...props} aria-label={label} />;
}

/**
 * Marca en `data-scroll-edges` el lado del marco con contenido oculto ("start", "end" o los dos); la hoja de zui lo
 * difumina, así se ve que la tabla sigue. Holgura de 8 px, como en las tiras de zui.
 */
function useScrollEdges() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const hidden = el.scrollWidth - el.clientWidth;
      const at = Math.abs(el.scrollLeft);
      const value = hidden <= 8 ? "" : [at > 8 ? "start" : "", at < hidden - 8 ? "end" : ""].filter(Boolean).join(" ");
      if (value) el.setAttribute("data-scroll-edges", value);
      else el.removeAttribute("data-scroll-edges");
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    ro?.observe(el);
    if (el.firstElementChild) ro?.observe(el.firstElementChild);
    return () => {
      el.removeEventListener("scroll", update);
      ro?.disconnect();
    };
  }, []);
  return ref;
}

/**
 * Código en línea con puntos de corte tras `/`, `.`, `-` y `_`: una ruta larga parte entre sus piezas
 * («tokens/compat/<proyecto>.inventory.<wbr>json») y no dentro de una palabra. El de bloque (con clase de lenguaje o
 * varias líneas) sigue al componente del tema.
 */
function Code(props: ComponentProps<"code">) {
  const { children, className } = props;
  if (className || typeof children !== "string" || children.includes("\n")) return <MDXComponents.code {...props} />;
  const parts = children.split(/(?<=[/._-])/);
  return (
    <code {...props}>
      {parts.map((part, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: piezas de un texto fijo
        <Fragment key={i}>
          {i ? <wbr /> : null}
          {part}
        </Fragment>
      ))}
    </code>
  );
}

/** Texto del encabezado que precede a `el` en el documento (sin el ancla «#» del tema), o "" si no hay. */
function headingBefore(el: Element): string {
  const headings = [...document.querySelectorAll("article h1, article h2, article h3, article h4, article h5, article h6")];
  const previous = headings.filter((h) => h.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING).at(-1);
  if (!previous) return "";
  const copy = previous.cloneNode(true) as Element;
  for (const anchor of copy.querySelectorAll(".hash-link")) anchor.remove();
  return (copy.textContent ?? "").replace(/\s+/g, " ").trim();
}

/** «Tabla: Encabezado», con el número de orden si no es la primera bajo ese encabezado. */
const tableName = (prefix: string, heading: string, index: number) =>
  `${heading ? `${prefix}: ${heading}` : prefix}${index > 1 ? ` (${index})` : ""}`;

// Una tabla ancha se desplaza dentro de su marco, que es enfocable para poder desplazarla con el teclado. El marco es
// una región y cada región de la página necesita un nombre distinto: se nombra por el encabezado de su sección y, si
// hay varias bajo el mismo, con su número de orden. En los documentos el nombre llega de la compilación
// (scripts/remark-table-names.mjs, `data-heading` y `data-index`); en otra página (.mdx de src/pages) se calcula al montar.
function Table({
  "data-heading": heading,
  "data-index": index,
  ...props
}: ComponentProps<"table"> & { "data-heading"?: string; "data-index"?: number }) {
  const ref = useScrollEdges();
  const prefix = translate({ id: "zudocs.table.label", message: "Tabla", description: "Accessible name of a scrollable table region" });
  const [label, setLabel] = useState(heading === undefined ? prefix : tableName(prefix, heading, Number(index) || 1));
  useEffect(() => {
    const el = ref.current;
    if (!el || heading !== undefined) return;
    const own = headingBefore(el);
    const same = [...document.querySelectorAll(".zd-table:not(.zd-table--props)")].filter(
      (other) => other === el || headingBefore(other) === own,
    );
    setLabel(tableName(prefix, own, same.indexOf(el) + 1));
  }, [heading, prefix, ref]);
  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: región desplazable; sin foco no se podría recorrer con el teclado
    <div ref={ref} className="zd-table" role="region" aria-label={label} tabIndex={0}>
      <table {...props} />
    </div>
  );
}

export default {
  ...MDXComponents,
  input: TaskCheckbox,
  code: Code,
  table: Table,
  DocMeta,
  PackageInstall,
  Icon,
  Alert,
  Badge,
  Button,
  Callout,
  Card,
  CardHeader,
  Carousel,
  Kbd,
  Panel,
  StatTile,
  Stepper,
  Tabs,
  Grid,
  Inline,
  Stack,
};
