# CSP y Trusted Types

Cómo usar la suite en una página con una política de seguridad de contenido estricta, y qué hace la suite
con los datos que recibe.

## Qué política admite

El modo sin framework se prueba en cada cambio con esta política, sin ninguna violación: `zui/dom` con sus avisos,
calendarios y vistas previas, y además cada ejemplo del contrato de `zui` y de `zout` que no trae atributo `style` ni
script propio, cargados juntos con `zout/dom` y `<z-icon>`:

```
Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:;
  connect-src 'self'; require-trusted-types-for 'script'; trusted-types zuix-zui
```

| Directiva | Qué necesita la suite |
|---|---|
| `script-src` | Solo el origen que sirve los módulos. No hay `eval`, ni scripts en línea, ni carga desde terceros |
| `style-src` | `'self'` basta para el comportamiento: las posiciones y medidas calculadas se escriben por la API de estilos del DOM, que la política no bloquea |
| `style-src-attr` | `'unsafe-inline'` solo si el HTML que llega del servidor trae atributos `style`. Algunos ejemplos del contrato los usan para fijar una variable (`style="--z-grid-min:200px"`), y React los emite al renderizar en servidor. Lo que dibuja el modo sin framework no los necesita: los píxeles de `ThemeSwitch` y los huesos de un patrón de `Skeleton` vacío se crean con sus variables por la API de estilos del DOM |
| `img-src` | Los iconos no necesitan nada: son SVG en línea. `blob:` para las miniaturas de `Composer` y la foto de `ProfileEditor`; `data:` para exportar a PNG |
| `trusted-types` | `zuix-zui`, la política que crea `@zuccadev-labs/zuix-zui/dom` |
| `font-src` | `'self'` si cargas las fuentes de una marca (`fonts/<marca>.css`) o la hoja de `zuix-brand`. Sin ellas, nada |
| `connect-src` | El origen del audio, si `AudioPlayer` calcula la onda (`analyze`), y el de las fuentes e imágenes que incrusta la exportación de un diagrama. El resto de la suite no hace peticiones |
| `frame-src` | El origen de la página que enseñas con `WebPreview` |

## Trusted Types

Con `require-trusted-types-for 'script'` el navegador rechaza cualquier asignación de una cadena a
`innerHTML` que no pase por una política.

| Pieza | Cómo escribe en el DOM |
|---|---|
| `@zuccadev-labs/zuix-zui/dom` | Su marcado propio (la estructura de un aviso, de un calendario) pasa por un único punto y por la política `zuix-zui`. La política no filtra: solo recibe marcado fijo del paquete y el documento de la vista previa de `Artifact` |
| Vista previa HTML de `Artifact` | El código del artefacto va al `srcdoc` de un iframe con `sandbox=""` (sin scripts, sin formularios, sin el origen de la página), por la política `zuix-zui`, en `/dom` y en React. Es contenido de la aplicación, pero el iframe no lo deja ejecutar nada ni leer la página |
| `@zuccadev-labs/zuix-zui/editor` | `renderToDOM` construye los nodos con la API del DOM; solo el marcado fijo de un bloque `preset` y el calendario de un selector de fecha pasan por la política. `toTrustedHTML` devuelve el documento por la política `zuix-zui`: es seguro por construcción (etiquetas y atributos fijos, texto escapado, URL filtradas por esquema). `toReact` inserta el marcado fijo de un bloque `preset`, y el de una ficha de datos sin su componente, con `dangerouslySetInnerHTML`, también por la política. En un Server Component la política no existe: si el bloque llega al navegador al cambiar de página, llama a `toReact` desde un módulo con `"use client"` |
| `@zuccadev-labs/zuix-zout/dom` | Crea sus elementos y sus iconos con el DOM. No necesita política |
| `<z-icon>`, `iconElement()` | Construyen el SVG con el DOM. No necesitan política |
| `iconSvg()` | Devuelve una cadena. Si tu código la asigna a `innerHTML`, necesita tu propia política |
| Binding de React | React escribe con la API del DOM. El `srcdoc` de `Artifact` no va como prop (React lo escribiría con una cadena): se asigna con la política `zuix-zui` |

Si la política `zuix-zui` no está permitida en la cabecera `trusted-types`, el navegador bloquea la creación
y `zui/dom` no puede dibujar avisos ni calendarios, ni `Artifact` su vista previa HTML.

