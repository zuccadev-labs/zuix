// Servidor local del editor. Solo escucha en 127.0.0.1 y solo atiende a su propia página: el nombre del host se
// comprueba (un dominio ajeno que resuelva a 127.0.0.1 no entra) y para escribir hace falta el origen del editor.
import { createReadStream, mkdirSync, readdirSync, readFileSync, realpathSync, unwatchFile, watchFile, writeFileSync } from "node:fs";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { basename, extname, join, sep } from "node:path";
import type { BrandFile, PageDocument } from "@zuccadev-labs/zuix-zui/editor";
import { fontsOf, readBrand, saveBrand } from "./brand-file";
import { IMAGES, MAX_IMAGE_MB } from "./media";
import { readPage, savePage } from "./page-file";

const MB = 1024 * 1024;
const MAX_PAGE_MB = 8;
const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
};
const MAX_IMAGES = 300;
const EDITOR_CSP =
  "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'";
// El lienzo pinta contenido del documento: sin conexiones, y con las imágenes que la página enlace. Su origen es opaco,
// así que se nombra el del servidor en vez de confiar en que cada navegador resuelva 'self'.
const canvasCsp = (own: string) =>
  `default-src 'none'; script-src ${own}; style-src ${own} 'unsafe-inline'; font-src ${own}; img-src http: https: data:; media-src http: https:; base-uri 'none'; frame-ancestors ${own}; require-trusted-types-for 'script'; trusted-types zuix-zui`;

export interface ServeOptions {
  /** Archivo de la página. Si no existe, se crea al guardar el primer cambio. */
  file: string;
  /** Carpeta con lo empaquetado. */
  assets: string;
  /** Hojas del proyecto que se añaden al lienzo (la marca, por ejemplo). */
  css?: string[];
  port?: number;
  /** Carpeta pública del proyecto: sus imágenes se eligen en el editor y se ven en la página con la misma ruta que tendrán publicadas. */
  publicDir?: string;
  /** Archivo de marca del proyecto. Si no existe, se crea al guardar el primer cambio. */
  brand?: string;
  /** Carpeta con las fuentes que trae zuix (`tokens/dist/fonts`). */
  fonts?: string;
}

/** Las imágenes de la carpeta, como rutas desde la raíz del sitio. Sin ocultos ni enlaces simbólicos. */
function images(root: string, folder = "", found: string[] = []): string[] {
  for (const entry of readdirSync(join(root, folder), { withFileTypes: true })) {
    if (found.length >= MAX_IMAGES) break;
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    const path = `${folder}/${entry.name}`;
    if (entry.isDirectory()) images(root, path, found);
    else if (entry.isFile() && IMAGES[extname(entry.name).toLowerCase()]) found.push(path);
  }
  return found;
}

/** El archivo real de una ruta pedida, si es una imagen y está dentro de la carpeta. */
function imageAt(root: string, pathname: string): string | null {
  try {
    const path = realpathSync(join(root, decodeURIComponent(pathname)));
    return IMAGES[extname(path).toLowerCase()] && path.startsWith(realpathSync(root) + sep) ? path : null;
  } catch {
    return null;
  }
}

/**
 * Guarda una imagen en `img/` de la carpeta pública y devuelve su ruta desde la raíz del sitio, o null si no es una imagen.
 * Nunca escribe encima de otra: con el mismo contenido se queda la que hay, y si no, se numera.
 */
function addImage(root: string, name: string, data: Buffer): string | null {
  const ext = extname(name).toLowerCase();
  if (!Object.hasOwn(IMAGES, ext) || !data.length) return null;
  const folder = join(root, "img");
  mkdirSync(folder, { recursive: true });
  if (!realpathSync(folder).startsWith(realpathSync(root) + sep)) throw new Error("la carpeta img es un enlace a otro sitio");
  // Solo letras, números y guiones: la ruta vale igual en la dirección, en el archivo y en cualquier disco.
  const slug = basename(name, extname(name))
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 80)
    .replace(/^-|-$/g, "");
  for (let n = 1; ; n++) {
    const file = `${slug || "imagen"}${n > 1 ? `-${n}` : ""}${ext}`;
    try {
      writeFileSync(join(folder, file), data, { flag: "wx" });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      const there = imageAt(root, `/img/${file}`);
      if (!there || !readFileSync(there).equals(data)) continue;
    }
    return `/img/${file}`;
  }
}

