// Con qué se empieza una sección: estructuras vacías y secciones ya montadas. Los ids son provisionales: quien inserta
// los cambia con `withNewIds`.
import type { CatalogBlock, ElementNode, JsonValue, PageNode } from "@zuccadev-labs/zuix-zui/editor";

export interface Starter {
  id: string;
  title: string;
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
const tab = (label: string, body?: string) => el("TabPanel", {}, body ? [el("Paragraph", {}, body)] : undefined, { label });
const item = (title: string, body?: string, props: Record<string, JsonValue> = {}) =>
  el("AccordionItem", props, body ? [el("Paragraph", {}, body)] : undefined, { title });
const step = (label: string, body?: string) => el("StepperStep", {}, body ? [el("Paragraph", {}, body)] : undefined, { label });
const navLink = (label: string, icon?: string, active = false) =>
  el("NavLink", { href: "#", ...(icon ? { icon } : {}), ...(active ? { active } : {}) }, label);
const field = (label: string, input: ElementNode, props: Record<string, JsonValue> = {}) => el("Field", props, [input], { label });
const eur = (amount: number, more: Record<string, JsonValue> = {}) => ({ amount, currency: "EUR", locale: "es", ...more });
const priced = (name: string, amount: number, features: string[], featured = false) =>
  el(
    "PricingCard",
    {
      price: eur(amount, { period: "/ mes" }),
      features: features.map((label) => ({ label })),
      ...(featured ? { featured, tone: "info" } : {}),
    },
    undefined,
    {
      name,
      ...(featured ? { badge: "El más elegido" } : {}),
      action: [el("Button", featured ? { variant: "primary" } : {}, `Elegir ${name}`)],
    },
  );
const CHOICES = [
  { value: "one", label: "Primera opción" },
  { value: "two", label: "Segunda opción" },
];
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
  ListItem: () => el("ListItem", {}, "Otro punto"),
  Quote: () => el("Quote", {}, "Escribe aquí la cita."),
  Tabs: () => el("Tabs", {}, [tab("Primera", "Lo que enseña la primera."), tab("Segunda", "Lo que enseña la segunda.")]),
  TabPanel: () => tab("Otra pestaña"),
  Accordion: () =>
    el("Accordion", {}, [
      item("Primera pregunta", "Escribe aquí la respuesta.", { open: true }),
      item("Segunda pregunta", "Escribe aquí la respuesta."),
    ]),
  AccordionItem: () => item("Otra pregunta"),
  Collapsible: () =>
    el("Collapsible", {}, [el("Paragraph", {}, "Lo que se ve al abrirlo: texto, imágenes o cualquier otro bloque.")], {
      title: "Más detalles",
    }),
  Breadcrumb: () =>
    el("Breadcrumb", { items: [{ label: "Inicio", href: "/" }, { label: "Servicios", href: "/servicios" }, { label: "Esta página" }] }),
  Stepper: () =>
    el("Stepper", { navLabels: { previous: "Anterior", next: "Siguiente", finish: "Terminar" } }, [
      step("Tus datos", "Lo que se ve en el primer paso."),
      step("Elige", "Lo que se ve en el segundo."),
      step("Confirma", "Lo que se ve en el último."),
    ]),
  StepperStep: () => step("Otro paso", "Lo que se ve en este paso."),
  NavList: () =>
    el("NavList", { label: "Secciones" }, [
      navLink("Inicio", "home", true),
      navLink("Servicios", "folder"),
      navLink("Contacto", "envelope"),
    ]),
  NavLink: () => navLink("Otro enlace"),
  Pagination: () => el("Pagination", { pageCount: 5, getHref: "?page={page}" }),
  Menu: () =>
    el(
      "Menu",
      {
        items: [
          { label: "Editar", icon: "pencil" },
          { label: "Compartir", icon: "share" },
          { type: "separator" },
          { label: "Borrar", icon: "trash", danger: true },
        ],
      },
      undefined,
      {
        trigger: [el("Button", {}, "Acciones")],
      },
    ),
  Banner: () =>
    el("Banner", { tone: "accent", dismissible: true, dismissLabel: "Cerrar" }, "Cuenta aquí la novedad en una frase.", {
      title: "Novedad.",
      action: [el("Link", { href: "#" }, "Ver más")],
    }),
  CardMedia: () => el("CardMedia", {}, [el("Icon", { name: "photo", size: 32 })]),
  CardBanner: () =>
    el(
      "CardBanner",
      { icon: "clock", position: "top" },
      [el("Card", {}, [el("CardHeader", {}, undefined, { title: "Título de la tarjeta" }), el("Paragraph", {}, "Escribe aquí el texto.")])],
      {
        message: "Disponible ahora",
      },
    ),
  CategoryTile: () => el("CategoryTile", { href: "#", icon: "folder" }, undefined, { title: "Categoría", count: "24" }),
  FeatureCard: () =>
    el("FeatureCard", { seed: 3, tone: "info" }, undefined, {
      title: "Una característica",
      description: "Explica en una frase qué consigue la persona.",
    }),
  OfferCard: () =>
    el("OfferCard", { avatar: { name: "Tu Nombre" }, meta: [{ icon: "map-pin", label: "Tu ciudad" }] }, undefined, {
      title: "Lo que ofreces",
      aside: "20 €/hora",
      description: "Cuenta en dos líneas en qué consiste.",
      actions: [el("Button", { variant: "primary" }, "Contactar")],
    }),
  ProductCard: () =>
    el("ProductCard", { layout: "inset", price: eur(49) }, undefined, {
      title: "Nombre del producto",
      subtitle: "Color, talla o lo que lo distingue.",
      media: [el("Icon", { name: "photo", size: 32 })],
      action: [el("Button", { variant: "primary" }, "Comprar")],
    }),
  PricingCard: () => priced("Otro plan", 19, ["Lo que incluye", "Otra ventaja"]),
  PricingTable: () =>
    el("PricingTable", { label: "Planes", seed: 11 }, [
      priced("Básico", 9, ["Un proyecto", "Ayuda por correo"]),
      priced("Profesional", 29, ["Proyectos sin límite", "Ayuda en el día"], true),
    ]),
  Form: () =>
    el("Form", { method: "post", ariaLabel: "Contacto" }, [
      field("Nombre", el("Input", { name: "name", autoComplete: "name" }), {
        required: true,
        validate: { valueMissing: "Escribe tu nombre." },
      }),
      field("Correo", el("Input", { type: "email", name: "email", autoComplete: "email" }), {
        required: true,
        validate: { valueMissing: "Escribe tu correo.", typeMismatch: "Escribe el correo completo: nombre@ejemplo.com." },
      }),
      field("Mensaje", el("Textarea", { name: "message", rows: 4 })),
      el("Button", { variant: "primary", type: "submit" }, "Enviar"),
    ]),
  Field: () => field("Nombre del campo", el("Input", { name: "field" })),
  Fieldset: () =>
    el("Fieldset", { variant: "card" }, [field("Calle", el("Input", { name: "street" })), field("Ciudad", el("Input", { name: "city" }))], {
      legend: "Dirección",
    }),
  FieldGroup: () =>
    el("FieldGroup", { orientation: "horizontal" }, [
      field("Nombre", el("Input", { name: "name" })),
      field("Apellidos", el("Input", { name: "surname" })),
    ]),
  Input: () => el("Input", { placeholder: "Escribe aquí", ariaLabel: "Campo de texto" }),
  PasswordInput: () =>
    el("PasswordInput", {
      name: "password",
      ariaLabel: "Contraseña",
      toggleLabel: "Mostrar la contraseña",
      toggleHint: "La enseña en la pantalla",
    }),
  Textarea: () => el("Textarea", { placeholder: "Escribe aquí", ariaLabel: "Texto largo" }),
  NativeSelect: () => el("NativeSelect", { placeholder: "Elige una opción", ariaLabel: "Opciones", options: CHOICES }),
  Select: () => el("Select", { placeholder: "Elige una opción", ariaLabel: "Opciones", options: CHOICES }),
  Checkbox: () => el("Checkbox", {}, "Acepto las condiciones"),
  RadioGroup: () =>
    el(
      "RadioGroup",
      { name: "choice", defaultValue: "one", ariaLabel: "Opciones" },
      CHOICES.map(({ value, label }) => el("Radio", { value }, label)),
    ),
  // Sin valor, se envía el id del bloque: dos opciones nuevas no se marcan a la vez.
  Radio: () => el("Radio", {}, "Otra opción"),
  Switch: () => el("Switch", {}, "Recibir novedades"),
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
  { id: "one", columns: 1, title: "Una columna", node: section(el("Stack")) },
  { id: "two", columns: 2, title: "Dos columnas", node: columns(2, 320) },
  { id: "three", columns: 3, title: "Tres columnas", node: columns(3, 200) },
  { id: "four", columns: 4, title: "Cuatro columnas", node: columns(4, 150) },
  { id: "row", columns: 6, title: "Fila", node: section(el("Inline", { gap: 4 })) },
];

