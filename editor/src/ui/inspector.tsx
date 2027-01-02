"use client";
// Panel del bloque elegido, generado del catálogo: textos, ajustes, estilo con tokens y lo que cambia por tamaño.
import { type ReactNode, useEffect, useRef, useState } from "react";
import type { IconName } from "@zuccadev-labs/zuix-zicon";
import {
  Accordion,
  Button,
  Combobox,
  Field,
  FileUpload,
  IconButton,
  Input,
  SegmentedControl,
  Select,
  Slider,
  Switch,
  Tabs,
  Textarea,
} from "@zuccadev-labs/zuix-zui";
import {
  type AdaptiveTemplates,
  BUILTIN_BLOCKS,
  type CatalogBlock,
  type EditorMessages,
  type ElementNode,
  findNode,
  isText,
  type JsonSchema,
  type JsonValue,
  locate,
  type PageDocument,
  pathTo,
  resolveAdaptive,
  resolveTemplate,
  type SizeClass,
  templateAreas,
  withNewIds,
  type Location,
  type PageNode,
} from "@zuccadev-labs/zuix-zui/editor";
import { IMAGES, MAX_IMAGE_MB } from "../media";
import { copyOf, fieldsOf, isObject, listItems, newItem, objectOf, plainSchema, titleOfItem } from "./data";
import { SLOTS, blockOf, catalog, emptyZones, textFields, titleOf } from "./model";
import { DATA_LABELS, PROP_LABELS, VALUE_LABELS } from "./names";
import { freshNode, zoneNeeds, zoneNode } from "./starters";

export type Send = <K extends "insert" | "move" | "remove" | "update" | "adapt" | "undo" | "redo">(
  type: K,
  payload: EditorMessages[K],
) => Promise<boolean>;

const ICONS = catalog.icons.map((name) => ({ value: name, label: name, icon: name as IconName }));
const STYLE_LABELS: Record<string, string> = {
  padding: "Relleno",
  paddingBlock: "Relleno vertical",
  paddingInline: "Relleno horizontal",
  margin: "Margen",
  marginBlock: "Margen vertical",
  marginInline: "Margen horizontal",
  gap: "Separación",
  background: "Fondo",
  color: "Color del texto",
  radius: "Esquinas",
  maxWidth: "Ancho máximo",
  textAlign: "Alineación",
};
const SLOT_LABELS: Record<string, string> = { ...SLOTS, children: "Texto" };

/**
 * Campo de texto que envía mientras se escribe. El valor vuelve del lienzo con retraso: mientras el campo tiene el foco
 * manda lo escrito, para que el cursor no salte.
 */
function TextControl({
  value,
  onCommit,
  multiline,
  type,
  placeholder,
  maxLength,
}: {
  value: string;
  onCommit: (value: string) => void;
  multiline?: boolean;
  type?: "number" | "url";
  placeholder?: string;
  maxLength?: number;
}) {
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState(value);
  useEffect(() => {
    if (document.activeElement !== ref.current) setDraft(value);
  }, [value]);
  const shared = {
    ref,
    size: "sm" as const,
    value: draft,
    placeholder,
    maxLength,
    onBlur: () => setDraft(value),
    onChange: (event: { target: { value: string } }) => {
      setDraft(event.target.value);
      onCommit(event.target.value);
    },
  };
  return multiline ? <Textarea {...shared} autoRows rows={2} maxRows={8} /> : <Input {...shared} type={type} />;
}

/** Un valor JSON se envía al salir del campo, cuando ya está entero. */
function JsonControl({ value, onCommit }: { value: JsonValue | undefined; onCommit: (value: JsonValue | null) => void }) {
  const text = value === undefined ? "" : JSON.stringify(value, null, 2);
  const [draft, setDraft] = useState(text);
  const [invalid, setInvalid] = useState(false);
  useEffect(() => setDraft(text), [text]);
  return (
    <Textarea
      size="sm"
      mono
      autoRows
      maxRows={12}
      value={draft}
      invalid={invalid}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => {
        try {
          const next = draft.trim() ? (JSON.parse(draft) as JsonValue) : null;
          setInvalid(false);
          if (draft !== text) onCommit(next);
        } catch {
          setInvalid(true);
        }
      }}
    />
  );
}

const IMAGE_TYPES = Object.keys(IMAGES).join(",");

