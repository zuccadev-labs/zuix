# Cambios de @zuccadev-labs/zuix-zudocs

Formato: [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/).

zudocs es un paquete privado: no se publica en npm y se usa desde una copia del repositorio. Sus cambios se
anotan aquí por versión de la suite: `pnpm bump` cierra esta sección y sube su versión con las demás.

## [Sin publicar]

## [0.6.8] - 2027-01-01

### Añadido

- Página `Paneles` (`pages.dashboards`): dos paneles completos montados con la suite y un selector de estilo visual.

## [0.6.7] - 2026-12-30

Sin cambios en este paquete. La versión sube para seguir alineada con la suite.

## [0.6.6] - 2026-12-27

### Cambiado

- Cada página de componente registra solo los iconos de sus ejemplos, no el set completo: 100 kB menos de JavaScript por
  página, con gzip.
- La hoja común lleva de zout solo la maquetación; las demás familias van con las páginas que las pintan.

## [0.6.5] - 2026-12-27

Sin cambios en este paquete. La versión sube para seguir alineada con la suite.

## [0.6.4] - 2026-12-26

### Cambiado

- Cada página descarga menos JavaScript. El paquete común registra 58 iconos en lugar de 176 (de 335 a 288 kB con gzip) y
  cada página de la plantilla, los suyos.
- Cada página de componente carga solo su vista previa, y no las de los 60 componentes que la tienen: la de `Button` pasa
  de 573 a 475 kB con gzip.

## [0.6.3] - 2026-12-26

### Corregido

- El índice «En esta página» resalta una sola sección, la misma que anuncia a un lector de pantalla.

## [0.6.2] - 2026-12-25

### Corregido

- La primera visita se ve con la letra de la marca. Las fuentes iban con `font-display: optional` y, si no llegaban en el
  primer instante, la página entera se quedaba con la del sistema. Ahora van con `swap`.
- El título de `FreeBusy` tiene su tamaño y sus márgenes en su página.

## [0.6.1] - 2026-12-16

### Añadido

- El catálogo de iconos (`/icons`) enseña el acabado de cristal de zicon: una muestra de los cinco tonos arriba, y
  en la barra un selector «Plano / Cristal» y otro de tono que se aplican a los 366 iconos. Un clic copia el JSX con
  `effect` y `tone` si están elegidos.

## [0.6.0] - 2026-12-16

### Añadido

- Datos estructurados (JSON-LD): `WebSite` en la portada, `SoftwareSourceCode` si la configuración declara
  `repository`, y `BreadcrumbList` en cada página cuyas migas enlazan todos sus niveles (documentos y páginas de
  componente). No se ejecutan: la CSP de `zudocs headers` no les pide hash.
- `og:image:alt` y `twitter:image:alt` con el nombre del sitio y, si la imagen para compartir es PNG,
  `og:image:width` y `og:image:height` leídos del archivo.
- `noindex` en la página de resultados del buscador y en el 404: ninguna de las dos debe salir en un buscador.

### Cambiado

- Título de la portada: el nombre con la entradilla («Zuix · Suite de UI/UX de código abierto») o, sin ella, con la
  primera frase del lema si es corta. Antes era solo el nombre.
- Título de cada página de componente con su grupo («Button · Acciones | Zuix»). Los catálogos de tokens e iconos
  se titulan «Tokens de diseño» y «Catálogo de iconos», y ya no repiten el título de un documento.
- La descripción para buscadores de las páginas de componente y de los documentos se limpia de Markdown (comillas
  invertidas, enlaces, etiquetas) y se recorta a 160 caracteres en una palabra. Las de algunos componentes pasaban
  de 400.
- CSS por página. El sitio ya no carga la hoja entera de zui (158 kB comprimida) en cada página: la hoja común
  lleva la base de zui, zout, el tema y las hojas de lo que pinta el marco (barra, búsqueda, avisos, componentes de
  MDX), unos 50 kB; cada página de componente añade las hojas de sus ejemplos
  (`@zuccadev-labs/zuix-zui/styles/components/*`), y la portada y los catálogos, las de lo que usan. El HTML
  estático enlaza las hojas de cada página detrás de la común, así que se pinta con su estilo antes de cargar el
  JavaScript.