const h = (level: number, text: string, style?: ElementNode["style"]) => ({
  ...el("Heading", { level }, text),
  ...(style ? { style } : {}),
});
const p = (text: string, style?: ElementNode["style"]) => ({ ...el("Paragraph", {}, text), ...(style ? { style } : {}) });
const muted = { color: "fg-muted" };
const button = (text: string, variant = "primary") => el("Button", { variant, size: "lg" }, text);
const link = (text: string, href = "#") => el("Link", { href, variant: "subtle" }, text);
const card = (title: string, body: string, icon?: string) =>
  el("Card", {}, [el("CardHeader", icon ? { icon } : {}, undefined, { title }), p(body)]);
const grid = (min: number, ...kids: PageNode[]) => el("Grid", { min, gap: 6 }, kids);
const titled = (title: string, content: PageNode) => section(el("Stack", { gap: 8 }, [h(2, title), content]));
const plan = (name: string, price: string, points: string[], variant: string, badge?: string) =>
  el("Card", { variant: badge ? "elevated" : "outlined", padding: "lg" }, [
    el("CardHeader", {}, undefined, { title: name, ...(badge ? { action: [el("Badge", { tone: "accent" }, badge)] } : {}) }),
    el("Stack", { gap: 5 }, [
      h(3, price),
      el(
        "List",
        {},
        points.map((point) => el("ListItem", {}, point)),
      ),
      el("Button", { variant, fullWidth: true }, `Elegir ${name}`),
    ]),
  ]);

