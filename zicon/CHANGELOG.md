# Cambios de @zuccadev-labs/zuix-zicon

Formato: [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Versionado: semver, con la misma
versión en toda la suite ([Versionado](https://github.com/zuccadev-labs/zuix/blob/main/docs/package/01-versionado.md)).

## [Sin publicar]

## [0.6.8] - 2027-01-01

### Añadido

- 31 iconos propios; el set pasa de 366 a 397:
  - Edición de texto: `heading-1`, `heading-2`, `heading-3`, `pilcrow`, `text-type`, `quote`, `text-quote`, `hash` y
    `grip-vertical`.
  - Archivos: `save`, `document-link`, `folder-link`, `folder-magnifying-glass`, `folder-tree` y `photo-slash`.
  - Flujos y conexiones: `workflow`, `git-fork`, `cable`, `plug`, `activity` y `robot`.
  - Integraciones y datos: `webhook`, `stream`, `live-stream`, `rss`, `code-braces`, `queue`, `hub` y `pipeline`.
  - Paneles: `panel-right` y `panel-top`.

  19 tienen macizo propio. En los tres `heading-*`, `text-type`, `text-quote`, `hash`, `grip-vertical`, `activity`,
  `webhook`, `stream`, `rss` y `code-braces`, `solid` es el mismo dibujo.

### Cambiado

- En la tabla de emojis, 💾 pasa de `arrow-down-tray` a `save` y 🔌 de `power` a `plug`. 🤖 es nuevo: `robot`.

### Corregido

- Los círculos y curvas de los iconos propios salían algo cuadrados, por ejemplo las ruedas de `car` y el centro de `target`. Ahora
  son redondos; el tamaño y el grosor no cambian.

## [0.6.7] - 2026-12-30

### Documentación

- `README.md` y `AGENTS.md`: `registerAppIcons` para los logotipos de la aplicación.

## [0.6.6] - 2026-12-27

Sin cambios en este paquete. La versión sube para seguir alineada con la suite.

## [0.6.5] - 2026-12-27

### Añadido

- `--z-icon-tone` en un contenedor da el tono a los `<z-icon>` de cristal que no llevan `tone`, como `--z-icon-effect` con el
  efecto. Admite los mismos cinco tonos; el atributo del icono manda.

## [0.6.4] - 2026-12-26

Sin cambios en este paquete. La versión sube para seguir alineada con la suite.

## [0.6.3] - 2026-12-26

Sin cambios en este paquete. La versión sube para seguir alineada con la suite.

## [0.6.2] - 2026-12-25

### Cambiado

- 14 iconos se ven del tamaño de los demás, con el mismo grosor de trazo: `play`, `pause`, `stop`, `plus`, `minus`,
  `equal`, `divide`, `arrow-up-right`, `arrow-up-left`, `arrow-down-right`, `arrow-down-left`, `ellipsis-vertical`,
  `ellipsis-horizontal` y `x-mark`. Ocupaban 10,4 de 24 y ahora entre 12,5 y 16; los puntos pasan de 1,5 a 2,5 de diámetro. Son
  dibujos propios que sustituyen a los de Dazicon, con los mismos nombres. Si los ampliabas por tu cuenta, quita la
  ampliación. Lo pidió zutool.

### Corregido

- `arrow-top-right-on-square` y `arrow-top-left-on-square` tenían el dibujo cruzado: el icono de enlace externo apuntaba
  a la izquierda. Ahora cada uno apunta a donde dice su nombre. Si usabas uno por el dibujo del otro, cámbialo.

## [0.6.1] - 2026-12-16

Sin cambios en este paquete. La versión sube para seguir alineada con la suite.

## [0.6.0] - 2026-12-16

### Añadido

- Acabado de cristal para los 366 iconos: `effect="glass"` en `<Icon>`, `<z-icon>`, `iconSvg` e `iconElement`
  (`flat`, el de siempre, sigue siendo el valor por defecto y su marcado no cambia). Detrás, la silueta del icono
  con un degradado del tono; delante, la misma silueta como cristal esmerilado con sombra interior y borde de luz;
  encima, el dibujo interior en claro. `tone` elige el degradado (`accent`, `success`, `warning`, `danger`,
  `info`) desde los tokens `--z-icon-glass-*`. `<z-icon>` sin `effect` lee `--z-icon-effect: glass` de su
  contenedor. A 20 px o menos el cristal va sin desenfoque. Con colores forzados vuelve al icono plano. Tipos
  `IconEffect` e `IconTone` en `/core` y `/dom`; `effects` y `tones` en `manifest.json`.

## [0.5.3] - 2026-12-13

Sin cambios en este paquete. La versión sube para seguir alineada con la suite.

## [0.5.2] - 2026-12-09

Sin cambios en este paquete. La versión sube para seguir alineada con la suite.

## [0.5.1] - 2026-12-01

Sin cambios en este paquete. La versión sube para seguir alineada con la suite.

## [0.5.0] - 2026-11-30

### Añadido

- Iconos propios de la aplicación en tiempo de ejecución: `registerAppIcons` y `defineIcon` validan nombre, caja,
  trazados (solo comandos de trazado), pinturas e imagen (`safeImageUrl`), y `parseSvgIcon` lee un SVG dado como
  texto sin `innerHTML` ni `DOMParser` (sirve con Trusted Types). `IconDef` admite `viewBox`, `image` y trazados con
  pintura propia; `<Icon>`, `<z-icon>`, `iconSvg` e `iconElement` los dibujan. La interfaz `CustomIcons` da tipos a
  los nombres propios. `iconParts` e `iconFrame` en `/dom`.

## [0.4.0] - 2026-11-23

### Añadido

- React 18: `Icon` funciona con React 18.2 o posterior además de con React 19 (peer `^18.2.0 || ^19.0.0`). Con
  React 18 va envuelto en `forwardRef` para seguir aceptando `ref`.
- 20 iconos propios, dibujados por mí con el mismo lenguaje de línea que Dazicon y publicados bajo MIT:
  `anchor`, `car`, `cloud-rain`, `cloud-sun`, `compass`, `first-aid`, `fish`, `fuel`, `gauge`, `navigation`,
  `shield`, `ship`, `siren`, `snowflake`, `sunset`, `target`, `tv`, `utensils`, `waves` y `wind`. El set pasa
  de 346 a 366 iconos.
- Categorías `weather` (Clima) y `transport` (Transporte).
- 25 emojis más en la tabla de sustitución (⚓, 🚢, 🧭, 🌊, 🚨, 🎯, 📺…) y alias de uso para los iconos nuevos.
- `manifest.json`: `source` pasa de `"Dazicon"` a `"Dazicon y dibujos propios"`.

## [0.3.0] - 2026-11-21

Sin cambios en este paquete. La versión sube para seguir alineada con la suite.

## [0.2.0] - 2026-11-18

### Cambios incompatibles

- Node 22.12 o posterior (antes, 20). Node 20 terminó su soporte el 2026-04-30.

### Añadido

- `iconElement(name, opciones)` en `@zuccadev-labs/zuix-zicon/dom`: el icono como elemento SVG construido con
  el DOM, sin `innerHTML`.
- `onIconsRegistered(fn)`: avisa cuando se registran iconos.

### Corregido

- `iconSvg` no lanza con un `label` o un `className` que no se puede convertir a texto (un objeto sin
  prototipo): lo trata como vacío.
- `<z-icon>` funciona con Trusted Types (`require-trusted-types-for 'script'`): dibuja con el DOM, no con
  `innerHTML`.
- `<z-icon>` conectado antes de registrar su icono se dibuja al registrarlo. Antes quedaba vacío para
  siempre.
- `<z-icon hidden>` se oculta: el `display: contents` en línea ganaba al atributo.
- `iconSvg()` reduce `variant` a `outline` o `solid` y escapa los trazados: ningún valor llega al marcado sin
  escapar.
- `Icon` con `aria-label` o `aria-labelledby`, sin `label`, ya no lleva `aria-hidden`.
- `size` en `iconSvg()`, `iconElement()` y `<z-icon>` se valida en tiempo lineal. La expresión anterior
  retrocedía de forma cuadrática con una cadena larga de cifras seguida de un carácter inválido: 80 000
  caracteres en el atributo `size` bloqueaban la página unos doce segundos. Un `size` de más de 32 caracteres, o
  que no es número ni cadena, vale 16.
- `iconSvg()` escapa también la comilla simple (`&#39;`) y el valor de `width` y `height`, y no lanza si
  `name`, `label` o `className` llegan sin ser cadenas desde JavaScript sin tipos.
- `sprite.svg` oculta su raíz con el atributo `display="none"` en lugar de `style`: incrustado en una página
  con una política de seguridad de contenido sin estilos en línea, sigue oculto.
- La generación valida cada icono (trazados dentro de la caja, identificador de módulo único y no reservado,
  categoría existente) y que el sprite no repita ids.

## [0.1.0] - 2026-11-14

Primera versión publicada.

### Añadido

- 346 iconos en dos variantes (`outline`, `solid`), caja de 24 × 24, color heredado con `currentColor`.
- `@zuccadev-labs/zuix-zicon`: componente `Icon` de React con el set completo registrado.
- `@zuccadev-labs/zuix-zicon/core`: `Icon` y el registro (`registerIcons`, `getIcon`, `registeredIconNames`) sin datos, para
  incluir solo los iconos que se usen.
- `@zuccadev-labs/zuix-zicon/icons/<nombre>`: un módulo por icono. `@zuccadev-labs/zuix-zicon/all` registra el set completo.
- `@zuccadev-labs/zuix-zicon/dom`: `iconSvg()`, `iconPaths()` y `defineIconElement()`, sin React.
- `@zuccadev-labs/zuix-zicon/element`: define `<z-icon name variant size label>` con el set completo.
- `sprite.svg` (`#nombre` y `#nombre-solid`) y un archivo por icono en `svg/outline/` y `svg/solid/`.
- `manifest.json`: nombre, categoría y palabras clave en inglés y español de cada icono, y 152 emojis
  mapeados a su icono.
- `dist/zicon.element.js`: `<z-icon>` listo para enlazar sin bundler.
- Tipo `IconName`: un nombre que no existe no compila.
- Salida de publicación: ESM compilado módulo a módulo con declaraciones en `dist/esm/`.
- `README.md` en el paquete publicado.
