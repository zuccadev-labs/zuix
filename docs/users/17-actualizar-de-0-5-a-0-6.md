# Actualizar de 0.5 a 0.6

La `0.6.0` trae dos cambios de marcado que pueden romper a quien escribió selectores o pruebas sobre él. Los dos
salen de la auditoría de accesibilidad de la versión ([Accesibilidad](./09-accesibilidad.md)): el marcado anterior
no era conforme y no había forma de corregirlo sin cambiarlo. El HTML que cambia es el que
produce el binding, así que con React solo se revisan pruebas y selectores. La línea 0.6 trae además cambios de
comportamiento y de aspecto: [Otros cambios que se notan](#otros-cambios-que-se-notan). El detalle de cada cambio está en el `CHANGELOG.md` de su paquete.

## Lista rápida

Búsquedas que encuentran lo que hay que revisar en el código de una aplicación y en sus pruebas:

```
grep -rnE 'z-composer__input[^ ]*\[role|role="combobox"' src/ tests/   # el campo de Composer ya no es combobox
grep -rnE "z-composer__input.*aria-expanded" src/ tests/
grep -rnE "nav\.z-mail-layout__folders|z-mail-layout__folders" src/ tests/
grep -rn "data-measuring" src/                                          # reglas propias sobre la medida del Navbar
```

## `Composer` y `PromptInput`: el campo ya no es un combobox

Con menciones (`mentions`), el `<textarea>` del campo llevaba `role="combobox"` y `aria-expanded`. ARIA en HTML no
admite ese rol en un `textarea`, y algunos lectores de pantalla lo anunciaban mal. Ahora:

| Atributo | 0.5 | 0.6 |
|---|---|---|
| `role` | `combobox` | Ninguno: es un cuadro de texto |
| `aria-expanded` | `true` o `false` | No se pone |
| `aria-controls` | Siempre, aunque la lista no existiera | Solo con la lista abierta |
| `aria-autocomplete`, `aria-haspopup`, `aria-activedescendant` | Igual | Igual |

Que la lista se abre, y con cuántas sugerencias, se anuncia por la región viva compartida («3 suggestions», en el
idioma activo: es el texto `mentionResults` de las etiquetas). El teclado no cambia: ↑ y ↓ eligen, Intro o Tab
insertan y Escape cierra.

Qué revisar:

- **Pruebas de extremo a extremo** que buscan el campo por rol (`getByRole("combobox")`): búscalo por su nombre como
  cuadro de texto (`getByRole("textbox", { name: "Message" })`).
- **Comprobaciones de `aria-expanded`** en el campo: mira si existe la lista (`.z-composer__mentions`, `role="listbox"`)
  o si el campo tiene `aria-controls`.
- **Sin React**, el campo lo genera el módulo: no hay marcado que cambiar.

## `MailLayout`: un solo `<nav>` para las carpetas

El contenedor de las carpetas era siempre un `<nav>` con `foldersLabel`. Con un `NavList` dentro, que ya es un
`<nav>`, quedaban dos navegaciones anidadas con el mismo nombre. Ahora:

- Si `folders` trae su propia navegación (un `NavList` o un `<nav>`, también dentro de un fragmento), el contenedor
  es un `<div class="z-mail-layout__folders">`, sin nombre: el nombre es el de esa navegación.
- Si no, sigue siendo `<nav class="z-mail-layout__folders" aria-label="…">` con `foldersLabel`.

La clase no cambia, así que los estilos propios que la usan sin la etiqueta (`.z-mail-layout__folders`) siguen
valiendo. Revisa los que escriben `nav.z-mail-layout__folders`.

**Sin React**, el marcado lo escribe la aplicación: usa `<div class="z-mail-layout__folders">` cuando dentro va un
`<nav>`, y `<nav class="z-mail-layout__folders" aria-label="Folders">` cuando dentro va una lista u otro contenido.

## `Navbar`: reglas propias con `data-measuring`

Desde la `0.6.1`, `data-measuring` sigue puesto un fotograma pintado después de medir, ya con `data-collapsed` en su
sitio: así el cajón no se anima al medir, que era lo que provocaba el bucle de medidas de la `0.6.0`. Una regla
propia del tipo `.z-navbar[data-collapsed]:not([data-measuring])` que cambie el tamaño de la barra (ocultar un botón,
cambiar un margen) hace que ese fotograma y el siguiente midan distinto, y el bucle vuelve. Escríbela con
`[data-collapsed]` a secas: la medida ya quita `data-collapsed`, así que mide la fila entera igual que antes. Es lo
mismo que hace la hoja de zout desde la `0.6.1`.

```css
/* Antes */
.site-nav[data-collapsed]:not([data-measuring]) .site-nav__cta { display: none; }
/* Ahora */
.site-nav[data-collapsed] .site-nav__cta { display: none; }
```

## Otros cambios que se notan

| Desde | Qué cambia | Qué revisar |
|---|---|---|
| 0.6.0 | Un clic en una tarjeta de `KanbanBoard` la abre (`onOpen`, `z:open`); antes solo Intro | Si ya la abrías con tu propio clic, quítalo |
| 0.6.0 | El encuadre inicial de `NodeCanvas` no pasa de 1 y se repite si cambia el tamaño del lienzo | Capturas y grafos de pocos nodos, que se ven algo más pequeños |
| 0.6.0 | En `Breadcrumb` plegado, una miga con `href` es un enlace | Pruebas que la buscaban como botón |
| 0.6.0 | El nombre por defecto de `Page` y del velo de `Shell` sigue el idioma de `LocaleProvider` | Pruebas que buscan «Page content» o «Close panel» |
| 0.6.0 | Los enlaces que llegan como dato y las descargas descartan esquemas como `javascript:` | Enlaces con un esquema propio |
| 0.6.2 | `arrow-top-right-on-square` y `arrow-top-left-on-square` tenían el dibujo cruzado, y 14 iconos se ven más grandes | Si usabas uno por el dibujo del otro, cámbialo; quita tus ampliaciones |
| 0.6.2 | La marca `zutool` pasa a DM Sans | Si cargas tú las fuentes, carga DM Sans Variable |
| 0.6.4 | El esquema de marca rechaza `url()` y las funciones fuera de su lista | Tus propios archivos de marca |

## Lo que se añade sin romper nada

No hace falta tocar nada para seguir igual, pero conviene saberlo:

- **`headingLevel`** en `CalendarHeatmap`, `HabitCalendar`, `SlotPicker`, `Artifact`, `KanbanBoard`, `ApprovalCard`,
  `MessageList` (separadores de día), `ActivityFeed` y `ReviewSummary`. Por defecto, el nivel de siempre (`h3`, o
  `h4` en `ApprovalCard`). Sin React, `data-heading-level` en la raíz de los que generan su título.
- **`mainAs`** en `AuthLayout`, como el de `Shell`: dentro de un `Shell`, `mainAs="section"` evita dos `<main>`.
- **`DataTable`**: la fila de filtros es de `<td>` en lugar de `<th>`. La hoja y el modo sin framework aceptan los
  dos, así que el marcado escrito a mano con `<th>` sigue funcionando.

## Comprobar el resultado

1. Pasa las pruebas de extremo a extremo que tocan el campo de `Composer` o de `PromptInput` y las carpetas de
   `MailLayout`.
2. Con un lector de pantalla, escribe `@` en un `Composer` con menciones: tiene que anunciar cuántas sugerencias hay
   y leer la opción activa al moverte con las flechas.
