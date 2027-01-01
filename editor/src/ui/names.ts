// Nombres en español e iconos propios de la paleta, los ajustes y los valores. El catálogo trae el nombre del componente y
// un icono por grupo: aquí cada bloque se reconoce de un vistazo. Lo que falte sale con lo del catálogo.

const BLOCKS = `
Heading|Encabezado|bold
Paragraph|Texto|bars-3-bottom-left
InlineText|Texto en línea|italic
Anchor|Enlace de texto|link
List|Lista|list-bullet
ListItem|Elemento de lista|minus
Quote|Cita|chat-bubble-bottom-left-text
Prose|Artículo|newspaper
Image|Imagen|photo
Icon|Icono|star
Button|Botón|cursor-arrow-rays
IconButton|Botón de icono|plus-circle
Link|Enlace|link
Divider|Divisor|minus
Badge|Insignia|tag
Kbd|Tecla|command-line
Section|Sección|square-3-stack-3d
Container|Contenedor|arrows-pointing-in
Grid|Cuadrícula|squares-2x2
Stack|Columna|bars-4
Inline|Fila|view-columns
AspectRatio|Proporción fija|viewfinder-circle
AdaptiveLayout|Diseño adaptable|rectangle-group
PageHeader|Cabecera de página|bars-3-center-left
PageSection|Apartado|rectangle-group
LandingLayout|Página de portada|globe-alt
LandingHero|Portada|sparkles
LandingSection|Sección de portada|rectangle-stack
Card|Tarjeta|rectangle-stack
CardHeader|Cabecera de tarjeta|bars-2
CardFooter|Pie de tarjeta|ellipsis-horizontal
CardBanner|Banda de tarjeta|flag
CardMedia|Imagen de tarjeta|photo
Panel|Panel|window
Callout|Nota destacada|information-circle
Alert|Aviso|exclamation-triangle
EmptyState|Estado vacío|inbox
Spinner|Cargando|arrow-path
AudioPlayer|Reproductor de audio|musical-note
CompareSlider|Comparar imágenes|arrows-right-left
ImageCropper|Recortar imagen|scissors
ImageList|Lista de imágenes|queue-list
Masonry|Mosaico|squares-2x2
QRCode|Código QR|qr-code
SignaturePad|Firma|pencil
Waveform|Onda de audio|signal
AppBar|Barra de aplicación|minus
AuthLayout|Acceso|lock-closed
BottomNavigation|Navegación inferior|arrow-down-tray
Navbar|Barra de navegación|bars-3
NavigationMenu|Menú del sitio|bars-3-bottom-left
SiteFooter|Pie del sitio|bars-3-center-left
ChatLayout|Pantalla de chat|chat-bubble-left-right
DashboardLayout|Panel de control|chart-bar-square
DocsLayout|Documentación|book
MailLayout|Correo|envelope
ProfileLayout|Perfil|user-circle
SettingsLayout|Pantalla de ajustes|cog
KanbanLayout|Pantalla kanban|view-columns
Shell|Armazón|window
Sidebar|Barra lateral|bars-3-bottom-left
SidePanel|Panel lateral|bars-3-bottom-right
SplitPane|Paneles divididos|arrows-right-left
Affix|Fijo al desplazar|map-pin
Menubar|Barra de menús|bars-3
DeviceSummary|Ficha de un equipo|server
DiagramLegend|Leyenda de un diagrama|queue-list
FolderCard|Carpeta|folder
Node|Nodo suelto|cube
NodeCanvas|Lienzo de nodos|share
NodeControls|Botones del lienzo|magnifying-glass-plus
NodeListView|Nodos en lista|list-bullet
NodeMinimap|Mapa del lienzo|map
PortPanel|Panel de puertos|squares-2x2
Redact|Dato oculto|eye-slash
SpecList|Especificaciones|cpu-chip
StoragePool|Almacenamiento|circle-stack
CommandPalette|Paleta de comandos|command-line
SearchView|Búsqueda|magnifying-glass
AccountMenu|Menú de la cuenta|user-circle
PresenceBadge|Disponibilidad|signal
ProfileEditor|Editar el perfil|pencil-square
SettingsSection|Sección de ajustes|adjustments-horizontal
SettingRow|Ajuste|adjustments-vertical
AdaptiveSwitch|Dos formas según el ancho|mobile
AdaptiveTable|Tabla que pasa a fichas|table-cells
AdaptiveTabs|Pestañas según el ancho|folder
AdaptiveToolbar|Barra según el ancho|wrench-screwdriver
ResizeHandle|Panel de ancho variable|arrows-right-left
PaneLayoutPane|Panel del mosaico|window
PaneLayout|Ventanas|square-2-stack
TabStrip|Pestañas de trabajo|folder
TitleBar|Barra de título|minus
Page|Página|document
ShellToggle|Botón de panel|bars-3
SidebarSection|Grupo de entradas|queue-list
SidebarItem|Entrada|link
SidebarTrigger|Plegar la barra lateral|chevron-double-left
RailItem|Botón del rail|plus-circle
Rail|Barra de iconos|ellipsis-vertical
Pane|Panel dividido|window
PaneHeader|Cabecera de panel|bars-2
Float|Elemento flotante|cloud
FloatingPanel|Ventana flotante|square-2-stack
SkipLink|Saltar al contenido|forward
ButtonGroup|Grupo de botones|view-columns
CopyButton|Copiar|clipboard-document
DownloadTrigger|Descargar|arrow-down-tray
Fab|Botón flotante|plus-circle
ArcMenu|Menú en arco|bars-2
FabMenu|Menú flotante|square-plus
SegmentedControl|Selector segmentado|adjustments-horizontal
SplitButton|Botón con menú|chevron-down
Swap|Intercambio|arrow-refresh
Toggle|Botón de estado|power
ToggleGroup|Grupo de estados|adjustments-vertical
Toolbar|Barra de herramientas|wrench
CalendarHeatmap|Actividad anual|fire
EventCalendar|Agenda|calendar-days
FreeBusy|Disponibilidad|calendar-date-range
HabitCalendar|Hábitos|check-circle
SlotPicker|Elegir hora|clock
TimelineView|Cronograma|bars-3-center-right
Carousel|Carrusel|film
Gallery|Galería|photo
Lightbox|Imagen ampliada|magnifying-glass-plus
Stories|Historias|play-circle
AnimatedNumber|Contador|variable
AreaChart|Gráfico de áreas|presentation-chart-line
BarChart|Gráfico de barras|chart-bar
LineChart|Gráfico de líneas|arrow-trending-up-right
PieChart|Gráfico circular|chart-pie
DonutChart|Gráfico de anillo|chart-pie
ComboChart|Gráfico combinado|presentation-chart-bar
RadarChart|Gráfico de radar|target
ScatterChart|Dispersión|sparkles
HeatmapChart|Mapa de calor|table-cells
Sparkline|Minigráfico|arrow-trending-up-right
BulletChart|Gráfico de objetivo|target
CategoryBar|Barra por categorías|bars-2
CategoryTile|Categoría|squares-2x2
CodeBlock|Código|code-bracket
FeatureCard|Característica|light-bulb
Highlight|Texto resaltado|paint-brush
Marquee|Cinta en movimiento|forward
OfferCard|Oferta|percent-badge
PricingCard|Tarjeta de precio|credit-card
PricingTable|Tabla de precios|currency-euro
PricingComparison|Comparativa de planes|scale
ProductCard|Producto|shopping-bag
ScrollArea|Zona con desplazamiento|arrows-up-down
Timer|Temporizador|clock
ActivityFeed|Actividad|bell-alert
BalanceCard|Saldo|wallet
PaymentCard|Tarjeta de pago|credit-card
BarList|Lista de barras|bars-3-bottom-left
DashboardGrid|Rejilla de widgets|squares-2x2
FunnelChart|Embudo|funnel
Gauge|Medidor|gauge
KanbanBoard|Tablero kanban|view-columns
Leaderboard|Clasificación|trophy
MetricCard|Métrica|arrow-trending-up-right
MetricGroup|Grupo de métricas|chart-bar-square
ProgressGoal|Objetivo|flag
Widget|Widget|puzzle-piece
Avatar|Avatar|user-circle
AvatarGroup|Grupo de avatares|user-group
Chip|Ficha|tag
CircularProgress|Progreso circular|arrow-path
Progress|Barra de progreso|bars-2
DataTable|Tabla de datos|table-cells
Table|Tabla|table-cells
DescriptionList|Lista de detalles|clipboard-document-list
FilterBar|Filtros|funnel
Item|Elemento|bars-2
PriceTag|Precio|currency-euro
Rating|Valoración|star
ReviewCard|Reseña|chat-bubble-bottom-text
ReviewSummary|Resumen de reseñas|hand-thumb-up
StatTile|Dato|calculator
StatGroup|Grupo de datos|calculator
StatusDot|Punto de estado|radio
Timeline|Línea de tiempo|clock
AttentionRing|Anillo de atención|target
ParticleRing|Anillo de partículas|sparkles
Backdrop|Fondo decorativo|photo
BorderBeam|Borde animado|stop
Confetti|Confeti|cake
Glow|Resplandor|sun
TextEffect|Texto animado|sparkles
Wallpaper|Fondo animado|swatch
Banner|Cartel|megaphone
ErrorState|Error|exclamation-circle
Skeleton|Esqueleto de carga|bars-4
NotificationCenter|Notificaciones|bell
Calendar|Calendario|calendar
Checkbox|Casilla|check
CheckboxGroup|Grupo de casillas|clipboard-document-check
ColorPicker|Selector de color|swatch
InputGroupAddon|Adorno del campo|tag
InputGroupInput|Campo del grupo|pencil
InputGroupTextarea|Campo largo del grupo|bars-3-bottom-left
InputGroupText|Texto del adorno|language
Combobox|Buscador de opciones|magnifying-glass
DatePicker|Fecha|calendar
DateRangePicker|Rango de fechas|calendar-date-range
Field|Campo|pencil-square
Fieldset|Grupo de campos|rectangle-group
FileUpload|Subir archivo|arrow-up-tray
Form|Formulario|clipboard-document-list
Input|Campo de texto|pencil-square
NumberInput|Número|calculator
OTPInput|Código de verificación|key
PasswordInput|Contraseña|lock-closed
Radio|Opción única|stop-circle
RadioGroup|Grupo de opciones|list-bullet
SearchInput|Búsqueda|magnifying-glass
Select|Desplegable|chevron-up-down
NativeSelect|Desplegable del sistema|chevron-up-down
Slider|Deslizador|adjustments-horizontal
Switch|Interruptor|power
TagsInput|Etiquetas|tag
Textarea|Texto largo|document-text
ThemeSwitch|Cambio de tema|moon
TimePicker|Hora|clock
Accordion|Acordeón|bars-arrow-down
AccordionItem|Sección|bars-arrow-down
BackToTop|Volver arriba|arrow-up-circle
Breadcrumb|Migas de pan|chevron-right
Collapsible|Plegable|chevron-down
NavList|Lista de enlaces|queue-list
Pagination|Paginación|ellipsis-horizontal
Stepper|Pasos|numbered-list
StepperStep|Paso|numbered-list
NavLink|Enlace de lista|link
FieldGroup|Fila de campos|view-columns
TableOfContents|Índice|list-bullet
Tabs|Pestañas|folder
TabPanel|Pestaña|folder
Tree|Árbol|folder-open
Command|Comandos|command-line
ConfirmDialog|Confirmación|question-mark-circle
Drawer|Cajón|bars-3-bottom-right
Menu|Menú|bars-3
Modal|Ventana emergente|window
Popover|Globo|chat-bubble-bottom-center
Tooltip|Descripción emergente|information-circle
Tour|Visita guiada|map
Toast|Aviso breve|bell-alert
MemberList|Miembros|user-group
Persona|Persona|user
ProfileHeader|Cabecera de perfil|identification
UserCard|Tarjeta de usuario|identification
Countdown|Cuenta atrás|clock
Clock|Reloj|clock
WorldClock|Reloj mundial|globe-alt
ChatHeader|Cabecera de chat|chat-bubble-left-right
MessageBubble|Mensaje|chat-bubble-bottom-left-text
DeliveryStatus|Entrega de un mensaje|check
ThreadSummary|Hilo de respuestas|chat-bubble-left-right
TypingIndicator|Alguien escribe|ellipsis-horizontal
AgentStatus|Estado del asistente|sparkles
Checkpoint|Punto de control|bookmark
Citation|Cita de una fuente|link
ModelPicker|Elegir modelo|cpu-chip
UsageMeter|Medidor de uso|chart-bar
FormatNumber|Número con formato|calculator
FormatByte|Tamaño de archivo|server
FormatDate|Fecha con formato|calendar
FormatDuration|Duración|clock
RelativeTime|Hace cuánto|clock
JsonTree|Árbol de datos|code-bracket
DashboardGridItem|Hueco del panel|squares-2x2
DataView|Lista o cuadrícula|squares-2x2
ItemGroup|Grupo de filas|queue-list
TimelineItem|Momento de la cronología|clock
Meter|Medidor|chart-bar
OverflowList|Lista que se recoge|ellipsis-horizontal
PriceBreakdown|Desglose del precio|banknotes
SummaryList|Resumen|list-bullet
RangeHistogram|Histograma|chart-bar
DotMatrix|Matriz de puntos|squares-2x2
LoadingOverlay|Capa de carga|arrow-path
NotificationBadge|Contador de avisos|bell
SkeletonGroup|Grupo de marcadores|rectangle-stack
DateField|Fecha por partes|calendar
DateInput|Fecha escrita|calendar
DateTimePicker|Fecha y hora|calendar-days
DateTimeRangePicker|Rango de fecha y hora|calendar-days
MonthPicker|Elegir mes|calendar
WeekPicker|Elegir semana|calendar
YearPicker|Elegir año|calendar
TimeField|Hora por partes|clock
TimeRangePicker|Rango de horas|clock
TimeZoneSelect|Zona horaria|globe-alt
Editable|Texto editable|pencil
InputGroup|Campo con añadidos|rectangle-group
Listbox|Lista para elegir|list-bullet
MaskedInput|Campo con formato|credit-card
Mentions|Menciones|user
ActionBar|Barra de acciones|bars-2
ContextMenu|Menú contextual|cursor-arrow-rays
HoverCard|Ficha al pasar|identification
Popconfirm|Confirmar en el sitio|question-mark-circle
Toggletip|Aclaración al pulsar|information-circle
`;

