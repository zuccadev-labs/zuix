// Decide qué iconos registra cada parte del sitio. El set completo de zicon pesa más que todo el resto del JavaScript
// junto: solo lo carga el catálogo (/icons). El paquete común registra los que puede pintar el marco (barras, índice,
// buscador, MDX); cada página de src/pages, los suyos (`import "@generated/zudocs-site/default/icons-<página>"`, que
// escribe scripts/site-plugin.mjs); y cada página de componente, los de sus ejemplos y demos (en el módulo de sus hojas).
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { buildSync } from "esbuild";
import { repoDir, templateDir } from "./config.mjs";

const walk = (dir, test) =>
  existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory()
          ? e.name === "node_modules" || e.name === "dist"
            ? []
            : walk(join(dir, e.name), test)
          : test(e.name)
            ? [join(dir, e.name)]
            : [],
      )
    : [];

const isCode = (n) => /\.tsx?$/.test(n);
/** Páginas de la plantilla con su módulo de iconos; la de iconos importa el set completo por su cuenta. */
const PAGE_FILES = walk(join(templateDir, "src/pages"), isCode).filter((f) => basename(f) !== "icons.tsx");

/**
 * Código que acaba en el navegador al importar unos módulos: ellos y lo que alcanzan de la plantilla, zui y zout, sin lo
 * que no usan. Leer los fuentes enteros de zui contaba casi todos los iconos.
 */
const shippedCode = (input) =>
  buildSync({
    ...input,
    bundle: true,
    write: false,
    outdir: templateDir,
    format: "esm",
    jsx: "automatic",
    logLevel: "error",
    external: ["*.css", "*.json", "@zuccadev-labs/zuix-zicon*", "@docusaurus/*", "@theme/*", "@theme-original/*", "@generated/*"].concat([
      "@easyops-cn/*",
      "@mdx-js/*",
      "react",
      "react/*",
      "react-dom",
      "clsx",
      "mermaid",
      "prism-react-renderer",
    ]),
  }).outputFiles.map((f) => f.text);

// Cualquier cadena literal que sea el nombre de un icono cuenta: sobra alguno, no falta ninguno.
const named = (texts) => texts.flatMap((t) => [...t.matchAll(/["'`]([a-z0-9]+(?:-[a-z0-9]+)*)["'`]/g)].map((m) => m[1]));
const known = new Set(JSON.parse(readFileSync(join(repoDir, "zicon/manifest.json"), "utf8")).icons.map((i) => i.name));
const list = (names) => [...new Set(names)].filter((n) => known.has(n)).sort();

/** Nombres de iconos, ordenados: `common`, los del paquete común; `pages`, los que añade cada página de la plantilla. */
export function siteIcons(ctx) {
  const home = ctx.site.home ?? {};
  const mdx = walk(ctx.docsDir, (n) => n.endsWith(".mdx")).map((f) => readFileSync(f, "utf8"));
  // Un .mdx puede importar otros componentes de zui o zout: cuentan los iconos que pintan por dentro.
  const mdxImports = mdx.flatMap((t) => [...t.matchAll(/^import\s+(\{[^}]*\}\s+from\s+["']@zuccadev-labs\/zuix-z(?:ui|out)["'])/gm)]);
  const common = list([
    "document-text",
    ...ctx.site.docs.areas.map((a) => a.icon),
    ...named(shippedCode({ entryPoints: ["src/theme", "src/mermaid"].flatMap((d) => walk(join(templateDir, d), isCode)) })),
    ...named(mdxImports.flatMap((m) => shippedCode({ stdin: { contents: `export ${m[1]};`, resolveDir: templateDir, loader: "ts" } }))),
    // Iconos de los grupos de componentes (barra lateral, índice, portada) y los escritos en documentos .mdx.
    ...named([readFileSync(join(templateDir, "scripts/components.mjs"), "utf8"), ...mdx]),
  ]);
  const pages = Object.fromEntries(
    PAGE_FILES.map((file) => {
      const page = basename(file, ".tsx");
      const config = page === "index" ? [...(home.actions ?? []), ...(home.sections ?? []).flatMap((s) => s.items)].map((i) => i.icon) : [];
      return [page, list([...config, ...named(shippedCode({ entryPoints: [file] }))]).filter((n) => !common.includes(n))];
    }),
  );
  return { common, pages };
}

/**
 * Iconos de las páginas de componente: `shared`, los que comparten todas (la plantilla y los módulos sin framework, que
 * pintan iconos al actuar); `pages`, Map<componente, los de sus ejemplos y demos>. `demos` y `examples`: los de styles.mjs.
 */
export function componentIcons({ catalog, demos, examples, common }) {
  const page = join(templateDir, "src/components/ComponentPage");
  const cache = new Map();
  const shipped = (file) => {
    if (!cache.has(file)) cache.set(file, named(shippedCode({ entryPoints: [join(page, file)] })));
    return cache.get(file);
  };
  const shared = list(shipped("index.tsx")).filter((n) => !common.includes(n));
  const pages = new Map(
    catalog.map((c) => {
      const texts = [...c.examples, ...c.htmlOnly].flatMap((e) => [e.code, e.html, e.script]).filter(Boolean);
      const names = [
        ...named(texts),
        ...(demos.has(c.name) ? shipped(`demos/${c.name}.tsx`) : []),
        ...(examples.has(c.name) ? shipped(`examples/${examples.get(c.name)}.tsx`) : []),
      ];
      return [c.name, list(names).filter((n) => !common.includes(n) && !shared.includes(n))];
    }),
  );
  return { shared, pages };
}

/** Módulo que registra unos iconos. */
export const iconsModule = (names) =>
  `// GENERADO por zudocs (scripts/icons.mjs).\nimport { registerIcons } from "@zuccadev-labs/zuix-zicon/core";\n${names.map((n, i) => `import * as i${i} from "@zuccadev-labs/zuix-zicon/icons/${n}";`).join("\n")}\nregisterIcons([${names.map((_, i) => `...Object.values(i${i})`).join(", ")}]);\n`;
