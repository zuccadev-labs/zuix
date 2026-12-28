---
description: "Qué hace zuix por el posicionamiento (marcado semántico, enlaces rastreables, encabezados) y qué le toca a la aplicación: render en servidor y metadatos."
tipo: guia
---

# SEO con zuix

Qué hace la suite para que un buscador entienda una página hecha con ella y qué tiene que hacer la aplicación.
Resumen: zuix da el marcado; el render en servidor, los metadatos y el mapa del sitio son de la aplicación.

## Lo que hace zuix

| Aspecto | Qué hace la suite |
|---|---|
| Marcado estático | El estándar es HTML: cada componente tiene su marcado en `zui/html.json` y `zout/html.json`, y el binding de React lo produce igual en el servidor. Lo que un buscador lee no depende de que se ejecute JavaScript |
| Enlaces | La navegación pinta `<a href>` cuando le das una URL: `Breadcrumb` (`href` en cada miga, también las del menú «…»), `NavList` y `NavLink`, `NavigationMenu`, `BottomNavigation`, `Link` y anterior y siguiente de `DocsLayout`, que además llevan `rel="prev"` y `rel="next"`. Sin URL, son botones |
| Paginación | `Pagination` con `getHref` son enlaces con `rel="prev"` y `rel="next"`; sin él, botones que cambian la página en el cliente. Ver [Paginación rastreable](#paginación-rastreable) |
| Encabezados | `PageHeader` pinta un `<h1>` por defecto y `PageSection` un `<h2>`; los dos aceptan `headingLevel`, y `AppBar` también (1 o 2). Así una página anidada en otra no repite el `<h1>` |
| Regiones | `Shell` pinta su área de contenido como `<main>` (`mainAs` lo cambia); `LandingLayout` y `AuthLayout` también llevan `<main>`. Las barras de navegación son `<nav>` con nombre accesible |
| Iconos | Son SVG en línea con `aria-hidden`: no añaden texto a la página ni piden archivos aparte |

Los componentes que pintan su contenido a partir de un `<script type="application/json" data-props>` en el modo
sin framework (por ejemplo `TableOfContents` y los widgets de datos) lo generan en el navegador. Lo que importe
a un buscador va escrito en el HTML de la página, no solo en esos datos.

## Lo que hace la aplicación

1. **Renderizar en el servidor o en el build.** Una aplicación de React que solo pinta en el navegador entrega
   un `<div>` vacío. Con Next.js, Astro o cualquier render estático, los componentes de zuix salen en el HTML
   ([Frameworks](./06-frameworks.md#con-nextjs-app-router)).
2. **Poner los metadatos de cada página.** `<title>` y `<meta name="description">` únicos, `<link rel="canonical">`,
   `og:*` para compartir y `lang` en `<html>`. La suite no escribe nada en el `<head>`; `setLocale()` solo
   cambia `lang` ([Idiomas](./14-idiomas.md)).
3. **Un solo `<h1>` por página.** Si una pantalla compone varios `PageHeader`, el segundo baja de nivel con
   `headingLevel`.
4. **Servir cada URL que enlazas.** Un enlace de paginación o de migas solo sirve al buscador si esa URL
   devuelve su página renderizada.
5. **Publicar `sitemap.xml` y `robots.txt`**, y datos estructurados si los quieres: zuix no emite JSON-LD.
   Para unas migas, el bloque `BreadcrumbList` repite lo que muestra `Breadcrumb`.
6. **Dar `alt` y medidas a las imágenes** que pasas a un componente, para que se lean y no desplacen el
   contenido al cargar.

## Paginación rastreable

Con botones, la página 2 solo existe después de un clic. Con `getHref`, cada página es un enlace que el
buscador sigue y que funciona sin JavaScript:

```tsx
<Pagination page={page} pageCount={20} getHref={(n) => `?page=${n}`} />
```

Si además pasas `onPageChange`, un clic normal se queda en la aplicación (navegación en cliente) y Ctrl, ⌘,
Mayús o el botón central abren el enlace como siempre.

Sin framework, el servidor pinta los enlaces de la página actual. El modo DOM no los intercepta ni los
recalcula: navega el navegador.

```html
<nav aria-label="Pagination" class="z-pagination" data-size="md">
  <a class="z-pagination__btn" href="?page=2" rel="prev" aria-label="Previous page">
    <z-icon name="chevron-left" size="14"></z-icon>
  </a>
  <a class="z-pagination__btn" href="?page=1" aria-label="Page 1">1</a>
  <a class="z-pagination__btn" href="?page=2" aria-label="Page 2">2</a>
  <a class="z-pagination__btn" href="?page=3" aria-label="Page 3" aria-current="page">3</a>
  <a class="z-pagination__btn" href="?page=4" aria-label="Page 4">4</a>
  <a class="z-pagination__btn" href="?page=5" aria-label="Page 5">5</a>
  <span class="z-pagination__gap" aria-hidden="true">…</span>
  <a class="z-pagination__btn" href="?page=20" aria-label="Page 20">20</a>
  <a class="z-pagination__btn" href="?page=4" rel="next" aria-label="Next page">
    <z-icon name="chevron-right" size="14"></z-icon>
  </a>
</nav>
```

En la primera y la última página, el extremo que no lleva a ningún sitio es un `<a>` sin `href` con
`aria-disabled="true"` y `role="link"`.

## Migas con datos estructurados

`Breadcrumb` pinta la navegación; el bloque para buscadores lo añade la aplicación con las mismas migas:

```tsx
const items = [
  { label: "Home", href: "https://example.com/" },
  { label: "Projects", href: "https://example.com/projects" },
  { label: "Website redesign" },
];

<Breadcrumb items={items} />
<script
  type="application/ld+json"
  dangerouslySetInnerHTML={{
    __html: JSON.stringify({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: items.map((item, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: item.label,
        ...(item.href ? { item: item.href } : {}),
      })),
    }).replace(/</g, "\\u003c"),
  }}
/>
```

Un bloque JSON-LD no se ejecuta: una CSP sin `'unsafe-inline'` no lo bloquea ni le pide hash.

## Un sitio de documentación con zudocs

La plantilla ya hace lo de la lista anterior por cada página: título y descripción (la del front matter o la
entradilla, recortada a 160 caracteres), canónica, `og:*` con la imagen para compartir y sus medidas, `lang`,
`sitemap.xml` sin la búsqueda ni el 404 (que llevan `noindex`), `robots.txt`, `llms.txt`, JSON-LD `WebSite`
(y `SoftwareSourceCode`, si la configuración declara `repository`) en la portada y `BreadcrumbList` en las páginas con migas. Lo que necesita es `url` y `baseUrl` en
`zudocs.config.json`: sin `url`, el sitio se compila con `noindex` ([Zudocs](./05-zudocs.md)).

## Verificación

En el sitio de zuix, `pnpm test:site buscadores` comprueba en el sitio compilado que título y descripción son
únicos, la canónica es la de cada página, el JSON-LD es válido y coincide con las migas, y que búsqueda y 404
quedan fuera del sitemap.

## Lo que no he comprobado

- No he pasado las páginas por la prueba de resultados enriquecidos de Google: el JSON-LD lo valida la prueba
  del sitio contra las migas que se ven, no contra la herramienta de Google.
- No he repetido Lighthouse con la versión actual: sus cifras son de una auditoría anterior, en móvil simulado
  ([El sitio, medido](../investigations/12-el-sitio-medido.md)).

## Relacionado

- [Accesibilidad](./09-accesibilidad.md): el mismo marcado semántico sirve a los lectores de pantalla.
- [Frameworks](./06-frameworks.md): render en servidor con Next.js y uso sin framework.
- [CSP y Trusted Types](./11-csp-y-trusted-types.md).
