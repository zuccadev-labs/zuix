"use client";
// Panel de la marca: paleta, colores por tema, letra, formas y cualquier otro token, con el contraste a la vista.
import { type ReactNode, useEffect, useId, useMemo, useState } from "react";
import {
  Accordion,
  Alert,
  Button,
  ColorPickerTrigger,
  EmptyState,
  Field,
  IconButton,
  Input,
  SearchInput,
  SegmentedControl,
  Select,
} from "@zuccadev-labs/zuix-zui";
import { type BrandFile, createBrandEditor, parseCssColor, type Theme, type TokenSpec } from "@zuccadev-labs/zuix-zui/editor";
import {
  brandProblems,
  colorValue,
  FONTS,
  familyOf,
  isChanged,
  problemLines,
  resetToken,
  setToken,
  sourceOf,
  specOf,
  startFrom,
} from "./brand";
import { catalog } from "./model";

const COLORS: [string, Record<string, string>][] = [
  [
    "Color principal",
    {
      accent: "Principal",
      "accent-solid": "Fondo de los botones",
      "fg-on-accent": "Texto sobre ese fondo",
      "accent-text": "Texto y enlaces",
    },
  ],
  ["Texto", { fg: "Texto", "fg-muted": "Texto secundario", "fg-subtle": "Texto tenue" }],
  [
    "Fondos",
    {
      canvas: "Página",
      "surface-solid": "Panel opaco",
      surface: "Superficie",
      "surface-2": "Superficie 2",
      "surface-3": "Superficie 3",
      overlay: "Menús y diálogos",
      "glass-bg": "Cristal",
    },
  ],
  ["Líneas", { line: "Línea", "line-strong": "Línea marcada", "glass-border": "Borde del cristal" }],
  ["Estados", { success: "Éxito", warning: "Aviso", danger: "Error", info: "Información" }],
];
const SHAPES: Record<string, string> = {
  "radius-xs": "Esquina mínima",
  "radius-sm": "Esquina pequeña",
  "radius-md": "Esquina media",
  "radius-lg": "Esquina grande",
  "radius-xl": "Esquina muy grande",
  "button-radius": "Esquina de los botones",
  "card-radius": "Esquina de las tarjetas",
  stroke: "Grosor del borde",
  "control-height-sm": "Alto de un control pequeño",
  "control-height-md": "Alto de un control",
  "control-height-lg": "Alto de un control grande",
};
const ROLES: Record<string, string> = { "font-sans": "Texto", "font-display": "Títulos", "font-mono": "Código" };
const MAX_RESULTS = 40;
const MAX_PROBLEMS = 5;
const THEMES: Record<Theme, string> = { dark: "oscuro", light: "claro" };

const css = (value: string | null | undefined) => {
  const c = parseCssColor(value ?? "");
  return c ? `rgba(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}, ${Number(c[3].toFixed(3))})` : undefined;
};

/** Nombre a la izquierda; a la derecha, volver al valor de antes y el control. */
function Row({ label, source, onReset, children }: { label: string; source?: string; onReset?: () => void; children: ReactNode }) {
  return (
    <div className="ze-token">
      <span className="ze-token__name">
        {label}
        {source ? <small>{source}</small> : null}
      </span>
      {onReset ? (
        <IconButton
          size="xs"
          variant="ghost"
          icon="arrow-uturn-up-left"
          label={`Volver al valor anterior: ${label}`}
          title="Volver al valor anterior"
          onClick={onReset}
        />
      ) : null}
      {children}
    </div>
  );
}

/** Un valor escrito: se aplica al salir del campo o con Intro; si no vale, dice por qué y no cambia nada. */
function ValueInput({ label, value, onCommit }: { label: string; value: string; onCommit: (value: string) => string | undefined }) {
  const [draft, setDraft] = useState(value);
  const [problem, setProblem] = useState<string>();
  const id = useId();
  useEffect(() => {
    setDraft(value);
    setProblem(undefined);
  }, [value]);
  const commit = () => setProblem(draft.trim() === value ? undefined : onCommit(draft.trim()));
  return (
    <span className="ze-token__value">
      <Input
        size="sm"
        aria-label={label}
        aria-describedby={problem ? id : undefined}
        invalid={Boolean(problem)}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => event.key === "Enter" && commit()}
      />
      {problem ? (
        <small id={id} role="alert">
          {problem}
        </small>
      ) : null}
    </span>
  );
}

