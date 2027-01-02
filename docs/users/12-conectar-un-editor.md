# Conectar un editor visual

Cómo un editor de páginas por bloques usa zuix: qué bloques hay y cómo se editan, en qué formato se guarda una
página, cómo se pinta en un lienzo dentro de un iframe y cómo se exporta. Es el lado de zuix de esa conexión;
el adaptador de cada editor es una capa fina encima.

Todo sale de `@zuccadev-labs/zuix-zui/editor` (o `@zuccadev-labs/zuix/editor` con el paraguas). No depende de
React: React solo entra por `@zuccadev-labs/zuix-zui/editor/react`.

## Las piezas

| Pieza | Dónde | Qué es |
|---|---|---|
| Catálogo | `@zuccadev-labs/zuix-zui/editor/catalog.json` (`@zuccadev-labs/zuix/editor/catalog` como módulo) | Todos los componentes y layouts de zui y zout, más los bloques propios del conector, con sus props como JSON Schema, huecos, reglas de anidado, presets, eventos y accesibilidad. También los tokens editables y el contraste |
| Esquemas | `/editor/catalog.schema.json`, `/editor/document.schema.json` | JSON Schema 2020-12 del catálogo y del documento |
| Documento | El JSON que guarda el editor | Árbol de nodos con `id`, `type`, `props`, `children`, `slots`, `style` (solo tokens), `adaptive`, `name` y `hidden` |
| Salidas | `toHTML`, `toTrustedHTML`, `renderToDOM`, `toReact` | El marcado de `html.json`, el mismo en el DOM con comportamiento, y elementos de React |
| Puente | `createCanvas` (dentro del iframe), `connectCanvas` (en el editor) | Protocolo sobre `postMessage` con un `MessagePort` |
| Marca | `createBrandEditor` | Leer y escribir tokens con su tipo y rango, aplicarlos en vivo, medir el contraste y exportar el archivo de marca |

## Versiones

Tres números, cada uno en su sitio. Ninguno cambia con la versión de zuix salvo que cambie su forma.

| Versión | Dónde | Cuándo sube |
|---|---|---|
| `schemaVersion` del catálogo | `catalog.json`, `CATALOG_SCHEMA_VERSION` | Cambia la forma del catálogo (no cuando se añaden bloques) |
| `schemaVersion` del documento | cada documento, `DOCUMENT_SCHEMA_VERSION` | Cambia la forma del documento. Un documento anterior se sube con `migrateDocument` |
| `PROTOCOL_VERSION` | cada mensaje del puente | Cambia un mensaje de forma incompatible. Añadir un mensaje o un campo opcional no la sube |

El catálogo dice además con qué zuix se generó (`zuix`). Un documento guardado nunca se rompe al actualizar: se
migra. Una versión posterior a la que conoce el paquete se rechaza con un error que pide actualizarlo.

## El catálogo

```ts
import catalog from "@zuccadev-labs/zuix/editor/catalog";   // o fetch del JSON
```

Cada bloque trae:

| Campo | Qué es |
|---|---|
| `type`, `package`, `group`, `title`, `description`, `icon` | Identidad y paleta. `icon` es un nombre de zicon |
| `html` | `template`: el conector lo serializa desde sus props, y sus presets son nodos con las props ya puestas. `preset`: solo con uno de sus presets, cuyo marcado sale de `html.json` (sus props no se editan). `none`: solo existe en React |
| `behavior` | `none` (solo CSS) o `dom` (necesita `@zuccadev-labs/zuix-zui/dom`) |
| `layout` | Contenedor de maquetación: zona de soltar |
| `props` | JSON Schema del objeto de props, con `default` y el control sugerido en `x-control`: `text`, `number`, `select`, `token-color`, `icon`, `switch`, `image`, `link` o `json` |
| `children`, `slots` | Qué admite cada hueco: categorías (`flow`, `phrasing`, `interactive`, `heading`, `sectioning`), tipos, texto y máximo |
| `parents` | Dentro de qué tipos puede ir (`ListItem` solo en `List`) |
| `variants` | Tipos del bloque para el selector: `label` (nombre), `description` (cuándo usarlo), y `prop` y `value` que lo eligen. En un bloque `preset` trae además `preset`, el que hay que insertar para tener ese tipo |
| `presets` | Sacados de los ejemplos del manifiesto, ya como nodos |
| `events` | Props de evento del binding y su evento `z:*` del modo DOM cuando lo hay |
| `a11y` | Reglas: un `IconButton` exige `label`, una imagen exige `alt`, un título exige texto |
| `adaptive` | Variantes por clase de tamaño y, en un layout adaptativo, sus plantillas por defecto |

