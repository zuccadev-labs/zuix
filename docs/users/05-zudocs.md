# Zudocs

`@zuccadev-labs/zuix-zudocs` es el estándar de documentación de la suite y su plantilla: un sitio Docusaurus
con el estilo liquid glass, que se adapta a otro proyecto o marca editando un solo archivo. Este sitio está
hecho con ella, y la misma plantilla, sin copiarla, compila la documentación de cualquier otro proyecto.

El paquete es privado: no se publica en npm. Se usa desde una copia de este repositorio.

## El estándar

### Áreas

| Área | Para quién | Contenido |
|---|---|---|
| `users` | Quien usa el producto | Instalación, guías, buenas prácticas |
| `agents` | Agentes de IA | Reglas, patrones y verificación |
| `development` | Quien lo mantiene | Arquitectura, contratos, pruebas |
| `package` | Quien publica | Versionado, publicación, gobierno de versiones |
| `investigations` | Quien decide | Análisis previos y decisiones de arquitectura |

Cada área es una subcarpeta de la documentación. Solo aparecen en el sitio las que se declaran en la
configuración y existen.

### Reglas de escritura

- Un documento responde una pregunta. El título la enuncia.
- Prefijo numérico de dos dígitos para el orden de lectura; `README.md` es la portada del área.
- Lo que no se ha comprobado se dice, en una sección propia y con naturalidad.
- Lo que deja de estar vigente pasa a una sección de archivo; no se borra en silencio.
- Las fuentes externas que sostienen una decisión se citan con su URL.

### Voz

La documentación la firma quien mantiene el proyecto, y se nota:

| Qué se escribe | Cómo |
|---|---|
| Una decisión o una opinión | En primera persona: «Elegí X porque…», «Probé Y y lo descarté» |
| Referencia e instrucciones | Impersonal y directa: «Se importa…», «El comando falla si…» |
| Una investigación | Como notas propias: qué me planteé, qué comparé, qué medí, qué decidí y qué descarté |
| Lo que no se sabe | Sin rodeos: «No lo he probado en Safari real» |

Sin relleno, sin entusiasmo impostado y sin frases de marketing. Tablas para los datos enumerables y prosa
para el razonamiento. Los ejemplos de código llevan la interfaz en inglés.

## La plantilla

### Usarla

```
pnpm --filter @zuccadev-labs/zuix-zudocs start    # desarrollo
pnpm --filter @zuccadev-labs/zuix-zudocs build    # verifica y genera el sitio estático en zudocs/build
pnpm --filter @zuccadev-labs/zuix-zudocs verify   # configuración, áreas, documentos, enlaces, anclas e imágenes
pnpm --filter @zuccadev-labs/zuix-zudocs new -- guia users "Cómo cambiar de marca"   # documento nuevo desde plantilla
```

| Comando | Qué hace |
|---|---|
| `build [--out-dir <ruta>] [--strict] [--headers]` | Verifica, genera `llms.txt` y `robots.txt` y compila el sitio |
| `start [--port <n>] [--host <h>]` | Servidor de desarrollo |
| `serve [--out-dir <ruta>] [--port <n>]` | Sirve el sitio ya compilado |
| `verify [--strict]` | Comprueba la configuración y la documentación sin compilar |
| `new <tipo> <area> "<título>" ["<descripción>"]` | Documento nuevo desde una plantilla |
| `llms` | Solo regenera `llms.txt`, `llms-full.txt` y `robots.txt` |
| `headers [--out-dir <ruta>]` | Escribe `_headers` (política de contenido y caché) en el sitio compilado |
| `info` | Muestra las rutas y la URL que usará el proyecto |

Códigos de salida: 0 correcto; 1 fallo de verificación o de compilación, también `new` con argumentos incorrectos; 2
comando u opción desconocidos. `build`, `start` y `serve` pasan a Docusaurus las opciones que no son suyas.

### Usarla en otro proyecto

