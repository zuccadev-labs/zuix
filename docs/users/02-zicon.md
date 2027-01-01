# Zicon

`@zuccadev-labs/zuix-zicon` es el estándar iconográfico de la suite. La mayor parte sale de Dazicon, el set de
iconos de DAZLABS. El resto son dibujos míos: los hice para un proyecto propio con el mismo lenguaje de línea y
los añadí cuando eché en falta esos conceptos en Dazicon.

## Qué incluye

- **397 iconos** en dos variantes: `outline` y `solid`. 332 de Dazicon y 65 propios.
- Caja de 24 × 24 y color heredado (`currentColor`).
- 22 categorías con etiqueta en español e inglés.
- Palabras clave en ambos idiomas, por forma y por concepto de uso.
- Tabla de sustitución de 178 emojis.

### Los iconos propios

| Categoría | Iconos |
|---|---|
| Clima | `cloud-rain`, `cloud-sun`, `snowflake`, `sunset`, `waves`, `wind` |
| Transporte | `anchor`, `car`, `fuel`, `ship` |
| Mapas | `compass`, `navigation` |
| Seguridad | `shield`, `siren` |
| Otros | `first-aid`, `fish`, `utensils` |
| Gráficos, Símbolos, Dispositivos | `gauge`, `target`, `tv` |
| Edición | `heading-1`, `heading-2`, `heading-3`, `pilcrow`, `text-type`, `quote`, `text-quote` |
| Documentos | `document-link`, `folder-link`, `folder-magnifying-glass`, `folder-tree` |
| Sistema | `save`, `workflow`, `git-fork`, `webhook`, `stream`, `rss`, `code-braces`, `queue`, `hub`, `pipeline` |
| Dispositivos | `cable`, `plug`, `robot` |
| Organización | `panel-right`, `panel-top` |
| Símbolos, Multimedia, Gráficos | `hash`, `grip-vertical`, `photo-slash`, `live-stream`, `activity` |
| Flechas | `arrow-up-right`, `arrow-up-left`, `arrow-down-right`, `arrow-down-left` |
| Matemática | `plus`, `minus`, `equal`, `divide`, `x-mark` |
| Multimedia | `play`, `pause`, `stop` |
| Símbolos | `ellipsis-vertical`, `ellipsis-horizontal` |

Los 14 de las cuatro últimas filas sustituyen desde la 0.6.2 a los de Dazicon con el mismo nombre, que se veían
pequeños: si los ampliabas, quita la ampliación.

Los dibujé con trazo. Para que encajen con Dazicon los convertí a forma rellena con el mismo grosor (1,5 en la
caja de 24) y los escalé a su mismo tamaño. Los comparé a 16, 20 y 24 px con iconos de Dazicon, en claro y
oscuro. Las fuentes con trazo están en `zicon/own/`.

Se pueden explorar en la página [Iconos](/icons).

## Uso con React

```tsx
import { Icon } from "@zuccadev-labs/zuix-zicon";

<Icon name="magnifying-glass" />                 // 16 px, decorativo
<Icon name="trash" size={20} label="Delete" />   // con nombre accesible
<Icon name="bookmark" variant="solid" />
```