Hoy son 356 bloques: 341 se serializan desde sus props y sus huecos, 6 por preset y 9 solo en React. Por preset quedan los
que solo se abren desde código (`ConfirmDialog`, `Toast`, `Tour`), los que solo funcionan dentro de otro que ya los pinta
(`NodeControls`, `NodeMinimap`) y `AdaptiveTabs`, que cambia de forma con React. `pnpm check` genera el catálogo y comprueba que cada
ejemplo de un bloque `template` que se puede expresar como documento da exactamente el marcado de `html.json`.

### Fichas de datos

Gráficos, medidores, relojes, calendarios, chat, asistente, código, tableros y selectores: 81 bloques que se describen con
las mismas props que su componente de React. El nodo lleva los datos y zuix pinta el marcado.

```json
{
  "id": "sales",
  "type": "BarChart",
  "props": {
    "title": "Sales",
    "data": [{ "month": "Jan", "sales": 42 }, { "month": "Feb", "sales": 51 }],
    "xKey": "month",
    "series": [{ "key": "sales", "label": "Sales" }]
  }
}
```

El marcado lleva la ficha en `data-z-props`, y el modo DOM la lee de ahí al montar la pieza. Los manejadores de eventos y los
nodos de React no caben en un documento: escucha los eventos `z:*` o usa `toReact` con tus componentes.

Pintar las fichas pesa: `toHTML`, `toDOM` y `toReact` ocupan unos 300 KB comprimidos en el navegador. Genera el HTML en el
servidor o en la compilación, o llama a `toReact` desde un Server Component. Si lo necesitas en el cliente, cárgalo con
`import()`.

### Pestañas y secciones

`Tabs`, `Accordion` y `Collapsible` llevan bloques dentro, no texto suelto. En los dos primeros, cada sección es un hijo
propio: `TabPanel`, con el nombre de la pestaña en el hueco `label` (y una `Badge` en `badge`, si hace falta), y
`AccordionItem`, con su título en `title`. Lo que se ve al abrirla son sus `children`.

```json
{
  "id": "faq",
  "type": "Accordion",
  "children": [
    {
      "id": "faq-pay",
      "type": "AccordionItem",
      "props": { "open": true },
      "slots": { "title": [{ "id": "faq-pay-title", "type": "#text", "text": "How do I pay?" }] },
      "children": [
        { "id": "faq-pay-text", "type": "Paragraph", "children": [{ "id": "faq-pay-t", "type": "#text", "text": "By card." }] },
        { "id": "faq-pay-cta", "type": "Button", "children": [{ "id": "faq-pay-c", "type": "#text", "text": "Add a card" }] }
      ]
    }
  ]
}
```

- `open` marca la sección con la que empieza la página. Sin ninguna, unas pestañas empiezan por la primera y un acordeón,
  cerrado. Solo `Accordion` con `type: "multiple"` admite varias.
- La tira de pestañas sale de los paneles: no se escribe aparte. El `id` del nodo hace de `value`, y con él se enlazan el botón
  y su panel.
- Con tus componentes en `toReact`, las secciones llegan como sus `items`. El `style` de una sección no se aplica ahí.
- En el lienzo, elegir un bloque abre la pestaña o la sección en la que está. `nodeIdAt(elemento)` da el bloque de un punto:
  el botón de una pestaña es de su panel.
- Una página guardada con `"preset"` en uno de estos tres bloques sigue valiendo, y al cargarla en el lienzo pasa a llevar
  sus bloques.

### Navegación y pasos

- `Stepper` lleva un `StepperStep` por paso, con su nombre en `label`. Si alguno tiene hijos, los pasos enseñan su contenido
  de uno en uno, con sus botones; si no, es solo la lista. `current` es el paso actual, desde 0.