La plantilla no se copia. El proyecto solo aporta un `zudocs.config.json` y su carpeta de documentación;
los comandos se ejecutan desde zuix apuntando a esa configuración.

```
# desde la raíz de zuix
pnpm --filter @zuccadev-labs/zuix-zudocs build  -- --config <ruta al proyecto>/zudocs.config.json
pnpm --filter @zuccadev-labs/zuix-zudocs start  -- --config <ruta al proyecto>/zudocs.config.json
pnpm --filter @zuccadev-labs/zuix-zudocs verify -- --config <ruta al proyecto>/zudocs.config.json
pnpm --filter @zuccadev-labs/zuix-zudocs new    -- --config <ruta al proyecto>/zudocs.config.json guia users "Título"
```

Formas equivalentes:

| Forma | Ejemplo |
|---|---|
| Variable de entorno | `ZUDOCS_CONFIG=<ruta>/zudocs.config.json pnpm --filter @zuccadev-labs/zuix-zudocs build` |
| El bin, desde cualquier carpeta | `node <ruta a zuix>/zudocs/bin/zudocs.mjs build --config ./zudocs.config.json` |
| El bin, dentro de la carpeta del proyecto | `node <ruta a zuix>/zudocs/bin/zudocs.mjs build` (usa el `zudocs.config.json` de la carpeta actual) |

La configuración se busca en este orden: `--config`, `ZUDOCS_CONFIG`, `zudocs.config.json` de la carpeta
desde la que se llama y, si no hay ninguna, la del sitio de zuix. Una ruta relativa se resuelve desde la
carpeta de llamada.

Qué va en cada sitio:

| Qué | Dónde | Notas |
|---|---|---|
| Documentación | `docs.path`, relativa a la configuración | Solo se escribe en ella con `new` |
| Logo e imágenes | `static` (por defecto `static/` junto a la configuración) | `logo.src` es una ruta dentro de esa carpeta |
| Sitio compilado | `outDir` (por defecto `build/` junto a la configuración) | `--out-dir <ruta>` lo cambia para una ejecución |
| Caché y archivos generados | `zudocs/.zudocs/<nombre>-<hash>/` dentro de zuix | Una carpeta por proyecto: no se pisan entre sí ni con el sitio de zuix. Lleva también la copia de la documentación que compila `build` |
| Marca | `tokens/brands/<marca>.json` en zuix | La marca se crea en zuix; ver [Cambiar de marca](../agents/01-marca.md) |

Dos proyectos se pueden compilar a la vez. El proyecto no necesita Node ni dependencias propias: las pone
zuix. Funciona también si el proyecto declara `"type": "module"` o si su ruta tiene espacios.

`build` compila una copia de la documentación del proyecto, dentro de la carpeta de trabajo, y no la carpeta
original: así ninguna ruta del sitio compilado lleva a la del disco. Lo que la documentación referencie fuera
de su carpeta no está en la copia: `verify` rechaza una imagen relativa que sale de ella (va dentro o en
los estáticos), y un `.mdx` no puede importar archivos de fuera. `start` lee la carpeta original, para que
los cambios se vean al guardar.

Antes de entregar el sitio, `build` lo recorre entero y falla si algún archivo lleva una ruta local de la
máquina: la carpeta personal, la de trabajo, la de zuix o las del proyecto. El error dice qué archivo, y el
sitio no llega a la carpeta de salida. `verify` hace la misma comprobación sobre un sitio ya compilado.

La compilación vacía la carpeta de salida antes de escribir, así que la plantilla se niega a usar una que no
sea segura: la raíz del sistema, la carpeta personal, una que contenga la documentación, la configuración,
los estáticos o la propia plantilla, o una carpeta con contenido que no parezca un sitio compilado.

### Adaptarla

Todo sale de `zudocs.config.json`, que tiene esquema (`zudocs/zudocs.schema.json`). La configuración se
valida al cargar, en todos los comandos: un campo desconocido es un error con sugerencia y un JSON inválido
se señala con su número de línea. El del sitio de zuix:

```json
{
  "$schema": "./zudocs.schema.json",
  "name": "Zuix",
  "brand": "dazlabs",
  "defaultTheme": "dark",
  "locale": "es",
  "url": "https://zuccadev-labs.github.io",
  "baseUrl": "/zuix/",
  "logo": { "src": "img/logo.svg" },
  "fonts": ["src/fonts/fonts.css"],
  "image": "img/social-card.png",
  "docs": {
    "path": "../docs",
    "areas": [{ "id": "users", "label": "Uso", "icon": "book", "description": "Qué es cada paquete y cómo se usa." }]
  },
  "pages": { "components": true, "icons": true, "tokens": true, "loaders": true, "effects": true, "carousels": true, "dashboards": true },
  "home": { "eyebrow": "Suite de UI/UX de código abierto", "title": "Un estándar.", "emphasis": "Cualquier marca.", "suite": true },
  "llms": { "append": "llms.append.md" },
  "search": { "enabled": true, "languages": ["es", "en"] },
  "navbar": [{ "label": "Componentes", "to": "/components" }],
  "repository": "https://github.com/zuccadev-labs/zuix",
  "cta": { "label": "Empezar", "to": "/docs/users" }
}
```

Las rutas (`docs.path`, `static`, `outDir`, `llms.append`, las hojas locales de `fonts`) son relativas al
archivo de configuración. La tabla de campos está en [Documentar con zudocs](../agents/03-documentacion.md).

`pages` activa las páginas de catálogo de la suite (`components`, `icons`, `tokens`, `loaders`, `effects`,
`carousels` y `dashboards`). Están desactivadas por
defecto: un proyecto que solo documenta no las declara y el sitio no las genera. `home.suite` hace lo
mismo con las cifras y el carrusel de la portada. Sin `home`, la portada muestra el nombre, la frase y
las áreas.

Cambiar `brand` cambia colores, material y fuentes de todo el sitio. No se toca `docusaurus.config.ts` ni el
CSS del tema. `fonts` va con la marca: si no se actualiza, el sitio usa la fuente de reserva de la marca
nueva. Es el mismo modelo que usa Mintlify con su `docs.json`.

### Portada

La portada se declara en `home`, sin escribir React. Los campos que no se declaran mantienen lo de siempre:
sin `actions`, la llamada a la acción y «Ver componentes»; sin `subtitle`, la `tagline`.

| Campo | Qué pinta |
|---|---|
| `subtitle` | La frase bajo el título |
| `actions` | Hasta tres botones. Cada uno con `label` y `to` (ruta del sitio) o `href` (URL externa); `variant` (`primary`, `secondary`, `ghost`) e `icon` opcionales. El primero es `primary` si no se dice otra cosa |
| `install` | Una orden copiable bajo el héroe. Si es una instalación de un gestor (`pnpm add …`), sale con pestañas pnpm/npm/yarn/bun |
| `sections` | Secciones tras el héroe, en el orden en que se declaran |
| `footerColumns` | Columnas de enlaces del pie, fuera de `home`: `title` y `links` |

Cada sección lleva `type`, `title` (salvo `stats`), `subtitle` e `id` opcionales, e `items`:

| `type` | Cada elemento de `items` | Además |
|---|---|---|
| `features` | `title`, `text`, `icon`, de 2 a 4 `bullets` y un `link` | |
| `steps` | `title` y `text`: los pasos, numerados | `code`: bloques con `language`, `code` y `title`, con el botón de copiar del sitio |
| `links` | `title`, `text`, `icon` y de 1 a 3 `links` | |
| `stats` | `value` (la cifra, como texto) y `label`; `icon` opcional | |