- Las demos de React de los ejemplos van por archivo (formularios, contenido, capas…) como módulo de la ruta: una
  página de componente carga las de su archivo, no el código de todos los componentes de las demás.
- Las fuentes del sitio van con `font-display: optional` y alternativas métricas de DM Sans y JetBrains Mono
  (`size-adjust`, `ascent-override`, `descent-override` sobre Arial y Courier New, o Liberation en Linux). Si la
  fuente web no llega en el primer momento, la página se queda con la alternativa, que ocupa casi lo mismo, y la
  siguiente visita ya la tiene en caché. El texto ya no salta: CLS de una guía en móvil con red lenta de 0,05 a 0.
  Con `swap` y solo las alternativas seguía en 0,05: DM Sans es variable en tamaño óptico y algún párrafo cortaba
  la línea en otra palabra. Todo está en la hoja de fuentes del sitio; los tokens de fuente de la marca no cambian.

### Corregido

- Cada tabla de una página es una región desplazable, y todas se llamaban «Tabla»: un lector de pantalla no podía
  distinguirlas en su lista de regiones. Ahora toman el nombre del encabezado de su sección («Tabla: Teclado») y, si
  hay varias bajo el mismo, su número de orden.
- `zui/dom` se descargaba dos veces en cada página de componente (dos `import()` del mismo módulo daban dos
  chunks iguales de 230 kB comprimidos). Ahora se importa una vez.