- `Pagination` recibe en `getHref` la dirección de cada página, con `{page}` en el sitio del número: `?page={page}`. Sin ella
  pinta botones y emite `z:change`.
- `Menu` lleva su botón en el hueco `trigger` (`Button` o `IconButton`) y las entradas en `items`. No escribas en el botón los
  atributos que abren el menú: los pone zuix.
- Con tus componentes en `toReact`, `Stepper` y `Pagination` salen igualmente como marcado: el componente espera que tu
  aplicación guarde la página o el paso, y en una página no hay quien lo haga. Los mueve `zui/dom`.

### Formularios

Un control va dentro de un `Field`, que le da la etiqueta, la ayuda, el error y lo obligatorio, ya enlazados:

```json
{
  "id": "signup",
  "type": "Form",
  "props": { "action": "/signup", "method": "post" },
  "children": [
    {
      "id": "email",
      "type": "Field",
      "props": { "required": true, "validate": { "valueMissing": "Enter your email." } },
      "slots": { "label": [{ "id": "email-label", "type": "#text", "text": "Email" }] },
      "children": [{ "id": "email-input", "type": "Input", "props": { "type": "email", "name": "email" } }]
    },
    {
      "id": "send",
      "type": "Button",
      "props": { "variant": "primary", "type": "submit" },
      "children": [{ "id": "send-text", "type": "#text", "text": "Create account" }]
    }
  ]
}
```

- `required` y `error` se escriben en el campo y el control los toma. Fuera de un `Field`, un control necesita `ariaLabel`.
- El valor de partida va en `defaultValue` o `defaultChecked`: la persona lo cambia después.
- El botón que envía lleva `type: "submit"`. Sin él, no hace nada.
- `RadioGroup` lleva un `Radio` por opción, con su `value`.

- Casillas en grupo, fechas, horas, selectores con búsqueda, etiquetas y archivos van igual: un control dentro de su `Field`.

Algunos ejemplos no se escriben con bloques: un menú con submenús, un `Select` múltiple. Si una página
antigua los usa con `"preset"`, salen con el marcado que tenían.

### Lo que se abre

Un diálogo, un cajón, un panel o una paleta llevan su botón en el hueco `trigger` y su contenido dentro. zuix enlaza los dos:

```json
{
  "id": "terms",
  "type": "Modal",
  "slots": {
    "trigger": [
      { "id": "open", "type": "Button", "children": [{ "id": "open-text", "type": "#text", "text": "Read the terms" }] }
    ],
    "title": [{ "id": "terms-title", "type": "#text", "text": "Terms of service" }]
  },
  "children": [
    { "id": "terms-body", "type": "Paragraph", "children": [{ "id": "terms-text", "type": "#text", "text": "…" }] }
  ]
}
```

- Valen igual `Drawer`, `Popover`, `HoverCard`, `Popconfirm`, `Lightbox`, `CommandPalette` y `FloatingPanel`.
  `SearchView` trae su propio botón.
- No escribas en el botón los atributos que lo abren.
- Lo que solo tiene sentido si lo abre la aplicación (`ConfirmDialog`, `Toast`, `Tour`) se llama desde código.

### Lo que decide la aplicación

Una página no lleva funciones. Un bloque que en React las recibe (`DataTable`, `Carousel`, `Command`, `TabStrip`,
`PaneLayout`, `ProfileEditor`…) sale como marcado también en `toReact`, y lo mueve `zui/dom`. Lo que la persona elija o
guarde llega en los eventos `z:*`.

### Layouts

Un layout lleva bloques en cada una de sus zonas. El contenido principal son sus `children` y las demás zonas, sus `slots`:

```json
{
  "id": "app",
  "type": "Shell",
  "props": { "sidebarLabel": "Navigation" },
  "slots": {
    "sidebar": [
      {
        "id": "nav",
        "type": "Sidebar",
        "children": [{ "id": "nav-home", "type": "SidebarItem", "props": { "label": "Home", "href": "/", "icon": "home" } }]
      }
    ]
  },
  "children": [
    {
      "id": "page",
      "type": "Page",
      "slots": { "header": [{ "id": "page-header", "type": "PageHeader", "slots": { "title": [{ "id": "page-title", "type": "#text", "text": "Overview" }] } }] }
    }
  ]
}
```