```json
"home": {
  "title": "Mi proyecto",
  "subtitle": "Datos, usuarios y archivos detrás de una sola API.",
  "actions": [
    { "label": "Empezar", "to": "/docs/users" },
    { "label": "GitHub", "href": "https://github.com/organizacion/proyecto", "icon": "code-bracket" }
  ],
  "install": "deno run -A jsr:@organizacion/cli init miapp",
  "sections": [
    {
      "type": "features",
      "title": "Qué incluye",
      "items": [
        { "icon": "circle-stack", "title": "Datos", "text": "Base de datos y archivos.", "bullets": ["Consultas", "Archivos"] }
      ]
    },
    { "type": "stats", "items": [{ "value": "308", "label": "rutas" }] }
  ]
}
```

`verify` comprueba lo que el esquema no puede: que cada enlace lleve `to` o `href` y no los dos, que una ruta
`to` sea una página que se publica (un documento, la portada de un área o una página de catálogo activada),
que los iconos existan en zicon y que cada elemento lleve los campos de su tipo de sección y ninguno de otro.
Los colores salen de los tokens de la marca y la portada no añade JavaScript: lo único interactivo es copiar.

### Publicarlo

`url` y `baseUrl` dicen dónde vivirá el sitio; con ellos se escriben las canónicas, el sitemap, `robots.txt`
y los enlaces de `llms.txt`. `ZUDOCS_URL` y `ZUDOCS_BASE_URL` los sustituyen en una ejecución. Sin `url`,
`verify` avisa y el sitio se compila con `https://example.com`, con `noindex` y sin `sitemap.xml`: no sale en buscadores.

`trailingSlash` vale `false` por defecto: genera `docs/guia.html` y sirve `/docs/guia` sin redirección en
GitHub Pages y en cualquier alojamiento estático.

