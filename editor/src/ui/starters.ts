// Con qué se empieza una sección: estructuras vacías y secciones ya montadas. Los ids son provisionales: quien inserta
// los cambia con `withNewIds`.
import type { IconName } from "@zuccadev-labs/zuix-zicon";
import type { CatalogBlock, ElementNode, JsonValue, PageNode } from "@zuccadev-labs/zuix-zui/editor";
import { blockOf } from "./model";

export interface Starter {
  id: string;
  title: string;
  icon: IconName;
  /** Cuántas columnas dibujar en su miniatura. */
  columns?: number;
  node: ElementNode;
}

type Kids = string | PageNode[];
let next = 0;
const id = () => `s${next++}`;
const list = (kids: Kids): PageNode[] => (typeof kids === "string" ? [{ id: id(), type: "#text", text: kids }] : kids);
const el = (type: string, props: Record<string, JsonValue> = {}, kids?: Kids, slots?: Record<string, Kids>): ElementNode => ({
  id: id(),
  type,
  ...(Object.keys(props).length ? { props } : {}),
  ...(kids ? { children: list(kids) } : {}),
  ...(slots ? { slots: Object.fromEntries(Object.entries(slots).map(([name, value]) => [name, list(value)])) } : {}),
});
const section = (...kids: PageNode[]): ElementNode => ({
  ...el("Section", {}, kids),
  style: { paddingBlock: "space-10", paddingInline: "space-6" },
});
/** El primer ejemplo del catálogo de un bloque que se inserta ya montado. */
const example = (type: string) => blockOf(type)?.presets.find((p) => p.node)?.node as ElementNode;

/** Con qué llega un bloque básico: el ejemplo del catálogo es de una aplicación en inglés. */
const FRESH: Record<string, () => PageNode> = {
  Heading: () => el("Heading", { level: 2 }, "Escribe aquí el título"),
  Paragraph: () => el("Paragraph", {}, "Escribe aquí el texto. Haz doble clic para cambiarlo."),
  Button: () => el("Button", { variant: "primary" }, "Pulsa aquí"),
  Card: () =>
    el("Card", {}, [el("CardHeader", {}, undefined, { title: "Título de la tarjeta" }), el("Paragraph", {}, "Escribe aquí el texto.")]),
  List: () =>
    el(
      "List",
      {},
      ["Primer punto", "Segundo punto", "Tercer punto"].map((text) => el("ListItem", {}, text)),
    ),
  Quote: () => el("Quote", {}, "Escribe aquí la cita."),
};
export const freshNode = (block: CatalogBlock): PageNode | undefined => FRESH[block.type]?.() ?? block.presets.find((p) => p.node)?.node;

const columns = (count: number, min: number) =>
  section(
    el(
      "Grid",
      { min, gap: 6 },
      Array.from({ length: count }, () => el("Stack")),
    ),
  );

export const STRUCTURES: Starter[] = [
  { id: "one", columns: 1, title: "Una columna", icon: "stop", node: section(el("Stack")) },
  { id: "two", columns: 2, title: "Dos columnas", icon: "view-columns", node: columns(2, 320) },
  { id: "three", columns: 3, title: "Tres columnas", icon: "table-cells", node: columns(3, 200) },
  { id: "four", columns: 4, title: "Cuatro columnas", icon: "squares-2x2", node: columns(4, 150) },
  { id: "row", title: "Fila", icon: "ellipsis-horizontal", node: section(el("Inline", { gap: 4 })) },
];

const feature = (icon: string, title: string, body: string) =>
  el("Card", {}, [el("CardHeader", { icon }, undefined, { title }), el("Paragraph", {}, body)]);

export const TEMPLATES: Starter[] = [
  {
    id: "hero",
    title: "Portada",
    icon: "sparkles",
    node: el("LandingHero", {}, undefined, {
      title: "Cuenta en una frase qué ofreces",
      lead: "Explica para quién es y qué consigue. Dos líneas bastan.",
      actions: [el("Button", { variant: "primary", size: "lg" }, "Empezar"), el("Button", { variant: "ghost", size: "lg" }, "Saber más")],
    }),
  },
  {
    id: "features",
    title: "Tres ventajas",
    icon: "light-bulb",
    node: section(
      el("Stack", { gap: 6 }, [
        el("Heading", { level: 2 }, "Por qué elegirnos"),
        el("Grid", { min: 200, gap: 6 }, [
          feature("bolt", "Rápido", "Di cuánto tiempo ahorra."),
          feature("shield-check", "Seguro", "Di qué proteges y cómo."),
          feature("users", "En equipo", "Di quién puede usarlo a la vez."),
        ]),
      ]),
    ),
  },
  {
    id: "media",
    title: "Texto e imagen",
    icon: "photo",
    node: section(
      el("Grid", { min: 320, gap: 8 }, [
        el("Stack", { gap: 4 }, [
          el("Heading", { level: 2 }, "Una idea por sección"),
          el("Paragraph", {}, "Acompaña la imagen con lo que no se ve en ella."),
          el("Inline", {}, [el("Button", { variant: "primary" }, "Ver cómo")]),
        ]),
        el("Image", { src: "", alt: "" }),
      ]),
    ),
  },
  {
    id: "cta",
    title: "Llamada a la acción",
    icon: "megaphone",
    node: el("LandingSection", { variant: "cta" }, undefined, {
      title: "¿Empezamos?",
      description: "Di qué pasa al pulsar el botón.",
      actions: [el("Button", { variant: "primary", size: "lg" }, "Crear cuenta")],
    }),
  },
  {
    id: "pricing",
    title: "Precios",
    icon: "currency-euro",
    node: section(el("Heading", { level: 2 }, "Precios"), example("PricingTable")),
  },
  {
    id: "faq",
    title: "Preguntas frecuentes",
    icon: "question-mark-circle",
    node: section(el("Heading", { level: 2 }, "Preguntas frecuentes"), example("Accordion")),
  },
  {
    id: "form",
    title: "Formulario",
    icon: "clipboard-document-list",
    node: section(el("Heading", { level: 2 }, "Escríbenos"), example("Form")),
  },
  { id: "footer", title: "Pie del sitio", icon: "bars-3-center-left", node: example("SiteFooter") },
];
