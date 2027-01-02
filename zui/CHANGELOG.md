# Cambios de @zuccadev-labs/zuix-zui

Formato: [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Versionado: semver, con la misma
versión en toda la suite ([Versionado](https://github.com/zuccadev-labs/zuix/blob/main/docs/package/01-versionado.md)).

## [Sin publicar]

### Añadido

- Conector de editores: cada bloque de una página admite `name`, un nombre para encontrarlo que no sale en la página, y `hidden`,
  que lo deja en el documento sin sacarlo en `toHTML`, `renderToDOM` ni `toReact`. Se cambian con el mensaje `update` o con
  `updateNode`; `visibleNodes` da los nodos que salen. Las páginas guardadas siguen valiendo. Una versión anterior rechaza una
  página que use estos campos.

### Corregido

- Conector del editor: la descripción del bloque `Image` explica bien cuándo se deja vacío el texto alternativo.

## [0.6.8] - 2027-01-01

### Añadido

- Estilos visuales con `data-skin`: todos los componentes siguen el estilo de la zona en la que están, también los diálogos y
  menús que abre. Con `dots`, las gráficas y los medidores se dibujan con puntos. Necesita `skins.css` de los tokens.
- `ArcMenu`: menú en abanico que sale de un botón fino pegado al borde. Cada acción lleva su icono, su color o su imagen.
- `ParticleRing`: corona de partículas que gira alrededor de una cifra.
- `Tabs` con `variant="folder"`: la pestaña activa se une a su panel como una carpeta.
- `Gauge` con `variant="scale"` y `variant="spectrum"`, `CircularProgress` con `variant="disc"` y `striped`, `Sparkline` con
  `type="dots"` y `Card` con `stacked`.
- Conector de editores: 81 bloques pasan de `preset` a `template` y se describen con las props de su componente: gráficos,
  medidores, relojes, calendarios, chat, asistente, código, tableros y selectores. Sus props traen su JSON Schema, también el
  de las listas. Las páginas guardadas con `preset` siguen valiendo. Nuevas funciones `detachPreset` y `presetProps`.
  A cambio, `toHTML` y `toReact` pesan más: unos 300 KB comprimidos si se cargan en el navegador.
- Conector de editores: `Tabs`, `Accordion` y `Collapsible` llevan bloques dentro de cada sección. `TabPanel` se puede poner en
  una página y hay un bloque nuevo, `AccordionItem`. Las páginas guardadas con `preset` siguen valiendo. En el lienzo, elegir un
  bloque abre la sección en la que está. Nuevos `nodeIdAt` y, para bloques propios, `items` y `parent` en `RenderContext`.
- Conector de editores: navegación, tarjetas, precios, avisos y formularios se montan por piezas y con sus props. Son 28 bloques:
  `Breadcrumb`, `Stepper`, `NavList`, `Pagination`, `Menu`, `Banner`, `CardMedia`, `CardBanner`, `CategoryTile`, `FeatureCard`,
  `OfferCard`, `ProductCard`, `PricingCard`, `PricingTable`, `Form`, `Field`, `Fieldset`, `Input`, `PasswordInput`, `Textarea`,
  `NativeSelect`, `Select`, `Checkbox`, `RadioGroup`, `Radio`, `Switch` y dos que antes solo existían en React, `NavLink` y
  `FieldGroup`. Bloque nuevo, `StepperStep`: un paso con los bloques que enseña. Las páginas guardadas con `preset` siguen valiendo.
- Conector de editores: los layouts de zout llevan bloques en cada zona. `Shell` y sus piezas, `SplitPane`, `Page`, los layouts
  de panel de control, ajustes, documentación, acceso, perfil, correo, tablero y chat, y las barras de navegación pasan a
  `template`. Bloque nuevo, `ShellToggle`: el botón que abre y cierra un panel del `Shell`. Las páginas guardadas con `preset`
  siguen valiendo.
- Conector de editores: `theme.skin` guarda el estilo visual de la página y el mensaje `theme` lo cambia en el lienzo. El catálogo
  trae la lista en `tokens.skins`. Bloques `ArcMenu` y `ParticleRing`, y las variantes nuevas de `Tabs`, `Card` y
  `CircularProgress`.
- Conector de editores: casi todo lo que quedaba por `preset` pasa a `template`, con sus props y sus huecos. Son 161 bloques:
  - Acciones y paneles que se abren: `ButtonGroup`, `ToggleGroup`, `SplitButton`, `FabMenu`, `Modal`, `Drawer`, `Popover`,
    `HoverCard`, `Popconfirm`, `Toggletip`… El botón va en el hueco `trigger` y el contenido, dentro.
  - Formularios y fechas: `CheckboxGroup`, `Slider`, `NumberInput`, `Combobox`, `TagsInput`, `FileUpload`, `Calendar` y la familia
    de fechas y horas.
  - Datos, panel de control, contenido, avisos y chat: `DataTable`, `DataView`, `DashboardGrid`, `MetricCard`, `Timeline`,
    `CodeBlock`, `Skeleton`, `MessageBubble`, `EventCalendar`…
  - Personas, efectos, multimedia, órdenes y diagramas: `UserCard`, `ProfileHeader`, `SettingsSection`, `Backdrop`, `Carousel`,
    `Gallery`, `Menubar`, `Tree`, `Command`, `CommandPalette`, `SearchView`, `NodeCanvas`, `PortPanel`, `StoragePool`…
  - Layouts de zout: `AdaptiveSwitch`, `AdaptiveTable`, `AdaptiveToolbar`, `FloatingPanel`, `PaneLayout`, `ResizeHandle` y
    `TabStrip`. Bloque nuevo, `PaneLayoutPane`.

  Las páginas guardadas con `preset` siguen valiendo. Por preset quedan seis: `ConfirmDialog`, `Toast`, `Tour`, `AdaptiveTabs`,
  `NodeControls` y `NodeMinimap`.
- Conector de editores: `Button` admite `type` y las variantes `tonal` y `glass`; `Card`, `surface`, `tone` y `glow`. Para bloques
  propios, `toProps`, `markup`, `required` y `withAttrs`.
- Modo DOM: `setAccordionOpen(section, open)` abre o cierra una sección de un acordeón.
- Modo DOM: una pieza con `data-z-props` se monta con esa ficha.

### Corregido

- `Modal`, `Drawer` y demás capas de React: un Escape pulsado justo cuando termina de cerrarse una capa se perdía. Ahora cierra la
  de debajo.
- `ColorPickerTrigger`: el botón se anuncia con su `label` además del valor. Antes solo decía el código del color.
- `createBrandEditor` rechaza una medida sin unidad (`"12"`), que en CSS no vale. El cero sí se admite.
- `CardBanner` ya no tiñe con el color de la cinta la tarjeta que lleva dentro.
- `renderToDOM` y `toDOM` crean los SVG en su espacio de nombres.
- `toReact` con tus componentes filtra las direcciones de cada prop: `javascript:` y `vbscript:` no llegan al componente.
- `toReact` escribe bien los estilos sin unidad, como `flex-grow`: salían en píxeles.
- `toReact` escribe `inert` y los huecos de solo texto como los espera el componente.
- Modo DOM: `EventCalendar` usa los textos del idioma de la página (`lang`) y no siempre los de inglés.
- `ImageCropper` filtra la dirección de la imagen como los demás componentes: `javascript:` y otros esquemas no llegan a `src`.
- Modo DOM: `PromptInput` se monta con su propia pieza y no con la de `Composer`.
- `ConfirmDialog` y `Tour`: sus botones salían en Arial si la página no llevaba `z-root` en el `<body>`. Ahora usan la
  fuente de la marca.
- `FilterBar` y `ApprovalCard`: las casillas y las opciones se dibujan como `Checkbox` y `Radio`, no con las del navegador.
- `ConversationList`: el avatar de la conversación elegida ya no se confunde con el fondo de la fila.
- `LoadingOverlay`: en una caja baja, el mensaje pasa al lado del indicador. Antes se salían por los bordes.
- El HTML de los ejemplos ya no lleva un espacio entre un enlace y el punto que lo sigue.

## [0.6.7] - 2026-12-30

### Corregido

- `connectCanvas` ya no pierde la conexión si el lienzo tarda en cargar. Con varios saludos acumulados, el editor se quedaba
  con el primer canal y el lienzo con el último, y nada de lo que se pedía recibía respuesta.
- `toReact` funciona en una página con Trusted Types: el marcado de un bloque `preset` pasa por la política `zuix-zui`. Antes el
  navegador lo rechazaba. Además, repintar la página ya no reescribe esos bloques.

### Documentación

- `README.md`: las familias `forms`, `nodes` y `page`, los paquetes de idioma, el conector de editores y `./adaptive`.
- `AGENTS.md`: todas las columnas de `pnpm style-audit`, `pnpm locales` y la estructura al día.

## [0.6.6] - 2026-12-27

### Añadido

- `PricingComparison`: los planes en una tabla, uno por columna y una característica por fila, con check, raya o su valor,
  secciones y plan destacado.

### Corregido

- Sin React, las estrellas de `Rating` y `ReviewSummary` y los checks de `PricingCard` llevan su color. Antes salían con el
  del texto.
- `Table`: una tabla más ancha que su sitio y sin botones ni enlaces dentro se puede enfocar y desplazar con el teclado.
- `SegmentedControl` y las etiquetas del eje vertical de los gráficos ya no cortan la parte baja de la g, la p o la y.

## [0.6.5] - 2026-12-27

### Añadido

- `Input`, `Select` y `Textarea` tienen tipos: `variant="outline"` (el de siempre, por defecto), `filled` (relleno con la
  línea de base) y `underline` (solo la línea). Sin React, `data-variant` en `.z-input`, `.z-select` o `.z-textarea`.
- `Alert` y `Callout` tienen tipos: `variant="soft"` (el de siempre, por defecto), `solid` (fondo pleno del tono) y
  `outline` (solo borde), los nombres de `Badge`. El conector del editor los serializa.
- `Stepper` tiene tipos: `variant="circle"` (marcadores redondos) y, en horizontal, `bar` (tramos con el nombre debajo) y
  `compact` (tramos, el paso actual y la cuenta). Sin React, `data-variant` en `.z-stepper`.
- Cada prop que elige el aspecto de un componente declara sus tipos en `manifest.json` (`looks`): nombre, cuándo usarlo y
  el ejemplo que lo enseña. Hay ejemplo de todos los tipos de los bloques que se insertan por preset, 55 de ellos nuevos.
- El catálogo del editor trae los tipos de todos esos componentes en `variants`, con `description` y, en los bloques por
  preset, `preset`. Antes solo los tenían los bloques con serialización propia.

### Corregido

- `Carousel` con `layout="multi-browse"`, `hero` o `hero-center`: con «reducir movimiento» activado, las tarjetas se
  montaban unas sobre otras hasta el primer desplazamiento.
- `UserCard` con portada: el nombre queda debajo de la imagen; antes la pisaba unos píxeles.
- `Carousel`: si el navegador no avisa del final del desplazamiento, el cambio de tarjeta termina igual y se anuncia a los
  lectores de pantalla. Antes se quedaba a medias.
- `MetricCard` sólida: la variación, la tendencia y la meta se leen sobre el color de acento. Antes conservaban sus
  colores de fondo claro.
- `checkContrast` y `BrandEditor.contrast()` miden también los acentos con nombre de la marca, como `pnpm tokens`. Antes una
  marca con un acento ilegible salía correcta en el editor. Cada fallo de un acento lleva su nombre en `accent`.

## [0.6.4] - 2026-12-26

### Corregido

- `Breadcrumb` colapsado de React lleva en el HTML del servidor las migas del menú «…», con sus enlaces, como el modo sin
  framework. Antes solo existían al abrir el menú y un buscador no las veía. Siguen ocultas para la vista, el teclado y los
  lectores de pantalla.
- `Lightbox`: el pie usa la fuente de la marca, va pegado a la foto aunque la imagen lleve `width` y `height`, y en un
  teléfono se parte entre las flechas en vez de quedar debajo. Con zoom, las flechas tienen fondo opaco. En RTL el contador
  se lee «1 / 3», igual que el de las ramas de una conversación.
- `PriceBreakdown` y `SummaryList`: en un teléfono el importe ya no baja de línea cuando cabe junto a su etiqueta.
- `Card` de metal: el icono de la cabecera se lee sobre el relleno.
- `AvatarGroup`: el siguiente avatar ya no tapa el indicador de presencia.
- En RTL, «+2» ya no se lee «2+» en `AvatarGroup`, `OverflowList` y la agenda.
- `Toast`: el texto de un aviso en curso queda alineado con el de los demás.
- Editor de marca: `set("font-sans", …)` guarda la tipografía en `fonts`. Antes quedaba en `scale`, donde nadie la leía, y
  `pnpm tokens` rechazaba el archivo.

### Seguridad

- El editor de marca y el mensaje `theme` del puente solo admiten valores de una lista de funciones y caracteres. El filtro
  anterior dejaba pasar un `url()` escrito con escapes e `image-set()`, y no miraba una marca importada.

## [0.6.3] - 2026-12-26

### Corregido

- `MessageList` ya no devuelve la conversación al final cuando la persona sube justo mientras llega algo («escribiendo»,
  un estado de entrega): la lista se repintaba antes de recibir el desplazamiento y creía que seguía abajo.
- En RTL: se reflejan las flechas de `WebPreview`, `FreeBusy` y `SearchView`; los rellenos desiguales de `Banner`, `Artifact`,
  `StackTrace`, `Sources`, `Stories`, `Composer`, `NotificationCenter` y la agenda cambian de lado; `FormatByte`,
  `FormatNumber` y `FormatDuration` conservan el orden de su idioma («1.5 MB», no «MB 1.5»), y el alias de
  `ProfileHeader` y `UserCard` lleva la arroba delante.
- En RTL, la hora se lee de izquierda a derecha en `Clock`, `TimeField`, `TimePicker` y `DateTimePicker` («14:30», no «30:14»),
  igual que el número de `PaymentCard`, los decimales de `BalanceCard`, el valor de `MaskedInput` y el hexadecimal de los campos
  de color.
- `StatTile` y `ReviewSummary` ocupan el ancho de su sitio dentro de una fila flexible, en lugar de aplastarse.
- Sin React, el chevrón de `SplitButton` gira al abrir su menú.
- `Prose` y `DocsLayout`: los títulos de primer y segundo nivel usan la fuente de titulares de la marca, como los de `Page`.
- Sin React, el panel de `TimePicker`, `TimeRangePicker` y `DateTimePicker` se abre alineado con su campo. En los navegadores
  con CSS anchor positioning salía bajo el icono y se iba fuera por el lado. La lista de horas mide lo que el campo.
- Las columnas de hora se abren sin ninguna fila cortada, y su panel lleva el relleno de los demás menús.
- `OverflowList` sin React: el menú «+N» enseña solo lo que no cabe. Una entrada de menú con `hidden` ya no se pinta.
- `TreeSelect`: las filas de la lista dejan el mismo margen que las de `Select` y `Cascader`.
- `ModelPicker`: la insignia del botón es la misma que la del menú.
- `DateTimeRangePicker` sin React: el selector de zona horaria lleva su flecha.
- `DateTimeRangePicker` cerca del borde de la página conserva los dos meses en paralelo si caben en la ventana.
- `Composer`: la lista de menciones no pisa el aro de foco del campo y se ve como las demás listas.
- `EmojiPicker` suelto en una página tiene fondo propio; los títulos de categoría quedaban como franjas.
- `ChatHeader`: el marcado del contrato incluye el menú «Más», que sin React no abría nada.
- Campo hexadecimal de los selectores de color: la almohadilla se separa del borde.

## [0.6.2] - 2026-12-25

### Corregido

- `OTPInput`: el código no se sale de una columna estrecha. Tiene tope de ancho y las casillas ceden hasta 24 px: seis
  grandes, u ocho en dos grupos, caben en una tarjeta de 282 px. Con
  `variant="matrix"` las casillas ceden su relleno.
- `BalanceCard`: la cifra baja de tamaño en una tarjeta estrecha en vez de quedar cortada, y no se pinta el espacio del
  marcado entre la cifra y los céntimos.
- `StatTile`: la cifra baja de tamaño en una baldosa muy estrecha en vez de desbordarla.
- Hojas por componente (`styles/components/*`): traen también lo que pinta una pieza de otro componente. Salían sin
  estilo el título de `FreeBusy`, las casillas y etiquetas de `Cascader` y `TreeSelect`, los botones de mes de
  `HabitCalendar` y el panel de `QuarterPicker`, entre otras. Con `styles.css` no pasaba.
- `Button` dentro de `Modal`, `Drawer`, `CommandPalette` y `Toast`: conserva su color de texto y su tamaño. La capa se
  los pisaba, y en tema claro un botón primario salía con letra oscura sobre el acento.
- `Drawer` inferior y superior: ocupa el ancho de la ventana en vez de quedar encogido.
- `Menu`: sin iconos no reserva el hueco del icono. `Popover`: la flecha no toca la esquina y un párrafo suelto no
  añade su margen al relleno.
- `MetricGroup`: `columns` se cumple. La regla consultaba el ancho del propio grupo, que un elemento no puede consultar.
  Cuatro cifras que no caben en una fila van de dos en dos, y los separadores no asoman por el borde.
- `StatTile` pulsable y `BorderBeam` alrededor de un botón: el primero llena su columna y el segundo mide lo que el botón.
- `Markdown`: un bloque de código ya no lleva una segunda caja dentro. El código en línea que parte en dos líneas
  conserva sus esquinas.
- `LogConsole`: los títulos de las columnas caen sobre sus columnas.
- `Persona` vertical: nombre y segunda línea centrados bajo el avatar.
- `NodeCanvas`: el minimapa cede en un lienzo estrecho en vez de tapar los nodos.
- `Gallery` en pantallas estrechas, la etiqueta de hora local de `TimelineView`, el marco de `Artifact` en tema oscuro y
  los iconos dentro de `AspectRatio`.
- Contrato HTML (`html.json`): el texto de un `<pre>` va sin la sangría del marcado, que se veía en pantalla.
- `Terminal`: los colores de 24 bits en tema claro llegan a 4,5:1 también sobre un panel de cristal oscurecido.

## [0.6.1] - 2026-12-16

Sin cambios en este paquete. La versión sube para seguir alineada con la suite.

## [0.6.0] - 2026-12-16

### Añadido

- Hojas por componente: `@zuccadev-labs/zuix-zui/styles/components/<componente>.css`, con el nombre del componente en
  kebab-case (`button.css`, `date-picker.css`, `data-table.css`). Cada una importa `base.css` (reset, material, `z-root`,
  el orden de las capas) y las hojas de lo que dibuja: `date-picker.css` trae Calendar, Popover, Select, Button y
  Drawer. Se generan de las hojas por familia al empaquetar, así que se ven igual que con `styles.css`. Con nueve
  componentes comunes y los tokens, el CSS de una aplicación con Vite baja de 838 kB (117 kB con gzip) a 233 kB
  (21 kB). `styles.css` y las hojas por familia (`styles/*`) no cambian. La guía de Zicon explica además cómo
  registrar solo los iconos que se dibujan, que es lo que más pesa en el JS: con esos nueve componentes, de 997 kB
  a 404 kB, React incluido.
- `headingLevel` (`2` a `6`) en `CalendarHeatmap`, `HabitCalendar`, `SlotPicker`, `Artifact`, `KanbanBoard`,
  `ApprovalCard`, `MessageList` (separadores de día), `ActivityFeed` y `ReviewSummary`. Fijaban el nivel de su título
  (`h3`, o `h4` en `ApprovalCard`) y la jerarquía de la página podía saltar niveles. Por defecto, el nivel de siempre.
  Sin React, `data-heading-level` en la raíz de los que generan su título. Tipo `HeadingLevel`.
- `editor/catalog.json`: el esquema de marca que lleva el catálogo (`tokens.brandSchema`) incluye los acentos con
  nombre (`accents`) de `@zuccadev-labs/zuix-tokens`.
- `Pagination`: prop `getHref(page)`. Con ella la paginación son enlaces (`<a href>`) que un buscador sigue y que
  funcionan sin JavaScript; anterior y siguiente llevan `rel="prev"` y `rel="next"`, y el extremo sin destino es un
  `<a>` sin `href` con `aria-disabled="true"`. Con `onPageChange` además, un clic sin teclas modificadoras se queda en
  la aplicación. `onPageChange` pasa a ser opcional. Sin `getHref`, nada cambia. Sin React, el mismo marcado con
  `<a class="z-pagination__btn" href>`: el modo DOM no lo intercepta ni lo recalcula
  ([SEO con zuix](https://github.com/zuccadev-labs/zuix/blob/main/docs/users/18-seo.md#paginación-rastreable)).

- `AgentStatus`: prop `tool`. En el estado `tool`, la etiqueta dice «Usando {tool}» y `detail` va aparte, debajo. Así
  un detalle en frase ya no queda como «Usando Leyendo el contexto». Sin `tool`, nada cambia: el estado `tool` sigue
  poniendo `detail` en la etiqueta.
- `ThemeSwitch`, interruptor de tema claro y oscuro con iconos de píxeles: luna al inicio en oscuro, sol al final en
  claro. Al cambiar, los píxeles se dispersan y se reagrupan en el otro icono mientras el pulgar se desliza y el brillo
  del canto gira y cambia de color (índigo a ámbar). `value`, `defaultValue` y `onValueChange` con `"light" | "dark"`,
  `label` (por defecto «Dark theme» en el idioma activo; `aria-checked="true"` es el oscuro), `size` (`sm`, `md`,
  `lg`) y `disabled`. Es un `<button role="switch">`, no cambia el tema de la página y muestra los colores del tema que
  representa. Sin React, en `/dom/forms`: dibuja los píxeles si el botón llega vacío, emite `z:change { value, checked }`
  y `setThemeSwitchValue(el, valor)` lo mueve sin evento. Con movimiento reducido, sin vuelo de partículas.
- `ThemeSwitch`: brillo regulable por CSS con `--z-theme-switch-glow` (intensidad) y `--z-theme-switch-glow-spread`
  (difusión), los dos a 1, que dejan el dibujo igual que antes. Con `glow` a 0 no queda halo, canto ni reflejo; por
  encima de 1 el halo se vuelve más denso y se suma una segunda sombra de color. Valen en un contenedor, en `:root` o
  en una marca, para los dos temas. Con colores forzados no hay brillo.
- `OTPInput`: `status` (`idle`, `verifying`, `verified`, `error`) para que la aplicación cuente en qué punto está la
  verificación del código. Verificando y verificado dejan las casillas de solo lectura y se anuncian por la región
  viva («Verifying code», «Verified», del idioma activo o de `labels`); verificando pone `aria-busy` en el grupo y
  error, `aria-invalid` en las casillas y una sacudida corta. Sin React, el atributo `data-status`. Tipos
  `OtpStatus` y `OtpLabels`. El foco tras verificar lo decide la aplicación.
- `OTPInput variant="matrix"`: cada casilla es una matriz de 5×7 puntos. El carácter se enciende siguiendo su trazo,
  la casilla activa lleva el cursor en la fila de abajo y `status="verified"` reúne los puntos de los dígitos en un
  check que se encoge junto a la palabra «Verified». Verificando, los puntos hacen un barrido de brillo; en error se
  tiñen del tono de peligro. Teclado, pegado, `one-time-code`, `name`, `groups`, `mask` y `Field` siguen igual. Sin
  React, `data-variant="matrix"` con cada campo en un `span.z-otp__slot`.
- `OTPInput variant="glass"`: casillas translúcidas con desenfoque y movimiento. Entran en cascada, un halo con su
  propio cursor se desliza hasta la casilla con foco, cada carácter entra con escala y fundido (en cascada al pegar) y
  una banda de luz recorre las casillas al completar el código. Con `status`, `verifying` repite la banda en bucle,
  `verified` da tinte y pulso de éxito y `error` (o `invalid`), tinte de peligro y sacudida. Con movimiento reducido se
  ven los mismos estados sin animación; con transparencia reducida, la casilla es opaca. Sin React,
  `data-variant="glass"`: el módulo añade el halo (`.z-otp__glow`), `data-filled` en cada casilla y `data-complete` en
  el grupo.
- `Combobox`: `selectedOptions`, las opciones de los valores elegidos que no están en `options`. Sirve para un
  formulario de edición con búsqueda remota: los `projectIds` guardados se ven con su nombre antes de la primera
  búsqueda. Vale con un valor y con `multiple`. Sin framework, `setComboboxValue(combo, value, options)` hace lo
  mismo y, con `data-multiple`, acepta una lista de valores.

### Cambiado

- `Composer` y `PromptInput` con menciones: el `<textarea>` del campo deja de llevar `role="combobox"` y
  `aria-expanded`, que ARIA en HTML no admite en él. Sigue con `aria-autocomplete`, `aria-haspopup` y
  `aria-activedescendant`; `aria-controls` solo con la lista abierta, y la apertura se anuncia en la región viva con
  el número de sugerencias (`mentionResults`). El teclado no cambia. Una prueba que busque el campo por el rol
  `combobox` tiene que buscarlo como `textbox`
  ([Actualizar de 0.5 a 0.6](https://github.com/zuccadev-labs/zuix/blob/main/docs/users/17-actualizar-de-0-5-a-0-6.md)).
- `KanbanBoard`: columnas que se reordenan y se renombran.
  - Con `columnsMovable` (`data-columns-movable` sin framework), cada cabecera lleva un asa. La columna se arrastra por
    la cabecera o se mueve con el teclado: Espacio o Intro la coge, las flechas (o Inicio y Fin) la llevan, Intro o
    Espacio la sueltan y Escape la devuelve. Cada paso se anuncia. Al soltarla emite `columnmove`
    (`onColumnMove`, `z:columnmove`) con `{ columnId, index, columns }`.
  - Con `columnsRenamable` (`data-columns-renamable`), el título se edita en sitio con doble clic, F2 o Intro. Intro
    guarda, Escape cancela y salir del campo guarda. Emite `columnrename` (`onColumnRename`, `z:columnrename`) con
    `{ columnId, title }`; un título vacío no se guarda.
- `KanbanBoard`: `status` en una tarjeta (`{ text, tone?, icon?, busy? }`). Es una insignia arriba de la tarjeta,
  distinta de las etiquetas, y con `busy` lleva un indicador de actividad en lugar del icono, para un agente que está
  trabajando.
- `KanbanBoard`: `kind: "agent"` en una persona asignada. Se pinta con avatar de esquinas redondeadas y su icono, y el
  lector de pantalla la nombra como agente («Writer bot (agent)»).

- `KanbanBoard`: un clic en una tarjeta, sin arrastrarla, la abre (`open`), igual que Intro. Antes solo la abría
  Intro. Un arrastre no la abre al soltar.

- `NodeCanvas`: al montar, el encuadre no pasa de 1 (antes, hasta el 125 % con dos nodos); el suelo sigue en 0.8.
- `NodeCanvas`: tras encuadrar al montar, mientras nadie mueva la vista ni edite el grafo, vuelve a encuadrar si
  cambia el tamaño del lienzo (un panel que se redimensiona, una pestaña oculta que se muestra) o el medido de sus
  nodos.

### Corregido

- Auditoría de accesibilidad de la 0.6 (WCAG 2.2 AA y buenas prácticas de axe, en los ejemplos del contrato, la
  aplicación de ejemplo y el sitio, en claro, oscuro y RTL):
  - `DataTable`: la fila de filtros era de `th scope="col"`, con cabeceras vacías en las columnas sin filtro y un
    campo como «cabecera» en las demás. Ahora son `td`. La hoja y el modo sin framework aceptan los dos, así que el
    marcado anterior sigue funcionando.
  - `CalendarHeatmap` y la rejilla horaria de `EventCalendar`: las cabeceras de fila (día de la semana, zona horaria)
    se nombraban solo con `aria-label` sobre un texto oculto, y algunos lectores las anuncian vacías. El nombre va
    ahora como texto para lectores (`.z-sr-only`).
  - `DiffViewer`: en la vista unificada, la columna del signo tenía una cabecera vacía; pasa a celda.
  - `Marquee` con `prefers-reduced-motion`: el contenido quieto quedaba en una zona con desplazamiento que no se podía
    recorrer con el teclado (2.1.1). Ahora pasa a varias líneas, sin difuminado de bordes.
  - `Table` con `stickyHeader`: al enfocar una celda o un control de una fila que había quedado arriba, la cabecera fija
    la tapaba (2.4.11). El marco deja libre el alto de la cabecera al desplazar.
- `Combobox multiple`: una pieza perdía su etiqueta y mostraba su valor cuando la búsqueda (con `loadOptions` o
  con `options` que pone la aplicación) dejaba su opción fuera de la lista, y `onValueChange` no la incluía en
  `options`. Ahora el Combobox recuerda las opciones elegidas. Sin framework pasaba lo mismo al repintar las piezas,
  y las que el servidor pinta en el marcado también conservan su texto.
- `Combobox multiple` sin framework: borrar lo escrito hasta dejar el campo vacío quitaba todas las piezas, y
  `setComboboxOptions` dejaba las opciones nuevas sin marcar. Ahora el texto vacío no toca la selección y las opciones
  que llegan salen marcadas.
- `Combobox multiple` con búsqueda: al elegir con texto escrito, el campo se vaciaba pero la lista seguía con los
  resultados de la consulta anterior. Ahora se pide la de la consulta vacía (`onInputChange("")` y, sin framework,
  `z:input` con `""`).
- `Combobox`: sus textos («Remove {label}», «No results», «Loading», «Clear selection», «Show options», el error y
  «Retry») seguían en inglés con cualquier idioma. Salen del espacio `combobox` del idioma activo, en React; sin
  framework, el botón de quitar de cada pieza y los estados vacío y de carga. Las props y los `data-*` siguen
  mandando si se pasan.
- `NodeCanvas`: `fitMinZoom` (por defecto 0.8) y `fitMaxZoom` (por defecto 1), los límites del zoom del encuadre
  automático al montar. Sin React, `data-fit-min-zoom` y `data-fit-max-zoom`. Quedan dentro de `minZoom` y `maxZoom`.
  El botón de encuadrar, F, ordenar y `handle.fitView()` siguen enseñando el grafo entero.

- `NodeCanvas` llena la caja de su contenedor también en alto. Antes medía 320 px en una columna flex o dentro de un
  contenedor con `height: 100%`, aunque la caja fuera mayor, y la aplicación tenía que darle una altura. Ahora lleva
  `block-size: 100%` y `flex: 1 1 auto`; sin altura definida en el contenedor sigue midiendo la mínima, que sale del
  token `--z-node-canvas-min-height`.
- Hojas por componente: cada hoja importa también las de los bloques que el componente pinta con las piezas que
  importa de `src/core/` (el código de esas piezas y lo que nombran, no el módulo entero). `markdown.css` no traía
  `citation.css` y las citas del modo sin framework salían sin estilo, con la tarjeta visible. Ganan `@import` 48
  hojas, sobre todo de IA, chat y agenda (`markdown.css` → `citation.css`, `code-viewer.css`; `event-calendar.css` →
  `popover.css`, `modal.css`…). No cuentan las clases solo consultadas (`classList.contains`) ni la pieza interna de
  otro bloque (`z-markdown__cite`), y una dependencia que cerraría un ciclo no se añade.
- `Breadcrumb` colapsado: una miga del menú «…» con `href` y sin `onClick` es un enlace real (`<a href>`); Ctrl o ⌘ +
  clic la abre en otra pestaña y se puede copiar. Antes era un botón que navegaba con `location.assign`. Con
  `onClick`, sigue siendo un botón que llama a la aplicación. El menú se pinta al abrirse, así que en el HTML del
  servidor solo están las migas visibles; el contrato sin framework ya llevaba los enlaces en el menú.
- `Calendar` sin framework: en una página con varios calendarios, un clic en un día podía perderse. Las opciones de
  un calendario (`setCalendarOptions`, que también usan `SlotPicker` y las piezas de agenda al pintarse) obligaban a
  todos los demás a rehacer su rejilla en el siguiente pintado. Ese pintado llega con el foco, al pulsar, y el día bajo
  el puntero se sustituía antes de soltar, así que el navegador no emitía el clic. Ahora cada calendario solo se rehace
  con sus propias opciones.
- `EventCalendar` sin framework, en Safari: en la vista de lista con ventana virtual, la lista podía volver arriba al
  llegar al último evento (con Fin o bajando con el teclado). Al repintar, la pieza con el foco sale del documento un
  instante, WebKit maqueta la lista sin su relleno nuevo y recorta el desplazamiento a 0. El repintado guarda la
  posición antes y la devuelve después.
- `Tree`: el nombre del campo de renombrar y el aviso de una rama que no carga seguían en inglés con cualquier idioma.
  Ahora salen del idioma activo (espacio `tree` de `@zuccadev-labs/zuix-zui/locales/<id>`: «Renombrar», «No se pudo
  cargar esta carpeta»), en React y sin framework. `renameLabel` y `loadErrorLabel` siguen mandando si se pasan.
- `Gauge` de 240° con aguja: la cifra quedaba centrada sobre el cubo y la aguja la tachaba. Ahora va en el hueco de
  abajo, entre los dos extremos del arco, por donde la aguja no pasa. En React y sin framework (es la misma hoja).
- `Terminal`: el foco del campo de órdenes se dibujaba como una caja de esquinas rectas alrededor de la fila del
  prompt, recortada por el radio de la terminal. Ahora el anillo rodea la terminal entera, separado como el de
  cualquier campo, y sigue su radio.

### Seguridad

- `Markdown` (y todo lo que lo usa: `Message`, `Artifact`, los widgets de IA): un título con miles de espacios
  bloqueaba la página. Con 3000 espacios, unos 25 segundos. La expresión del título tenía tres cuantificadores que se
  disputaban los mismos espacios. La fila separadora de una tabla y el resumen de `announce="summary"` (enlaces sin
  cerrar) tardaban en cuadrático. Las tres lecturas son ahora lineales y dan el mismo resultado.
- `NotificationCenter` (`href` de cada aviso y `viewAllHref`), `ActivityFeed`, `ProfileHeader` y `BarList`: un `href`
  con `javascript:` llegaba al enlace. Sin framework, o con React 18, se ejecutaba al pulsarlo. Ahora admiten una ruta
  de la aplicación, http(s), mailto o tel; con otro esquema el texto se pinta sin enlace.
- `DownloadTrigger href`, `data-z-download` con `data-href` y `downloadUrl()`: solo abren una ruta relativa, http(s),
  `blob:` o `data:`. Con `javascript:` no se sigue el enlace. `downloadUrl()` devuelve `false`, `DownloadTrigger`
  llama a `onError` y el modo sin framework no emite `z:download`. La descarga de `Artifact` pasa por el mismo camino
  y su nombre pierde los separadores de ruta.
- Editor visual: un parche de props, estilo o adaptativo con la clave `__proto__` (desde el editor, por el puente)
  cambiaba el prototipo del objeto. Lo que colgaba de él se leía como prop sin que la validación lo viera. Esa clave
  se descarta, y `withDefaults` ya no toma `constructor` como prop del bloque.
- Idiomas: `registerLocale` con un paquete que trae `__proto__` ya no cambia el prototipo de los textos mezclados.
- Avatares de `MemberList`, `KanbanBoard` y `Stories` sin framework: la fuente pasa por el filtro de imágenes del
  chat. El campo de fecha y hora escapa también `'` y `>` en la etiqueta que compone.
- `toHTML` de los árboles de la agenda (`core/vnode`, el que reexporta `agenda-view`): el nombre del icono y la clase
  de un hueco de calendario se escribían sin escapar, y se aceptaba cualquier nombre de atributo. Ahora se escapan y
  un nombre de atributo inválido se omite. Con datos válidos la salida es la misma.
- `signatureSvg`, el SVG de `SignaturePad` (`signatureValue().svg`) y `qrcodeSvg`: el color va escapado dentro del
  atributo. Un color con comillas ya no puede cerrar el atributo ni añadir elementos.
- `ThemeSwitch` y `Skeleton` sin framework funcionan con una CSP sin `unsafe-inline` en `style-src-attr`. Los píxeles
  del interruptor y los huesos de un patrón vacío se crean con sus variables por CSSOM y no con un atributo `style`
  en el marcado, que esa política descarta. Se ven igual: el marcado del contrato no cambia.

### Documentación

- Guía «Cómo montar el hilo de un ticket de soporte» (`docs/users/16-hilo-de-un-ticket.md`): `MessageList`,
  `Composer` con `sendOn="mod-enter"` y `ChatHeader` para un ticket, con avisos del sistema, adjuntos, envío fallido
  y reintento, carga de anteriores, accesibilidad y RTL, el mismo ejemplo en React y sin framework, y lo que las
  piezas no cubren (notas internas con estilo propio, lado por papel). Un caso de `tests/html` ejecuta el ejemplo
  sin framework de la guía.

## [0.5.3] - 2026-12-13

### Añadido

- `DataTable` sin framework: `dataTableFilters(el)` y `setDataTableFilters(el, { clave: texto })` leen y ponen los
  filtros desde fuera, para controles propios encima de la tabla. Como `filters` en React, un filtro se aplica también
  a una columna sin campo en la fila de filtros, o a una tabla sin esa fila. Emite `z:filterchange` si cambian.
- `DataTable`: un filtro puede ser una lista de valores, además de texto: `filters={{ status: ["active", "paused"] }}`
  deja las filas cuyo valor de `accessor` es uno de ellos. Sirve para conectar una `FilterBar` o un `Combobox`
  múltiple con la tabla. Sin framework, `setDataTableFilters` acepta lo mismo y compara el `data-value` de la celda
  (o su texto). El tipo de los filtros es un genérico (`DataTableFilters`): con solo texto, sigue siendo
  `Record<string, string>`.

### Corregido

- `Tabs` con `overflow="menu"` y `variant="underline"` mandaba al menú «Más» todas las pestañas menos la elegida,
  aunque cupieran. La pestaña baja 1 px sobre el borde de la tira, y el observador la contaba como recortada por ese
  píxel. Ahora solo cuenta si cabe de ancho. Igual en React y sin framework.
- Fuera de una página con un reset global de `box-sizing`, los controles con `inline-size: 100%` (`Input`,
  `Textarea`, `SearchInput`, `NumberInput`, `PasswordInput` y el campo de `Field`) medían su relleno y su borde de
  más: 326 px en una columna de 300. Ahora cada elemento de zuix (clase `z-*`) se mide con `box-sizing: border-box`,
  en la capa base y sin especificidad, como en las páginas donde se prueban. La aplicación ya no necesita el reset.
- `DataTable`: el rango («1–4 of 4»), los nombres de los filtros, de las casillas, del ancho y del movimiento de
  columnas, la exportación, el vacío, el detalle y los errores al editar salían siempre en inglés, aunque la tabla
  llevara `locale="es"` o hubiera un `LocaleProvider`. Ahora siguen el `locale` de la tabla o, sin él, el del
  proveedor, en los cinco idiomas, con plural en «2 seleccionadas». Una prop sigue mandando. Sin framework, el
  rango, el recuento y los errores al editar siguen el idioma de la página (`lang`).

## [0.5.2] - 2026-12-09

### Corregido

- `PasswordInput`: el nombre del botón de mostrar, su aviso y los textos del medidor salían siempre en inglés, aunque
  hubiera un `LocaleProvider` en español. Ahora salen en el idioma activo (en, es, pt, fr y de), y una prop sigue
  mandando sobre él. En el modo sin framework, el medidor toma el idioma de la página.

## [0.5.1] - 2026-12-01

### Corregido

- `formatColor(…, "oklch")` (y `ColorPicker` en ese formato): escribir un color, leerlo y volver a escribirlo podía
  cambiar el último decimal del croma cuando caía justo en el redondeo. Ahora se escriben los canales que, leídos,
  dan los mismos.
- `AudioPlayer`, `VoiceNote` y las notas de voz de `MessageList`: saltar al final con el audio en pausa (L, la
  flecha o Fin) lo devolvía al principio y emitía `ended`. El navegador también lanza `ended` en ese salto; ahora
  solo vuelve a 0 y avisa si el audio sonaba.
- `NodeListView`: los textos para lectores de las celdas (`.z-sr-only`, con posición absoluta) se salían de la tira
  que desplaza y ensanchaban el contenedor de fuera, que mostraba una barra horizontal. La tira es ahora su bloque
  contenedor.
- Ejemplos de `TableOfContents` y `BackToTop`: el artículo de prueba usa `z-prose` y se apila en estrecho (los títulos
  partían palabras en una columna de 112 px), y el panel desplaza entradas de verdad en lugar de un párrafo inflado.

## [0.5.0] - 2026-11-30

### Añadido

- `@zuccadev-labs/zuix-zui/adaptive` (y `@zuccadev-labs/zuix/zui/adaptive`): el núcleo de los layouts adaptativos, sin
  React ni DOM: clases de tamaño, fusión de los ajustes por clase, plantillas, orden de lectura y variables por clase.
  Lo usan `AdaptiveLayout` de zout y el conector del editor, que escribe el mismo marcado
  ([Layouts adaptativos](https://github.com/zuccadev-labs/zuix/blob/main/docs/users/13-layouts-adaptativos.md)).
- Idiomas: paquetes de textos para `en`, `es`, `pt` (de Brasil), `fr` y `de` que cubren todas las constantes
  `*_LABELS` (1029 claves), en `@zuccadev-labs/zuix-zui/locales/<id>`, uno por módulo para cargarlos bajo demanda (en
  el bundle de navegador, `zui.locale.<id>.js`). `LocaleProvider` y `useLocale` en React; `setLocale()` y el `lang`
  heredado en el modo DOM, que vuelve a pintar lo montado y escribe `lang` en `<html>`. Las `labels` por prop siguen
  mandando. Plurales con la sintaxis de ICU y `Intl.PluralRules`, listas con `Intl.ListFormat` (en inglés, la lista
  con comas de siempre) y `formatMessage`, `formatNumber`, `formatDate`, `formatList`, `localize`, `loadLocale` y
  `registerLocale` en la raíz y en `/dom/core`. Guía: [Idiomas](https://github.com/zuccadev-labs/zuix/blob/main/docs/users/14-idiomas.md).
- Material 3 Expressive, variantes opcionales: `Progress` y `CircularProgress` con `variant="wavy"`, `Button` (e
  `IconButton` y `CopyButton`) con `variant="tonal"`, `ButtonGroup` con `connected`, `Slider` con `origin="center"`
  (también `data-origin` sin React), `Field` con `labelPlacement="floating"` y `Modal` con `fullScreen`
  (`compact` o `always`). El FAB extendido escala el texto con la talla y el menú del FAB pasa a una columna de
  acciones sin panel que entran escalonadas, con el «+» que gira a cierre.
- Tarjetas de la 0.5 (apartado «Tarjetas» de la guía de zui):
  - `Card` con `surface` (`plain`, `elevated`, `glass`, `tinted`, `neon`, `metal`), `tone`, `glow`, `grain` y `as`;
    `CardHeader href` hace de la tarjeta entera un enlace (enlace extendido) con los demás controles por encima.
  - `CardMedia placement="bleed"` con fundido de legibilidad (`scrim`, `tint`): el texto claro llega a 4.5:1 sobre
    cualquier foto.
  - `Backdrop` con siete patrones generados por semilla (`stars`, `triangles`, `plus`, `pixels`, `contours`, `grain`,
    `halftone`), malla con semilla y `tone`. Motor en `core/pattern` (`patternSvg`, `patternUrl`, `patternVars`,
    `meshVars`, `seedOf`) y `setBackdropPattern` en `/dom/effects`. Lo animable son propiedades registradas
    (`--z-pattern-x`, `--z-pattern-y`, `--z-pattern-rotate`, `--z-pattern-scale`, `--z-pattern-k`).
  - Fondos animados: `Backdrop` con `motion` (`drift`, `parallax`, `breathe`, `twinkle`), lentos y solo con
    `transform` y `opacity`. `Wallpaper` nuevo: escena animada detrás de un cristal esmeralda (`glass="emerald"`,
    `clear` o `none`), para una tarjeta, una sección o, con `fixed`, la página entera.
  - Componentes nuevos: `FeatureCard`, `ProductCard`, `PricingCard`, `PricingTable`, `OfferCard`, `CardBanner`,
    `CategoryTile`, `StatGroup`, `RangeHistogram`, `BalanceCard`, `PaymentCard` y `ModelPicker`. `PricingTable`
    reparte los planes en filas parejas: una columna o la fila entera, nunca dos arriba y uno suelto debajo.
  - `UserCard` con las variantes `profile`, `neon` y `portrait` y las props `tone`, `status` y `action`; `StatTile`
    con `variant="elevated"`, `tone` y `layout="stacked"`; `Button` e `IconButton` con `variant="glass"`.
  - `PromptInput` con `quote`, `contexts`, `voice`, `halo` y zona de soltar con borde punteado; barra de grabación
    con rótulo y temporizador grande (también en `Composer`). `Suggestions` con `layout="list"`, `hints` y
    `onDismiss`. Las entradas de `Menu` aceptan `appearance: "switch"`, `badge`, `media` e `indicator: "end"`.
- Diagramas de infraestructura sobre `NodeCanvas`. Lo describe
  [Diagramas de infraestructura](https://github.com/zuccadev-labs/zuix/blob/main/docs/users/15-diagramas-de-infraestructura.md).
  - Aristas con estilo, todo opcional en `GraphEdge`: `weight` con escala configurable (`edgeScale`, por defecto
    `SPEED_SCALE`, de 10M a 100G e interpolación logarítmica), `width`, `dash` (`dashed`, `dotted`), `double`
    (troncal con núcleo), `color` (tono, token o color libre, con su flecha), `sourceLabel` y `targetLabel`, y
    `kind` para la leyenda.
  - Tipo de arista `orthogonal`: esquinas redondeadas, esquiva los nodos (formas sencillas y A* sobre la rejilla
    local) y reparte en carriles las que comparten tramo. Determinista; 600 aristas entre 300 nodos en unos
    330 ms. `routeOrthogonal` y la opción `routing`.
  - Nodos `cloud`, `folder` (pestaña de carpeta) y `text`, y zonas (`type: "zone"`) con borde discontinuo, etiqueta,
    nota y color. Puertos `anchor`: la arista sale del elemento que dibuja el cuerpo del nodo.
  - `FolderCard`, `PortPanel` (RJ45, SFP, QSFP y coaxial con estado, marcas de VLAN, destino y teclado),
    `StoragePool`, `DiagramLegend` (con `legendFromGraph`), `DeviceSummary`, `SpecList` y `Redact`.
  - `diagramFromInventory`, `validateInventory` e `INVENTORY_SCHEMA` (JSON Schema 2020-12): de un inventario JSON a
    un grafo colocado por niveles. `layeredLayout` acepta `minLayer`.
  - Exportar a SVG autocontenido y a PNG: `exportSVG`, `exportPNG` y `svgToPNG` para cualquier elemento, y
    `handle.exportSVG` y `handle.exportPNG` para el lienzo entero. `handle.sizes` da las medidas reales y la opción
    `cull={false}` pinta todo.
  - Enmascarado de datos sensibles: `setRedaction`, `useRedaction`, `isRedacted`, `redactText`; en el modo DOM,
    `[data-sensitive]`, `[data-z-redact-toggle]` y `applyRedaction`.
  - `styles/diagram.css` (en `styles.css`).
- Conector para editores visuales de páginas por bloques: `@zuccadev-labs/zuix-zui/editor` (sin React) y
  `@zuccadev-labs/zuix-zui/editor/react`. Lo describe
  [Conectar un editor visual](https://github.com/zuccadev-labs/zuix/blob/main/docs/users/12-conectar-un-editor.md).
  - Catálogo de bloques (`editor/catalog.json`, con `catalog.schema.json`), generado desde los manifiestos en
    `pnpm check`: los componentes de zui y los layouts de zout, más diez bloques propios de contenido (`Heading`,
    `Paragraph`, `Image`, `List`…). Props como JSON Schema 2020-12 con control sugerido y valor por defecto,
    huecos y reglas de anidado, presets sacados de los ejemplos, eventos, `behavior`, contenedores de maquetación,
    reglas de accesibilidad y tokens editables con su tipo y rango.
  - Documento de página (`document.schema.json`): `validateDocument` con códigos estables y rutas,
    `migrateDocument`, operaciones inmutables del árbol, `toHTML` y `toTrustedHTML` (el marcado de `html.json`, con
    URL filtradas por esquema), `renderToDOM` (hidrata con `/dom`), `toReact` y `fromHTML`.
  - Puente de lienzo para un iframe (`createCanvas`, `connectCanvas`): saludo con origen y emisor comprobados,
    mensajes por un `MessagePort`, versión de protocolo, selección y paso del puntero con capas fuera del
    documento, historial de deshacer, tema y tokens en vivo, puntos de anclaje y áreas para soltar.
  - Adaptativo: `adaptive` por clase de tamaño (`compact` a `xlarge`) en cada nodo, plantillas de áreas de
    `AdaptiveLayout`, variantes adaptativas de `AdaptiveTabs`, `AdaptiveTable` y `AdaptiveToolbar` (con alias), vista
    previa por clase y mover piezas de área arrastrando en el lienzo, medidas sobre las celdas reales de la rejilla.
    El marcado es el de `AdaptiveLayout` de zout.
  - Edición de marca (`createBrandEditor`): tokens con tipo y rango, variables CSS en vivo, el contraste con las
    mismas reglas que `pnpm tokens` y el archivo de marca validado con `brand.schema.json`.
- `styles/editor.css` (en `styles.css`): las capas de selección del lienzo (`.z-editor-overlay`).
- Gráficos nuevos sobre la misma pieza que `LineChart` (figure, leyenda, «View as table», resumen, tooltip por
  puntero y por teclado, `locale`, RTL, movimiento reducido y `/dom/charts`):
  - `ScatterChart`: dispersión con varias series (`seriesKey`) de forma propia, burbujas con el área proporcional a
    `sizeKey`, recta de regresión lineal por serie (`trend`) con pendiente y R² en el resumen, y cada punto
    enfocable: ←→ por la serie en orden de x, ↑↓ entre series.
  - `RadarChart`: ejes radiales, una serie por polígono translúcido, retícula poligonal o circular (`gridShape`) y
    escala con `yMin`, `yMax` y `yTicks`, escrita bajo el radar; cada eje es una cuña enfocable con los valores de
    todas las series.
  - `ComboChart`: barras y líneas en el mismo gráfico (`series[].type`) con eje secundario opcional
    (`series[].axis: "end"`, `y2Format`, `y2Min`, `y2Max`). Las líneas van por encima de las barras.
  - `HeatmapChart`: matriz de celdas en un `role="grid"` con flechas, Inicio/Fin, Ctrl+Inicio/Fin y Re Pág/Av
    Pág; escala secuencial de cinco niveles o divergente de cuatro por lado alrededor de `midpoint`, leyenda con el
    tramo de cada nivel, celdas sin dato con borde discontinuo y `showValues` (con colores forzados, siempre).
  - `BulletChart`: valor, objetivo y rangos cualitativos (`ranges`, `rangeLabels`) por fila, en horizontal o
    vertical, con escala común.
- `CategoryBar`: barra segmentada por categorías con marcador, rótulos acumulados, leyenda y tramos enfocables
  con tooltip (zona de 24 px de alto).
- `AnimatedNumber`: número que cuenta del valor anterior al nuevo con `Intl.NumberFormat`. El servidor pinta el
  valor final; el texto que cuenta está oculto a los lectores de pantalla y una copia con el final se anuncia una
  sola vez con `live`. Sin cuenta con `prefers-reduced-motion` o `animate={false}`. Va como `value` de `StatTile`.
- `MetricCard`: `animate` hace contar el valor numérico con `AnimatedNumber`. Sin la prop, nada cambia.
- `core/chart`: regresión lineal, radio de burbuja, punto más cercano, navegación de dispersión y de rejilla, puntos
  polares, niveles secuenciales y divergentes, tramos y cuenta de números, con pruebas de propiedades.
- Formularios (grupo `forms`), con lógica pura en `core/`, binding de React, comportamiento sin framework, campo
  nativo para `FormData`, `required` y `form.reset()`, y textos por `labels` en inglés por defecto:
  - `Cascader`: selección jerárquica por columnas (país › región › ciudad), patrón combobox con
    `aria-activedescendant`. Carga diferida con `loadChildren` para las opciones con `isLeaf: false` (indicador en la
    opción y `aria-busy` en la columna), búsqueda por la ruta completa sin acentos, `changeOnSelect`, selección
    múltiple con casillas en cascada y `showCheckedStrategy`. A 640 px o menos, una columna cada vez con «Back».
  - `TreeSelect`: select con un árbol en su panel (`aria-haspopup="tree"`). Selección única o casillas con estado
    mixto (las de `core/tree`, las mismas que `Tree`), búsqueda que expande lo que coincide, piezas con `maxChips` y
    estrategia de valor `all`, `parent` o `child`.
  - `MaskedInput`: presets `phone`, `card` (15 o 16 cifras según el prefijo), `date`, `time`, `plate` y `postal`,
    patrones con `9`, `a`, `*` y escapes, funciones y ranuras propias. El cursor no salta al teclear, pegar o borrar
    en medio (`beforeinput`); la composición de un IME y el autocompletado se reformatean al terminar. Crudo y
    formateado en `onValueChange`; el formato va encima del campo y se anuncia con `aria-describedby`.
  - `DateTimeRangePicker`: calendario de rango, hora de inicio y de fin, zona horaria opcional y preajustes; con
    zona, el formulario recibe cada extremo con desfase y zona (RFC 9557, lo que lee `Temporal.ZonedDateTime.from`).
  - `TimeRangePicker`: dos `TimePicker` que comprueban que el fin sea posterior al inicio o, con `allowOvernight`,
    que cruce la medianoche, con indicador, duración y `minDuration`/`maxDuration`.
  - `QuarterPicker`: trimestres `YYYY-Qn` en una rejilla de 2 × 2 con el patrón de `MonthPicker` y `YearPicker`.
- `@zuccadev-labs/zuix-zui/dom/forms`: familia nueva con Cascader, TreeSelect y MaskedInput (`setMask`,
  `setMaskedValue`). `/dom/dates` suma TimeRangePicker, DateTimeRangePicker y QuarterPicker (`setTimeRangeValue`,
  `setDateTimeRangeValue`).
- Ventana virtual en un solo núcleo (`core/virtual`, `core/virtual-runtime`, `core/virtual-widget`) que comparten el
  binding de React y el modo DOM: alto fijo o medido, margen de filas, desplazamiento a un índice, la entrada con el
  foco siempre en el documento y la posición para los lectores (`aria-setsize`/`aria-posinset`,
  `aria-rowcount`/`aria-rowindex`). `MessageList` y la lista de `EventCalendar` pasan a él sin cambiar su API. Se
  activa sola a partir de un umbral, o con `virtualize`, en `DataTable`, `Select`, `Combobox`, `Listbox`,
  `CommandPalette`, `Command`, `Tree`, `ConversationList`, `MemberList` y `TransferList`. Ctrl+F solo encuentra lo
  pintado; las listas del servidor en el modo DOM usan `content-visibility` y no pierden la búsqueda.
- `DataTable` como rejilla (patrón APG «data grid», `grid`): teclado por celdas con una parada de Tab; edición en
  línea por celda o por fila (`editable`, `editor`, `options`, `required`, `min`, `max`, `pattern`, `validate`,
  `editMode`, `onCellEdit`, `onRowEdit`) con Intro y Tab para confirmar y Escape para cancelar; columnas fijadas al
  final (`pinned: "end"`); agrupación con agregados (`groupBy`, `aggregate`, `formatAggregate`, `groupLabel`); datos
  en árbol (`getRowChildren`, `expandedRows`); fila de detalle (`renderDetail`, `expandedDetails`); reordenar
  columnas con puntero y teclado (`reorderable`, `columnOrder`); rango con Mayús también desde el teclado; y
  `locale`/`dateFormat` para las celdas `Date`. 10 000 filas con unas 20 en el documento. El modo DOM tiene lo mismo
  (`z:celledit`, `z:rowedit`, `z:expandchange`, `z:detailchange`, `z:columnorder`, `setDataTableExpanded`,
  `setDataTableDetail`).
- Opciones del servidor en `Select`, `Combobox` y `Listbox` (`loadOptions(query, { signal, page })`, `debounce`,
  `minQueryLength`, `errorText`, `retryLabel`, `loadingMoreText`): antirrebote, cancelación con `AbortController`,
  estados de carga, vacío y error con reintento, y páginas al llegar al final. `Select` con `searchable` filtra dentro
  de la lista y conserva el título de los grupos. Modo DOM: `setComboboxLoader`, `clearComboboxLoader`,
  `setSelectLoader`, `setListboxLoader` y `data-searchable`.
- `Tree`: mover nodos con el puntero y con el teclado (Ctrl/⌘+X, ↑/↓, Intro, Escape), anunciado (`draggable`,
  `onMove(drop, nodes)`, `canDrop`, `dragLabels`), carga diferida de ramas (`hasChildren`, `loadChildren`,
  `loadErrorLabel`) y ventana virtual en plano. `moveNode` y `TREE_DRAG_LABELS` en la raíz. Modo DOM:
  `data-draggable`, `z:move` cancelable, `moveTreeItem`, `setTreeLoader`.
- `Tabs`: `overflow="menu"` lleva las pestañas que no caben a un menú «Más» (`moreLabel`); con `scroll`, la pestaña
  elegida se lleva a la vista dentro de la tira. Modo DOM: `data-overflow="menu"` en la tira.
- `wantsVirtual` y `virtualWindow` en la raíz.
- Piezas de página: `TableOfContents` (scrollspy con IntersectionObserver, niveles, `aria-current`, desplazamiento
  suave que respeta el movimiento reducido, foco en la sección y modo compacto), `BackToTop` (aparece al pasar un
  umbral, `sticky` o `fixed`, y deja el foco al principio), `Affix` (`position: sticky` con `data-stuck`),
  `TopProgress` con el controlador `topProgress` (`start`, `set`, `inc`, `done`, `reset`) y `createProgress`,
  `DataView` (lista o rejilla con conmutador y `persistKey`) y `OverflowList` (lo que no cabe, a un menú «+N»).
- `Mentions`: menciones con `@` y `#` sobre cualquier Textarea o Input, con la lista anclada al cursor, patrón
  combobox y carga asíncrona (la de Combobox y Listbox).
- `SearchView` (búsqueda de Material 3 que crece desde la barra: pantalla completa en estrecho, acoplada en ancho) y
  `Popconfirm` (confirmación en línea sobre Popover, con espera si `onConfirm` devuelve una promesa).
- `ChatSearch`: buscar en una conversación con contador, anterior y siguiente, y resaltado con la CSS Custom
  Highlight API sin tocar el marcado de la lista. `findMatches` en la raíz y en `/dom/chat`.
- IA: `WebPreview` (iframe con `sandbox`, barra de dirección http/https, historial propio, anchos de dispositivo,
  compatible con CSP estricta), `Checkpoint` (punto de restauración), `VoiceInput` (grabar con MediaRecorder: nivel,
  tiempo sin pausas, pausar, cancelar y enviar; degrada sin MediaRecorder o sin permiso) y `StackTrace` (pilas de V8,
  Firefox y Safari con los marcos de terceros plegados y copiar). `parseStack`, `groupFrames`, `stackText` y
  `normalizeUrl` en la raíz.
- Medios: `AudioPlayer` (saltos, velocidad, teclas K, J y L) y `Waveform` (onda como deslizador, precalculada o
  calculada con Web Audio), sobre la onda y el control del `<audio>` de `VoiceNote`.
- Dashboard: `Widget`, marco de pieza de `DashboardGrid` con menú y estados de carga, vacío y error con reintento.
- `@zuccadev-labs/zuix-zui/dom/page`: familia sin framework de TableOfContents, BackToTop, Affix, TopProgress,
  DataView, OverflowList, SearchView y Popconfirm (`pageModule`, `topProgress`, `setSearchViewOpen`, `goToSection`).
  ChatSearch entra en `/dom/chat`; WebPreview, VoiceInput y StackTrace en `/dom/ai`; AudioPlayer y Waveform en
  `/dom/media`; Mentions en `/dom/forms` (`setMentionsLoader`, `setMentionsItems`).

### Cambiado

- `ChartLabels` suma los textos de los tipos nuevos (`keyboardScatter`, `keyboardGrid`, `scatterPoint`, `trend`,
  `trendSummary`, `cell`, `scale`, `actual`, `target`, `bullet`, `inRange`, `band`, `radarScale`). Los existentes no cambian.
- Las piezas comunes de los gráficos (cabecera, leyenda, tabla, ejes) pasan de `core/chart-widget` a
  `core/chart-parts`; `core/chart-widget` sigue exportando los mismos tipos.
- `BarChart` con eje de tiempo alterna los rótulos de seis o más meses en un contenedor estrecho, como `LineChart`.
- En el modo sin framework, Select, Combobox, TagsInput, Tree y Calendar dejan en paz el marcado de otra pieza que
  comparte sus clases: un `.z-select` o `.z-combobox` con `data-picker`, las piezas de un campo que no es `.z-tags` y
  un árbol o un calendario con `data-widget`.
- `options` pasa a opcional en `Select`, `Combobox` y `Listbox` (con `loadOptions` no hace falta).
- Las celdas `Date` de `DataTable` se escriben con `Intl.DateTimeFormat` y `dateStyle: "medium"` (antes,
  `toLocaleDateString()`), con el idioma de `locale` si se da.
- `Select`: las opciones llevan id y la activa se marca con `data-highlighted` desde el estado.
- Las constantes de textos que vivían en componentes (`MetricCard`, `ActivityFeed`, `SettingRow`, `AccountMenu`,
  `Lightbox`, `Stories`, `Carousel`) pasan a `src/core` para entrar en los paquetes de idioma. Sus tipos se siguen
  exportando desde el mismo sitio.

### Corregido

- Entradas hostiles en tiempo lineal: `parseStack`/`parseFrame` (StackTrace), `fromHTML` del conector de editores
  (muchos `<!--` sin cerrar) y `parseRate` de los diagramas tenían expresiones con retroceso cuadrático. El editor de
  marca rechaza `__proto__`, `constructor` y `prototype` como nombre de token y cualquier tema que no sea `dark` o
  `light`, y `Mentions` ya no usa `Math.random`
  para el id de su lista.
- `DataTable` ya no busca cada fila con `rows.indexOf` (con 10 000 filas eran 10⁸ comparaciones) y la selección
  ordena con un conjunto.
- `DataTable` sin framework con ventana virtual: en WebKit, montar 10 000 filas tardaba unos 3 s porque las filas
  salían del cuerpo de la tabla mientras seguía en el documento. Ahora salen con el cuerpo fuera y vuelve a su sitio:
  unos 300 ms.
- En el modo DOM, recolocar un nodo con clave al volver a pintar una pieza ya no le quita el foco.
- `Calendar` sin framework: al subir a la vista de meses o de años, el foco iba al mes de hoy y no al que se estaba
  viendo (con un `data-month` distinto del mes actual). Ahora hace lo mismo que el binding de React.
- La prueba del submenú de Menu en `test:html` («abrió sin retardo») fallaba con la página cargada: comprobaba desde
  fuera que el submenú aún no estaba abierto y la ida y vuelta al navegador pasaba de los 100 ms del retardo. Ahora
  mide en la página el tiempo entre la entrada del puntero y la apertura. El menú no cambia.

### Corregido (RTL)

- La hora de un mensaje tapaba el texto cuando el texto iba en la dirección contraria a la de la página: ahora va
  al final del texto.
- La entrada y salida de `ToolCall` se escribían de derecha a izquierda en RTL: son código y van en LTR.
- Responder, reenviar, deshacer, rehacer, entrar y salir no se reflejaban en RTL (menú de cuenta, mensajes,
  `NodeControls`, firma).
- Un `Node` suelto en una página RTL perdía sus puertos dentro de la caja.

## [0.4.0] - 2026-11-23

### Añadido

- React 18: el binding funciona con React 18.2 o posterior además de con React 19. Los peers pasan a
  `^18.2.0 || ^19.0.0`. Los componentes que aceptan `ref` la siguen recibiendo como prop; en React 18 van envueltos
  en `forwardRef` por dentro (son objetos, no funciones). `inert` se escribe como `inert=""`, `popovertarget` en
  minúsculas, la ref del hijo de un `trigger` o `asChild` se lee de `element.ref` y la fusión de refs no devuelve una
  limpieza, que React 18 no admite. `EventCalendar`, `FileUpload`, `Carousel` y los widgets de agenda usan
  `useEffect` en el servidor, donde React 18 avisa de cada `useLayoutEffect`. `DateTimePicker` (y `DatePicker` con
  `input`) reinicia el borrador al abrir durante el render: con React 18 el calendario se abría enfocando el día de
  la apertura anterior. Con React 19 nada cambia.
- Sin Popover API, el binding de React ya no lanza: `Popup` (las capas de Popover, Menu, Select, Tooltip…), `Toast`
  y los avisos de la agenda abren con la comprobación de `core/popover`, como el modo sin framework. Con
  `@oddbird/popover-polyfill` se abren por él y se reconocen abiertos por su clase `:popover-open`.
- Modo compat: `styles.compat.css` (`dist/zui.compat.css`), la hoja de componentes para Chromium 109, Firefox 115
  y Safari 15.4, generada con lightningcss: sin `@layer` (aplanado en el orden de las capas), sin `color-mix()` (lee
  los colores de `tokens.compat.css`), sin anidado ni `:dir()`, con la clase `.\:popover-open` de
  `@oddbird/popover-polyfill` y anillos de foco con `:focus-within` donde falta `:has()`. Límites en
  [Compatibilidad](https://github.com/zuccadev-labs/zuix/blob/main/docs/users/10-compatibilidad.md#modo-compat).
- Resúmenes y precios (grupo `data`, solo marcado: se renderizan en un Server Component):
  - `SummaryList`: lista clave–valor (`<dl>`) con los valores alineados al final en cifras tabulares, pista bajo la
    etiqueta, tonos, separadores y fila de total destacada.
  - `PriceBreakdown`: desglose sobre `SummaryList` con `Intl.NumberFormat` (`currency`, `locale`); descuentos y
    créditos restan siempre y se escriben con signo, impuestos por importe o por porcentaje de la base, subtotal
    opcional. Las sumas van en unidades menores enteras: el total es la suma exacta de las filas que se leen, también
    en monedas sin decimales (JPY) o con tres (KWD).
  - `PriceTag`: precio con moneda, anterior tachado delante del actual con prefijo para lectores («Previous price:»)
    y unidad («/ night»).
  - `formatMoney`, `summarizePrice` y `currencyDigits` en la raíz y en `/dom/data`.
- Opiniones (grupo `data`):
  - `ReviewSummary`: media, estrellas de solo lectura, número de valoraciones y una barra por estrella. Cada barra
    se lee entera en texto («5 stars: 873 reviews, 68%») y los porcentajes se reparten por el mayor resto, así que
    siempre suman 100. Nota y barras lado a lado o apiladas según el ancho de su hueco (consulta de contenedor).
  - `ReviewCard`: autor con `Persona`, valoración, fecha en `<time>`, título, fotos (botones con nombre propio con
    `onPhotoSelect`) y respuesta del propietario. El texto largo se pliega en un espacio cerca de `collapseAt`; lo
    plegado lleva `hidden="until-found"`, así que Buscar en la página lo encuentra y lo abre. En `/dom/data`,
    «Read more» y `beforematch` sin React, `setReviewExpanded`, `z:change { open }` y `z:photoselect { index }`.
- Iconos en el árbol compartido de las piezas (`core/vnode`): variante `solid`.
- Avisos (grupo `feedback`):
  - `NotificationCenter`: campana con el número de no leídos en su nombre («Notifications, 3 unread») y un panel en
    `popover` automático con los avisos agrupados por día civil en la zona de quien mira («Today», «Yesterday»,
    fecha), leídos y no leídos (prefijo oculto «Unread:» además del fondo), acciones propias por aviso, marcar como
    leído o no leído con nombre propio, «Mark all as read», estado vacío y enlace «View all». Un aviso nuevo sin leer
    se anuncia una vez por el anunciador central, también con el panel cerrado (`silent` lo apaga). En `/dom/data`:
    `.z-notification-center` con los avisos en `data-props`, `z:readchange`, `z:readall`, `z:action` y
    `z:openchange`; `badgeText`, `groupByDay` y `unreadCount`.
  - `NotificationBadge`: contador con tope («99+») o punto, suelto o pegado a la esquina de otro elemento; la cifra
    va oculta y se lee el texto entero («12 unread»). No añado un `AlertBell`: sería otro nombre para la misma campana.
- `FilterBar` (grupo `data`): chips de interruptor (`aria-pressed`) y de menú (popover con casillas o botones de opción
  nativos; el chip dice la opción elegida o cuántas) en una fila que desplaza en horizontal con el borde difuminado
  solo del lado con chips ocultos. «Clear» aparece con algún filtro activo y deja el foco en el primer chip; el número
  de activos va en la descripción del grupo y se anuncia al cambiar. Valor controlado o libre; en `/dom/data`,
  `.z-filter-bar` con `data-props`, `z:change { value, id }`, `toggleFilter`, `toggleOption`, `activeCount` y `chipText`.
- `FileUpload`: `layout="grid"`, rejilla de miniaturas grandes para fotos (en un lienzo, sin URL de objeto, como la
  lista), con `sortable` (arrastrar el asa o, con el teclado, Espacio coge, flechas mueven por la rejilla también
  arriba y abajo y en RTL, Espacio suelta y Escape cancela; cada posición se anuncia una vez), `cover` (la primera es
  la portada y las demás llevan «Make … the cover»), quitar y progreso por foto. `onReorder` y `onCoverChange`; textos
  en `reorderLabels`. Las casillas se mueven, no se rehacen: el foco y la miniatura se conservan. Con la lista o la
  rejilla dentro, el campo se nombra solo con su texto principal (`aria-labelledby`). En el modo DOM: `data-layout`,
  `data-sortable`, `data-cover`, `data-reorder-labels`, `z:reorder`, `z:cover` y `reorderUpload`; en rejilla con
  `multiple`, lo elegido se suma a lo que ya había.
- Modo DOM: un icono que el registro del módulo no tiene (el de un aviso de la aplicación) se pinta con `<z-icon>`,
  que lo dibuja con el set que haya cargado la página, en vez de quedar en blanco.
- `ChatHeader`: `moreActions` (`ChatHeaderAction[]`) y `moreLabel`. Las acciones secundarias son botones de icono en
  una cabecera ancha y pasan a un menú «Más» en una de 420 px o menos: con tres iconos el nombre quedaba en «An…».
- Familia de chat y mensajería (grupo `chat`; contrato HTML, `/dom/chat` y binding de React sobre el mismo árbol de
  `core/vnode`):
  - `MessageList`: grupos por autor y tiempo con la cola en la última burbuja, separadores de día en su propia franja (encabezados
    reales) y el día flotante mientras se desplaza, sin tapar mensajes, marca de no leídos, indicador de escritura, historial hacia arriba sin saltos (se conserva el mensaje que
    tenías delante), «ir al final» con los nuevos contados y ventana virtual con altos medidos a partir de 150 filas.
    Una sola parada de Tab con ↑/↓, Inicio/Fin y RePág/AvPág; Intro lleva a la barra de acciones del mensaje
    (reaccionar, responder, reenviar, copiar, editar, borrar) y R responde. Los mensajes nuevos de otros se anuncian
    por el anunciador central, cortos y agrupados; las reacciones responden al instante.
  - `MessageBubble`: el mismo marcado suelto, con cita, reenviado, editado, borrado, fallido con reintentar, emojis
    grandes, y adjuntos: álbum de imágenes, archivo con tamaño y progreso, nota de voz con onda, ubicación (imagen de la
    aplicación o un plano decorativo, sin mapas de terceros) y vista previa de enlace. Los enlaces del texto solo salen
    con destino http, https o mailto (`core/linkify`, con el analizador de URL).
  - `Composer`: crece con el texto, Intro envía y Mayús+Intro salta de línea sin enviar durante la composición de un
    IME, adjuntos (elegir, pegar o soltar), emojis, menciones con `@` como combobox (`core/mentions`, tokens `<@id>`),
    respondiendo/editando y notas de voz con MediaRecorder cuando existe (pulsar para grabar y para enviar, Cancelar).
  - `ConversationList` (presencia, último mensaje o quién escribe o el borrador, hora corta, no leídos y menciones,
    silenciado, fijado, búsqueda y filtros), `ChatHeader`, `EmojiPicker` (conjunto propio de unos 120 emojis con
    nombres CLDR, recientes, tono de piel y carga a demanda de otro conjunto; la fila que queda a medias abajo se
    difumina), `VoiceNote`, `Reactions`,
    `TypingIndicator`, `DeliveryStatus` (leído con otro texto y otro trazo, no solo color), `ThreadSummary`, `CallCard`
    (entrante con aviso asertivo, saliente y en curso) y `PinnedBar`.
  - `core/`: `chat-group`, `chat-anchor`, `delivery`, `linkify`, `mentions`, `waveform`, `emoji-data` y `chat-tree`.
- Familia de IA, chatbots y agentes (grupo `ai`; `/dom/ai`):
  - `AssistantMessage`: partes en orden (texto en streaming con cursor, razonamiento, herramientas, aprobaciones,
    fuentes con citas en línea y artefactos), `aria-busy` mientras llega y un solo anuncio al terminar; acciones
    (copiar, regenerar, valorar) y ramas «‹ 2 / 3 ›».
  - `Markdown`: Markdown mínimo propio (`core/markdown-lite`) que construye nodos, nunca marcado: párrafos,
    encabezados, listas anidadas y de tareas, citas, tablas, énfasis, enlaces http(s), citas `[n]` y código con el
    `CodeViewer`. Mientras llega, `core/stream-text` cierra a título provisional el código y el énfasis abiertos.
  - `PromptInput` (la forma de prompt de Composer: modelo, herramientas, uso de contexto y enviar ↔ parar), `Reasoning`,
    `ToolCall`, `ApprovalCard` (con riesgo alto, aprobar pide confirmar), `AgentPlan`, `Sources`, `Citation`,
    `Suggestions`, `Artifact` (vista previa en un iframe aislado sin scripts, código, versiones, copiar y descargar),
    `BranchPicker`, `AgentStatus` y `UsageMeter`.
  - `core/`: `agent-state` (transiciones y qué se anuncia), `branches` (árbol de la conversación y rama activa),
    `usage` y `stream-text`.
- Dashboard y tableros (grupo `dashboard`, entrada `/dom/dashboard`):
  - `MetricCard`: etiqueta, valor, variación frente al periodo anterior con su sentido (`positive="down"` para lo
    que es bueno que baje), minigráfico, meta con ritmo, nota y acciones; estados `loading` (huesos con
    `aria-busy`), `empty` y `error`; enlace que cubre la tarjeta. `MetricGroup` reúne varias en una fila de KPI.
  - `DeltaBadge`: flecha, magnitud y una frase para el lector («up 12.4%, better than last month»).
  - `Gauge`: semicírculo, 240° o anillo con zonas (cada una con nombre y trazo propio) y aguja opcional; es un
    `role="meter"` con la zona en `aria-valuetext`.
  - `ProgressGoal`: avance hacia una meta con la marca del ritmo esperado (delante, en ritmo, detrás, conseguido).
  - `BarList`, `FunnelChart` (conversión frente a la etapa anterior y la total) y `Leaderboard` (rangos con empates).
  - `Tracker`: tira de estados por día con la disponibilidad calculada, una sola parada de tabulación y la etiqueta
    del día activo.
  - `ActivityFeed`: actividad agrupada por día en la zona de la persona, hora relativa con la absoluta en `<time>`.
  - `DashboardGrid` y `DashboardGridItem`: rejilla de 12 columnas que se mueve y se redimensiona con el puntero y
    con el teclado (Espacio coge, flechas mueven, Mayús + flechas redimensionan, Intro suelta, Escape cancela), con
    anuncios en la región central, el orden del DOM igual al de lectura y `onLayoutChange` para guardar la
    disposición. En un contenedor estrecho se apila. Sin `/dom`: `z:layoutchange`, `getDashboardLayout` y
    `setDashboardLayout`.
  - `KanbanBoard`: columnas con contador y límite de trabajo en curso, tarjetas que se arrastran con el puntero o
    se mueven con el teclado, `onMove`, `onOpen` y `onAdd` (en `/dom`, `z:move`, `z:open` y `z:add`).
  - Lógica en `core/`: `metric`, `gauge`, `funnel`, `tracker`, `grid-layout` (colocación, colisiones, compactación
    y serialización), `kanban`, `activity` e `initials`. Se exportan `computeDelta`, `computePace`,
    `normalizeLayout`, `moveGridItem`, `resizeGridItem`, `serializeLayout`, `parseLayout`, `moveCard` y más.
- Usuarios y perfiles (grupo `people`, entrada `/dom/people`): `Persona`, `PresenceBadge` (seis estados, cada uno
  con su forma y su texto, y «visto hace…»), `UserCard`, `ProfileHeader`, `MemberList` (búsqueda que anuncia los
  resultados, grupos por rol o presencia, rol en un selector nativo, quitar e invitar), `AccountMenu` (cuentas, tema
  y salir sobre `Menu`), `ProfileEditor` (validación al salir de cada campo y al guardar, contador de la biografía,
  foto; en `/dom`, `z:submit`) y `SettingsSection` con `SettingRow` (etiqueta unida al control y estado de guardado).
  Lógica en `core/user-presence`, `core/members` y `core/profile`.
- `Fab` (tres tamaños, extendido y plegable, fijo en una esquina), `FabMenu` y `SplitButton`, de Material 3.
- `ImageList` (`standard`, `quilted`, `woven`, `masonry`) y `Masonry` (carriles nativos donde existen, columnas CSS
  donde no).
- Familia de nodos (grupo `nodes`, entrada `/dom/nodes`), sin bibliotecas de terceros:
  - `NodeCanvas`: lienzo con zoom (Ctrl/⌘ + rueda o pellizco), desplazamiento (rueda, arrastre del fondo, Espacio +
    arrastre, flechas), fondo de puntos o rejilla que sigue la vista, imán a la cuadrícula, caja de selección con
    Mayús, arrastrar y redimensionar nodos, conectar arrastrando desde un puerto, con dos clics o con el teclado,
    reconectar arrastrando el extremo de una arista, borrar, copiar/cortar/pegar (también con el portapapeles del
    sistema como JSON), duplicar, agrupar y desagrupar, deshacer/rehacer y disposición automática por capas. Modelo
    `{ nodes, edges }` serializable, controlado o no, con `onNodesChange`, `onEdgesChange`, `onChange` y `onConnect`.
    Solo pinta los nodos y aristas que se ven. Al montar encuadra el grafo sin bajar del 80 % (el texto de los nodos
    se lee); si a ese zoom no cabe, empieza por su principio y el resto se ve desplazando o con el botón de encuadrar.
  - `Node`, `NodeGroup` y `NodePort`: nodo con cabecera (icono, título, estado), cuerpo libre, estados seleccionado,
    ejecutando, correcto y error, y puertos de entrada y salida con tipo y límite de conexiones.
  - Aristas recta, bézier, escalonada y escalonada suave, con flecha, etiqueta, tono y trazo animado (quieto con
    movimiento reducido y pausado fuera de pantalla).
  - `NodeMinimap`, `NodeControls` (una Toolbar) y `NodeListView` (tablas de nodos y conexiones con las mismas
    acciones; en estrecho, el borde con columnas ocultas se difumina).
  - El lienzo ocupa el ancho de su contenedor: todo lo que lleva dentro va posicionado y, en una fila flex centrada,
    se quedaba en los 2 px del borde.
  - Teclado: una parada de Tab con foco itinerante, flechas al nodo más cercano en esa dirección, Intro y Escape para
    entrar y salir de un nodo, Alt + flechas para moverlo, `]` y `[` para seguir conexiones (con varias, un menú para
    elegir), conectar eligiendo origen y destino, Supr, Ctrl+Z/Y/A/C/X/V/D/G. Descripción textual del grafo y de cada
    nodo, y anuncios en el anunciador central.
  - `core/`: `viewport`, `edge-path`, `graph`, `graph-edit`, `ports`, `undo`, `layout-layers`, `minimap`, `node-view`
    y la caja de selección en `selection` (`boxSelection`), con pruebas de propiedades de geometría e historial.
- `TransferList` (grupo `forms`): disponibles y elegidos con casillas, búsqueda opcional, mover lo marcado o todo lo
  visible, Intro y doble clic para mover, rango con Mayús y anuncio de lo movido. En `/dom/data`, `.z-transfer` con los
  elementos en `data-props` y `z:change`. Lógica pura en `core/transfer`.
- `DataTable`, funciones de tabla de datos avanzada: filtro por columna (`filterable`, `filters`, `onFiltersChange`), ancho
  ajustable con puntero o flechas (`resizable`, `onColumnResize`), columnas fijadas al inicio (`pinned: "start"`) y
  exportar a CSV (`exportable`, `dataTableCSV`), con los textos que empiezan por `=`, `+`, `-` o `@` neutralizados. En
  `/dom/data`, lo mismo sobre el marcado (`tr.z-table__filters`, `.z-table__resize`, `th[data-pinned]`,
  `.z-datatable__export`), con `z:filterchange`, `z:columnresize` y `dataTableCSVFromDom`.
- `Chip` con `avatar`: ficha de persona («input chip» de Material 3) con un avatar delante del texto.
- `core/announcer`: una región viva educada y una asertiva por documento (o por diálogo modal abierto), con retraso
  corto, vaciado previo y espera mientras la persona escribe. En una ráfaga solo se lee el último anuncio y no habla
  nada que esté en un árbol `inert`. En `/dom`, `announce(texto, { politeness, source })`. `announceIn` de los widgets y
  la región de la agenda usan ya la misma cola.
- `Carousel` con dos ejes:
  - `layout`: `strip`, los de Material 3 (`multi-browse`, `hero` y `hero-center` con máscaras por keylines,
    `uncontained`, `fullscreen`) y `stack` (mazo que se descarta deslizando).
  - `effect`: además de `lens` y `none`, `prism` (coverflow de cristal con profundidad, la variante de marca),
    `coverflow`, `fade` (con `kenBurns`), `parallax` (capas `[data-parallax-layer]`) y `wheel` (cilindro vertical).
  - Los efectos se pintan desde `--z-slide-progress`, que anima el navegador con animaciones ligadas al
    desplazamiento (`view()`) o escribe el motor donde no existen. Con `prefers-reduced-motion` todo queda plano.
  - `indicators="progress"` (el punto actual se alarga y se llena durante el intervalo), `slidesPerMove`,
    `slidesPerPage="auto"`, `autoHeight`, `depth` y `peek`. En `/dom`, los mismos como `data-*`.
- `Stories` (historias por persona con barras de progreso, toque para avanzar o retroceder, pulsación larga para
  pausar; empieza en pausa con movimiento reducido), `Lightbox` (visor a pantalla completa sobre `<dialog>` con zoom y
  encuadre, `core/zoom`; al abrir, el foco empieza en «Acercar», o en «Cerrar» sin zoom, también en Safari) y `Gallery` (carrusel con miniaturas sincronizadas y botón de pantalla completa). En `/dom`:
  `[data-z-stories]`, `dialog[data-z-lightbox]` con `openLightbox(dialog, índice)` y `[data-z-gallery]`.
- `Skeleton` por patrón: `pattern` (`card`, `list`, `table`, `profile`, `chat`, `chart`, `article`, `calendar`, también
  como `Skeleton.Card`, `Skeleton.List`…), `loading` para envolver el contenido real y `SkeletonGroup` (contenedor con
  `aria-busy` y un solo brillo sincronizado). Los anchos salen de una semilla: servidor y cliente pintan lo mismo. En
  `/dom`, un `.z-skeleton-pattern[data-pattern]` vacío se expande solo.
- Familia de tiempo y hora (grupo `time`; contrato HTML, modo sin framework y binding de React sobre un solo árbol
  de `core/vnode`):
  - `Clock`: reloj digital con 12 o 24 h según el locale (o `hourCycle`), segundos, fecha y nombre de la zona
    opcionales, zona IANA y separadores que laten.
  - `AnalogClock`: esfera en SVG con marcas de horas o de minutos, números (cuartos o todos), segundero a saltos o
    continuo y tres tamaños. Es una imagen con nombre («10:42, Madrid») que cambia una vez por minuto.
  - `WorldClock`: varias zonas en lista o rejilla, con diferencia frente a una zona de referencia («+6 h»), día
    distinto («Tomorrow»), día o noche y, con `removable`, botón para quitar cada ciudad (`onRemove`, `z:remove`).
    Cada ciudad se lee como una frase completa.
  - `Countdown`: cuenta atrás hasta un instante, en cajas, en línea o con cifras que giran. `role="timer"` sin
    región viva; los hitos (cada hora, cada cuarto en la última hora, cada minuto en los últimos cinco, o
    `announceEvery`) y el final van a una región `status` aparte, nunca cada segundo. `onComplete` y `z:complete`.
  - `DurationField`: duración por segmentos (horas, minutos, segundos) con `spinbutton` por unidad, paso, tope,
    preajustes y pegado de «1:30», «90m» o «PT1H30M». Valor ISO 8601 (`onValueChange`, `z:change`).
  - `TimeZoneSelect`: Combobox de zonas IANA agrupadas por región o desfase, con desfase y hora en cada opción;
    se busca por ciudad, identificador o desfase. En el modo DOM, `data-z-tz-select` sobre un Combobox.
  - `FormatDuration` (grupo `content`): duración legible con `Intl.DurationFormat` en `long`, `short`, `narrow` o
    `digital`, con respaldo donde falte, en un `<time datetime="PT…">`.
- Un único temporizador compartido para todos los relojes (`core/ticker`): se programa al siguiente borde de segundo
  o de minuto, se para con la pestaña oculta y para cada pieza fuera de pantalla, y la pone al día al volver.
- `core/duration`, `core/clock`, `core/countdown` y `core/timezones`, con pruebas (también de propiedades con
  fast-check). Desde la raíz: `formatDuration`, `parseISODuration`, `toISODuration`, `durationToMs`,
  `listTimeZones`, `zoneOptions`, `groupZones` y `offsetText`.
- Familia de terminal y código (grupo `terminal`; mismo modelo de un solo árbol):
  - `Terminal`: prompt, historial con ↑/↓ (conserva lo que se estaba escribiendo), autocompletado con Tab solo si
    hay `onComplete` (si no, Tab sale), Ctrl+L, Ctrl+C (interrumpe sin selección; con selección, copia), salida en
    streaming con colores ANSI de 16, 256 y 24 bits, negrita, subrayado, enlaces OSC 8 (solo http y https), retorno
    de carro y borrado de línea, límite de líneas y copiar. `onCommand` devuelve texto, un código de salida, una
    promesa o un iterable asíncrono; la `ref` (`TerminalHandle`) escribe desde fuera. La salida es `role="log"` sin
    anunciar cada línea; se anuncia el final de cada orden.
  - `LogConsole`: hora, nivel, origen y mensaje; filtros por nivel con contadores, búsqueda con `<mark>`, seguir el
    final, copiar y descargar. Pinta por ventana (`core/virtual`): miles de entradas sin miles de nodos. Rejilla con
    `aria-rowcount` y `aria-rowindex` y una sola parada de Tab.
  - `CodeViewer`: CodeBlock ampliado con números de línea, líneas resaltadas, pestañas de archivos, copiar y un
    resaltado mínimo propio (JavaScript, TypeScript, JSX, JSON, CSS, HTML, XML, shell y Python), o el de la aplicación
    con `highlight`.
  - `DiffViewer`: diff de dos textos (Myers) o de un parche unificado con varios archivos, en vista unificada o lado a
    lado, con palabras cambiadas, regiones sin cambios plegadas y el tipo de cada línea en texto oculto.
- `core/ansi`, `core/diff`, `core/code-tokens`, `core/history` y `core/log-filter`, con pruebas (también de
  propiedades con fast-check). Desde la raíz: `createAnsiScreen`, `parseAnsi`, `stripAnsi`, `diffLines`, `parsePatch`,
  `toHunks`, `wordDiff`, `tokenize` y `tokenizeLines`.
- Entrada `@zuccadev-labs/zuix-zui/dom/terminal` (`terminalModule`, `terminal(el)`, `appendLogEntries`), también
  incluida en `@zuccadev-labs/zuix-zui/dom`.
- Entrada `@zuccadev-labs/zuix-zui/dom/time` (`timeModule`, `refreshTimeZoneSelect`), también incluida en
  `@zuccadev-labs/zuix-zui/dom`.

### Cambiado

- `FabMenu`, `SplitButton` y `AccountMenu` funcionan sin React: pasan de `behavior: "react"` a `"dom"` y su marcado
  del contrato abre el Menu de `/dom` (`data-z-open` y `data-z-placement`). El ejemplo de `AccountMenu` añade el
  cambio de cuenta. Ya no queda ningún componente que solo funcione con React.
- Botón de menú (APG Menu Button), en `/dom` y en React: Flecha abajo abre el menú con el foco en la primera entrada
  y Flecha arriba en la última. En `/dom` las flechas no abrían; en React las dos enfocaban la primera.
- `Avatar`: estados `dnd` y `oof`, una forma dentro del punto de estado desde el tamaño `md` y, sin `statusLabel`,
  el texto del estado («Available», «Do not disturb») como nombre accesible. Las iniciales ya no parten caracteres
  compuestos.
- `AvatarGroup`: con `items` es una lista y, con `overflow="list"`, el «+N» abre la lista de sobrantes; además
  `reverse` y `spacing`.
- El bucle del `Carousel` en desplazamiento nativo ya no salta del final al principio: aparca el primer o el último
  slide con CSS `order` junto al actual y compensa el salto (guía `carousel`), sin clonar nada. La tira con lente
  sigue con réplicas, porque allí la pista es transformada y no desplazamiento nativo.
- En el desplazamiento nativo y en el mazo, la posición se anuncia tras asentarse (`scrollend`) y solo si cambió;
  antes se anunciaba al pulsar. El teclado (flechas, Inicio y Fin) lo lleva el motor común de React y `/dom`.

### Corregido

- `Avatar`: `src` se valida como fuente de imagen (ruta relativa, http, https, `blob:` o `data:image/…`). Un esquema
  que no es de imagen (`javascript:`) deja las iniciales en lugar de llegar al `<img>`, y `<`, `>`, `"` y `'` llegan
  codificados (`%3C`…), como los pide el navegador.
- Lectura de texto en tiempo lineal: los enlaces en texto plano (`linkify`, la puntuación final y los correos sin
  `@`), las duraciones cortas de `toMs` (`1h 30m`) y las menciones de la vista previa de un mensaje tardaban en
  cuadrático con entradas largas y repetidas (muchos `!`, muchas cifras sin unidad, muchos `<@` sin cerrar). El
  resultado es el mismo; la parte local de un correo enlazado llega hasta 64 caracteres, el máximo de RFC 5321.
- Contrato HTML: los ejemplos de `MessageBubble`, `ThreadSummary`, `DeltaBadge`, `MetricGroup`, `PriceTag`,
  `ReviewCard` y `ReviewSummary` fijan `locale="en-US"`, y `html.json` ya no cambia con la configuración regional ni
  la zona horaria de la máquina que lo genera.
- `/dom` en WebKit: una capa que se abría tarde (el submenú tras el retardo del puntero, una pista o un toggletip,
  la reapertura tras una pulsación larga) sobre un elemento que ya había salido del documento lanzaba «Element is not
  connected». `showPopover`, `openPopover`, `openSubmenu`, las pistas y `openDialog` comprueban `isConnected` antes de
  abrir y, si el elemento ya no está, no hacen nada.
- `Artifact` bajo `require-trusted-types-for 'script'`: la vista previa HTML escribía `srcdoc` con `setAttribute` y
  una cadena, y Chrome la rechazaba («This document requires 'TrustedHTML' assignment»), en `/dom` y en React. Ahora
  pasa por la política `zuix-zui`, la misma de `setMarkup`, que se comparte entre los bundles de `/dom` y de React
  cargados en la misma página. El iframe sigue con `sandbox=""`: sin scripts ni el origen de la página. Al renderizar
  en servidor el `srcdoc` va en el marcado, como antes.
- `Avatar`: el punto de estado `online`, `busy` y `away` salía gris. La regla base del punto en `zui.people` volvía a
  poner el fondo por defecto y, por ir en una capa posterior, pisaba el color de cada estado de `zui.data`. Ahora
  solo `zui.data` pone ese fondo.
- `/dom` sin Popover API (Chromium < 114, Firefox < 125, Safari < 17): abrir un menú, un popover, un tooltip o un
  submenú lanzaba, porque `:popover-open` no es un selector válido ahí y `showPopover` no existe. Ahora no se abren y
  nada lanza; con `@oddbird/popover-polyfill` cargado por la aplicación, funcionan.
- `/dom` en Safari < 16.4: el módulo no cargaba, porque el resaltado de código y las tablas de Markdown usaban
  aserciones hacia atrás (`(?<!…)`) en expresiones regulares. Se escriben sin ellas y el resultado es el mismo.
- `Chip` interactivo (también los de `FilterBar`): con puntero grueso el botón quedaba en 38 px, 2 px por dentro del
  borde del chip de 40. Su zona de pulsación cubre ahora el borde y llega a los 40 sin cambiar el dibujo.
- `Calendar` con `numberOfMonths` de 2 o más: el título del rango («December 2026 – January 2027») usa espacios
  normales. El de Node llevaba espacios finos y no casaba con el del navegador al hidratar un render en el servidor.
- `AnalogClock`: con marcas, las cifras van a radio 31 (antes 35) y no pisan las marcas del 3, el 6 y el 9.
- `AvatarGroup`: el solape depende de la talla (0,28 del diámetro; 0,2 en `sm`; ninguno en `xs`, donde dos iniciales
  ocupan casi todo el círculo) y las iniciales de cada avatar tapado se centran en la parte que se ve. El siguiente
  avatar ya no tapa las iniciales del anterior.
- `Table` y `DataTable`: una columna `mono` (fechas, códigos) no parte línea («2026-11-\n10»), y el borde con columnas
  ocultas se difumina (`data-scroll-edges`, también en `/dom`): en estrecho la tabla ya no se corta en seco. En una
  tabla cuenta desde 1 px escondido (en una tira, desde 8): la última columna llega al borde y unos pocos píxeles ya
  cortan su texto.
- `SlotPicker`: con más horas de las que caben, el borde de la lista con horas ocultas se difumina en vez de cortar una
  hora a media altura.
- `KanbanBoard`, `CalendarHeatmap` y las miniaturas de `Carousel` y `Gallery`: el borde con contenido oculto se difumina en
  lugar de cortar una tarjeta, un mes o una miniatura en seco (también en `/dom`).
- `PromptInput`: modelo, herramientas y uso van en una sola fila que desplaza, con el borde oculto difuminado; en un
  teléfono partían línea y quedaban uno debajo de otro.
- `MetricCard`: la etiqueta usa hasta dos líneas antes de cortarse («New custom…» cabía entera).
- `Gauge`: la cifra baja de talla cuando el indicador encoge por debajo de su medida; a 168 px rozaba el arco.
- `Carousel`: un salto sin animación (volver al slide inicial al montar, ajustar tras un cambio de tamaño) relaja
  `scroll-snap-stop` durante el salto. Se paraba en el primer slide del camino: Prism abría en «Scene 3» con el
  índice en 0 y la rueda con `defaultIndex` en otra hora.
- `Carousel` `prism` y `coverflow`: solo el slide central recibe el puntero. Chromium encontraba antes un vecino girado
  que se pinta detrás, que tapaba el borde del pie central y se llevaba sus clics.
- `Carousel` `wheel`: la opción elegida va en una banda de cristal del ancho de la rueda y el cilindro se funde arriba
  y abajo; `layout="stack"`: la tarjeta de arriba se separa del mazo con un tono más claro y sombra alta.
- `Gallery` con lente: los vecinos se funden en los bordes de la tira en vez de cortarse en seco, y el margen vertical
  sigue al estiramiento real de la forma, que crece con el tramo curvo: en un teléfono sobraban unos 60 px arriba y
  abajo del slide.
- `ColorPicker`: el formato pasa a su propia línea por debajo de 21rem (antes 18rem). Entre 288 y 336 px la fila de
  canales con alfa y el selector del sistema se salía de la tarjeta.
- `StatTile`: en una baldosa de menos de 7,5rem de contenido el icono cede su sitio al nombre («Complet…»).
- `OTPInput`: las casillas ceden ancho (hasta la altura de un control pequeño) en una columna más estrecha que el
  código; la sexta casilla se salía del grupo.
- `VoiceNote`: las barras de la onda se reparten su ancho sin hueco fijo; en una burbuja de teléfono pasaban del borde.
- `ChatHeader`: el avatar no sale de su identidad aunque las acciones aprieten.
- `Artifact`: en una barra estrecha los controles bajan a otra línea; el título quedaba en 0 px y las acciones se
  salían.
- `ToolCall`: el nombre de la herramienta no cede ancho; lo cede el identificador.
- `ImageList`: hasta `--z-image-cols` columnas de 7rem como mínimo; en estrecho caben menos y el pie de cada imagen
  se lee. La consulta de contenedor que pasaba a dos columnas no se aplicaba (el elemento consultaba su propio
  tamaño). `StatTile`: la cifra no parte línea. `AccountMenu` con avatar no se estira con su contenedor. `ActionBar`:
  el borde con acciones ocultas se difumina.
- `CodeViewer` y `LogConsole`: el tinte del código va sobre una base opaca. Sobre un fondo oscuro, los comentarios, los
  números de línea y el filtro de niveles bajaban a 4,46:1 en zutool claro.
- `LogConsole`: desplazar hacia arriba justo después de que la consola baje sola (al limpiar la búsqueda o cambiar
  un filtro) a veces no dejaba de seguir el final: se ignoraba el desplazamiento de la persona si llegaba fundido
  con el de la pieza. Ahora solo se ignora el que llega a la posición que pidió la pieza.
- `LogConsole`: subir en el mismo fotograma en que la consola se repinta (llega una entrada, se limpia la búsqueda)
  devolvía la vista al final antes de que llegara el evento de desplazamiento, y la consola seguía siguiendo. Ahora el
  repintado ve que la posición subió desde la última conocida y deja de seguir en vez de bajar.
- `Switch` en colores forzados: la pista ya no anima el fondo. Al entrar en `forced-colors` la pista marcada partía
  del `ButtonFace` de la apagada y durante 200 ms no se distinguía de ella; ahora pasa a `Highlight` de golpe. El
  estado se lee además por el pulgar al final de la pista y el borde de `Highlight`.
- Manifiestos: 19 props que existían en los tipos y no salían en el catálogo ni en `manifest.json`.
  `CalendarHeatmap` `onViewChange`; `PromptInput` `onAttach` y `onRemoveAttachment`; `Composer` `onRemoveAttachment`
  y `onRecordError`; `MessageBubble` `actions`, `hourCycle` y `now`; `MessageList` `onCopy`, `onVoiceEnded` y
  `onEscape`; `ThreadSummary` `now` y `locale`; `DateTimePicker` `popupClassName` y `triggerRef`; `NumberInput` y
  `PasswordInput` `inputClassName`; `NodeCanvas` `onLockChange` y `locale`.
- `AGENTS.md`: la lista de grupos incluye `chat`, `ai` y `nodes`.
- Iconos alineados con el texto. Un `svg.z-icon` en línea (o dentro de un envoltorio que no es flex) ya no se
  apoya en la línea base con el hueco del descendente debajo: su centro va a media altura de las mayúsculas, que es
  el centro de la caja de la letra (`native.css`, de 12 a 24 px; sin la unidad `cap`, `vertical-align: middle`). Lo
  notaban el resumen de `Reasoning` (bombilla 2 px alta) y el chevrón de `ThreadSummary`.
- El icono que acompaña a la primera línea de un texto ya no depende de un margen fijo de 2 px: `Alert`, `Callout`
  y los pasos de `AgentPlan` lo centran en una caja de una línea de alto (`1lh`), y `Banner` alinea icono, texto y
  acción por la primera línea base. Con otra letra (zutool) o con el texto en dos líneas se desviaban 1,5 px.
- `AgentPlan`: el paso en curso gira el icono sobre su centro, no el marcador entero.
- `ActivityFeed`: la primera línea del texto y la hora se centran en el avatar o el icono de 28 px (iban 2,5 px
  altas).
- Mensaje borrado (`z-message__text--deleted`): sin `pre-wrap`, el sangrado del marcado HTML ya no parte la línea,
  y el icono va en la línea como una letra más: si el aviso parte en dos líneas, se queda con la primera.
- `FilterBar`: el chevrón de un filtro con menú ya no se acerca 2 px al texto; los huecos del chip son iguales.

## [0.3.0] - 2026-11-21

Base visual nueva, «liquid glass», sobre los tokens de `@zuccadev-labs/zuix-tokens`. Botón, campo, select,
pestañas, control segmentado e insignia son las piezas de referencia; el resto de componentes hereda escala,
radios y material de los tokens.

### Añadido

- Color, medios y piezas sueltas (todo con contrato HTML, modo sin framework y binding de React sobre un solo
  árbol de `core/vnode`):
  - Familia `ColorPicker`: `ColorPicker` (área de saturación y brillo, tono, opacidad, campos por canal o
    hexadecimal, formato hex/rgb/hsl/oklch, muestrario, cuentagotas con `EyeDropper` como mejora progresiva y
    selector del sistema con `<input type="color">`, que también es el respaldo sin JavaScript),
    `ColorPickerTrigger` (botón con muestra que lo abre en un popover nativo), `ColorArea`, `ColorSlider` (tono u
    opacidad, horizontal o vertical), `ColorSwatchPicker` (radiogroup) y `ColorField`. El valor público es una cadena
    CSS; dentro se guarda en HSV para que el tono no se pierda en los grises. El área es un deslizador en dos ejes
    accesible con teclado; tono y alfa siguen el patrón APG «slider». En `/dom`, `setColorValue(el, valor)` y los
    avisos `z:change`, `z:changeend` y `z:formatchange`.
  - `core/color` (exportado desde la raíz: `parseColor`, `formatColor`, `normalizeColor`, `formatOf`,
    `rgbToHsv`/`hsvToRgb`, `rgbToHsl`/`hslToRgb`, `rgbToOklch`/`oklchToRgb`, `contrastRatio`): lectura de hex,
    `rgb()`, `hsl()`, `hwb()` y `oklch()` (con comas o espacios, porcentajes y ángulos), conversiones a OKLab según
    Ottosson con el croma reducido dentro de sRGB y escritura con redondeos estables (escribir, leer y volver a
    escribir da la misma cadena en los cuatro formatos, probado con fast-check).
  - `Carousel` ampliado sin cambiar su contrato: `autoplay` (`true` o milisegundos) con botón de pausa visible como
    primer control (WCAG 2.2.2), pausa con el puntero encima, con el foco dentro, con la pestaña oculta y fuera de
    pantalla, sin arranque automático con movimiento reducido y región viva callada mientras corre; `indicators`
    (`counter` por defecto, `dots`, `bar`, `thumbnails` con `renderThumbnail`, `none`); `slidesPerPage` (1–8) y
    `orientation="vertical"` (con `height`), que usan el desplazamiento nativo con scroll-snap. En `/dom`, los mismos
    con `data-autoplay`, `data-indicators`, `data-per-page` y `data-orientation`. Lógica en `core/carousel` y
    `core/carousel-runtime`, compartida por los dos modos.
  - Grupo `media`. `QRCode`: codificador propio (`core/qr`, ISO/IEC 18004: modo byte en UTF-8, versiones 1–40,
    corrección L/M/Q/H, Reed–Solomon sobre GF(256), las ocho máscaras con la penalización de la norma, formato y
    versión con BCH) probado contra los vectores de la norma; un solo `path` de SVG oscuro sobre claro con zona de
    silencio, `role="img"` con nombre, icono central opcional (sube la corrección a H). Sin estado: vale en un Server
    Component.
  - `CircularSlider`: deslizador en un anillo (círculo completo o arco abierto tipo dial, `arc` y `startAngle`) con
    el valor formateado en el centro, `caption`, marcas y el tirador de Slider; patrón APG «slider» y arrastre por
    todo el anillo (lo que cae en el hueco de un arco abierto va al extremo más cercano). Cálculo en `core/circular`.
  - `CompareSlider` (grupo `media`): antes/después con dos capas apiladas, divisor arrastrable y asa `role="slider"`
    con teclado, horizontal o vertical, rótulos opcionales. En `/dom`, un `.z-compare` con dos hijos recibe divisor y
    asa; `setCompareValue(el, valor)`.
  - `ImageCropper` (grupo `media`): área de recorte con ocho asas, relación de aspecto fija o libre, forma
    rectangular o circular, rejilla de tercios, teclado (flechas mueven, Mayús + flechas redimensionan, Alt
    multiplica el paso) con anuncio en una región viva; recorte en fracciones y en píxeles. `cropImage` y
    `cropImageBlob` (raíz y `/dom`) dibujan la salida en un canvas o un Blob (PNG, JPEG o WebP, `maxSize`, círculo
    transparente). Cálculo en `core/crop`.
  - `SignaturePad` (grupo `media`): firma con el puntero (presión, trazado suavizado, eventos fusionados), deshacer,
    borrar y la alternativa accesible de escribir el nombre (modo «Type»); `signatureValue(el)` (trazos y SVG) y
    `signatureBlob(el)` (PNG) en la raíz y en `/dom`; campo oculto con el SVG para formularios. Cálculo en
    `core/signature`.
  - `ShortcutInput`: captura de atajos con normalización portable («Mod+Shift+K»: ⌘ en Apple, Ctrl en el resto),
    teclas por su posición física, vista con las teclas de la plataforma, Escape cancela, Retroceso borra, Tab sale
    sin grabar y anuncio en una región viva. `core/shortcut` exporta `parseShortcut`, `normalizeShortcut`,
    `shortcutLabels`, `ariaKeyshortcuts` y `matchesShortcut` para escuchar el atajo guardado.
  - `Confetti` (grupo `effects`) y `confetti(opciones)`: ráfaga de papel en un lienzo fijo encima de la página, sin
    puntero ni foco, con los colores `chart-1…8` de la marca; no anima con movimiento reducido y se quita al terminar o
    con la pestaña oculta. En `/dom`, `data-z-confetti` en un botón. Física en `core/confetti`.
  - `DownloadTrigger` (grupo `actions`): botón que genera el archivo al pulsar (texto, Blob, bytes o una función
    asíncrona con estado de carga) o descarga una URL, con enlace temporal y URL liberada. En `/dom`,
    `data-z-download="#id"` descarga un QRCode (SVG o PNG), un SignaturePad, un canvas o un texto; `download`,
    `downloadBlob` y `downloadUrl`. `qrcodeSvg(props)` da el QR como SVG autónomo.
  - `DotMatrix`: seis patrones propios más (`diamond`, `radar`, `zigzag`, `helix`, `heart`, `cascade`), 18 en total.

- Efectos y cargadores con la estética liquid glass (todo con contrato HTML, modo sin framework y binding de
  React; movimiento solo con `prefers-reduced-motion: no-preference`, en pausa fuera de pantalla con un único
  `IntersectionObserver` compartido, `core/visibility`):
  - `Spinner` con `shape`: `ring` (por defecto, sin cambios), `dots` (tres puntos) y `bars` (cuatro barras).
  - `DotMatrix`: cargador de rejilla de puntos (2–16 × 2–16) con 12 patrones de diseño propio (`wave`, `rain`,
    `spiral`, `pulse`, `sweep`, `checker`, `orbit`, `ripple`, `cross`, `snake`, `equalizer`, `sparkle`), CSS puro
    (cada punto desfasa la misma animación de opacidad y escala), `role="status"`, fotograma quieto con movimiento
    reducido. `DOT_PATTERNS` exportado; en `/dom`, `setDotMatrixPattern(el, patrón)` y dibujo de los puntos si el
    marcado llega sin ellos.
  - Grupo `effects`: `Backdrop` (rejilla, puntos, hexágonos y malla de color; tres intensidades, desvanecido y
    deriva), `BorderBeam` (haz cónico que recorre el borde), `Glow` (brillo de borde o superficie que sigue al
    puntero), `AttentionRing` (anillo o halo que late tres veces y queda fijo) y `TextEffect` (aparición por
    palabras o letras, desenfoque, degradado con tokens de texto y brillo de espera; texto entero para los lectores
    y visible sin JavaScript).

- Capas y navegación de aplicación:
  - `Toolbar`, `ToolbarGroup` y `ToolbarSeparator` (patrón APG «toolbar»): una sola parada de tabulación para
    todos los controles de la barra, también los de un `ToggleGroup` anidado, flechas del eje con vuelta, Inicio y
    Fin, y la barra recuerda el último control. Variantes `glass` (cromo) y `plain`, horizontal y vertical. En
    `/dom`, `.z-toolbar[role=toolbar]`.
  - `Collapsible` (patrón APG «disclosure»): plegada, la región lleva `hidden="until-found"` y la búsqueda en la
    página la abre; colapso parcial con `peek` (fundido, el botón tras el texto y el foco dentro lo despliega),
    variante `card` y deshabilitado. En `/dom`, `.z-collapsible` y `setCollapsibleOpen()`.
  - `Banner`: franja de aviso de página (`page`) o de panel (`inline`) en seis tonos, con insignia, acción (al lado
    del texto si cabe, debajo si no: consulta de contenedor) y cierre con nombre que deja el foco en el siguiente
    elemento tabulable. Persistente; `live` lo anuncia si se inserta tras una acción. En `/dom`, `.z-banner` con
    `z:dismiss` cancelable y `dismissBanner()`. Utilidad `nextTabbable()` en `core/focus`.
  - `Menu` y `ContextMenu`: entradas casilla (`{ type: "checkbox", checked, onCheckedChange }`,
    `menuitemcheckbox`: Espacio la cambia y deja el menú abierto, Intro o el clic la cambian y cierran), grupos de
    radio (`{ type: "radio-group", label, value, onValueChange, items }`, `menuitemradio` en un `group` con nombre) y
    entradas enlace (`href`, `<a role=menuitem>`). Tipos `MenuCheckboxEntry`, `MenuRadioGroupEntry` y
    `MenuRadioItem`. En `/dom`, `aria-checked` y `z:change` en la casilla o en el grupo.
  - `Menubar` (patrón APG «menubar»): barra de menús de aplicación con una sola parada de tabulación, flechas entre
    títulos y entre menús abiertos (también desde un submenú), Flecha arriba para entrar por la última entrada y
    cambio de menú con el puntero cuando ya hay uno abierto. Cada menú es el de la suite (submenús, casillas,
    radios). Lógica en `core/menubar`. En `/dom`, `.z-menubar[role=menubar]` con títulos `data-z-open` y
    `openMenubarMenu()`.
  - `Popover`: ancla distinta del disparador (`anchor`), flecha hacia el centro del ancla que sigue al lado en
    que quede el panel (`arrow`) y botón de cierre (`showClose`, `closeLabel`). Donde el navegador tiene CSS anchor
    positioning, el popover no modal se ancla con CSS (`position-area`, `position-try-fallbacks`) y la colocación
    propia queda de respaldo; si el motor deja la capa lejos del ancla, se vuelve a ella. En `/dom`, `data-arrow`
    en el popover y `data-z-anchor="#id"` en el disparador; `openPopover()` acepta `{ trigger }`. Nuevos
    `core/anchor` (`anchorWithCss`, `positionArea`, `supportsAnchor`) y `arrowOffset` en `core/place`; `place()`
    escribe `--z-arrow-offset`.
  - `HoverCard`: vista previa al pasar el puntero (retardos de apertura y cierre) o enfocar un enlace, con el
    patrón de pista rica de la propuesta `interestfor`: la tarjeta es `role="tooltip"` (el rol mínimo de una pista con
    enlaces) y describe al enlace con `aria-describedby` desde que se monta, abierta o cerrada, sin
    `aria-expanded` y sin mover el foco al abrirse; un `aria-describedby` del autor manda. El puntero cruza a la
    tarjeta sin cerrarla, Escape y una pulsación fuera la cierran y Tab entra en ella y sale hacia lo que sigue al
    enlace. Flecha opcional.
  - `Toggletip`: botón de ayuda con nombre propio y `aria-expanded`; el puntero o el foco la asoman, el clic la fija.
  - Lógica común en `core/interest` (`createInterest`, `bridgeTab`). En `/dom`, `[data-z-hovercard]` y
    `[data-z-toggletip]` con `.z-hovercard`/`.z-toggletip` en `popover=manual`, y `setHintOpen()`.
  - Avisos de promesa: `useToast().promise(promise, { loading, success, error })` y `update(id, options)`; el aviso
    en curso lleva anillo y `aria-busy` y no se cierra solo, y el resultado (texto, opciones o función del valor) se
    escribe en el mismo aviso, que entonces empieza su cuenta atrás. En `/dom`, `toastPromise()`; `toast()` devuelve
    además `update()`. Opción `loading` en los dos.
  - `Command`: la paleta de comandos incrustada en la página (sin diálogo), con el mismo patrón combobox; Escape
    vacía la búsqueda. `CommandPalette` y `Command` aceptan `footer` (`.z-palette__footer`). En `/dom`,
    `.z-palette.z-command`.
  - `ActionBar`: barra flotante de acciones sobre una selección (recuento vivo, acciones y cierre) sobre Toolbar;
    `fixed`, `sticky` o `inline`; Escape y el cierre vacían la selección. En `/dom`, `.z-actionbar` con `z:close`
    cancelable y `closeActionBar()`.
  - `Drawer`: lado `top`, asa para arrastrar y cerrar (`dragToClose`) y puntos de anclaje (`snapPoints`,
    `snapPoint`, `defaultSnapPoint`, `onSnapPointChange`, `handleLabel`) en `top` y `bottom`: el asa es un slider
    con flechas, Re Pág/Av Pág, Inicio y Fin, y el arrastre va al anclaje más cercano con su inercia o cierra por
    debajo del menor. Lógica en `core/sheet` (`sheetRelease`, `snapKey`, `attachSheet`). En `/dom`,
    `dialog.z-drawer[data-drag]` con `.z-drawer__handle`, `data-snap-points` y `setDrawerSnap()`.
  - `Tour`: recorrido guiado no modal con una tarjeta (role=dialog con encabezado) anclada a cada elemento, anillo
    que lo resalta, progreso, Anterior, Siguiente/Hecho y Saltar; el foco entra en la tarjeta en cada paso, Escape
    o Saltar lo cierran y el foco vuelve a donde estaba; las flechas laterales cambian de paso. Lógica en
    `core/tour`. En `/dom`, `startTour()`.
- DataTable: selección de filas con casillas (`selectable`, `selectedKeys`, `defaultSelectedKeys`,
  `onSelectionChange`, `isRowSelectable`), «seleccionar todo» de la página con estado indeterminado, Mayús +
  clic para un rango y conteo visible anunciado (`role="status"`, `selectedLabel`); pie en `tfoot` por columna
  (`footer`, contenido o función sobre todas las filas); paginación integrada con Pagination (`pageSize`,
  `page`, `defaultPage`, `onPageChange`, `manualPagination` + `rowCount`, `rangeLabel`). Sin las props nuevas
  el marcado no cambia. Modo DOM (`.z-datatable`): `data-page-size`, `data-selected-label`,
  `data-range-label`, `z:selectionchange` y `z:pagechange`, y `setDataTableSelection()`,
  `dataTableSelection()` y `setDataTablePage()` en `/dom`. Lógica en `core/selection`.
- Tree: `selectionMode="multiple"` (`aria-multiselectable`; Ctrl/Cmd y Mayús con el puntero,
  Espacio, Mayús+flechas y Ctrl+A; `selectedIds`, `defaultSelectedIds`, `onSelectedChange`), casillas en
  cascada con estado mixto (`checkable`, `checked`, `defaultChecked`, `onCheckedChange`; `aria-checked`
  true/false/mixed) y renombrar (`renamable`, `onRename`, `renameLabel`: F2 o doble clic, Intro confirma,
  Escape cancela). Modo DOM: `aria-multiselectable`, `data-checkable`, `data-renamable`, `z:change` con
  `values` y `checked`, `z:rename` cancelable y `checkTreeItem()`/`renameTreeItem()` en `/dom`. Lógica en
  `core/tree` (cascada, rangos, profundidad).
- `JsonTree`: visor de JSON y de valores de JavaScript sobre Tree (tipos con color de texto, `Array(3)`,
  `Map(2)`, `Set(1)`, fechas, bigint, `[Circular]`), `defaultExpandDepth`, `maxStringLength` (texto completo en
  `title`), rutas `$.a[0].b` con `onSelect` y `copyPath` (anuncio en `role="status"`). Modo DOM: `.z-jsontree` con
  `<script type="application/json" data-value>` o `setJsonTreeValue(el, valor)`; `z:select` y `z:copy`.
- Stepper: icono por paso (`icon`), estado de carga (`loading`: marcador que gira y `aria-busy`) y panel por
  paso (`content`) con Anterior/Siguiente (`onStepChange`, `completed`, `navLabels`, `nextDisabled`). El foco va
  al panel nuevo y los ocultos conservan lo escrito. Modo DOM: `.z-stepper-panels` (`data-current`, `z:change`,
  `setStep()` en `/dom`). Sin cambios para el Stepper sin paneles.
- Breadcrumb: migas colapsadas (`maxItems`, `itemsBeforeCollapse`, `itemsAfterCollapse`, `collapsedLabel`): las
  del medio pasan a un Menu tras un botón «…»; y separador propio (`separator`). Modo DOM con `data-z-open` y un
  `.z-menu[popover]` de enlaces.
- Accordion: variante tarjeta (`variant="card"`, radios concéntricos) y `collapsible={false}` (con una sola
  abierta, su cabecera lleva `aria-disabled` y no la cierra; sigue en las flechas). Modo DOM: `data-variant="card"`
  y `data-collapsible="false"`.
- Gráficos propios en SVG, sin dependencias (grupo `charts`): `LineChart`, `AreaChart` (apiladas con `stacked`),
  `BarChart` (vertical u horizontal, agrupadas o apiladas, negativos), `DonutChart`, `PieChart` y el genérico
  `Chart`. Escalas lineal, temporal (marcas de calendario) y de banda, marcas «bonitas» (1, 2, 2,5, 5 × 10ⁿ), apilado
  por signo, sectores y curvas lineal, monótona y escalonada en `core/chart`; la pieza en `core/chart-widget` (un
  árbol para React y para el modo DOM). Ejes con rótulos de `Intl` (compactos desde 10 000), cuadrícula, leyenda con
  botones `aria-pressed` que ocultan series (`hidden`/`defaultHidden`/`onHiddenChange`; el color sigue a la serie),
  tooltip y cruceta al pasar y al enfocar, una posición enfocable por punto con su nombre completo (flechas,
  Inicio/Fin, Re Pág/Av Pág, Intro → `onPointClick`), tabla de datos alternativa («View as table»), `figure` +
  `figcaption` con resumen calculado, marcadores con forma (`markers`) y trazos o tramas (`patterns`, siempre con
  colores forzados e impresión), entrada animada que respeta `prefers-reduced-motion`, RTL y consultas de
  contenedor. Marcas de línea, área y sector en SVG con trazos que no escalan; barras, puntos, ejes y tooltip en
  HTML colocado por fracciones (nada se mide). Modo DOM: `.z-chart` con `data-type`, `data-x-key`… y datos en
  `<script type="application/json" data-props>`; `z:pointclick`, `z:hiddenchange`, `z:viewchange`.
- `Sparkline` (línea, área o barras; imagen con nombre que resume la serie; sin estado, vale en un Server
  Component; modo DOM con `.z-sparkline[data-values]`) y `StatTile` con `trend` y `trendProps`.
- Datos y contenido: `Timeline` (`<ol>`, formas de punto, estilos de línea, alineación inicio/fin/alterna
  que pasa a una columna en estrecho, `<time datetime>`), `CircularProgress` (sobre `<progress>`), `Progress`
  vertical y segmentada, `DescriptionList` (`<dl>`), `Item`/`ItemGroup`, `StatusDot` (tono, tamaño, pulso; nunca
  solo color), `Chip` con `tone`, `CardMedia` y `AspectRatio`.
- Lectura y formato: `Prose` (`.z-prose`, con `.z-not-prose` para salir), `ScrollArea` (región enfocable con nombre,
  `scrollbar-color`/`scrollbar-width` y sombras solo hacia donde queda contenido, sin JavaScript), `Marquee` (copias
  `inert`, pausa al pasar o enfocar, botón de pausa visible, quieto con `prefers-reduced-motion`), `Highlight`
  (`<mark>`, varias consultas, sin mayúsculas, sin acentos o palabras completas; `setHighlightQuery()` en `/dom`) y
  `FormatNumber`, `FormatByte` (decimal con unidades de `Intl` o binario IEC) y `FormatDate` (`<time datetime>`, o
  relativa con RelativeTime). Lógica en `core/format`; modo DOM en `dom/reading`.
- Calendar completo: modo `multiple` (`maxSelected`), varios meses (`numberOfMonths`, `pagedNavigation`) con
  una sola rejilla para el teclado, vistas de mes, año y década (clic en el título, `view`, `minView`,
  `maxView`), desplegables nativos de mes y año (`captionLayout`), preajustes (`presets`, claves de
  `rangePresets`), fechas reservadas (`isDateUnavailable`, tachadas y con trama, cortan un rango),
  `modifiers`, semanas fijas, números de semana (ISO o del locale), botón Hoy, `today`, tamaño de celda,
  contenido por celda (`renderDay`, `getDayDescription`), leyenda, `minRange`/`maxRange` y Ctrl+Inicio/Fin.
  Valores ISO civiles; acepta un `Temporal.PlainDate` en `value`.
- DatePicker: modo `multiple`, dos meses, preajustes, `confirm` con Aplicar/Cancelar, `closeOnSelect`,
  `formatValue`, `formatCount` y `serialize`. Nuevos `DateRangePicker` (dos meses por defecto),
  `MonthPicker` (`YYYY-MM`), `YearPicker` (`YYYY`) y `WeekPicker` (`YYYY-Www`).
- Utilidades de fechas civiles en la raíz y en `/dom`: `rangePresets`, `resolvePreset`, `formatDateRange`,
  `isoWeekText`, `weekStartOf`, `weekNumber`, `localeWeekInfo`. En `/dom`, `setCalendarOptions()` para las
  funciones del calendario y los eventos `z:monthchange` y `z:viewchange`.
- `DateTimePicker`: campo tecleable (DateField) con calendario y TimeField en el mismo panel, valor
  `YYYY-MM-DDTHH:mm[:ss]` sin zona; con `granularity="day"` es el DatePicker con campo tecleable
  (`DatePicker input`). Alt+Flecha abajo abre.
- `EventCalendar`, vistas de año y de recursos: `year` (12 minimeses con densidad en el fondo y en el nombre,
  `density`), `perpetual` (año perpetuo de una página) y `timeline` (recursos del día, `resources`), un
  contenido propio por evento (`renderEvent`, sin perder el nombre accesible completo), carga por rango visible
  (`loadEvents`, `onRangeChange`; en `/dom`, `setAgendaOptions()` y `z:rangechange`), el chevrón de continuación en
  las barras de varios días y la banda continua de la semana visible en el minicalendario.
- Agenda con muchos eventos (5000 en un mes): la rejilla de horas pinta como mucho cuatro solapes lado a lado en la
  semana (ocho en el día) y el resto en un «+N» por hora en la última columna del grupo (nombre «+3 more,
  Thursday 19 November, 10:00–11:00», con tabulador y flechas, que abre el popover de ese intervalo); la lista
  (`agenda`) pinta solo su ventana visible con un margen a partir de 150 filas (rellenos del alto del resto,
  `aria-setsize`/`aria-posinset`, la fila con el foco siempre pintada; Inicio y Fin van al primero y al último
  aunque no estén pintados). Arrastrar con el puntero en la vista `timeline` del EventCalendar (mover y alargar
  por el asa del final, con desplazamiento automático horizontal). En `/dom`, `setAgendaOptions({ density })`
  para la vista de año.
- `layoutTimed` devuelve además el grupo de solape de cada trozo (`group`, `groupStart`) y acepta un tope de
  columnas.
- Piezas nuevas del grupo `agenda`, en React y sin framework (`/dom`, `setWidgetProps()`): `PerpetualYear`
  (tabla con caption, instrucciones y buscador con respuesta en texto), `TimelineView` (Gantt con fases
  plegables, progreso, hitos, dependencias, camino crítico, hoy y zoom día/semana/mes; recursos con conflictos
  con trama y texto, crear arrastrando y ventana virtual de filas), `FreeBusy` (buscar hueco entre zonas),
  `SlotPicker` (franjas de cita con zona del visitante y 12/24 h), `CalendarHeatmap` (5 niveles, leyenda,
  etiqueta al enfocar, tabla alternativa, `encoding="size"`, filo con contraste alto) y `HabitCalendar` (rachas
  con banda, estados con forma e icono, variante de semana).
- Estancia en Calendar y DatePicker de rango: `isDateCheckoutOnly`, `rangeUnit="nights"`, aviso visible del
  mínimo (`minRangeLabel`), flexibilidad de fechas (`flexibility`, `flexibilityOptions`, `onFlexibilityChange`)
  y ajuste ±1 noche (`showLengthStepper`). En `/dom`: `data-checkout-only-dates`, `data-range-unit`,
  `data-length-stepper`, `data-flexibility` y `z:flexibilitychange`.
- Núcleo sin documento con pruebas: `core/perpetual`, `core/heatmap` (niveles por cuantiles, rachas),
  `core/timeline` (escalas, rutas de dependencias, camino crítico), `core/freebusy`, `core/virtual` y
  `core/slots`.
- `EventCalendar` (grupo nuevo `agenda`): barra (Hoy, anterior, siguiente, título con `aria-live`, zona horaria,
  vistas), lateral con minicalendario (Calendar) y calendarios como leyenda, y vistas de día (con segunda zona),
  semana, semana laboral, mes con eventos (barras de varios días, «+N more» con popover, puntos y lista del día en
  estrecho) y lista. Eventos ISO con fin exclusivo: todo el día, con `timeZone`, flotantes o instantes; series RRULE
  (subconjunto de RFC 5545) con `exdate` y excepciones. Mover, redimensionar y crear arrastrando con puntero;
  agarrar–mover–soltar con teclado; «Move to…» (tecla Menú, Mayús+F10 o el detalle) como alternativa sin
  arrastre; una región viva con retraso. Modo DOM con el mismo árbol (`setAgendaEvents`, `setAgendaCalendars`,
  `setAgendaView`, `destroyAgenda`, eventos `z:eventchange`, `z:selectslot`…). En la raíz: `expandEvents`,
  `layoutTimed`, `layoutRow`, `rewriteSpan`, `parseRRule`, `expandDates`, `formatRRule`, `toWall`, `fromWall` y
  `wallStatus`.
- `Timer`: cuenta atrás (`duration` en segundos o `PT…`) y cronómetro (`mode="stopwatch"`), con iniciar, pausar,
  reanudar y reiniciar, décimas (`precision`), cifras del locale y modo DOM (`startTimer`, `pauseTimer`,
  `resetTimer`, `z:statechange`, `z:complete`). La pantalla es `role="timer"` sin región viva; los hitos
  (inicio, pausa, cada `announceEvery` segundos, los últimos `announceFinal`, fin) van a un `role="status"`.
- `WeekPicker mode="range"`: de una semana a otra, valor `{ from, to }` con semanas `YYYY-Www`.
- Calendar: `onWeekNumberClick` (y `data-week-select` en `/dom`, con `z:week`) convierte el número de semana en
  un botón que elige la semana; `presetsPlacement="top"` pone los preajustes encima.
- DatePicker y DateRangePicker: `drawer="auto" | "always"` abre el calendario en una hoja inferior (Drawer
  modal) con puntero grueso o ventana estrecha; también en `/dom` con `data-drawer`.
- DateTimePicker: `min` y `max` con hora limitan también las horas del día límite (el TimeField del panel y el
  valor al aplicar).
- `RelativeTime`: «3 minutes ago», «in 2 days» con `Intl.RelativeTimeFormat` sobre un instante, en un `<time>`
  con `datetime` y la fecha completa en `title`; se repinta con una cadencia que se alarga con la distancia.
- `DateField`: fecha (y hora, con `granularity`) que se teclea por segmentos, un spinbutton de APG por día, mes,
  año, hora, minuto, segundo y AM/PM, en el orden y con los separadores del locale. Teclado completo (flechas con
  ciclo, RePág/AvPág, Inicio/Fin, dígitos con avance, Retroceso, flechas laterales también en RTL, `a`/`p`), una
  sola parada de Tab, pegado de una fecha entera (ISO o en el formato del locale), `min`/`max`, `minuteStep`,
  `secondStep`, `hourCycle`, `placeholderValue`, `clearable`, `readOnly` y campo nativo oculto (`name`) con
  validez propia. El 31 de febrero se acepta al teclear y se marca al salir. Valor ISO civil, sin zona.
- `TimeField`: el mismo campo solo con hora; valor `HH:mm` o `HH:mm:ss` en 24 h, ciclos h11, h12, h23 y h24, y
  `min`/`max` que cruzan la medianoche.
- `TimePicker`: `TimeField` con un panel de columnas (horas, minutos, segundos, AM/PM; un listbox por columna) o
  de franjas de `step` minutos filtrables al teclear; `isTimeDisabled`, `min`, `max` y botón «Now» opcional.
- Modo sin framework de los tres (`.z-datefield`, `.z-timefield`, `.z-timepicker`) con `setDateFieldValue()`,
  `setTimeFieldValue()` y `setTimePickerValue()` en `@zuccadev-labs/zuix-zui/dom`. Lógica compartida en
  `core/segments` y `core/time`.

- Formularios y acciones. Nuevos: `InputGroup` (con `InputGroupAddon`, `InputGroupText`,
  `InputGroupInput`, `InputGroupTextarea`), `PasswordInput` (mostrar u ocultar con aria-pressed, medidor
  opcional), `NumberInput` (spinbutton con pasos, topes, rueda opcional y formato con `Intl.NumberFormat`),
  `Listbox` en línea (única o múltiple, grupos, búsqueda por letra), `TagsInput`, `CheckboxGroup` (con casilla
  «todas»), `Fieldset` y `FieldGroup`, `Form` (validación nativa pintada en los campos y foco al primer error),
  `Editable`, `ButtonGroup` (+ `ButtonGroupSeparator`), `ToggleGroup`, `CopyButton` y `Swap`.
- Variantes: Button `outline` y `link`, tamaños `xs` y `xl` (también IconButton); Toggle `variant="ghost"`;
  SegmentedControl `orientation="vertical"` y `variant="underline"`; Checkbox, Radio (por RadioGroup) y Switch
  `variant="card"`, y Switch con `description` e `invalid`; Field `validate` (mensajes por `ValidityState`);
  Select `multiple`, `maxSelected`, `formatValue` y `emptyText`; Combobox con grupos, `multiple` (piezas),
  `allowCustomValue` (autocompletar) e `icon`; Slider `marks`; Rating `allowHalf`; OTPInput `groups` y
  `placeholder`; NativeSelect con grupos (`<optgroup>`); FileUpload `showFiles` (miniatura, progreso y quitar),
  `directory` y `capture`.
- `/dom`: los mismos comportamientos sin React y `setNumberInputValue()`, `setListboxValue()`, `setTagsValue()`;
  `setSelectValue()` acepta una lista con Select múltiple. Eventos nuevos: `z:copy`, `z:copyerror`, `z:invalid`,
  `z:reject`.
- Tipos `ButtonVariant`, `ButtonSize` y `CheckedState`, y hoja `styles/fields.css`.

- `/dom` por partes: `@zuccadev-labs/zuix-zui/dom/core` (núcleo con `init()`, diálogos, popovers, menús,
  `toast`, `confirm`, pestañas, capas y lo básico de formularios) y una entrada por familia, `/dom/dates`,
  `/dom/data`, `/dom/content`, `/dom/agenda`, `/dom/charts`, `/dom/color`, `/dom/media` y `/dom/effects`, cada
  una con su módulo (`datesModule`, `agendaModule`…) para `init(módulo, …)` o para `use(módulo, …)`, que también
  conecta una familia después de `init()`. Cada módulo registra sus propios iconos. `/dom` sigue exportando todo
  y su `init()` sigue montando todo. Con esbuild, solo `toast()` pasa de 225 a 11 kB y `init()` del núcleo pesa
  92 kB, frente a 515 kB del completo. Tipos `DomModule` y `DomPart`.

### Cambiado

- `/dom` no hace nada al importarse: `sideEffects` ya no marca `src/dom` ni `dist/esm/dom`, los iconos de
  `toast()` y `confirm()` se registran al usarse y `hydrate()` e `init()` registran las familias. Un bundler
  descarta lo que no se usa (`dist/zui.dom.js` sigue siendo un solo archivo con todo).
- `Button` e `IconButton` respetan un `aria-disabled` recibido (antes lo pisaba el estado de carga) y, con él,
  no ejecutan `onClick`: un botón apagado que conserva el foco, como pide una barra de herramientas.
- Un menú que se vuelve a abrir durante su animación de salida se monta de nuevo: el foco vuelve a su primera
  entrada (antes se quedaba en el menú que se cerraba).
- Calendario con la base liquid glass: celdas de 36 px con radio de control (no círculos), hoy con anillo y
  punto, elegido en acento sólido con brillo, banda de rango redondeada en los extremos de cada fila, cristal
  elevado con `className="z-liquid"`. Los días no elegibles ya no van tachados (lo va la fecha reservada).
- Botones, campos, selects, pestañas y segmentados son rectángulos de esquinas redondeadas, no píldoras, con
  radios concéntricos por tamaño (sm 8, md 10, lg 12) y alturas de 28, 34 y 40 px.
- Foco por contorno (`outline` con `focus-width` y `accent-ring`) en lugar de sombra: sigue al radio y se
  mantiene con colores forzados. En los campos va en el contenedor, separado 1 px; en rojo si el campo es
  inválido.
- Botón: la variante por defecto es de cristal (canto `glass-border` y brillo superior); el primario lleva
  brillo interior y sombra corta; peso 500; al pulsar cede un 3 % (`scale`) en lugar de bajar un píxel.
- Campo y select: fondo `control-bg-hover` al pasar el puntero; el icono inicial pasa a `fg-muted`; la
  etiqueta pesa 500 y la ayuda baja a 12 px. `SearchInput` deja de ser una píldora. Textarea con
  `field-radius-multiline`.
- Lista de opciones (Select, Combobox): cristal elevado (`popup-blur`, `popup-shadow`), opciones de 32 px con
  radio concéntrico, resaltado `surface-2`, marca en `accent-text` y entrada de 200 ms con `@starting-style`
  (sin soporte aparece sin transición; sin desplazamiento con movimiento reducido).
- Pestañas `segmented` y `SegmentedControl`: pista hundida con canto de cristal; la opción activa se levanta
  (`surface-3`, brillo y sombra) en lugar de llenarse de acento.
- Insignia: radio de 6 px y peso 500.
- Material: `.z-liquid` acepta `--z-lg-blur` y `--z-lg-shadow`; menús, popovers, diálogos y listas los usan
  para el cristal elevado. `.z-solid` desenfoca el 6 % del lienzo que deja ver. En `body.z-canvas` el
  degradado va en una capa fija (Safari de iOS ignora `background-attachment: fixed`). Con
  `prefers-reduced-transparency`, también `.z-solid` pasa a superficie opaca.
- Base: texto de interfaz con `leading-ui`; titulares con `text-wrap: balance` y párrafos con `pretty`.
- El resto de componentes pasa a la misma anatomía. Nada en píldora: chips, avisos,
  paginación, pasos, flechas del carrusel, botón de copiar del código, cierres de diálogo y de alerta, iconos
  de estado vacío, de confirmación, de subida y de `StatTile` son rectángulos de radios concéntricos (o
  baldosas). `radius-full` queda para lo circular: avatar y su punto de estado, punto de insignia y de aviso,
  radio, interruptor y su pulgar, pomo del deslizador y spinners. Las barras finas (progreso, medidor, pista
  del deslizador) usan `radius-xs`.
- Foco por contorno en todos los componentes que aún usaban `focus-ring` como sombra (enlace, alerta,
  tarjeta interactiva, chip, tabla ordenable y fila pulsable, valoración, código, carrusel, migas,
  paginación, pasos, acordeón, árbol, enlaces de barra lateral, casilla, radio, interruptor, OTP, subida,
  avisos y diálogos); por dentro en las piezas de un control compuesto (fila, opción de menú, árbol, pestaña).
- Capas (modal, confirmación, popover, tooltip, menú, paleta, aviso): entrada con `@starting-style` (fundido,
  desplazamiento corto y, en modal, paleta y aviso, escala .98; sin desplazamiento ni escala con movimiento
  reducido) y salida con la animación de `data-state="closed"` que ya espera la presencia, también en Firefox
  y Safari. Panel lateral, paleta y avisos usan el cristal elevado (`popup-bg`, `popup-blur`,
  `popup-shadow`); modal y paleta con radio de panel (24); velo de los diálogos con `blur(6px)`.
- Diálogos: título 16/600, descripción 13, relleno 24; acciones con la anatomía del botón (cristal y
  primario de 34 px). Menú: opciones de 32 px con `item-radius`, 14/500, iconos de 16, atajos en 12 mono,
  destructivo sobre `danger-soft`. Paleta: opciones de 36 px, seleccionada levantada en `surface-2` con el
  icono en acento. Aviso: título 14, acción como botón de cristal sm.
- Tabla: cabecera 13/500 en `fg-muted` sin mayúsculas, celdas de 14 con relleno 12 × 16; fondo `surface` en
  la cabecera de la tabla enmarcada. Tarjeta: relleno 20, título 16 con interletrado `snug`, elevación al
  pasar con brillo y `shadow-md`. Código: `code-radius` (20), barra de 44 px, cuerpo 13/1,7.
- Navegación: enlaces de barra lateral de 32 px con `item-radius` y barra de acento de 2 px en el activo;
  página actual de la paginación levantada (cristal) en lugar de rellena de acento; árbol con filas de 32 px;
  acordeón con disparador de 40 px y cuerpo en `fg-prose`; marcadores de pasos en baldosa.
- `Slider`: el tirador es un objetivo de 24 × 24 px (WCAG 2.5.8) que dibuja dentro su pomo de 18 px (14 en
  `sm`) con `::before`; el aspecto no cambia. `--z-slider-thumb` pasa a ser el tamaño del objetivo y
  `--z-slider-knob` el del pomo.
- Casilla y radio con borde `control-border` (3:1) y brillo interior al marcarse.
- `SegmentedControl` sm: opciones de 24 px (antes 22) para el objetivo mínimo de WCAG 2.5.8; la pista mide 30 px
  y fija `box-sizing: border-box`.
- `Slider`: ancho mínimo de seis tiradores; en un contenedor ajustado a su contenido el 100 % era 0 y los
  tiradores de un rango se solapaban.
- `Select` y `NativeSelect` usan el icono `chevron-up-down` (antes `chevron-down`). Cambia el icono del contrato
  HTML; no se retira nada.

### Corregido

- `FileUpload` dibuja la miniatura de una imagen en un `<canvas>` con `createImageBitmap`, sin crear una URL de
  objeto ni asignar un `src` con el archivo elegido; si el navegador no puede leer la imagen, queda el icono.
- El analizador de colores (`parseColor`) ya no tiene un caso de retroceso costoso con cadenas largas de ceros.
- `/dom`: un menú abierto con el teclado bajo un puntero quieto ya no resalta la entrada que queda debajo: el
  foco sigue en la primera hasta que el puntero se mueve, como en el binding de React.
- El manifiesto de `Calendar` declara el valor por defecto de `showOutsideDays` (`true` con un mes, `false` con
  varios).
- `Accordion` y `Carousel` ocupan el ancho de su contenedor también dentro de una fila flex: el acordeón encogía
  y el chevron se pegaba al título, y el carrusel encogía hasta 139 px.
- `Stepper` horizontal en un teléfono: los pasos siguen en una fila; los que no son el actual muestran solo su
  marcador (el nombre sigue para el lector de pantalla) y el actual no encoge. Antes la fila se partía y el
  conector quedaba colgando.
- `Avatar`: el tinte va sobre una base opaca; sobre una tarjeta o una fila con fondo las iniciales bajaban a
  4,3:1 en zutool y zenith claros.
- `Tabs` en fila: cuando la tira desplaza, el lado con contenido oculto se difumina (máscara con degradado que
  sigue al desplazamiento, `data-scroll-edges`); sin transparencia o con colores forzados, un canto normal. Igual
  en React y en `/dom`.
- `Calendar` mide lo que su contenido aunque el contenedor lo estire (`inline-size: fit-content`): la cabecera
  ya no se separa de la rejilla.
- `<code>`, `<kbd>`, `<samp>` y `<pre>` dentro de `.z-root` usan la mono de la marca; antes caían en la
  monoespaciada del sistema.
- Contraste sobre tarjeta en zutool y zenith claros: el contador de `Chip` y `Kbd` usan `--z-fg` en vez de
  `--z-fg-muted` (de 4,4:1 a más de 7:1), y el texto de ejemplo de `Select` pasa de `--z-fg-subtle` a
  `--z-fg-muted` (quedaba en 4,46:1).
- Botón de quitar de `Chip` de 24 px en la talla md (antes 20, por debajo de WCAG 2.5.8).

## [0.2.0] - 2026-11-18

Esta versión trae cambios incompatibles. Qué hay que tocar en una aplicación está en la
[guía de actualización](https://github.com/zuccadev-labs/zuix/blob/main/docs/users/08-actualizar-de-0-1-a-0-2.md).

El paquete ya no depende de ninguna biblioteca de UI: `radix-ui` se retira y el binding de React usa
primitivas propias sobre la plataforma (`<dialog>`, Popover API), con la misma lógica que
`@zuccadev-labs/zuix-zui/dom`. En ejecución solo necesita `@zuccadev-labs/zuix-tokens`;
`@zuccadev-labs/zuix-zicon` es un peer obligatorio y React y React DOM 19, peers opcionales. Un proyecto que
solo usa el contrato HTML y `zui/dom` deja de instalar los más de setenta paquetes que llegaban por esa
dependencia.

### Cambios incompatibles

Entorno:

- Node 22.12 o posterior (antes, 20). Node 20 terminó su soporte el 2026-04-30.
- Navegadores admitidos: Chrome y Edge 116, Firefox 125, Safari 17 y Safari de iOS 18.3. Lo marca la Popover
  API.

Marcado y CSS:

- `Modal`, `Drawer`, `ConfirmDialog` y `CommandPalette` de React pintan un `<dialog>` abierto con
  `showModal()` (antes un `div[role=dialog]` y un `div.z-overlay-scrim` aparte). **La clase `z-overlay-scrim`
  y sus modificadores desaparecen**: el velo es `dialog::backdrop`. Un selector `.z-modal[role=dialog]` pasa
  a `dialog.z-modal`. Sin `title`, el nombre va en `aria-label` (antes un `h2.z-sr-only`).
- Variables CSS renombradas: `--radix-select-trigger-width` → `--z-anchor-width`;
  `--radix-*-content-available-height` → `--z-available-height`; `--radix-*-content-available-width` →
  `--z-available-width`; `--radix-toast-swipe-move-x|y` y `--radix-toast-swipe-end-x|y` →
  `--z-toast-swipe-…`; `--radix-accordion-content-height` → `--z-accordion-content-height`. No queda ningún
  `--radix-*`, `data-radix-*` ni id `radix-…`.
- Toast de React: la región es `div.z-toast-viewport[role=region]` con nombre y cada aviso un
  `div.z-toast[role=status|alert]` (antes `ol` y `li`). `toast()` del modo DOM genera el mismo `div`. La
  región solo existe mientras hay avisos.
- Menús de React: cada entrada es un `button[role=menuitem]` (antes `div`), el separador lleva
  `role="separator"` y el atributo `data-elevated` desaparece: todo va en la capa superior.
- `Popover modal` de React es un `<dialog>` abierto con `showModal()` (antes un `div[role=dialog]`). Un
  selector `.z-popover[role=dialog]` pasa a `dialog.z-popover` para el modal; el no modal sigue siendo un
  `div`.
- `Select` de React: `role="listbox"` va en `.z-listbox__viewport`, dentro de `.z-listbox`, y las opciones
  llevan `data-value`. Con `name` o `required`, el campo de formulario es un `<select>` nativo oculto
  (`.z-native-input`), no un `input[type=hidden]`.
- `Checkbox`, `Switch` y `Radio`: el campo nativo oculto lleva la clase `z-native-input` (antes estilos en
  línea) y está siempre en el marcado. `RadioGroup` y `SegmentedControl` ya no llevan `dir` ni `tabindex` en
  el grupo.
- `Tabs`: los ids son `…-tab-<valor>` y `…-panel-<valor>`; cada pestaña lleva `data-value`.
- `Accordion`: la cabecera es un `h2`…`h6` real según `headingLevel` (antes `h3` con `aria-level`); el
  contenido de una sección cerrada sigue montado, oculto con `hidden`; `.z-accordion` lleva `data-type`.
- `Slider` de React: los tiradores son hijos directos de `.z-slider` y la pista se sitúa con
  `inset-inline-start` y `-end`; el contenedor lleva `data-min`, `data-max`, `data-step` y `data-value`.

Props y tipos:

- `Popover`: el nombre accesible es obligatorio en los tipos: `label`, o `aria-labelledby` con el id de un
  encabezado del panel.
- `ToastProvider`: `label` se sustituye por `regionLabel` (nombre de la región, por defecto
  `Notifications (F8)`).
- `CheckboxProps`, `SwitchProps`, `RadioProps`, `RadioGroupProps`, `SliderProps` y `ToggleProps` son los
  atributos del elemento más las props propias (`checked`, `defaultChecked`, `onCheckedChange`, `value`,
  `onValueChange`, `pressed`, `onPressedChange`…). Desaparecen `asChild`, `dir`, `loop` y `forceMount`, y
  con ellas tres props que la suite no usaba: `form` en `RadioGroup`, `checked` y `required` en `Radio` (los
  decide el grupo) y `preserveThumbOrder` en `Slider`. `RadioGroup value` ya no admite `null`.
- `Slider` con varios tiradores envía un campo por tirador con el mismo `name` (antes `name[]`).

Comportamiento:

- `Button` e `IconButton` con `loading`: `aria-disabled="true"` en lugar de `disabled`. El botón no ejecuta
  `onClick` ni envía el formulario (pasa a `type="button"` mientras carga), pero conserva el foco del
  teclado.
- `confirm()` de `zui/dom`: **Escape cancela** (resuelve `false`), igual que `ConfirmDialog` en React y que
  el patrón de diálogo modal de APG. Antes Escape no hacía nada. El clic en el velo sigue sin cerrar.
- `ConfirmDialog`: cerrar con Escape llama a `onCancel`, además de a `onOpenChange(false)`.
- La dirección se lee del DOM: dentro de `dir="rtl"`, `Tabs`, `Menu`, `Slider`, `RadioGroup` y
  `SegmentedControl` de React reflejan las flechas sin proveedor ni prop.
- Escape cierra solo la capa de arriba y respeta un evento ya cancelado: en un `SearchInput` con texto dentro
  de un `Modal`, la primera pulsación limpia el campo y la segunda cierra el diálogo. En un submenú cierra
  ese nivel.
- `SegmentedControl` y `RadioGroup`: las flechas mueven el foco y la selección, con vuelta al otro extremo.
- `Menu` y `ContextMenu` de React: al abrir, el foco va a la primera entrada, también con el puntero (antes,
  con el puntero, lo recibía el menú sin resaltar ninguna). Es el patrón de botón de menú de APG y lo que ya
  hacía `zui/dom`. Las flechas dan la vuelta del último al primero.
- `Popover` no modal: salir con Tab por un extremo lo cierra y devuelve el foco al disparador. `Popover
  modal`: retiene el foco (Tab da la vuelta), bloquea el desplazamiento de la página y el resto queda inerte
  para el puntero, el teclado y los lectores de pantalla; una pulsación fuera solo lo cierra, sin llegar a
  lo que hay debajo.
- `DatePicker required`: el botón ya no lleva `aria-required` (su rol no lo admite); la obligatoriedad la
  valida un campo nativo oculto, que impide enviar el formulario vacío.
- Tooltip (React y `data-z-tooltip`): la burbuja recibe el puntero. Se puede pasar del disparador a ella sin
  que se cierre, y Escape la cierra (WCAG 1.4.13). Antes llevaba `pointer-events: none`.
- `Link disabled` ya no ejecuta `onClick`.
- `z:close` se emite también cuando un `<dialog>` de zui se cierra con `dialog.close()` o con
  `<form method="dialog">`, y `data-state` pasa a `closed`. Antes solo al cerrar con `closeDialog()`.
- Casilla (`role="checkbox"`) en modo DOM: Intro ya no la cambia; se marca con Espacio, como en React.
- Clic en el velo de un `<dialog>`: solo cierra si la pulsación empezó también en el velo.
- Los diálogos bloquean el desplazamiento de la página también en el modo DOM, y Tab da la vuelta dentro del
  diálogo en lugar de salir a la interfaz del navegador.
- `Pagination`: `page` se redondea y un `pageCount` no numérico cuenta como una página. `DataTable`: los
  `NaN` se ordenan al final.

Color:

- Los pares de color de las hojas que no llegaban al mínimo de WCAG 2.2 AA usan los tokens nuevos de
  `@zuccadev-labs/zuix-tokens`: `--z-*-text` para texto y `--z-*-solid` para fondos con texto encima.
  `--z-accent`, `--z-success`, `--z-warning`, `--z-danger` e `--z-info` quedan para rellenos, bordes e
  iconos. Cambia el tono de:
  - el texto con acento: `.z-link` (el hover se distingue por el subrayado pleno), `.z-table__sort[data-active]`,
    `.z-chip[data-selected]`, las iniciales de `Avatar`, `.z-toggle[data-state="on"]`, `IconButton active`,
    el día de hoy del calendario y los iconos de `FileUpload` y `ConfirmDialog`;
  - el texto de peligro: `Button variant="danger"`, `.z-field__required`, `.z-field__error`,
    `.z-menu__item[data-danger]` y el icono de `ErrorState` y de `ConfirmDialog intent="danger"`;
  - `Badge`: la variante suave y `outline` usan `--z-*-text`; la sólida, `--z-*-solid` de fondo. `StatTile`:
    el delta usa `--z-*-text`, y los textos secundarios de la variante sólida dejan de atenuarse;
  - `Rating`: las estrellas vacías usan `--z-control-border`;
  - `LoadingOverlay`: el velo es del color del lienzo, con el texto normal encima;
  - el botón de peligro de los diálogos usa `--z-danger-solid` de fondo.

### Añadido

- Una sola lógica para React y para `zui/dom`: colocación, foco itinerante, búsqueda por letra, dirección,
  capas y cierre al interactuar fuera, foco, bloqueo de desplazamiento, presencia, deslizar para descartar,
  fechas, paginación, orden de tabla, búsqueda sin acentos y aritmética del Slider. El HTML que emite React
  es el del contrato (`html.json`): se puede copiar a una página sin React.
- `init()` de `zui/dom` devuelve `destroy`, y `destroy()` se exporta: retira todos los listeners del
  documento y de la ventana. `init()` se puede volver a llamar.
- `zui/dom`: Rating de entrada (`.z-rating[data-interactive]`). Clic y flechas rellenan las estrellas y
  emiten `z:change { value }`. `Rating` de React: Inicio y Fin.
- `zui/dom`: el acordeón emite `z:change { value }` con las secciones abiertas, como `onValueChange` en
  React. En React y en DOM: flechas, Inicio y Fin entre cabeceras; la altura se anima con
  `--z-accordion-content-height`.
- `toast()` y Toast de React: el cierre automático se detiene mientras el puntero o el foco están en el
  aviso, y con la ventana sin foco (WCAG 2.2.1); F8 lleva el foco al aviso más reciente y Escape lo descarta.
  La región tiene `role="region"` y nombre (`regionLabel`).
- `openPopover(el, ancla, placement, { follow })`: un popover anclado a un elemento lo sigue al desplazar o
  redimensionar la página. `follow: false` lo deja donde se abrió. `place()` escribe `data-align`,
  `--z-available-width` y `--z-available-height`.
- RTL: propiedades lógicas en todas las hojas, iconos direccionales reflejados y teclado reflejado en Tabs,
  RadioGroup, Calendar, Tree, Rating, Slider y submenús, en React y en el modo DOM. El submenú abre hacia la
  izquierda y los popovers alinean `start` con el borde derecho del ancla.
- `forced-colors: active` (contraste alto de Windows): foco siempre visible y estados seleccionado, marcado,
  resaltado y deshabilitado con colores del sistema. `prefers-contrast: more`: cristal a superficie sólida,
  bordes fuertes y foco más grueso.
- `Field` nombra también los controles que `<label for>` no puede etiquetar (`RadioGroup`, `OTPInput`,
  `Slider`) con `aria-labelledby`. `useFieldLabel()` lo expone para controles propios.
- `Select required` participa en la validación nativa del formulario; `Select`, `Checkbox`, `Switch`,
  `RadioGroup` y `DatePicker` vuelven a su valor inicial con `form.reset()`.
- `Slider`: `inverted` en los dos ejes (`data-inverted` en el modo DOM).
- Submenús (React y DOM): zona de gracia del puntero al ir en diagonal hacia el submenú.
- `Tree` de React: búsqueda por letra, como en el modo DOM. `Calendar`: atributo `data-month="YYYY-MM"`.
  OTPInput (React y DOM): Supr borra el carácter de la casilla.
- `CommandPalette` (React y DOM): la búsqueda ignora acentos.
- Trusted Types: `zui/dom` escribe su marcado a través de la política `zuix-zui` (`trusted-types zuix-zui` en
  la política de seguridad de contenido).
- `Popover modal`: la inercia del resto de la página la pone el navegador (`<dialog>`), no atributos
  `aria-hidden` repartidos por el documento.
- Las hojas usan los tokens nuevos `--z-layer-raised`, `--z-layer-below`, `--z-space-1-5` y `--z-space-2-5`
  de `@zuccadev-labs/zuix-tokens` donde antes había un `z-index` o un espacio literal.
- `THIRD_PARTY_NOTICES.md` en el paquete.

### Corregido

- `Slider`: con un `max` que no es un paso desde `min` (`min` 0, `max` 10, `step` 3), el tope es el último
  paso que cabe (9), como en `<input type="range">`. Antes se podía arrastrar hasta 10 y el valor volvía a 9
  al redibujarse.
- `CommandPalette`: la coincidencia por subsecuencia cuenta caracteres, no unidades UTF-16. Una búsqueda con
  un emoji o una letra fuera del plano básico ya encuentra la entrada que los contiene.

Seguridad del modo DOM:

- `data-z-open`, `data-z-context`, `data-z-submenu` y `data-raster` se resuelven por id. Un valor que no es
  un selector válido ya no lanza una excepción en cada clic, y funcionan los ids con caracteres especiales,
  como los de `useId` de React.
- El icono de la opción elegida en Select y Combobox se copia nodo a nodo, sin volver a interpretar marcado;
  todo el marcado propio pasa por un único punto.
- Un disparador `data-z-open` deshabilitado (`disabled`, `aria-disabled`, `data-disabled`) no abre.
- Los eventos `keydown` sin `key` (autocompletado del navegador) ya no lanzan.

Accesibilidad:

- `confirm()`: el diálogo tiene nombre y descripción accesibles.
- Tooltip en modo DOM: aparece también en controles que ya tenían `aria-describedby` y la conserva; dentro de
  un diálogo modal se inserta en el diálogo, donde no queda inerte.
- `Rating` de entrada: cada estrella mide al menos 24 × 24 px (WCAG 2.5.8); en `sm` y `md` medía 18 y 22 px.
  Con `value` mayor que `max` sigue siendo alcanzable con el teclado.
- `NavLink disabled` con `href` lleva `role="link"`, y `NavLink` admite atributos HTML (`data-*`, `aria-*`,
  `id`). `Slider` dentro de un `Field` queda descrito por su ayuda y su error.

Comportamiento:

- Avisos con un diálogo modal abierto (React y `toast()`): la región se muda al diálogo de arriba y vuelve a
  `<body>` cuando se cierra, sin repetir la animación de entrada ni reiniciar el temporizador. Fuera del
  diálogo el navegador la deja inerte: el aviso se veía, pero no se podía pulsar, enfocar ni leer. En React
  la región vive en un contenedor `div[data-z-toast-root]` (`display: contents`), que es lo que se mueve.
- Carousel: un clic en un slide lateral cuando la tira está terminando de asentarse cuenta como clic. Antes
  se tomaba por «parar la tira» y se perdía, sobre todo con pocos fotogramas por segundo.
- Carousel en `zui/dom`: un `.z-carousel__viewport` escrito a mano sin `.z-carousel__stage` o sin
  `.z-carousel__track` lanza un error que lo dice, en lugar de un `TypeError` más adelante.
- Modo DOM: el cierre pedido por el sistema (gesto atrás) cierra el diálogo con su animación. Un acordeón
  anidado ya no cierra las secciones del exterior.
- `Calendar` sin `value`, `month` ni `defaultMonth`: sin desajuste de hidratación cuando el reloj del
  servidor y el del navegador caen en meses distintos. Fechas con año menor que 100 en `Calendar` y
  `DatePicker`.
- `NativeSelect`: el `placeholder` se muestra sin tener que pasar `defaultValue=""`.
- `FileUpload` con `name`: el campo conserva los archivos aceptados y el formulario los envía. Pasar el
  arrastre sobre un hijo de la zona ya no apaga `data-dragging`.
- `CommandPalette`: si los grupos cambian con la paleta abierta, el comando activo se acota a la lista; al
  reabrirla no se llega a pintar la búsqueda anterior.
- `Textarea autoRows` crece también sin controlar. `Avatar` detecta una imagen que falló antes de hidratar.
- Refs fusionadas (`SearchInput`, `DateInput`, `Combobox`, `Carousel`): respetan la función de limpieza de
  las refs de React 19 y no se reconectan en cada render.
- `DataTable`: reconoce fechas creadas en otro realm (un iframe), y una celda sin cifras en una columna
  numérica se ordena al final en lugar de contar como cero.
- `setPage(nav, NaN)` deja la página actual; `setSliderValue(el, NaN)` no mueve el tirador.
- Carousel en modo `gl`: si el navegador no ofrece WebGL2, se pregunta una sola vez por página.
- Contrato: el ejemplo «Activable» de Card y el «En línea» de Field producen marcado utilizable sin React.

## [0.1.0] - 2026-11-14

Primera versión publicada.

### Añadido

- 64 componentes en 8 grupos: acciones (5), formularios (17), datos (11), estado (7), contenido (7),
  capas (9), navegación (7) y Carousel. La lista con props, tokens y clases está en `manifest.json`.
- Contrato HTML: clases `z-*`, atributos de estado (`data-state`, `data-size`, `aria-*`) y el marcado de cada
  ejemplo en `html.json`, generado desde el binding de React.
- Estilos sobre tokens `--z-*`: `@zuccadev-labs/zuix-zui/styles.css` (todo) y `@zuccadev-labs/zuix-zui/styles/<grupo>.css`. Material
  liquid glass (`.z-liquid`, `.z-solid`).
- `@zuccadev-labs/zuix-zui/dom`: comportamiento sin framework. Diálogos, popovers, menús, menú contextual, tooltips,
  avisos, confirmación, pestañas, acordeón, controles de formulario, Select, Combobox, Calendar,
  DatePicker, Slider, OTPInput, FileUpload, CommandPalette, Tree, orden de DataTable, Pagination y
  Carousel. Eventos `z:open`, `z:close`, `z:change`, `z:select` y `z:sort`.
- `@zuccadev-labs/zuix-zui`: binding de React 19 sobre Radix. React es un peer opcional: el contrato y `dom` no lo usan.
- `@zuccadev-labs/zuix-zicon` es `peerDependency`: la aplicación lo instala junto a este paquete y hay una sola copia
  del registro de iconos.
- `dist/zui.css` y `dist/zui.dom.js`: listos para enlazar sin bundler.
- Salida de publicación: ESM compilado módulo a módulo con declaraciones en `dist/esm/`, y `"use client"`
  en los módulos con estado, eventos o Radix.
- Carousel sin React en modo `gl`: las zonas curvas se dibujan en WebGL2 cuando cada slide declara su imagen
  (`data-raster`, `data-raster="#selector"`, `data-raster-src`) o con `carousel(el, { rasterize })`. Cae a
  `css` sin WebGL2 o si falta una imagen. `carousel(el).refresh()` rehace réplicas y texturas.
- `@zuccadev-labs/zuix-zui/dom/carousel-gl` y `dist/zui.dom.carousel-gl.js`: los shaders, que `@zuccadev-labs/zuix-zui/dom` carga bajo
  demanda. `zui.dom.js` no los incluye.
- `README.md` en el paquete publicado.

### Táctil

- **Objetivo táctil de 40 px.** Con puntero principal grueso (`@media (pointer: coarse)`) los controles `sm` y `md`
  crecen hasta `--z-touch-target` (40 px; token de `@zuccadev-labs/zuix-tokens`): botones, campos, Select, pestañas,
  filas de árbol y de menú, opciones de lista. Checkbox, Radio y Switch ganan aire vertical, el Slider crece en
  su eje corto, y los botones de cierre (`.z-overlay-close`, `.z-alert__dismiss`), el botón del campo y las
  opciones de SegmentedControl amplían su zona de pulsación sin cambiar el dibujo. Con ratón nada cambia.
  `--z-touch-target: 0px` lo desactiva.
- **Sin hover pegajoso.** Todas las reglas `:hover` van dentro de `@media (hover: hover)`: en una pantalla táctil
  el último control tocado no se queda con el estilo de hover.
- `@zuccadev-labs/zuix-zui/dom`: los avisos (`toast()`) se descartan deslizando, con dedo, lápiz o ratón, igual que el Toast de
  React (a la derecha, o hacia el borde en las posiciones centradas). `.z-toast` declara `touch-action`. Al
  descartarlo, el aviso conserva el desplazamiento mientras se desvanece.
- `@zuccadev-labs/zuix-zui/dom`: el menú contextual (`data-z-context`) se abre con una pulsación larga de 600 ms con dedo o
  lápiz. iOS no emite `contextmenu`, y un Chromium de escritorio con pantalla táctil tampoco. El menú sigue
  abierto al levantar el dedo.
- ContextMenu de React en ventanas estrechas: si el menú no cabe a ningún lado del puntero, se estrecha hasta
  el hueco disponible en lugar de salirse de la ventana.
