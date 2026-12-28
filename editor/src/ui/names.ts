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
PaneLayout|Ventanas|square-2-stack
TabStrip|Pestañas de trabajo|folder
TitleBar|Barra de título|minus
Page|Página|document
Float|Elemento flotante|cloud
FloatingPanel|Ventana flotante|square-2-stack
SkipLink|Saltar al contenido|forward
ButtonGroup|Grupo de botones|view-columns
CopyButton|Copiar|clipboard-document
DownloadTrigger|Descargar|arrow-down-tray
Fab|Botón flotante|plus-circle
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
Slider|Deslizador|adjustments-horizontal
Switch|Interruptor|power
TagsInput|Etiquetas|tag
Textarea|Texto largo|document-text
ThemeSwitch|Cambio de tema|moon
TimePicker|Hora|clock
Accordion|Acordeón|bars-arrow-down
BackToTop|Volver arriba|arrow-up-circle
Breadcrumb|Migas de pan|chevron-right
Collapsible|Plegable|chevron-down
NavList|Lista de enlaces|queue-list
Pagination|Paginación|ellipsis-horizontal
Stepper|Pasos|numbered-list
TableOfContents|Índice|list-bullet
Tabs|Pestañas|folder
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
  gap: "Separación",
  href: "Enlace",
  width: "Ancho",
  height: "Alto",
  padding: "Relleno",
  src: "Dirección de la imagen",
  alt: "Texto alternativo",
  ordered: "Numerada",
  cite: "Fuente",
  name: "Icono",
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
};

export const VALUE_LABELS: Record<string, string> = {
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
};
