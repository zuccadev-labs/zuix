# Cambiar de marca

Una marca es un archivo: `tokens/brands/<nombre>.json`. Los componentes no se tocan. Esta guía es para una marca de la
suite; en un proyecto que solo consume zuix se usa el comando `zuix-brand`
([Marca propia en tu proyecto](../users/19-marca-propia.md)), con el mismo archivo y las mismas reglas.

## Reglas

1. La marca define primitivos, fuentes y los tokens semánticos de cada tema. No define componentes.
2. Cada tema (`dark` y `light`) define todos los tokens obligatorios. Un token que solo aparece en un tema es
   un error.
3. El contraste no se negocia: si `pnpm tokens` falla, se ajusta la marca, no la validación.
4. No se edita `tokens/dist/`: se regenera.

## Pasos

1. Copiar `tokens/brands/dazlabs.json` a `tokens/brands/<nombre>.json`.
2. Cambiar `name` y `label`.
3. Definir los **primitivos**: la paleta en bruto de la marca.
4. Definir las **fuentes**: `display`, `sans` y `mono`. Sin tipografía propia, la familia base de la suite:
   Geist y Geist Mono (`display` toma `sans` si falta). La primera familia de cada pila sale en
   `fonts/<nombre>.css` si existe en `@fontsource-variable`: añade su paquete a las `devDependencies` de
   `tokens/package.json`. Si no existe, `pnpm tokens` lo avisa y esa familia la carga la aplicación.
5. Asignar los **semánticos** de cada tema (`dark` y `light`) con `{p.nombre}`.
6. Ejecutar `pnpm tokens`.

```json
{
  "$schema": "../schema/brand.schema.json",
  "name": "acme",
  "label": "Acme",
  "primitives": { "blue-500": "#2563EB", "blue-700": "#1D4ED8", "ink": "#0B1220" },
  "fonts": {
    "sans": "\"Geist Variable\", \"Geist\", ui-sans-serif, system-ui, sans-serif",
    "mono": "\"Geist Mono Variable\", \"Geist Mono\", ui-monospace, monospace"
  },
  "themes": {
    "dark": { "accent": "{p.blue-500}", "accent-solid": "{p.blue-700}", "canvas": "{p.ink}" },
    "light": { "accent": "{p.blue-700}" }
  }
}
```

El ejemplo está recortado: cada tema debe definir todos los tokens obligatorios. `pnpm tokens` lista los
que falten.

## Qué se deriva solo

Estos tokens salen de los que define la marca; solo se escriben si el derivado no llega al contraste.

| Token | Sale de |
|---|---|
| `accent-hover`, `accent-soft` | `accent` |
| `accent-solid`, `accent-solid-hover` | `accent`, oscurecido al pasar el puntero |
| `accent-text`, `success-text`, `warning-text`, `danger-text`, `info-text` | El color mezclado con `fg` |
| `success-solid`, `warning-solid`, `danger-solid`, `info-solid` | El color mezclado con negro |
| `accent-ring`, `focus-ring` | `accent-text` |
| `success-soft`, `warning-soft`, `danger-soft`, `info-soft` | El color al 18 o 20 % |

Si el acento de la marca no da contraste con texto blanco, se define `accent-solid` con un tono más oscuro,
como hacen las marcas incluidas en su tema oscuro.

## Acentos con nombre

Para que cada aplicación de la marca tenga su color, se declaran en `accents` (no se crea otra marca):

```json
"accents": {
  "inventory": { "dark": "{p.green-500}", "light": "{p.green-700}", "solid": { "dark": "{p.green-700}" } }
}
```

1. Un color por tema, literal o `{p.primitivo}`. No inventes el color de una aplicación: pídelo.
2. `solid` y `text` son opcionales, por tema; solo se escriben si `pnpm tokens` falla sin ellos. Un acento
   claro en el tema oscuro casi siempre necesita `solid`.
3. El resto lo deriva el build y lo mide con los mismos pares que el acento principal. Si falla, se ajusta el
   acento, no la validación.

Uso: `data-accent="<nombre>"` en `<html>` o en un contenedor ([Acento por aplicación](../users/01-tokens.md#acento-por-aplicación)).

## Qué valida `pnpm tokens`

| Comprobación | Mínimo |
|---|---|
| La marca cumple `schema/brand.schema.json`; sin referencias circulares; mismos tokens en los dos temas | — |
| Cada token de texto (`fg`, `fg-muted`, `fg-subtle`, los `-text`) sobre cada superficie | 4.5:1 |
| Texto sobre los fondos `-solid` y sobre el acento sólido | 4.5:1 |
| Cada par de color que usan las hojas de `zui` y `zout` | 4.5:1 en texto; 3:1 en iconos e indicadores |
| Borde de los controles y anillo de foco contra lo que los rodea | 3:1 |

Las superficies translúcidas se componen sobre el lienzo y sobre los extremos de su degradado. Un degradado
con manchas claras en tema oscuro baja el contraste del texto que va sobre el cristal: si falla, se atenúa
el degradado o se sube la opacidad de `glass-bg`.

## Usar la marca

| Dónde | Cómo |
|---|---|
| Una aplicación con una sola marca | Importar `@zuccadev-labs/zuix-tokens/css/<nombre>.css` y, si quiere las fuentes, `@zuccadev-labs/zuix-tokens/fonts/<nombre>.css` |
| Varias marcas a la vez | Importar `@zuccadev-labs/zuix-tokens/tokens.css` y poner `data-brand="<nombre>"` en `<html>` |
| El sitio de documentación | `"brand": "<nombre>"` en `zudocs/zudocs.config.json`, y sus fuentes en `fonts` |
| Marca por defecto de la suite | `tokens/config.json` |

El tema se elige con `data-theme="dark"` o `"light"` en `<html>`.

Una marca nueva necesita sus entradas explícitas en `tokens/package.json` (`./css/<nombre>.css` y
`./fonts/<nombre>.css`) y en `suite/` (`tokens-<nombre>.css`, `tokens-fonts-<nombre>.css` y `exports`).
`pnpm tokens` falla si falta la de `fonts/` o alguna del paraguas. Añádela también a la lista de `tools/compat.mjs`
(su hoja `<nombre>.compat.css`), a las dos de `tools/visual-audit.mjs` y a `tokens/package.json` como
`./css/<nombre>.compat.css`: eso no lo comprueba `pnpm tokens`.

Para una marca de otro proyecto no hace falta nada de esto: se compila desde fuera con `zuix-brand`
([Marca propia](../users/19-marca-propia.md)).

## Lo que una marca puede cambiar además del color

- **Escala** (`scale`): radios, espaciado, medidas de layout como `sidebar-width`.
- **Tokens de componente** (`component`): por ejemplo `button-radius` para botones rectos.

## Verificación

| Comando | Objetivo |
|---|---|
| `pnpm tokens` | Sin fallos en los dos temas |
| `pnpm style-audit` | 0 |
| `pnpm test:unit tokens` | Sin fallos |