- Son `Shell` y sus piezas (`TitleBar`, `Rail`, `Sidebar`, `SidePanel`), `SplitPane` con un `Pane` por panel, `Page`,
  `DashboardLayout`, `SettingsLayout`, `DocsLayout`, `AuthLayout`, `ProfileLayout`, `MailLayout`, `KanbanLayout`,
  `ChatLayout`, `AppBar`, `Navbar`, `BottomNavigation` y `SiteFooter`. `blocks` en el catálogo da las zonas de cada uno.
- `ShellToggle` es el botón que abre y cierra un panel del `Shell`. Pon uno para la barra lateral: en una pantalla estrecha
  es la única forma de abrirla.
- `Shell` ocupa el alto de la ventana. Dentro de otra caja, usa `height: "container"`.
- Los paneles que se pliegan, las barras que se recogen y el chat los mueve `@zuccadev-labs/zuix-zout/dom`, también en una
  página de React: `Shell`, `Sidebar`, `ChatLayout` y `BottomNavigation` salen de `toReact` como marcado. Llama a su `init()` y
  a su `hydrate()` después de pintar.
- `FloatingPanel`, `PaneLayout`, `TabStrip` y las piezas `Adaptive*` siguen siendo de preset.

### Bloques del conector

Además de los componentes, una página necesita títulos, párrafos e imágenes. El conector trae `Heading`,
`Paragraph`, `InlineText` (`strong`, `em`, `code`, `kbd`, `mark`…), `Anchor`, `Image`, `List`, `ListItem`,
`Quote`, `Section` (`section`, `header`, `main`, `nav`…), `Icon`, `AccordionItem` y `StepperStep`.

## El documento

```json
{
  "format": "zuix.page",
  "schemaVersion": 1,
  "lang": "en",
  "body": [
    {
      "id": "cta",
      "type": "Button",
      "props": { "variant": "primary", "icon": "plus" },
      "style": { "marginBlock": "space-4" },
      "children": [{ "id": "cta-t", "type": "#text", "text": "Get started" }]
    },
    {
      "id": "note",
      "type": "Callout",
      "props": { "tone": "info" },
      "slots": { "title": [{ "id": "note-t", "type": "#text", "text": "Tip" }] },
      "children": [{ "id": "note-b", "type": "#text", "text": "Press Ctrl K." }]
    }
  ]
}
```

- El texto es un nodo `#text`. Un prop de tipo `ReactNode` del componente (un título, unas acciones) es un hueco
  en `slots`.
- `style` solo admite nombres de token, por propiedad: `padding`, `margin`, `gap` (`space-*`), `background`
  (superficies), `color` (tokens de texto), `radius`, `maxWidth` y `textAlign`. Sale como `var(--z-…)`.
- `name` es el nombre que da al bloque quien edita, hasta 80 caracteres; no sale en la página. Con `hidden: true` el bloque sigue
  en el documento, pero no sale en `toHTML`, `renderToDOM` ni `toReact`, tampoco lo que lleva dentro. Un texto (`#text`) no los
  admite. Una versión de zuix anterior a estos campos rechaza el documento que los use. Para ocultarlo solo en un tamaño de
  pantalla, `adaptive`.
- Un bloque `preset` lleva `preset` con el id del preset y no lleva props. Una ficha de datos también lo admite, para que
  las páginas ya guardadas sigan valiendo: el preset pone las props de partida y las del nodo las cambian. Al
  editarla, el puente guarda la ficha entera y quita `preset`. Para hacerlo tú, `detachPreset(doc, id, props)`.
- Las operaciones (`insertNode`, `moveNode`, `removeNode`, `updateProps`, `updateStyle`, `updateText`,
  `updateAdaptive`, `updateNode` para `name` y `hidden`) son inmutables: comparten los nodos que no cambian, así que un historial de deshacer guarda
  instantáneas sin copiar el árbol.

### Validar