- La página de `CalendarHeatmap` daba un error de hidratación de React (#418) cualquier día distinto del de su
  compilación: el ejemplo no fijaba `today` y el componente tomaba la fecha del día, en el servidor y en el
  navegador. El ejemplo fija `today="2026-11-19"`, como el del modo sin framework.
- Los desplegables de los ejemplos (calendario de `DatePicker` y `DateRangePicker`, listas de `Select` y
  `Combobox`, menús, popovers, diálogos…) salían con estilos de Infima: bordes y fondo de tabla en cada día del
  calendario, márgenes de lista, color de enlace. React los monta en `<body>`, fuera de la vista previa, y el
  reseteo que devuelve esos elementos al navegador solo cubría la vista previa. Ahora cubre también las capas de
  zui montadas en `<body>`; las del propio sitio (cajón de navegación, paleta de búsqueda) se quedan como estaban.

## [0.5.3] - 2026-12-13

Sin cambios en este paquete. La versión sube para seguir alineada con la suite.

## [0.5.2] - 2026-12-09

### Añadido

- Portada declarada en la configuración: `home.subtitle`, `home.actions` (hasta tres botones con ruta del sitio o
  URL externa), `home.install` (orden copiable, con pestañas por gestor si es una instalación de paquetes) y
  `home.sections`, con cuatro tipos: `features` (tarjetas con icono, texto, viñetas y enlace), `steps` (pasos
  numerados junto a bloques de código), `links` (tarjetas con enlaces agrupados) y `stats` (cifras escritas en la
  configuración). Columnas de enlaces en el pie con `footerColumns`. Sin estos campos la portada y el pie no
  cambian. Sin la composición de la suite, el héroe ocupa todo el ancho, y una orden larga pasa a la línea
  siguiente en lugar de cortarse ([Portada](https://github.com/zuccadev-labs/zuix/blob/main/docs/users/05-zudocs.md#portada)).
- `verify` comprueba los enlaces (`to` o `href`, y que la ruta se publique), los iconos y los campos de cada tipo
  de sección. El validador del esquema admite `maxItems`.

## [0.5.1] - 2026-12-01

Sin cambios en este paquete. La versión sube para seguir alineada con la suite.

## [0.5.0] - 2026-11-30

### Añadido

- La guía «Idiomas» en el sitio, y ejemplos con vista previa de las variantes de Material 3 Expressive (barra y
  anillo ondulados, botón tonal, grupo conectado, Slider desde el centro, etiqueta flotante, Modal a pantalla
  completa y FAB extendido por tallas).
- Páginas del catálogo para las tarjetas de la 0.5 (`FeatureCard`, `ProductCard`, `PricingCard`, `PricingTable`,
  `OfferCard`, `CardBanner`, `CategoryTile`, `StatGroup`, `RangeHistogram`, `BalanceCard`, `PaymentCard`,
  `ModelPicker`) y retratos propios en `static/img/people` para sus vistas previas.
- La guía «Diagramas de infraestructura» y las páginas del catálogo de `FolderCard`, `PortPanel`, `StoragePool`,
  `DiagramLegend`, `DeviceSummary`, `SpecList` y `Redact`, con `llms.txt` al día.
- Páginas del catálogo de las piezas de página y de dominio de la 0.5 (TableOfContents, BackToTop, Affix,
  TopProgress, DataView, OverflowList, Mentions, SearchView, Popconfirm, ChatSearch, WebPreview, Checkpoint,
  VoiceInput, StackTrace, AudioPlayer, Waveform y Widget), con su vista previa sin React.
- La guía «Conectar un editor visual» y la investigación del conector de editores, en el sitio y en `llms.txt`.
- La guía «Layouts adaptativos» y las páginas de `AdaptiveLayout`, `AdaptiveSwitch`, `AdaptiveTabs`,
  `AdaptiveTable` y `AdaptiveToolbar`.
- Páginas del catálogo para `ScatterChart`, `RadarChart`, `ComboChart`, `HeatmapChart`, `BulletChart`,
  `CategoryBar` y `AnimatedNumber`, con su vista previa sin framework, y `llms.txt` al día.
- Páginas de Cascader, TreeSelect, MaskedInput, DateTimeRangePicker, TimeRangePicker y QuarterPicker, con la vista
  previa sin React de cada ejemplo (salen de sus manifiestos).
- Demos en vivo de los ejemplos nuevos de zui: `DataTable` como rejilla (edición, fijadas a los dos lados, columnas
  reordenables), agrupada con agregados, en árbol con detalle y con 10 000 filas; `Select` con búsqueda y del
  servidor; `Combobox` del servidor; `Tabs` con menú «Más»; `Tree` que se mueve y carga ramas.

### Corregido

- El sitio compilado llevaba rutas absolutas de la máquina que compila. En todos los sitios, el paquete común
  (`main.js`) llevaba la configuración de Docusaurus entera, con las opciones de presets y temas, los módulos
  de cliente y las carpetas de estáticos: rutas absolutas de la plantilla y de la documentación.
  Con la documentación de un proyecto fuera de zuix, además, cada documento llevaba su ruta
  (`"source":"@site/../../../../home/<usuario>/…/docs/…"`), y en el sitio de zuix el registro de rutas llevaba
  la de las páginas de componente. Ahora la copia de la configuración que llega al navegador va sin esos
  campos, ni los de rutas de `zudocs.config.json`; la documentación de otro proyecto se compila desde una copia
  en su carpeta de trabajo, y las páginas de componente se registran con alias (`@site`, `@generated`).
- `build` recorre el sitio compilado y falla si algún archivo lleva la ruta de la carpeta personal, la de
  trabajo, la de zuix o las del proyecto, con el nombre del archivo; fuera de zuix el sitio no llega a la
  carpeta de salida. `verify` lo comprueba sobre un sitio ya compilado. `pnpm test:site` compila un proyecto
  externo con la documentación fuera de su configuración y lo comprueba.
- `verify` rechaza una imagen relativa que sale de la carpeta de documentación: no está en la copia que se
  compila.
- El equilibrado de títulos del sitio (`text-wrap: balance`) ya no alcanza a los títulos de las piezas de zui: una pestaña de `FolderCard` no se parte en dos líneas.

### Cambiado

- La portada usa las tarjetas de la 0.5: la composición del héroe es una tarjeta de cristal con halo y una tarjeta de
  metal detrás; las cifras son StatTile elevadas con ficha de icono; cada categoría lleva una banda de portada con
  patrón y tono y su ficha de icono, y las áreas de documentación son FeatureCard con patrón. Los patrones usan las
  teselas de la hoja, sin semilla, para no sumar peso a la página.
- El antetítulo de la portada de zuix ya no nombra la marca del sitio: «Suite de UI/UX de código abierto». La
  plantilla sigue admitiendo `{brand}` en `home.eyebrow` para quien la use.

## [0.4.0] - 2026-11-23

### Añadido

- `/carousels`: galería de carruseles en vivo (Prisma y coverflow, layouts de Material 3, pantalla completa con
  parallax o fundido, mazo, rueda, `Stories`, `Gallery` con visor y dos recetas: logos en marquesina y testimonios).
  Se activa con `pages.carousels` y va en la navegación de referencia.
- `/loaders` enseña los ocho patrones de `Skeleton` dentro de un `SkeletonGroup`.
- Ilustraciones SVG propias en `static/img/carousel/` para las demos.
- Vista previa en vivo de todos los ejemplos de las páginas de componente. Los que no tienen marcado estático en
  `html.json` (necesitan datos, estado o una capa por portal) llevan su demo de React en `ComponentPage/examples/`:
  Carousel, Gallery, Lightbox, Stories, Calendar, DataTable, NodeCanvas, Shell, las capas (con su disparador a la
  vista) y otros 40 componentes. Un ejemplo sin vista previa detiene el build con su nombre, y `pnpm test:site`
  comprueba cada ejemplo de cada página.

### Cambiado

- La portada sustituye la tira con lente por Prisma: una pieza de la suite por slide, con una composición en vivo de
  los componentes reales, pase automático con progreso y botón de pausa. Sube justo debajo del titular.
- Grupos «Tiempo» y «Terminal y código» en el catálogo de componentes, con su icono.
- El escenario de la vista previa se ajusta a su contenido (alto mínimo de 160 px en lugar de 380): una pieza pequeña
  ya no queda perdida en el centro. IconButton, Toggle, CopyButton y Swap enseñan sus variantes y tamaños arriba.

### Corregido

- La página de `DataTable` daba un error de hidratación (React #418) cuando el sitio se compilaba con una
  configuración regional distinta de la del navegador: la fecha de «Ordenable» se formateaba con la del entorno. El
  ejemplo la formatea con `en-US` y UTC.
- A 390 px la vista previa de `Stories` cortaba el visor (551 px de alto en un escenario de 256) y no se veían sus
  controles. El escenario apila en columna con `flex-wrap: wrap`, y en una columna de varias líneas el navegador mide
  la altura de cada pieza con su ancho ajustado al contenido; el visor 9:16 se medía con 118 px de ancho. En el
  teléfono la columna va ahora en una sola línea.
- Navegación: el nombre de un grupo («Dashboard y tableros») pasa a dos líneas antes de cortarse con elipsis.
- Navegación lateral e índice de la página: más altos que la ventana, difuminan el borde con entradas ocultas en vez
  de cortar una a media altura.
- Navegación lateral: con un grupo de nombre largo en dos líneas («Dashboard y tableros») el icono iba entre las
  dos líneas; ahora sigue a la primera, y el contador y el chevrón quedan al centro de la fila.

## [0.3.0] - 2026-11-21

### Añadido

- Grupo «Medios» en el catálogo (QRCode, CompareSlider, ImageCropper, SignaturePad) y vistas previas de React de
  ColorPicker y ColorPickerTrigger.
- Galerías `/loaders` (Spinner con sus formas y los 12 patrones de DotMatrix con tamaño, tono, rejilla y baldosa, y
  código para copiar) y `/effects` (Backdrop, BorderBeam, Glow, AttentionRing y TextEffect en vivo, con sus
  variantes), con el armazón del sitio. Se activan con `pages.loaders` y `pages.effects` y aparecen en la sección
  Referencia de la barra lateral; «Efectos» va también en la barra superior. Grupo «Efectos» en el índice de
  componentes.
- Una página por componente de `zui` y `zout` (`/components/<grupo>/<componente>`), generada en el build desde
  `manifest.json` y `html.json`: título, entradilla, enlaces (APG, manifiesto, HTML sin React), vista previa en
  vivo sobre el lienzo de la marca, instalación, ejemplos con pestañas Vista previa / Código y conmutador
  React / HTML (el HTML se pinta con `zui/dom`), API, accesibilidad y teclado, tokens y clases, y
  relacionados. Un componente nuevo aparece solo con existir su manifiesto. `/components` pasa a ser el
  índice, con tarjetas por categoría y buscador.
- «Copiar página» en cada documento y página de componente: copia el Markdown de la página (con menú para
  verlo y para copiar el enlace). `llms.txt` lista también los componentes y cada uno tiene su copia `.md`.
- Bloques de instalación con pestañas pnpm, npm, yarn y bun que recuerdan la elección; una orden de
  instalación en un bloque `bash` se convierte sola.
- Campos `repository` y `cta` en `zudocs.config.json`.

### Cambiado

- Tema rehecho con el estándar liquid glass: barra superior flotante en dos barras de cristal, barra lateral
  de cristal con pestañas de sección, grupos plegables, contadores y filtro, artículo sobre superficie de
  lectura con anterior/siguiente, migas, entradilla, fecha y tiempo de lectura, rail «En esta página» con la
  sección visible resaltada, bloques de código con cabecera y portada nueva. Nada del aspecto del tema
  clásico de Docusaurus queda a la vista.
- El buscador local se abre como paleta de cristal (`⌘K` / `Ctrl K` o `/`) en un `<dialog>` modal.
- En pantallas estrechas la navegación va en un cajón (`<dialog>` modal), que se abre desde la barra o desde
  las migas del artículo.
- El código se colorea con los tokens de texto de la marca, los mismos en claro y oscuro; el validador de
  contraste de `@zuccadev-labs/zuix-tokens` mide ahora también la hoja del sitio.
- El sitio deja de cargar Poppins: con la base visual nueva, la marca `dazlabs` usa DM Sans también en los
  titulares. Quedan autoalojadas DM Sans y JetBrains Mono.

### Corregido

- Código en línea de los documentos: una ruta larga parte tras `/`, `.`, `-` o `_`, no dentro de una palabra.
- Tablas de los documentos: el código de una celda no parte palabras («README.m/d» a 390); la tabla se desplaza en
  su marco y el lado con contenido oculto se difumina.
- Las vistas previas HTML ejecutan el script de su ejemplo (el de html.json) tras hidratar: los lienzos del
  carrusel WebGL se pintan (antes salían negros) y el tour, los avisos o el diálogo de confirmación responden.
- Tabla de API de cada componente: si no cabe en su caja, cada prop pasa a una tarjeta (nombre y tipo arriba, valor
  por defecto y descripción debajo); si cabe, sigue siendo tabla. Antes, a 390, el tipo se partía letra a letra
  («str/ing») y la descripción quedaba cortada por el borde. Los tipos y valores largos parten entre piezas (tras
  `<`, `,`, `|`, `:`), nunca dentro de un nombre, y el nombre de la prop es la cabecera de su fila.
- Galería de cargadores: el nombre de cada patrón parte línea en vez de cortarse junto al botón de copiar («Onda
  de es…» a 390).
- Vistas previas: el restablecimiento de estilos del navegador ya no anula el atributo `hidden`; las filas ocultas
  de una `DataTable` paginada se veían todas.
- Aspecto y medidas del sitio:
  - Rellenos, huecos, interlineados y pesos en tokens: tabla de props y de Markdown a 14/20 (antes 13/18 y
    10/18), índice con interlineado `leading-ui` y sangrías de la escala, código en línea con peso regular,
    titular de portada con `text-hero` y `leading-tight`.
  - Los chips (enlaces de la cabecera de componente) usaban Arial: heredan la fuente de la marca. El buscador de la
    barra, el filtro de la barra lateral y los chips pierden el relleno por defecto del navegador.
  - Página de búsqueda: titular con la escala de la suite y campo de 48 px.
  - El enlace de cada diapositiva de la portada mide 24 px de alto (objetivo de WCAG 2.5.8).
  - La 404 dice «Página no encontrada» (el tema traía «Página No Encontrada», con mayúsculas a la inglesa).
  - La búsqueda ya no desborda 2 px a 390 (la fila de Infima salía por los lados) y las casillas de las listas de
    tareas usan un hueco de la escala.
  - Los bloques de código no registran la escucha de `resize` del ajuste de línea del tema (el sitio no muestra
    ese botón): en un teléfono lanzaba «Cannot destructure property 'scrollWidth'» en algunas páginas.
  - Las vistas previas en columna centran un `Calendar` (ahora mide su contenido) en vez de dejarlo a la izquierda.
  - Las cabeceras de las tablas pueden partir línea: con una fuente más ancha la tabla de props desbordaba 3–4 px.
  - La barra lateral centra en su área con desplazamiento la página actual si quedaba fuera o a medias (al final de
    una lista larga).

## [0.2.0] - 2026-11-18

### Cambios incompatibles

- La configuración se valida al cargar, en todos los comandos, y un campo desconocido es un error. Una
  configuración con campos de más que antes pasaba ahora falla, con una sugerencia del campo correcto.
- `brand`, `url`, `baseUrl`, `locale`, `docs.areas[].id`, `logo.src` y los enlaces de `navbar` tienen patrón en
  el esquema.
- Una opción desconocida o un `--config` sin valor son un error de uso (código de salida 2). Antes se
  ignoraban.
- `build` se niega a usar una carpeta de salida que no sea segura: la raíz, la carpeta personal, una que
  contenga la documentación, la configuración, los estáticos o la plantilla, o una con contenido que no
  parezca un sitio compilado.
- `trailingSlash` vale `false` por defecto: las rutas se generan como `docs/guia.html`.
- Enlaces, anclas e imágenes rotos, rutas duplicadas y front matter inválido son errores de `verify`; el
  build falla también con anclas rotas y rutas duplicadas.
- Node 22.12 o posterior.

### Añadido

- Campos de configuración: `url`, `baseUrl`, `locale`, `image`, `favicon`, `trailingSlash`, `llms.full` y
  `markdown.untrusted`. `ZUDOCS_URL` y `ZUDOCS_BASE_URL` sustituyen `url` y `baseUrl` en una ejecución.
- `fonts` admite hojas locales, que se empaquetan con el sitio. Las fuentes se autoalojan a mano o con un
  paquete `@fontsource/*`: zudocs no trae un comando que las descargue.
- `zudocs headers` y `build --headers`: archivo `_headers` con una política de seguridad de contenido que
  autoriza por su hash solo los scripts en línea de la plantilla.
- `markdown.untrusted`: `verify` rechaza los `.mdx` y el HTML activo en los `.md`.
- `llms.txt` conforme a llmstxt.org (URL absolutas, primera frase completa, portada primero), `llms-full.txt`
  y una copia `.md` de cada documento. `zudocs llms` los regenera sin compilar.
- `verify`: anclas, imágenes, front matter, rutas duplicadas, documentos fuera de área, títulos repetidos,
  marcadores de plantilla sin rellenar, imágenes sin texto alternativo e iconos de `.mdx`.
- `robots.txt` generado, imagen para compartir y `og:site_name`.
- Estilos de impresión, `prefers-reduced-motion` y `forced-colors` en la hoja del sitio.
- `--help` y `--version`; `info` muestra la URL pública y las fuentes.

### Cambiado

- Las fuentes del sitio de zuix están autoalojadas: ninguna visita hace una petición a un tercero.
- El paquete común solo registra los iconos que el sitio puede dibujar; las páginas de iconos y de
  componentes cargan el set completo.
- La portada de cada área es la primera de su barra lateral.
- El texto con color de acento y el tema claro del código cumplen 4.5:1.
- La compilación se hace siempre en la carpeta de trabajo de zudocs y se mueve a su destino: funciona dentro
  de un proyecto con `"type": "module"` y con rutas con espacios.
- La plantilla `investigacion` se organiza como notas de quien decide: qué me planteé, qué comparé, qué medí,
  qué decidí y qué descarté.

### Corregido

- Las casillas de las listas de tareas tienen nombre accesible.
- La etiqueta del buscador se traduce y la página de resultados tiene región principal.
- El buscador ya no recupera el foco cuando termina de descargar su índice si para entonces el foco está en
  otro control. Con la red lenta, quien recorría la barra con Tab veía saltar el foco de vuelta al campo de
  búsqueda.
- `start` y `serve` reenvían las señales al servidor: terminar zudocs ya no deja el puerto ocupado.
- `new`: un título con `$&` o con saltos de línea ya no rompe el documento generado.
- Las plantillas `agente` y `tutorial` ya no traen títulos vacíos.
- El logo no repite el nombre del sitio como texto alternativo.

## [0.1.0] - 2026-11-14

Primera versión de la plantilla, publicada con la suite.

### Añadido

- Sitio Docusaurus con el estilo liquid glass sobre los tokens de la suite, adaptable con
  `zudocs.config.json` y su esquema.
- Áreas de documentación, plantillas por tipo de documento y el comando `new`.
- Páginas de catálogo opcionales: componentes, iconos y tokens.
- Buscador local, diagramas Mermaid con los colores de la marca y `llms.txt`.
- Uso desde otro proyecto con `--config`, sin copiar la plantilla.