async function bytes(request: IncomingMessage, mb: number): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > mb * MB) throw new Error(`pesa más de ${mb} MB`);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}
const body = async (request: IncomingMessage) => (await bytes(request, MAX_PAGE_MB)).toString("utf8");

export async function serve({
  file,
  assets,
  css = [],
  port = 0,
  publicDir,
  brand,
  fonts = "",
}: ServeOptions): Promise<{ url: string; close: () => Promise<void> }> {
  const listeners = new Set<ServerResponse>();
  let state: { selected: string | null; sizeClass: string | null } = { selected: null, sizeClass: null };
  /** Las fuentes de la marca tal como está en el disco: nombre en la hoja y contenido. */
  let brandFonts: Record<string, Uint8Array> = {};
  const withFonts = (document: BrandFile | null) => {
    if (!brand || !document) return {};
    const { files, ...sheet } = fontsOf(brand, document, fonts);
    brandFonts = files;
    return { fonts: sheet };
  };
  const json = (response: ServerResponse, status: number, value: unknown) => {
    response.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
    response.end(JSON.stringify(value));
  };

  const server: Server = createServer((request, response) => {
    handle(request, response).catch((error: Error) => {
      if (response.headersSent) response.destroy();
      else json(response, 500, { message: error.message });
    });
  });

  async function handle(request: IncomingMessage, response: ServerResponse) {
    const host = request.headers.host ?? "";
    const { port: own } = server.address() as AddressInfo;
    if (host !== `127.0.0.1:${own}` && host !== `localhost:${own}`) return json(response, 403, { message: "host no admitido" });
    response.setHeader("x-content-type-options", "nosniff");
    response.setHeader("referrer-policy", "no-referrer");
    const { pathname, searchParams } = new URL(request.url ?? "/", `http://${host}`);

    if (pathname === "/api/page" && request.method === "GET") return json(response, 200, { name: basename(file), ...readPage(file) });
    if (pathname === "/api/page" && request.method === "PUT") {
      if (request.headers.origin !== `http://${host}`) return json(response, 403, { message: "origen no admitido" });
      const { document, base } = JSON.parse(await body(request)) as { document: PageDocument; base: string };
      const result = savePage(file, document, base);
      return json(response, result.ok ? 200 : result.reason === "conflict" ? 409 : 422, result);
    }
    if (pathname === "/api/brand" && request.method === "GET") {
      if (!brand) return json(response, 200, { name: null });
      const state = readBrand(brand);
      return json(response, 200, { name: basename(brand), ...state, ...withFonts(state.document) });
    }
    if (pathname === "/api/brand" && request.method === "PUT") {
      if (request.headers.origin !== `http://${host}`) return json(response, 403, { message: "origen no admitido" });
      if (!brand) return json(response, 404, { message: "el editor se abrió sin marca" });
      const { document, base } = JSON.parse(await body(request)) as { document: BrandFile; base: string };
      const result = saveBrand(brand, document, base);
      if (!result.ok) return json(response, result.reason === "conflict" ? 409 : 422, result);
      return json(response, 200, { ...result, ...withFonts(document) });
    }
    if (pathname === "/api/state" && request.method === "GET") return json(response, 200, state);
    if (pathname === "/api/state" && request.method === "PUT") {
      if (request.headers.origin !== `http://${host}`) return json(response, 403, { message: "origen no admitido" });
      const { selected, sizeClass } = JSON.parse(await body(request)) as Record<string, unknown>;
      state = {
        selected: typeof selected === "string" ? selected : null,
        sizeClass: typeof sizeClass === "string" ? sizeClass : null,
      };
      return json(response, 200, state);
    }
    if (pathname === "/api/media" && request.method === "GET")
      return json(response, 200, { files: publicDir ? images(publicDir).map(encodeURI).sort() : null });
    if (pathname === "/api/media" && request.method === "POST") {
      if (request.headers.origin !== `http://${host}`) return json(response, 403, { message: "origen no admitido" });
      if (!publicDir) return json(response, 404, { message: "el editor se abrió sin carpeta pública" });
      const path = addImage(publicDir, searchParams.get("name") ?? "", await bytes(request, MAX_IMAGE_MB));
      return path ? json(response, 201, { path }) : json(response, 415, { message: "no es una imagen admitida" });
    }
    if (pathname === "/api/events" && request.method === "GET") {
      response.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store" });
      response.write(": listo\n\n");
      listeners.add(response);
      response.on("close", () => listeners.delete(response));
      return;
    }
    if (request.method !== "GET") return json(response, 405, { message: "método no admitido" });

    if (pathname === "/project.css") {
      // shortcut: las rutas relativas `url()` de estas hojas no se sirven; hace falta una carpeta pública del proyecto.
      response.writeHead(200, { "content-type": TYPES[".css"], "cache-control": "no-store" });
      return response.end(css.map((path) => readFileSync(path, "utf8")).join("\n"));
    }
    const font = pathname.startsWith("/fonts/") ? decodeURIComponent(pathname.slice(1)) : "";
    if (font.endsWith(".woff2") && Object.hasOwn(brandFonts, font)) {
      // El lienzo tiene origen opaco y las fuentes se piden con CORS.
      response.writeHead(200, { "content-type": TYPES[".woff2"], "cache-control": "no-cache", "access-control-allow-origin": "*" });
      return response.end(brandFonts[font]);
    }
    const image = publicDir && request.method === "GET" ? imageAt(publicDir, pathname) : null;
    if (image) {
      // Un SVG abierto en su propia pestaña podría traer un script: sin permisos y sin origen, no hace nada.
      response.writeHead(200, {
        "content-type": IMAGES[extname(image).toLowerCase()],
        "cache-control": "no-cache",
        "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      });
      createReadStream(image)
        .on("error", () => response.destroy())
        .pipe(response);
      return;
    }
    const name = pathname === "/" ? "editor.html" : pathname.slice(1);
    const type = TYPES[extname(name)];
    // Un solo nivel y con nombre conocido: no se sale de la carpeta ni se sirve el comando.
    if (!type || !/^[\w-]+\.\w+$/.test(name)) return json(response, 404, { message: "no existe" });
    const stream = createReadStream(join(assets, name));
    stream.on("error", () => json(response, 404, { message: "no existe" }));
    stream.on("open", () => {
      response.writeHead(200, {
        "content-type": type,
        "cache-control": "no-cache",
        ...(name === "editor.html" ? { "content-security-policy": EDITOR_CSP } : {}),
        ...(name === "canvas.html" ? { "content-security-policy": canvasCsp(`http://${host}`) } : {}),
        // El lienzo tiene origen opaco y las fuentes se piden con CORS.
        ...(type === TYPES[".woff2"] ? { "access-control-allow-origin": "*" } : {}),
      });
      stream.pipe(response);
    });
  }

  // Por sondeo y no con fs.watch: aguanta que el archivo se cree, se borre o se sustituya, y las unidades de red.
  const notify = (event: string) => () => {
    for (const listener of listeners) listener.write(`event: ${event}\ndata: {}\n\n`);
  };
  const changed = notify("change");
  const rebranded = notify("brand");
  watchFile(file, { interval: 300 }, changed);
  if (brand) watchFile(brand, { interval: 300 }, rebranded);

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", resolve);
  });
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/`,
    close: () => {
      unwatchFile(file, changed);
      if (brand) unwatchFile(brand, rebranded);
      for (const listener of listeners) listener.end();
      server.closeAllConnections();
      return new Promise((resolve) => server.close(() => resolve()));
    },
  };
}
