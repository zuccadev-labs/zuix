// Ejemplo con pestañas Vista previa / Código. La vista previa va sobre el lienzo de la marca (el cristal se
// juzga sobre su fondo real) y el código se ve como React o como HTML (preferencia recordada).
import useBaseUrl from "@docusaurus/useBaseUrl";
import CodeBlock from "@theme/CodeBlock";
import { SegmentedControl } from "@zuccadev-labs/zuix-zui";
import "@zuccadev-labs/zuix-zui/styles/components/segmented-control.css";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { createChoice, useChoice } from "../store";

export type CodeMode = "react" | "html";
const codeMode = createChoice<CodeMode>("zudocs.code", ["react", "html"], "react");
/** Lenguaje del código de los ejemplos (React o HTML): se recuerda y se comparte entre todos los ejemplos. */
export const useCodeMode = () => useChoice(codeMode);

type DomModules = { zui: typeof import("@zuccadev-labs/zuix-zui/dom"); zout: typeof import("@zuccadev-labs/zuix-zout/dom") };
let runtime: Promise<DomModules> | undefined;
/**
 * Comportamiento sin framework (zui/dom, zout/dom) e iconos `<z-icon>`, una sola vez y solo donde hay ejemplos.
 * Un solo `import()` por módulo: con dos, el empaquetador escribía dos copias del mismo chunk y el navegador
 * descargaba zui/dom dos veces.
 */
function loadRuntime(): Promise<DomModules> {
  runtime ??= Promise.all([
    import("@zuccadev-labs/zuix-zicon/all"),
    import("@zuccadev-labs/zuix-zicon/element"),
    import("@zuccadev-labs/zuix-zui/dom"),
    import("@zuccadev-labs/zuix-zout/dom"),
  ]).then(([, , zui, zout]) => {
    zui.init();
    zout.init();
    return { zui, zout };
  });
  return runtime;
}

/**
 * Las imágenes de muestra (`/img/…`) son del sitio: en la vista previa llevan su baseUrl. Las demás rutas del contrato
 * (`href="/projects"`) no existen aquí: sus imágenes y precargas se quitan y los enlaces apuntan a `#`. El código
 * conserva todo tal cual.
 */
const withSitePaths = (html: string, base: string) =>
  html
    .replace(/<link\b[^>]*\shref="\/[^"]*"[^>]*>\n?/g, "")
    .replace(/<img\b[^>]*\ssrc="\/(?!img\/)[^"]*"[^>]*>/g, "")
    .replace(/\ssrc="\/img\//g, ` src="${base}img/`)
    .replace(/\shref="\/[^"]*"/g, ' href="#"');

/**
 * Script del ejemplo (el que acompaña al marcado en html.json: pintar un lienzo, escuchar un evento, abrir un tour).
 * Sus `import { … } from "@zuccadev-labs/zuix-zui/dom"` (o zout) se resuelven con los módulos ya cargados; otro
 * import no se puede ejecutar aquí y el script se omite.
 */
function runScript(script: string, modules: { zui: unknown; zout: unknown }) {
  const body = script.replace(
    /^import\s*\{([^}]*)\}\s*from\s*"@zuccadev-labs\/zuix-(zui|zout)\/dom";?[ \t]*$/gm,
    (_, names: string, pkg: string) => `const {${names}} = __${pkg};`,
  );
  if (/^\s*import\s/m.test(body)) return;
  try {
    new Function("__zui", "__zout", body)(modules.zui, modules.zout);
  } catch (error) {
    console.error("zudocs: el script del ejemplo falló", error);
  }
}

/** Marcado del contrato HTML en vivo: el mismo que emite el binding de React, movido por zui/dom. */
export function HtmlPreview({ html, script }: { html: string; script?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const base = useBaseUrl("/");
  useEffect(() => {
    let alive = true;
    void loadRuntime().then(({ zui, zout }) => {
      if (!alive || !ref.current) return;
      // Una llamada en curso con la fecha fija del contrato marcaría cientos de horas.
      for (const el of ref.current.querySelectorAll<HTMLElement>("[data-started-at]"))
        el.dataset.startedAt = new Date(Date.now() - 65_000).toISOString();
      zui.hydrate(ref.current);
      zout.hydrate(ref.current);
      if (script) runScript(script, { zui, zout });
    });
    return () => {
      alive = false;
    };
  }, [script]);
  const markup = { __html: withSitePaths(html, base) };
  // biome-ignore lint/security/noDangerouslySetInnerHtml: marcado del contrato HTML de la suite (html.json), generado en el repositorio
  return <div ref={ref} className="zd-preview__stage z-root" data-z-dom="" dangerouslySetInnerHTML={markup} />;
}

export function Example({
  title,
  owner,
  react,
  html,
  preview,
  column,
  script,
}: {
  title: string;
  /** Componente al que pertenece el ejemplo (para el aviso de vista previa que falta). */
  owner?: string;
  react?: string;
  html?: string;
  /** Script del ejemplo HTML (se ejecuta tras hidratar la vista previa). */
  script?: string;
  /** Vista previa propia (demo de React). Sin ella se pinta el HTML. */
  preview?: ReactNode;
  column?: boolean;
}) {
  const [tab, setTab] = useState<"preview" | "code">("preview");
  const [mode, setMode] = useCodeMode();
  const both = Boolean(react && html);
  const shown: CodeMode = both ? mode : react ? "react" : "html";
  const code = shown === "react" ? react : html;
  const canPreview = Boolean(preview || html);
  // Todo ejemplo se ve en vivo: sin marcado del contrato ni demo de React, el build del sitio (render en el
  // servidor) se detiene aquí con el nombre del ejemplo. En desarrollo, la página lo dice en su lugar.
  if (!canPreview && typeof window === "undefined")
    throw new Error(
      `zudocs: el ejemplo «${title}»${owner ? ` de ${owner}` : ""} no tiene vista previa. Añade su demo en ComponentPage/examples o su marcado en html.json.`,
    );
  const current = canPreview ? tab : "code";
  return (
    <div className="zd-example">
      <div className="zd-example__bar">
        {canPreview ? (
          <SegmentedControl
            size="sm"
            label={`${title}: vista`}
            value={current}
            onValueChange={(v) => setTab(v as "preview" | "code")}
            items={[
              { value: "preview", label: "Vista previa", icon: "eye" },
              { value: "code", label: "Código", icon: "code-bracket" },
            ]}
          />
        ) : (
          <span className="zd-example__note" role="alert">
            Falta la vista previa de este ejemplo
          </span>
        )}
        {current === "code" && both ? (
          <SegmentedControl
            size="sm"
            label={`${title}: lenguaje del código`}
            value={mode}
            onValueChange={(v) => setMode(v as CodeMode)}
            items={[
              { value: "react", label: "React" },
              { value: "html", label: "HTML" },
            ]}
          />
        ) : null}
      </div>
      {current === "preview" ? (
        <div className="zd-preview" data-column={column || undefined}>
          {preview ? <div className="zd-preview__stage z-root">{preview}</div> : html ? <HtmlPreview html={html} script={script} /> : null}
        </div>
      ) : code ? (
        <CodeBlock language={shown === "react" ? "tsx" : "html"}>{code}</CodeBlock>
      ) : null}
    </div>
  );
}