export function BrandPanel({
  brand,
  base,
  isNew,
  theme,
  fontProblems,
  pageBrand,
  onTheme,
  onChange,
  onStart,
  onUseBrand,
}: {
  brand: BrandFile;
  /** Como estaba al abrirla: a lo que se vuelve. */
  base: BrandFile;
  /** El archivo aún no existe: se puede elegir de qué marca se parte. */
  isNew: boolean;
  theme: Theme;
  fontProblems: string[];
  /** La marca de serie que fija la página, que tapa a esta. */
  pageBrand?: string;
  onTheme: (theme: Theme) => void;
  /** `key` funde en un solo paso de deshacer los cambios seguidos de lo mismo. */
  onChange: (brand: BrandFile, key: string) => void;
  onStart: (brand: BrandFile) => void;
  onUseBrand: () => void;
}) {
  const [query, setQuery] = useState("");
  const values = useMemo(() => createBrandEditor(catalog.tokens, brand), [brand]);
  // Medir todos los pares cuesta más que pintar: se espera a que se deje de mover el color.
  const [problems, setProblems] = useState<ReturnType<typeof brandProblems>>([]);
  useEffect(() => {
    const timer = setTimeout(() => setProblems(brandProblems(brand)), 250);
    return () => clearTimeout(timer);
  }, [brand]);
  const swatches = Object.entries(brand.primitives).flatMap(([label, raw]) => {
    const value = css(raw);
    return value ? [{ label, value }] : [];
  });

  const write = (name: string, value: string): string | undefined => {
    const result = setToken(brand, name, value, theme);
    if ("problem" in result) return result.problem;
    onChange(result.brand, `${name}:${theme}`);
  };
  const token = (spec: TokenSpec, label = spec.name) => {
    const value = values.get(spec.name, theme) ?? "";
    const onReset = isChanged(brand, base, spec, theme)
      ? () => onChange(resetToken(brand, base, spec, theme), `reset:${spec.name}:${theme}`)
      : undefined;
    const color = spec.type === "color" ? css(values.resolve(spec.name, theme)) : undefined;
    return (
      <Row key={spec.name} label={label} source={color ? sourceOf(value) : undefined} onReset={onReset}>
        {color ? (
          <ColorPickerTrigger
            size="sm"
            label={label}
            alpha
            formats={["hex"]}
            format="hex"
            value={color}
            swatches={swatches}
            onValueChange={(picked) => write(spec.name, colorValue(brand, picked))}
          />
        ) : (
          <ValueInput label={label} value={value} onCommit={(next) => write(spec.name, next)} />
        )}
      </Row>
    );
  };
  const named = (names: Record<string, string>) =>
    Object.entries(names).map(([name, label]) => {
      const spec = specOf.get(name);
      return spec ? token(spec, label) : null;
    });

  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const found = words.length
    ? catalog.tokens.tokens.filter((t) => words.every((w) => t.name.includes(w)))
    : catalog.tokens.tokens.filter((t) => isChanged(brand, base, t, theme));
  const stack = (name: string) => values.get(name, theme) ?? "";
  const failures = [...problemLines(problems), ...fontProblems];

  return (
    <div className="ze-fields">
      {pageBrand ? (
        <Alert
          tone="info"
          title={`Esta página usa la marca «${pageBrand}»`}
          actions={
            <Button size="xs" variant="ghost" onClick={onUseBrand}>
              Usar la del proyecto
            </Button>
          }
        >
          Lo que cambies aquí se guarda, pero no lo verás en ella.
        </Alert>
      ) : null}
      <Field label="Nombre">
        <Input
          size="sm"
          value={brand.label ?? ""}
          placeholder={brand.name}
          onChange={(event) => onChange({ ...brand, label: event.target.value.replaceAll("*", "") || undefined }, "label")}
        />
      </Field>
      {isNew ? (
        <Field label="Partir de" hint="Cambia todos los valores por los de una marca de serie.">
          <Select
            size="sm"
            block
            placeholder="Elige una marca"
            onValueChange={(name) => onStart(startFrom(brand, name))}
            options={catalog.tokens.brands.map((value) => ({ value, label: value }))}
          />
        </Field>
      ) : null}
      <div className="ze-row">
        <span>Tema que editas</span>
        <SegmentedControl
          size="sm"
          label="Tema que editas"
          value={theme}
          onValueChange={onTheme}
          items={[
            { value: "light" as const, label: "Claro", icon: "sun" },
            { value: "dark" as const, label: "Oscuro", icon: "moon" },
          ]}
        />
      </div>
      <div role="status">
        {failures.length ? (
          <Alert tone="warning" title={failures.length === 1 ? "Hay algo por arreglar" : `Hay ${failures.length} cosas por arreglar`}>
            <ul className="ze-problems">
              {failures.slice(0, MAX_PROBLEMS).map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
            {failures.length > MAX_PROBLEMS ? `Y ${failures.length - MAX_PROBLEMS} más. ` : null}
            La marca se guarda igual, pero su hoja no se genera hasta que estén bien.
          </Alert>
        ) : (
          <Alert tone="success" title="Todo se lee bien">
            El contraste llega al mínimo en los dos temas.
          </Alert>
        )}
      </div>
      <Accordion
        type="multiple"
        headingLevel={3}
        defaultValue={["palette", "colors"]}
        items={[
          {
            value: "palette",
            title: "Paleta",
            content: (
              <div className="ze-tokens">
                <p className="ze-note">Cambiar un color de aquí cambia todo lo que lo usa.</p>
                {swatches.map(({ label, value }) => (
                  <Row
                    key={label}
                    label={label}
                    onReset={
                      base.primitives[label] && base.primitives[label] !== brand.primitives[label]
                        ? () =>
                            onChange(
                              { ...brand, primitives: { ...brand.primitives, [label]: base.primitives[label] as string } },
                              `reset:p.${label}`,
                            )
                        : undefined
                    }
                  >
                    <ColorPickerTrigger
                      size="sm"
                      label={label}
                      alpha
                      formats={["hex"]}
                      format="hex"
                      value={value}
                      onValueChange={(picked) => onChange({ ...brand, primitives: { ...brand.primitives, [label]: picked } }, `p.${label}`)}
                    />
                  </Row>
                ))}
              </div>
            ),
          },
          {
            value: "colors",
            title: `Colores del tema ${THEMES[theme]}`,
            content: (
              <div className="ze-fields">
                {COLORS.map(([title, names]) => (
                  <section key={title} className="ze-tokens" aria-label={title}>
                    <h4 className="ze-heading">{title}</h4>
                    {named(names)}
                  </section>
                ))}
              </div>
            ),
          },
          {
            value: "fonts",
            title: "Letra",
            content: (
              <div className="ze-fields">
                {Object.entries(ROLES).map(([name, label]) => (
                  <Field key={name} label={label}>
                    <Select
                      size="sm"
                      block
                      value={familyOf(stack(name))}
                      onValueChange={(family) => {
                        const next = [stack(name), ...FONTS].find((s) => familyOf(s) === family);
                        if (next) write(name, next);
                      }}
                      options={[...new Set([stack(name), ...FONTS].map(familyOf))].map((family) => ({ value: family, label: family }))}
                    />
                  </Field>
                ))}
                <p className="ze-note">Para usar una fuente tuya, añádela al archivo de la marca, en fonts.faces y en su pila.</p>
              </div>
            ),
          },
          { value: "shapes", title: "Esquinas y medidas", content: <div className="ze-tokens">{named(SHAPES)}</div> },
          {
            value: "all",
            title: "Todos los tokens",
            content: (
              <div className="ze-tokens">
                <SearchInput
                  size="sm"
                  aria-label="Buscar un token"
                  placeholder="card, chart, shadow…"
                  value={query}
                  onValueChange={setQuery}
                />
                {found.slice(0, MAX_RESULTS).map((spec) => token(spec))}
                {found.length > MAX_RESULTS ? (
                  <p className="ze-note">
                    Se ven {MAX_RESULTS} de {found.length}: escribe algo más para acotar.
                  </p>
                ) : null}
                {found.length ? null : (
                  <EmptyState
                    size="sm"
                    icon="magnifying-glass"
                    title={words.length ? "Ningún token coincide" : "Nada cambiado en este tema"}
                    description="Búscalos por su nombre en inglés, sin --z-."
                  />
                )}
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
