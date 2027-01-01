# Zuix para usuarios

zuix es una suite de UI: tokens, iconos, componentes, layouts y documentación con un solo estándar. Una
marca replica el sistema cambiando un archivo. El estándar es HTML, CSS y tokens: sirve con cualquier
framework o sin ninguno, y trae un binding de React.

Esta documentación describe la `0.6.8`. La `0.3.0` cambió el aspecto, la `0.4.0` añadió familias de
componentes, el modo compat para navegadores anteriores a la Popover API y el binding con React 18, y la
`0.5.0` trajo layouts adaptativos, textos en cinco idiomas, el conector para editores visuales, diagramas de
infraestructura, tarjetas con fondos de patrón, formularios y gráficos nuevos; las `0.5.1` a `0.5.3`
corrigieron estilos y textos, y añadieron la marca `zuccadev` y los filtros de `DataTable` desde fuera. La
`0.6.0` trae estilos por componente, acentos con nombre y fuentes por marca, `ThemeSwitch`, las variantes de
`OTPInput`, iconos de cristal, el `Combobox` con varios valores, mejoras de `KanbanBoard` y `NodeCanvas`, y
una pasada de seguridad, accesibilidad y SEO; la `0.6.1` corrige la medida del `Navbar` plegado y deja cargar
las hojas por componente desde el paraguas; la `0.6.2` cambia la letra y el cristal de la marca `zutool`,
completa esas hojas y arregla piezas que se salían de una columna estrecha; la `0.6.3` repasa todos los
desplegables y la lectura de derecha a izquierda; la `0.6.4` pule el visor de fotos, los importes, los
avatares en grupo y el panel, comprueba los valores de una marca y aligera este sitio; la `0.6.5` compila
[tu propia marca](./19-marca-propia.md) desde fuera, da nombre y uso a los tipos de cada componente, añade los de
campos, avisos y pasos, y reparte los estilos de `zout` por familias; la `0.6.6` añade
`PricingComparison`, la tabla que compara planes; la `0.6.7` arregla el puente del editor cuando el lienzo tarda en
cargar y `toReact` con Trusted Types; la `0.6.8` trae los [estilos visuales](./20-estilos-visuales.md), 31 iconos y los bloques
del editor con sus props. Si sobrescribes variables de algún componente, repasa los apartados «Cambiado» del `CHANGELOG.md` de zui.

Desde la `0.2.0` solo he retirado dos cosas, las dos en la `0.6.0` y por accesibilidad: el rol del campo de
`Composer` y el `nav` de las carpetas de `MailLayout` cuando ya traen el suyo. Está contado en
[Actualizar de 0.5 a 0.6](./17-actualizar-de-0-5-a-0-6.md). Si vienes de la `0.1.0`, lo que se rompe y cómo
arreglarlo está en [Actualizar de 0.1 a 0.2](./08-actualizar-de-0-1-a-0-2.md).

## Documentos

| # | Documento | Qué responde |
|---|---|---|
| 01 | [Tokens](./01-tokens.md) | Qué tokens hay, cómo se elige marca y tema y qué salidas genera el paquete |
| 02 | [Zicon](./02-zicon.md) | Cómo se usa un icono, con React y sin él |
| 03 | [Zui](./03-zui.md) | Qué componentes hay y cómo se usan |
| 04 | [Zout](./04-zout.md) | Cómo se monta la estructura de una pantalla |
| 05 | [Zudocs](./05-zudocs.md) | Cómo documentar un proyecto con la plantilla |
| 06 | [Frameworks](./06-frameworks.md) | Cómo usar la suite sin React: HTML plano, Vue, Svelte, Angular, Astro; y con Next.js |
| 07 | [Migración de variables propias](./07-migracion.md) | Cómo pasa un proyecto con sus propias variables CSS a leer los tokens de zuix |
| 08 | [Actualizar de 0.1 a 0.2](./08-actualizar-de-0-1-a-0-2.md) | Qué se rompe al subir de versión y cómo arreglarlo |
| 09 | [Accesibilidad](./09-accesibilidad.md) | Qué garantiza la suite, cómo se mide y qué queda en manos de la aplicación |
| 10 | [Compatibilidad](./10-compatibilidad.md) | Navegadores, Node, React, TypeScript y bundlers admitidos |
| 11 | [CSP y Trusted Types](./11-csp-y-trusted-types.md) | Cómo desplegar con una política de seguridad de contenido estricta |
| 12 | [Conectar un editor visual](./12-conectar-un-editor.md) | Catálogo de bloques, documento de página, lienzo en un iframe y cómo escribir un adaptador |
| 13 | [Layouts adaptativos](./13-layouts-adaptativos.md) | Cómo elegir un layout distinto por clase de tamaño, en vez de estirar el mismo |
| 14 | [Idiomas](./14-idiomas.md) | Cómo poner en otro idioma los textos de los componentes, con React y sin él |
| 15 | [Diagramas de infraestructura](./15-diagramas-de-infraestructura.md) | Cómo se dibuja una red o un homelab desde un inventario, se exporta a SVG o PNG y se enmascaran los datos |
| 16 | [Hilo de un ticket de soporte](./16-hilo-de-un-ticket.md) | Cómo se monta la conversación de un ticket con `MessageList`, `Composer` y `ChatHeader`, con React y sin framework, y qué no cubren |
| 17 | [Actualizar de 0.5 a 0.6](./17-actualizar-de-0-5-a-0-6.md) | Qué marcado cambia en la 0.6 (campo de `Composer`, carpetas de `MailLayout`) y qué revisar |
| 18 | [SEO con zuix](./18-seo.md) | Qué hace la suite por el posicionamiento de una página y qué le toca a la aplicación: render en servidor, metadatos, enlaces rastreables |
| 19 | [Marca propia en tu proyecto](./19-marca-propia.md) | De un archivo JSON a tu hoja de tokens con las fuentes dentro: el comando `zuix-brand` y `compileBrand` |
| 20 | [Estilos visuales](./20-estilos-visuales.md) | Cristal, puntos, neobrutalista, arcilla y nueve más con `data-skin`, en una pieza o en toda la página |

