# Empaquetado y publicación

Cómo se versionan, se construyen y se publican los paquetes de la suite.

Los paquetes están en npmjs.com desde el 2026-11-14, bajo el scope `@zuccadev-labs`, con licencia MIT y
acceso público. La `0.1.0` la publiqué a mano, con 2FA y sin procedencia. Desde la `0.2.0`, todas las publica
el workflow `release` al fusionar en `main` la subida de versión
([Publicación automática](./02-publicacion.md#publicación-automática-desde-main)).

## Documentos

| # | Documento | Qué responde |
|---|---|---|
| 01 | [Versionado](./01-versionado.md) | Qué número sube con cada cambio, cómo se sube y cómo llega a publicarse |
| 02 | [Publicación](./02-publicacion.md) | Cómo publica el workflow desde `main` con OIDC, qué hay que configurar una vez, la vía manual y el ensayo con registro local |
| 03 | [Contrato público](./03-contrato-publico.md) | Qué es superficie pública y qué cuenta como cambio incompatible |
| 04 | [Apertura del repositorio](./04-apertura-del-repositorio.md) | Qué saneé para hacerlo público y cómo se publica un repositorio sin su historial privado |

## Qué se publica

| Paquete | Contenido | Tarball 0.1.0 | Tarball 0.2.0 | Tarball 0.3.0 | Tarball 0.4.0 | Tarball 0.5.0 |
|---|---|---|---|---|---|---|
| `@zuccadev-labs/zuix-tokens` (`tokens/`) | CSS y JSON generados, DTCG, marcas, capas de compatibilidad y esquemas | 20,9 kB · 24 archivos | 42,1 kB · 30 | 59,6 kB · 30 | 104,0 kB · 34 | 146,5 kB · 34 |
| `@zuccadev-labs/zuix-zicon` (`zicon/`) | ESM por icono, declaraciones, sprite, SVG sueltos, `<z-icon>` para navegador | 715,1 kB · 1425 | 721,8 kB · 1425 | 723,4 kB · 1425 | 771,3 kB · 1508 | 787,9 kB · 1511 |
| `@zuccadev-labs/zuix-zui` (`zui/`) | ESM de componentes, lógica y `dom`, declaraciones, CSS, contrato HTML, bundles de navegador | 416,7 kB · 292 | 556,3 kB · 383 | 2047,9 kB · 919 | 3450,1 kB · 1499 | 5086,2 kB · 1947 |
| `@zuccadev-labs/zuix-zout` (`zout/`) | ESM de layouts y `dom`, declaraciones, CSS, contrato HTML, bundles de navegador | 69,1 kB · 44 | 81,7 kB · 44 | 202,5 kB · 89 | 278,1 kB · 141 | 345,0 kB · 189 |
| `@zuccadev-labs/zuix` (`suite/`) | Paraguas: depende de los otros cuatro y los reexporta bajo subrutas. Sin código propio | 4,1 kB · 26 | 5,1 kB · 33 | 5,9 kB · 51 | 6,9 kB · 67 | 8,2 kB · 99 |

Tamaño del tarball comprimido (en kB de 1024 bytes) y número de archivos, con `pnpm pack`. La columna de la
`0.2.0` la medí el 2026-11-18 sobre los tarballs de la versión, antes de publicarla. `zui` crece porque ahora lleva dentro la lógica que
antes venía de una dependencia: el paquete pesa más y lo que instala una aplicación, menos
([medidas](../investigations/08-primitivas-propias.md#qué-medí)).

La de la `0.3.0` la medí el 2026-11-21, antes de subir la versión. `zui` pasa de 64 a 144 componentes y `zout`
de 10 a 19. Descomprimido, `zui` ocupa 8,4 MB: 3,7 MB son mapas de fuente (con el código fuente dentro),
2,2 MB JavaScript, 1 MB `manifest.json` y `html.json` y 0,9 MB CSS. Lo que llega a una aplicación no crece con
el paquete: importar solo `Button` desde la raíz añade 1,5 kB de JavaScript minificado al de React (Vite 8).
El modo sin framework es otra cosa: `@zuccadev-labs/zuix-zui/dom` es una sola pieza (cada módulo registra sus
iconos al cargarse) y cualquier importación desde él trae todo el comportamiento, unos 535 kB minificados
(`dist/zui.dom.js`; 99 kB en la `0.2.0`).

La columna de la `0.3.0` es la de los tarballs publicados; la que puse antes de publicarla era algo menor. La de
la `0.4.0` la medí el 2026-11-23, después de subir la versión. `zui` pasa de 144 a 224 componentes, `zout` de 19
a 35 piezas y los iconos de `zicon`, de 346 a 366; `tokens` crece por las hojas del modo compat. Descomprimido, `zui`
ocupa 14,4 MB: 6 MB de mapas de fuente, 3,6 MB de JavaScript y 2,1 MB de CSS. Importar solo `Button` añade
1,9 kB minificados, y `dist/zui.dom.js` sube a unos 1018 kB porque el modo sin framework cubre ya las familias
nuevas.

La de la `0.5.0` la medí el 2026-11-30, después de subir la versión. `zui` pasa de 224 a 274 componentes y `zout`
de 30 a 35 layouts; los dos crecen además por los paquetes de idioma (uno por módulo), y `zui` por el conector de
editores, con su catálogo y su esquema. Descomprimido, `zui` ocupa 22 MB: 8,9 MB de mapas de fuente, 5,4 MB de
JavaScript y 2,8 MB de CSS. `dist/zui.dom.js` sube a unos 1275 kB.

Ninguno incluye `src/`, pruebas ni `compat/*.inventory.json`; todos llevan `README.md`, `CHANGELOG.md` y
`LICENSE`. `zui` lleva además `AGENTS.md` y `THIRD_PARTY_NOTICES.md`, y `zicon`, `AGENTS.md`.

`@zuccadev-labs/zuix-zudocs` es la plantilla del sitio: lleva `"private": true` y no se publica. Tampoco
`editor/`, los paquetes de `examples/` ni la raíz.

## Comandos

| Comando | Qué hace |
|---|---|
| `pnpm build` | Genera `dist/` de `zicon`, `zui` y `zout`: ESM, declaraciones, sourcemaps, CSS (también el modo compat) y bundles de navegador. Comprueba que cada reexportación del paraguas apunta a una entrada publicada |
| `pnpm test:pack` | Empaqueta los cinco paquetes y los prueba en proyectos fuera del workspace |
| `pnpm test:pack:next` | Lo anterior más un consumidor Next.js (App Router): build, marcado de servidor, hidratación e interacción en Chrome. Necesita red |
| `pnpm verify` | Puerta previa a una versión: `check`, lint, pruebas unitarias, build y prueba del sitio, `build`, `test:pack`, `test:html` y `test:browser` en Chromium |
| `pnpm bump check` | Comprueba que la versión es la misma en los cinco y que cada `CHANGELOG.md` la recoge |
| `pnpm bump patch` (o `minor`, `major`, `X.Y.Z`) | Sube la versión y cierra la sección "Sin publicar" de cada `CHANGELOG.md` |

Ninguno publica, crea etiquetas ni hace commits. Publica el workflow `release` cuando una subida de versión
llega a `main`, y es él quien crea la etiqueta y el GitHub Release.

## Estructura de `dist/`

```
zui/dist/
  esm/            ESM compilado por tsc, un archivo por módulo, con .d.ts y .js.map al lado
  styles/         hojas CSS sueltas (solo zui: @zuccadev-labs/zuix-zui/styles/<grupo>.css)
  zui.css         bundle de navegador: todos los estilos en un archivo
  zui.dom.js      bundle de navegador: @zuccadev-labs/zuix-zui/dom autocontenido y minificado
  zui.dom.carousel-gl.js  shaders del Carousel en modo WebGL; zui.dom.js lo carga solo si se usa
  zui.compat.css  modo compat: zui.css para Chromium 109, Firefox 115 y Safari 15.4 (tools/compat.mjs)
```

`zout/dist/` tiene `esm/`, `zout.css`, `zout.compat.css` y `zout.dom.js`; `zicon/dist/` tiene `esm/` y
`zicon.element.js`. `tokens/dist/` lo genera `pnpm tokens`, salvo `tokens.compat.css` y `brands/*.compat.css`, que
salen del mismo paso que `zui.compat.css` porque llevan resueltos los colores que mezclan los componentes
([Modo compat](../users/10-compatibilidad.md#modo-compat)). El paraguas no tiene `dist/`: sus archivos (`suite/*.js`, `*.d.ts`,
`*.css`) son reexportaciones de una línea escritas a mano, salvo `suite/styles/components/`, que genera `pnpm dist` y no se versiona. `dist/` está en `.gitignore`: se genera, no se edita.

Los bundles de navegador se quedan en la raíz de `dist/`: sus rutas se enlazan por URL
(`…/@zuccadev-labs/zuix-zui/dist/zui.css`) y son parte del contrato público.

## Cómo funciona

### El workspace usa el fuente; el paquete publicado usa `dist/`

Cada `package.json` tiene dos mapas de entradas. `exports` apunta a `src/` y es el que ven `zudocs`,
`examples/app` y las pruebas: no hace falta compilar para desarrollar. `publishConfig.exports` apunta a
`dist/`, y pnpm lo copia sobre `main`, `types` y `exports` al empaquetar (`pnpm pack`, `pnpm publish`).
También sustituye `workspace:^` por `^X.Y.Z`.

Añadir una entrada nueva exige escribirla en los dos mapas. `pnpm test:pack` falla si un destino de
`exports` no está en el tarball.

### Compilación módulo a módulo, sin empaquetar

`tools/build.mjs` ejecuta `tsc -p tsconfig.build.json` en cada paquete, en orden (`zicon`, `zui`, `zout`),
y deja un `.js` por cada archivo fuente. Motivos:

- **Iconos.** Cada icono sigue siendo un módulo (`@zuccadev-labs/zuix-zicon/icons/bell`). Quien registra dos iconos
  carga dos. La prueba de Vite falla si el set completo entra en el bundle.
- **Un solo registro.** `zui` importa `@zuccadev-labs/zuix-zicon/core` y la aplicación `@zuccadev-labs/zuix-zicon/all`; ambos llegan
  al mismo `registry.js`. Empaquetar cada entrada por separado duplicaría el registro y los iconos
  registrados por la aplicación no se verían desde los componentes.
- **`"use client"` por archivo.** Un bundle único perdería la directiva o marcaría todo como cliente.

`tsc` no completa los especificadores relativos (`"./core"`), y Node los exige con extensión. El build
los reescribe a `"./core.js"` o `"./dir/index.js"` en `.js` y `.d.ts`. Por eso las declaraciones valen
con `moduleResolution` `Bundler` y `NodeNext`.

`zui` compila contra las declaraciones ya generadas de `zicon`, y `zout` contra las de `zui` (`paths` en
su `tsconfig.build.json`). Sin eso `tsc` seguiría el enlace del workspace hasta el fuente del otro paquete.

Los sourcemaps llevan el fuente dentro (`inlineSources`), así que `src/` no se publica. Los módulos de
icono no llevan sourcemap: son datos generados y duplicaría el tamaño del paquete.

El build no necesita ninguna dependencia propia: usa `typescript` y `esbuild`, que ya estaban.

### `"use client"`

Va en el fuente, en la primera línea, y `tsc` lo conserva. El build falla si un archivo lo declara y su
salida no. Lo llevan más de doscientos módulos: los que usan hooks, contexto, clases de React o manejadores de
eventos propios. No lo llevan los componentes que solo producen marcado (`Button`, `Badge`, `Card`, `Icon`,
`Page`, `Rail`…), que así pueden renderizarse en un Server Component.

La regla la comprueba `tools/use-client.mjs` dentro de `pnpm lint`
([Calidad y pruebas](../development/02-calidad-y-pruebas.md#la-regla-de-use-client)).

Consecuencias en Next.js App Router, comprobadas en cada cambio con `pnpm test:pack --next`:

- De un módulo cliente solo se pueden usar componentes desde el servidor, no funciones ni constantes.
- El registro de iconos es estado de módulo. `import "@zuccadev-labs/zuix-zicon/all"` debe ejecutarse en el
  servidor (por ejemplo en `app/layout.tsx`) y también en algún módulo cliente, porque los componentes
  cliente dibujan sus iconos con la copia del registro del navegador.

### `sideEffects`

| Paquete | Con efectos | Por qué |
|---|---|---|
| `zicon` | `index`, `all`, `element` y `dist/zicon.element.js` | Registran el set o definen `<z-icon>` al importarse |
| `zui` | Todo `.css` y `dist/zui.dom.js` | Los módulos de `dom/` no se declaran: importar solo `toast()` no arrastra las demás familias |
| `zout` | Todo `.css`, los módulos de `dom/` y `dist/zout.dom.js` | Los estilos se importan por su efecto; los módulos `dom` registran sus iconos al cargarse |
| `tokens` | Todo `.css` | Solo publica CSS y JSON |
| Paraguas | `zicon.js`, `zicon-all.js`, `zicon-element.js`, `zout-dom.js` y todo `.css` | Reexportan entradas que tienen efectos |

El resto se declara sin efectos para que el bundler descarte los componentes que no se usan. La lista
nombra las rutas de `src/` y las de `dist/` porque `publishConfig` no puede reescribir este campo.

### Dependencias y peers

| Paquete | `dependencies` | `peerDependencies` |
|---|---|---|
| `tokens` | — | — |
| `zicon` | — | `react` (opcional) |
| `zui` | `tokens` | `zicon`; `react` y `react-dom` (opcionales) |
| `zout` | `tokens`, `zui` | `zicon`; `react` y `react-dom` (opcionales) |
| Paraguas | `tokens`, `zicon`, `zui`, `zout` | `react` y `react-dom` (opcionales) |

El rango de `react` y `react-dom` es `^18.2.0 || ^19.0.0` en los cuatro
([Compatibilidad](../users/10-compatibilidad.md#react)). Las dependencias de desarrollo del workspace siguen en
React 19; React 18 lo trae `examples/react18`, que sirve la aplicación de ejemplo con esa versión.

Ningún paquete depende de código de terceros en ejecución. Las dependencias entre paquetes de la suite llevan
rango `^X.Y.Z`. `zicon` es peer de `zui` y `zout` para que el registro de iconos sea una sola copia: con
dependencia exacta reproduje dos copias e iconos vacíos
([Publicación](./02-publicacion.md#registro-de-iconos-duplicado)).

`react` y `react-dom` son peers opcionales. `@zuccadev-labs/zuix-zicon/dom`, `@zuccadev-labs/zuix-zui/dom` y
`@zuccadev-labs/zuix-zout/dom` no importan React; `pnpm test:pack` lo comprueba cargándolos en un proyecto
donde React no está instalado.

`engines.node` es `>=22.12.0` en los cinco.

## Verificación

```
pnpm build
pnpm test:pack
```

`pnpm test:pack` hace esto y sale con código distinto de 0 si algo falla:

1. `pnpm build` (se salta con `--skip-build`), `pnpm bump check` y `pnpm pack` de los cinco paquetes.
2. Revisa cada tarball: sin `src/`, sin `workspace:`, sin archivos internos (`*.inventory.json`, pruebas,
   `tsconfig`), con `README.md`, `LICENSE`, `CHANGELOG.md`, nombre, licencia MIT, `description`, `keywords`,
   `repository`, `homepage`, `bugs` y `engines`, con cada destino de `exports` dentro, con rango `^` entre
   paquetes de la suite y con `zicon` como peer de `zui` y `zout`.
3. Un proyecto con el paraguas: instala los cinco y comprueba que cada subruta del paraguas es el mismo
   módulo que la del paquete que reexporta, y que un `Button` con icono se dibuja a través de él.
4. Dos proyectos con React, uno con React 19 y otro con React 18 (cada uno con sus `@types/react`): renderiza
   `Button`, `Badge`, `Stack` e `Icon` con `react-dom/server` y compara el marcado; renderiza en un DOM de
   happy-dom y comprueba las refs de `Button`, `Icon`, `Input`, `Switch` y del disparador de `Modal`, `inert` y
   `popovertarget`, sin avisos de React en la consola; resuelve todas las entradas de `exports`, pasa
   `tsc --noEmit` con `skipLibCheck: false` en `Bundler` y `NodeNext` (también importando por el paraguas) con
   TypeScript 5.9, 6 (solo con React 19) y 7 (las declaraciones
   se emiten con 7 y deben servir a quien siga en 5.x), y compila con Vite 8 dos veces: con los paquetes
   sueltos y con `@zuccadev-labs/zuix/styles.css` y las subrutas del paraguas. Falla si el set completo de
   iconos entra en el bundle. Una tercera compilación importa `@zuccadev-labs/zuix/styles.compat.css` y falla si
   la hoja resultante conserva `@import`, `@layer` o `color-mix()`.
5. Un proyecto con solo el paraguas: `zuix-brand` compila una marca propia, `--check` la da por buena y rechaza otra
   sin contraste.
6. Un proyecto sin React: instala los tarballs e importa los módulos `dom`, sueltos y por el paraguas, en
   Node.
7. Con `--next`, un proyecto Next.js (última versión estable, App Router): `next build`, `next start` y una
   pasada en Chrome con marcado de servidor, hidratación e interacción, incluida una ruta que lo importa todo
   por el paraguas.
8. `publint` en los cinco y `@arethetypeswrong/cli` en los cuatro con JavaScript, con `pnpm dlx`. Sin red se
   avisa y no cuenta como fallo; `--skip-lint` los omite.

Los proyectos de prueba tienen su propio `pnpm-workspace.yaml`, que los convierte en raíz independiente.
No uso `pnpm install --ignore-workspace`: en pnpm 12 esa opción también ignora ese archivo, que es donde van
los `overrides` que dirigen cada paquete `@zuccadev-labs/zuix…` a su tarball. Por esos `overrides` esta
prueba no ejercita la resolución por versión desde un registro: eso lo cubre el ensayo de abajo.

La CI ejecuta esta prueba en cada pull request con Node 26 (con `--next`) y con Node 22 y 24.

### Ensayo con registro local

`pnpm test:pack` instala con `overrides` hacia los tarballs. Para comprobar la instalación real (resolución
entre paquetes por versión, sin `overrides`), antes de publicar la `0.1.0` subí los cinco tarballs a un
registro local efímero (verdaccio 6.11.1, sin tocar `~/.npmrc`) y los instalé en proyectos vacíos con
pnpm 12.18.0, npm 12.2.2, yarn 1.22.22 y bun 1.4.4 (Node 26.13.0), el 2026-11-14. El procedimiento está en
[Publicación](./02-publicacion.md#ensayo-contra-un-registro-local).

| Proyecto | pnpm | npm | yarn 1 | bun |
|---|---|---|---|---|
| `@zuccadev-labs/zuix` + React: `Button` con icono con `react-dom/server`, por las subrutas del paraguas; una copia de `zicon` | pasa | pasa | pasa | pasa |
| `@zuccadev-labs/zuix` sin pedir React: `zui/dom`, `zout/dom`, `zicon/dom` y `zicon/element` por el paraguas | pasa | pasa | pasa | pasa |
| `zui` + `zout` + `zicon` + `tokens` + React: el mismo render con los paquetes sueltos; una copia de `zicon` | pasa | pasa | pasa | pasa |
| Solo `tokens`: resuelven `tokens.css`, `css/<marca>.css`, `tokens.json`, `compat/<proyecto>.css`, `tailwind.css` | pasa | pasa | pasa | pasa |
| Solo `zicon`, sin React: `zicon/dom` y `zicon/element` | pasa | pasa | pasa | pasa |
| Solo `zui` (sin declarar `zicon`): `zui/dom` | pasa: instala el peer | pasa: instala el peer | **falla**: yarn 1 no instala peers; hay que añadir `zicon` | pasa: instala el peer |
| Solo `zout` (sin declarar `zicon`): `zout/dom` | pasa | pasa | **falla**, por lo mismo | pasa |

Además, con pnpm, extraje tal cual los bloques de código `tsx` y `js` de los cinco README a un proyecto y
pasaron `tsc --noEmit` (`strict`, `skipLibCheck: false`) con `moduleResolution` `Bundler` y `NodeNext`.

Ese ensayo es de la `0.1.0`, cuando `zui` todavía dependía de una biblioteca de UI que pedía React como
peer: pnpm, npm y bun instalaban `react` y `react-dom` aunque el proyecto no los pidiera. Con la `0.2.0` un
proyecto que solo usa las entradas sin framework no instala React; lo compruebo en `pnpm test:pack`, que
carga los módulos `dom` en un proyecto donde React no está. No he repetido el ensayo con registro para la
`0.2.0`.

No cubierto por el ensayo: el flujo de publicación de npmjs.com, Yarn Berry (PnP), y un navegador sobre los
proyectos instalados desde el registro (el navegador se prueba con `pnpm test:pack --next`, `pnpm test:html`
y `pnpm test:browser`).

## Lo que no he comprobado

- **webpack, Parcel y Rspack contra el paquete publicado.** Pruebo Vite 8 y Next.js con Turbopack. El sitio
  de documentación usa Rspack, pero contra el fuente.
- **`attw` en modo estricto.** Lo ejecuto con el perfil `esm-only`: los paquetes no tienen salida CommonJS.
- **CDN.** Las rutas `dist/*.css` y `dist/*.js` existen en el tarball; no las he probado desde unpkg o
  jsDelivr.
