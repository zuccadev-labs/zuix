# Tokens

`@zuccadev-labs/zuix-tokens` es la fuente única de los valores de diseño. Iconos, componentes, layouts y
documentación leen de aquí. Una marca es un archivo JSON: en tu proyecto lo compila el comando `zuix-brand`
([Marca propia](./19-marca-propia.md)); en este repositorio va en `tokens/brands/`.

## Tres niveles

| Nivel | Qué contiene | Variable CSS | Quién lo edita |
|---|---|---|---|
| Primitivo | Paleta en bruto de la marca | `--zp-red-500` | La marca |
| Semántico | Propósito | `--z-accent`, `--z-surface`, `--z-fg` | La marca, al asignar primitivos |
| Componente | Uso concreto | `--z-card-bg`, `--z-button-radius` | El sistema; rara vez la marca |

Los componentes solo leen tokens semánticos y de componente. Nunca primitivos; la auditoría de estilo lo
comprueba.

## Familias

| Familia | Tokens |
|---|---|
| Texto | `fg`, `fg-prose`, `fg-muted`, `fg-subtle`, `fg-on-accent`, `canvas-fg`, `canvas-fg-muted` |
| Superficie | `surface`, `surface-2`, `surface-3`, `surface-solid`, `overlay`, `inset`, `line`, `line-strong`, `row-hover` |
| Acento | `accent`, `accent-hover`, `accent-soft`, `accent-text`, `accent-solid`, `accent-solid-hover`, `accent-ring` |
| Estado | `success`, `warning`, `danger`, `info`, cada uno con `-soft`, `-text` y `-solid` |
| Material | `glass-bg`, `glass-border`, `glass-highlight`, `glass-specular`, `glass-shadow`, `glass-blur`, `glass-blur-elevated`, `glass-saturate`, `canvas`, `canvas-gradient` |
| Tipografía | `font-display`, `font-sans`, `font-mono`, `text-*`, `weight-*`, `leading-*`, `tracking-*` |
| Espaciado | `space-0` a `space-20`, con los intermedios `space-0-5` (2 px), `space-1-5` (6 px), `space-2-5` (10 px), `space-3-5` (14 px), `space-7`, `space-9` y `space-14` |
| Forma | `radius-xs`, `sm`, `md`, `lg`, `xl`, `panel`, `full` |
| Elevación | `shadow-sm`, `md`, `lg` |
| Movimiento | `duration-press`, `fast`, `normal`, `slow`; `ease-standard`, `out`, `emphasized`, `exit`, `spring` |
| Capas | `layer-sticky`, `overlay`, `menu`, `dialog`, `popover`, `tooltip`, `toast`, `top`; y `layer-below` y `layer-raised` para el apilamiento dentro de un componente |
| Layout | `rail-width`, `sidebar-width`, `inspector-width`, `header-height`, `shell-gap`, `stage-pad-x`, `stage-pad-y`, `content-max`, `prose-max`, `touch-target`; los anchos y las clases de tamaño, `container-*` y `size-*` ([Layouts adaptativos](./13-layouts-adaptativos.md)); y los del sitio de documentación, `docs-*` |
| Componente | `focus-width`, `focus-offset`, `focus-ring`, `scrim`, `control-height-xs`, `sm`, `md`, `lg`, `control-radius-sm`, `control-radius`, `control-radius-lg`, `control-bg`, `control-bg-hover`, `control-border`, `control-border-hover`, `field-radius-multiline`, `item-radius`, `button-*`, `card-*`, `panel-radius`, `popup-*`, `tooltip-bg`, `glass-rim`, `reading-bg`, `code-*`, `calendar-*`, `icon-glass-*` (el acabado de cristal de los iconos, [Zicon](./02-zicon.md#acabado-de-cristal)) |
| Componente, por pieza | `elevation-1` a `elevation-3`, `media-*`, `wallpaper-*`, `chart-*`, `heatmap-*`, `event-*`, `timegrid-*`, `otp-matrix-*`, `port-*`, `node-canvas-min-height`, `theme-switch-*` |

La lista completa, con su valor por marca y tema, está en `tokens.json` y en la página [Tokens](/tokens).

### Qué token de color va en cada sitio

El color de marca y los de estado tienen tres usos y un token para cada uno. Mezclarlos es la forma más
frecuente de perder contraste.

| Uso | Token | Contraste que garantiza |
|---|---|---|
| Relleno, borde, icono, indicador | `accent`, `success`, `warning`, `danger`, `info` | 3:1 contra la superficie que lo rodea |
| Texto de color y enlaces | `accent-text`, `success-text`, `warning-text`, `danger-text`, `info-text` | 4.5:1 sobre todas las superficies y sobre su propio fondo `-soft` |
| Fondo con texto encima (botón primario, insignia sólida) | `accent-solid`, `success-solid`, `warning-solid`, `danger-solid`, `info-solid` | 4.5:1 con `fg-on-accent` en los dos temas |
| Fondo tenue de un aviso o una insignia | `accent-soft`, `success-soft`… | El texto que va encima es el `-text` correspondiente |

Los `-text` son el color original mezclado con `fg` hasta llegar al mínimo; los `-solid`, mezclado con negro.
El anillo de foco (`accent-ring`, y con él `focus-ring`) usa `accent-text`, opaco: llega a 3:1 sobre
cualquier superficie. Los componentes lo dibujan como contorno, `outline: var(--z-focus-width) solid
var(--z-accent-ring)` con `outline-offset: var(--z-focus-offset)`: sigue al radio de la pieza y se mantiene
con colores forzados. `focus-ring` (sombra doble) queda para quien ya lo usaba.

### Escala tipográfica y forma

Los tamaños de texto van en `rem`, así respetan el tamaño de letra que la persona fije en el navegador:
`text-body` (14 px a tamaño normal) para la interfaz, `text-reading` (16) para el cuerpo de un documento,
`text-code` (13) para el código. Los titulares (`text-lead`, `text-display-sm`, `text-display`,
`text-display-lg`) crecen con el viewport entre un mínimo y un máximo, nunca más de 2,5 veces el mínimo.

Botones, campos, selects, pestañas y segmentados son rectángulos de esquinas redondeadas, no píldoras, con
radios concéntricos por tamaño: `control-radius-sm` (8 px), `control-radius` (10) y `control-radius-lg`
(12). En una pista con opciones, el radio de la pista es el de la opción más el relleno. `radius-full` queda
para lo circular: avatar, punto, interruptor, radio.

### Objetivo táctil

`touch-target` es el objetivo táctil mínimo. Vale `0px` y pasa a `40px` cuando el puntero principal es el
dedo (`@media (pointer: coarse)`). `control-height-xs`, `control-height-sm` y `control-height-md` se definen
como `max(24px, touch-target)`, `max(28px, touch-target)` y `max(34px, touch-target)`: con ratón miden 24, 28
y 34 px; en un teléfono, 40, igual que `control-height-lg`.
Para conservar los tamaños de ratón en táctil: `:root { --z-touch-target: 0px }` después de `tokens.css`.

## Marcas incluidas

| Marca | Acento | Fuentes | Origen |
|---|---|---|---|
| `dazlabs` (por defecto) | `#E74327` | DM Sans, JetBrains Mono | Manual de marca DAZLABS, sobre el material de zutool |
| `zutool` | `#FF6118` | DM Sans, JetBrains Mono | Tokens de zutool |
| `zenith` | Índigo | Geist, Geist Mono | La creé para el piloto local de zudocs sobre Zenith; usa la familia base |
| `zuccadev` | `#4AB9E7` (cian) | Unbounded, Hanken Grotesk, JetBrains Mono | Marca personal de zuccadev, tomada de su letrero de neón: cian, lavanda y rojo sobre azul noche |

La marca por defecto se fija en `tokens/config.json`. Cómo crear una: en tu proyecto,
[Marca propia](./19-marca-propia.md); en este repositorio, [Cambiar de marca](../agents/01-marca.md).

### Fuentes

La familia base de la suite es **Geist** con **Geist Mono** (licencia OFL 1.1, variables): es la que lleva una
marca sin tipografía propia y la de la plantilla de [Cambiar de marca](../agents/01-marca.md). Una marca con
identidad declara la suya: `dazlabs` y `zutool` usan DM Sans también en los titulares, y `zuccadev`, Unbounded en los
titulares y Hanken Grotesk en el texto (las cargan `@fontsource-variable/unbounded` y
`@fontsource-variable/hanken-grotesk`, más `@fontsource-variable/jetbrains-mono` para el código).

Los tokens declaran la pila (`font-display`, `font-sans`, `font-mono`), con alternativas del sistema detrás.
Sin cargar los archivos de fuente, el texto cae en `ui-sans-serif`, `system-ui` y `ui-monospace`: cómo
cargarlos está en [Cargar las fuentes](#cargar-las-fuentes). El sitio de documentación autoaloja las de su
marca (ver [zudocs](./05-zudocs.md#fuentes)).

### Cargar las fuentes

Cada marca tiene una hoja opcional con sus `@font-face`: `@zuccadev-labs/zuix-tokens/fonts/<marca>.css`. Se
importa junto a los tokens:

```css
@import "@zuccadev-labs/zuix-tokens/css/dazlabs.css";
@import "@zuccadev-labs/zuix-tokens/fonts/dazlabs.css";
```

Por el paraguas es `@zuccadev-labs/zuix/tokens/fonts/<marca>.css`. Sin bundler se enlaza
`node_modules/@zuccadev-labs/zuix-tokens/dist/fonts/<marca>.css`: los `.woff2` van en `dist/fonts/files/`,
con rutas relativas a la hoja.

| Marca | Familias | `.woff2`, latin | `.woff2`, latin y latin-ext |
|---|---|---|---|
| `dazlabs` | DM Sans (texto y titulares), JetBrains Mono | 77 kB | 111 kB |
| `zenith` | Geist Variable, Geist Mono Variable | 53 kB | 84 kB |
| `zuccadev` | Hanken Grotesk Variable, Unbounded Variable (titulares), JetBrains Mono Variable | 126 kB | 279 kB |
| `zutool` | DM Sans Variable (texto y titulares), JetBrains Mono Variable | 77 kB | 111 kB |

Los pesos son los de los archivos de `@fontsource-variable` 5.3.1.

Qué trae cada hoja:

- Solo la primera familia de cada pila, la que pide la marca. `zutool` nombra Plus Jakarta Sans detrás de
  DM Sans, para las letras vietnamitas que DM Sans no tiene; no se incluye: si la aplicación las necesita, la carga
  ella (`@fontsource-variable/plus-jakarta-sans`, subconjunto `vietnamese`).
- Fuentes variables (un archivo cubre todos los pesos), estilo normal. La cursiva la sintetiza el navegador.
- Dos subconjuntos por familia, `latin` y `latin-ext`, cada uno con su `unicode-range`: el navegador solo
  descarga el segundo si la página tiene un carácter de ese rango («ą», «ő»). Con texto en español solo baja
  el primero.
- `font-display: swap`: el texto se pinta enseguida con la fuente del sistema y cambia cuando llega la de la
  marca.
- El nombre de familia de cada `@font-face` es el mismo que usan los tokens (`"DM Sans"`, `"Geist Variable"`):
  no hay que tocar ningún token.

Los archivos salen de los paquetes `@fontsource-variable/<familia>` de npm al generar los tokens; cada familia
lleva su licencia SIL OFL 1.1 en `dist/fonts/licenses/`. Una familia que no exista en `@fontsource-variable`
no entra en la hoja, y `pnpm tokens` lo avisa.

Quien prefiera cargarlas por su cuenta (otro CDN, otros subconjuntos, la cursiva) no importa la hoja y declara
sus `@font-face` con el mismo nombre de familia que la pila de la marca.

## Acento por aplicación

Varias aplicaciones con la misma marca pueden distinguirse por el color de acento sin salir de ella. La marca
declara sus acentos con nombre en `accents`, con un color por tema (literal o `{p.primitivo}`):

```json
{
  "name": "acme",
  "accents": {
    "inventory": { "dark": "#22C55E", "light": "#15803D", "solid": { "dark": "#15803D" } }
  }
}
```

Y la aplicación lo elige con `data-accent`, en `<html>` o en un contenedor:

```html
<html data-brand="acme" data-accent="inventory">
<section data-accent="inventory">…</section>
```

El color del ejemplo es inventado. En un descendiente funciona igual que en `<html>`: un panel puede llevar
otro acento que el resto de la página.

Poner `--z-accent` a mano no basta: las variables que se calculan a partir de él (`accent-text`,
`button-primary-bg`, `focus-ring`…) ya están resueltas en `:root` y un descendiente las hereda calculadas.
Por eso el build genera, para cada acento y tema, un bloque `[data-accent="<nombre>"]` que vuelve a declarar
todos los tokens que dependen del acento: la familia (`accent`, `accent-hover`, `accent-solid`,
`accent-solid-hover`, `accent-text`, `accent-soft`, `accent-ring`), `fg-on-accent` y lo que se calcula con
ellos (`focus-ring`, `button-primary-*`, `button-tonal-*`, `card-hue`, `card-tinted-bg`, `calendar-now`,
`heatmap-*`…). La lista sale del grafo de referencias del contrato, no de una lista escrita a mano. Los valores
de la familia de cada acento, con el `fg-on-accent` elegido, están en `tokens.json` (`brands.<marca>.accents`).

Cómo se deriva cada token:

| Token | Valor con un acento con nombre |
|---|---|
| `accent` | El color del acento en ese tema |
| `accent-solid`, `accent-text` | La fórmula de la marca para su acento principal en ese tema; `solid` o `text` del acento la sustituyen |
| `accent-hover`, `accent-solid-hover`, `accent-soft`, `accent-ring` | La fórmula de la marca o, si la marca les da un valor fijo (un primitivo), la del contrato |
| `fg-on-accent` | El de la marca, blanco o el `fg` oscuro de la marca: el primero con el que pasa todo el contraste |

El contraste de cada acento se mide en el build con los mismos pares que el acento principal: la matriz de
texto sobre superficies, los pares declarados (`fg-on-accent` sobre `accent-solid` y sobre los demás
`-solid`, `accent-text` sobre `accent-soft`), los que usan las hojas de `zui` y `zout`, y los 3:1 de bordes,
indicadores y anillo de foco. Si un acento no llega, `pnpm tokens` falla con el acento, el tema y los pares:

```
✗ acme: acento "inventory", tema dark: <n> pares no llegan a su mínimo ni con fg-on-accent blanco ni con el fg oscuro de la marca (el mejor, #ffffff):
    fg-on-accent sobre accent-solid: <razón> (mín. 4.5)
    …
    Ajusta el color del acento en ese tema o declara "solid" o "text" para ese tema.
```

Un acento claro en el tema oscuro casi siempre necesita su `solid`, igual que el acento principal de las
marcas incluidas: `fg-on-accent` lo comparten todos los fondos `-solid`, así que pasar a texto oscuro no suele
ser una salida.

`data-accent` solo acepta los acentos que declara la marca activa; un nombre que la marca no tiene no cambia
nada. En el [modo compat](./10-compatibilidad.md#modo-compat) los bloques del acento salen con las mezclas
de color ya calculadas, como el resto de los tokens.

Lo probé en Chromium, Firefox y WebKit con una marca de prueba, en `<html>` y en un descendiente y en los dos
temas. Ninguna marca incluida declara acentos todavía. El modo compat con acentos solo lo cubren pruebas
unitarias; no lo he abierto en un navegador antiguo. Un color arbitrario en `--z-accent` no está soportado: no pasa por la validación de contraste.

## Temas y preferencias del sistema

Claro y oscuro redefinen los tokens semánticos. Se elige con `data-theme` en `<html>`; sin ese atributo se
sigue `prefers-color-scheme`.

| Preferencia | Qué cambia en los tokens |
|---|---|
| `pointer: coarse` | `touch-target` pasa a 40 px |
| `prefers-contrast: more` | `fg-muted` pasa a `fg`, líneas y bordes de control se refuerzan, y el cristal y el degradado del fondo se vuelven opacos |
| `forced-colors: active` | Se retiran el degradado del fondo y el destello del cristal, que el sistema no fuerza, y los iconos de cristal vuelven a ser planos (`icon-glass-on` a 0, `icon-glass-flat` a 1) |

`prefers-reduced-motion` y `prefers-reduced-transparency` se atienden en las hojas de `zui` y `zout`, no en
los tokens ([Accesibilidad](./09-accesibilidad.md)).

## Salidas

`pnpm tokens` genera `tokens/dist/` y valida. Nadie edita `dist/` a mano.

| Archivo | Se importa como | Para qué |
|---|---|---|
| `tokens.css` | `@zuccadev-labs/zuix-tokens/tokens.css` | Todas las marcas: la de por defecto en `:root`, las demás con `data-brand` |
| `brands/<marca>.css` | `…/css/<marca>.css` | Una sola marca en `:root` |
| `tailwind.css` | `…/tailwind.css` | Puente a utilidades de Tailwind 4 (`@theme inline`) |
| `docusaurus.css` | `…/docusaurus.css` | Mapa a las variables del tema clásico de Docusaurus |
| `tokens.json` | `…/tokens.json` | Todo el contrato, para herramientas y agentes |
| `dtcg/<marca>.<tema>.tokens.json` | `…/dtcg/<archivo>` | Formato Design Tokens (DTCG 2025.10), un archivo autocontenido por marca y tema |
| `fonts/<marca>.css` | `…/fonts/<marca>.css` | Los `@font-face` de la marca, con sus `.woff2` ([Cargar las fuentes](#cargar-las-fuentes)) |
| `fonts/dots.css` | `…/fonts/dots.css` | La fuente del [estilo de puntos](./20-estilos-visuales.md#el-estilo-de-puntos) |
| `skins.css` | `…/skins.css` | Los [estilos visuales](./20-estilos-visuales.md) de `data-skin`. Se genera desde `tokens/src/skins.json` |
| `compat/<proyecto>.css` | `…/compat/<proyecto>.css` | Capa de compatibilidad: variables antiguas de un proyecto como alias de tokens ([Migración](./07-migracion.md)) |

### Tailwind 4

```css
@import "tailwindcss";
@import "@zuccadev-labs/zuix-tokens/css/dazlabs.css";
@import "@zuccadev-labs/zuix-tokens/tailwind.css";
```

Cada token queda como utilidad (`bg-surface`, `text-accent-text`, `bg-success-solid`, `rounded-panel`). La
variante `dark:` sigue al tema de los tokens: `data-theme="dark"` o, sin atributo, el sistema. zuix no usa
Tailwind; el puente está para las aplicaciones que sí. Lo probé con Tailwind 4.3 en un proyecto mínimo, no
en una aplicación completa.

### Design Tokens (DTCG)

Los archivos de `dtcg/` siguen el formato del
[Design Tokens Community Group](https://www.designtokens.org/tr/2025.10/format/), versión 2025.10. Los
colores van con espacio y componentes; lo que el formato no expresa (`clamp()`, `max()`, degradados,
unidades `em` y `ch`) viaja con su valor CSS dentro de `$extensions`, bajo la clave
`io.github.zuccadev-labs.zuix`. Los validé con `@terrazzo/parser` 2.10. Sirven para llevar los tokens a Figma o a
otra herramienta que lea el formato; no los he importado en ninguna.

## Validación

`pnpm tokens` (o `zuix-brand`, con tu propia marca) falla, con la marca, el tema y el par exactos, si:

- a una marca le falta un token obligatorio, define uno que solo existe en un tema o tiene una referencia
  circular; cada marca se comprueba además contra `schema/brand.schema.json`;
- un token de texto no llega a 4.5:1 sobre alguna superficie (la matriz completa texto × superficie);
- un par que usan de verdad las hojas de `zui` y `zout` no llega a su mínimo: 4.5:1 en texto, 3:1 en iconos,
  indicadores y bordes de control. Los pares se leen de las propias hojas;
- el anillo de foco o el borde de un control no llegan a 3:1 contra lo que los rodea;
- un acento con nombre no llega a cualquiera de los mínimos anteriores ([Acento por aplicación](#acento-por-aplicación));
- una capa de compatibilidad deja una variable antigua sin destino.

Las superficies translúcidas se componen sobre el fondo de la aplicación, incluidos los extremos de su
degradado: es una cota conservadora. Hoy son 2384 comprobaciones entre las cuatro marcas y los dos temas,
y pasan todas. Por qué lo mido así: [Accesibilidad medida](../investigations/09-accesibilidad-medida.md).

## Reglas

- Un token que solo usa una aplicación se queda en esa aplicación.
- No se añade un token si uno existente expresa lo mismo.
- Texto de color con `-text`, fondo con texto con `-solid`. El color sin sufijo no lleva texto.
