# Cambios de @zuccadev-labs/zuix

Formato: [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Versionado: semver, con la misma
versión en toda la suite ([Versionado](https://github.com/zuccadev-labs/zuix/blob/main/docs/package/01-versionado.md)).

## [Sin publicar]

## [0.6.8] - 2027-01-01

### Añadido

- Subrutas `/skins.css` (estilos visuales) y `/tokens/fonts/dots.css` (fuente del estilo de puntos).

## [0.6.7] - 2026-12-30

### Documentación

- `README.md`: `/zui/dom/forms`, `/editor` y los paquetes de idioma en la tabla de subrutas.

## [0.6.6] - 2026-12-27

Sin cambios en este paquete. La versión sube para seguir alineada con la suite.

## [0.6.5] - 2026-12-27

### Añadido

- Entradas `./styles/shell.css`, `./styles/layout.css`, `./styles/pages.css`, `./styles/site.css` y `./styles/adaptive.css`: las
  hojas por familia de `@zuccadev-labs/zuix-zout`.
- Entrada `./brand` (`compileBrand`) y comando `zuix-brand`, los de `@zuccadev-labs/zuix-tokens`.

## [0.6.4] - 2026-12-26

Sin cambios en este paquete. La versión sube para seguir alineada con la suite.

## [0.6.3] - 2026-12-26

Sin cambios en este paquete. La versión sube para seguir alineada con la suite.

## [0.6.2] - 2026-12-25

Sin cambios en este paquete. La versión sube para seguir alineada con la suite.

## [0.6.1] - 2026-12-16

### Añadido

- Las hojas por componente de zui también por el paraguas: `@zuccadev-labs/zuix/styles/components/<componente>.css`
  (`button.css`, `date-picker.css`…). Cada una importa la de `@zuccadev-labs/zuix-zui`, así que una aplicación que
  usa el paraguas puede cargar solo lo que pinta sin pasar a los paquetes sueltos. Con `tokens.css` en lugar de
  `styles.css`.

## [0.6.0] - 2026-12-16

### Añadido

- `@zuccadev-labs/zuix/tokens/fonts/<marca>.css` (`dazlabs`, `zutool`, `zenith`, `zuccadev`): las fuentes de cada
  marca, como `@zuccadev-labs/zuix-tokens/fonts/<marca>.css`.

## [0.5.3] - 2026-12-13

### Añadido

- `@zuccadev-labs/zuix/tokens/zuccadev.css`: la nueva marca `zuccadev` sola en `:root`.

## [0.5.2] - 2026-12-09

Sin cambios en este paquete. La versión sube para seguir alineada con la suite.

## [0.5.1] - 2026-12-01

Sin cambios en este paquete. La versión sube para seguir alineada con la suite.

## [0.5.0] - 2026-11-30

### Añadido

- `@zuccadev-labs/zuix/zui/locales/<id>` y `/zout/locales/<id>` (`en`, `es`, `pt`, `fr`, `de`): los paquetes de
  idioma de zui y zout.
- `@zuccadev-labs/zuix/editor`, `/editor/react` y `/editor/catalog`: el conector de editores visuales de zui y su
  catálogo como módulo JSON.
- `@zuccadev-labs/zuix/zui/dom/forms`: reexporta la familia nueva de zui (Cascader, TreeSelect y MaskedInput sin
  framework).
- `@zuccadev-labs/zuix/zui/dom/page`: reexporta la familia nueva de piezas de página de zui.

## [0.4.0] - 2026-11-23

### Añadido

- Peers `react` y `react-dom`: `^18.2.0 || ^19.0.0`. El binding funciona también con React 18.2 o posterior.
- `./styles.compat.css` y `./tokens.compat.css`: el modo compat (Chromium 109, Firefox 115, Safari 15.4) de
  `styles.css` y `tokens.css`, sobre las hojas compat de tokens, zui y zout.
- Subrutas `./zui/dom/time` y `./zui/dom/terminal`: el comportamiento sin framework de las familias de tiempo y de
  terminal y código de `@zuccadev-labs/zuix-zui`.
- Subrutas `./zui/dom/chat` y `./zui/dom/ai`: chat y mensajería, e IA y agentes, sin framework.
- Subrutas `./zui/dom/dashboard` y `./zui/dom/people`: dashboard y tableros, y usuarios y perfiles.
- Subruta `./zui/dom/nodes`: el lienzo de nodos sin framework de `@zuccadev-labs/zuix-zui`.

## [0.3.0] - 2026-11-21

### Añadido

- Subrutas `./zui/dom/core`, `./zui/dom/dates`, `./zui/dom/data`, `./zui/dom/content`, `./zui/dom/agenda`,
  `./zui/dom/charts`, `./zui/dom/color`, `./zui/dom/media` y `./zui/dom/effects`: el comportamiento sin framework
  de `@zuccadev-labs/zuix-zui` por familias.

### Cambiado

- `./zui/dom` deja de figurar en `sideEffects`: como `@zuccadev-labs/zuix-zui/dom`, no hace nada al importarse.

## [0.2.0] - 2026-11-18

El paraguas no tiene código propio: los cambios de esta versión, incluidos los incompatibles, están en el
`CHANGELOG.md` de cada paquete y reunidos en la [guía de actualización](https://github.com/zuccadev-labs/zuix/blob/main/docs/users/08-actualizar-de-0-1-a-0-2.md).

### Cambios incompatibles

- Node 22.12 o posterior (antes, 20). Node 20 terminó su soporte el 2026-04-30.
- Deja de instalarse `radix-ui`, que llegaba por `@zuccadev-labs/zuix-zui`. Un proyecto que solo usa las
  subrutas sin framework ya no instala React.

### Añadido

- Entradas `/zui/dom/carousel-gl`, `/tokens/dazlabs.css`, `/tokens/zutool.css`, `/tokens/zenith.css` (una sola
  marca en `:root`), `/tailwind.css` y `/docusaurus.css`.

## [0.1.0] - 2026-11-14

Primera versión publicada.

### Añadido

- Paquete paraguas: instala `@zuccadev-labs/zuix-tokens`, `@zuccadev-labs/zuix-zicon`,
  `@zuccadev-labs/zuix-zui` y `@zuccadev-labs/zuix-zout` y los reexporta bajo subrutas (`/zui`, `/zui/dom`, `/zout`,
  `/zout/dom`, `/zicon`, `/zicon/core`, `/zicon/dom`, `/zicon/element`, `/zicon/all`, `/styles.css`,
  `/tokens.css`). La entrada raíz exporta los espacios de nombres `zui`, `zout` y `zicon`.
- `react` y `react-dom` 19 son peers opcionales: solo los necesitan `/zui`, `/zout`, `/zicon`, `/zicon/core` y
  la entrada raíz.
