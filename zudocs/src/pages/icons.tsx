import { useMemo, useState } from "react";
// Página de catálogo: carga el set completo de iconos. El resto del sitio solo lleva los que usa.
import "@zuccadev-labs/zuix-zicon/all";
import Layout from "@theme/Layout";
import { Icon, type IconEffect, type IconName, type IconTone, type IconVariant } from "@zuccadev-labs/zuix-zicon/core";
import manifest from "@zuccadev-labs/zuix-zicon/manifest.json";
import { SearchInput, SegmentedControl, Select } from "@zuccadev-labs/zuix-zui";
import "@zuccadev-labs/zuix-zui/styles/components/search-input.css";
import "@zuccadev-labs/zuix-zui/styles/components/segmented-control.css";
import "@zuccadev-labs/zuix-zui/styles/components/select.css";
import { Crumbs, DocsShell, PageGrid } from "../components/Shell";

const categories = manifest.categories as Record<string, { en: string; es: string }>;

const toneLabels: Record<IconTone, string> = {
  accent: "Acento",
  success: "Éxito",
  warning: "Aviso",
  danger: "Peligro",
  info: "Información",
};

/** Una muestra por tono arriba del catálogo, para ver el cristal sin tocar nada. */
const showcase: { name: IconName; tone: IconTone }[] = [
  { name: "calendar", tone: "accent" },
  { name: "chart-bar", tone: "success" },
  { name: "bell", tone: "warning" },
  { name: "camera", tone: "danger" },
  { name: "chat-bubble-left-right", tone: "info" },
];

/** El JSX que copia un clic, con solo las props que no son las de por defecto. */
const jsx = (name: string, variant: IconVariant, effect: IconEffect, tone: IconTone) =>
  `<Icon name="${name}"${variant === "solid" ? ' variant="solid"' : ""}${effect === "glass" ? ` size={32} effect="glass"${tone === "accent" ? "" : ` tone="${tone}"`}` : ""} />`;

export default function Icons() {
  const [query, setQuery] = useState("");
  const [variant, setVariant] = useState<IconVariant>("outline");
  const [effect, setEffect] = useState<IconEffect>("flat");
  const [tone, setTone] = useState<IconTone>("accent");
  const [category, setCategory] = useState("");
  const [copied, setCopied] = useState("");
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return manifest.icons.filter(
      (i) => (!category || i.category === category) && (!q || i.name.includes(q) || i.keywords.some((k) => k.toLowerCase().includes(q))),
    );
  }, [query, category]);
  const copy = (name: string) => {
    void navigator.clipboard?.writeText(jsx(name, variant, effect, tone));
    setCopied(name);
    setTimeout(() => setCopied((c) => (c === name ? "" : c)), 1200);
  };
  return (
    <Layout
      title="Catálogo de iconos"
      description={`Los ${manifest.count} iconos de zicon en dos variantes, planos o con acabado de cristal en cinco tonos, con búsqueda en español o inglés.`}
    >
      <DocsShell>
        <PageGrid>
          <Crumbs items={[{ label: "Referencia" }, { label: "Iconos" }]} />
          <div className="zd-markdown">
            <h1>Iconos</h1>
            <p className="zd-lead">
              {manifest.count} iconos en dos variantes, planos o con acabado de cristal. Busca por forma o por concepto, en español o
              inglés. Un clic copia el JSX con las opciones elegidas.
            </p>
            <div className="zd-icon-showcase" role="list" aria-label="Acabado de cristal en sus cinco tonos">
              {showcase.map((i) => (
                <div key={i.tone} role="listitem" className="zd-icon-showcase__item">
                  <Icon name={i.name} size={56} effect="glass" tone={i.tone} />
                  <span className="zd-mono">{i.tone}</span>
                </div>
              ))}
            </div>
            <div className="zd-toolbar">
              <SearchInput value={query} onValueChange={setQuery} placeholder="buscar, delete, ajustes…" aria-label="Buscar iconos" />
              <SegmentedControl
                label="Variante"
                value={variant}
                onValueChange={(v) => setVariant(v as IconVariant)}
                items={[
                  { value: "outline", label: "Outline" },
                  { value: "solid", label: "Solid" },
                ]}
              />
              <SegmentedControl
                label="Acabado"
                value={effect}
                onValueChange={(v) => setEffect(v as IconEffect)}
                items={[
                  { value: "flat", label: "Plano" },
                  { value: "glass", label: "Cristal" },
                ]}
              />
              {effect === "glass" && (
                <Select
                  aria-label="Tono del cristal"
                  block={false}
                  value={tone}
                  onValueChange={(v) => setTone(v as IconTone)}
                  options={manifest.tones.map((t) => ({ value: t, label: toneLabels[t as IconTone] }))}
                />
              )}
              <Select
                aria-label="Categoría"
                block={false}
                value={category || "all"}
                onValueChange={(v) => setCategory(v === "all" ? "" : v)}
                options={[
                  { value: "all", label: "Todas las categorías" },
                  ...Object.entries(categories).map(([value, l]) => ({ value, label: l.es })),
                ]}
              />
              <span className="zd-mono" aria-live="polite">
                {shown.length} resultados
              </span>
            </div>
          </div>
          <div className="zd-icons">
            {shown.map((i) => (
              <button
                key={i.name}
                type="button"
                className="zd-icon"
                title={i.keywords.join(", ")}
                data-copied={copied === i.name || undefined}
                onClick={() => copy(i.name)}
              >
                <Icon name={i.name as IconName} variant={variant} size={effect === "glass" ? 32 : 24} effect={effect} tone={tone} />
                <span className="zd-icon__name">{copied === i.name ? "copiado" : i.name}</span>
              </button>
            ))}
          </div>
        </PageGrid>
      </DocsShell>
    </Layout>
  );
}