/** Las imágenes de la carpeta pública del proyecto. Se piden una vez por panel: el agente puede haber dejado otra. */
function MediaControl({ label, value, onCommit }: { label: string; value: string; onCommit: (value: string) => void }) {
  const [files, setFiles] = useState<string[] | null>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  // Al elegir otro bloque el panel se va: una subida que termina después deja el archivo, pero no toca la página.
  const alive = useRef(true);
  // Mientras sube se puede cambiar otro campo: se confirma sobre lo último, no sobre lo que había al empezar.
  const commit = useRef(onCommit);
  commit.current = onCommit;
  const [uploaded, setUploaded] = useState(0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `uploaded` vuelve a pedir la lista tras subir una.
  useEffect(() => {
    alive.current = true;
    fetch("/api/media")
      .then((response) => response.json())
      .then((found: { files: string[] | null }) => alive.current && setFiles(found.files))
      .catch(() => {});
    return () => {
      alive.current = false;
    };
  }, [uploaded]);
  const upload = async ([file]: File[]) => {
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      const response = await fetch(`/api/media?name=${encodeURIComponent(file.name)}`, { method: "POST", body: file });
      const result = (await response.json()) as { path?: string; message?: string };
      if (!result.path) throw new Error(result.message);
      if (!alive.current) return;
      commit.current(result.path);
      setUploaded((count) => count + 1);
    } catch (reason) {
      setError(`No se pudo subir ${file.name}: ${(reason as Error).message}`);
    } finally {
      setUploading(false);
    }
  };
  return (
    <div className="ze-image">
      <Field label={label}>
        <TextControl value={value} placeholder="/img/foto.jpg o https://…" onCommit={onCommit} />
      </Field>
      {files ? (
        <FileUpload
          accept={IMAGE_TYPES}
          maxSize={MAX_IMAGE_MB * 1024 * 1024}
          icon="photo"
          disabled={uploading}
          label={uploading ? "Subiendo…" : "Subir una imagen"}
          hint={`Elígela o suéltala aquí. Hasta ${MAX_IMAGE_MB} MB`}
          onFiles={(chosen) => void upload(chosen)}
          onReject={([file]) => setError(`${file?.name} no es una imagen admitida o pesa más de ${MAX_IMAGE_MB} MB`)}
        />
      ) : (
        <p className="ze-note">Para subir y elegir aquí las imágenes del proyecto, abre el editor con --public y su carpeta.</p>
      )}
      {error ? (
        <p className="ze-note" role="alert">
          {error}
        </p>
      ) : null}
      {files?.length ? (
        <ul className="ze-media" aria-label="Imágenes del proyecto">
          {files.map((file) => (
            <li key={file}>
              <button type="button" title={file} aria-pressed={file === value} onClick={() => onCommit(file)}>
                <img src={file} alt={file} loading="lazy" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

type Commit = (value: JsonValue | null) => void;
const dataLabel = (name: string) => DATA_LABELS[name] ?? PROP_LABELS[name] ?? name;

/** Los campos de un objeto de la ficha. Vaciar uno lo quita. */
function ObjectFields({ fields, value, onCommit }: { fields: [string, JsonSchema][]; value: JsonValue | undefined; onCommit: Commit }) {
  const own = isObject(value) ? value : {};
  return (
    <div className="ze-fields">
      {fields.map(([name, schema]) => (
        <Control
          key={name}
          label={dataLabel(name)}
          schema={schema}
          value={own[name]}
          onCommit={(next) => {
            const { [name]: _, ...rest } = own;
            // En su sitio: el orden de las claves es el del archivo.
            onCommit(next === null ? rest : { ...own, [name]: next });
          }}
        />
      ))}
    </div>
  );
}

/** Una lista de la ficha: cada elemento se despliega con sus campos, y se añade, duplica, mueve y quita. */
function ListControl({ label, items, value, onCommit }: { label: string; items: JsonSchema; value: JsonValue[]; onCommit: Commit }) {
  const [open, setOpen] = useState<string[]>([]);
  const swap = (from: number, to: number) => {
    const next = [...value];
    next.splice(to, 0, ...next.splice(from, 1));
    onCommit(next);
    setOpen([String(to)]);
  };
  const insert = (index: number, item: JsonValue) => {
    onCommit(value.toSpliced(index, 0, item));
    setOpen([String(index)]);
  };
  return (
    <fieldset className="ze-list">
      <legend>
        {label} <span>{value.length}</span>
      </legend>
      {value.length ? (
        <Accordion
          type="multiple"
          headingLevel={4}
          value={open}
          onValueChange={setOpen}
          items={value.map((item, i) => {
            const title = titleOfItem(item, i);
            const fields = fieldsOf(items, item, value);
            const set = (next: JsonValue | null) => onCommit(next === null ? value.toSpliced(i, 1) : value.with(i, next));
            const action = (icon: IconName, name: string, disabled: boolean, onClick: () => void) => (
              <IconButton size="sm" variant="ghost" icon={icon} label={`${name}: ${title}`} disabled={disabled} onClick={onClick} />
            );
            return {
              value: String(i),
              title,
              content: (
                <div className="ze-fields">
                  {fields.length ? (
                    <ObjectFields fields={fields} value={item} onCommit={set} />
                  ) : (
                    <Control label="Valor" schema={items} value={item} onCommit={(next) => set(next ?? "")} />
                  )}
                  <div className="ze-list__actions">
                    {action("arrow-up", "Subir", i === 0, () => swap(i, i - 1))}
                    {action("arrow-down", "Bajar", i === value.length - 1, () => swap(i, i + 1))}
                    {action("document-duplicate", "Duplicar", false, () => insert(i + 1, copyOf(item, value)))}
                    {action("trash", "Quitar", false, () => {
                      onCommit(value.toSpliced(i, 1));
                      setOpen([]);
                    })}
                  </div>
                </div>
              ),
            };
          })}
        />
      ) : null}
      <Button size="sm" variant="outline" icon="plus" fullWidth onClick={() => insert(value.length, newItem(items, value))}>
        Añadir
      </Button>
    </fieldset>
  );
}

function Control({
  label,
  schema: given,
  value,
  onCommit,
  names,
}: {
  label: string;
  schema: JsonSchema;
  value: JsonValue | undefined;
  onCommit: (value: JsonValue | null) => void;
  /** Nombre visible de cada valor de la lista, si lo tiene. */
  names?: Map<string, string>;
}) {
  const schema = given["x-control"] === "json" || !given["x-control"] ? plainSchema(given, value) : given;
  const kind = schema["x-control"];
  const name = (v: unknown) => names?.get(String(v)) ?? VALUE_LABELS[String(v)] ?? String(v);
  if (schema.enum) {
    const values = schema.enum;
    const fallback = schema.default === undefined ? "Sin definir" : `${name(schema.default)} (por defecto)`;
    return (
      <Field label={label}>
        <Select
          size="sm"
          block
          searchable={values.length > 12}
          disabled={schema.readOnly}
          value={value === undefined ? "" : String(value)}
          onValueChange={(next) => onCommit(values.find((v) => String(v) === next) ?? null)}
          options={[{ value: "", label: fallback }, ...values.map((v) => ({ value: String(v), label: name(v) }))]}
        />
      </Field>
    );
  }
  if (kind === "switch" || schema.type === "boolean")
    return (
      <Switch disabled={schema.readOnly} checked={(value ?? schema.default) === true} onCheckedChange={onCommit}>
        {label}
      </Switch>
    );
  if (kind === "icon")
    return (
      <Field label={label}>
        <Combobox
          size="sm"
          clearable
          virtualize
          options={ICONS}
          value={(value as string) ?? null}
          onValueChange={(next) => onCommit(next)}
        />
      </Field>
    );
  const items = listItems(schema);
  if (items && (value === undefined || value === null || Array.isArray(value)))
    return <ListControl label={label} items={items} value={value ?? []} onCommit={onCommit} />;
  const object = objectOf(schema, value ?? undefined);
  if (object?.properties && (value === undefined || value === null || isObject(value)))
    return (
      <Accordion
        type="multiple"
        headingLevel={4}
        items={[
          {
            value: "object",
            title: label,
            content: <ObjectFields fields={fieldsOf(object, value ?? {})} value={value ?? undefined} onCommit={onCommit} />,
          },
        ]}
      />
    );
  if (kind === "json" || (!kind && !["string", "number", "boolean", "integer"].includes(String([schema.type].flat()[0]))))
    return (
      <Field label={label}>
        <JsonControl value={value} onCommit={onCommit} />
      </Field>
    );
  if (kind === "image" && !schema.readOnly)
    return <MediaControl label={label} value={(value as string) ?? ""} onCommit={(next) => onCommit(next || null)} />;
  const number = kind === "number" || schema.type === "number" || schema.type === "integer";
  return (
    <Field label={label}>
      <TextControl
        type={number ? "number" : undefined}
        value={value === undefined || value === null ? "" : String(value)}
        placeholder={schema.default === undefined ? undefined : String(schema.default)}
        onCommit={(next) => onCommit(next === "" ? null : number ? Number(next) : next)}
      />
    </Field>
  );
}

const spaces = new Map(catalog.tokens.tokens.map((t) => [t.name, Number.parseFloat(String(t.default)) || 0]));
const unset = "Sin definir";

/** Una propiedad cuyos valores son una escala (espacios, esquinas, anchos): un deslizador que salta de token en token. */
function ScaleControl({
  label,
  tokens,
  value,
  onCommit,
}: {
  label: string;
  tokens: string[];
  value?: string;
  onCommit: (value: string | null) => void;
}) {
  const scale = tokens.slice().sort((a, b) => (spaces.get(a) ?? 0) - (spaces.get(b) ?? 0));
  const index = value ? scale.indexOf(value) : -1;
  const text = index < 0 ? unset : `${spaces.get(scale[index] as string)} px`;
  return (
    <div className="ze-scale">
      <div className="ze-row">
        <span>{label}</span>
        <span className="ze-scale__value">
          {text}
          <IconButton
            size="xs"
            variant="ghost"
            icon="x-mark"
            label={`Quitar ${label.toLowerCase()}`}
            disabled={index < 0}
            onClick={() => onCommit(null)}
          />
        </span>
      </div>
      <Slider
        size="sm"
        aria-label={label}
        min={0}
        max={scale.length - 1}
        value={[Math.max(0, index)]}
        thumbLabels={[`${label}: ${text}`]}
        onValueChange={([next]) => onCommit(scale[next as number] ?? null)}
      />
    </div>
  );
}

/** Los colores que admite una propiedad, con la muestra que dan en esta página. */
function SwatchControl({
  label,
  tokens,
  value,
  colors,
  onCommit,
}: {
  label: string;
  tokens: string[];
  value?: string;
  colors: Record<string, string>;
  onCommit: (value: string | null) => void;
}) {
  return (
    <fieldset className="ze-swatches">
      <legend>
        {label}
        <span>{value ? (VALUE_LABELS[value] ?? value) : unset}</span>
      </legend>
      {tokens.map((token) => (
        <button
          key={token}
          type="button"
          className="ze-swatch"
          aria-pressed={value === token}
          aria-label={VALUE_LABELS[token] ?? token}
          title={VALUE_LABELS[token] ?? token}
          // Muchos colores dejan ver el fondo de la página: sin él, en el editor claro no se distinguirían.
          style={{ background: `linear-gradient(${colors[token]}, ${colors[token]}), ${colors.canvas}` }}
          // Pulsar el elegido lo quita.
          onClick={() => onCommit(value === token ? null : token)}
        />
      ))}
    </fieldset>
  );
}

const ALIGN = [
  { value: "start", label: "", ariaLabel: "Al inicio", icon: "bars-3-bottom-left" as IconName },
  { value: "center", label: "", ariaLabel: "Al centro", icon: "bars-3" as IconName },
  { value: "end", label: "", ariaLabel: "Al final", icon: "bars-3-bottom-right" as IconName },
];

function StyleControls({ node, keys, colors, send }: { node: ElementNode; keys: string[]; colors: Record<string, string>; send: Send }) {
  return (
    <div className="ze-fields">
      {keys.map((key) => {
        const spec = catalog.style[key];
        const label = STYLE_LABELS[key] ?? key;
        const value = node.style?.[key];
        const onCommit = (next: string | null) => void send("update", { id: node.id, style: { [key]: next } });
        if (!spec) return null;
        if (key === "background" || key === "color")
          return <SwatchControl key={key} label={label} tokens={spec.tokens ?? []} value={value} colors={colors} onCommit={onCommit} />;
        if (key === "textAlign")
          return (
            <div key={key} className="ze-row">
              <span>{label}</span>
              <SegmentedControl
                size="sm"
                label={label}
                value={value ?? ""}
                onValueChange={(next) => onCommit(next === value ? null : next)}
                items={ALIGN}
              />
            </div>
          );
        return <ScaleControl key={key} label={label} tokens={spec.tokens ?? []} value={value} onCommit={onCommit} />;
      })}
    </div>
  );
}

function TextSection({ node, send, nextId }: { node: ElementNode; send: Send; nextId: () => string }) {
  // El nodo pedido para cada hueco vacío, hasta que el lienzo lo devuelve: la segunda letra cambia ese y no crea otro.
  const asked = useRef<Record<string, string>>({});
  const list = textFields(node);
  useEffect(() => {
    for (const field of list) if (field.id) delete asked.current[field.slot];
  });
  const create = async (slot: string, text: string) => {
    const id = nextId();
    asked.current[slot] = id;
    if (!(await send("insert", { node: { id, type: "#text", text }, at: { parent: node.id, slot, index: 0 } }))) delete asked.current[slot];
  };
  // Un campo vacío pasa a nodo con la primera letra: su posición, y no el id, mantiene el foco al crearlo.
  return list.map((field, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: ver arriba.
    <Field key={`${field.slot}-${i}`} label={SLOT_LABELS[field.slot] ?? field.slot}>
      <TextControl
        multiline
        value={field.text}
        onCommit={(text) => {
          const id = field.id ?? asked.current[field.slot];
          if (id) void send("update", { id, text });
          else if (text) void create(field.slot, text);
        }}
      />
    </Field>
  ));
}

function variantNames(block: CatalogBlock, prop: string) {
  // El catálogo rellena «prop: valor» cuando no hay nombre: ahí basta el valor.
  return new Map(block.variants.filter((v) => v.prop === prop && !v.label.startsWith(`${prop}:`)).map((v) => [String(v.value), v.label]));
}

/** Lo que cambia el bloque en la clase de tamaño de la vista previa. */
function AdaptiveSection({ doc, node, sizeClass, send }: { doc: PageDocument; node: ElementNode; sizeClass: SizeClass; send: Send }) {
  const own = node.adaptive?.[sizeClass] ?? {};
  const resolved = resolveAdaptive(node.adaptive, sizeClass);
  const variants = blockOf(node.type)?.adaptive?.variants;
  const at = locate(doc, node.id);
  const parent = at?.parent ? (findNode(doc, at.parent) as ElementNode) : null;
  const layout = parent && blockOf(parent.type)?.adaptive?.layout;
  const adapt = (patch: EditorMessages["adapt"]["patch"]) => send("adapt", { id: node.id, sizeClass, patch });
  const whole = (value: JsonValue | null) => (value === null ? null : Math.trunc(Number(value)));
  return (
    <>
      <Control
        label="Oculto"
        schema={{ "x-control": "switch", default: resolved.hidden ?? false }}
        value={own.hidden}
        onCommit={(hidden) => adapt({ hidden: hidden as boolean | null })}
      />
      <Control
        label="Orden"
        schema={{ "x-control": "number", default: resolved.order }}
        value={own.order}
        onCommit={(order) => adapt({ order: whole(order) })}
      />
      {layout ? (
        <>
          <Control
            label="Área"
            schema={{
              enum: templateAreas(resolveTemplate((parent.props?.templates ?? layout.templates) as AdaptiveTemplates, sizeClass)),
              default: resolved.area,
            }}
            value={own.area}
            onCommit={(area) => adapt({ area: area as string | null })}
          />
          <Control
            label="Columnas que ocupa"
            schema={{ "x-control": "number" }}
            value={own.span}
            onCommit={(span) => adapt({ span: whole(span) })}
          />
        </>
      ) : null}
      {variants ? (
        <Control
          label="Variante"
          schema={{ enum: variants.map((v) => v.value), default: resolved.variant }}
          names={new Map(variants.map((v) => [v.value, v.label]))}
          value={own.variant}
          onCommit={(variant) => adapt({ variant: variant as string | null })}
        />
      ) : null}
    </>
  );
}

export type InspectorTab = "content" | "style" | "advanced";
/** Props que cambian el aspecto y no lo que dice el bloque: van en la pestaña Estilo. */
const LOOK = new Set([
  "variant",
  "tone",
  "size",
  "emphasis",
  "material",
  "shape",
  "iconVariant",
  "fullWidth",
  "padding",
  "align",
  "justify",
  "surface",
  "glow",
  "pattern",
  "seed",
  "animated",
  "scrim",
  "tint",
  "mono",
]);

export interface InspectorProps {
  doc: PageDocument;
  id: string;
  tab: InspectorTab;
  onTab: (tab: InspectorTab) => void;
  sizeClass: SizeClass;
  sizeLabel: string;
  colors: Record<string, string>;
  send: Send;
  nextId: () => string;
  onPreset: (preset: string) => void;
  onInsert: (node: PageNode, at: Location) => Promise<void> | void;
}

export function Inspector({ doc, id, tab, onTab, sizeClass, sizeLabel, colors, send, nextId, onPreset, onInsert }: InspectorProps) {
  // Lo que ya se cambió y el lienzo aún no ha devuelto. Un campo de una lista manda la lista entera: sin esto, el siguiente
  // saldría de la de antes y borraría lo recién escrito.
  const [sent, setSent] = useState<Record<string, { value: JsonValue | null }>>({});
  const node = findNode(doc, id);
  if (!node) return null;
  if (isText(node))
    return (
      <Field label="Texto">
        <TextControl multiline value={node.text} onCommit={(text) => send("update", { id, text })} />
      </Field>
    );

  const block = blockOf(node.type);
  if (!block) return null;
  // El ejemplo de una página antigua que no se escribe con bloques: sale entero, con su marcado.
  const fixed = !node.children && !node.slots && block.presets.some((p) => p.id === node.preset && !p.node);
  const editable = block.html === "template" && !fixed;
  const props = editable ? Object.entries(block.props.properties) : [];
  const ficha = BUILTIN_BLOCKS.some((b) => b.type === node.type && b.widget);
  // Una página guardada con un ejemplo enseña lo que ese ejemplo trae.
  const from = ficha && node.preset ? block.presets.find((p) => p.id === node.preset)?.node : undefined;
  const values: Record<string, JsonValue | undefined> = { ...(from && !isText(from) ? from.props : {}), ...node.props };
  for (const [name, { value }] of Object.entries(sent)) values[name] = value ?? undefined;
  const commit = async (name: string, value: JsonValue | null) => {
    const mine = { value };
    setSent((all) => ({ ...all, [name]: mine }));
    await send("update", { id, props: { [name]: value } });
    // Contestado, o rechazado: vuelve a mandar el documento, salvo que haya otro cambio en camino.
    setSent((all) => {
      if (all[name] !== mine) return all;
      const { [name]: _, ...rest } = all;
      return rest;
    });
  };
  const presets = block.presets.filter((p) => p.node);
  const texts = fixed ? [] : textFields(node);
  const fields = (list: typeof props) =>
    list.map(([name, schema]) => (
      <Control
        key={name}
        label={ficha ? dataLabel(name) : (PROP_LABELS[`${node.type}.${name}`] ?? PROP_LABELS[name] ?? dataLabel(name))}
        schema={schema}
        names={variantNames(block, name)}
        value={values[name]}
        onCommit={(value) => void commit(name, value)}
      />
    ));
  const look = props.filter(([name]) => LOOK.has(name));
  // De una ficha se ve primero lo que hace falta y lo que usan sus ejemplos. `labels` son los textos de la interfaz: ya salen
  // en el idioma de la página.
  const usual = new Set([...(block.props.required ?? []), ...presets.flatMap((p) => Object.keys((p.node as ElementNode).props ?? {}))]);
  const content = props.filter(([name]) => !LOOK.has(name) && !(ficha && name === "labels"));
  // Los nombres para lectores de pantalla y las medidas de un layout, aparte: son muchos y ya traen un valor.
  const rare = (name: string) => block.package === "zout" && /(?:Label|Breakpoint|^mainAs|^label|^labels|^id)$/.test(name);
  const rest = content.filter(([name]) => (ficha ? usual.has(name) : !rare(name) || block.props.required?.includes(name)));
  const more = content.filter((prop) => !rest.includes(prop));
  const group = (value: string, title: string, content: ReactNode) => ({ value, title, content });
  // Un contenedor de una sola clase de piezas (pestañas, secciones, puntos de una lista) las añade desde aquí.
  const kinds = block.children?.accepts ? [] : (block.children?.types ?? []);
  const piece = kinds.length === 1 && !fixed ? blockOf(kinds[0] as string) : undefined;
  const addPiece = () => {
    const fresh = piece && freshNode(piece);
    if (fresh) void send("insert", { node: withNewIds(fresh, nextId), at: { parent: id, index: node.children?.length ?? 0 } });
  };
  const inHidden = (pathTo(doc, id) ?? []).slice(0, -1).some((parent) => (findNode(doc, parent) as ElementNode).hidden);
  const zones = fixed ? [] : emptyZones(node);
  const addZone = async (slot: string) => {
    const zone = zones.find((z) => z.slot === slot);
    const fresh = zone && zoneNode(node.type, zone);
    const needs = zoneNeeds(node.type, slot);
    if (needs) await send("update", { id, props: needs });
    if (fresh) await onInsert(fresh, { parent: id, slot, index: 0 });
  };
  const styles = (...keys: string[]) => <StyleControls node={node} keys={keys} colors={colors} send={send} />;

  return (
    <Tabs
      label="Ajustes del bloque"
      size="sm"
      value={tab}
      onValueChange={(value) => onTab(value as InspectorTab)}
      items={[
        {
          value: "content",
          label: "Contenido",
          icon: "pencil",
          content: (
            <div className="ze-fields">
              <p className="ze-note">{block.description?.replaceAll("`", "")}</p>
              {texts.length ? <TextSection node={node} send={send} nextId={nextId} /> : null}
              {piece ? (
                <Button size="sm" variant="outline" icon="plus" fullWidth onClick={addPiece}>
                  Añadir {titleOf(piece.type).toLowerCase()}
                </Button>
              ) : null}
              {zones.length ? (
                <Field label="Añadir una zona" hint="También puedes soltar bloques sobre las que ya están.">
                  <div className="ze-zones">
                    {zones.map(({ slot, label }) => (
                      <Button key={slot} size="sm" variant="outline" icon="plus" onClick={() => void addZone(slot)}>
                        {label}
                      </Button>
                    ))}
                  </div>
                </Field>
              ) : null}
              {!editable && presets.length > 1 ? (
                <Field label="Punto de partida" hint="Este bloque se inserta ya montado: aquí se cambia por otro de sus ejemplos.">
                  <Select
                    size="sm"
                    block
                    value={node.preset}
                    onValueChange={onPreset}
                    options={presets.map((p) => ({ value: (p.node as ElementNode).preset ?? p.id, label: p.title }))}
                  />
                </Field>
              ) : null}
              {fields(rest)}
              {more.length ? (
                <Accordion
                  type="multiple"
                  headingLevel={3}
                  items={[group("more", "Más opciones", <div className="ze-fields">{fields(more)}</div>)]}
                />
              ) : null}
              {editable ? null : <p className="ze-note">El contenido de este bloque se cambia en el archivo de la página.</p>}
            </div>
          ),
        },
        {
          value: "style",
          label: "Estilo",
          icon: "paint-brush",
          content: (
            <Accordion
              type="multiple"
              headingLevel={3}
              defaultValue={["look", "color", "box"]}
              items={[
                ...(look.length ? [group("look", "Aspecto", <div className="ze-fields">{fields(look)}</div>)] : []),
                group("color", "Color", styles("color", "background")),
                group("box", "Texto y forma", styles("textAlign", "radius", "maxWidth", "gap")),
              ]}
            />
          ),
        },
        {
          value: "advanced",
          label: "Avanzado",
          icon: "cog",
          content: (
            <Accordion
              type="multiple"
              headingLevel={3}
              defaultValue={["block", "space", "adaptive"]}
              items={[
                group(
                  "block",
                  "Bloque",
                  <div className="ze-fields">
                    <Field label="Nombre" hint="Para encontrarlo en Estructura. No sale en la página.">
                      <TextControl
                        value={node.name ?? ""}
                        maxLength={80}
                        onCommit={(name) => void send("update", { id, name: name || null })}
                      />
                    </Field>
                    <Switch checked={!node.hidden} onCheckedChange={(shown) => void send("update", { id, hidden: !shown })}>
                      Sale en la página
                    </Switch>
                    {inHidden ? <p className="ze-note">Ahora no se ve: está dentro de un bloque oculto.</p> : null}
                  </div>,
                ),
                group("space", "Espacio", styles("margin", "marginBlock", "marginInline", "padding", "paddingBlock", "paddingInline")),
                group(
                  "adaptive",
                  `Solo en ${sizeLabel.toLowerCase()}`,
                  <div className="ze-fields">
                    <AdaptiveSection doc={doc} node={node} sizeClass={sizeClass} send={send} />
                  </div>,
                ),
              ]}
            />
          ),
        },
      ]}
    />
  );
}
