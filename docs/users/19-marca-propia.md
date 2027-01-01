# Marca propia en tu proyecto

Una marca es un archivo JSON con tu paleta, tus fuentes y los valores de cada tema. El comando `zuix-brand` lo
convierte en una hoja de estilos con la tipografía dentro. No hace falta tocar el repositorio de zuix ni ningún
componente.

## Pasos

1. Copia una marca de serie como punto de partida:

   ```sh
   cp node_modules/@zuccadev-labs/zuix-tokens/brands/zenith.json acme.brand.json
   ```

   Con pnpm y solo el paraguas instalado, `zuix-tokens` no aparece en tu `node_modules`: instálalo también o copia
   el archivo [desde el repositorio](https://github.com/zuccadev-labs/zuix/tree/main/tokens/brands).
2. Cambia `name`, `label`, los primitivos, las fuentes y los valores de cada tema. En `$schema` pon
   `./node_modules/@zuccadev-labs/zuix-tokens/schema/brand.schema.json` y tu editor de código te ayudará a completar.
3. Genera la hoja:

   ```sh
   pnpm exec zuix-brand acme.brand.json --out src/brand
   ```

4. Impórtala en lugar de `tokens.css`:

   ```css
   @import "./brand/acme.css";
   @import "@zuccadev-labs/zuix-zui/styles.css";
   @import "@zuccadev-labs/zuix-zout/styles.css";
   ```

   Con el paraguas va **detrás**, porque las dos hojas escriben en `:root` y gana la última:

   ```css
   @import "@zuccadev-labs/zuix/styles.css";
   @import "./brand/acme.css";
   ```

Con tu marca no pongas `data-brand` en `<html>`. El tema se elige igual que siempre, con `data-theme`.

Si prefieres verlo mientras lo cambias, el [editor del repositorio](./12-conectar-un-editor.md#el-editor-del-repositorio)
abre este archivo con `--brand` y hace el paso 1 por ti.

## El archivo

```json
{
  "$schema": "./node_modules/@zuccadev-labs/zuix-tokens/schema/brand.schema.json",
  "name": "acme",
  "label": "Acme",
  "primitives": { "blue-500": "#2563EB", "blue-700": "#1D4ED8", "ink": "#0B1220" },
  "fonts": {
    "sans": "\"Acme Sans\", ui-sans-serif, system-ui, sans-serif",
    "mono": "\"Geist Mono Variable\", ui-monospace, monospace",
    "faces": [{ "family": "Acme Sans", "src": "./fonts/acme-sans.woff2", "weight": "100 900" }]
  },
  "themes": {
    "dark": { "accent": "{p.blue-500}", "accent-solid": "{p.blue-700}" },
    "light": { "accent": "{p.blue-700}" }
  }
}
```

Está recortado: cada tema lleva los 30 tokens obligatorios, y el comando dice cuáles faltan. Qué token sale de cuál y
cómo se declaran los acentos con nombre está en [Cambiar de marca](../agents/01-marca.md).

## Fuentes

El comando busca un archivo para la primera familia de cada pila, en este orden:

1. `fonts.faces`: tus `.woff2`, con ruta relativa al archivo de marca y dentro de su carpeta. `family` se escribe igual
   que en la pila. Solo estilo normal; una cursiva la cargas en tu propia hoja.
2. Las familias que ya trae zuix: DM Sans, Geist, Geist Mono, Hanken Grotesk, JetBrains Mono y Unbounded. En la pila llevan
   «Variable» detrás: `"Geist Mono Variable"`.
3. `@fontsource-variable/<familia>`, si lo tienes instalado en el proyecto.

Las genéricas (`system-ui`, `sans-serif`…) no necesitan archivo. Si una familia no aparece, es un error: sin él, la
página saldría con la letra del sistema y nadie se enteraría. Con `--no-fonts` las fuentes quedan fuera y las cargas tú.

Comprueba que la licencia de tu tipografía permite servirla en la web. Las que copia de zuix y de Fontsource llevan la
suya en `fonts/licenses/`.

## Opciones y códigos de salida

| Opción | Qué hace |
|---|---|
| `--out <carpeta>` | Obligatoria. Escribe `<nombre>.css` y `fonts/` |
| `--no-fonts` | No incluye las fuentes |
| `--check` | No escribe; falla si la salida no está al día |
| `--json` | Da el resultado como `{ ok, files, problems }`, para un agente o un script |

| Código | Significado |
|---|---|
| 0 | Todo bien |
| 1 | La marca tiene problemas, o la salida no está al día con `--check`. No se escribe nada |
| 2 | El comando está mal escrito |

La hoja es de una versión de zuix: al actualizar hay que generarla otra vez. Lo cómodo es no versionarla y dejarlo en
`package.json`; si la versionas, pon `--check` en tu CI.

```json
"scripts": { "prebuild": "zuix-brand acme.brand.json --out src/brand" }
```

## Contraste

Tu marca se mide como las de la suite, en los dos temas y con cada acento: texto sobre cada superficie, los pares que
usan de verdad los componentes, bordes y foco. Si algo no llega, no hay hoja, y no existe una opción para saltárselo:

```
✗ themes.light: accent-text sobre panel: 3.12 (mín. 4.5)
```

Lo habitual es arreglarlo con un tono más oscuro o más claro del mismo color en `accent-text` o `accent-solid`, sin
tocar tu acento. Los colores se escriben en hexadecimal, `rgb()` o `color-mix()` en `srgb`: `oklch()` y `hsl()` no se
pueden medir todavía y son un error, no un aviso.

Una versión `MENOR` de zuix puede medir un par nuevo y pedirte un ajuste; lo encontrarás en su registro de cambios. Un
token nuevo, en cambio, siempre trae un valor por defecto: tu archivo no deja de valer porque falte.

## Desde código

`compileBrand` hace lo mismo sin tocar el disco, también en el navegador:

```ts
import { compileBrand } from "@zuccadev-labs/zuix-tokens/brand"; // o "@zuccadev-labs/zuix/brand"

const { css, families, problems, contrast } = compileBrand(brand);
```

`css` es `null` si hay problemas. No lanza con un archivo mal formado: cada problema trae `code`, `path`, `message` y,
si es de contraste, el par (`what`), su razón (`ratio`) y el mínimo (`min`). `families` son las fuentes que tienes que
cargar por tu cuenta.

El [editor de marca](./12-conectar-un-editor.md#marca) exporta este mismo archivo.

## Qué acepta

La marca se trata como un dato que puede venir de fuera. Un valor solo admite colores, medidas, sombras, degradados y
curvas: nada que cierre la declaración ni cargue un archivo. Las fuentes no admiten URL, y una ruta o un enlace
simbólico que salga de la carpeta de la marca es un error, igual que un archivo que no sea WOFF2.

## Lo que no hace

- No inventa una paleta a partir de un color ni hereda de otra marca.
- No genera la versión del [modo compat](./10-compatibilidad.md#modo-compat) para navegadores antiguos.
- No comprueba que una medida sea una medida: `"radius-md": "azul"` pasa y el navegador la ignora.
- No borra de la carpeta de salida las fuentes que tu marca dejó de usar.
