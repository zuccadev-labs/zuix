# Estilos visuales

Un estilo visual cambia el material de la interfaz: superficies, bordes, sombras, esquinas y trazo. La marca pone los
colores y la tipografía; el estilo, cómo se construyen las piezas. Se elige con `data-skin` y funciona con cualquier
marca, en claro y en oscuro.

## Activarlos

La hoja va aparte, para que no la cargue quien no la usa. El orden respecto a las demás da igual.

```css
@import "@zuccadev-labs/zuix/styles.css";
@import "@zuccadev-labs/zuix/skins.css";
```

Pon `data-skin` donde quieras que empiece: en toda la página, en una zona o en una sola pieza.

```html
<html data-skin="soft">

<section class="z-canvas" data-skin="brutal">…</section>

<button class="z-btn" data-skin="clay">Save</button>
```

En React es el mismo atributo. Si un componente no lo pasa a su elemento, ponlo en el contenedor.

```tsx
<Card data-skin="dots">…</Card>
```

La clase `z-canvas` pinta el fondo de la zona. Hace falta en los estilos que cambian el lienzo: `soft`, `dots`, `tonal`,
`mica` y `terminal`.

## Los estilos

| `data-skin` | Estilo | Cómo es | Va bien en |
|---|---|---|---|
| `glass` | Cristal | Superficies translúcidas con desenfoque. Es el aspecto de zuix sin estilo | Paneles sobre un fondo con color |
| `liquid` | Liquid Glass | Contenido opaco y cristal con canto luminoso en barras, menús y capas | Aplicaciones con mucha navegación flotante |
| `flat` | Plano | Bloques opacos sin sombra ni borde | Herramientas densas |
| `dots` | Puntos | Cifras y gráficas dibujadas con puntos, trama en el fondo | Paneles de datos y dispositivos |
| `brutal` | Neobrutalista | Borde grueso, esquinas rectas y sombra dura | Marcas con carácter, páginas de campaña |
| `soft` | Relieve suave | Piezas del color del fondo que sobresalen o se hunden (neumorfismo) | Pocos controles, grandes |
| `clay` | Arcilla | Volumen blando y esquinas amplias | Educación, infantil, bienvenida |
| `tactile` | Táctil | Biseles y sombra corta, como un mando físico | Audio, controles, paneles de mando |
| `terminal` | Terminal | Letra monoespaciada y líneas, sin relleno | Consolas y herramientas de desarrollo |
| `tonal` | Tonal | Superficies teñidas con el acento, al modo de Material 3 | Aplicaciones móviles |
| `swiss` | Suizo | Retícula, líneas finas y nada más | Editorial, documentación |
| `neon` | Neón | Halo del acento y una esquina cortada. En claro se queda en la línea, sin halo | Juegos, monitorización en oscuro |
| `mica` | Mica | Base opaca apenas teñida y menús translúcidos, al modo de Fluent 2 | Aplicaciones de escritorio |

## Uno dentro de otro

Cada `data-skin` empieza de cero, así que un estilo dentro de otro no arrastra nada. `data-skin="glass"` recupera el aspecto
de serie dentro de una página con otro estilo. Los diálogos, menús y ayudas que abre una zona llevan el estilo de esa zona.

## El estilo de puntos

Necesita su fuente, que también va aparte:

```css
@import "@zuccadev-labs/zuix/tokens/fonts/dots.css";
```

Solo cambia las cifras y los títulos grandes: en texto pequeño la letra de puntos no se lee. Barras, áreas, tartas, líneas,
radar, mapa de calor, progreso y medidores se dibujan con puntos sin tocar sus props. Para una gráfica de columnas de
puntos con los apagados a la vista, usa `<Sparkline type="dots" />`.

## Accesibilidad

- El contraste de los trece estilos se mide en todas las marcas incluidas, en claro y en oscuro, cada vez que se generan los
  tokens. Con una marca propia o un acento con nombre, compruébalo en tu aplicación.
- Ningún estilo quita el borde de campos, casillas e interruptores ni el anillo de foco.
- Si la persona pide más contraste o usa colores forzados, eso manda sobre el estilo.
- `soft` marca poco los límites: úsalo con pocos controles y con su texto siempre visible.

## Límites

- Los avisos (`Toast`) son de toda la aplicación: toman el estilo de `<html>` o `<body>`, no el de una zona.
- `styles.compat.css` no lleva estilos visuales: necesitan `color-mix()`
  ([navegadores](./10-compatibilidad.md)).
- El corte de esquina de `neon` se ve en Chrome 139 o posterior. En los demás, esa esquina sale redondeada.
- `liquid` desenfoca y pone el canto luminoso, pero no deforma lo que hay debajo: solo Chrome sabe hacerlo.