```ts
const { valid, errors, warnings } = validateDocument(doc, catalog);
// errors[0] → { code: "a11y.name", message: "IconButton «b» (en s): un botón de icono necesita `label`…",
//               nodeId: "b", path: ["s", "b"], pointer: "/body/0/children/0" }
```

Cada incidencia trae un `code` estable para que el editor la traduzca o la agrupe, el nodo, su ruta de ids y un
puntero JSON. Se comprueban la forma, los ids, los tipos, las props contra su esquema, los iconos, el anidado
(también un control dentro de otro), el estilo, la accesibilidad y lo adaptativo. El orden de los títulos y un
segundo `h1` son avisos.

### Migrar

`migrateDocument(entrada)` sube un documento a la versión actual y dice qué pasos aplicó. La versión 0 es la
forma suelta que escribe una persona o un adaptador antes de tener ids: un nodo o una lista de nodos con el texto
como cadenas.

```ts
migrateDocument([{ type: "Heading", props: { level: 1 }, children: ["Hola"] }]).document;
```

## Adaptativo

zuix es adaptativo, no solo responsive: en cada clase de tamaño una pieza puede cambiar de orden, de área, de
variante o de props, o esconderse. Las clases son las de `AdaptiveLayout` de zout:

| Clase | Ancho |
|---|---|
| `compact` | menos de 600 px |
| `medium` | 600–839 px |
| `expanded` | 840–1199 px |
| `large` | 1200–1599 px |
| `xlarge` | 1600 px o más |

Se miden sobre el contenedor. Lo que se declara en una clase vale hasta que una mayor lo sobrescribe:

```json
{
  "id": "aside",
  "type": "Section",
  "adaptive": {
    "compact": { "area": "aside", "order": 2 },
    "large": { "order": 0 }
  }
}
```

- `area` tiene que existir en la plantilla del `AdaptiveLayout` padre para esa clase. Una plantilla es la de
  `grid-template-areas`, por clase: `{ "compact": { "areas": ["main", "aside"] }, "expanded": { "areas": ["main aside"], "columns": "1fr 18rem" } }`, y sus áreas deben ser rectángulos.
- `variant` es una de las que declara el bloque en `adaptive.variants`: `AdaptiveTabs` (`tabs`, `select`,
  `bottom-nav`), `AdaptiveTable` (`table`, `cards`) y `AdaptiveToolbar` (`bar`, `menu`: todas las acciones al menú
  «más»). Se aceptan los alias `bottom-navigation`, `sidebar` (= `docked`, la variante de los paneles del `Shell`),
  `toolbar` y `overflow`; se guardan con el nombre canónico. Con `toReact`, la variante llega a la prop `adaptive`
  del componente.
- `props` cambia props en esa clase y se valida con el esquema del bloque.

La resolución es la de los layouts adaptativos de zout, que viven en `@zuccadev-labs/zuix-zui/adaptive`
(`resolveAdaptive`, `resolveTemplate`, `sizeClassFor`, `templateVars`, `nodeStyle`), y el marcado, el de
`AdaptiveLayout` ([Layouts adaptativos](./13-layouts-adaptativos.md)): `.z-adaptive > .z-adaptive__grid` con las
plantillas de las cinco clases en variables, y cada hijo como `.z-adaptive__item` con `data-item`,
`--z-place-<clase>`, `--z-order-<clase>` y `data-hidden-in`. La especificación del nodo va además en
`data-z-adaptive`. El lienzo coloca con la hoja de zout; para que el orden del DOM siga al visual, hidrata también
con `@zuccadev-labs/zuix-zout/dom`.

## Las salidas

```ts
import { toHTML, toTrustedHTML, renderToDOM } from "@zuccadev-labs/zuix-zui/editor";
import { toReact } from "@zuccadev-labs/zuix-zui/editor/react";

toHTML(doc, { catalog });                    // cadena con el marcado de html.json
el.innerHTML = toTrustedHTML(doc, { catalog });  // bajo require-trusted-types-for 'script'
const view = renderToDOM(doc, container, { catalog });  // construye el DOM e hidrata con zui/dom
toReact(doc, { catalog, components: { ...zui, ...zout } });
```