const table = new Map(
  BLOCKS.trim()
    .split("\n")
    .map((line) => {
      const [type, title, icon] = line.split("|") as [string, string, string];
      return [type, { title, icon }] as const;
    }),
);
export const namedBlocks = table;

export const PROP_LABELS: Record<string, string> = {
  variant: "Tipo",
  size: "Tamaño",
  icon: "Icono",
  iconRight: "Icono al final",
  iconVariant: "Trazo del icono",
  as: "Etiqueta HTML",
  tag: "Etiqueta HTML",
  headingLevel: "Nivel del título",
  level: "Nivel",
  label: "Nombre accesible",
  tone: "Tono",
  align: "Alineación",
  justify: "Distribución",
  loading: "Carga",
  "StepperStep.loading": "En curso",
  gap: "Separación",
  href: "Enlace",
  width: "Ancho",
  height: "Alto",
  padding: "Relleno",
  src: "Dirección de la imagen",
  alt: "Texto alternativo",
  ordered: "Numerada",
  cite: "Fuente",
  name: "Nombre con el que se envía",
  "Icon.name": "Icono",
  fullWidth: "Ancho completo",
  active: "Activo",
  external: "Abre fuera del sitio",
  externalLabel: "Aviso de enlace externo",
  ratio: "Proporción",
  orientation: "Orientación",
  spacing: "Espacio",
  emphasis: "Énfasis",
  material: "Material",
  dot: "Con punto",
  keys: "Teclas",
  shape: "Forma",
  templates: "Plantillas por tamaño",
  measure: "Medir por",
  gutter: "Margen lateral",
  min: "Ancho mínimo de columna",
  wrap: "Saltar de línea",
  id: "Identificador",
  columns: "Columnas",
  open: "Abierta al empezar",
  defaultOpen: "Abierto al empezar",
  disabled: "Desactivado",
  type: "Clase de dato",
  "Accordion.type": "Abiertas a la vez",
  "Button.type": "En un formulario",
  collapsible: "Se pueden cerrar todas",
  overflow: "Si no caben",
  moreLabel: "Nombre del botón «Más»",
  peek: "Alto que se ve plegado",
  surface: "Superficie",
  glow: "Halo",
  position: "Posición",
  scrim: "Fundido",
  tint: "Teñir con el tono",
  pattern: "Dibujo",
  seed: "Semilla del dibujo",
  animated: "Con movimiento",
  price: "Precio",
  features: "Características",
  featured: "Destacado",
  dismissible: "Se puede cerrar",
  dismissLabel: "Nombre del botón de cierre",
  defaultChecked: "Al empezar",
  optionalLabel: "Texto si no es obligatorio",
  labelPlacement: "Sitio de la etiqueta",
  validate: "Avisar del error",
  action: "Adónde se envía",
  method: "Forma de envío",
  autoComplete: "Dato que rellena el navegador",
  mono: "Letra de ancho fijo",
  minLength: "Mínimo de caracteres",
  maxLength: "Máximo de caracteres",
  strength: "Medidor de seguridad",
  toggleLabel: "Nombre del botón de mostrar",
  toggleHint: "Explicación del botón de mostrar",
  labelPosition: "Sitio de la etiqueta",
  rows: "Alto en líneas",
  resize: "Cambiar el alto a mano",
  autoRows: "Crece con el texto",
  maxRows: "Alto máximo en líneas",
  maxItems: "Niveles a la vista",
  itemsBeforeCollapse: "Niveles antes del menú",
  itemsAfterCollapse: "Niveles después del menú",
  collapsedLabel: "Nombre del botón «…»",
  page: "Página actual",
  pageCount: "Cuántas páginas",
  getHref: "Dirección de cada página",
  siblingCount: "Páginas a cada lado",
  previousLabel: "Nombre de «Anterior»",
  nextLabel: "Nombre de «Siguiente»",
  current: "Paso actual",
  navLabels: "Textos de los botones",
  required: "Obligatorio",
  invalid: "Con error",
  placeholder: "Texto de ejemplo",
  defaultValue: "Valor al empezar",
  layout: "Disposición",
  placement: "Colocación",
  options: "Opciones",
  block: "Ancho completo",
  image: "Foto",
  avatar: "Persona o empresa",
  meta: "Datos",
  labels: "Textos para lectores de pantalla",
  ariaLabel: "Nombre accesible",
  "Input.pattern": "Expresión que tiene que cumplir",
  "Input.min": "Número más bajo",
  "Input.max": "Número más alto",
  value: "Valor",
  items: "Elementos",
  "Breadcrumb.items": "Niveles",
  "Menu.items": "Entradas",
  "Navbar.items": "Entradas",
  "NavigationMenu.items": "Entradas",
  "BottomNavigation.items": "Destinos",
  "BottomNavigation.value": "Destino actual",
  "BottomNavigation.labels": "Texto de los destinos",
  "SiteFooter.columns": "Columnas de enlaces",
  "Shell.height": "Alto",
  "SidebarItem.label": "Texto",
  "RailItem.label": "Texto",
  "SidebarItem.active": "Es la página actual",
  "RailItem.active": "Es la sección actual",
  "SidebarSection.count": "Cuántos hay",
  "SkipLink.target": "Ancla del contenido",
  "Float.offset": "Cuánto sale de la esquina",
  panel: "Qué panel mueve",
  collapseOnScroll: "Se pliega al bajar",
  collapseDistance: "En cuántos píxeles se pliega",
  mainAs: "Etiqueta HTML",
  view: "Qué se ve primero",
  detailsOpen: "Con los detalles",
  navLabel: "Nombre de la navegación",
  asideLabel: "Nombre del lateral",
  toc: "Índice",
  nav: "Apartados",
  previous: "Página anterior",
  next: "Página siguiente",
  foldersLabel: "Nombre de las carpetas",
  listLabel: "Nombre de la lista",
  readerLabel: "Nombre del mensaje",
  menuLabel: "Nombre del menú",
  closeLabel: "Nombre del botón de cierre",
  actionsLabel: "Nombre de las acciones",
  focused: "Es el panel en uso",
  dirty: "Hay cambios sin guardar",
  dirtyLabel: "Aviso de cambios sin guardar",
  sidebarLabel: "Nombre de la barra lateral",
  sidebarWidth: "Ancho de la barra lateral",
  inspectorLabel: "Nombre del panel de detalles",
  inspectorWidth: "Ancho del panel de detalles",
  resizable: "Se puede ensanchar a mano",
  sidebarBreakpoint: "La barra lateral se guarda por debajo de",
  inspectorBreakpoint: "Los detalles se guardan por debajo de",
  railBreakpoint: "La barra de iconos se guarda por debajo de",
  skipLinkLabel: "Enlace para saltar al contenido",
  closeOverlayLabel: "Nombre de cerrar un panel",
  padded: "Con relleno",
  grow: "Ocupa el alto que sobre",
  controls: "Ancla de la barra lateral",
  shortcut: "Con Ctrl+B",
  social: "Redes y contacto",
  bottomLinks: "Enlaces del aviso legal",
  direction: "Dirección",
  defaultSizes: "Reparto",
  dividerLabel: "Nombre del separador",
};

