# Zout

`@zuccadev-labs/zuix-zout` es el paquete de layouts y ventanas dinámicas. Resuelve la estructura de la
pantalla; no dibuja contenido. Usa los tokens para medidas y material, y depende de
`@zuccadev-labs/zuix-zui` para los estilos base.

## Piezas

| Pieza | Qué hace | Origen |
|---|---|---|
| `Shell` | Estructura general: barra de título, rail, sidebar, área principal, inspector | AppShell de zutool |
| `Rail`, `RailItem` | Barra estrecha de navegación principal | zutool |
| `Sidebar`, `SidebarSection`, `SidebarItem`, `SidebarTrigger` | Navegación secundaria en acordeón, plegable a iconos, con items que llevan contador, acción y submenú | zutool |
| `SidePanel` | Andamiaje de panel: título, cuerpo con desplazamiento, pie | zutool |
| `SplitPane`, `Pane` | Paneles divididos con divisores arrastrables | zutool |
| `TabStrip` | Pestañas de trabajo con cierre y alta, grupos de color, indicadores y reordenación | zutool |
| `PaneHeader` | Cabecera de panel: icono, título, línea secundaria y acciones en una barra de herramientas | Propio |
| `PaneLayout` | Mosaico de paneles redimensionables: dividir, mover, cerrar y arrastrar un panel al borde de otro; maximizar, soltar archivos, franja, panel acoplado y tono de grupo por panel | Propio |
| `FloatingPanel` | Ventana flotante no modal que se arrastra y se redimensiona con puntero o teclado | Propio |
| `TitleBar` | Cabecera para ventanas sin marco. Es un `<header>` | zutool |
| `ResizeHandle` | Tirador de redimensionado | zutool |
| `Page`, `PageHeader`, `PageSection`, `Container` | Página con cabecera y secciones | El design system de un proyecto privado anterior |
| `Grid`, `Stack`, `Inline` | Rejilla intrínseca, pila y fila | `ui-glass` |
| `Float` | Insignia, punto o contador sobre la esquina o el borde de otro elemento. Solo CSS | Propio |
| `Navbar`, `NavigationMenu` | Barra de navegación de un sitio (flotante, `dock` o de borde a borde) y menús con paneles. Sin punto de corte fijo: si la fila no cabe, los enlaces pasan a un cajón | Propio |
| `BottomNavigation` | Navegación de móvil: de tres a cinco destinos con icono y etiqueta | Propio |
| `SiteFooter` | Pie de un sitio: marca, columnas de enlaces, redes y franja legal | Propio |
| `SkipLink` | Enlace para saltar al contenido; lleva el foco al destino aunque no sea enfocable | Propio |
| `AppBar` | Barra de aplicación superior (pequeña, mediana o grande); la grande pliega el título a la fila superior al desplazar | Propio |
| `DashboardLayout`, `SettingsLayout`, `ProfileLayout`, `KanbanLayout` | Layouts de página para un dashboard (filtros fijos), ajustes (navegación con anclas y barra de guardar), un perfil y un tablero | Propio |
| `AuthLayout` | Página de acceso: tarjeta de cristal sobre el lienzo o dividida con un lado de imagen | Propio |
| `DocsLayout` | Página de documentación: navegación, artículo, índice que marca la sección que se lee y paginación | Propio |
| `LandingLayout`, `LandingHero`, `LandingSection` | Página de presentación con cabecera, rejilla de funciones, llamada a la acción y pie | Propio |
| `MailLayout` | Carpetas, lista de mensajes y lectura; en estrecho, una vista cada vez | Propio |
| `ChatLayout` | Lista de conversaciones, conversación y detalles; en estrecho, una pila que puede seguir el historial del navegador. `variant="widget"` es un asistente flotante | Propio |
| `AdaptiveLayout`, `AdaptiveItem` | Layout adaptativo: una plantilla de áreas por clase de tamaño y piezas con área, orden y visibilidad por clase. Ver [Layouts adaptativos](./13-layouts-adaptativos.md) | Propio |
| `AdaptiveSwitch` | Una variante de un componente por clase de tamaño, elegida con CSS hasta medir | Propio |
| `AdaptiveTabs`, `AdaptiveTable`, `AdaptiveToolbar` | Pestañas ↔ select o barra inferior, tabla ↔ tarjetas y barra ↔ menú «más», por clase de tamaño | Propio |

