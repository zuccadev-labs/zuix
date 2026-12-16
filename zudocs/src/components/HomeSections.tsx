// Secciones de la portada declaradas en la configuración (`home.sections`): tarjetas de características, pasos con
// código, enlaces agrupados y cifras. Sin estado ni JavaScript propio: el único interactivo es el botón de copiar
// de los bloques de código, el mismo de toda la documentación.
import Link from "@docusaurus/Link";
import CodeBlock from "@theme/CodeBlock";
import { Icon } from "@zuccadev-labs/zuix-zicon/core";
import { Card, StatTile } from "@zuccadev-labs/zuix-zui";
import "@zuccadev-labs/zuix-zui/styles/components/card.css";
import "@zuccadev-labs/zuix-zui/styles/components/stat-tile.css";
import type { ReactNode } from "react";
import type { ZudocsHomeSection, ZudocsLink } from "../site";

const STAT_TONES = ["info", "success", "warning", "accent"] as const;

/** Enlace de la configuración: `to` es una ruta del sitio (con su baseUrl) y `href`, una URL externa. */
export function ConfigLink({
  link,
  children,
  ...rest
}: {
  link: ZudocsLink;
  children?: ReactNode;
  className?: string;
  "data-size"?: "sm" | "md" | "lg";
}) {
  const external = link.href?.startsWith("https://");
  return (
    <Link {...rest} {...(link.to ? { to: link.to } : { href: link.href })} {...(external ? { rel: "noopener" } : {})}>
      {children ?? link.label}
    </Link>
  );
}

function Head({ id, section }: { id: string; section: ZudocsHomeSection }) {
  if (!section.title) return null;
  return (
    <div className="zd-home-section__head">
      <h2 id={`${id}-title`}>{section.title}</h2>
      {section.subtitle ? <p className="zd-home-section__text">{section.subtitle}</p> : null}
    </div>
  );
}

function Features({ section }: { section: ZudocsHomeSection }) {
  return (
    <ul className="zd-features">
      {section.items.map((item) => (
        <Card key={item.title} as="li" surface="elevated" className="zd-feature">
          {item.icon ? (
            <span className="zd-feature__icon" aria-hidden="true">
              <Icon name={item.icon} size={20} />
            </span>
          ) : null}
          <h3 className="zd-feature__title">{item.title}</h3>
          {item.text ? <p className="zd-feature__text">{item.text}</p> : null}
          {item.bullets ? (
            <ul className="zd-feature__bullets">
              {item.bullets.map((b) => (
                <li key={b}>
                  <Icon name="check" size={14} /> {b}
                </li>
              ))}
            </ul>
          ) : null}
          {item.link ? (
            <ConfigLink link={item.link} className="zd-more zd-feature__link">
              {item.link.label} <Icon name="arrow-right" size={14} />
            </ConfigLink>
          ) : null}
        </Card>
      ))}
    </ul>
  );
}

function Steps({ section }: { section: ZudocsHomeSection }) {
  return (
    <div className="zd-steps" data-code={section.code ? "" : undefined}>
      <ol className="zd-steps__list">
        {section.items.map((item, i) => (
          <li key={item.title} className="zd-home-step">
            {/* La lista ordenada ya da el número a un lector de pantalla: este es solo el visible. */}
            <span className="zd-home-step__number" aria-hidden="true">
              {i + 1}
            </span>
            <div className="zd-home-step__body">
              <h3 className="zd-home-step__title">{item.title}</h3>
              {item.text ? <p className="zd-home-step__text">{item.text}</p> : null}
            </div>
          </li>
        ))}
      </ol>
      {section.code ? (
        <div className="zd-steps__code">
          {section.code.map((block) => (
            <CodeBlock key={`${block.title ?? ""}${block.code}`} language={block.language} title={block.title}>
              {block.code}
            </CodeBlock>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function Links({ section }: { section: ZudocsHomeSection }) {
  return (
    <ul className="zd-link-cards">
      {section.items.map((item) => (
        <Card key={item.title} as="li" surface="elevated" className="zd-link-card">
          <h3 className="zd-link-card__title">
            {item.icon ? <Icon name={item.icon} size={18} /> : null}
            {item.title}
          </h3>
          {item.text ? <p className="zd-link-card__text">{item.text}</p> : null}
          <ul className="zd-link-card__links">
            {(item.links ?? []).map((l) => (
              <li key={l.label}>
                <ConfigLink link={l} className="zd-more">
                  {l.label} <Icon name={l.href?.startsWith("https://") ? "arrow-top-right-on-square" : "arrow-right"} size={14} />
                </ConfigLink>
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </ul>
  );
}

function Stats({ section }: { section: ZudocsHomeSection }) {
  return (
    <ul className="zd-stats zd-stats--config">
      {section.items.map((item, i) => (
        <li key={item.label}>
          <StatTile
            variant="elevated"
            layout="stacked"
            tone={STAT_TONES[i % STAT_TONES.length]}
            icon={item.icon}
            label={item.label}
            value={item.value}
          />
        </li>
      ))}
    </ul>
  );
}

const BODY = { features: Features, steps: Steps, links: Links, stats: Stats } as const;

export function HomeSections({ sections }: { sections: ZudocsHomeSection[] }) {
  return (
    <>
      {sections.map((section, i) => {
        const id = section.id ?? `${section.type}-${i + 1}`;
        const Body = BODY[section.type];
        return (
          <section
            key={id}
            id={id}
            className={`zd-container zd-home-section zd-home-section--${section.type}`}
            {...(section.title ? { "aria-labelledby": `${id}-title` } : { "aria-label": "Cifras" })}
          >
            <Head id={id} section={section} />
            <Body section={section} />
          </section>
        );
      })}
    </>
  );
}