- **Escapado.** El texto y los valores de atributo se escapan al escribir; las etiquetas y los nombres de atributo
  son fijos; los valores de enumeración se reducen a los admitidos aunque el documento no se haya validado; y las
  URL de `href` y `src` pasan por `safeUrl`, que solo deja rutas relativas, `http(s)`, `mailto`, `tel` y, en
  imágenes, `data:` de mapa de bits. Escapar entidades no neutraliza un `javascript:`; filtrarlo, sí.
- **CSP.** `toTrustedHTML` pasa por la política `zuix-zui`. `renderToDOM` no la necesita: construye los nodos con
  la API del DOM y escribe los estilos con la API de estilos, así que tampoco pide `style-src-attr`. Solo el
  marcado de un bloque `preset`, que es del paquete, entra por la política.
- **Idioma y hora.** La salida no depende del idioma de la máquina: las fichas dan formato con `locale` si la llevan y, si
  no, con el `lang` del documento (`en-US` sin él). La zona horaria tampoco cambia nada, salvo en los relojes, las cuentas
  atrás y las agendas sin `timeZone`, que enseñan la hora local. Hay una prueba que lo compara entre `en-US`/UTC y
  `de-DE`/Asia/Tokyo.
- **Comportamiento.** `renderToDOM` llama a `init()` y `hydrate()` de `zui/dom`. Para los layouts de zout con
  comportamiento: `hydrate: [defaultHydrator, zoutHydrate]`, con un `zoutInit()` al cargar (son `hydrate` e `init` de `@zuccadev-labs/zuix-zout/dom`).
- **React.** Sin `components`, los bloques `template` salen con el mismo árbol que `toHTML`. Con ellos, cada
  bloque sale con su componente del binding. `toReact` no usa hooks: sirve en un Server Component. Con Trusted Types,
  el marcado de un `preset` y el de una ficha de datos sin su componente pasan por la política `zuix-zui`.

`fromHTML(html)` hace el camino contrario para los bloques del conector: importa texto pegado o una página
sencilla y lista lo que no reconoce en lugar de inventarlo.

## El puente

El lienzo es un documento dentro de un iframe que pinta la página; el editor es la página que lo contiene.

```ts
// Dentro del iframe (canvas.html).
import { createCanvas } from "@zuccadev-labs/zuix-zui/editor";
createCanvas({ container: document.querySelector("#page"), catalog, allowedOrigins: ["https://editor.example.com"] });

// En el editor.
import { connectCanvas } from "@zuccadev-labs/zuix-zui/editor";
const frame = document.querySelector("iframe");   // <iframe sandbox="allow-scripts" src="https://…/canvas.html">
const canvas = await connectCanvas(frame, { origin: "null" });
canvas.on("changed", ({ document, canUndo, warnings }) => save(document));
await canvas.request("load", { document: doc });
```

### Seguridad

1. El editor crea un `MessageChannel` y envía el saludo (`hello`) con un puerto a `iframe.contentWindow`.
2. El lienzo solo lo acepta si viene de `window.parent` y de un origen de `allowedOrigins`. La comparación es
   exacta (con la API `Origin` donde existe, con `URL` si no): ni prefijos, ni comodines, ni el origen opaco
   `"null"`, que comparten todos los iframes con sandbox.
3. Todo lo demás viaja por el puerto, que solo tienen las dos partes. Un mensaje con otra forma o con otra
   versión se descarta y se cuenta (`canvas.rejected`), sin respuesta.

Recomiendo el lienzo con `sandbox="allow-scripts"` y sin `allow-same-origin`: el código de la página no puede
leer el editor ni sus credenciales. Con origen opaco el editor no puede fijar el destino del saludo, que sale con
`"*"`; por eso lleva solo el puerto y la versión. `allowedOrigins` va fijo en el código del lienzo: quien carga el
iframe no debe poder elegir a quién obedece. Con origen opaco las fuentes y los módulos se piden con CORS: el
lienzo de la demostración usa scripts clásicos y no carga `fonts.css`.

### Mensajes

Cada mensaje es `{ protocol: "zuix-editor", version: 1, type, id?, replyTo?, payload }`. `request()` numera la
petición y espera la respuesta con su `replyTo`; un `error` la rechaza con su `code`, su texto y sus incidencias.

