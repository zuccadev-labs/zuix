# @zuccadev-labs/zuix-tokens

The single source of design values for the zuix suite: color, material, typography, spacing, shape,
elevation, motion, layers and layout measures. Icons, components and layouts read from here. A brand is one
JSON file; switching brands does not touch any component.

It has no dependencies, and an application loads no JavaScript from it: it publishes CSS and JSON, the font files
of each brand, and a command that turns your own brand file into a stylesheet.

## Install

```
pnpm add @zuccadev-labs/zuix-tokens
```

It also comes inside the full suite, [`@zuccadev-labs/zuix`](https://www.npmjs.com/package/@zuccadev-labs/zuix).

## Usage

With a bundler (Vite, webpack, Next.js…), from the application stylesheet or from JavaScript:

```css
@import "@zuccadev-labs/zuix-tokens/tokens.css";          /* all brands */
```

```js
import "@zuccadev-labs/zuix-tokens/tokens.css";
```

To load a single brand on `:root`, import `@zuccadev-labs/zuix-tokens/css/dazlabs.css` instead of
`tokens.css`. Without a bundler, link `node_modules/@zuccadev-labs/zuix-tokens/dist/tokens.css`.

```html
<html data-theme="dark" data-brand="dazlabs">
```

```css
.card {
  background: var(--z-surface);
  color: var(--z-fg);
  border-radius: var(--z-radius-md);
  padding: var(--z-space-4);
}
```

- `data-theme` is `dark` or `light`. Without the attribute the system preference is followed.
- `data-brand` picks the brand when `tokens.css` is imported. The default brand lives on `:root`.

## One token per use of a color

Brand and status colors come in three flavors. Mixing them up is the usual way to lose contrast.

| Use | Token | Contrast it guarantees |
|---|---|---|
| Fill, border, icon, indicator | `--z-accent`, `--z-success`, `--z-warning`, `--z-danger`, `--z-info` | 3:1 against the surrounding surface |
| Colored text and links | `--z-accent-text`, `--z-success-text`, `--z-warning-text`, `--z-danger-text`, `--z-info-text` | 4.5:1 on every surface and on its own `-soft` background |
| Background with text on top | `--z-accent-solid`, `--z-success-solid`, `--z-warning-solid`, `--z-danger-solid`, `--z-info-solid` | 4.5:1 with `--z-fg-on-accent` in both themes |

## Named accents

A brand can declare named accents, so that each application keeps the brand and gets its own accent color:

```json
"accents": {
  "inventory": { "dark": "#22C55E", "light": "#15803D", "solid": { "dark": "#15803D" } }
}
```

```html
<html data-accent="inventory">
<section data-accent="inventory">…</section>
```

It works on `<html>` and on any container. For each accent and theme the build emits a
`[data-accent="<name>"]` block that redeclares every token derived from the accent (`accent-*`,
`fg-on-accent`, `focus-ring`, `button-primary-*`, `card-hue`…), because variables computed on `:root` are
not recomputed in a descendant. `accent-solid` and `accent-text` follow the brand's own formula unless the
accent sets `solid` or `text`; `fg-on-accent` is the brand's, white or the brand's dark `fg`, whichever
passes. The contrast of every accent is checked with the same pairs as the main accent, and the build fails
if one falls short. Setting an arbitrary `--z-accent` by hand is not supported.

## Your own brand

Start from a bundled brand, edit it and compile it. The output is one stylesheet with its fonts next to it:

```
cp node_modules/@zuccadev-labs/zuix-tokens/brands/zenith.json acme.brand.json
pnpm exec zuix-brand acme.brand.json --out src/brand
```

Import `src/brand/acme.css` instead of `tokens.css`. Contrast is measured like the bundled brands; if a pair falls
short, nothing is written and the error names the pair, the theme and the ratio. `--check` fails when the output is
stale, `--json` is meant for agents and `--no-fonts` leaves the fonts out. The same check without a disk:

```js
import { compileBrand } from "@zuccadev-labs/zuix-tokens/brand";
const { css, families, problems } = compileBrand(brand); // css is null when there are problems
```

## Fonts

Each brand has an optional stylesheet with its `@font-face` rules and the variable `.woff2` files inside the
package (latin and latin-ext subsets, `font-display: swap`, SIL OFL 1.1 licenses in `dist/fonts/licenses/`):

```css
@import "@zuccadev-labs/zuix-tokens/css/dazlabs.css";
@import "@zuccadev-labs/zuix-tokens/fonts/dazlabs.css";
```

The family names match the token stacks, so nothing else changes. Without it, text falls back to the
system fonts; you can also load the fonts yourself under the same family names.

## Entry points

| Entry | Contents |
|---|---|
| `@zuccadev-labs/zuix-tokens/tokens.css` | All brands: the default one on `:root`, the others under `data-brand` |
| `@zuccadev-labs/zuix-tokens/css/<brand>.css` | A single brand on `:root` |
| `@zuccadev-labs/zuix-tokens/fonts/<brand>.css` | The `@font-face` rules of a brand, with its `.woff2` files (optional) |
| `@zuccadev-labs/zuix-tokens/tailwind.css` | Bridge to Tailwind 4 utilities (`@theme inline`) |
| `@zuccadev-labs/zuix-tokens/docusaurus.css` | Map to the variables of the Docusaurus classic theme |
| `@zuccadev-labs/zuix-tokens/tokens.json` | The whole contract, for tools and agents |
| `@zuccadev-labs/zuix-tokens/dtcg/<brand>.<theme>.tokens.json` | Design Tokens format (DTCG 2025.10), one self-contained file per brand and theme |
| `@zuccadev-labs/zuix-tokens/brands/<brand>.json` | The definition of each brand |
| `@zuccadev-labs/zuix-tokens/schema/brand.schema.json` | JSON schema of a brand |
| `@zuccadev-labs/zuix-tokens/compat/<project>.css` | Compatibility layer: a project's old variables as aliases of tokens |
| `@zuccadev-labs/zuix-tokens/brand` | `compileBrand`: your brand file to CSS, in Node or in the browser |
| `@zuccadev-labs/zuix-tokens/brand/engine`, `@zuccadev-labs/zuix-tokens/brand/cli` | Internal, shared with the other packages. Not part of the public contract |

## Levels

| Level | Variable | Who edits it |
|---|---|---|
| Primitive | `--zp-red-500` | The brand |
| Semantic | `--z-accent`, `--z-surface`, `--z-fg` | The brand, by assigning primitives |
| Component | `--z-card-bg`, `--z-button-radius` | The system |

An application reads semantic and component tokens, never primitives.

## Brands and validation

`dazlabs` (default), `zutool`, `zenith` and `zuccadev`, each in a dark and a light theme. The build
validates every brand, named accent and theme: the schema, the required tokens, and WCAG 2.2 contrast — every
text token on every surface (4.5:1), the color pairs the component stylesheets actually use, and control
borders and the focus ring (3:1). A pair below its minimum fails the build.

The tokens also react to system preferences: `pointer: coarse` raises the touch target to 40 px,
`prefers-contrast: more` makes glass opaque and strengthens borders, and `forced-colors` removes the
gradient and the specular highlight.

## Documentation

The guides are written in Spanish.

- [Tokens guide](https://github.com/zuccadev-labs/zuix/blob/main/docs/users/01-tokens.md)
- [Your own brand](https://github.com/zuccadev-labs/zuix/blob/main/docs/users/19-marca-propia.md)
- [Creating a brand](https://github.com/zuccadev-labs/zuix/blob/main/docs/agents/01-marca.md)
- [Migrating a project that has its own CSS variables](https://github.com/zuccadev-labs/zuix/blob/main/docs/users/07-migracion.md)
- [Changelog](https://github.com/zuccadev-labs/zuix/blob/main/tokens/CHANGELOG.md)

## Español

Fuente única de los valores de diseño de la suite zuix. Una marca es un archivo JSON. La guía está en
español en [`docs/users/01-tokens.md`](https://github.com/zuccadev-labs/zuix/blob/main/docs/users/01-tokens.md).

## License

[MIT](https://github.com/zuccadev-labs/zuix/blob/main/LICENSE).
