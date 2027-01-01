// Con qué se empieza una sección: estructuras vacías y secciones ya montadas. Los ids son provisionales: quien inserta
// los cambia con `withNewIds`.
import { accepts, type CatalogBlock, type ElementNode, type JsonValue, type PageNode } from "@zuccadev-labs/zuix-zui/editor";
import { blockOf, type Zone } from "./model";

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
const p = (text: string, style?: ElementNode["style"]) => ({ ...el("Paragraph", {}, text), ...(style ? { style } : {}) });
const h = (level: number, text: string, style?: ElementNode["style"]) => ({
  ...el("Heading", { level }, text),
  ...(style ? { style } : {}),
});
const card = (title: string, body: string, icon?: string) =>
  el("Card", {}, [el("CardHeader", icon ? { icon } : {}, undefined, { title }), p(body)]);
const action = (label: string, icon: string) => el("IconButton", { icon, label });
const toggle = (panel: string, icon: string, label: string) => el("ShellToggle", { panel, icon, label });
const entry = (label: string, icon: string, props: Record<string, JsonValue> = {}) =>
  el("SidebarItem", { label, icon, href: "#", ...props });
const sidebar = () =>
  el("Sidebar", {}, [entry("Inicio", "home", { active: true }), entry("Proyectos", "folder"), entry("Mensajes", "inbox")], {
    footer: [entry("Ajustes", "cog")],
  });
const pane = (title: string) =>
  el("Pane", {}, [{ ...el("Section", {}, [p("Escribe aquí el texto.")]), style: { padding: "space-4" } }], { header: title });
const page = (title: string) => el("Page", { label: "Contenido" }, undefined, { header: [el("PageHeader", {}, undefined, { title })] });
const links = (label: string, ...items: [string, string][]) =>
  el(
    "NavList",
    { label },
    (items.length ? items : [["Empezar", "book"] as const, ["Instalar", "arrow-down-tray"] as const]).map(([text, icon], i) =>
      navLink(text, icon, i === 0),
    ),
  );
const conversations = () =>
  el("ConversationList", {
    defaultSelectedId: "ana",
    items: [
      { id: "ana", title: "Ana", lastMessage: "¿Lo has podido mirar?", lastAt: "2026-01-15T09:24:00Z", unread: 1 },
      { id: "leo", title: "Leo", lastMessage: "Te paso la factura.", lastAt: "2026-01-15T08:10:00Z" },
    ],
  });
