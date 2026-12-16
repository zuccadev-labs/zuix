// Metadatos para buscadores que el tema de Docusaurus no pone: descripción limpia y con longitud de resumen, y
// datos estructurados (JSON-LD). Los bloques JSON-LD no se ejecutan: la CSP de `zudocs headers` no les pide hash.
import Head from "@docusaurus/Head";
import { useBaseUrlUtils } from "@docusaurus/useBaseUrl";

/** Longitud a la que los buscadores suelen cortar la descripción en sus resultados. */
const MAX_DESCRIPTION = 160;

/**
 * Descripción para `<meta name="description">` a partir de un texto de Markdown: sin comillas invertidas, enlaces
 * ni etiquetas, en una línea y, si pasa de 160 caracteres, cortada en una palabra con «…».
 */
export function metaDescription(text = ""): string {
  let untagged = text.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
  // Se repite hasta que no queda etiqueta: una sola pasada deja «<scr<b>ipt>» convertido en «<script>».
  for (let prev = ""; prev !== untagged; ) {
    prev = untagged;
    untagged = untagged.replace(/<[^<>]*>/g, "");
  }
  const plain = untagged.replace(/[<>]/g, "").replace(/[`*_]/g, "").replace(/\s+/g, " ").trim();
  if (plain.length <= MAX_DESCRIPTION) return plain;
  const cut = plain.slice(0, MAX_DESCRIPTION - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > MAX_DESCRIPTION / 2 ? cut.slice(0, space) : cut).replace(/[\s,;:.(—–-]+$/, "")}…`;
}

/** Un bloque JSON-LD en el `<head>`. `<` se escapa para que el texto no pueda cerrar la etiqueta. */
export function JsonLd({ data }: { data: object }) {
  return (
    <Head>
      <script type="application/ld+json">{JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c")}</script>
    </Head>
  );
}

/** URL absoluta de una ruta del sitio (con `url` y `baseUrl`). */
export function useAbsoluteUrl(): (path: string) => string {
  const { withBaseUrl } = useBaseUrlUtils();
  return (path) => withBaseUrl(path, { absolute: true });
}

/**
 * BreadcrumbList de unas migas. Solo si todas menos la última enlazan a una página: una miga sin destino no se
 * puede declarar, y una lista a medias describe mal la jerarquía.
 */
export function BreadcrumbsLd({ items }: { items: { label: string; to?: string }[] }) {
  const absolute = useAbsoluteUrl();
  const linked = items.slice(0, -1).every((c) => c.to);
  if (items.length < 2 || !linked) return null;
  return (
    <JsonLd
      data={{
        "@type": "BreadcrumbList",
        itemListElement: items.map((c, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: c.label,
          ...(c.to && i < items.length - 1 ? { item: absolute(c.to) } : {}),
        })),
      }}
    />
  );
}

/** `noindex` para páginas que no deben salir en un buscador (resultados de búsqueda, 404). */
export function NoIndex() {
  return (
    <Head>
      <meta name="robots" content="noindex, follow" />
    </Head>
  );
}