/** Secciones ya montadas, solo con bloques cuyo contenido se edita: todo lo que traen se puede cambiar. */
export const TEMPLATES: Starter[] = [
  {
    id: "header",
    title: "Cabecera",
    node: {
      ...el("Section", { tag: "header" }, [
        el("Inline", { justify: "between", align: "center", gap: 6 }, [
          p("Tu marca"),
          el("Inline", { gap: 6 }, [link("Servicios"), link("Precios"), link("Contacto")]),
          el("Button", { variant: "primary" }, "Reservar"),
        ]),
      ]),
      style: { paddingBlock: "space-5", paddingInline: "space-6" },
    },
  },
  {
    id: "hero",
    title: "Portada",
    node: el("LandingHero", {}, undefined, {
      title: "Cuenta en una frase qué ofreces",
      lead: "Explica para quién es y qué consigue. Dos líneas bastan.",
      actions: [button("Empezar"), button("Saber más", "ghost")],
    }),
  },
  {
    id: "features",
    title: "Tres ventajas",
    node: titled(
      "Por qué elegirnos",
      grid(
        200,
        card("Rápido", "Di cuánto tiempo ahorra.", "bolt"),
        card("Seguro", "Di qué proteges y cómo.", "shield-check"),
        card("En equipo", "Di quién puede usarlo a la vez.", "users"),
      ),
    ),
  },
  {
    id: "media",
    title: "Texto e imagen",
    node: section(
      el("Grid", { min: 320, gap: 8 }, [
        el("Stack", { gap: 4 }, [
          h(2, "Una idea por sección"),
          p("Acompaña la imagen con lo que no se ve en ella."),
          el("Inline", {}, [button("Ver cómo")]),
        ]),
        el("Image", { src: "", alt: "" }),
      ]),
    ),
  },
  {
    id: "stats",
    title: "Cifras",
    node: section(
      grid(
        150,
        ...[
          ["120", "proyectos entregados"],
          ["24 h", "para la primera respuesta"],
          ["98 %", "de clientes que repiten"],
        ].map(([figure = "", what = ""]) => ({
          ...el("Stack", { gap: 1 }, [h(2, figure), p(what, muted)]),
          style: { textAlign: "center" },
        })),
      ),
    ),
  },
  {
    id: "gallery",
    title: "Galería",
    node: titled("Nuestro trabajo", grid(200, ...Array.from({ length: 3 }, () => el("Image", { src: "", alt: "" })))),
  },
  {
    id: "quotes",
    title: "Opiniones",
    node: titled(
      "Lo que dicen de nosotros",
      grid(
        260,
        el("Card", { padding: "lg" }, [el("Quote", {}, "Escribe aquí una opinión real, con sus palabras."), p("Nombre y cargo", muted)]),
        el("Card", { padding: "lg" }, [el("Quote", {}, "Una frase concreta convence más que un elogio."), p("Nombre y cargo", muted)]),
      ),
    ),
  },
  {
    id: "pricing",
    title: "Precios",
    node: titled(
      "Precios",
      grid(
        200,
        plan("Básico", "19 € al mes", ["Un proyecto", "Ayuda por correo"], "secondary"),
        plan("Estudio", "49 € al mes", ["Diez proyectos", "Ayuda en el día"], "primary", "Recomendado"),
        plan("Empresa", "99 € al mes", ["Sin límite", "Persona asignada"], "secondary"),
      ),
    ),
  },
  {
    id: "faq",
    title: "Preguntas frecuentes",
    node: titled(
      "Preguntas frecuentes",
      grid(
        320,
        card("¿Cuánto se tarda?", "Responde con un plazo."),
        card("¿Puedo cambiar de plan?", "Di cuándo y cómo."),
        card("¿Qué incluye el precio?", "Enumera lo que incluye y lo que no."),
        card("¿Y si no me convence?", "Explica cómo se cancela."),
      ),
    ),
  },
  {
    id: "cta",
    title: "Llamada a la acción",
    node: el("LandingSection", { variant: "cta" }, undefined, {
      title: "¿Empezamos?",
      description: "Di qué pasa al pulsar el botón.",
      actions: [button("Crear cuenta")],
    }),
  },
  {
    id: "contact",
    title: "Contacto",
    node: section(
      el("Grid", { min: 280, gap: 8 }, [
        el("Stack", { gap: 4 }, [h(2, "Hablemos"), p("Di cuándo contestas y por dónde prefieres que te escriban.")]),
        el("Card", { padding: "lg" }, [
          el("Stack", { gap: 4 }, [
            link("hola@example.com", "mailto:hola@example.com"),
            link("+34 900 000 000", "tel:+34900000000"),
            p("Calle y número, ciudad"),
          ]),
        ]),
      ]),
    ),
  },
  {
    id: "footer",
    title: "Pie del sitio",
    node: {
      ...el("Section", { tag: "footer" }, [
        el("Stack", { gap: 6 }, [
          grid(
            160,
            el("Stack", { gap: 3 }, [h(3, "Tu marca"), p("Qué haces, en una línea.", muted)]),
            el("Stack", { gap: 3 }, [h(3, "Empresa"), link("Quiénes somos"), link("Contacto")]),
            el("Stack", { gap: 3 }, [h(3, "Legal"), link("Aviso legal"), link("Privacidad")]),
          ),
          el("Divider"),
          p("© Tu marca", muted),
        ]),
      ]),
      style: { paddingBlock: "space-10", paddingInline: "space-6" },
    },
  },
];