| Del editor al lienzo | Carga | Respuesta |
|---|---|---|
| `hello` | `{ zuix, protocolVersion }` y el puerto | `ready` |
| `load` | `{ document }` (se migra si es anterior) | `changed` |
| `insert`, `move` | `{ node, at }`, `{ id, at }` con `at = { parent, slot?, index }` | `changed` |
| `remove` | `{ id }` | `changed` |
| `update` | `{ id, props?, style?, text?, name?, hidden? }` (`null` quita) | `changed` |
| `adapt` | `{ id, sizeClass, patch: { order?, hidden?, area?, span?, variant?, props? } }` | `changed` |
| `select`, `hover` | `{ id }` o `{ id: null }` | `selected`, `hovered` |
| `undo`, `redo` | `{}` | `changed` o `error` |
| `theme` | `{ brand?, theme?, skin?, tokens? }` (`skin: null` quita el [estilo visual](./20-estilos-visuales.md)) | `themed` |
| `viewport` | `{ sizeClass?, width?, pointer? }` (`null` vuelve a medir) | `viewportChanged` |
| `measure` | `{ parent?, slot? }` | `dropTargets` |
| `measureAreas` | `{ parent? }` | `areaTargets` |

| Del lienzo al editor | Carga |
|---|---|
| `ready` | Versiones de zuix, protocolo, documento y catálogo |
| `selected` | `{ id, path, type, rect }`: el clic en el lienzo también selecciona |
| `hovered` | `{ id, type, rect }` |
| `changed` | `{ document, reason, canUndo, canRedo, warnings }` |
| `error` | `{ code, message, issues? }` |
| `dropTargets` | Puntos de anclaje para soltar: hueco, índice, orientación y línea |
| `areaTargets` | Áreas de cada layout adaptativo en la clase actual, con su caja |
| `themed`, `viewportChanged` | Lo que quedó aplicado |

- El lienzo guarda el documento y su historial (`core/undo`, con fusión de los cambios seguidos de una misma prop).
  Un cambio que deja el documento inválido se rechaza; los avisos de accesibilidad no lo impiden y llegan en
  `warnings`.
- Las capas de selección y de paso del puntero viven fuera del contenedor, en la capa superior, inertes. El
  documento pintado solo lleva `data-z-node` en la raíz de cada bloque; `toHTML` no lo escribe.
- En el lienzo, arrastrar una pieza de un `AdaptiveLayout` y soltarla sobre otra área la mueve a esa área en la
  clase de vista previa.

## Marca

```ts
const brand = createBrandEditor(catalog.tokens, "dazlabs");
brand.set("accent", "#1d4ed8", "light");     // [] o los problemas: tipo, rango, caracteres
canvas.request("theme", { tokens: brand.cssVariables("light") });
brand.contrast();                             // { ok, failures, pending } con las reglas de pnpm tokens
download(brand.export());                     // archivo de marca validado con brand.schema.json
```

Cada token del catálogo trae su tipo (color, longitud, duración, número, fuente, sombra, curva…), su ámbito (de
tema, de escala o de componente) y, si es una medida, su rango. La medida de contraste es la de `pnpm tokens`
sobre los mismos datos: la matriz de texto sobre superficies, los pares declarados, el no texto y los usos reales
de las hojas de zui y zout, también con cada acento con nombre (`accent` en la medida). `pnpm check` comprueba que da las
mismas medidas que tokens. El archivo exportado se convierte en CSS con [`zuix-brand`](./19-marca-propia.md).

## El editor del repositorio