| Prop | Valores | Por defecto |
|---|---|---|
| `name` | Un nombre de `manifest.json`; uno inexistente no compila | — |
| `variant` | `outline`, `solid` | `outline` |
| `size` | Número (px) o longitud CSS | `16` |
| `label` | Nombre accesible. Sin él, el icono es decorativo y se oculta a lectores de pantalla | — |
| `effect` | `flat`, `glass` ([Acabado de cristal](#acabado-de-cristal)) | `flat` |
| `tone` | `accent`, `success`, `warning`, `danger`, `info`. Solo cuenta con `effect="glass"` | `accent` |

Un `aria-label` o `aria-labelledby` pasado directamente también vale como nombre: el icono deja de ir con
`aria-hidden`.

## Uso sin React

```html
<script type="module">import "@zuccadev-labs/zuix-zicon/element";</script>

<z-icon name="magnifying-glass"></z-icon>
<z-icon name="trash" size="20" label="Delete"></z-icon>
<z-icon name="bookmark" variant="solid"></z-icon>
```

Los atributos son los de las props. El elemento se dibuja también si se conecta antes de que su icono esté
registrado (lo hace al registrarlo), y respeta `hidden`.

| Forma | Uso | Cuándo |
|---|---|---|
| Elemento | `<z-icon name="bell" variant="solid" size="20" label="Alerts"></z-icon>` | Marcado escrito a mano o en una plantilla |
| Nodo | `iconElement("bell", { size: 20 })` desde `@zuccadev-labs/zuix-zicon/dom` | Código que construye el DOM. No pasa por `innerHTML` |
| Cadena | `iconSvg("bell", { size: 20 })` desde `@zuccadev-labs/zuix-zicon/dom` | Render en servidor o plantillas de texto |
| Sprite | `<svg class="z-icon" width="16" height="16"><use href="sprite.svg#bell"/></svg>` (`#bell-solid` para la variante sólida) | Páginas estáticas con muchos iconos repetidos |
| Archivo | `@zuccadev-labs/zuix-zicon/svg/outline/bell.svg` | Una imagen suelta |

- El color se hereda del texto que lo rodea.
- Tamaños recomendados: 16 en texto y botones, 20 a 22 en recuadros, 28 en estados vacíos.
- `<z-icon>` e `iconElement()` funcionan con Trusted Types activos. `iconSvg()` devuelve una cadena con todos
  sus valores escapados; insertarla con `innerHTML` en una página con Trusted Types exige una política propia
  ([CSP y Trusted Types](./11-csp-y-trusted-types.md)).
- `<use>` hacia un `sprite.svg` externo solo funciona si el sprite se sirve desde el mismo origen que la
  página: es una restricción del navegador. Desde un CDN hay que incrustar el sprite en el documento.

## Acabado de cristal

Cualquier icono del set, y los que registra la aplicación, se puede dibujar con un acabado de cristal: detrás, la
silueta del icono con un degradado del tono, desplazada hacia arriba y a la izquierda y algo girada; delante, la
misma silueta como cristal esmerilado, que deja ver la de atrás desenfocada, con una sombra interior blanca arriba
y un borde de luz; encima, el dibujo interior del icono en claro. Lo saqué del efecto Glass de Figma y lo ajusté
comparando capturas a 16, 24, 48 y 96 px en claro y oscuro.

```tsx
<Icon name="calendar" size={48} effect="glass" />
<Icon name="chart-bar" size={48} effect="glass" tone="success" />
<Icon name="camera" size={48} effect="glass" tone="danger" variant="solid" />
```

```html
<z-icon name="calendar" size="48" effect="glass"></z-icon>
<z-icon name="chart-bar" size="48" effect="glass" tone="success"></z-icon>

<!-- Todos los <z-icon> de dentro, salvo los que lleven effect propio -->
<section style="--z-icon-effect: glass">
  <z-icon name="clock" size="48"></z-icon>
  <z-icon name="bell" size="48" tone="info"></z-icon>
  <z-icon name="user" size="48" effect="flat"></z-icon>
</section>
```

```js
import { iconElement, iconSvg } from "@zuccadev-labs/zuix-zicon/dom";

card.append(iconElement("sparkles", { size: 48, effect: "glass", tone: "warning" }));
const markup = iconSvg("sparkles", { size: 48, effect: "glass" });
```

- **`effect`**: `flat` es el icono de siempre y su marcado no cambia ni un byte. `glass` añade las capas; cada
  icono de cristal pesa unos 4 kB de marcado, frente a 1 kB del plano.
- **`tone`**: el degradado sale de `--z-icon-glass-<tono>-from` y `--z-icon-glass-<tono>-to`, que se apoyan en
  `--z-accent`, `--z-success`, `--z-warning`, `--z-danger` y `--z-info`. Sigue a la marca y al tema. El cristal
  necesita `tokens.css`: sin él, el degradado cae a `currentColor`.
- **`variant`**: con `outline`, el dibujo interior es el trazo del icono; con `solid`, los huecos del macizo.
  El contorno no se dibuja encima: el borde lo pone el propio cristal.
- **`--z-icon-tone`**: en un contenedor, el tono de los `<z-icon>` de cristal que no llevan `tone`:
  `<section style="--z-icon-effect: glass; --z-icon-tone: success">`.
- **`--z-icon-effect` y `--z-icon-tone`**: solo las lee `<z-icon>`, al conectarse y cada vez que cambia uno de sus atributos. Si
  las cambias más tarde en el contenedor, los iconos que ya están dibujados no se enteran; vuelve a
  poner su `effect` o sustitúyelos. En React no hay herencia: `<Icon>` no usa hooks para seguir valiendo en un
  Server Component, y leer el CSS exigiría montar el icono en el cliente. Se pasan `effect` y `tone` en cada icono, o
  desde un valor propio de la aplicación.
- **Tamaño**: a 20 px o menos el cristal va sin desenfoque y con las capas más juntas, porque a ese tamaño el
  desenfoque es menos de un píxel y solo ensucia el borde. El dibujo interior se mantiene. Aun así, el cristal
  luce a partir de 32 px; en texto y botones conviene el icono plano.
- **Colores forzados**: con `forced-colors: active` los tokens apagan el cristal y encienden el icono plano en
  `currentColor`.
- **RTL**: el cristal no se refleja. La luz viene de arriba a la izquierda en las dos direcciones, como las
  sombras de la suite, y el dibujo del icono tampoco se refleja.
- **CSP y Trusted Types**: los colores llegan como atributos de presentación con `var()`, sin `style` ni
  `<style>`. Cada icono trae sus `<defs>` con ids únicos (`useId` en React), así que dos iconos de cristal en la
  misma página no se pisan.

Las capas son SVG puro (degradados, `clipPath`, máscara y filtros `feGaussianBlur` y `feMorphology`), sin
`backdrop-filter`: el cristal deja ver la capa de atrás del propio icono, no lo que haya detrás en la página, y
se ve igual sobre cualquier fondo y en Chromium, Firefox y WebKit.

## Incluir solo algunos iconos

`@zuccadev-labs/zuix-zicon`, `/all` y `/element` registran el set completo: unos 650 kB de trazados sin
comprimir. Una aplicación que necesite menos registra solo los que usa:

```tsx
import { Icon, registerIcons } from "@zuccadev-labs/zuix-zicon/core";
import { trash } from "@zuccadev-labs/zuix-zicon/icons/trash";

registerIcons([trash]);
```

`zui` y `zout` importan desde `@zuccadev-labs/zuix-zicon/core`, así que no arrastran el set. La aplicación
decide: `import "@zuccadev-labs/zuix-zicon/all"` una vez, o un registro parcial. Con registro parcial hay que
incluir también los iconos que dibujan los propios componentes (`x-mark`, `chevron-down`, `check`…): un
icono sin registrar sale vacío y la consola lo avisa.

Para saber cuáles son, registro los de la aplicación, abro cada pantalla con sus menús, listas y diálogos
desplegados y añado los que la consola nombra en `[zicon] "…" no está registrado`. Con Button, Badge, Input,
Select, Combobox, DatePicker, DataTable, Tabs y Modal, los de los componentes son nueve:

```ts
import { registerIcons } from "@zuccadev-labs/zuix-zicon/core";
import { arrowDown } from "@zuccadev-labs/zuix-zicon/icons/arrow-down";
import { arrowUp } from "@zuccadev-labs/zuix-zicon/icons/arrow-up";
import { calendar } from "@zuccadev-labs/zuix-zicon/icons/calendar";
import { check } from "@zuccadev-labs/zuix-zicon/icons/check";
import { chevronDown } from "@zuccadev-labs/zuix-zicon/icons/chevron-down";
import { chevronLeft } from "@zuccadev-labs/zuix-zicon/icons/chevron-left";
import { chevronRight } from "@zuccadev-labs/zuix-zicon/icons/chevron-right";
import { chevronUpDown } from "@zuccadev-labs/zuix-zicon/icons/chevron-up-down";
import { xMark } from "@zuccadev-labs/zuix-zicon/icons/x-mark";

registerIcons([arrowDown, arrowUp, calendar, check, chevronDown, chevronLeft, chevronRight, chevronUpDown, xMark]);
```

En esa aplicación de prueba, con React y las hojas por componente, el JS pasa de 997 kB (277 kB con gzip) con
`/all` a 404 kB (127 kB con gzip) con estos iconos y los de la aplicación
([medidas](./06-frameworks.md#estilos-e-iconos-todo-por-familia-o-por-componente)). Sin React no hace falta:
cada familia de `@zuccadev-labs/zuix-zui/dom` registra los iconos que dibuja, y la aplicación solo registra los de
su marcado.

`onIconsRegistered(fn)` avisa cada vez que se registran iconos, por si una aplicación los carga bajo demanda.

| Función | Entrada | Qué hace |
|---|---|---|
| `registerIcons(icons)` | `/core`, `/dom` | Registra iconos en el registro único |
| `getIcon(name)` | `/core`, `/dom` | El icono registrado con ese nombre, o `undefined` |
| `registeredIconNames()` | `/core`, `/dom` | Los nombres registrados hasta ahora |
| `iconNames` | `/core`, `/dom` | Los 397 nombres del set, estén registrados o no |
| `onIconsRegistered(fn)` | `/core`, `/dom` | Avisa en cada registro; devuelve la función que deja de escuchar |
| `iconElement(name, options)`, `iconSvg(name, options)`, `iconPaths(name, variant)` | `/dom` | Un `<svg>` construido con el DOM, una cadena SVG escapada o los trazados en crudo |
| `defineIconElement(tag)` | `/dom` | Define `<z-icon>` (u otro nombre). Idempotente. `/element` ya lo llama |
| `iconParts(name, variant)`, `iconFrame(name)` | `/dom` | Los trazados con su pintura y la caja e imagen de un icono |

## Iconos propios de la aplicación

zuix no trae logotipos ni iconos de terceros. Una aplicación que quiere el logotipo de un producto en un diagrama
(o un glifo propio) lo registra en tiempo de ejecución, y desde ese momento `<Icon name>`, `<z-icon name>` y los
nodos de NodeCanvas lo dibujan como cualquier otro:

```ts
import { registerAppIcons } from "@zuccadev-labs/zuix-zicon/core";

registerAppIcons([
  // Trazados (con pintura propia o heredando el color del texto) y su caja.
  { name: "acme-mark", viewBox: "0 0 32 32", paths: [{ d: "M4 4h24v24H4z", fill: "#0b6" }, "M10 10h12v12H10z"] },
  // Un SVG como texto: se leen su caja y sus formas, nada más.
  { name: "acme-logo", svg: acmeLogoSvg },
  // Un logotipo a todo color como imagen.
  { name: "acme-photo", viewBox: "0 0 64 32", image: "/logos/acme.png" },
]);
```

Antes de registrar, `defineIcon` valida cada icono y lanza un `TypeError` con el problema: nombre en kebab-case que
no pise uno del set, caja numérica, trazados con solo comandos y números de trazado, y una imagen con URL `https:`,
del mismo sitio o `data:image/…` (`safeImageUrl`). Una pintura con `url()` se descarta. `parseSvgIcon(svg)` lee los
atributos de `path`, `circle`, `ellipse`, `rect`, `polygon` y `polyline` sin crear elementos: no usa `innerHTML` ni
`DOMParser`, así que sirve con Trusted Types y en el servidor, y un `<script>` o un `<use>` del SVG se ignoran. Para
que `<Icon name="acme-mark">` compile con tipos:

```ts
declare module "@zuccadev-labs/zuix-zicon" {
  interface CustomIcons {
    "acme-mark": true;
  }
}
```

## Nombres

- En inglés, minúsculas y con guiones: `arrow-down`, `shopping-cart`.
- El nombre describe la forma. El concepto de uso está en las palabras clave: `trash` responde a
  "delete", "eliminar" y "borrar".

## Limitaciones conocidas

- La variante `outline` está dibujada como forma rellena. El grosor del trazo no se puede ajustar.
- Hay una sola caja de 24 px; no existen versiones optimizadas para 16 o 20.
- **119 de los 397 iconos son iguales en `outline` y en `solid`**: el dibujo de origen no distingue las dos
  variantes en ellos (91 de Dazicon y 28 propios: `snowflake`, `utensils`, `waves`, `wind`, los tres
  `heading-*`, `text-type`, `text-quote`, `hash`, `grip-vertical`, `activity`, `webhook`, `stream`,
  `rss` y `code-braces`, que no tienen un macizo natural, y 12 de los signos y flechas). Algunos `solid` no están rellenos (`magnifying-glass`, `power`). No lo corrijo en el
  código porque la regla del paquete es no dibujar SVG a mano: se arregla en el archivo de Figma y se vuelve a
  extraer.
- Algunas categorías son muy cortas (Tiempo tiene un icono, Diseño dos).
- Cuatro dibujos del archivo original estaban rotos (`currency_dollar` y `document_currency_dollar`, en
  ambas variantes). Los sustituí por las versiones corregidas que el propio archivo trae al final de la
  categoría.

## Regenerar desde Figma

No hace falta Figma: el extractor lee el archivo `.fig` directamente.

```
cd zicon
python3 -I scripts/extract.py "<ruta a Dazicon.fig>"
pnpm icons
```

La tabla de renombrado está en `zicon/scripts/rename.json`. La extracción falla si un icono queda sin
pareja outline/solid, y la generación valida cada icono: trazados dentro de la caja, identificador de módulo
único y categoría existente.

La extracción solo reescribe los iconos de Dazicon (`icons.json`). Los propios están aparte, en
`icons-own.json`, y la generación une las dos fuentes. Si un nombre está en las dos, falla.

## Regenerar los iconos propios

```
pnpm icons:own
pnpm icons
```

`icons:own` lee los dibujos con trazo de `zicon/own/`, los convierte en contornos rellenos con CanvasKit (uniones
y terminaciones redondeadas, grosor 1,5), los escala y centra al tamaño de Dazicon y escribe `icons-own.json` y
los SVG de `zicon/svg/`. Solo hace falta al añadir o retocar un icono propio: el resultado está en el
repositorio, y `pnpm icons` no usa CanvasKit.

## Licencia de los dibujos

Decidí publicar el set bajo MIT, igual que el código. Los trazados salen del archivo Dazicon de DAZLABS; los
nombres siguen la nomenclatura de Heroicons, que también es MIT. Los dibujos que revisé al extraer son los
del archivo; no he comparado los de Dazicon uno a uno con otro set. Los 34 iconos propios los dibujé yo y entran bajo
la misma licencia MIT. Cómo lo extraje:
[Zicon: extracción de Dazicon](../investigations/03-zicon-dazicon.md).