## Uso

```tsx
import "@zuccadev-labs/zuix-zout/styles.css";
import { useState } from "react";
import { Shell, Sidebar, Page, PageHeader, Grid } from "@zuccadev-labs/zuix-zout";

const [navOpen, setNavOpen] = useState(true);

<Shell
  skipLinkLabel="Skip to content"
  closeWhenOverlay
  sidebar={{ label: "Navigation", open: navOpen, onOpenChange: setNavOpen, content: <Sidebar>…</Sidebar> }}
>
  <Page header={<PageHeader title="Overview" />}>
    <Grid min={200}>…</Grid>
  </Page>
</Shell>
```

En una ventana estrecha la sidebar es un cajón y empieza cerrada: pon un botón que llame a `setNavOpen(true)`.

Si solo usas parte de `zout`, carga [las hojas de su familia](./06-frameworks.md#estilos-e-iconos-todo-por-familia-o-por-componente)
en lugar de `styles.css`.

El `Shell` ocupa el alto de su contenedor (`height: 100%`) y no lo calcula él. Si el contenedor no tiene un alto
fijado, el `Shell` crece con su contenido: se desplaza el documento entero en lugar del área principal, y la
`Sidebar` se estira hasta el alto de la tabla más larga. En una app de pantalla completa, da alto a toda la cadena,
desde `html` hasta la raíz donde montas la app:

```css
html,
body,
#root {
  block-size: 100%;
  margin: 0;
}
```

Si el `Shell` va dentro de otra pieza (un panel, una demo), dale a esa pieza un alto: fijo, `100dvh` o el que le
toque en su rejilla.

Dentro del `Shell`, el área principal (`.z-shell__main`) no desplaza (`overflow: hidden`): lo que desplaza es `Page`
(`.z-page`, `overflow-y: auto`). Pon el contenido de cada pantalla dentro de un `Page`. Un `Container` o un `div`
puestos directamente en el `Shell` no desplazan, y lo que no cabe queda cortado por debajo. Patrones completos en [Montar una pantalla](../agents/02-pantallas.md).

## Principios

1. **Diseño intrínseco.** Los layouts se adaptan a su contenedor, no al tamaño de la pantalla. `Grid`
   calcula sus columnas a partir de un ancho mínimo de celda, y `.z-shell` es un contenedor de consultas.
2. **Medidas por token.** Anchos de rail, sidebar e inspector, alto de cabecera y separación son
   tokens. Una marca puede cambiarlos.
3. **Material en el marco.** El cristal va en rail, sidebar, cabeceras y cajones. Para texto denso,
   `surface="solid"` o un `Pane`.
4. **Paneles con foco visible.** El panel activo se marca con borde de acento; los demás se atenúan.

## Regiones y encabezados

| Qué | Cómo |
|---|---|
| Cabecera de la aplicación | `TitleBar` es un `<header>` (región `banner`). `as="div"` lo evita cuando ya hay otro |
| Contenido principal | El `Shell` pinta un `<main>`. Con shells anidados o varios en la página, `mainAs="div"` o `"section"` en los que no son el principal |
| Saltar al contenido | `skipLinkLabel` añade un enlace que aparece al enfocarlo y lleva al área principal (WCAG 2.4.1). Es opcional: sin la prop no hay enlace |
| Jerarquía de títulos | `PageHeader` usa `h1` y `PageSection` `h2`; `headingLevel` los cambia cuando la página vive dentro de otra |
| Títulos de panel | En `PaneHeader` y `PaneLayout` el título es texto y no entra en el esquema de encabezados. Con `headingLevel` (de 2 a 6) es un encabezado de ese nivel y con tamaño de título. Sin React, el mismo marcado: `<h3 class="z-paneheader__title">` |

## Comportamiento responsive

Con `mode: "auto"` (por defecto) el `Shell` mide su propio ancho:

| Ancho del shell | Sidebar | Inspector |
|---|---|---|
| 1180 px o más | Acoplada | Acoplado |
| De 880 a 1179 px | Acoplada | Cajón |
| Menos de 880 px | Cajón | Cajón |

Los cortes se cambian con `sidebarBreakpoint` e `inspectorBreakpoint`. Por debajo de 600 px, si la sidebar es un
cajón, el `Rail` deja su columna y se muestra dentro de él; ese corte es `railBreakpoint` (`data-rail-breakpoint` sin
React). En modo cajón el resto de la
pantalla queda inerte y Escape o el velo lo cierran. Escape no cierra el cajón si hay un `<dialog>` o un
popover abierto por encima: lo gestiona esa capa.

Antes de medirse (HTML de servidor, o antes de `init()`), un panel `auto` que no cabe no se muestra: una
ventana estrecha no enseña un instante los paneles acoplados.

### Cerrar los paneles al pasar a cajón

Con `closeWhenOverlay`, un panel abierto que pasa a cajón se cierra, y al volver a caber recupera cómo estaba
acoplado. Vale para la sidebar y el inspector, y cuenta también la primera medida: un inspector que en una ventana
estrecha nace como cajón empieza cerrado. Por defecto está desactivado y el `Shell` no toca `open`.

```tsx
const [navOpen, setNavOpen] = useState(true);
const [detailsOpen, setDetailsOpen] = useState(true);

<Shell
  closeWhenOverlay
  sidebar={{ label: "Navigation", open: navOpen, onOpenChange: setNavOpen, content: <Sidebar>…</Sidebar> }}
  inspector={{ label: "Details", open: detailsOpen, onOpenChange: setDetailsOpen, content: <SidePanel title="Details">…</SidePanel> }}
>
  …
</Shell>
```

Si el panel lleva `open`, manda la aplicación: el `Shell` no puede cambiarlo y lo pide con `onOpenChange` del
panel, `false` al pasar a cajón y el estado que tenía acoplado al volver a caber. Lo pide aunque `open` ya valga
eso, para que un `open` derivado (`detailsOpen && !fullWidth`) no esconda un estado que también hay que cerrar.
Sin `onOpenChange`, un panel controlado no cambia. Sin `open`, el `Shell` lleva el estado él mismo.

`onOpenChange` también recibe `false` cuando el velo o Escape cierran el cajón, así que con él no hace falta
`onCloseOverlay`; si se pasan los dos, se llaman los dos.

Antes de esta prop se hacía a mano con `onModeChange`, que sigue disponible para adaptar los botones que abren
los paneles:

```tsx
const onModeChange = (next: { sidebar: ShellPanelMode; inspector: ShellPanelMode }) => {
  if (next.inspector === "overlay") setDetailsOpen(false);
};
```

En el modo sin framework es el comportamiento por defecto y no tiene atributo: un panel que pasa a cajón se
cierra y recupera su estado al volver a caber, salvo que la aplicación cancele `z:modechange` (ver
[Eventos](#eventos)).

Un panel con `adaptive` (ajustes por clase de tamaño) deja de usar los cortes en px: cada clase dice si es
`docked`, `drawer` o `rail` (acoplado y con la `Sidebar` plegada a iconos), o si se oculta. El `Shell` escribe la
clase medida en `data-size-class`. Está en [Layouts adaptativos](./13-layouts-adaptativos.md#las-que-vienen-hechas).

## Opciones de cada pieza que conviene conocer

- **`Container`**: `width` (`sm`, `md`, `lg`, `xl`, `content`, `prose` o `full`) y `gutter` (`fluid`, `stage` o `none`).
- **`ChatLayout`**: `history` (`data-history`) une la pila de vistas con el botón Atrás; sin React, un botón con
  `data-z-chat-view="list"` cambia de vista. F6 salta entre paneles.
- **`PaneLayout`**: cada panel admite `banner`, `dock` (un panel acoplado abajo, de `dockSize` px, 160 por defecto), `tone`
  y `header: false`. `onDockSizeChange` avisa de su alto, `onDropExternal(id, data, edge)` acepta archivos y texto
  soltados, y `maximizedId` con `onMaximizedChange` añade maximizar al menú.
- **`TitleBar` en una ventana sin marco**: `dragRegion="data-tauri-drag-region"` marca la raíz y sus huecos para que
  arrastren la ventana. `regionProps` pone atributos en cada región; `bodyProps` y `mainProps`, en el cuerpo y el área
  principal del `Shell`.
- **`SidebarSection`**: `icon`, `chevron`, `countWhen`, `foldProps` y `unmountWhenClosed`.

Los valores de cada prop están en su página de [Componentes](/components).

## Teclado y puntero

- Los divisores de `SplitPane` y los `ResizeHandle` se enfocan y se mueven con las flechas. En un divisor, Inicio y Fin
  lo llevan a su mínimo y a su máximo; en un `ResizeHandle`, Inicio vuelve a `defaultSize`, si lo tiene. Cada uno declara con `aria-controls` el panel que redimensiona.
- Doble clic en un `ResizeHandle` lo devuelve a su tamaño por defecto; en un divisor de `SplitPane`, reparte
  a partes iguales los dos paneles vecinos. Es la alternativa de un solo toque al arrastre (WCAG 2.5.7); un
  tamaño arbitrario sigue pidiendo arrastre o teclado.
- `TabStrip` cambia de pestaña con flechas, Inicio y Fin, y cierra la pestaña activa con Supr. El botón de
  cierre mide 24 × 24 px y es una ayuda de puntero: no entra en el orden de tabulación, porque un `tablist`
  solo admite pestañas. Un lector de pantalla táctil no puede cerrar pestañas desde la tira; si tu aplicación
  lo necesita, ofrece el cierre también dentro del panel.
- Solo arrastra el botón principal del ratón.
- Con `dir="rtl"` los cajones, los tiradores y las flechas siguen la dirección de escritura. Los lados de un
  tirador se nombran `start` y `end`.
- Con puntero grueso la zona de agarre de tiradores y divisores crece a 40 px sin cambiar la línea dibujada.

## Reglas de uso

1. Una pantalla usa un `Shell` principal. Si anida otro, el interior lleva `mainAs`.
2. Las pantallas no definen anchos fijos para las zonas del `Shell`.
3. La separación se pide por paso de la escala (`gap={4}`).

## Idiomas

`ChatLayout`, `DocsLayout`, el velo del `Shell` y el nombre accesible de `Page` («Page content» si no pasas `label`) tienen sus textos en
`@zuccadev-labs/zuix-zout/locales/<id>` (`en`, `es`, `pt`, `fr`, `de`). Dentro de un `LocaleProvider` de zui los cargan solos; para que salgan desde el primer pintado, pasa el
paquete en `messages` junto al de zui. `loadZoutLocale(id)` los carga y registra por adelantado, fuera de un componente; sale de la raíz de
React. `zout/dom` no traduce: los textos van en tu marcado, y el del velo, en `data-close-label`. Ver
[Idiomas](./14-idiomas.md).

## Relación con zudocs

El sitio de documentación no usa `Shell`: aplica el mismo material y las mismas medidas como estilo
sobre la estructura del tema de Docusaurus. Dentro de las páginas sí se usan `Grid`, `Stack` e `Inline`.

## Sin React: `@zuccadev-labs/zuix-zout/dom`

El mismo marcado que produce el binding (`zout/html.json`) funciona en HTML plano o en cualquier
framework con `@zuccadev-labs/zuix-zout/dom`. Los cálculos (modos, límites, reparto) salen de `zout/src/logic.ts`,
que usan también los componentes de React.

```html
<body class="z-root z-canvas" data-z-dom>
  <div class="z-shell z-canvas z-root" id="app">…</div>
  <script type="module">
    import { init } from "@zuccadev-labs/zuix-zui/dom";
    import { init as initLayouts } from "@zuccadev-labs/zuix-zout/dom";   // sin bundler: zout/dist/zout.dom.js
    init();
    initLayouts();
  </script>
</body>
```

Solo actúa dentro de un contenedor `[data-z-dom]`. Aplicación completa de ejemplo:
`examples/html/shell.html`.

### Marcado y atributos

| Pieza | Marcado | Atributos |
|---|---|---|
| `Shell` | `.z-shell >` `header.z-titlebar` (opcional) y `.z-shell__body >` `.z-shell__rail`, `aside.z-shell__side`, `main.z-shell__main`, `aside.z-shell__inspector` | En `.z-shell`: `data-sidebar-breakpoint`, `data-inspector-breakpoint` y `data-rail-breakpoint` (880, 1180 y 600), `data-close-label`. En cada `<aside>`: `hidden` (cerrado), `data-panel-mode="auto\|docked\|overlay"` |
| Abrir y cerrar | Cualquier botón | `data-z-shell-toggle="sidebar\|inspector"` (más `data-z-shell="#id"` si está fuera del shell); `data-z-close` dentro de un panel lo cierra solo cuando es cajón |
| `ResizeHandle` | `.z-resize[role=separator][data-side]`, hijo del panel | `data-side="start\|end"` (sigue la dirección de escritura) o `top`, `bottom`; `aria-valuemin`, `aria-valuemax`, `aria-controls`, `data-default-size`, `data-step`; `data-z-resize="#id"` si el panel no es su padre; `data-var="--x"` para escribir una variable. `hydrate()` completa un `.z-resize` escrito solo con su clase |
| `SplitPane` | `.z-split[data-direction] >` `.z-split__pane` (con `flex-grow`) y `.z-split__divider` | `data-min-fraction` (0.1) |
| `TabStrip` | `.z-tabstrip > .z-tabstrip__list > .z-tabstrip__tab >` `.z-tabstrip__select[data-tab-id]` y `.z-tabstrip__close`; `.z-tabstrip__add` | `aria-controls="id"` en la pestaña muestra y oculta su panel; `data-new-title="Untitled"` en el botón de alta crea pestañas sin código |
| `SidebarSection` | `.z-sidebar__section > .z-sidebar__head > .z-sidebar__fold` y `.z-sidebar__body` | `data-open`, `aria-expanded`, `hidden` |
| `Sidebar` plegable | `.z-sidebar[data-collapsed]` y un botón `.z-sidebar__trigger[aria-controls]` | `data-shortcut` (Ctrl/⌘+B). Plegada, usa el tooltip y el popover de `@zuccadev-labs/zuix-zui/dom`: hay que cargarlo también |
| `TabStrip` reordenable | `.z-tabstrip[data-reorderable]`, `.z-tabstrip__status[role=status]`, `.z-tabstrip__chip` por grupo | `data-moved-label` con `{title}`, `{position}` y `{total}` |
| `FloatingPanel` | `.z-floatpanel[role=dialog]` con `.z-floatpanel__header`, `__handle`, `__resize` y `__close` | `data-strategy="absolute"` lo acota a su contenedor; `data-min-width`, `data-min-height`; `data-z-panel="#id"` en un botón lo abre |
| `PaneLayout` | `.z-panelayout` con `.z-split` anidados y `.z-panelayout__pane[data-pane-id]`; en el cuerpo, `.z-panelayout__body` con `__banner`, `__content` y `__dock` | `data-pane-action="move-left\|move-right\|move-up\|move-down\|close\|split-right\|split-down\|maximize"` en los items de su menú (`data-maximize-label` y `data-restore-label` cambian el texto del item); `data-tone` en el panel; `data-drop-external` en el mosaico acepta archivos y texto |
| Navegación de sitio | `.z-navbar`, `.z-navmenu`, `.z-skiplink`, `.z-bottomnav` | Los mismos atributos que produce el binding (`zout/html.json`) |
| `AdaptiveLayout` | `.z-adaptive > .z-adaptive__grid > .z-adaptive__item` | `data-reorder="dom\|visual"`, `data-measure="window"`, `data-transition`; en cada pieza, `data-item` y `data-hidden-in`; la colocación, en variables (`--z-areas-*`, `--z-place-*`, `--z-order-*`) |
| `AdaptiveSwitch` | `.z-adaptive-switch > .z-adaptive-switch__variant` | `data-variant` y `data-classes` (clases en que se muestra) en cada variante |
| Panel adaptativo del `Shell` | El `<aside>` | `data-adaptive`, `data-drawer-in`, `data-rail-in`, `data-hidden-in` |

El módulo escribe el mismo estado que React: `data-mode`, clase `z-shell__drawer`, `role="dialog"`,
`aria-modal`, `inert` en lo que queda bajo el velo, `button.z-shell__scrim`, `--z-shell-panel-width`,
`flex-grow` y `aria-valuenow`, `data-selected` y `aria-selected`. La diferencia: un panel cerrado no se
retira del documento, queda con `hidden`.

Un panel que pasa a cajón se cierra, y al volver a caber recupera cómo estaba acoplado: es lo que en React
hace `closeWhenOverlay`, aquí sin atributo y siempre activo salvo que se cancele `z:modechange`. Abrir un panel
cierra el otro si está en cajón. Escape, el velo y `data-z-close` cierran el cajón; el foco entra en él
al abrirse y vuelve al botón que lo abrió.

### Funciones

```js
import {
  init, hydrate, dispose,
  setPanelOpen, togglePanel, closeDrawers, getShellModes,
  resizeTo, getSplitSizes, setSplitSizes,
  selectWorkTab, closeWorkTab, addWorkTab, moveWorkTab, setTabGroupCollapsed, setSectionOpen,
  setSidebarCollapsed, setSidebarItemOpen,
  openFloatingPanel, closeFloatingPanel, setFloatingPanelRect,
  getPaneLayout, setPaneLayout, splitLayoutPane, setPaneMaximized, neighbor,
  setChatView, setChatWidgetOpen,
  setAdaptiveTemplates, setAdaptiveItem, getAdaptiveTemplates,
  sizeClassOf, observeSizeClass, sizeClassFor, SIZE_CLASSES, adaptiveTransition,
} from "@zuccadev-labs/zuix-zout/dom";

setPanelOpen(shell, "inspector", true);
getShellModes(shell);                        // { sidebar: "docked", inspector: "overlay" }
setSplitSizes(split, [0.3, 0.7]);
addWorkTab(strip, { id: "notes", title: "Notes", icon: "document-text", controls: "screen-notes" });
hydrate(container);                          // tras insertar marcado nuevo o cambiar `hidden` a mano
dispose(container);                          // antes de retirar un bloque: suelta sus observadores
setChatView(chat, "details");                // ChatLayout estrecho: list, conversation o details
setChatWidgetOpen(widget, true);             // ChatLayout variant="widget"
sizeClassOf(layout);                         // { sizeClass: "medium", width: 712, pointer: "fine", hover: true }
setAdaptiveItem(item, { area: "aside", adaptive: { compact: { hidden: true } } });
```

Los layouts adaptativos tienen su núcleo en la raíz del paquete y, para usarlo sin React ni DOM (el editor, el
servidor), en `@zuccadev-labs/zuix-zui/adaptive`:
`SIZE_CLASSES`, `SIZE_CLASS_NAMES`, `sizeClassFor`, `sizeClassIndex`, `isSizeClass`, `inputClassOf`,
`resolveAdaptive`, `resolveAll`, `pickForClass`, `resolveTemplate`, `resolveNodes`, `areaRows`, `areaRects`,
`validateTemplate`, `validateAdaptive`, `visualOrder`, `readingOrder`, `domOrderFor`, `orderMismatch`,
`templateVars`, `nodeStyle`, `splitOverflow` y `adaptivePanel`; y, con DOM, `sizeClassOf` y `adaptiveTransition`.
El hook es `useSizeClass` y su contexto, `SizeClassContext`. Todo se explica en
[Layouts adaptativos](./13-layouts-adaptativos.md).

Las funciones que usan por dentro `AppBar` y `DocsLayout` salen también de la raíz de React:
`appBarProgress(scroll, distance)` da el avance 0…1 del pliegue de la barra y `activeSection(tops, line, atEnd)`, la
sección que se está leyendo. Los textos por defecto de `ChatLayout` están en `CHAT_LAYOUT_LABELS`.

`neighbor(layout, id, side, rtl)` da el panel vecino de un `PaneLayout` hacia `left`, `right`, `up` o `down`, calculado
sobre el árbol y sin medir el documento. Sale de la raíz y de `/dom`, para enlazar atajos propios:

```js
const next = neighbor(getPaneLayout(mosaic), current, "right");
// El foco va al primer control del panel (en un terminal, su textarea).
if (next) mosaic.querySelector(`[data-pane-id="${next}"] .z-pane__body`)?.querySelector("textarea, input, [tabindex]")?.focus();
```

`setPaneMaximized(layout, id)` maximiza un panel (`null` lo restaura): cubre el mosaico y los demás siguen en el
documento, ocultos e inertes.

### Eventos

Burbujean y se pueden cancelar con `preventDefault()`; cancelado, el módulo no toca el DOM y decide la
aplicación.

| Evento | Dónde | `detail` | Si se cancela |
|---|---|---|---|
| `z:modechange` | `.z-shell` | `{ sidebar, inspector }`, cada uno `docked` u `overlay` | Los paneles no se cierran ni se recuperan solos |
| `z:open`, `z:close` | El `<aside>` | | (informativos) |
| `z:resize` | `.z-resize` | `{ size }` en px | No se escribe el tamaño |
| `z:resize` | `.z-split` | `{ sizes, index }` | No se mueve el divisor |
| `z:select` | `.z-tabstrip` | `{ id }` | No cambia la pestaña |
| `z:close` | `.z-tabstrip` | `{ id }` | No se retira; por defecto se retira la pestaña, se oculta su panel y se activa la vecina |
| `z:add` | `.z-tabstrip` | | No se crea la pestaña de `data-new-title` |
| `z:change` | `.z-sidebar__section` | `{ open }` | (informativo) |
| `z:change` | `.z-sidebar` | `{ collapsed }` | (informativo) |
| `z:change` | `.z-sidebar__item` con submenú | `{ open }` | (informativo) |
| `z:reorder` | `.z-tabstrip` | `{ ids }` | No cambia el orden |
| `z:grouptoggle` | `.z-tabstrip` | `{ id, collapsed }` | (informativo) |
| `z:change` | `.z-floatpanel` | `{ x, y, width, height }` | (informativo) |
| `z:open` | `.z-floatpanel` | | (informativo) |
| `z:close` | `.z-floatpanel` | | El panel no se cierra |
| `z:layout` | `.z-panelayout` | `{ layout }` | (informativo) |
| `z:split` | `.z-panelayout` | `{ id, direction }` | La aplicación llama a `splitLayoutPane` con el panel nuevo |
| `z:close` | `.z-panelayout` | `{ id }` | No se cierra el panel |
| `z:maximize` | `.z-panelayout` | `{ id }`, `null` al restaurar | (informativo) |
| `z:dropexternal` | `.z-panelayout[data-drop-external]` | `{ id, dataTransfer, edge }` | (informativo: la aplicación decide qué hacer con lo soltado) |
| `z:select` | `.z-bottomnav` | `{ value }` | No se mueve `aria-current` |
| `z:viewchange` | `.z-chat-layout` | `{ view }`: `list`, `conversation` o `details` | No cambia la vista ni el historial |
| `z:open`, `z:close` | `.z-chat-layout[data-variant="widget"]` | | (informativos) |
| `z:sizeclass` | `.z-adaptive`, `.z-adaptive-switch` | `{ sizeClass, previous, width, pointer, hover }`; en el switch, también `variant` | En el layout, no se reordena el DOM |
| `z:ordermismatch` | `.z-adaptive[data-reorder="visual"]` | `{ sizeClass, dom, visual, readingFlow }` | No se avisa por consola |

`z:modechange` se emite al medir por primera vez, dentro de `init()`: quien quiera el primer aviso se
suscribe antes, o lee `getShellModes(shell)`. Los `z:resize` de un `SplitPane` anidado llegan también
al exterior: se distinguen con `event.target`.

## Lo que no he comprobado

- Safari real, pantallas táctiles reales y lectores de pantalla. Las suites corren en el Chrome del sistema
  y en los motores Firefox y WebKit de Playwright, con táctil emulado.
- En `zout/dom`: tiradores en los bordes `top` y `bottom`, y más de un shell en la misma página.