## Paquetes

| Paquete | Qué es | Guía |
|---|---|---|
| `@zuccadev-labs/zuix` | Paraguas: la suite completa en una dependencia | [Instalar](#instalar) |
| `@zuccadev-labs/zuix-tokens` | Fuente única de valores de diseño. Una marca es un archivo | [Tokens](./01-tokens.md) |
| `@zuccadev-labs/zuix-zicon` | 397 iconos en outline y solid | [Zicon](./02-zicon.md) |
| `@zuccadev-labs/zuix-zui` | 278 componentes accesibles que solo leen tokens | [Zui](./03-zui.md) |
| `@zuccadev-labs/zuix-zout` | 35 layouts: shell, paneles, pestañas, rejillas, layouts de página | [Zout](./04-zout.md) |
| `@zuccadev-labs/zuix-zudocs` | Estándar de documentación y plantilla Docusaurus. No se publica en npm | [Zudocs](./05-zudocs.md) |

## Instalar

Lo habitual es el paraguas, que trae los otros cuatro en la misma versión:

```bash
pnpm add @zuccadev-labs/zuix
```

Y, solo para el binding de React:

```bash
pnpm add react react-dom
```

| Subruta del paraguas | Equivale a |
|---|---|
| `@zuccadev-labs/zuix/styles.css` | `tokens.css` + estilos de `zui` + estilos de `zout`, en ese orden. Necesita un bundler |
| `@zuccadev-labs/zuix/tokens.css` | `@zuccadev-labs/zuix-tokens/tokens.css` (todas las marcas) |
| `@zuccadev-labs/zuix/styles.compat.css`, `/tokens.compat.css` | Las mismas hojas para Chromium 109, Firefox 115 y Safari 15.4 ([Modo compat](./10-compatibilidad.md#modo-compat)) |
| `@zuccadev-labs/zuix/tokens/dazlabs.css`, `/tokens/zutool.css`, `/tokens/zenith.css`, `/tokens/zuccadev.css` | Una sola marca en `:root` |
| `@zuccadev-labs/zuix/tokens/fonts/dazlabs.css`, `/tokens/fonts/zutool.css`, `/tokens/fonts/zenith.css`, `/tokens/fonts/zuccadev.css` | Las fuentes de una marca, opcionales ([Cargar las fuentes](./01-tokens.md#cargar-las-fuentes)) |
| `@zuccadev-labs/zuix/skins.css` | Los [estilos visuales](./20-estilos-visuales.md), opcionales |
| `@zuccadev-labs/zuix/tokens/fonts/dots.css` | La fuente del estilo de puntos, opcional |
| `@zuccadev-labs/zuix/styles/components/<componente>.css`, `/styles/shell.css`, `/styles/layout.css`, `/styles/pages.css`, `/styles/site.css`, `/styles/adaptive.css` | Una hoja por componente de `zui` y por familia de `zout` ([Estilos](./06-frameworks.md#estilos-e-iconos-todo-por-familia-o-por-componente)) |
| `@zuccadev-labs/zuix/brand` y el comando `zuix-brand` | Compilar [tu propia marca](./19-marca-propia.md) |
| `@zuccadev-labs/zuix/zui/locales/<id>`, `/zout/locales/<id>` | Los paquetes de idioma ([Idiomas](./14-idiomas.md)) |
| `@zuccadev-labs/zuix/tailwind.css`, `/docusaurus.css` | Puentes de los tokens a Tailwind 4 y a Docusaurus |
| `@zuccadev-labs/zuix/zui`, `/zui/dom`, `/zui/dom/carousel-gl` | Las mismas entradas de `@zuccadev-labs/zuix-zui` |
| `@zuccadev-labs/zuix/zui/adaptive` | El núcleo de los layouts adaptativos, sin React ni DOM ([Layouts adaptativos](./13-layouts-adaptativos.md)) |
| `@zuccadev-labs/zuix/zui/dom/core`, `/zui/dom/<familia>` | El núcleo y cada familia del modo sin framework: `dates`, `forms`, `data`, `content`, `agenda`, `charts`, `color`, `media`, `effects`, `time`, `terminal`, `chat`, `ai`, `dashboard`, `people`, `nodes` y `page` ([Elegir entrada](./06-frameworks.md#elegir-entrada-todo-o-por-familias)) |
| `@zuccadev-labs/zuix/editor`, `/editor/react`, `/editor/catalog` | El conector de editores visuales de `@zuccadev-labs/zuix-zui/editor` y su catálogo como módulo ([Conectar un editor](./12-conectar-un-editor.md)) |
| `@zuccadev-labs/zuix/zout`, `/zout/dom` | `@zuccadev-labs/zuix-zout`, `@zuccadev-labs/zuix-zout/dom` |
| `@zuccadev-labs/zuix/zicon`, `/zicon/core`, `/zicon/dom`, `/zicon/element`, `/zicon/all` | Las mismas entradas de `@zuccadev-labs/zuix-zicon` |

Las guías escriben los imports con el nombre de cada paquete; con el paraguas se cambia el prefijo según la
tabla. Lo que el paraguas no reexporta (manifiestos, `html.json`, `tokens.json`, el sprite, los iconos
sueltos `icons/<nombre>` y los bundles `dist/`) se importa del paquete suelto, que entonces se añade también
a las dependencias del proyecto. El campo `exports` de Node no puede reenviar una subruta a otro paquete, y
no quise publicar copias de esos archivos dentro del paraguas.

La entrada raíz (`import { zui, zout, zicon } from "@zuccadev-labs/zuix"`) exporta tres espacios de nombres.
Es cómoda para explorar, pero un espacio de nombres arrastra el paquete entero: importar `Stack` así añade
todo `zout` al bundle. Para una aplicación conviene importar por subruta.

También se puede instalar paquete a paquete, con `@zuccadev-labs/zuix-zout` además si hacen falta los layouts:

```bash
pnpm add @zuccadev-labs/zuix-zui @zuccadev-labs/zuix-zicon @zuccadev-labs/zuix-tokens
```

`@zuccadev-labs/zuix-zicon` es un peer de `zui` y `zout`: la aplicación lo instala siempre. Los paquetes de
la suite comparten versión y **se actualizan juntos** (`pnpm up "@zuccadev-labs/*"`). Si quedan dos versiones
de `@zuccadev-labs/zuix-zicon` en un proyecto, los iconos registrados en una no se ven desde la otra y salen
vacíos; con el paraguas, los iconos se importan por sus subrutas (`@zuccadev-labs/zuix/zicon/all`) y no del
paquete suelto.

## Empezar

Con React:

```tsx
import "@zuccadev-labs/zuix-tokens/tokens.css";   // o @zuccadev-labs/zuix-tokens/css/<marca>.css
import "@zuccadev-labs/zuix-zui/styles.css";
import "@zuccadev-labs/zuix-zout/styles.css";
import "@zuccadev-labs/zuix-zicon/all";           // registra los iconos

import { Button } from "@zuccadev-labs/zuix-zui";

<Button variant="primary" icon="plus">New project</Button>
```

Con el paraguas:

```tsx
import "@zuccadev-labs/zuix/styles.css";          // tokens + componentes + layouts
import "@zuccadev-labs/zuix/zicon/all";           // registra los iconos
import { Button } from "@zuccadev-labs/zuix/zui";
import { Stack } from "@zuccadev-labs/zuix/zout";
```

- El tema se elige con `data-theme="dark"` o `"light"` en `<html>`. Sin el atributo se sigue la preferencia
  del sistema.
- La marca se elige importando su CSS o con `data-brand` en `<html>`.
- El contenedor de la aplicación lleva `class="z-root z-canvas"`: `z-root` aplica tipografía, foco y
  selección; `z-canvas` pinta el fondo.
- El binding funciona con React 18.2 o posterior y con React 19
  ([Compatibilidad](./10-compatibilidad.md#react)). El resto de la suite no depende de React.

Sin React, en HTML plano o en otro framework: [Frameworks](./06-frameworks.md).

## Reglas comunes

1. Los componentes solo leen tokens. No hay colores, radios ni sombras literales.
2. Los iconos se piden por nombre. No se usan emojis como iconos.
3. El cristal va en el cromo (paneles, barras, menús). El texto denso va sobre superficie opaca.
4. Si falta una variante, un token o un icono, se añade al sistema; no se improvisa en la pantalla.

## Para agentes de IA

La guía está en [Kit de agente](../agents/README.md). `zui`, `zout` y `zicon` traen un `manifest.json`
legible por máquina, y `tokens`, su `tokens.json`. `zui` y `zicon` incluyen además su `AGENTS.md` en el paquete publicado.

El sitio sirve un mapa de la documentación en [`llms.txt`](https://zuccadev-labs.github.io/zuix/llms.txt) y toda en un
archivo en [`llms-full.txt`](https://zuccadev-labs.github.io/zuix/llms-full.txt).