La política se crea una vez por página aunque se carguen el bundle de `/dom` y el de React: los dos la comparten.
No hace falta `'allow-duplicates'`.

## Qué pasa con los datos de la aplicación

- **El texto es texto.** Títulos, descripciones, etiquetas y nombres de archivo que recibe `zui/dom`
  (`toast({ title })`, `confirm({ description })`, opciones de un Combobox) se escriben con `textContent` o
  `setAttribute`. Un título con marcado HTML se ve tal cual.
- **Los atributos que nombran otro elemento** (`data-z-open="#id"`, `data-z-context`, `data-z-submenu`,
  `data-raster`, `data-z-shell`) se resuelven por id. Un valor que no es un id válido no hace nada: no lanza
  ni se interpreta como selector arbitrario.
- **`iconSvg()` escapa lo que interpola** y reduce `variant` a `outline` o `solid`.
- **Las descargas solo abren URL de descarga.** `DownloadTrigger href`, `data-z-download` con `data-href` y
  `downloadUrl()` admiten una ruta relativa, http(s), `blob:` o `data:`. Un `javascript:` no se abre: `downloadUrl()`
  devuelve `false`, `DownloadTrigger` llama a `onError` y el modo sin framework no emite `z:download`. El nombre del
  archivo pierde separadores de ruta y caracteres de control.
- **React.** Los componentes no insertan HTML a partir de props.
- **Los enlaces que llegan como dato se filtran.** El `href` de un aviso de `NotificationCenter` y su
  `viewAllHref`, el de un elemento de `ActivityFeed`, el de los enlaces de `ProfileHeader` y el de una fila de
  `BarList` admiten una ruta de la aplicación, http(s), mailto o tel. Con otro esquema (`javascript:`, `data:`) el
  texto se pinta sin enlace. Los avatares de `MemberList`, `Kanban` y `Stories` sin framework pasan el mismo filtro
  que las imágenes del chat.
- **Markdown en tiempo lineal.** Títulos, filas separadoras de tabla y enlaces se leen sin expresiones que se
  disparen con entradas hostiles: un texto de un modelo o de un usuario no bloquea la página.
- **El catálogo del editor es código.** El marcado de los `presets` de `catalog.json` se inserta tal cual, por la
  política `zuix-zui`. Si tu aplicación carga un catálogo de un origen que no controlas, ese origen puede inyectar
  marcado en la página.

- **Lo que viene del contrato con `style`.** Los ejemplos de `ThemeSwitch` y `Skeleton` en `html.json` traen cada
  píxel o hueso con `style="--z-…"`, porque es HTML que se copia tal cual. Con `style-src-attr` estricta, deja el
  botón o el patrón vacío (`<button class="z-theme-switch" role="switch" data-state="dark"></button>`,
  `<div class="z-skeleton-pattern" data-pattern="list"></div>`) y el módulo lo completa con el mismo aspecto.
- **`toHTML` y los SVG en cadena escapan lo que interpolan.** El `toHTML` de los árboles de la agenda escapa el nombre
  de un icono, la clase de un calendario y cada atributo, y omite un nombre de atributo que no es válido.
  `signatureSvg`, el SVG de `SignaturePad` y `qrcodeSvg` escapan el color que reciben.

Lo que la suite no puede hacer por la aplicación: si tu plantilla de servidor escribe datos de un usuario
dentro del marcado del contrato sin escaparlos, eso es una inyección en tu plantilla, no en zuix.

## El sitio de documentación

`zudocs build --headers` genera un archivo `_headers` con una política que autoriza por su hash solo los
scripts en línea de la plantilla, y `markdown.untrusted` rechaza el contenido activo en documentos escritos
por terceros ([Zudocs](./05-zudocs.md#documentos-escritos-por-terceros)). La política del sitio lleva
`style-src 'unsafe-inline'`, porque los componentes del catálogo fijan variables con el atributo `style`.

## Lo que no he comprobado

- El binding de React entero bajo `require-trusted-types-for 'script'`: con esa política pruebo el modo sin
  framework completo y, en React, `Artifact` con su vista previa HTML (React 18 y 19, en Chromium).
- Una política con `nonce` en lugar de `'self'`.
- Trusted Types fuera de Chromium y del WebKit y el Firefox que trae Playwright en su versión actual.

Para reportar un problema de seguridad: [`SECURITY.md`](https://github.com/zuccadev-labs/zuix/blob/main/SECURITY.md).