El sitio de zuix se publica en GitHub Pages (<https://zuccadev-labs.github.io/zuix/>) con el workflow
`pages`: compila con `--strict`, recorre el sitio compilado y lo despliega
([CI y cadena de suministro](../development/03-ci-y-cadena-de-suministro.md)).

### Plantillas de página

`zudocs/templates/` tiene una plantilla por tipo de documento, con sus secciones y un comentario que
explica qué va en cada una. `new` copia la plantilla al área, con el siguiente prefijo numérico.

| Tipo | Para qué |
|---|---|
| `tutorial` | Lección guiada para quien empieza |
| `guia` | Resolver una tarea concreta |
| `referencia` | Consultar campos, props u opciones |
| `explicacion` | Entender un concepto o un diseño |
| `adr` | Registrar una decisión de arquitectura |
| `investigacion` | Analizar antes de decidir |
| `notas-de-version` | Contar qué cambia al actualizar |
| `agente` | Guía para agentes: reglas → patrones → verificación |

### Fuentes

Las fuentes del sitio de zuix están autoalojadas (`zudocs/src/fonts/`, cuatro archivos `woff2` con licencia
OFL): ninguna visita hace una petición a un tercero, y eso permite además una política de contenido
estricta. Para otro proyecto hay dos caminos:

- **A mano.** Descarga los `.woff2` de la fuente oficial de la tipografía (su repositorio o la página de su
  autor), guárdalos junto a la configuración con el archivo de licencia y escribe una hoja con un `@font-face`
  por archivo, con `src: url("./archivo.woff2") format("woff2")`. `zudocs/src/fonts/fonts.css` sirve de
  modelo.
- **Con un paquete [`@fontsource/*`](https://fontsource.org/).** `pnpm add -D @fontsource/inter` trae los
  archivos y sus hojas por el gestor de paquetes: con la integridad anotada en el lockfile y sujeto a las
  políticas de `pnpm-workspace.yaml` (antigüedad mínima, procedencia, sin scripts de instalación). La hoja
  local es la del paquete, por ejemplo `node_modules/@fontsource/inter/latin-400.css`.

En los dos casos se declara la hoja en `fonts`, con la ruta relativa a la configuración:

```json
{ "fonts": ["fonts/fonts.css"] }
```

Una hoja local se empaqueta con el sitio y sus `url()` relativas se resuelven desde la carpeta de la hoja.

La hoja de zuix carga sus caras con `font-display: swap` y declara una alternativa métrica por fuente
(«DM Sans Fallback» sobre Arial o Liberation Sans, «JetBrains Mono Fallback» sobre Courier New o Liberation Mono),
con `size-adjust`, `ascent-override` y `descent-override` medidos en el navegador, detrás de la fuente web en
`--z-font-sans`, `--z-font-display` y `--z-font-mono`. El texto se pinta enseguida con la alternativa,
que ocupa casi lo mismo, y pasa a la letra de la marca cuando llega, sin precargar nada. Queda un salto pequeño (CLS
0,05 en una guía, en móvil con red lenta): DM Sans es variable en tamaño óptico, ningún `size-adjust` iguala el ancho
de cada palabra y algún párrafo corta la línea en otra. Con `optional` el salto es 0, pero la primera visita se queda
con la letra del sistema: la probé en la 0.6 y la quité. Con otra tipografía se miden sus valores y se cambian; sin
ellos, el sitio funciona igual.
Una URL remota en `fonts` sigue funcionando, pero `verify` avisa.

Quité el descargador (`zudocs fonts`) antes de publicarlo. Bajaba una hoja de Google Fonts y sus archivos y
los escribía en el repositorio: un comando que trae archivos de internet y los deja versionados es justo lo
que las políticas de dependencias de este proyecto evitan, y ninguna validación cambia eso. Las fuentes
entran como cualquier otra dependencia, revisadas a mano o por el gestor de paquetes. Ningún comando de
zudocs usa la red.

### Buscador

Búsqueda local, sin servicio externo: el índice se genera en el build y se consulta en el navegador.
Se abre como paleta desde el botón de la barra superior, con `⌘K` / `Ctrl K` o con `/`, y tiene página de
resultados en `/search`. Se configura con
`search` en `zudocs.config.json`; `languages` fija los idiomas del índice. Solo funciona en el sitio
compilado (`build`), no en `start`.

El buscador no pliega tildes: «documentacion» no encuentra «documentación». Es una limitación del índice
que usa (lunr) y el plugin no ofrece la opción.

### Mapa para modelos: `llms.txt`

Cada build regenera tres cosas, con el formato de [llmstxt.org](https://llmstxt.org/):

| Archivo | Contenido |
|---|---|
| `llms.txt` | Mapa de la documentación: una sección por área, la portada primero, cada documento con su URL absoluta y su primera frase |
| `llms-full.txt` | Toda la documentación en un archivo. `llms.full: false` lo desactiva junto con las copias `.md`: `llms.txt` enlaza entonces a las páginas y «Copiar página» copia el texto visible |
| `<ruta>.md` | Copia en Markdown de cada documento junto a su página, y de cada página de componente si el sitio publica el catálogo. Es lo que copia el botón «Copiar página» |

`llms.append` añade un archivo propio al final de `llms.txt`. El de zuix está versionado en
`zudocs/static/llms.txt`; lo regeneran `build` y `llms`, y el cambio se incluye en el mismo commit que la
documentación.

### Documentos escritos por terceros

Un `.mdx` es código: se ejecuta al compilar y en el navegador. Un `.md` no evalúa JSX, pero su HTML llega
tal cual a la página, de modo que un `<script>` escrito en un documento se ejecutaría en el navegador del
visitante. Para contribuciones externas o contenido importado:

```json
{ "markdown": { "untrusted": true } }
```

Con el campo activo, `verify` rechaza los `.mdx` y el HTML activo en los `.md` (`script`, `iframe`, `object`,
`embed`, `style`, `link`, `meta`, `base`, `form` y atributos `on*`). Sin él, ese HTML es un aviso.

`build --headers` (o `zudocs headers` después de compilar) escribe un archivo `_headers` con una política de
seguridad de contenido que autoriza por su hash solo los scripts en línea de la plantilla, además de las
cabeceras de caché. Tiene el formato de Netlify y Cloudflare Pages y sirve de referencia para otro servidor.
GitHub Pages no aplica cabeceras propias: allí el archivo no tiene efecto.

### Diagramas

Los diagramas se escriben con [Mermaid](https://mermaid.js.org) en un bloque de código, y son opcionales:

```json
{ "markdown": { "mermaid": true } }
```

Con el campo activo, cada bloque <code>```mermaid</code> se dibuja en el navegador. Desactivado (por
defecto), el bloque se ve como código y el sitio no carga Mermaid: el sitio de zuix no lo usa.

Los colores salen de los tokens de la marca, en claro y en oscuro, y se leen del documento en el navegador:
cambiar de marca o de modo redibuja el diagrama. El mapa está en `zudocs/src/mermaid/tokens.ts`. Un diagrama
mal escrito no rompe el build: la página muestra el error de Mermaid en su lugar.

### Qué incluye

| Página | Contenido |
|---|---|
| Portada | Presentación, llamada a la acción y áreas; las secciones de `home.sections` ([Portada](#portada)); con `home.suite`, la instalación con pestañas por gestor, una composición en vivo, las cifras de la suite, las categorías de componentes y el Carousel |
| Documentación | Una sección por área, con la portada del área en primer lugar. Cada documento: anterior/siguiente, «Copiar página», migas, título, entradilla, fecha y tiempo de lectura, e índice «En esta página» |
| [Componentes](/components) | Índice con tarjetas por categoría y buscador, y una página por componente de `zui` y `zout` (`/components/<grupo>/<componente>`), generada desde los manifiestos. Opcional: `pages.components` |
| [Iconos](/icons) | Buscador de `zicon` por forma o concepto. Opcional: `pages.icons` |
| [Tokens](/tokens) | Tokens de la marca activa, en vivo. Opcional: `pages.tokens` |
| [Cargadores](/loaders), [Efectos](/effects), [Carruseles](/carousels), [Paneles](/dashboards) | Galerías en vivo. Opcionales: `pages.loaders`, `pages.effects`, `pages.carousels` y `pages.dashboards` |
| Buscador | Índice local de toda la documentación |
| `sitemap.xml`, `robots.txt`, `llms.txt`, `llms-full.txt` | Generados en cada build |
| Metadatos para buscadores | Título y descripción de cada página (recortada a 160 caracteres), canónica, `og:*`, JSON-LD `WebSite` (y `SoftwareSourceCode`, si hay `repository`) en la portada y `BreadcrumbList` donde hay migas, y `noindex` en la búsqueda y el 404. Ver [SEO con zuix](./18-seo.md#un-sitio-de-documentación-con-zudocs) |

### Estilo

El tema es propio: Docusaurus queda debajo como motor y el aspecto sale de los tokens de la marca y de los
componentes de `zui`.

- Barra superior flotante en dos barras de cristal: marca y secciones; búsqueda, repositorio, tema y
  llamada a la acción.
- Barra lateral de cristal pegajosa con pestañas de sección por icono (documentación, componentes,
  referencia), grupos plegables con contador, filtro en los grupos de ocho o más entradas e insignia «nuevo»
  (`badge: nuevo` en el front matter de un documento, o `status: "new"` en el manifiesto de un
  componente). Por debajo de 860 px pasa a un cajón (`<dialog>` modal), que también se abre desde la barra
  de migas del artículo.
- Artículo sobre superficie de lectura casi opaca, con el índice de la página a la derecha (desde 1180 px)
  y la sección visible resaltada.
- El primer párrafo tras el título `#` es la entradilla; detrás van la fecha de la última modificación
  (`fecha:` del front matter o el historial de git, si no es un clon superficial) y el tiempo de lectura.
- Bloques de código con cabecera (lenguaje o `title`) y botón «Copiar». Una orden de instalación de un
  gestor (<code>```bash</code> con `pnpm add …`, `npm install …`) se muestra con pestañas pnpm, npm, yarn y bun;
  la elección se recuerda.
- Formas en rectángulo de esquinas redondeadas con radios concéntricos; ningún control en píldora.
- Temas claro y oscuro, estilos de impresión, `prefers-reduced-motion`, `prefers-reduced-transparency`,
  `prefers-contrast` y `forced-colors`.
- En archivos `.mdx` se usan sin importar `Alert`, `Badge`, `Button`, `Callout`, `Card`, `CardHeader`, `Carousel`, `Kbd`,
  `Panel`, `StatTile`, `Stepper`, `Tabs`, `Grid`, `Inline`, `Stack`, `Icon`, `DocMeta` y `PackageInstall`. Cualquier otro se
  importa, con su hoja (ver «CSS por página»).
- El paquete común del sitio solo registra los iconos que el marco y los documentos pueden dibujar; cada página de la
  plantilla registra los suyos y cada página de componente, los de sus ejemplos. Solo `/icons` carga el set completo.
- CSS por página. La hoja común lleva la base de `zui` (`styles/components/base.css`), la maquetación de `zout` (`styles/layout.css`), el tema y las
  hojas de lo que pinta el marco y de los componentes de MDX; cada página de componente añade las de sus
  ejemplos, que el plugin del sitio calcula del marcado de html.json y de las demos de React
  (`scripts/styles.mjs`). El HTML estático enlaza las hojas de la página, así que se pinta con su estilo antes
  del JavaScript. Un `.mdx` o una página que importa otro componente de `zui` importa también su hoja:
  `import "@zuccadev-labs/zuix-zui/styles/components/date-picker.css";`. Una pieza de `zout` que no sea de maquetación, la
  de su familia: `import "@zuccadev-labs/zuix-zout/styles/shell.css";` (o `pages`, `site`, `adaptive`). `tests/site` falla si una página pinta
  un bloque `z-*` sin su hoja.

### Base técnica

Docusaurus 3.10.2 con `future.v4` y `future.faster` activados, React 19. Los `.md` se leen como
Markdown normal y los `.mdx` como MDX. No usa Tailwind: `zui` es CSS plano sobre tokens, así que no hay
conflicto con el tema clásico. Por qué Docusaurus y qué medí en el sitio:
[Zudocs: Docusaurus y estándar documental](../investigations/05-zudocs-docusaurus.md) y
[El sitio de documentación, medido](../investigations/12-el-sitio-medido.md).

## Migrar documentación existente

1. Clasificar cada documento en un área.
2. Renombrar según la convención.
3. Mover lo no vigente a archivo.
4. Escribir el `zudocs.config.json` del proyecto y apuntar `docs.path` a la carpeta.
5. Ejecutar `verify` y `build` con `--config`.

Lo probé con la documentación de Zenith, en un piloto que no se versiona aquí: su documentación vive en su repositorio. De él salió la marca `zenith` de los tokens.

## Lo que no he comprobado

- El rendimiento del desenfoque en hardware real: las mediciones son de Lighthouse en móvil simulado.
- Safari real y lectores de pantalla. El sitio se recorre en Chromium, Firefox y el WebKit de Playwright.
- `prefers-reduced-transparency` en el sitio solo lo pruebo en Chromium.
- El resaltado del índice con `scroll-target-group` (sin JavaScript) solo existe en Chromium 140+; en el resto
  lo hace un IntersectionObserver.
- Un sitio con `locale: "en"` muestra en español los textos de las páginas propias (portada y catálogos):
  todavía no están traducidos.
- Usar el bin desde un proyecto que instale `@zuccadev-labs/zuix-zudocs` como dependencia publicada: el
  paquete no está publicado.
- El camino de `@fontsource/*` en un sitio real: las fuentes de zuix están copiadas a mano.