/** En una ficha de datos algunas palabras significan otra cosa que en un bloque suelto. */
export const DATA_LABELS: Record<string, string> = {
  actions: "Acciones",
  addable: "Se pueden añadir",
  animate: "Animar",
  ariaLabel: "Nombre accesible",
  author: "Autor",
  avatar: "Foto",
  badge: "Insignia",
  cards: "Tarjetas",
  categories: "Categorías",
  category: "Categoría",
  centerLabel: "Texto del centro",
  centerValue: "Valor del centro",
  children: "Dentro",
  clearable: "Se puede vaciar",
  code: "Código",
  color: "Color",
  colors: "Colores",
  columns: "Columnas",
  data: "Datos",
  date: "Fecha",
  days: "Días",
  defaultOpen: "Abierto al empezar",
  defaultValue: "Valor inicial",
  defaultView: "Vista inicial",
  description: "Descripción",
  details: "Detalles",
  disabled: "Desactivado",
  due: "Vence",
  duration: "Duración",
  end: "Fin",
  events: "Eventos",
  files: "Archivos",
  filters: "Filtros",
  framed: "Con marco",
  groups: "Grupos",
  highlight: "Resaltado",
  hourCycle: "12 o 24 horas",
  id: "Identificador",
  items: "Elementos",
  key: "Dato",
  kind: "Clase",
  label: "Etiqueta",
  labels: "Textos propios",
  legend: "Leyenda",
  level: "Nivel",
  limit: "Límite",
  locale: "Idioma y formato",
  marker: "Marcador",
  max: "Máximo",
  members: "Miembros",
  messages: "Mensajes",
  min: "Mínimo",
  multiple: "Varios a la vez",
  name: "Nombre",
  now: "Hora fija",
  options: "Opciones",
  parts: "Partes",
  patterns: "Con tramas",
  peaks: "Onda",
  placeholder: "Texto de ayuda",
  priority: "Prioridad",
  progress: "Avance",
  range: "Periodo",
  risk: "Riesgo",
  role: "Rol",
  roles: "Roles",
  searchable: "Con buscador",
  seconds: "Con segundos",
  series: "Series",
  sort: "Orden",
  sources: "Fuentes",
  stacked: "Apilado",
  stages: "Etapas",
  start: "Inicio",
  state: "Estado",
  status: "Estado",
  steps: "Pasos",
  subtitle: "Subtítulo",
  summary: "Resumen",
  target: "Objetivo",
  tasks: "Tareas",
  text: "Texto",
  timeZone: "Zona horaria",
  title: "Título",
  to: "Hasta",
  tooltip: "Con detalle al pasar",
  type: "Clase",
  unit: "Unidad",
  units: "Unidades",
  url: "Dirección",
  value: "Valor",
  valueFormat: "Formato del número",
  valueLabel: "Nombre del valor",
  values: "Valores",
  weekStartsOn: "Primer día de la semana",
  xKey: "Dato del eje horizontal",
  xLabel: "Título del eje horizontal",
  yKey: "Dato del eje vertical",
  yLabel: "Título del eje vertical",
  zone: "Con zona",
  zones: "Zonas",
  links: "Enlaces",
  badgeLabel: "Lo que se lee del aviso",
  conversation: "Conversación",
  onThisPage: "En esta página",
  pager: "Páginas",
  toc: "Índice",
  nav: "Navegación",
  from: "Desde",
  levels: "Tramos",
  encoding: "Se distingue por",
  showStats: "Con resumen",
  showLegend: "Con leyenda",
  outline: "Con contorno",
  today: "Día de hoy",
  attendees: "Asistentes",
  busy: "Ocupado",
  workingHours: "Horario laboral",
  optional: "Opcional",
  meta: "Dato secundario",
  step: "Paso",
  dayStart: "Empieza el día",
  dayEnd: "Acaba el día",
  states: "Estados",
  note: "Nota",
  month: "Mes",
  year: "Año",
  slots: "Huecos",
  availability: "Disponibilidad",
  hostTimeZone: "Zona de quien recibe",
  timeZones: "Zonas para elegir",
  mode: "Modo",
  group: "Grupo",
  dependsOn: "Depende de",
  milestone: "Es un hito",
  editable: "Se puede editar",
  collapsed: "Plegado",
  scale: "Escala",
  criticalPath: "Ruta crítica",
  dependencies: "Con dependencias",
  resources: "Recursos",
  allDay: "Todo el día",
  calendarId: "Calendario",
  done: "Hecho",
  location: "Lugar",
  rrule: "Repetición (RRULE)",
  exdate: "Días sin repetir",
  recurrenceId: "Repetición que cambia",
  seriesId: "Serie",
  resourceIds: "Recursos que usa",
  startEditable: "Se puede mover",
  durationEditable: "Se puede alargar",
  calendars: "Calendarios",
  visible: "Visible",
  snapDuration: "Encaje al arrastrar",
  virtualizeFrom: "Aligerar desde",
  virtualizeAt: "Aligerar desde",
  virtualize: "Aligerar listas largas",
  selectable: "Se puede seleccionar",
  detail: "Detalle",
  collapsible: "Se puede plegar",
  allowAlways: "Con «Permitir siempre»",
  decision: "Decisión",
  versions: "Versiones",
  language: "Lenguaje",
  preview: "Vista previa",
  version: "Versión",
  downloadName: "Nombre al descargar",
  closable: "Se puede cerrar",
  startedAt: "Empezó",
  endedAt: "Terminó",
  input: "Entrada",
  output: "Salida",
  error: "Error",
  snippet: "Extracto",
  feedback: "Opinión",
  branch: "Rama",
  index: "Posición",
  count: "Cuántos",
  announce: "Se anuncia al lector",
  streaming: "Escribiéndose",
  models: "Modelos",
  model: "Modelo",
  tools: "Herramientas",
  usage: "Uso",
  used: "Usado",
  attach: "Se puede adjuntar",
  accept: "Archivos admitidos",
  sendOn: "Se envía con",
  quote: "Cita",
  contexts: "Contexto",
  halo: "Con halo",
  voice: "Con voz",
  showLibrary: "Con código de librerías",
  libraryPatterns: "Rutas de librerías",
  layout: "Disposición",
  hints: "Con pistas",
  callId: "Identificador de la llamada",
  maxDuration: "Duración máxima",
  bars: "Barras",
  showLabel: "Con texto",
  defaultUrl: "Dirección inicial",
  sandbox: "Permisos del marco",
  allow: "Funciones permitidas",
  defaultViewport: "Ancho inicial",
  viewports: "Anchos para elegir",
  format: "Formato",
  live: "Aviso al lector",
  axis: "Eje",
  xType: "Clase de eje horizontal",
  xFormat: "Formato del eje horizontal",
  yMin: "Mínimo del eje vertical",
  yMax: "Máximo del eje vertical",
  yTicks: "Marcas del eje vertical",
  grid: "Con cuadrícula",
  curve: "Forma de la línea",
  markers: "Con puntos",
  defaultHidden: "Series ocultas al empezar",
  ranges: "Tramos",
  rangeLabels: "Nombres de los tramos",
  showLabels: "Con etiquetas",
  y2Min: "Mínimo del segundo eje",
  y2Max: "Máximo del segundo eje",
  y2Format: "Formato del segundo eje",
  valueKey: "Dato del valor",
  domain: "Límites",
  midpoint: "Punto medio",
  showValues: "Con valores",
  gridShape: "Forma de la cuadrícula",
  sizeKey: "Dato del tamaño",
  seriesKey: "Dato de la serie",
  labelKey: "Dato del nombre",
  trend: "Con tendencia",
  sizeLabel: "Nombre del tamaño",
  xValueFormat: "Formato del valor horizontal",
  sizeFormat: "Formato del tamaño",
  xMin: "Mínimo del eje horizontal",
  xMax: "Máximo del eje horizontal",
  showEnd: "Marcar el último",
  zero: "Empezar en cero",
  caller: "Quién llama",
  video: "Con vídeo",
  muted: "Silenciado",
  camera: "Cámara encendida",
  selector: "Dónde busca",
  defaultQuery: "Búsqueda inicial",
  matchCase: "Distinguir mayúsculas",
  maxFiles: "Archivos como máximo",
  emoji: "Emoji",
  mentions: "Menciones",
  trigger: "Se abre con",
  replyTo: "Responde a",
  editing: "Editando",
  maxLength: "Longitud máxima",
  presence: "Presencia",
  lastMessage: "Último mensaje",
  lastAuthor: "Autor del último",
  lastMine: "El último es mío",
  lastAt: "Hora del último",
  unread: "Sin leer",
  mention: "Me mencionan",
  pinned: "Fijado",
  draft: "Borrador",
  typing: "Escribiendo",
  defaultSelectedId: "Elegido al empezar",
  search: "Con buscador",
  recent: "Recientes",
  defaultTone: "Tono de piel",
  authorId: "Autor",
  createdAt: "Enviado",
  attachments: "Adjuntos",
  played: "Escuchado",
  address: "Dirección",
  image: "Imagen",
  latitude: "Latitud",
  longitude: "Longitud",
  site: "Sitio web",
  forwarded: "Reenviado",
  editedAt: "Editado",
  deletedAt: "Borrado",
  reactions: "Reacciones",
  mine: "Mío",
  thread: "Hilo",
  participants: "Participantes",
  currentUserId: "Quién soy",
  groupWithin: "Agrupar si pasan menos de",
  unreadFrom: "Sin leer desde",
  initialAnchor: "Empezar en",
  hasOlder: "Hay anteriores",
  loadingOlder: "Cargando anteriores",
  quickReactions: "Reacciones rápidas",
  composer: "Con caja de escribir",
  unpinnable: "Se puede desfijar",
  add: "Se puede añadir",
  quick: "Reacciones rápidas",
  rates: "Velocidades",
  display: "Texto del valor",
  previous: "Valor anterior",
  delta: "Diferencia",
  positive: "Es bueno que",
  period: "Periodo",
  absFormat: "Formato de la diferencia",
  hint: "Pista",
  arc: "Arco",
  needle: "Con aguja",
  assignees: "Responsables",
  dueISO: "Vence",
  columnsMovable: "Las columnas se mueven",
  columnsRenamable: "Las columnas se renombran",
  elapsed: "Tiempo pasado",
  hideHeader: "Sin cabecera",
  notifications: "Avisos",
  body: "Texto",
  time: "Hora",
  read: "Leído",
  viewAllHref: "Enlace a todos",
  placement: "Posición",
  silent: "Sin aviso al lector",
  indeterminate: "Sin valor conocido",
  controller: "Controlador",
  inline: "Dentro de su contenedor",
  isLeaf: "Es final",
  showCheckedStrategy: "Qué se muestra elegido",
  changeOnSelect: "Se puede elegir la rama",
  levelLabels: "Nombres de los niveles",
  displaySeparator: "Separador que se ve",
  separator: "Separador",
  required: "Obligatorio",
  invalid: "Con error",
  startAngle: "Ángulo inicial",
  thickness: "Grosor",
  marks: "Marcas",
  showValue: "Con el valor",
  caption: "Pie",
  form: "Formulario",
  defaultFormat: "Formato inicial",
  alpha: "Con transparencia",
  readOnly: "Solo lectura",
  formats: "Formatos",
  systemPicker: "Con el selector del sistema",
  swatches: "Muestras",
  eyeDropper: "Con cuentagotas",
  fields: "Con campos",
  channel: "Canal",
  block: "Ancho completo",
  ariaLabelledby: "Nombrado por",
  requireModifier: "Pide tecla modificadora",
  platform: "Plataforma",
  nodes: "Ramas",
  defaultExpanded: "Abiertos al empezar",
  maxChips: "Etiquetas como máximo",
  analyze: "Calcular la onda",
  skipBack: "Segundos atrás",
  skipForward: "Segundos adelante",
  aspect: "Proporción",
  defaultCrop: "Recorte inicial",
  x: "Horizontal",
  y: "Vertical",
  minSize: "Tamaño mínimo",
  crossOrigin: "Permiso de otro origen",
  margin: "Margen",
  defaultMode: "Modo inicial",
  defaultName: "Nombre inicial",
  drawOnly: "Solo dibujar",
  strokeWidth: "Grosor del trazo",
  defaultPosition: "Posición inicial",
  threshold: "Aparece a partir de",
  focusTarget: "Destino del foco",
  smooth: "Desplazamiento suave",
  defaultActive: "Activo al empezar",
  compact: "Compacto",
  offset: "Distancia al borde",
  hideTitle: "Sin título",
  email: "Correo",
  pending: "Pendiente",
  locked: "Bloqueado",
  groupBy: "Agrupar por",
  invitable: "Se puede invitar",
  presenceLabels: "Nombres de la presencia",
  online: "Conectado",
  away: "Ausente",
  dnd: "No molestar",
  offline: "Desconectado",
  oof: "Fuera de la oficina",
  lastSeen: "Visto por última vez",
  lineNumbers: "Con números de línea",
  highlightLines: "Líneas resaltadas",
  startLine: "Primera línea",
  maxHeight: "Alto máximo",
  defaultFile: "Archivo inicial",
  before: "Antes",
  after: "Después",
  patch: "Parche",
  context: "Líneas de contexto",
  wordDiff: "Diferencias por palabra",
  fileName: "Nombre del archivo",
  hideModeToggle: "Sin cambio de vista",
  entries: "Entradas",
  source: "Origen",
  message: "Mensaje",
  defaultLevels: "Niveles al empezar",
  follow: "Seguir el final",
  timeFormat: "Formato de la hora",
  prompt: "Indicador",
  defaultOutput: "Salida inicial",
  history: "Historial",
  maxLines: "Líneas como máximo",
  theme: "Tema",
  numerals: "Números",
  blink: "Dos puntos que parpadean",
  announceEvery: "Avisar cada",
  showTarget: "Con la fecha final",
  presets: "Atajos",
  reference: "Ciudad de referencia",
  removable: "Se puede quitar",
  src: "Dirección",
  alt: "Texto alternativo",
  amount: "Importe",
  currency: "Moneda (USD, EUR)",
  included: "Incluida",
  excluded: "No incluida",
  trimZeros: "Sin decimales si es entero",
  shortcut: "Atajo",
  danger: "Acción peligrosa",
  next: "Siguiente",
  finish: "Terminar",
  icon: "Icono",
  href: "Enlace",
  valueMissing: "Si está vacío",
  badInput: "Si no se entiende",
  typeMismatch: "Si no tiene la forma del dato",
  patternMismatch: "Si no cumple la expresión",
  tooShort: "Si es corto",
  tooLong: "Si es largo",
  rangeUnderflow: "Si es menor",
  rangeOverflow: "Si es mayor",
  stepMismatch: "Si no encaja en el salto",
  customError: "Otro error",
};

