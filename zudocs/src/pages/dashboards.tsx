// Sin barra lateral: un panel necesita todo el ancho.
// Paneles completos montados con piezas de la suite. El selector cambia el estilo visual (`data-skin`) de los dos a la vez.
import Link from "@docusaurus/Link";
import "@generated/zudocs-site/default/icons-dashboards";
import Layout from "@theme/Layout";
import { Chip } from "@zuccadev-labs/zuix-zui";
import "@zuccadev-labs/zuix-tokens/fonts/dots.css";
import "@zuccadev-labs/zuix-tokens/skins.css";
import "@zuccadev-labs/zuix-zui/styles/components/analog-clock.css";
import "@zuccadev-labs/zuix-zui/styles/components/arc-menu.css";
import "@zuccadev-labs/zuix-zui/styles/components/badge.css";
import "@zuccadev-labs/zuix-zui/styles/components/button.css";
import "@zuccadev-labs/zuix-zui/styles/components/card.css";
import "@zuccadev-labs/zuix-zui/styles/components/chip.css";
import "@zuccadev-labs/zuix-zui/styles/components/circular-progress.css";
import "@zuccadev-labs/zuix-zui/styles/components/gauge.css";
import "@zuccadev-labs/zuix-zui/styles/components/icon-button.css";
import "@zuccadev-labs/zuix-zui/styles/components/notification-badge.css";
import "@zuccadev-labs/zuix-zui/styles/components/particle-ring.css";
import "@zuccadev-labs/zuix-zui/styles/components/search-input.css";
import "@zuccadev-labs/zuix-zui/styles/components/sparkline.css";
import "@zuccadev-labs/zuix-zui/styles/components/tabs.css";
import { useState } from "react";
import { HardwarePanel } from "../components/dashboards/HardwarePanel";
import { HealthDashboard } from "../components/dashboards/HealthDashboard";
import "../components/dashboards/dashboards.css";
import { Crumbs, PageGrid } from "../components/Shell";

const SKINS = [
  { value: "glass", label: "Cristal" },
  { value: "liquid", label: "Liquid Glass" },
  { value: "flat", label: "Plano" },
  { value: "dots", label: "Puntos" },
  { value: "brutal", label: "Neobrutalista" },
  { value: "soft", label: "Relieve suave" },
  { value: "clay", label: "Arcilla" },
  { value: "tactile", label: "Táctil" },
  { value: "terminal", label: "Terminal" },
  { value: "tonal", label: "Tonal" },
  { value: "swiss", label: "Suizo" },
  { value: "neon", label: "Neón" },
  { value: "mica", label: "Mica" },
];

export default function Dashboards() {
  const [skin, setSkin] = useState("glass");
  return (
    <Layout title="Paneles" description="Dos paneles completos montados con la suite, en los trece estilos visuales.">
      <div className="zd-container">
        <PageGrid>
          <Crumbs items={[{ label: "Referencia" }, { label: "Paneles" }]} />
          <div className="zd-markdown">
            <h1>Paneles</h1>
            <p className="zd-lead">
              Pantallas completas hechas solo con componentes de zuix. Elige un estilo para verlas con otro material: es el atributo{" "}
              <code>data-skin</code> en el contenedor (<Link to="/docs/users/estilos-visuales">estilos visuales</Link>).
            </p>
          </div>
          <div className="zd-dash-skins z-root" role="group" aria-label="Estilo visual">
            {SKINS.map((s) => (
              <Chip key={s.value} selected={skin === s.value} onClick={() => setSkin(s.value)}>
                {s.label}
              </Chip>
            ))}
          </div>
          <section className="zd-section zd-dash-section" aria-labelledby="salud">
            <h2 id="salud">Salud</h2>
            <div className="zd-dash-frame z-root z-canvas" data-skin={skin}>
              <HealthDashboard />
            </div>
          </section>
          <section className="zd-section zd-dash-section" aria-labelledby="equipo">
            <h2 id="equipo">Equipo</h2>
            <div className="zd-dash-frame z-root z-canvas" data-skin={skin}>
              <HardwarePanel />
            </div>
          </section>
        </PageGrid>
      </div>
    </Layout>
  );
}