/** Los paneles del Shell, con su nombre en español. */
const PANELS = { sidebarLabel: "Navegación", inspectorLabel: "Detalles", closeOverlayLabel: "Cerrar el panel" };
const BOARD: JsonValue = [
  { id: "todo", title: "Por hacer", cards: [{ id: "uno", title: "Primera tarea" }] },
  { id: "doing", title: "En marcha", cards: [{ id: "dos", title: "Segunda tarea" }] },
  { id: "done", title: "Hecho", cards: [] },
];
const MENU: JsonValue = [
  { label: "Inicio", href: "#", current: true },
  {
    label: "Servicios",
    links: [
      { label: "Primer servicio", href: "#", description: "Qué consigue la persona." },
      { label: "Segundo servicio", href: "#", description: "Qué consigue la persona." },
    ],
  },
  { label: "Contacto", href: "#" },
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
  ButtonGroup: () => el("ButtonGroup", { label: "Acciones" }, [el("Button", {}, "Editar"), el("Button", {}, "Compartir")]),
  CopyButton: () =>
    el(
      "CopyButton",
      { value: "Texto que se copia", variant: "outline", copiedLabel: "Copiado", failedLabel: "No se pudo copiar" },
      "Copiar",
    ),
  DownloadTrigger: () => el("DownloadTrigger", { href: "/archivo.pdf", fileName: "archivo.pdf" }, "Descargar"),
  Fab: () => el("Fab", { icon: "plus", label: "Crear", position: "bottom-end" }),
  FabMenu: () =>
    el("FabMenu", {
      icon: "plus",
      label: "Crear",
      position: "bottom-end",
      items: [
        { label: "Documento", icon: "document-text" },
        { label: "Imagen", icon: "photo" },
        { label: "Carpeta", icon: "folder-plus" },
      ],
    }),
  SegmentedControl: () =>
    el("SegmentedControl", {
      label: "Periodo",
      defaultValue: "week",
      items: [
        { label: "Día", value: "day" },
        { label: "Semana", value: "week" },
        { label: "Mes", value: "month" },
      ],
    }),
  SplitButton: () =>
    el(
      "SplitButton",
      {
        menuLabel: "Más opciones",
        items: [
          { label: "Programar", icon: "clock" },
          { label: "Guardar borrador", icon: "document-duplicate" },
        ],
      },
      "Publicar",
    ),
  Toggle: () => el("Toggle", { icon: "star" }, "Favorito"),
  ToggleGroup: () =>
    el("ToggleGroup", {
      label: "Formato del texto",
      type: "multiple",
      items: [
        { icon: "bold", ariaLabel: "Negrita", value: "bold", on: true },
        { icon: "italic", ariaLabel: "Cursiva", value: "italic" },
        { icon: "underline", ariaLabel: "Subrayado", value: "underline" },
      ],
    }),
  Toolbar: () =>
    el("Toolbar", { label: "Herramientas" }, [
      action("Deshacer", "arrow-uturn-up-left"),
      action("Rehacer", "arrow-uturn-up-right"),
      el("Divider", { orientation: "vertical" }),
      action("Compartir", "share"),
    ]),
  Modal: () =>
    el("Modal", { closeLabel: "Cerrar" }, [p("Lo que se ve al abrirlo: texto, un formulario o cualquier otro bloque.")], {
      trigger: [el("Button", {}, "Abrir")],
      title: "Título de la ventana",
      footer: [el("Button", {}, "Cancelar"), el("Button", { variant: "primary" }, "Aceptar")],
    }),
  Drawer: () =>
    el("Drawer", { closeLabel: "Cerrar" }, [p("Lo que se ve al abrirlo: filtros, detalles o cualquier otro bloque.")], {
      trigger: [el("Button", {}, "Abrir panel")],
      title: "Título del panel",
    }),
  Popover: () =>
    el("Popover", { label: "Más información", align: "start" }, [p("Lo que se ve al abrirlo.")], {
      trigger: [el("Button", {}, "Más información")],
    }),
  Popconfirm: () =>
    el("Popconfirm", { intent: "danger", confirmLabel: "Borrar", cancelLabel: "Cancelar" }, undefined, {
      trigger: [el("Button", { variant: "danger" }, "Borrar")],
      title: "¿Lo borras?",
      description: "No se puede deshacer.",
    }),
  Tooltip: () => el("Tooltip", { content: "Qué hace este botón" }, [action("Compartir", "share")]),
  HoverCard: () =>
    el("HoverCard", { arrow: true }, [p("Lo que se asoma al pasar por el enlace.")], {
      trigger: [el("Link", { href: "#" }, "Pasa por aquí")],
    }),
  Toggletip: () => el("Toggletip", { label: "Más información" }, "Escribe aquí la explicación."),
  ContextMenu: () =>
    el(
      "ContextMenu",
      {
        label: "Acciones",
        items: [
          { label: "Editar", icon: "pencil" },
          { label: "Borrar", icon: "trash", danger: true },
        ],
      },
      [el("Card", {}, [p("Pulsa aquí con el botón derecho.")])],
    ),
  ActionBar: () =>
    el(
      "ActionBar",
      { position: "inline", label: "Acciones sobre lo elegido", closeLabel: "Quitar la selección" },
      [el("Button", { variant: "ghost", size: "sm" }, "Archivar"), el("Button", { variant: "danger", size: "sm" }, "Borrar")],
      { count: "3 elegidos" },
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
  Shell: () =>
    el("Shell", { ...PANELS, skipLinkLabel: "Saltar al contenido" }, [page("Título de la pantalla")], {
      titlebar: [
        el("TitleBar", {}, undefined, {
          brand: [toggle("sidebar", "bars-3", "Mostrar u ocultar la navegación"), el("InlineText", {}, "Tu marca")],
          actions: [toggle("inspector", "adjustments-horizontal", "Mostrar u ocultar los detalles")],
        }),
      ],
      sidebar: [sidebar()],
      inspector: [el("SidePanel", {}, [p("Lo que acompaña a la pantalla.")], { title: "Detalles" })],
    }),
  ShellToggle: () => toggle("sidebar", "bars-3", "Mostrar u ocultar la navegación"),
  Sidebar: () => sidebar(),
  SidebarSection: () => el("SidebarSection", {}, [entry("Primera", "folder"), entry("Segunda", "folder")], { title: "Sección" }),
  SidebarItem: () => entry("Otra entrada", "document"),
  SidebarTrigger: () => el("SidebarTrigger", { controls: "sidebar", label: "Plegar la barra lateral" }),
  Rail: () =>
    el("Rail", { label: "Áreas" }, [
      el("RailItem", { icon: "home", label: "Inicio", active: true }),
      el("RailItem", { icon: "bell", label: "Avisos" }),
    ]),
  RailItem: () => el("RailItem", { icon: "star", label: "Otra área" }),
  TitleBar: () => el("TitleBar", {}, undefined, { brand: "Tu marca", actions: [action("Ajustes", "cog")] }),
  SidePanel: () => el("SidePanel", {}, [p("Escribe aquí el texto.")], { title: "Detalles" }),
  SplitPane: () => el("SplitPane", { dividerLabel: "Cambiar el tamaño" }, [pane("Primero"), pane("Segundo")]),
  Pane: () => pane("Otro panel"),
  PaneHeader: () => el("PaneHeader", { actionsLabel: "Acciones del panel" }, undefined, { title: "Título", subtitle: "Dato secundario" }),
  Float: () => el("Float", {}, [action("Avisos", "bell")], { content: [el("Badge", { tone: "danger", variant: "solid" }, "3")] }),
  Page: () => page("Título de la página"),
  DashboardLayout: () =>
    el(
      "DashboardLayout",
      { navLabel: "Apartados", asideLabel: "Detalles" },
      [
        el("Grid", { min: 200 }, [
          card("Primera cifra", "Qué mide."),
          card("Segunda cifra", "Qué mide."),
          card("Tercera cifra", "Qué mide."),
        ]),
      ],
      {
        title: "Panel de control",
        description: "Lo que ha pasado esta semana.",
        actions: [el("Button", { variant: "primary" }, "Exportar")],
      },
    ),
  SettingsLayout: () =>
    el(
      "SettingsLayout",
      {
        navLabel: "Ajustes",
        dirtyLabel: "Hay cambios sin guardar",
        nav: [
          { label: "Perfil", href: "#perfil", icon: "user", current: true },
          { label: "Avisos", href: "#avisos", icon: "bell" },
        ],
      },
      [
        el("PageSection", {}, [el("Switch", { defaultChecked: true }, "Perfil público")], { title: "Perfil" }),
        el("PageSection", {}, [el("Switch", {}, "Menciones")], { title: "Avisos" }),
      ],
      { title: "Ajustes", description: "Tu cuenta y tu espacio de trabajo." },
    ),
  DocsLayout: () =>
    el(
      "DocsLayout",
      {
        labels: {
          nav: "Documentación",
          toc: "En esta página",
          onThisPage: "En esta página",
          previous: "Anterior",
          next: "Siguiente",
          pager: "Páginas",
        },
        next: { label: "Página siguiente", href: "#" },
      },
      [
        el("Prose", {}, [
          h(1, "Título de la página"),
          p("Escribe aquí la introducción."),
          h(2, "Primer apartado"),
          p("Escribe aquí el texto."),
        ]),
      ],
      { sidebar: [links("Guías")] },
    ),
  AuthLayout: () =>
    el(
      "AuthLayout",
      {},
      [
        el("Form", { method: "post", ariaLabel: "Entrar" }, [
          field("Correo", el("Input", { type: "email", name: "email", autoComplete: "email" }), { required: true }),
          field(
            "Contraseña",
            el("PasswordInput", {
              name: "password",
              autoComplete: "current-password",
              toggleLabel: "Mostrar la contraseña",
              toggleHint: "La enseña en la pantalla",
            }),
            { required: true },
          ),
          el("Button", { variant: "primary", type: "submit", fullWidth: true }, "Entrar"),
        ]),
      ],
      { title: "Bienvenido de nuevo", description: "Entra con tu cuenta.", brand: "Tu marca" },
    ),
  ProfileLayout: () =>
    el("ProfileLayout", { asideLabel: "Sobre esta persona" }, [card("Trabajo reciente", "Lo último que ha hecho.")], {
      header: [el("PageHeader", {}, undefined, { title: "Nombre de la persona", description: "A qué se dedica." })],
      aside: [card("Equipos", "Con quién trabaja.")],
    }),
  MailLayout: () =>
    el("MailLayout", { foldersLabel: "Carpetas", listLabel: "Mensajes", readerLabel: "Mensaje" }, undefined, {
      folders: [links("Carpetas", ["Recibidos", "inbox"], ["Enviados", "paper-airplane"])],
      list: [conversations()],
      reader: [el("Prose", {}, [h(2, "Asunto del mensaje"), p("Escribe aquí el mensaje.")])],
    }),
  KanbanLayout: () =>
    el("KanbanLayout", {}, [el("KanbanBoard", { label: "Tablero", columns: BOARD })], {
      title: "Tablero",
      description: "Lo que está en marcha.",
      actions: [el("Button", { variant: "primary" }, "Añadir")],
    }),
  ChatLayout: () =>
    el(
      "ChatLayout",
      { labels: { list: "Conversaciones", conversation: "Conversación", details: "Detalles" } },
      [
        el("MessageList", {
          currentUserId: "yo",
          messages: [
            { id: "m1", authorId: "ana", author: { name: "Ana" }, createdAt: "2026-01-15T09:20:00Z", text: "¿Lo has podido mirar?" },
            { id: "m2", authorId: "yo", createdAt: "2026-01-15T09:24:00Z", text: "Estoy en ello." },
          ],
        }),
        el("Composer"),
      ],
      { list: [conversations()] },
    ),
  AppBar: () =>
    el("AppBar", {}, undefined, {
      title: "Título",
      leading: [action("Volver", "arrow-left")],
      actions: [action("Buscar", "magnifying-glass")],
    }),
  Navbar: () =>
    el("Navbar", { label: "Principal", menuLabel: "Menú", closeLabel: "Cerrar el menú", items: MENU }, undefined, {
      brand: "Tu marca",
      actions: [el("Button", { variant: "primary" }, "Entrar")],
    }),
  NavigationMenu: () => el("NavigationMenu", { label: "Principal", items: MENU }),
  BottomNavigation: () =>
    el("BottomNavigation", {
      label: "Principal",
      value: "inicio",
      position: "static",
      items: [
        { value: "inicio", label: "Inicio", icon: "home", href: "#" },
        { value: "buscar", label: "Buscar", icon: "magnifying-glass", href: "#" },
        { value: "perfil", label: "Perfil", icon: "user", href: "#" },
      ],
    }),
  SiteFooter: () =>
    el(
      "SiteFooter",
      {
        label: "Pie del sitio",
        columns: [
          {
            title: "Empresa",
            links: [
              { label: "Quiénes somos", href: "#" },
              { label: "Contacto", href: "#" },
            ],
          },
          {
            title: "Ayuda",
            links: [
              { label: "Preguntas frecuentes", href: "#" },
              { label: "Escríbenos", href: "#" },
            ],
          },
        ],
        bottomLinks: [{ label: "Privacidad", href: "#" }],
      },
      undefined,
      { brand: "Tu marca", tagline: "Qué haces, en una línea.", legal: "© Tu marca" },
    ),
  SkipLink: () => el("SkipLink", {}, "Saltar al contenido"),
  CheckboxGroup: () =>
    el(
      "CheckboxGroup",
      {
        name: "avisos",
        defaultValue: ["menciones"],
        options: [
          { value: "menciones", label: "Menciones" },
          { value: "comentarios", label: "Comentarios" },
          { value: "novedades", label: "Novedades", description: "Lo nuevo de los proyectos que sigues." },
        ],
      },
      undefined,
      { label: "Avísame de", selectAll: "Todo" },
    ),
  SearchInput: () => el("SearchInput", { placeholder: "Buscar", clearLabel: "Borrar la búsqueda" }),
  Slider: () => field("Volumen", el("Slider", { defaultValue: [60], step: 5, name: "volumen" })),
  NumberInput: () =>
    field(
      "Cantidad",
      el("NumberInput", { defaultValue: 1, min: 1, max: 20, name: "cantidad", incrementLabel: "Sumar", decrementLabel: "Restar" }),
    ),
  OTPInput: () => el("OTPInput", { label: "Código de verificación", groups: [3, 3], name: "codigo" }),
  DateInput: () => field("Fecha", el("DateInput", { name: "fecha", pickerLabel: "Abrir el calendario" })),
  FileUpload: () =>
    el("FileUpload", { multiple: true, accept: "image/*,.pdf", name: "archivos" }, undefined, {
      label: "Suelta aquí los archivos o pulsa para elegirlos",
      hint: "Imágenes o PDF.",
    }),
  InputGroup: () =>
    field(
      "Página web",
      el("InputGroup", {}, [
        el("InputGroupAddon", { variant: "segment" }, [el("InputGroupText", {}, "https://")]),
        el("InputGroupInput", { name: "web", placeholder: "tu-marca" }),
        el("InputGroupAddon", { align: "inline-end", variant: "segment" }, [el("InputGroupText", {}, ".com")]),
      ]),
    ),
  InputGroupAddon: () => el("InputGroupAddon", { align: "inline-end" }, [el("InputGroupText", {}, "€")]),
  InputGroupText: () => el("InputGroupText", {}, "€"),
  InputGroupInput: () => el("InputGroupInput", { placeholder: "Escribe aquí" }),
  InputGroupTextarea: () => el("InputGroupTextarea", { placeholder: "Escribe aquí" }),
  ThemeSwitch: () => el("ThemeSwitch", { label: "Tema oscuro" }),
  Combobox: () =>
    field(
      "País",
      el("Combobox", {
        name: "pais",
        placeholder: "Busca un país",
        clearable: true,
        emptyText: "Sin resultados",
        clearLabel: "Quitar lo elegido",
        toggleLabel: "Ver las opciones",
        options: [
          { value: "ar", label: "Argentina" },
          { value: "cl", label: "Chile" },
          { value: "es", label: "España" },
          { value: "mx", label: "México" },
        ],
      }),
    ),
  Listbox: () =>
    el("Listbox", {
      label: "Vista",
      defaultValue: "tablero",
      options: [
        { value: "lista", label: "Lista", icon: "list-bullet" },
        { value: "tablero", label: "Tablero", icon: "view-columns" },
        { value: "cuadricula", label: "Cuadrícula", icon: "squares-2x2" },
      ],
    }),
  TagsInput: () => field("Temas", el("TagsInput", { name: "temas", defaultValue: ["diseño", "producto"], placeholder: "Añade un tema" })),
  Editable: () =>
    el("Editable", {
      label: "Nombre del proyecto",
      defaultValue: "Mi proyecto",
      placeholder: "Sin nombre",
      size: "lg",
      hint: "Pulsa Intro para editarlo",
    }),
  MaskedInput: () =>
    field(
      "Tarjeta",
      el("MaskedInput", {
        mask: "card",
        name: "tarjeta",
        icon: "credit-card",
        formatLabel: "Formato: {format}",
        incompleteMessage: "Escribe el número entero",
      }),
    ),
  Mentions: () =>
    el(
      "Mentions",
      {
        sources: [
          {
            trigger: "@",
            label: "Personas",
            items: [
              { id: "ana", label: "Ana López", description: "Diseño" },
              { id: "leo", label: "Leo Díaz", description: "Producto" },
            ],
          },
        ],
      },
      [el("Textarea", { ariaLabel: "Comentario", placeholder: "Escribe @ para mencionar a alguien" })],
    ),
  Calendar: () => el("Calendar", { locale: "es" }),
  DatePicker: () =>
    field(
      "Fecha de entrega",
      el("DatePicker", { locale: "es", name: "entrega", placeholder: "Elige una fecha", calendarLabel: "Elegir la fecha" }),
    ),
  DateRangePicker: () => field("Estancia", el("DateRangePicker", { locale: "es", name: "estancia", placeholder: "Elige las fechas" })),
  MonthPicker: () => field("Mes", el("MonthPicker", { locale: "es", name: "mes", placeholder: "Elige un mes" })),
  WeekPicker: () => field("Semana", el("WeekPicker", { locale: "es", name: "semana", placeholder: "Elige una semana" })),
  YearPicker: () => field("Año", el("YearPicker", { locale: "es", name: "anio", placeholder: "Elige un año" })),
  DateField: () => field("Fecha de nacimiento", el("DateField", { locale: "es", name: "nacimiento" })),
  TimeField: () => field("Hora", el("TimeField", { locale: "es", name: "hora" })),
  TimePicker: () => field("Hora", el("TimePicker", { locale: "es", name: "hora", minuteStep: 5, pickerLabel: "Elegir la hora" })),
  DateTimePicker: () =>
    field(
      "Reunión",
      el("DateTimePicker", {
        locale: "es",
        name: "reunion",
        minuteStep: 15,
        calendarLabel: "Elegir la fecha",
        timeLabel: "Hora",
        applyLabel: "Aplicar",
      }),
    ),
  TimeRangePicker: () =>
    el("TimeRangePicker", { ariaLabel: "Horario", locale: "es", name: "horario", defaultValue: { start: "09:00", end: "17:30" } }),
  DateTimeRangePicker: () => field("Ventana", el("DateTimeRangePicker", { locale: "es", name: "ventana" })),
  TimeZoneSelect: () =>
    el("TimeZoneSelect", { ariaLabel: "Zona horaria", locale: "es", name: "zona", placeholder: "Busca una zona horaria" }),
  Avatar: () => el("Avatar", { name: "Ana López", size: "lg" }),
  AvatarGroup: () =>
    el("AvatarGroup", { max: 3, ariaLabel: "Equipo", moreLabel: "{n} más" }, [
      el("Avatar", { name: "Ana López" }),
      el("Avatar", { name: "Leo Díaz" }),
      el("Avatar", { name: "Mia Ruiz" }),
      el("Avatar", { name: "Noa Gil" }),
    ]),
  Chip: () => el("Chip", { icon: "tag" }, "Etiqueta"),
  CircularProgress: () => el("CircularProgress", { label: "Subida", value: 72, showValue: true, size: "lg" }),
  Progress: () => el("Progress", { label: "Perfil completado", value: 60, showValue: true }),
  Meter: () =>
    el("Meter", {
      label: "Espacio usado",
      showLabel: true,
      value: 41,
      max: 100,
      valueLabel: "41 GB de 100 GB",
      warningAt: 75,
      dangerAt: 90,
    }),
  RangeHistogram: () => el("RangeHistogram", { values: [2, 5, 9, 14, 20, 18, 12, 7, 4, 2], selected: [2, 6] }),
  DescriptionList: () =>
    el("DescriptionList", {
      items: [
        { term: "Plan", description: "Equipo" },
        { term: "Puestos", description: "12 de 20" },
        { term: "Renovación", description: "1 de marzo" },
      ],
    }),
  SummaryList: () =>
    el("SummaryList", {
      items: [
        { label: "Plan", value: "Equipo" },
        { label: "Puestos", value: "12", hint: "3 por aceptar" },
        { label: "Total de hoy", value: "144,00 €", total: true },
      ],
    }),
  PriceBreakdown: () =>
    el("PriceBreakdown", {
      currency: "EUR",
      locale: "es",
      subtotal: true,
      subtotalLabel: "Subtotal",
      totalLabel: "Total",
      lines: [
        { label: "3 noches", hint: "120 € × 3", amount: 360 },
        { label: "Limpieza", amount: 45, kind: "fee" },
        { label: "Descuento", amount: 36, kind: "discount" },
      ],
    }),
  PriceTag: () =>
    el("PriceTag", eur(120, { previous: 150, unit: "/ noche", trimZeros: true, previousLabel: "Antes", currentLabel: "Ahora" })),
  Item: () =>
    el("Item", { icon: "document-text", variant: "outline" }, undefined, { title: "Informe trimestral", description: "PDF, 2,4 MB" }),
  ItemGroup: () =>
    el(
      "ItemGroup",
      { header: "Equipo", divided: true, framed: true },
      [
        { name: "Ana López", role: "Diseño" },
        { name: "Leo Díaz", role: "Producto" },
      ].map(({ name, role }) => el("Item", {}, undefined, { media: [el("Avatar", { name })], title: name, description: role })),
    ),
  OverflowList: () =>
    el("OverflowList", {
      label: "Secciones",
      moreLabel: "Más",
      items: ["Inicio", "Proyectos", "Informes", "Facturas", "Equipo", "Ajustes"].map((label) => ({ label })),
    }),
  Rating: () => el("Rating", { label: "Valoración", value: 4.3, showValue: true }, undefined, { caption: "(128 opiniones)" }),
  ReviewCard: () =>
    el("ReviewCard", {
      author: { name: "Ana López", secondary: "Madrid" },
      rating: 4,
      date: "2026-10-12",
      locale: "es",
      text: "El piso es luminoso y tranquilo, y la cocina tiene todo lo que hace falta. Volveremos.",
    }),
  ReviewSummary: () =>
    el("ReviewSummary", { locale: "es", distribution: { "1": 4, "2": 6, "3": 18, "4": 64, "5": 152 } }, undefined, { title: "Opiniones" }),
  StatGroup: () =>
    el("StatGroup", {
      items: [
        { label: "Países", value: 28 },
        { label: "Clientes", value: 1200 },
        { label: "Valoración", value: "4,9" },
      ],
    }),
  StatTile: () =>
    el("StatTile", { icon: "chart-bar", deltaTone: "success" }, undefined, {
      label: "Visitas",
      value: "18.240",
      hint: "últimas 24 h",
      delta: "+12 %",
    }),
  StatusDot: () => el("StatusDot", { tone: "success", label: "Conectado" }),
  Timeline: () =>
    el("Timeline", {}, [
      el("TimelineItem", { icon: "check", tone: "success", timeLabel: "9:15", status: "done" }, undefined, { title: "Pedido recibido" }),
      el("TimelineItem", { icon: "clock", tone: "accent", timeLabel: "Ahora", status: "current" }, undefined, { title: "En preparación" }),
      el("TimelineItem", { timeLabel: "Mañana", status: "upcoming" }, undefined, { title: "Entrega" }),
    ]),
  TimelineItem: () => el("TimelineItem", { timeLabel: "10:00" }, undefined, { title: "Qué pasó", description: "Cuéntalo en una línea." }),
  Table: () =>
    el("Table", {
      caption: "Equipo",
      columns: [{ label: "Nombre" }, { label: "Puesto" }, { label: "Proyectos", align: "end" }],
      rows: [{ cells: ["Ana López", "Diseño", "3"] }, { cells: ["Leo Díaz", "Producto", "5"] }],
    }),
  DataTable: () =>
    el("DataTable", {
      caption: "Equipo",
      locale: "es",
      pageSize: 5,
      columns: [
        { header: "Nombre", sortable: true, filterable: true },
        { header: "Proyectos", type: "number", sortable: true },
        { header: "Alta", type: "date", sortable: true },
      ],
      rows: [
        { cells: ["Ana López", "3", "2025-03-02"] },
        { cells: ["Leo Díaz", "12", "2026-01-15"] },
        { cells: ["Mia Ruiz", "1", "2024-11-30"] },
      ],
    }),
  DataView: () =>
    el(
      "DataView",
      { label: "Proyectos", min: 180, listLabel: "Lista", gridLabel: "Cuadrícula", layoutLabel: "Vista" },
      ["Atlas", "Boreal", "Cobalto"].map((name) => el("Card", { padding: "sm" }, name)),
    ),
  DashboardGrid: () =>
    el("DashboardGrid", { label: "Resumen" }, [
      el("DashboardGridItem", { title: "Ventas", w: 8 }, [el("Paragraph", {}, "Pon aquí un gráfico o una cifra.")]),
      el("DashboardGridItem", { title: "Actividad", w: 4 }, [el("Paragraph", {}, "Lo último que ha pasado.")]),
    ]),
  DashboardGridItem: () => el("DashboardGridItem", { title: "Panel" }, [el("Paragraph", {}, "Contenido del panel.")]),
  Widget: () =>
    el("Widget", { title: "Ventas" }, [el("StatTile", {}, undefined, { label: "Este mes", value: "48.200 €" })], {
      description: "Últimos 30 días",
    }),
  MetricCard: () =>
    el("MetricCard", {
      label: "Ventas",
      icon: "banknotes",
      value: 128400,
      format: { style: "currency", currency: "EUR", maximumFractionDigits: 0 },
      previous: 114200,
      period: "octubre",
      trend: [42, 44, 41, 48, 52, 50, 57, 61],
      locale: "es",
    }),
  MetricGroup: () =>
    el("MetricGroup", { label: "Este mes", columns: 3 }, [
      el("MetricCard", { variant: "plain", label: "Ventas", value: "128.400 €", delta: 0.124, period: "octubre", locale: "es" }),
      el("MetricCard", { variant: "plain", label: "Clientes nuevos", value: 1284, delta: 0.061, period: "octubre", locale: "es" }),
      el("MetricCard", {
        variant: "plain",
        label: "Bajas",
        value: "2,1 %",
        delta: -0.08,
        positive: "down",
        period: "octubre",
        locale: "es",
      }),
    ]),
  BalanceCard: () =>
    el(
      "BalanceCard",
      {
        label: "Saldo",
        value: 8425.8,
        currency: "EUR",
        locale: "es",
        delta: 0.084,
        actions: [
          { id: "send", label: "Enviar", icon: "arrow-up-tray" },
          { id: "top-up", label: "Añadir", icon: "plus" },
        ],
      },
      undefined,
      { deltaText: "+654 € este mes" },
    ),
  PaymentCard: () =>
    el(
      "PaymentCard",
      {
        holder: "Ana López",
        last4: "4242",
        expires: "08/29",
        labels: { card: "Tarjeta acabada en {last4}", holder: "Titular", expires: "Caduca" },
      },
      undefined,
      { issuer: "Tu banco" },
    ),
  Leaderboard: () =>
    el("Leaderboard", {
      label: "Mejores ventas",
      locale: "es",
      valueFormat: { style: "currency", currency: "EUR", maximumFractionDigits: 0 },
      entries: [
        { id: "ana", name: "Ana López", value: 48200, previous: 41000 },
        { id: "leo", name: "Leo Díaz", value: 41900, previous: 44100 },
        { id: "mia", name: "Mia Ruiz", value: 36700, previous: 30200 },
      ],
    }),
  ActivityFeed: () =>
    el("ActivityFeed", {
      label: "Actividad",
      locale: "es",
      items: [
        { id: "1", actor: { name: "Ana López" }, verb: "cerró", object: "el aviso 42", at: "2026-11-22T13:10:00Z" },
        { id: "2", actor: { name: "Leo Díaz" }, verb: "comentó en", object: "Precios", at: "2026-11-22T09:30:00Z" },
      ],
    }),
  ErrorState: () =>
    el("ErrorState", {}, undefined, {
      title: "Algo ha fallado",
      message: "No se pudo cargar el contenido. Vuelve a intentarlo en un momento.",
    }),
  LoadingOverlay: () => el("LoadingOverlay", {}, undefined, { message: "Cargando" }),
  NotificationBadge: () =>
    el("NotificationBadge", { count: 3, label: "{count} sin leer", locale: "es" }, [
      el("IconButton", { icon: "bell", label: "Avisos", variant: "ghost" }),
    ]),
  Skeleton: () => el("Skeleton", { pattern: "card" }),
  SkeletonGroup: () => el("SkeletonGroup", {}, [el("Skeleton", { pattern: "list", rows: 3 })], { label: "Cargando la lista" }),
  DotMatrix: () => el("DotMatrix", { pattern: "wave", label: "Cargando" }),
  CodeBlock: () =>
    el("CodeBlock", { title: "instalar.sh", language: "bash", label: "Código", hideCopy: true, code: "pnpm install\npnpm dev" }),
  FormatNumber: () => el("FormatNumber", { value: 1284000, locale: "es", options: { notation: "compact", maximumFractionDigits: 1 } }),
  FormatByte: () => el("FormatByte", { value: 1500000, locale: "es" }),
  FormatDate: () => el("FormatDate", { value: "2026-11-20", locale: "es", options: { dateStyle: "long" } }),
  FormatDuration: () => el("FormatDuration", { value: "PT1H30M", locale: "es" }),
  RelativeTime: () => el("RelativeTime", { value: "2026-11-19T09:30:00Z", locale: "es" }),
  Highlight: () => el("Highlight", { text: "Busca una palabra y se marca en el texto.", query: "palabra" }),
  JsonTree: () =>
    el("JsonTree", {
      label: "Datos",
      defaultExpandDepth: 2,
      value: { id: 42, nombre: "Atlas", activo: true, temas: ["diseño", "producto"] },
    }),
  Marquee: () =>
    el(
      "Marquee",
      { label: "Clientes", pauseLabel: "Parar", playLabel: "Seguir", duration: 20 },
      ["Atlas", "Boreal", "Cobalto", "Duna", "Eco"].map((name) => el("Badge", {}, name)),
    ),
  PricingComparison: () =>
    el("PricingComparison", {
      caption: "Compara los planes",
      locale: "es",
      labels: { included: "Incluido", excluded: "No incluido", feature: "Característica" },
      plans: [
        { id: "basico", name: "Básico", amount: 9, currency: "EUR", period: "/ mes", action: "Elegir Básico", href: "#" },
        {
          id: "equipo",
          name: "Equipo",
          amount: 29,
          currency: "EUR",
          period: "/ mes",
          featured: true,
          badge: "El más elegido",
          action: "Elegir Equipo",
          href: "#",
        },
      ],
      groups: [
        {
          title: "Espacio de trabajo",
          features: [
            { label: "Proyectos", values: { basico: "3", equipo: "Sin límite" } },
            { label: "Páginas privadas", hint: "Solo las abre quien invites", values: { equipo: true } },
            { label: "Historial", values: { basico: true, equipo: true } },
          ],
        },
      ],
    }),
  ScrollArea: () =>
    el("ScrollArea", { label: "Novedades", maxHeight: "12rem" }, [
      el(
        "Stack",
        { gap: 3 },
        Array.from({ length: 8 }, (_, i) => p(`Novedad ${i + 1}`)),
      ),
    ]),
  Timer: () =>
    el("Timer", {
      label: "Descanso",
      duration: "PT5M",
      locale: "es",
      startLabel: "Empezar",
      pauseLabel: "Pausar",
      resumeLabel: "Seguir",
      resetLabel: "Reiniciar",
      doneLabel: "Se acabó el tiempo",
      pausedLabel: "En pausa",
      leftLabel: "restantes",
    }),
  ChatHeader: () =>
    el(
      "ChatHeader",
      {
        presence: "online",
        presenceLabel: "En línea",
        statusTone: "accent",
        moreLabel: "Más acciones",
        moreActions: [
          { label: "Videollamada", icon: "video-camera" },
          { label: "Buscar en el chat", icon: "magnifying-glass" },
        ],
      },
      undefined,
      { title: "Ana López", status: "en línea", actions: [el("IconButton", { icon: "phone", label: "Llamar", variant: "ghost" })] },
    ),
  MessageBubble: () =>
    el("MessageBubble", {
      showAuthor: true,
      locale: "es",
      timeZone: "Europe/Madrid",
      message: { author: { name: "Ana López" }, createdAt: "2026-11-19T09:30:00Z", text: "¡Hola! ¿Ya está la versión nueva?" },
    }),
  DeliveryStatus: () => el("DeliveryStatus", { status: "read" }),
  ThreadSummary: () => el("ThreadSummary", { count: 12, participants: [{ name: "Ana López" }, { name: "Leo Díaz" }] }),
  TypingIndicator: () => el("TypingIndicator", { avatars: true, people: [{ name: "Ana López" }] }),
  AgentStatus: () => el("AgentStatus", { state: "thinking" }),
  Checkpoint: () => el("Checkpoint", { label: "Antes del cambio", time: "10:42", restoreLabel: "Recuperar", restoredLabel: "Recuperado" }),
  Citation: () => el("Citation", { index: 1, source: { title: "Guía de estilo", url: "https://example.com/guia" } }),
  ModelPicker: () =>
    el("ModelPicker", {
      labels: { trigger: "Modelo: {model}", options: "Opciones", models: "Modelos" },
      models: [
        { id: "aurora", label: "Aurora 3", icon: "sparkles", badge: "Nuevo" },
        { id: "orbita", label: "Órbita 5", icon: "cpu-chip" },
      ],
      toggles: [{ id: "temporal", label: "Chat temporal", icon: "clock", checked: false }],
    }),
  UsageMeter: () => el("UsageMeter", { label: "Contexto", used: 152000, limit: 200000, locale: "es" }),
  EventCalendar: () =>
    el("EventCalendar", {
      defaultView: "week",
      locale: "es",
      weekStartsOn: 1,
      dayStart: "08:00",
      dayEnd: "20:00",
      defaultDate: "2026-11-19",
      calendars: [{ id: "trabajo", name: "Trabajo", color: "1" }],
      events: [
        { id: "a", title: "Revisión de diseño", start: "2026-11-19T10:00", end: "2026-11-19T11:00", calendarId: "trabajo" },
        { id: "b", title: "Comida de equipo", start: "2026-11-20T14:00", end: "2026-11-20T15:30", calendarId: "trabajo" },
      ],
    }),
};
/** Con qué se llena cada zona; si no la admite o no está aquí, una sección vacía o un botón. */
const ZONES: Record<string, string> = {
  sidebar: "Sidebar",
  "DocsLayout.sidebar": "NavList",
  "Sidebar.footer": "SidebarItem",
  titlebar: "TitleBar",
  rail: "Rail",
  inspector: "SidePanel",
  header: "PageHeader",
  nav: "NavList",
  folders: "NavList",
  tabs: "Tabs",
  leading: "IconButton",
  brand: "InlineText",
};
export function zoneNode(parent: string, { slot, rule }: Zone): PageNode | undefined {
  const types = [ZONES[`${parent}.${slot}`] ?? ZONES[slot], rule.types?.[0], "Section", "Button"];
  const block = types.map((type) => (type ? blockOf(type) : undefined)).find((b) => b && accepts(rule, b));
  if (block?.type === "Section") return el("Section");
  if (block?.type === "IconButton") return action("Menú", "bars-3");
  return block && freshNode(block);
}
/** Lo que hay que cambiar en el bloque para que esa zona se vea. */
const NEEDS: Record<string, Record<string, JsonValue>> = {
  "AuthLayout.media": { variant: "split" },
  "ChatLayout.details": { detailsOpen: true },
  "SettingsLayout.saveBar": { dirty: true },
};
export const zoneNeeds = (parent: string, slot: string) => NEEDS[`${parent}.${slot}`];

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

const muted = { color: "fg-muted" };
const button = (text: string, variant = "primary") => el("Button", { variant, size: "lg" }, text);
const link = (text: string, href = "#") => el("Link", { href, variant: "subtle" }, text);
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