export const VALUE_LABELS: Record<string, string> = {
  true: "Sí",
  sidebar: "Barra lateral",
  inspector: "Panel de detalles",
  viewport: "El de la pantalla",
  container: "El del contenedor",
  small: "Pequeña",
  large: "Grande",
  centered: "Centrado",
  always: "Siempre",
  static: "En su sitio",
  conversation: "Conversación",
  reader: "Mensaje",
  dock: "Muelle",
  minimal: "Mínimo",
  column: "Una sobre otra",
  "top-center": "Arriba en el centro",
  "middle-start": "En medio al principio",
  "middle-end": "En medio al final",
  "bottom-center": "Abajo en el centro",
  single: "Una",
  scroll: "Desplazar",
  false: "No",
  start: "Inicio",
  center: "Centro",
  end: "Final",
  stretch: "Estirar",
  between: "Repartir",
  split: "A los lados",
  neutral: "Neutro",
  accent: "Acento",
  success: "Éxito",
  warning: "Aviso",
  danger: "Peligro",
  info: "Información",
  muted: "Atenuado",
  current: "El del texto",
  subtle: "Suave",
  strong: "Fuerte",
  none: "Ninguno",
  full: "Completo",
  content: "Contenido",
  prose: "Lectura",
  horizontal: "Horizontal",
  vertical: "Vertical",
  lazy: "Al acercarse",
  eager: "Inmediata",
  default: "Normal",
  features: "Características",
  cta: "Llamada a la acción",
  xs: "Muy pequeño",
  sm: "Pequeño",
  md: "Mediano",
  lg: "Grande",
  xl: "Muy grande",
  fg: "Principal",
  "fg-prose": "Lectura",
  "fg-muted": "Atenuado",
  "fg-subtle": "Sutil",
  "accent-text": "Acento",
  "success-text": "Éxito",
  "warning-text": "Aviso",
  "danger-text": "Peligro",
  "info-text": "Información",
  "accent-soft": "Acento suave",
  "success-soft": "Éxito suave",
  "warning-soft": "Aviso suave",
  "danger-soft": "Peligro suave",
  "info-soft": "Información suave",
  "card-bg": "Tarjeta",
  inset: "Hundido",
  "reading-bg": "Lectura",
  surface: "Superficie 1",
  "surface-2": "Superficie 2",
  "surface-3": "Superficie 3",
  "surface-solid": "Superficie opaca",
  color: "Color",
  size: "Tamaño",
  grid: "Cuadrícula",
  table: "Tabla",
  month: "Mes",
  week: "Semana",
  day: "Día",
  h12: "12 horas",
  h23: "24 horas",
  h11: "12 horas (0–11)",
  h24: "24 horas (1–24)",
  tasks: "Tareas",
  resources: "Recursos",
  event: "Evento",
  task: "Tarea",
  milestone: "Hito",
  confirmed: "Confirmado",
  tentative: "Provisional",
  cancelled: "Cancelado",
  low: "Baja",
  medium: "Media",
  high: "Alta",
  urgent: "Urgente",
  approved: "Aprobado",
  rejected: "Rechazado",
  code: "Código",
  preview: "Vista previa",
  thinking: "Pensando",
  done: "Terminado",
  pending: "Pendiente",
  running: "En curso",
  "input-streaming": "Recibiendo la entrada",
  "awaiting-approval": "Espera aprobación",
  error: "Error",
  submitted: "Enviado",
  streaming: "Escribiendo",
  stopped: "Detenido",
  ready: "Listo",
  up: "Sube",
  down: "Baja",
  summary: "Resumen",
  enter: "Intro",
  "mod-enter": "Ctrl o Cmd + Intro",
  row: "Fila",
  list: "Lista",
  desktop: "Escritorio",
  tablet: "Tableta",
  mobile: "Móvil",
  off: "Sin aviso",
  polite: "Cuando pueda",
  assertive: "Enseguida",
  circle: "Círculo",
  square: "Cuadrado",
  diamond: "Rombo",
  triangle: "Triángulo",
  bar: "Barras",
  line: "Línea",
  area: "Área",
  category: "Categorías",
  time: "Tiempo",
  number: "Números",
  linear: "Recta",
  monotone: "Suave",
  step: "Escalones",
  chart: "Gráfico",
  sequential: "De menos a más",
  diverging: "A dos lados",
  polygon: "Polígono",
  incoming: "Entrante",
  outgoing: "Saliente",
  ongoing: "En curso",
  online: "Conectado",
  away: "Ausente",
  busy: "Ocupado",
  offline: "Desconectado",
  sending: "Enviando",
  sent: "Enviado",
  delivered: "Entregado",
  read: "Leído",
  failed: "Fallido",
  all: "Todos",
  unread: "Sin leer",
  groups: "Grupos",
  message: "Mensaje",
  system: "Sistema",
  react: "Reaccionar",
  reply: "Responder",
  forward: "Reenviar",
  copy: "Copiar",
  edit: "Editar",
  delete: "Borrar",
  new: "Lo nuevo",
  log: "Todo",
  desc: "De mayor a menor",
  soft: "Suave",
  plain: "Sin fondo",
  person: "Persona",
  agent: "Agente",
  ok: "Bien",
  maintenance: "Mantenimiento",
  empty: "Sin datos",
  toggle: "Alternar",
  menu: "Menú",
  parent: "La rama",
  child: "Las hojas",
  hue: "Tono",
  alpha: "Transparencia",
  apple: "Apple",
  other: "Otra",
  rect: "Rectángulo",
  draw: "Dibujar",
  type: "Escribir",
  sticky: "Pegado",
  fixed: "Fijo",
  role: "Rol",
  presence: "Presencia",
  unified: "Unificada",
  debug: "Depuración",
  warn: "Aviso",
  glass: "Cristal",
  solid: "Opaco",
  days: "Días",
  hours: "Horas",
  minutes: "Minutos",
  seconds: "Segundos",
  quarters: "Cuartos",
  short: "Corta",
  long: "Larga",
  segments: "Cajas",
  inline: "En línea",
  flip: "Giratorio",
  digital: "Digital",
  analog: "Analógico",
  anonymous: "Sin credenciales",
  "use-credentials": "Con credenciales",
  top: "Arriba",
  bottom: "Abajo",
  left: "Izquierda",
  right: "Derecha",
  "top-start": "Arriba, al inicio",
  "top-end": "Arriba, al final",
  "bottom-start": "Abajo, al inicio",
  "bottom-end": "Abajo, al final",
  "left-start": "Izquierda, al inicio",
  "left-end": "Izquierda, al final",
  "right-start": "Derecha, al inicio",
  "right-end": "Derecha, al final",
  button: "Nada",
  submit: "Enviarlo",
  reset: "Vaciarlo",
  bleed: "A sangre",
  dots: "Puntos",
  hex: "Hexágonos",
  mesh: "Malla de color",
  stars: "Estrellas",
  triangles: "Triángulos",
  plus: "Cruces",
  pixels: "Píxeles",
  contours: "Curvas de nivel",
  grain: "Grano",
  halftone: "Semitono",
  floating: "Dentro del campo",
  get: "Buscar (get)",
  post: "Guardar (post)",
  text: "Texto",
  email: "Correo",
  tel: "Teléfono",
  url: "Dirección web",
  search: "Búsqueda",
  date: "Fecha",
  "current-password": "Contraseña actual",
  "new-password": "Contraseña nueva",
  "one-time-code": "Código de un solo uso",
  item: "Entrada",
  label: "Título de grupo",
  separator: "Línea",
  indeterminate: "A medias",
  elevated: "Elevada",
  tinted: "Teñida",
  neon: "Neón",
  metal: "Metal",
  stacked: "Apilado",
  multiple: "Varias a la vez",
};
