# Zui

`@zuccadev-labs/zuix-zui` es el sistema de componentes de la suite: 278 componentes en 19 grupos. Cada
componente es un contrato de HTML y CSS que solo lee tokens, así que una marca nueva no modifica componentes
y el mismo marcado sirve en cualquier framework. El paquete trae dos formas de darle vida: el binding de
React y `@zuccadev-labs/zuix-zui/dom`, sin framework ([Frameworks](./06-frameworks.md)). Sin framework se puede
cargar todo (`/dom`) o el núcleo (`/dom/core`) más las familias que use la página (`/dom/dates`, `/dom/agenda`,
`/dom/charts`, `/dom/forms`, `/dom/page`…): ver [Elegir entrada](./06-frameworks.md#elegir-entrada-todo-o-por-familias).

No depende de ninguna biblioteca de UI. En ejecución solo necesita `@zuccadev-labs/zuix-tokens`;
`@zuccadev-labs/zuix-zicon` es un peer obligatorio y React y React DOM (18.2 o posterior, o 19) son peers opcionales.

El catálogo en vivo, con el código de cada ejemplo, está en [Componentes](/components).

Relacionado: [conectar un editor visual](./12-conectar-un-editor.md), [layouts adaptativos](./13-layouts-adaptativos.md) y
[enlaces rastreables en `Pagination`](./18-seo.md).

## Catálogo

| Grupo | Componentes |
|---|---|
| Acciones | ArcMenu, Button, ButtonGroup, CopyButton, DownloadTrigger, Fab, FabMenu, IconButton, Link, SegmentedControl, SplitButton, Swap, Toggle, ToggleGroup, Toolbar |
| Formularios | Calendar, Cascader, Checkbox, CheckboxGroup, CircularSlider, ColorArea, ColorField, ColorPicker, ColorPickerTrigger, ColorSlider, ColorSwatchPicker, Combobox, DateField, DateInput, DatePicker, DateRangePicker, DateTimePicker, DateTimeRangePicker, Editable, Field, Fieldset, FileUpload, Form, Input, InputGroup, Listbox, MaskedInput, Mentions, MonthPicker, NativeSelect, NumberInput, OTPInput, PasswordInput, QuarterPicker, Radio, RadioGroup, SearchInput, Select, ShortcutInput, Slider, Switch, TagsInput, Textarea, ThemeSwitch, TimeField, TimePicker, TimeRangePicker, TransferList, TreeSelect, WeekPicker, YearPicker |
| Agenda | CalendarHeatmap, EventCalendar, FreeBusy, HabitCalendar, PerpetualYear, SlotPicker, TimelineView |
| Datos | Avatar, AvatarGroup, Badge, Chip, CircularProgress, DataTable, DataView, DescriptionList, FilterBar, Item, Kbd, Meter, OverflowList, PriceBreakdown, PriceTag, Progress, RangeHistogram, Rating, ReviewCard, ReviewSummary, StatGroup, StatTile, StatusDot, SummaryList, Table, Timeline |
| Gráficos | AnimatedNumber, AreaChart, BarChart, BulletChart, CategoryBar, ComboChart, DonutChart, HeatmapChart, LineChart, PieChart, RadarChart, ScatterChart, Sparkline |
| Estado | Alert, Banner, DotMatrix, EmptyState, ErrorBoundary, ErrorState, LoadingOverlay, NotificationBadge, NotificationCenter, Skeleton, Spinner, TopProgress |
| Contenido | AspectRatio, Callout, Card, CardBanner, CardFooter, CardHeader, CardMedia, CategoryTile, CodeBlock, Divider, FeatureCard, FormatByte, FormatDate, FormatDuration, FormatNumber, Highlight, JsonTree, Marquee, OfferCard, Panel, PricingCard, PricingComparison, PricingTable, ProductCard, Prose, RelativeTime, ScrollArea, Timer |
| Medios | AudioPlayer, CompareSlider, ImageCropper, ImageList, Masonry, QRCode, SignaturePad, Waveform |
| Efectos | AttentionRing, Backdrop, BorderBeam, Confetti, Glow, ParticleRing, TextEffect, Wallpaper |
| Capas | ActionBar, Command, CommandPalette, ConfirmDialog, ContextMenu, Drawer, HoverCard, Menu, Modal, Popconfirm, Popover, SearchView, Toast, Toggletip, Tooltip, Tour |
| Navegación | Accordion, Affix, BackToTop, Breadcrumb, Collapsible, Menubar, NavList, Pagination, Stepper, TableOfContents, Tabs, Tree |
| Carousel | Carousel, Gallery, Lightbox, Stories |
| Tiempo | AnalogClock, Clock, Countdown, DurationField, TimeZoneSelect, WorldClock |
| Terminal y código | CodeViewer, DiffViewer, LogConsole, Terminal |
| Chat y mensajería | CallCard, ChatHeader, ChatSearch, Composer, ConversationList, DeliveryStatus, EmojiPicker, MessageBubble, MessageList, PinnedBar, Reactions, ThreadSummary, TypingIndicator, VoiceNote |
| IA y agentes | AgentPlan, AgentStatus, ApprovalCard, Artifact, AssistantMessage, BranchPicker, Checkpoint, Citation, Markdown, ModelPicker, PromptInput, Reasoning, Sources, StackTrace, Suggestions, ToolCall, UsageMeter, VoiceInput, WebPreview |
| Dashboard y tableros | ActivityFeed, BalanceCard, BarList, DashboardGrid, DeltaBadge, FunnelChart, Gauge, KanbanBoard, Leaderboard, MetricCard, MetricGroup, PaymentCard, ProgressGoal, Tracker, Widget |
| Usuarios y perfiles | AccountMenu, MemberList, Persona, PresenceBadge, ProfileEditor, ProfileHeader, SettingsSection, UserCard |
| Nodos | Node, NodeCanvas, NodeControls, NodeListView, NodeMinimap |
| Diagramas | DeviceSummary, DiagramLegend, FolderCard, PortPanel, Redact, SpecList, StoragePool |

Cada componente declara en el contrato qué necesita para funcionar:

| `behavior` | Significado | Cuántos |
|---|---|---|
| `none` | Solo CSS. Basta el marcado | 92 |
| `dom` | Necesita `@zuccadev-labs/zuix-zui/dom`, o el binding de React | 185 |
| `react` | Solo funciona con el binding de React. Hoy ninguno | 0 |

`ErrorBoundary` es el único que solo existe en React: es un límite de errores de React, no un marcado.

## Uso con React

```tsx
import "@zuccadev-labs/zuix-tokens/tokens.css";
import "@zuccadev-labs/zuix-zui/styles.css";
import "@zuccadev-labs/zuix-zicon/all";

import { Button, ToastProvider, useToast } from "@zuccadev-labs/zuix-zui";

function Save() {
  const { toast } = useToast();
  return <Button variant="primary" icon="check" onClick={() => toast({ title: "Saved", intent: "success" })}>Save</Button>;
}

export function App() {
  return <ToastProvider><Save /></ToastProvider>;
}
```

- `ToastProvider` envuelve la aplicación una vez.
- Los textos visibles llegan por props; los valores por defecto están en inglés.
- La clase `z-root` en el contenedor de la aplicación aplica tipografía, foco y selección.
- Los componentes aceptan `ref` como una prop más, también con React 18: allí los que la reciben van envueltos
  en `forwardRef` por dentro.
- `styles.css` y `zicon/all` lo traen todo. En producción se cambian por la hoja de cada componente que se usa
  (`@zuccadev-labs/zuix-zui/styles/components/button.css`, `…/date-picker.css`, con sus dependencias por
  `@import`) y por un registro de los iconos que se dibujan. Con nueve componentes comunes, el CSS baja de 838 kB
  a 233 kB y el JS de 997 kB a 404 kB, tokens y React incluidos
  ([Estilos e iconos](./06-frameworks.md#estilos-e-iconos-todo-por-familia-o-por-componente)).

### Con Next.js

Los módulos con hooks, contexto o manejadores propios llevan `"use client"`; los de solo marcado se
renderizan como Server Components. `@zuccadev-labs/zuix-zicon/all` se importa dos veces, en `app/layout.tsx`
y en un módulo con `"use client"`, porque Next mantiene un registro de iconos por cada grafo. Ejemplo completo
en [Frameworks](./06-frameworks.md#con-nextjs-app-router).

## Cómo están hechas las capas

| Pieza | Sobre qué va | Qué da el navegador |
|---|---|---|
| `Modal`, `Drawer`, `ConfirmDialog`, `CommandPalette`, `Popover modal` | `<dialog>` abierto con `showModal()` | Capa superior, velo (`::backdrop`, transparente en el Popover) e inercia del resto de la página |
| `Popover`, `Tooltip`, `Menu`, `ContextMenu`, `Select`, `Combobox`, `DatePicker`, avisos | Un elemento `popover="manual"` | Capa superior, sin `z-index` ni portales |
| Colocación junto al disparador | Una función propia, la misma en React y en el modo DOM | — |

Lo que el navegador no da lo pone la suite: retener el foco y devolverlo al cerrar, cerrar con Escape solo
la capa de arriba, cerrar al interactuar fuera, bloquear el desplazamiento de la página y seguir al
disparador cuando la página se desplaza.

El marcado que emite React es el del contrato: se puede copiar a una página sin React y funciona con
`zui/dom`. Por eso el velo de un diálogo se estiliza como `dialog::backdrop` y un selector de aplicación debe
escribir `dialog.z-modal`, no `.z-modal[role=dialog]`.

## Variantes y estados

- Intención: `primary`, `secondary`, `ghost`, `danger`. `Button` suma `tonal`, `outline`, `link` y `glass` (`IconButton`,
  todas menos `link`). Tamaño: `sm`, `md`, `lg`; `Button` e `IconButton`, además `xs` (24 px) y `xl` (48 px).
- Otros componentes eligen su tipo con `variant`; el primero es el de por defecto. Sin React es `data-variant` en la
  raíz, y el de por defecto no lo lleva:

  | Componente | `variant` |
  |---|---|
  | `Input`, `Select`, `Textarea` | `outline`, `filled` (relleno con línea de base), `underline` (solo la línea) |
  | `Alert`, `Callout` | `soft`, `solid` (fondo pleno del tono), `outline` (solo borde) |
  | `Stepper` | `default` (marcador numerado), `circle` y, en horizontal, `bar` y `compact` |

- Todo componente interactivo define reposo, hover, foco, activo y deshabilitado.
- `Button` e `IconButton` con `loading` llevan `aria-disabled="true"`, no `disabled`: no ejecutan `onClick`
  ni envían el formulario, pero conservan el foco del teclado.
- `Popover` exige nombre accesible en sus tipos: `label`, o `aria-labelledby` con el id de un encabezado del
  panel.

## Formularios

- `Field` etiqueta su control con `<label for>` y, cuando el control no es etiquetable (`RadioGroup`,
  `OTPInput`, `Slider`), con `aria-labelledby`. `useFieldLabel()` lo expone para controles propios.
- `Select`, `Checkbox`, `Switch`, `RadioGroup` y `DatePicker` llevan un campo nativo oculto
  (`.z-native-input`): participan en el envío del formulario y vuelven a su valor inicial con `form.reset()`.
  `Select required` y `DatePicker required` usan además la validación nativa: el formulario no se envía vacío.
- `Slider` con varios tiradores envía un campo por tirador con el mismo `name`.
- `FileUpload` con `name` conserva los archivos aceptados en el campo y el formulario los envía.

### ThemeSwitch

Interruptor de tema con dos iconos de píxeles: luna en oscuro, con el pulgar al inicio, y sol en claro, al final. Al
cambiar, los píxeles de un icono se dispersan en una nube y se reagrupan en el otro mientras el pulgar se desliza; el
brillo del canto gira siempre en el mismo sentido y cambia de color a mitad de camino. Es un `role="switch"` sobre un
`<button>`: Espacio e Intro lo alternan y `aria-checked="true"` es el tema oscuro, que es lo que dice el nombre
accesible («Dark theme» o el texto del idioma activo, cambiable con `label`).

No cambia el tema de la página. Avisa con `onValueChange` (o `z:change { value, checked }` sin React) y la aplicación
lo aplica cuando quiera. Por eso dibuja los colores del tema que representa, no los de la página: en oscuro, pista
negra con brillo índigo; en claro, pista clara con brillo ámbar, aunque la página siga en el otro tema mientras la
aplicación decide. Esos colores son los tokens `--z-theme-switch-night-*` y `--z-theme-switch-day-*`, y una marca
los cambia en su archivo.

```tsx
<ThemeSwitch value={theme} onValueChange={setTheme} />
<ThemeSwitch size="lg" defaultValue="light" />
```

```html
<button type="button" class="z-theme-switch" role="switch" aria-checked="true" data-state="dark" data-size="md"></button>
```

La fuerza del brillo también es un token. `--z-theme-switch-glow` multiplica su intensidad y
`--z-theme-switch-glow-spread`, su difusión (los radios de desenfoque); los dos valen 1, que es el aspecto de
referencia. Con `glow` entre 0 y 1 el halo, el canto y los reflejos del pulgar se atenúan, y con 0 desaparecen: queda
el interruptor limpio, sin halo. Por encima de 1 el halo se vuelve más denso y una segunda sombra de color refuerza la
primera; pasado 2 ya no cambia nada. Se cambian en un contenedor, en `:root` o en el archivo de una marca, en los dos temas a la vez:

```css
/* More glow, a bit wider */
.app-header {
  --z-theme-switch-glow: 1.6;
  --z-theme-switch-glow-spread: 1.3;
}

/* No glow */
.settings-panel {
  --z-theme-switch-glow: 0;
}
```

Con colores forzados no hay brillo, valga lo que valga `--z-theme-switch-glow`.

Elegí que activado sea el oscuro, con el pulgar al inicio, porque el nombre accesible nombra el tema oscuro y así
`aria-checked` dice lo que se ve; un interruptor normal lleva el activado al final. Sin valor empieza en oscuro, el tema
por defecto de zuix. Además de `sm` y `md` tiene `lg`: los píxeles miden una fracción del pulgar (el paso de la rejilla
es el 3 % de su lado), y por debajo de `lg` solo se leen nítidos en pantallas de alta densidad.

El comportamiento sin React está en la familia `/dom/forms`, no en `/dom/core`: con solo el núcleo cargado el botón no
responde. Sin React el botón puede llegar vacío: `/dom/forms` dibuja el pulgar y los 117 píxeles y le pone el nombre del idioma.
`setThemeSwitchValue(el, "light")` lo mueve sin emitir evento, para seguir al tema del sistema o a otro control.

Los iconos son datos de una rejilla de 17 × 17 en `core/theme-switch.ts`, no iconos de zicon: cada píxel es una
partícula que sabe dónde está en la luna y dónde en el sol, y el CSS la coloca según `data-state`. El vuelo entre los
dos sitios es de Web Animations sobre `translate` y `opacity`, así que va en el compositor. Con movimiento reducido no
hay vuelo ni giro: el pulgar se mueve y el icono aparece con un fundido corto.
### Verificación de un código (OTPInput)

`OTPInput` no sabe si un código es bueno: lo sabe el servidor. La aplicación le cuenta en qué punto está con
`status` y el componente lo enseña.

| `status` | Qué hace |
|---|---|
| `idle` | Estado de partida: se escribe, se borra y se pega |
| `verifying` | Casillas de solo lectura, `aria-busy` en el grupo y el aviso «Verifying code». Se ve un pulso que recorre las casillas |
| `verified` | Solo lectura y el aviso «Verified». Borde de éxito; en `matrix`, el check de puntos y la palabra |
| `error` | `aria-invalid` en cada casilla, tono de peligro y una sacudida corta. Se puede corregir; la aplicación vuelve a `idle` |

```tsx
const [status, setStatus] = useState<"idle" | "verifying" | "verified" | "error">("idle");

<OTPInput
  variant="matrix"
  groups={[3, 3]}
  status={status}
  onChange={() => status === "error" && setStatus("idle")}
  onComplete={async (code) => {
    setStatus("verifying");
    setStatus((await api.verify(code)) ? "verified" : "error");
  }}
/>
```

`variant="matrix"` dibuja cada casilla como una matriz de 5×7 puntos. El carácter se enciende siguiendo su trazo,
la casilla activa lleva el cursor en la fila de abajo y, al verificar, los puntos de los dígitos vuelan de
izquierda a derecha hasta formar un check, que se encoge para dejar sitio a la palabra. Al verificar, los puntos
encendidos hacen un barrido de brillo; en error se tiñen del tono de peligro. El `<input>` de cada casilla sigue
ahí: teclado, pegado, autocompletado del código por SMS (`one-time-code`), `name` y `Field` funcionan igual que en
la variante por defecto. Los puntos son decoración.

Decisiones que tomé:

- El código se lee de izquierda a derecha también en una página RTL, como en la variante por defecto. El check no
  se refleja (es un signo, no una flecha) y la palabra va a su derecha.
- Con `prefers-reduced-motion: reduce` no hay cascada, vuelo ni sacudida: el check y la palabra aparecen con un
  fundido. Con colores forzados se ven los caracteres del campo en lugar de los puntos.
- Los textos salen del idioma activo (espacio `otp`); `labels` los sustituye. Sin React, `data-labels` con un JSON.
- Sin React, el estado es el atributo `data-status` del grupo. El módulo vigila el atributo: basta con cambiarlo.

#### Variante de cristal

`variant="glass"` pinta las casillas de cristal: fondo translúcido con desenfoque, sacado de los tokens `glass-*`. El
borde de cada casilla sigue siendo `control-border`, que llega a 3:1 frente al fondo. Es para pantallas cuyo único fin
es escribir un código: el segundo paso de un inicio de sesión, un PIN o un código de recuperación. Usa el mismo
`status` que las otras dos variantes.

```tsx
<OTPInput
  variant="glass"
  size="lg"
  groups={[3, 3]}
  autoFocus
  label="Authenticator code"
  status={status}
  onChange={() => status === "error" && setStatus("idle")}
  onComplete={(code) => verify(code)}
/>
```

| Momento | Qué se ve |
|---|---|
| Al montarse | Las casillas entran en cascada, de izquierda a derecha |
| Foco | Un halo de acento se desliza hasta la casilla. Si la casilla está vacía, lleva un cursor que parpadea |
| Cada carácter | Entra con escala, fundido y desenfoque. Al pegar o autocompletar, las casillas se llenan en cascada |
| Código completo | Una banda de luz recorre las casillas y el separador pasa a acento |
| `verifying` | La misma banda, más lenta, vuelve una y otra vez hasta que cambia el estado |
| `verified` | Borde y tinte de éxito, con un pulso que recorre las casillas |
| `error` o `invalid` | Borde y tinte de peligro, con la sacudida corta de la variante por defecto |

Con `prefers-reduced-motion: reduce` se ven los mismos estados, sin animación. Con
`prefers-reduced-transparency: reduce` la casilla es opaca. Con colores forzados el halo desaparece y queda el contorno
de foco del sistema. `mask` (PIN) y `mode="text"` (códigos alfanuméricos) funcionan igual.

Sin React, el grupo lleva `data-variant="glass"`. `hydrate` añade el halo (`.z-otp__glow`) si el marcado no lo trae; el
módulo pone `data-filled` en cada casilla con carácter y `data-complete` en el grupo cuando el código está entero.

## Formularios de la 0.5

Seis selectores nuevos para formularios. Todos envían su valor con `name` (en un campo nativo oculto que da también
la validación `required` del navegador), vuelven al valor con el que se montaron con `form.reset()` y avisan a la
aplicación del cambio, así un valor controlado no se queda atrás. Los textos visibles llegan por `labels` (y
`messages` donde hay validación), en inglés por defecto. Sin React: Cascader, TreeSelect y MaskedInput en
`/dom/forms`; DateTimeRangePicker, TimeRangePicker y QuarterPicker en `/dom/dates`.

### Cascader

Selección jerárquica por columnas: país › región › ciudad. El valor es la ruta de valores (`["es", "md", "alc"]`) y
el formulario recibe `es/md/alc` (`separator` lo cambia). Con `searchable`, lo que se teclea busca en la ruta completa
sin mayúsculas ni acentos («alcala» encuentra «Spain / Madrid / Alcalá de Henares»). Una opción con `isLeaf: false` y
sin `children` pide sus hijos con `loadChildren` al abrirla, con un indicador de carga en la opción y `aria-busy` en
la columna; si la promesa falla, queda como hoja y se emite `onLoadError`. `changeOnSelect` deja elegir una rama sin
llegar a una hoja. `multiple` pone casillas con estado mixto (las de `Tree`) y `showCheckedStrategy` decide si una
rama marcada entera cuenta como la rama (`parent`, por defecto), como todas sus rutas (`all`) o solo como sus hojas
(`child`). En una ventana de 640 px o menos se ve una columna cada vez, con «Back» y el nombre del nivel anterior.

El teclado es el de un combobox: el foco se queda en el campo, flechas arriba y abajo recorren la columna, derecha
abre la rama (izquierda en RTL), izquierda vuelve, Intro elige y Escape vacía la búsqueda o cierra.

```tsx
import { Cascader, type CascaderOption } from "@zuccadev-labs/zuix-zui";

const places: CascaderOption[] = [
  { value: "es", label: "Spain", children: [{ value: "md", label: "Madrid", children: [{ value: "alc", label: "Alcalá de Henares" }] }] },
  { value: "fr", label: "France", isLeaf: false },
];

export function Location() {
  return (
    <Cascader
      name="location"
      searchable
      levelLabels={["Country", "Region", "City"]}
      options={places}
      loadChildren={(option) => fetch(`/api/regions/${option.value}`).then((r) => r.json())}
      onValueChange={(path, { labels }) => console.log(path, labels)}
    />
  );
}
```

```html
<div class="z-cascader" data-searchable data-name="location" data-label="Location">
  <script type="application/json" data-props>{"options":[{"value":"es","label":"Spain","children":[{"value":"md","label":"Madrid"}]}],"levelLabels":["Country","Region"]}</script>
</div>
```

Sin React, la carga diferida se pasa por propiedad: `setWidgetProps(el, { loadChildren })`. Emite `z:change { value,
labels, option }`, `z:load { path, options }` y `z:loaderror { path, error }`.

### TreeSelect

Un select con un árbol en su panel: el campo es un combobox con `aria-haspopup="tree"` y la fila activa va por
`aria-activedescendant`. Teclear filtra y expande los antepasados de lo que coincide. Con `multiple`, las casillas son
las de `Tree` (la misma lógica de `core/tree`), lo elegido va en piezas dentro del campo (`maxChips` resume el resto en
«+N») y el valor sale según `showCheckedStrategy`, como en Cascader.

```tsx
import { TreeSelect } from "@zuccadev-labs/zuix-zui";

<TreeSelect
  multiple
  name="teams"
  nodes={[{ value: "eng", label: "Engineering", children: [{ value: "web", label: "Web" }, { value: "mobile", label: "Mobile" }] }]}
  defaultValue={["web"]}
  onValueChange={(value) => console.log(value)}
/>;
```

```html
<div class="z-treeselect" data-multiple data-name="teams" data-label="Teams">
  <script type="application/json" data-props>{"nodes":[{"value":"eng","label":"Engineering","children":[{"value":"web","label":"Web"}]}],"value":["web"]}</script>
</div>
```

### MaskedInput

Campo con máscara: presets `phone`, `card` (15 cifras en 4-6-5 si empieza por 34 o 37; si no, 16 en grupos de 4),
`date`, `time`, `plate` y `postal`, un patrón con `9` (cifra), `a` (letra), `*` (letra o cifra) y `\` para escapar,
una función que elige el patrón según lo tecleado o una máscara completa con ranuras propias. Cada edición se calcula
sobre el valor crudo con `beforeinput`, así el cursor queda tras lo tecleado al escribir, pegar o borrar en medio; la
composición de un IME, el autocompletado y los teclados de móvil que no dejan cancelar la edición se reformatean al
terminar. `onValueChange` da el crudo, el texto formateado y si está completo. El formato va encima del campo (debajo
lo taparía el teclado del móvil) y se anuncia con `aria-describedby`; con el valor a medias, el campo no es válido
(`incompleteMessage`). El formulario recibe el crudo, o el texto con `submit="formatted"`.

```tsx
<MaskedInput mask="phone" name="phone" onValueChange={(raw, { value, complete }) => console.log(raw, value, complete)} />
<MaskedInput mask="aa-9999-**" formatHint="AB-1234-X9" name="order" />
```

```html
<span class="z-masked" data-mask="phone">
  <span class="z-masked__format" id="phone-format">Format: (___) ___-____</span>
  <span class="z-input"><input class="z-input__control" type="text" inputmode="numeric" autocomplete="tel-national" aria-describedby="phone-format"></span>
  <input type="hidden" name="phone">
</span>
```

Sin React: `setMaskedValue(el, raw)` y, para ranuras propias o un patrón que es una función, `setMask(el, spec)`.

### DateTimeRangePicker

Rango de fecha y hora en un panel: el calendario de rango (`Calendar`), una hora de inicio y otra de fin (`TimeField`),
preajustes (`last-hour`, `last-24-hours`, `today`, `yesterday`, `last-7-days`, `next-7-days`, `this-week` o una
función) y, con `showTimeZone`, la zona horaria. El valor (`{ start, end, timeZone }`) cambia con «Apply»; Escape y
«Cancel» lo descartan. Con zona, el formulario recibe cada extremo con su desfase y su zona,
`2026-11-28T22:00+01:00[Europe/Madrid]/2026-11-29T02:00+01:00[Europe/Madrid]`, que es lo que lee
`Temporal.ZonedDateTime.from`: la hora queda atada al lugar. Sin zona, el reloj civil, como `datetime-local`.

```tsx
<DateTimeRangePicker
  name="window"
  showTimeZone
  presets={[{ label: "Today", value: "today" }, { label: "Next 7 days", value: "next-7-days" }]}
  onValueChange={({ start, end, timeZone }) => console.log(start, end, timeZone)}
/>
```

### TimeRangePicker

Dos `TimePicker` en un grupo. El fin tiene que ser posterior al inicio; con `allowOvernight` puede caer al día
siguiente y un indicador («+1 day», «Ends the next day» para lectores) lo dice. Muestra la duración y admite
`minDuration` y `maxDuration`. El formulario recibe `22:00/06:00`; un rango que no vale lleva su mensaje en el campo
nativo (lo muestra un `Field` con `validate`).

```tsx
<TimeRangePicker name="shift" allowOvernight defaultValue={{ start: "22:00", end: "06:00" }} />
```

### QuarterPicker

Trimestres con el mismo patrón que `MonthPicker` y `YearPicker`: un botón con el valor y un panel con la rejilla del
calendario, aquí de 2 × 2 (Q1 Q2 / Q3 Q4) con los meses de cada uno. Valor `YYYY-Qn`; `onValueChange` recibe además el
primer y el último día. Flechas, Inicio, Fin, Re Pág y Av Pág (con Mayús, de diez en diez años), con `min` y `max`.

```tsx
<QuarterPicker name="quarter" min="2024-Q1" max="2027-Q4" onValueChange={(value, { from, to }) => console.log(value, from, to)} />
```

```html
<div class="z-quarterpicker" data-name="quarter" data-label="Fiscal quarter" data-min="2024-Q1" data-max="2027-Q4" data-value="2026-Q4"></div>
```

## Familias de la 0.4

Las familias nuevas se pintan a partir de datos. En React se pasan por props; sin React, la raíz de la pieza lleva
sus opciones en atributos `data-*` y sus listas en un `<script type="application/json" data-props>`, y la familia
de `zui/dom` correspondiente la pinta con el mismo árbol
([Piezas con datos](./06-frameworks.md#piezas-con-datos)). Cada ejemplo HTML de esta sección necesita
`init()` con la familia que se indica (o `init()` de `@zuccadev-labs/zuix-zui/dom`, que las monta todas) dentro de
un contenedor con `data-z-dom`.

### Tiempo

`Clock`, `AnalogClock`, `WorldClock`, `Countdown`, `DurationField` y `TimeZoneSelect`. Sin React: `/dom/time`.

```tsx
import { Countdown } from "@zuccadev-labs/zuix-zui";

export function Launch() {
  return <Countdown to="2027-01-15T17:00:00Z" locale="en-GB" showTarget labels={{ timer: "Launch countdown" }} onComplete={() => location.reload()} />;
}
```

```html
<div class="z-countdown" data-to="2027-01-15T17:00:00Z" data-locale="en-GB" data-show-target data-timer-label="Launch countdown"></div>
```

Al llegar a cero emite `z:complete`. Sin `announceEvery`, el lector oye el tiempo restante cada hora, cada 15 minutos
en la última hora y cada minuto en los cinco últimos.

### Terminal y código

`Terminal`, `LogConsole`, `CodeViewer` y `DiffViewer`. Sin React: `/dom/terminal`.

```tsx
import { LogConsole } from "@zuccadev-labs/zuix-zui";

const entries = [
  { id: 1, time: "2026-11-21T10:42:01Z", level: "info" as const, source: "api", message: "GET /v1/projects 200" },
  { id: 2, time: "2026-11-21T10:42:03Z", level: "error" as const, source: "worker", message: "Job export-42 failed" },
];

export function Logs() {
  return <LogConsole title="api logs" timeZone="UTC" downloadName="api.log" entries={entries} />;
}
```

```html
<div class="z-log-console" data-title="api logs" data-time-zone="UTC" data-download-name="api.log">
  <script type="application/json" data-props>{ "entries": [{ "id": 1, "time": "2026-11-21T10:42:01Z", "level": "info", "source": "api", "message": "GET /v1/projects 200" }] }</script>
</div>
```

Las líneas nuevas se añaden con `appendLogEntries(el, entries)`; `terminal(el)` devuelve los controles de un
`Terminal` (`write`, `writeln`, `clear`, `focus`, `text`). El color ANSI se interpreta, el HTML no.

### Chat y mensajería

`MessageList`, `Composer`, `ConversationList`, `ChatHeader`, `MessageBubble`, `Reactions`, `EmojiPicker`,
`VoiceNote`, `CallCard`, `PinnedBar`, `ThreadSummary`, `TypingIndicator` y `DeliveryStatus`. Sin React:
`/dom/chat`. Para montar la pantalla, `ChatLayout` de zout ([Zout](./04-zout.md)).

```tsx
import { Composer } from "@zuccadev-labs/zuix-zui";

export function Reply({ send }: { send: (text: string) => void }) {
  return <Composer voice mentions={{ items: [{ id: "ana", label: "Ana López" }] }} onSend={({ text }) => send(text)} />;
}
```

```html
<div class="z-composer" data-voice>
  <script type="application/json" data-props>{ "mentions": { "items": [{ "id": "ana", "label": "Ana López" }] } }</script>
</div>
```

Enviar emite `z:send` con `{ text, attachments }`. `MessageList` virtualiza a partir de 150 filas y conserva el
mensaje que tenías delante al cargar el historial; `messageList(el)` lo controla desde código.

Para la conversación de un ticket de soporte (cliente, agentes, avisos del sistema y notas internas), con el mismo
ejemplo en React y sin framework: [Hilo de un ticket de soporte](./16-hilo-de-un-ticket.md).

### IA y agentes

`AssistantMessage`, `PromptInput`, `Markdown`, `Reasoning`, `ToolCall`, `ApprovalCard`, `AgentPlan`,
`AgentStatus`, `Sources`, `Citation`, `Suggestions`, `Artifact`, `BranchPicker` y `UsageMeter`. Sin React:
`/dom/ai`. `Markdown` usa un analizador propio que construye nodos, nunca marcado, y descarta los enlaces que no
son `http`, `https` o `mailto`.

```tsx
import { PromptInput } from "@zuccadev-labs/zuix-zui";

export function Ask({ ask }: { ask: (text: string) => void }) {
  return (
    <PromptInput
      models={[{ id: "fast", label: "Fast" }, { id: "deep", label: "Deep reasoning" }]}
      usage={{ used: 12400, limit: 200000 }}
      onSubmit={({ text }) => ask(text)}
    />
  );
}
```

```html
<div class="z-prompt-input">
  <script type="application/json" data-props>{ "models": [{ "id": "fast", "label": "Fast" }, { "id": "deep", "label": "Deep reasoning" }], "usage": { "used": 12400, "limit": 200000 } }</script>
</div>
```

Sin React, enviar emite `z:send` (en React es `onSubmit`). Una respuesta que llega por partes se pinta con
`createTextStream` y `provisional`, que cierran la valla de código o el énfasis que aún no ha llegado.

En `AgentStatus` con `state="tool"`, `tool` da el nombre de la herramienta («Using …») y `detail` va debajo; sin `tool`,
`detail` ocupa la etiqueta.

### Dashboard y tableros

`MetricCard`, `MetricGroup`, `DeltaBadge`, `Gauge`, `ProgressGoal`, `BarList`, `FunnelChart`, `Tracker`,
`Leaderboard`, `ActivityFeed`, `KanbanBoard` y `DashboardGrid`. `MetricCard`, `MetricGroup`, `Leaderboard` y
`ActivityFeed` son solo marcado; el resto, `/dom/dashboard`. Para la página, `DashboardLayout` o `KanbanLayout` de zout.

```tsx
import { Gauge } from "@zuccadev-labs/zuix-zui";

export function Cpu({ value }: { value: number }) {
  return (
    <Gauge
      label="CPU"
      value={value}
      hint="Last 5 min"
      valueFormat={{ style: "unit", unit: "percent" }}
      zones={[{ to: 60, tone: "success", label: "Healthy" }, { to: 85, tone: "warning", label: "Warning" }, { to: 100, tone: "danger", label: "Critical" }]}
      locale="en-US"
    />
  );
}
```

```html
<div class="z-gauge" data-value="72" data-label="CPU" data-hint="Last 5 min" data-zones="60:success:Healthy|85:warning:Warning|100:danger:Critical" data-locale="en-US"></div>
```

La disposición de `DashboardGrid` se lee y se escribe con `getDashboardLayout` y `setDashboardLayout`, y se guarda
como texto con `serializeLayout`.

En `KanbanBoard`, un clic en una tarjeta o Intro la abre (`onOpen`, `z:open`). Con `columnsMovable`
(`data-columns-movable`) las columnas se reordenan arrastrando la cabecera o con su asa y el teclado (`onColumnMove`,
`z:columnmove`); con `columnsRenamable` (`data-columns-renamable`) el título se edita con doble clic, F2 o Intro
(`onColumnRename`, `z:columnrename`). Una tarjeta admite `status` (`{ text, tone, icon, busy }`), una insignia distinta de
las etiquetas, y una persona asignada con `kind: "agent"` se pinta y se anuncia como agente.

### Usuarios y perfiles

`Persona`, `UserCard`, `ProfileHeader`, `PresenceBadge`, `AccountMenu`, `SettingsSection` (con `SettingRow`),
`MemberList` y `ProfileEditor`. `Persona`, `UserCard`, `ProfileHeader`, `PresenceBadge` y `SettingsSection` son solo
marcado; `AccountMenu` abre con el menú del núcleo (`data-z-open`), y `MemberList` y `ProfileEditor` van en
`/dom/people`.

```tsx
import { MemberList } from "@zuccadev-labs/zuix-zui";

export function Team() {
  return (
    <MemberList
      title="Team"
      editable
      currentUserId="m1"
      roles={[{ id: "owner", label: "Owner", locked: true }, { id: "member", label: "Member" }]}
      members={[
        { id: "m1", name: "Ana López", email: "ana@example.com", role: "owner", presence: "online" },
        { id: "m2", name: "Marco Rossi", email: "marco@example.com", role: "member", presence: "away" },
      ]}
      onRoleChange={({ memberId, role }) => console.log(memberId, role)}
    />
  );
}
```

```html
<div class="z-member-list" data-title="Team" data-editable data-current-user="m1">
  <script type="application/json" data-props>{"roles":[{"id":"owner","label":"Owner","locked":true},{"id":"member","label":"Member"}],"members":[{"id":"m1","name":"Ana López","email":"ana@example.com","role":"owner","presence":"online"},{"id":"m2","name":"Marco Rossi","email":"marco@example.com","role":"member","presence":"away"}]}</script>
</div>
```

La presencia nunca se dice solo con color: el punto lleva su forma y su texto («Available», «Away»).

### Nodos

`NodeCanvas` (con `Node`, `NodeMinimap` y `NodeControls`) y `NodeListView`, la misma información como tabla.
Sin React: `/dom/nodes`.

```tsx
import { NodeCanvas } from "@zuccadev-labs/zuix-zui";

export function Flow() {
  return (
    <NodeCanvas
      aria-label="Order flow"
      defaultNodes={[
        { id: "hook", position: { x: 0, y: 40 }, data: { label: "Webhook", icon: "bolt" }, ports: [{ id: "out", kind: "source" }] },
        { id: "save", position: { x: 320, y: 40 }, data: { label: "Save order" }, ports: [{ id: "in", kind: "target" }] },
      ]}
      defaultEdges={[{ id: "e1", source: "hook", sourcePort: "out", target: "save", targetPort: "in" }]}
    />
  );
}
```

```html
<div class="z-node-canvas" data-z-node-canvas aria-label="Order flow">
  <div class="z-node" data-id="hook" role="group" aria-roledescription="node" aria-label="Webhook" data-x="0" data-y="40">
    <div class="z-node__header"><span class="z-node__title">Webhook</span></div>
    <button type="button" class="z-node-port" data-port="out" data-kind="source" data-side="right" aria-label="Output out"></button>
  </div>
  <div class="z-node" data-id="save" role="group" aria-roledescription="node" aria-label="Save order" data-x="320" data-y="40">
    <div class="z-node__header"><span class="z-node__title">Save order</span></div>
    <button type="button" class="z-node-port" data-port="in" data-kind="target" data-side="left" aria-label="Input in"></button>
  </div>
  <script type="application/json" class="z-node-canvas__edges">[{"id":"e1","source":"hook","sourcePort":"out","target":"save","targetPort":"in"}]</script>
</div>
```

El lienzo es una sola parada de Tab: las flechas van al nodo más cercano, Alt y flechas lo mueven e Intro entra en
él. Cada nodo se describe con sus puertos y conexiones. `setNodeGraph(el, graph)` cambia el grafo; `serializeGraph` y `parseGraph` lo guardan.

El lienzo llena la caja que le da la aplicación, en ancho y en alto: dentro de un panel de `PaneLayout`, de la
región principal de un `Shell` o de un contenedor flex o grid con altura definida no hace falta darle una altura.
En una columna flex crece y cede como un hijo más. Si el contenedor no tiene altura definida, el lienzo mide la
mínima del token `--z-node-canvas-min-height` (320 px); se cambia con ese token o con `block-size` en el propio
lienzo.

```tsx
<div style={{ display: "flex", flexDirection: "column", blockSize: "100dvh" }}>
  <header>Orders</header>
  <NodeCanvas aria-label="Order flow" defaultNodes={nodes} defaultEdges={edges} />
</div>
```

Hay dos encuadres. El automático, al montar (`fitOnMount`), deja el zoom en un rango legible; mientras nadie mueva
la vista ni edite el grafo, el lienzo vuelve a encuadrar así cuando cambia su tamaño (un panel que se redimensiona,
una pestaña que se muestra). El que pide el usuario, con el botón de los controles, con F, tras ordenar o con
`handle.fitView()`, enseña el grafo entero, hasta `minZoom`.

| Prop | Atributo sin React | Por defecto | Qué hace |
|---|---|---|---|
| `fitMinZoom` | `data-fit-min-zoom` | `0.8` | Zoom más bajo del encuadre automático: el texto de los nodos sigue legible. Si a ese zoom el grafo no cabe, se ve su principio y el resto se alcanza desplazando, con el minimapa o con el botón de encuadrar |
| `fitMaxZoom` | `data-fit-max-zoom` | `1` | Zoom más alto del encuadre automático: dos nodos no se ven más grandes que a su tamaño real |

Los dos quedan dentro de `minZoom` y `maxZoom`, que siguen limitando el zoom manual.

### Diagramas de infraestructura

El mismo lienzo dibuja diagramas de red y de laboratorio: aristas con grosor por velocidad (`weight: "10G"`),
discontinuas, punteadas o dobles (troncales), con color de token o libre y etiquetas en los extremos; el tipo
`orthogonal` esquiva los nodos y reparte en carriles las aristas que comparten tramo. Nodos `cloud`, `folder`
(tarjeta con pestaña) y `text`, y zonas (`type: "zone"`) con su color. Las piezas sueltas:

| Componente | Qué es |
|---|---|
| `FolderCard` | Tarjeta con pestaña de carpeta («Core switch · switch»), dentro o fuera del lienzo |
| `PortPanel` | Cara de un equipo: RJ45, SFP, QSFP o coaxial, estado, marcas de VLAN y destino; los conectores son anclas de aristas |
| `StoragePool` | Pool de discos con vdevs, tolerancia a fallos y uso |
| `DiagramLegend` | Leyenda que se deduce del grafo (`legendFromGraph`) |
| `DeviceSummary` | Modelo, IP, host y detalle de un equipo |
| `SpecList` | Losetas de especificaciones (hardware, servicios, redes) |
| `Redact` | Dato sensible que se enmascara con el interruptor global `setRedaction` (`useRedaction`, `isRedacted`, `redactText`) |

`diagramFromInventory(inventario)` convierte un inventario JSON en el grafo, colocado por niveles; el esquema es
`INVENTORY_SCHEMA` y `validateInventory` señala referencias rotas. `exportSVG(el)` y `exportPNG(el)` exportan
cualquier elemento, y `handle.exportSVG()` el lienzo entero. La guía completa, con el esquema y los límites de la
exportación, está en [Diagramas de infraestructura](./15-diagramas-de-infraestructura.md).

### Avisos

`NotificationCenter` (campana con panel de avisos agrupados por día) y `NotificationBadge` (contador con tope).
`NotificationCenter` va en `/dom/data`; `NotificationBadge` es solo marcado.

```tsx
import { NotificationCenter } from "@zuccadev-labs/zuix-zui";

export function Inbox() {
  return (
    <NotificationCenter
      locale="en-GB"
      timeZone="UTC"
      notifications={[
        { id: "n1", title: "Marco Rossi booked Sea View Loft", time: "2026-11-23T10:42:00Z", icon: "calendar-days", tone: "accent" },
        { id: "n2", title: "Payout sent", time: "2026-11-23T08:05:00Z", icon: "banknotes", read: true },
      ]}
      onReadChange={({ id, read }) => console.log(id, read)}
    />
  );
}
```

```html
<div class="z-notification-center" data-locale="en-GB" data-time-zone="UTC">
  <script type="application/json" data-props>{"notifications":[{"id":"n1","title":"Marco Rossi booked Sea View Loft","time":"2026-11-23T10:42:00Z","icon":"calendar-days","tone":"accent"},{"id":"n2","title":"Payout sent","time":"2026-11-23T08:05:00Z","icon":"banknotes","read":true}]}</script>
</div>
```

Eventos sin React: `z:readchange`, `z:readall`, `z:action` y `z:openchange`. Un aviso nuevo sin leer se anuncia una
vez, también con el panel cerrado; `silent` lo apaga.

### Opiniones

`ReviewSummary` (media, estrellas y una barra por estrella, solo marcado) y `ReviewCard` (una opinión, con el texto
largo plegado en `/dom/data`).

```tsx
import { ReviewSummary } from "@zuccadev-labs/zuix-zui";

export function Reviews() {
  return <ReviewSummary title="Guest reviews" locale="en-US" distribution={{ 5: 873, 4: 241, 3: 90, 2: 31, 1: 49 }} />;
}
```

El HTML de `ReviewSummary` es el que da el binding: cópialo de la pestaña HTML de su página del
[catálogo](/components). Sin React, en `ReviewCard`, «Read more» abre el texto y emite `z:change { open }`;
`setReviewExpanded(card, true)` lo hace desde código. Lo plegado lleva `hidden="until-found"`: Buscar en la página
lo encuentra.

### Importes

`PriceTag`, `PriceBreakdown` y `SummaryList` son solo marcado: se renderizan en un Server Component. Las sumas se
hacen en unidades menores enteras, así que el total es la suma exacta de las filas que se leen, también en yenes o
en dinares.

```tsx
import { PriceBreakdown, PriceTag } from "@zuccadev-labs/zuix-zui";

export function Booking() {
  return (
    <>
      <PriceTag amount={120} previous={150} currency="EUR" locale="en-IE" unit="/ night" trimZeros />
      <PriceBreakdown
        currency="EUR"
        locale="en-IE"
        lines={[
          { label: "3 nights", amount: 360 },
          { label: "Weekly discount", amount: 36, kind: "discount" },
          { label: "VAT (13%)", rate: 13, kind: "tax" },
        ]}
      />
    </>
  );
}
```

```html
<span class="z-price" data-size="md" data-discounted="">
  <s class="z-price__previous"><span class="z-sr-only">Previous price: </span>€150</s>
  <span class="z-price__current"><span class="z-sr-only">Current price: </span>€120</span>
  <span class="z-price__unit">/ night</span>
</span>
```

Sin React, los importes se calculan con `formatMoney` y `summarizePrice`, en la raíz y en `/dom/data`.

### FilterBar

Chips de filtro en una fila que desplaza: interruptores, o menús con casillas u opciones. «Clear» aparece con algún
filtro activo. Sin React: `/dom/data`.

```tsx
import { FilterBar } from "@zuccadev-labs/zuix-zui";

export function StayFilters() {
  return (
    <FilterBar
      filters={[
        { id: "instant", label: "Instant book", icon: "bolt" },
        { id: "type", label: "Type of place", options: [{ value: "entire", label: "Entire home" }, { value: "room", label: "Private room" }] },
      ]}
      defaultValue={{ instant: true }}
      onChange={({ value }) => console.log(value)}
    />
  );
}
```

```html
<div class="z-filter-bar">
  <script type="application/json" data-props>{"filters":[{"id":"instant","label":"Instant book","icon":"bolt"},{"id":"type","label":"Type of place","options":[{"value":"entire","label":"Entire home"},{"value":"room","label":"Private room"}]}],"defaultValue":{"instant":true}}</script>
</div>
```

Cambiar un filtro emite `z:change { value, id }`; `toggleFilter` y `toggleOption` lo hacen desde código.

### Navegadores anteriores y React 18

- Para Chromium 109, Firefox 115 y Safari 15.4, las hojas `styles.compat.css` y el polyfill de popover:
  [Modo compat](./10-compatibilidad.md#modo-compat). Los colores mezclados quedan fijos por marca y tema, y
  `:has()` falta en Firefox 115: los límites están en la misma página.
- El binding funciona con React 18.2 o posterior y con 19. En 18, los componentes que aceptan `ref` son objetos de
  `forwardRef`, no funciones ([React](./10-compatibilidad.md#react)).

## Gráficos

`LineChart`, `AreaChart`, `BarChart`, `DonutChart`, `PieChart`, `ScatterChart`, `RadarChart`, `ComboChart`,
`HeatmapChart` y `BulletChart` son el mismo componente con otro `type`: un `figure` con título, leyenda, botón
«View as table» que cambia el gráfico por su tabla, resumen para lectores de pantalla, tooltip al pasar o enfocar y
una sola parada de Tab con flechas entre puntos. `CategoryBar`, `AnimatedNumber` y `Sparkline` son piezas sueltas.
Todo está en `/dom/charts` sin React. Los números y las fechas salen de `Intl` con `locale`, el color de cada
serie es un token `--z-chart-1…8` que sigue a la serie aunque se oculten otras, y nada depende solo del color:
formas de marcador, trazos, tramas y, con colores forzados, `CanvasText`. Con `prefers-reduced-motion` no hay
animación de entrada ni cuenta.

- `ScatterChart`: un punto por fila (`xKey`, `yKey`), series por el valor de `seriesKey` con forma propia,
  burbujas con `sizeKey` (el área es proporcional al valor) y `trend` para la recta de regresión de cada serie,
  con su pendiente y R² en el resumen. ←→ recorren la serie en orden de x y ↑↓ cambian de serie.
- `RadarChart`: un eje radial por fila y un polígono translúcido por serie. La escala se fija con `yMin`, `yMax` y
  `yTicks` y se escribe bajo el radar («Scale 0 to 100, rings every 25»), no sobre los anillos; `gridShape="circle"`
  cambia la retícula.
- `ComboChart`: cada serie dice si es barra o línea (`type`) y en qué eje va (`axis: "end"` para el secundario,
  con `y2Format`, `y2Min` y `y2Max`).
- `HeatmapChart`: una celda por fila (`xKey` columna, `yKey` fila, `valueKey` valor) en un `role="grid"` con
  flechas, Inicio/Fin y Ctrl+Inicio/Fin. `scale="sequential"` usa cinco niveles del acento
  (`--z-heatmap-0…4`); `scale="diverging"`, cuatro por lado alrededor de `midpoint` en azul y ámbar
  (`--z-heatmap-pos-*`, `--z-heatmap-neg-*`). La leyenda dice el tramo de cada nivel y `showValues` escribe el
  valor en la celda.
- `BulletChart`: valor, objetivo y rangos cualitativos (`ranges`, `rangeLabels`) por fila, en horizontal o
  `orientation="vertical"`. Las filas comparten escala: medidas de unidades distintas van en gráficos distintos.
- `CategoryBar`: tramos proporcionales a `values`, con `categories`, `colors`, `marker`, `showLabels` y `legend`.
- `AnimatedNumber`: cuenta del valor anterior al nuevo con `format` de `Intl.NumberFormat`. El servidor pinta el
  valor final, así que no hay desajuste de hidratación; el texto que cuenta está oculto a los lectores de
  pantalla y una copia con el final se lee una vez (`live="polite"` la anuncia al cambiar). Va solo, como
  `value` de `StatTile` o con `animate` en `MetricCard`.

```tsx
import { AnimatedNumber, HeatmapChart, StatTile } from "@zuccadev-labs/zuix-zui";

export function Load({ cells, orders }: { cells: { day: string; hour: string; value: number }[]; orders: number }) {
  return (
    <>
      <StatTile label="Orders" value={<AnimatedNumber value={orders} live="polite" locale="en-US" />} />
      <HeatmapChart title="Support tickets" data={cells} xKey="hour" yKey="day" locale="en-US" />
    </>
  );
}
```

```html
<div class="z-chart" data-type="heatmap" data-title="Support tickets" data-x-key="hour" data-y-key="day" data-locale="en-US">
  <script type="application/json" data-props>{"data":[{"day":"Mon","hour":"09","value":4}]}</script>
</div>
<span class="z-animated-number" data-value="1284" data-live="polite" data-locale="en-US"></span>
```

Sin React, `setWidgetProps(el, { value: 1500 })` cambia el número y lo hace contar, y `setWidgetProps(el, { data })`
repinta un gráfico con datos nuevos.

## Idiomas

Los textos propios de los componentes salen en inglés salvo que los cambies. `labels` por prop sigue mandando; por
debajo, `LocaleProvider` (React) o `setLocale()` (sin React) ponen los de un paquete de idioma: `en`, `es`, `pt`,
`fr` y `de`, en `@zuccadev-labs/zuix-zui/locales/<id>`. No llegan a todo: los textos que se pasan sueltos por prop
(`closeLabel` en `Modal`, `todayLabel` en `Calendar`…) siguen en inglés si no los cambias
([Lo que no cubre](./14-idiomas.md#lo-que-no-cubre)).

```tsx
import { LocaleProvider, useLocale } from "@zuccadev-labs/zuix-zui";
import es from "@zuccadev-labs/zuix-zui/locales/es";

<LocaleProvider locale="es" messages={es}>
  <Cascader options={regions} />
</LocaleProvider>;
```

`loadLocale(id)` carga un paquete bajo demanda; `useLocale()` da el idioma vigente y `formatNumber`, `formatDate`,
`formatList` y `messages()` en ese idioma. Plurales, carga bajo demanda, el `lang` heredado y cómo añadir un idioma:
[Idiomas](./14-idiomas.md).
## Tarjetas (0.5)

Las tarjetas tienen materiales, portadas generadas y composiciones listas. Todo sale de tokens por marca y tema, y
`pnpm tokens` mide el contraste de cada superficie nueva.

### Materiales de Card

`Card` gana `surface`: `plain` (la de siempre), `elevated` (opaca, con elevación por capas y canto luminoso), `glass`
(cristal líquido), `tinted` (teñida con su tono), `neon` (borde y halo del tono) y `metal` (relleno pleno cepillado,
texto claro). `tone` elige el tono (`accent`, uno de estado o un color de gráfico del 1 al 8), `glow` añade un halo y
`grain` un grano fino de ruido SVG. La elevación son cuatro tokens: `elevation-1`, `elevation-2`, `elevation-3` (sombras
compuestas suaves que se intensifican en oscuro con `shadow-k`) y `elevation-rim` (el canto interior).

```tsx
<Card surface="elevated" as="article">
  <CardHeader title="Atlas" subtitle="Design tokens rollout" href="/projects/atlas" />
  <CardFooter>
    <Button size="sm">Share</Button>
  </CardFooter>
</Card>
```

Con `href`, el título de `CardHeader` es el único enlace y su zona de clic cubre la tarjeta (enlace extendido); los
botones de dentro siguen por encima y el foco se dibuja en la tarjeta. En HTML es la clase `z-card__link` en el enlace
del título:

```html
<article class="z-card" data-surface="elevated" data-variant="elevated" data-padding="md">
  <div class="z-card__header">
    <div class="z-card__heading">
      <h3 class="z-card__title"><a class="z-card__link" href="/projects/atlas">Atlas</a></h3>
    </div>
  </div>
</article>
```

`CardMedia placement="bleed"` pone la foto a sangre y el contenido encima, abajo. Cada pieza de texto va sobre el
velo pleno (`media-scrim`, o `media-scrim-tinted` con `tint`), que arranca con un fundido por encima de la primera
línea: el texto claro llega a 4.5:1 sobre cualquier imagen. `Button variant="glass"` es el botón para ir sobre una foto.

### Portadas con patrón

`Backdrop` dibuja, además de rejilla, puntos, hexágonos y malla, siete patrones generados con semilla: `stars`,
`triangles`, `plus`, `pixels`, `contours` (curvas de nivel), `grain` y `halftone`. La misma `seed` da siempre el mismo
dibujo. El patrón es una tesela SVG periódica usada como máscara: el color lo pone el token (`tone`), así que sirve en
todas las marcas y temas. Lo animable son propiedades registradas (`--z-pattern-x`, `--z-pattern-y`,
`--z-pattern-rotate`, `--z-pattern-scale`, `--z-pattern-k`); con movimiento reducido no deriva y con colores forzados
desaparece. Sin framework, `setBackdropPattern(el, "stars", 3)` de `/dom/effects` cambia el dibujo, y las funciones de
la raíz (`patternSvg`, `patternUrl`, `patternVars`) dan la tesela para usarla en cualquier sitio.

```tsx
<FeatureCard pattern="contours" seed={7} tone="success" title="Maps that stay readable" href="/maps" />
```

### Fondos animados y cristal esmeralda

Con `animated`, `motion` elige cómo se mueve el dibujo de `Backdrop`:

| `motion` | Qué hace |
|---|---|
| `drift` | Deriva una tesela en bucle. Es el movimiento por defecto. |
| `parallax` | Añade detrás la misma tesela, más grande y tenue, que avanza más despacio: da profundidad. |
| `breathe` | El dibujo crece un poco y se atenúa, y vuelve. |
| `twinkle` | Dos copias de la tesela, desplazadas media tesela, se alternan: las estrellas centellean. |

`parallax` y `twinkle` son de los patrones con semilla; en la rejilla, los puntos y los hexágonos el dibujo deriva, y
la malla siempre fluye. Todo el movimiento es lento y solo usa `transform` y `opacity`, así que lo compone la GPU sin
volver a pintar la tesela. Con movimiento reducido no hay animación y fuera de pantalla se detiene.

`Wallpaper` es el fondo de pantalla: una escena animada (un `Backdrop` sobre el lienzo con dos resplandores
esmeralda) detrás de un cristal esmeralda, y el contenido encima. Vale para una tarjeta, una sección o, con `fixed`,
la página entera. `glass="clear"` usa el cristal de la suite y `glass="none"` lo quita, para poner el contenido en sus
propias superficies. El cristal no desenfoca la escena: desenfocar una capa en movimiento costaría un repintado por
fotograma. El tono sale de `wallpaper-hue` (éxito con un poco de información, así que es esmeralda en todas las
marcas) y el texto sobre el cristal tiene su par de contraste (`wallpaper-glass`) comprobado en todas las marcas y
temas.

```tsx
<Wallpaper fixed pattern="stars" seed="night" motion="twinkle">
  <main>…</main>
</Wallpaper>
```

### Composiciones

| Componente | Qué es |
|---|---|
| FeatureCard | Portada con patrón (o imagen) y el texto centrado abajo sobre un fundido. |
| ProductCard | Foto a sangre teñida con el precio grande y CTA de cristal, o foto inset con datos y CTA a todo el ancho. |
| PricingCard, PricingTable | Planes de cristal sobre una mancha de color, con checks y cruces dichos en texto y el plan destacado. Los planes van en filas parejas: tres planes, en una columna o en tres. |
| PricingComparison | Los planes en una tabla, uno por columna y una característica por fila, con check, raya o su valor. Para decidir entre planes parecidos; con pocas diferencias basta PricingTable. En estrecho se desplaza con la primera columna fija. |
| OfferCard | Oferta o perfil profesional: avatar, datos con icono, fichas, tarifa, descripción y acciones. |
| CardBanner | Cinta de color que asoma por detrás de una tarjeta, con un mensaje o un Countdown. |
| CategoryTile | Mosaico de categoría: enlace con relleno de color, icono en ficha, flecha y cifra. |
| StatGroup | Datos en fila dentro de una tarjeta (fichas, separadores o sin marco). |
| RangeHistogram | Histograma decorativo bajo un Slider de rango. |
| BalanceCard | Saldo con el degradado de la marca, decimales atenuados, gráfico y acciones. |
| PaymentCard | Tarjeta bancaria de metal con grano, chip en CSS y el número oculto salvo las cuatro últimas cifras. |
| ModelPicker | Selector de modelo como menú: interruptores, modelos con etiqueta, submenú y chat temporal. |

`UserCard` suma las variantes `profile` (limpia, con estadísticas en fichas y dos acciones), `neon` (color vivo con
halo, rol con check y nombre en mayúsculas) y `portrait` (la foto entera con el nombre sobre un desenfoque), con
`tone`, `status` y `action`. `StatTile` suma `variant="elevated"`, `tone` y `layout="stacked"`.

`PromptInput` suma `quote` (cita del acento con «Quitar»), `contexts` (fichas de borde punteado), `voice` (micrófono y
barra de grabación con temporizador), `halo` y una zona de soltar archivos con borde punteado. `Suggestions` suma
`layout="list"` con `hints`: pistas de teclado, ↑ ↓ para recorrer y Esc para cerrar. Las entradas de `Menu` aceptan
`appearance: "switch"`, `badge`, `media` e `indicator: "end"`.

Accesibilidad: nada depende solo del color (las características no incluidas lo dicen en texto, el estado lleva
icono y texto), sin transparencias el cristal pasa a opaco y los desenfoques se quitan, y con colores forzados las
tarjetas quedan con borde del sistema, sin sombras, halos, grano ni dibujo.

## Dirección de escritura

Dentro de un contenedor con `dir="rtl"` las hojas se reflejan (usan propiedades lógicas), los iconos
direccionales se voltean y el teclado se invierte donde el patrón lo pide: en `Tabs`, `Menu`, `Slider`,
`RadioGroup`, `SegmentedControl`, `Calendar`, `Tree` y `Rating` la flecha izquierda avanza. La dirección se
lee del DOM; no hay proveedor ni prop.

En las familias de la 0.4 (chat, IA, dashboard, personas, nodos, terminal y tiempo) la regla es que una flecha
lleva al elemento que está en ese lado de la pantalla:

- Van de derecha a izquierda los filtros de `ConversationList`, la rejilla y las pestañas de `EmojiPicker`, las
  columnas de `KanbanBoard`, los días de `Tracker`, las piezas de `DashboardGrid`, los archivos de `CodeViewer`,
  las unidades de `Countdown` y las ciudades de `WorldClock`.
- Siguen de izquierda a derecha, en cualquier dirección: el código (`CodeViewer`, `DiffViewer`, `Terminal`, la
  entrada y salida de `ToolCall`), la rejilla de `LogConsole`, los segmentos de `DurationField` (se escriben como una
  hora) y el lienzo de `NodeCanvas`, que es espacial: → lleva al nodo de la derecha y un puerto `data-side="left"`
  está a la izquierda también en un nodo suelto.
- Responder, reenviar, deshacer, rehacer, entrar y salir se reflejan donde aparezcan. La hora de un mensaje va al
  final de su texto aunque el texto vaya en la dirección contraria a la de la página (`dir="auto"`).

## Material 3 Expressive (0.5)

Variantes opcionales sobre componentes que ya existían: sin ellas, nada cambia. Todas leen tokens y respetan el
movimiento reducido.

```tsx
<Progress label="Exporting" value={64} variant="wavy" showValue />
<CircularProgress label="Loading" variant="wavy" size="lg" />
<Button variant="tonal" icon="eye">Preview</Button>
<ButtonGroup label="View" connected>
  <Button aria-pressed="true" icon="squares-2x2">Grid</Button>
  <Button aria-pressed="false" icon="list-bullet">List</Button>
</ButtonGroup>
<Slider aria-label="Balance" defaultValue={[-20]} min={-50} max={50} origin="center" />
<Field label="Email" labelPlacement="floating">
  <Input type="email" autoComplete="email" />
</Field>
<Modal title="New event" fullScreen="compact" trigger={<Button>New event</Button>}>…</Modal>
```

| Variante | Qué hace |
|---|---|
| `Progress` y `CircularProgress` con `variant="wavy"` | Lo hecho es una onda y lo que falta, una línea (o un anillo) plana tras un hueco. La onda avanza mientras hay trabajo; con movimiento reducido se queda quieta y el anillo indeterminado gira más despacio. El `role="progressbar"` (o el `<progress>`) sigue siendo el control accesible |
| `Button` con `variant="tonal"` | Relleno suave del acento, entre el primario y el secundario. Tokens `--z-button-tonal-bg`, `--z-button-tonal-bg-hover` y `--z-button-tonal-fg`. También en `IconButton` y `CopyButton` |
| `ButtonGroup` con `connected` | 2 px entre piezas, esquinas interiores cerradas y las exteriores con el radio del botón. La pieza pulsada (`aria-pressed`, `data-state="on"` o `data-active`) recupera sus cuatro esquinas y se rellena: el estado se lee por color y por forma |
| `Slider` con `origin="center"` | Con un tirador, la pista se rellena desde el punto medio entre `min` y `max` hasta el valor, con una marca en el centro. Para ajustes con cero en medio. En el modo DOM, `data-origin="center"` |
| `Field` con `labelPlacement="floating"` | La etiqueta va dentro del campo mientras está vacío y sube al enfocarlo, al escribir o cuando el navegador lo autocompleta. Sigue siendo un `<label for>`. «Vacío» es `:placeholder-shown`: `Input` pone un marcador vacío si no le das uno, y el tuyo solo se ve con la etiqueta arriba. Con `Input` (también con icono); sin efecto en `layout="inline"` |
| `Modal` con `fullScreen` | `compact` ocupa toda la ventana por debajo de 600 px de ancho; `always`, siempre. Sin radio, todo el alto dinámico, el pie fijo abajo y las zonas seguras |
| `Fab` extendido y `FabMenu` | El texto del FAB extendido crece con la talla (`sm`, `md`, `lg`). El menú del FAB no tiene panel: una columna de acciones opacas alineadas al borde del FAB que entran escalonadas, y el «+» gira a cierre |

Nada es una píldora: el grupo conectado y las acciones del menú del FAB son rectángulos de esquinas redondeadas.

## Táctil

- Con el dedo como puntero principal (`pointer: coarse`) los controles `sm` y `md` miden 40 px de alto: sale
  del token `--z-touch-target` ([Tokens](./01-tokens.md#objetivo-táctil)). Checkbox, Radio y Switch ganan aire
  vertical; el Slider, los botones de cierre y las opciones de SegmentedControl amplían su zona de pulsación
  sin cambiar el dibujo.
- Las estrellas de `Rating` de entrada miden al menos 24 × 24 px con cualquier puntero.
- No llegan a 40 px los controles secundarios densos: días de `Calendar` en contenedores estrechos, quitar
  `Chip`, copiar de `CodeBlock` y enlaces en línea.
- Los estilos de `:hover` solo se aplican donde hay hover (`@media (hover: hover)`).
- Gestos: el Carousel se arrastra con inercia y deja pasar el desplazamiento vertical (`touch-action: pan-y`);
  un Toast se descarta deslizándolo; el ContextMenu se abre con pulsación larga; Slider, `SplitPane` y
  `ResizeHandle` se arrastran con el dedo. Igual con React y con `zui/dom`.

## Material

| Clase | Uso |
|---|---|
| `z-liquid` | Cristal: paneles, barras, menús, diálogos |
| `z-solid` | Superficie opaca para lectura y edición |
| `z-canvas` | Fondo de aplicación sobre el que flota el cristal |

Con `prefers-reduced-transparency` o `prefers-contrast: more` el cristal pasa a opaco.

## Carousel

```tsx
<Carousel
  ariaLabel="Featured projects"
  items={projects}
  getKey={(p) => p.id}
  renderItem={(p, i, { active }) => <ProjectCard project={p} highlighted={active} />}
/>
```

`layout` reparte el espacio: `strip` (por defecto), `multi-browse`, `hero`, `hero-center`, `uncontained`, `fullscreen` y
`stack` (mazo). `effect` transforma cada diapositiva: `lens` (por defecto), `none`, `prism`, `coverflow`, `parallax`,
`wheel` y `fade`. También hay `autoplay` (con botón de pausa), `indicators`, `slidesPerPage` y `orientation="vertical"`.

La tira horizontal de una en una, con `lens` o `none`, tiene motor propio y tres modos. `stack` y `fade` se superponen sin
desplazar, y todo lo demás usa el desplazamiento nativo con scroll-snap.

| Modo | Cuándo |
|---|---|
| `css` | Por defecto: deforma las diapositivas reales, sirve con cualquier contenido |
| `gl` | Si se pasa `rasterize` y hay WebGL2: los bordes se dibujan en un lienzo. Sin React: `data-raster` ([Frameworks](./06-frameworks.md#carousel-en-webgl-modo-gl)) |
| `flat` | Con `effect="none"` o movimiento reducido |

Arrastre con inercia, bucle infinito, flechas, teclado y anuncios para lectores de pantalla. Si el navegador
no ofrece WebGL2 se pregunta una sola vez por página y el carrusel sigue en `css`.

## Escala y rejilla (0.5)

Las listas y tablas que ya había aguantan miles de entradas y la tabla de datos se comporta como una rejilla. Todo es
opcional: sin las props nuevas, el marcado y el comportamiento son los de la 0.4.

### Listas largas: ventana virtual

Con muchas entradas solo se pintan las que se ven, más unas de margen. Se activa sola a partir de un umbral y se
controla con `virtualize`: `false` nunca, `true` siempre, un número es el umbral propio.

| Componente | Umbral por defecto | Desplaza en |
|---|---|---|
| `DataTable` | 200 filas | su propio alto (`--z-datatable-height`, 560 px), con la cabecera fija |
| `Select`, `Combobox`, `Listbox` | 100 opciones | la lista |
| `CommandPalette`, `Command` | 150 comandos | la lista |
| `Tree` | 200 filas visibles | su propio alto (`--z-tree-height`, 480 px); las filas pasan a plano |
| `ConversationList` | 150 conversaciones | la lista |
| `MemberList` | 200 personas | su propio alto (`--z-member-list-height`, 480 px) |
| `TransferList` | 200 opciones por lista | cada lista |

Las ventanas que ya existían (`MessageList`, `LogConsole`, `TimelineView` y la lista de `EventCalendar`) usan el mismo
núcleo, `core/virtual`, que comparten el binding de React y el modo DOM. Lo que garantiza:

- La entrada con el foco (o la activa de un `aria-activedescendant`, o la que se edita) no sale nunca del documento:
  el foco sobrevive al reciclado y las flechas llevan a una entrada que aún no estaba pintada.
- Los lectores reciben la posición y el total: `aria-setsize` y `aria-posinset` en listas y árboles,
  `aria-rowcount` y `aria-rowindex` en la tabla.
- Altura fija o medida: las filas de alto variable (mensajes, detalle de una tabla, grupos) se miden al pintarse.

El límite: la búsqueda del navegador (Ctrl+F) solo encuentra lo pintado. Para eso están los filtros de la tabla y las
búsquedas de las listas. En el modo DOM, una lista o un árbol que llegan enteros en el marcado del servidor no salen
del documento: llevan `content-visibility: auto` y Ctrl+F los encuentra igual. La tabla del modo DOM sí recicla filas
(con más de 200, o con `data-virtual`).

### DataTable como rejilla

Con columnas editables, agrupación o datos en árbol (o con `grid`), la tabla sigue el patrón APG «data grid»: una sola
parada de Tab en el cuerpo y el foco por celdas.

```tsx
<DataTable
  caption="Team"
  locale="es-ES"
  rows={people}
  rowKey={(p) => p.id}
  selectable
  reorderable
  onCellEdit={({ rowKey, key, value }) => (value === "taken" ? "Ese nombre ya existe" : save(rowKey, key, value))}
  columns={[
    { key: "name", header: "Name", accessor: (p) => p.name, pinned: "start", editable: true, required: true },
    { key: "seats", header: "Seats", accessor: (p) => p.seats, editable: true, editor: "number", min: 1, max: 50 },
    { key: "joined", header: "Joined", accessor: (p) => p.joined, pinned: "end" },
  ]}
/>
```

| Tecla | Qué hace |
|---|---|
| Flechas, Inicio, Fin, RePág, AvPág | Mueven la celda activa; Ctrl+Inicio y Ctrl+Fin van a la primera y la última |
| F2, Intro o una letra | Editan la celda (la letra empieza el valor) |
| Intro / Tab / Escape (editando) | Confirma / confirma y pasa a la siguiente editable / cancela |
| → y ← en la primera celda | Abren y cierran un grupo o una rama; ← en un hijo va a su padre |
| Mayús+Espacio, Mayús+↑/↓, Mayús+clic | Seleccionan un rango de filas (con `selectable`) |
| Espacio, ←/→, Espacio, Escape (en el asa) | Cogen, mueven, sueltan y devuelven una columna (`reorderable`) |

- Edición por celda o por fila (`editMode="row"`). Reglas por columna (`required`, `min`, `max`, `pattern`, `editor`
  con `options`) y `validate`. `onCellEdit` y `onRowEdit` devuelven un mensaje (o una promesa con él) para rechazar:
  el campo se queda abierto con `aria-invalid` y el mensaje se anuncia. La tabla no cambia `rows`.
- Columnas fijadas a los dos lados: `pinned: "start" | "end"`.
- Agrupación: `groupBy` (una columna o varias) y `aggregate` por columna (`sum`, `avg`, `min`, `max`, `count` o una
  función). El agregado sale en la fila de cada grupo y en el pie si la columna no tiene `footer`.
- Datos en árbol: `getRowChildren` y `expandedRows`. Fila de detalle: `renderDetail` y `expandedDetails`.
- Las celdas `Date` se escriben con `locale` y `dateFormat` de la tabla, no con el idioma del entorno: en render de
  servidor, fija `locale` (y `timeZone` en `dateFormat`) y no hay desajuste de hidratación.

### Filtros desde fuera de la tabla

Los filtros de `DataTable` se controlan desde fuera: `filters` con `onFiltersChange`, o `defaultFilters` para el valor
inicial. Un filtro se aplica aunque su columna no tenga `filterable`: la fila de filtros puede no estar y los controles
ir encima de la tabla. Cada filtro es de uno de estos dos tipos:

- **Texto** (`{ name: "ana" }`): busca el texto dentro del de la celda, sin acentos ni mayúsculas.
- **Lista de valores** (`{ status: ["active", "paused"] }`): deja las filas cuyo valor de `accessor` es uno de ellos.
  Se compara el valor (el identificador), no lo que se pinta. Una lista vacía no filtra.

El tipo de los filtros es `DataTableFilters`. La tabla lo toma como genérico de lo que le pases: con solo texto sigue
siendo `Record<string, string>`, y `onFiltersChange` recibe el mismo tipo.

Con una `FilterBar`, el valor de cada filtro de menú ya es una lista y pasa tal cual:

```tsx
const [chips, setChips] = useState<FilterValue>({});
const [name, setName] = useState("");
const filters = { name, status: Array.isArray(chips.status) ? chips.status : [] };

<SearchInput placeholder="Search by name" value={name} onValueChange={setName} />
<FilterBar filters={[{ id: "status", label: "Status", options: STATUSES }]} value={chips} onChange={({ value }) => setChips(value)} />
<DataTable rows={people} columns={columns} filters={filters} />
```

La fila de filtros solo escribe texto: si una columna tiene una lista, su campo sale vacío, y escribir en él sustituye
la lista por el texto.

Sin framework, `setDataTableFilters(el, { name: "ana", status: ["active"] })` pone los filtros (sustituye a los que
hubiera, rellena los campos de la fila de filtros y vuelve a la página 1) y `dataTableFilters(el)` los lee. Una lista
compara el `data-value` de cada celda (`<td data-value="active">Activo</td>`) o, si no lo lleva, su texto. Los dos
emiten o siguen `z:filterchange`.

Rendimiento: con 10 000 filas, en el documento hay unas 20; ordenar y filtrar trabajan sobre todas. La prueba de
tiempo está en `tests/browser/cases-scale.mjs` (React) y `tests/html/cases/28-scale.mjs` (modo DOM).

### Opciones del servidor

`Combobox`, `Select` y `Listbox` aceptan `loadOptions(query, { signal, page })`, que devuelve `{ options, hasMore }` o
un array. La petición sale tras `debounce` ms sin teclear (250), la anterior se cancela con su `AbortController` (pasa
`signal` a `fetch`) y la página siguiente se pide al llegar al final de la lista. Hay estado de carga (`aria-busy`),
de vacío y de error con un botón de reintentar (Intro también reintenta). `Select` con `loadOptions` lleva búsqueda;
sin ella, `searchable` la añade y filtra las opciones locales conservando el título de los grupos con coincidencias.

### Combobox con varios valores

Para elegir varios objetos con búsqueda (proyectos, personas, grupos, claves) no hay un componente aparte: es el
mismo `Combobox` con `multiple`. Lo preferí a una lista de `Checkbox` porque escala a miles de opciones y la búsqueda
puede ir al servidor.

#### Varios valores

Con `multiple`, `value` y `defaultValue` son `string[]` y `onValueChange(values, options)` recibe la lista en el orden
en que se eligió y una opción por valor. Los tipos se separan por `multiple`: sin él, el Combobox de un valor sigue
igual.

| Gesto | Resultado |
|---|---|
| Clic o Intro en una opción | La marca o la desmarca. La lista sigue abierta y el foco no sale del campo |
| Elegir con texto escrito | Lo escrito se vacía (`onInputChange("")`) para buscar el siguiente |
| Retroceso con el campo vacío | Quita la última pieza |
| Botón de una pieza | La quita. Se llama «Remove {label}» en el idioma activo (`removeLabel` lo cambia) |
| `maxSelected` alcanzado | El resto de opciones queda deshabilitado |

Las elegidas se ven como piezas dentro del campo, con el mismo aspecto que las de `TagsInput`. La lista lleva
`aria-multiselectable="true"` y cada opción su `aria-selected`. Vaciar el texto no quita nada: en el Combobox de un
valor sí quita la selección, pero aquí las piezas se quitan una a una.

Con `name`, cada valor viaja en su propio `<input type="hidden">` con ese nombre, como un `<select multiple>`: en el
servidor o en `FormData` se leen con `getAll`.

```tsx
const [projectIds, setProjectIds] = useState<string[]>([]);

<Combobox multiple name="projectIds" options={projects} value={projectIds} onValueChange={setProjectIds} placeholder="Add projects" />

// new FormData(form).getAll("projectIds") → ["p1", "p3"]
```

#### Búsqueda remota

Hay dos maneras, y las dos valen con `multiple`:

- **`loadOptions(query, { signal, page })`**: el Combobox pide, espera, cancela y pagina por su cuenta (ver
  [Opciones del servidor](#opciones-del-servidor)).
- **La aplicación controla `options`**: escucha `onInputChange`, pide, y pasa `options` con `filter={false}` y
  `loading` mientras espera.

Una pieza no pierde su etiqueta cuando la búsqueda deja su opción fuera de la lista: el Combobox recuerda las opciones
elegidas y `onValueChange` las sigue entregando. Lo que no puede saber es la etiqueta de un valor que llega de fuera
sin haberse elegido en la lista, como los `projectIds` de un formulario de edición. Para eso está `selectedOptions`:

```tsx
<Combobox
  multiple
  value={projectIds}
  onValueChange={setProjectIds}
  selectedOptions={savedProjects} // [{ value: "p1", label: "Atlas" }]
  loadOptions={(query, { signal }) => searchProjects(query, signal)}
/>
```

Sin `selectedOptions`, una pieza desconocida muestra su valor hasta que su opción aparece en una búsqueda.

#### Filtrar una DataTable

El valor de un Combobox con `multiple` ya es una lista y encaja en el filtro por lista de valores de `DataTable`
([Filtros desde fuera de la tabla](#filtros-desde-fuera-de-la-tabla)):

```tsx
const [statuses, setStatuses] = useState<string[]>([]);

<Combobox multiple aria-label="Status" options={STATUSES} value={statuses} onValueChange={setStatuses} />
<DataTable rows={members} columns={columns} filters={{ status: statuses }} />
```

Una lista vacía no filtra, así que quitar la última pieza devuelve todas las filas.

#### Sin React

El marcado lleva `data-multiple` en `.z-combobox`, `data-value` con los valores separados por comas y `data-name`
para los campos ocultos. `z:change` trae `{ value: string[] }`, el mismo detalle que el `Select` múltiple.
`setComboboxValue(combo, ["p1", "p3"], options)` fija la lista desde código; `options` da la etiqueta de los valores
que no están en la lista. Las piezas que el servidor ya pinta en el marcado (`.z-tags__tag` con su `data-value` y su
texto) conservan su etiqueta cuando `setComboboxOptions` o `setComboboxLoader` cambian las opciones.

### Tree: mover nodos y cargar ramas

- `draggable`: se arrastra con el puntero (marcador delante, dentro o detrás) o con el teclado: Ctrl/⌘+X coge el
  nodo, ↑/↓ eligen el sitio, Intro o Ctrl/⌘+V lo sueltan y Escape cancela. Cada paso se anuncia. `onMove(drop, nodes)`
  recibe el movimiento y el árbol ya movido; `canDrop` limita los destinos.
- `loadChildren`: una rama con `hasChildren` pide sus hijos al abrirse por primera vez (aria-busy mientras llegan).
- La selección múltiple con casillas ya estaba (`checkable`, `selectionMode="multiple"`).

### Tabs que no caben

`overflow="scroll"` (por defecto) desplaza la tira, difumina el borde con pestañas ocultas y lleva la elegida a la
vista. `overflow="menu"` deja las que caben y pone las demás en un menú «Más» tras la tira: el botón queda fuera del
tablist, y la pestaña elegida nunca va al menú.

## Piezas de página y de dominio (0.5)

Diecisiete piezas que antes resolvía cada aplicación por su cuenta. Las de página son las que acompañan a un
documento largo o a una colección; las de dominio, las que repiten los productos de chat, asistentes, dashboards y
audio. Todas siguen el mismo reparto: la lógica pura en `core/` (con pruebas de propiedades), el árbol o la
interacción compartidos por React y el modo DOM, y los textos visibles por `labels`, en inglés por defecto. Sin React:
TableOfContents, BackToTop, Affix, TopProgress, DataView, OverflowList, SearchView y Popconfirm en `/dom/page`;
ChatSearch en `/dom/chat`; WebPreview, VoiceInput y StackTrace en `/dom/ai`; AudioPlayer y Waveform en `/dom/media`;
Mentions en `/dom/forms`. Checkpoint es solo marcado y Widget, marcado más el menú del núcleo.

### TableOfContents

Índice de la página con la sección que se lee marcada con `aria-current="true"`. No escucha cada `scroll`: un
IntersectionObserver vigila una banda de 1 px en la línea de lectura (un cuarto del alto visible bajo `offset`, como
mucho 160 px) y solo mide cuando un encabezado la cruza; `scrollend` cubre los saltos largos (Inicio, Fin), que la banda
no ve, y al final del documento se marca la última sección aunque sea corta. Al elegir un enlace desplaza (suave, salvo
con `prefers-reduced-motion` o `smooth={false}`), añade la entrada al historial y lleva el foco a la sección. `compact`
lo convierte en un `<details>` con la sección actual en el resumen. `active` lo controla la aplicación;
`onActiveChange` avisa de cada cambio. DocsLayout de zout ya no tiene índice propio: usa este, en las dos formas.

Probé la vía nativa (`scroll-target-group` y `:target-current`), pero no admite un desplazamiento por una barra fija
ni un índice controlado, y solo existe en Chromium; la dejo para cuando la tengan todos los motores.

```tsx
<TableOfContents offset={64} items={[{ id: "install", label: "Install", level: 2 }, { id: "peer", label: "Peer dependencies", level: 3 }]} />
```

```html
<div class="z-toc" data-offset="64">
  <script type="application/json" data-props>{"items":[{"id":"install","label":"Install","level":2}]}</script>
</div>
```

Sin `data-props`, el modo DOM lee la lista de los enlaces `.z-toc__link` ya escritos (así monta el índice que renderiza
el servidor).

### BackToTop y Affix

BackToTop aparece al pasar `threshold` px (400) del desplazador (`target`, o el ancestro que desplaza). La colocación
es CSS: `sticky` al pie de su contenedor, sin calcular posiciones, o `fixed` en la esquina de la ventana. Al pulsar sube
y deja el foco en `focusTarget`, el desplazador o el `<main>`; si se oculta con el foco dentro (Inicio, Re Pág), el foco
va al mismo sitio en vez de perderse en el `<body>`. Oculto, sale del orden de tabulación.

Affix fija su contenido con `position: sticky` (`side`, `offset`); un IntersectionObserver solo dice cuándo está
pegado, para la sombra (`data-stuck`) y para `onStuckChange`.

```tsx
<Affix offset={64}><Toolbar label="Filters">…</Toolbar></Affix>
<BackToTop threshold={300} showLabel />
```

### TopProgress

Barra de carga fija arriba. Tres formas: con `value` (0–100), indeterminada con `active`, o siguiendo un controlador
imperativo al estilo de NProgress: `topProgress.start()`, `set(0.5)`, `inc()`, `done()` y `reset()`. El goteo avanza
deprisa al principio y cada vez más despacio sin llegar al final; `done()` llena la barra y la oculta. `createProgress()`
da otro controlador para una barra propia (`controller`). El principio y el final se anuncian («Loading», «Loaded»)
en la región viva del documento, no dentro de la barra, cuyos hijos son presentacionales. Con `inline` va dentro de su
contenedor.

```tsx
import { TopProgress, topProgress } from "@zuccadev-labs/zuix-zui";

<TopProgress />;
router.on("start", () => topProgress.start());
router.on("done", () => topProgress.done());
```

### DataView

La misma colección como lista o como rejilla, con un conmutador (SegmentedControl). `renderItem(item, layout)` pinta
cada elemento; la rejilla reparte celdas de `min` px (220) sin cortes por tamaño de pantalla. Con `persistKey` la
elección se guarda en `localStorage` y se recupera tras montar: la primera pintura es siempre la de `defaultLayout`,
así el render del servidor coincide. El almacenamiento se lee con try/catch (ventana privada, datos bloqueados).

```tsx
<DataView label="Projects" persistKey="projects-layout" items={projects} renderItem={(p, layout) => <ProjectCard project={p} compact={layout === "list"} />} />
```

### OverflowList

Una fila de elementos en la que lo que no cabe pasa a un menú «+N». Un ResizeObserver mide la fila; los que sobran
siguen en el documento, fuera del flujo, invisibles e inertes, para poder medirlos, y el menú los repite. `side="start"`
recorta por el principio (migas de pan) y `minVisible` deja siempre algunos. Sin React, cada elemento lleva `data-id` y
el menú una entrada `[data-overflow-for]` por elemento; elegirla pulsa el original.

### Mentions

Menciones con `@` y `#` sobre cualquier Textarea o Input que envuelva. Cada fuente es `{ trigger, items }` o
`{ trigger, load }`: la carga asíncrona es la de Combobox y Listbox (antirrebote, cancelación con `AbortSignal`,
estados de carga, vacío y error). La lista se ancla al cursor (un espejo del campo da su posición) y sigue el patrón
combobox: el foco se queda en el campo, ↑/↓ mueven la opción activa (`aria-activedescendant`), Intro o Tab insertan y
Escape cierra. Funciona con un campo controlado de React: el texto se escribe con el setter nativo y un evento `input`.
Al enviar, `encodeMentions` pasa lo visible a tokens.

```tsx
<Mentions sources={[{ trigger: "@", items: people }, { trigger: "#", load: (q, { signal }) => searchChannels(q, signal) }]} onSelect={remember}>
  <Textarea aria-label="Comment" value={text} onChange={(e) => setText(e.target.value)} />
</Mentions>
```

Sin React: `.z-mentions` con el campo dentro y `{ "sources": [...] }` en `data-props`; `setMentionsLoader(el, "#",
load)` y `setMentionsItems(el, "@", items)`; emite `z:mention { item }`.

### SearchView

La búsqueda de Material 3: una barra que al pulsarla crece hasta una vista de búsqueda. Por debajo de 600 px ocupa la
pantalla; por encima se queda acoplada sobre la barra, con su ancho (`mode` lo fija). Es un `<dialog>` abierto con
`showModal()`: lo de debajo queda inerte, Escape o volver cierran y el foco vuelve a la barra. El crecimiento es un
`clip-path` desde la caja de la barra, sin animación con movimiento reducido. `value` y `open` se pueden controlar; los
resultados son los hijos.

### Popconfirm

Confirmación en línea anclada al disparador, para lo que no merece un diálogo modal. Es un Popover con título,
descripción y Cancelar y Confirmar. El foco empieza en Cancelar, la acción segura, y los dos botones llevan la
descripción en `aria-describedby`; Escape o un clic fuera cancelan. Si `onConfirm` devuelve una promesa, Confirmar
espera ocupado (`aria-busy`) y, si se rechaza, la confirmación sigue abierta. Sin React: un `.z-popover.z-popconfirm`
con `[data-z-close]` y `[data-z-confirm]`; confirmar emite `z:confirm` y cierra, salvo `preventDefault()`.

### ChatSearch

Buscar dentro de una conversación: campo, contador («2 of 7»), anterior y siguiente (Intro, Mayús + Intro) y cerrar
(Escape). Busca sin mayúsculas ni acentos en el texto de los mensajes de `target` (`selector`, `.z-message__text`
por defecto) y resalta con la CSS Custom Highlight API, sin tocar el marcado de la lista; sin la API, subraya el mensaje
y rodea el actual. Cuando llegan mensajes, vuelve a buscar. `onMatchChange` da el índice del mensaje, para quien
pinte una lista virtual y tenga que llevarlo a la vista.

### WebPreview

Vista previa de una dirección en un iframe aislado: `sandbox` («allow-scripts allow-forms» por defecto; los permisos
desconocidos se descartan), sin referer y sin permisos (`allow`). La barra solo admite http y https (sin esquema
supone https), lleva atrás y adelante entre lo visitado desde ella (el historial de un iframe de otro origen no se puede
leer), recargar, abrir en otra pestaña y anchos de dispositivo (`viewports`). Funciona con una CSP estricta: el ancho
es una variable escrita por CSSOM. Una página que prohíbe que la enmarquen se queda en blanco y el navegador no lo
cuenta; por eso siempre está «Open in new tab».

### Checkpoint

Punto de restauración en una conversación con un asistente: una divisoria con nombre, hora (`time`, `dateTime`),
`description` y el botón de restaurar (`onRestore`), que se describe con el nombre del punto. `restored` lo desactiva.

### VoiceInput

Grabar una nota de voz con MediaRecorder: nivel de la señal con Web Audio, tiempo sin las pausas, pausar y seguir,
cancelar (o Escape) y enviar. `onSend` recibe `{ blob, duration, peaks, type }`, con 40 picos listos para VoiceNote.
Sin MediaRecorder o fuera de un contexto seguro, el botón queda desactivado con su motivo; sin permiso del micrófono,
lo dice en un `role="alert"` y se puede volver a intentar (`onError`). `maxDuration` envía sola al llegar.

### StackTrace

Traza de un error, plegable. Lee las pilas de V8 (Chrome, Node, Edge), Firefox y Safari, separa los marcos de la
aplicación de los de terceros (`libraryPatterns`: `node_modules`, `node:`, extensiones…) y pliega los de terceros
seguidos en grupos. Copiar deja la traza en el formato de V8. Con `selectable`, cada marco es un botón
(`onFrameSelect`) para abrirlo en el editor. `parseStack`, `groupFrames` y `stackText` se exportan sueltos.

### AudioPlayer y Waveform

AudioPlayer: reproducir, la onda como deslizador de posición, tiempo, saltos (`skipBack`, `skipForward`), velocidad
(`rates`) y teclado: K o Espacio reproducen, J y L saltan, las flechas buscan sobre la onda. Waveform es esa onda
sola, con `position` controlable y `onSeek`. Las dos aceptan `peaks` precalculados o la calculan con Web Audio (en
AudioPlayer, con `analyze`; descarga el audio entero y necesita CORS si es de otro origen). La onda, el reloj, las
velocidades y el control del `<audio>` son los de VoiceNote: una sola pista suena a la vez en el documento.

### Widget

Marco de widget de un dashboard: título, descripción, `actions`, un menú «⋯» (`menu`) y el cuerpo según `status`:
cargando (`aria-busy` y un Spinner con nombre), vacío o error con `onRetry`. Dentro de DashboardGrid es una de sus
piezas, así que se mueve y se redimensiona con la rejilla, con su teclado; fuera, una tarjeta.

```tsx
<DashboardGrid editable layout={layout} onLayoutChange={setLayout}>
  <Widget id="revenue" title="Revenue" status={revenue.status} onRetry={revenue.retry} menu={[{ id: "refresh", label: "Refresh" }]}>
    <StatTile label="Revenue" value={revenue.value} />
  </Widget>
</DashboardGrid>
```

Sin `editable` la rejilla es de solo lectura: no hay asas y `onLayoutChange` no se llama.

## Reglas de uso

1. No se pasan colores, radios ni sombras por `style` o clases sueltas.
2. Si una variante no existe, se añade al sistema.
3. El cristal no se aplica sobre áreas de lectura o edición de texto.
4. Los componentes de dominio (pagos, reservas, mapas) viven en la aplicación.
5. `DataTable` escribe una fecha sin `render` con su `locale` y su `dateFormat`. Sin `locale`, usa el idioma del
   entorno: en render de servidor, con otro idioma o zona horaria que el navegador, eso produce un desajuste de
   hidratación. Para fechas, pasa `locale` (y `timeZone` en `dateFormat`) o `render`.

## Funciones de la raíz

Además de los componentes, `@zuccadev-labs/zuix-zui` exporta la lógica que usan por dentro, para quien la necesite
fuera de ellos. Son funciones puras salvo los hooks; las firmas están en las declaraciones de tipos.

| Área | Exportaciones |
|---|---|
| Clases | `cx` |
| Hooks | `useToast`, `useFieldLabel`, `useFieldControl` |
| Importes | `formatMoney`, `summarizePrice`, `currencyDigits` |
| Fechas civiles | `formatDateRange`, `isoWeekText`, `weekNumber`, `weekStartOf`, `localeWeekInfo`, `rangePresets`, `resolvePreset`, `presetValue`, `PRESET_KEYS` |
| Agenda, recurrencia y zonas | `expandEvents`, `layoutTimed`, `layoutRow`, `rewriteSpan`, `expandDates`, `parseRRule`, `formatRRule`, `fromWall`, `toWall`, `wallStatus` |
| Color | `parseColor`, `formatColor`, `formatOf`, `normalizeColor`, `contrastRatio`, `hslToRgb`, `rgbToHsl`, `hsvToRgb`, `rgbToHsv`, `oklchToRgb`, `rgbToOklch` |
| Duraciones y husos | `formatDuration`, `parseISODuration`, `toISODuration`, `durationToMs`, `listTimeZones`, `groupZones`, `zoneOptions`, `offsetText` |
| Terminal y código | `parseAnsi`, `stripAnsi`, `createAnsiScreen`, `diffLines`, `parsePatch`, `toHunks`, `wordDiff`, `tokenize`, `tokenizeLines` |
| Atajos de teclado | `parseShortcut`, `normalizeShortcut`, `matchesShortcut`, `shortcutFromEvent`, `shortcutLabels`, `formatShortcutValue`, `ariaKeyshortcuts`, `isApplePlatform` |
| Descargas | `download`, `mimeFromName` |
| Medios y efectos | `qrcodeSvg`, `cropImage`, `cropImageBlob`, `signatureValue`, `signatureBlob`, `confetti`, `DOT_PATTERNS` |
| Patrones de portada | `patternSvg`, `patternUrl`, `patternVars`, `meshVars`, `seedOf`, `SEEDED_PATTERNS`, `PATTERN_TILE` |
| Chat | `mergeDelivery`, `toggleReaction`, `encodeMentions`, `mentionParts`, `linkify`, `safeHref`, `searchEmoji`, `peaksFrom`, `findMatches`, `EMOJI_SET`, `QUICK_REACTIONS` |
| IA | `createTextStream`, `provisional`, `activePath`, `addBranch`, `branchInfo`, `selectBranch`, `stepBranch`, `siblings`, `parseStack`, `groupFrames`, `stackText`, `normalizeUrl` |
| Carga de página | `topProgress`, `createProgress` |
| Dashboard | `computeDelta`, `computePace`, `elapsedFraction`, `funnelStages`, `normalizeLayout`, `parseLayout`, `serializeLayout`, `sortLayout`, `compactLayout`, `fitColumns`, `moveGridItem`, `resizeGridItem`, `moveCard`, `locateCard` |
| Usuarios | `presenceText`, `presenceRank`, `PRESENCE_LABELS`, `initialsOf`, `filterMembers`, `groupMembers`, `sortByName`, `sortByPresence`, `validateProfile`, `validHandle`, `bioCounter` |
| Listas largas y árboles | `wantsVirtual`, `virtualWindow`, `moveNode` |
| Nodos | `layeredLayout`, `parseGraph`, `serializeGraph`, `describeGraph`, `describeNode` |
| Diagramas | `diagramFromInventory`, `validateInventory`, `INVENTORY_SCHEMA`, `legendFromGraph`, `routeOrthogonal`, `cloudPath`, `parseRate`, `SPEED_SCALE`, `exportSVG`, `exportPNG`, `svgToPNG`, `setRedaction`, `isRedacted`, `redactText`, `useRedaction` |
| Textos por defecto | `REVIEW_SUMMARY_LABELS`, `REVIEW_CARD_LABELS`, `FILTER_BAR_LABELS`, `NOTIFICATION_CENTER_LABELS`, `TREE_DRAG_LABELS` |
| Idiomas | `LocaleProvider`, `useLocale`, `loadLocale`, `LOCALES`, `registerLocale`, `registeredLocales`, `resolveLocale`, `localize`, `formatMessage`, `formatNumber`, `formatDate`, `formatList`, `pluralRules` ([Idiomas](./14-idiomas.md)) |

## Manifiestos

Cada componente tiene un `*.manifest.json` con props, valores permitidos, tokens que lee, clases, ejemplos
completos y, en las props que eligen el aspecto, `looks`: nombre, cuándo usarlo y ejemplo de cada tipo. `pnpm manifest` los valida y los reúne en `zui/manifest.json`; `pnpm html` genera `zui/html.json`
con el marcado de cada ejemplo. Los dos se publican con el paquete.

## De dónde sale cada cosa

| Fuente | Aporta |
|---|---|
| WAI-ARIA Authoring Practices | Roles, teclado y foco de cada patrón |
| El design system de un proyecto privado anterior | Button, Input, DateInput, Card, Avatar, Chip, Rating, Meter, estados |
| zutool | Aspecto liquid glass, menús, paleta de comandos, controles |
| `ui-glass` | Panel, StatTile, DataTable |
| La página de presentación de ese mismo proyecto | Carousel con efecto lente |

Las dos técnicas adaptadas de terceros (la zona de gracia del puntero en submenús y la prueba de punto en
polígono) llevan su aviso en `THIRD_PARTY_NOTICES.md`, dentro del paquete.

## Qué está probado

Las pruebas y lo que cubre cada una están en [Calidad y pruebas](../development/02-calidad-y-pruebas.md); los
límites, en [Accesibilidad](./09-accesibilidad.md#lo-que-no-he-comprobado) y
[Compatibilidad](./10-compatibilidad.md#lo-que-no-he-comprobado).