Si no quieres escribir un editor, [`editor/`](https://github.com/zuccadev-labs/zuix/tree/main/editor) es uno completo sobre
este conector. No está publicado en npm: se usa desde una copia del repositorio.

```
pnpm install
pnpm edit:page ../my-app/home.json --brand ../my-app/acme.brand.json --public ../my-app/public
```

Imprime una dirección local que se abre en el navegador del mismo equipo. La página se guarda sola en ese archivo, que
se crea con el primer cambio si no existía. `--brand` abre tu archivo de marca para editarlo, `--css` añade una hoja tuya, `--public`
permite elegir las imágenes de esa carpeta y subir otras (quedan en su `img/`), y `--port` fija el puerto.

- **Sobre la página.** Se arrastran bloques desde el panel, se mueven por la página y el texto se escribe con doble clic.
  Al final de la página, un botón añade columnas vacías y otro, secciones ya montadas. Cada bloque tiene sus pestañas de
  contenido, estilo y ajustes avanzados; hay historial, vista previa por tamaños y un menú con el botón derecho.
- **Por zonas.** En un layout, el bloque se queda en la zona donde lo sueltas. Las zonas que aún no tiene se añaden desde su
  pestaña de contenido.
- **Tu marca.** Con `--brand`, el panel Marca cambia la paleta, los colores de cada tema, la letra, las medidas y cualquier
  otro token. La página lo enseña con la misma hoja que genera [`zuix-brand`](./19-marca-propia.md), y el contraste se mide en
  los dos temas mientras trabajas. El archivo se guarda aunque algo no llegue; la hoja no se genera hasta que llegue. Si el
  archivo no existe, se crea a partir de la marca de serie que elijas. Un color nuevo en la paleta, un acento con nombre o una
  fuente propia se escriben en el archivo.
- **Sin arrastrar.** Un clic en el panel inserta el bloque, y el menú y la estructura lo mueven.
- **A la vez que un agente.** Los dos editáis el mismo archivo y cada uno ve lo que guarda el otro; si coincidís, el
  editor pregunta qué versión conservar. El agente puede pedir el bloque que tienes elegido, así que basta con decirle
  «cambia este». No hay servidor MCP. Las instrucciones del agente están en
  [Editar una página](../agents/05-paginas.md).
- **Comprobar sin abrirlo.** `node editor/dist/cli.mjs check home.json` valida la página, por ejemplo en CI, y
  `node editor/dist/cli.mjs blocks` lista los bloques.
- **Lo que no hace.** No edita componentes `.tsx` existentes ni admite píxeles o CSS sueltos: los valores son los de los
  tokens. El contenido de un gráfico, un reloj o un tablero se cambia en el panel; los seis bloques de preset
  (`Toast`, `Tour`…) se colocan, pero su contenido no se edita.

## Escribir un adaptador

Un adaptador traduce entre el modelo del editor y este. Lo que tiene que hacer:

1. **Paleta.** Leer `catalog.blocks` y ofrecer los que tengan presets. Insertar es `withNewIds(preset.node)`.
2. **Inspector.** Generar los controles de `props.properties` por `x-control`, con `default` y `enum`; los huecos
   de `slots` como zonas; `style` con las listas de `catalog.style`; lo adaptativo por clase.
3. **Lienzo.** Servir una página con `createCanvas` y conectarla con `connectCanvas`. Las cajas que devuelve el
   lienzo son coordenadas del iframe: se suman a su posición.
4. **Guardar.** El documento que llega en `changed`. Al abrir, `migrateDocument` y `validateDocument`.
5. **Publicar.** `toHTML` para HTML estático, `renderToDOM` para una página sin framework, `toReact` para React.

El ejemplo [`examples/editor-canvas`](https://github.com/zuccadev-labs/zuix/tree/main/examples/editor-canvas) hace
todo esto en unas 370 líneas, sin estilo de producto: `node examples/editor-canvas/build.mjs` y abrir su
`index.html` desde un servidor. El editor del propio repositorio,
[`editor/`](https://github.com/zuccadev-labs/zuix/tree/main/editor), usa el mismo puente con una interfaz completa y
guarda en un archivo del proyecto.

## Lo que no he comprobado

- Un editor de terceros encima. El del repositorio usa el puente en Chromium, Firefox y WebKit, pero otro puede pedir
  mensajes que aquí no están.
- Las áreas como zonas de soltar se miden sobre las pistas resueltas de la rejilla (`gridTemplateColumns` y
  `gridTemplateRows` calculados); con `measure: "viewport"` la vista previa por clase no cambia el ancho de la
  ventana del lienzo, solo el del contenedor, y ese layout sigue a la ventana.
