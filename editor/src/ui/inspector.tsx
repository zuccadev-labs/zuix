"use client";
// Panel del bloque elegido, generado del catálogo: textos, ajustes, estilo con tokens y lo que cambia por tamaño.
import { useEffect, useRef, useState } from "react";
import type { IconName } from "@zuccadev-labs/zuix-zicon";
import { Accordion, Combobox, Field, IconButton, Input, Select, Switch, Textarea } from "@zuccadev-labs/zuix-zui";
import {
  type AdaptiveTemplates,
  type CatalogBlock,
  type EditorMessages,
  type ElementNode,
  findNode,
  isText,
  type JsonSchema,
  type JsonValue,
  locate,
  type PageDocument,
  resolveAdaptive,
  resolveTemplate,
  type SizeClass,
  slotOf,
  templateAreas,
} from "@zuccadev-labs/zuix-zui/editor";
import { blockOf, catalog, textFields } from "./model";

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
const SLOT_LABELS: Record<string, string> = {
  children: "Texto",
  title: "Título",
  subtitle: "Subtítulo",
  description: "Descripción",
  eyebrow: "Antetítulo",
  lead: "Entradilla",
  header: "Cabecera",
  footer: "Pie",
};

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
}: {
  value: string;
  onCommit: (value: string) => void;
  multiline?: boolean;
  type?: "number" | "url";
  placeholder?: string;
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

function Control({
  label,
  schema,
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
  const kind = schema["x-control"];
  const name = (v: unknown) => names?.get(String(v)) ?? String(v);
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
  if (kind === "switch")
    return (
      <Switch size="sm" disabled={schema.readOnly} checked={(value ?? schema.default) === true} onCheckedChange={onCommit}>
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
  if (kind === "json")
    return (
      <Field label={label}>
        <JsonControl value={value} onCommit={onCommit} />
      </Field>
    );
  const number = kind === "number";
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

function TextSection({ node, send, nextId }: { node: ElementNode; send: Send; nextId: () => string }) {
  // Un campo vacío pasa a nodo con la primera letra: su posición, y no el id, mantiene el foco al crearlo.
  return textFields(node).map((field, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: ver arriba.
    <Field key={`${field.slot}-${i}`} label={SLOT_LABELS[field.slot] ?? field.slot}>
      <TextControl
        multiline
        value={field.text}
        onCommit={(text) =>
          field.id
            ? send("update", { id: field.id, text })
            : text && send("insert", { node: { id: nextId(), type: "#text", text }, at: { parent: node.id, slot: field.slot, index: 0 } })
        }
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

export interface InspectorProps {
  doc: PageDocument;
  id: string;
  sizeClass: SizeClass;
  sizeLabel: string;
  send: Send;
  nextId: () => string;
  onDuplicate: () => void;
  onPreset: (preset: string) => void;
}

export function Inspector({ doc, id, sizeClass, sizeLabel, send, nextId, onDuplicate, onPreset }: InspectorProps) {
  const node = findNode(doc, id);
  const at = locate(doc, id);
  if (!node || !at) return null;
  const shift = (delta: 1 | -1) => send("move", { id, at: { ...at, index: at.index + (delta > 0 ? 2 : -1) } });
  const siblings = at.parent === null ? doc.body : slotOf(findNode(doc, at.parent) as ElementNode, at.slot);

  const actions = (
    <div className="ze-actions">
      <IconButton size="sm" variant="ghost" icon="arrow-up" label="Subir" disabled={at.index === 0} onClick={() => shift(-1)} />
      <IconButton
        size="sm"
        variant="ghost"
        icon="arrow-down"
        label="Bajar"
        disabled={at.index >= siblings.length - 1}
        onClick={() => shift(1)}
      />
      <IconButton size="sm" variant="ghost" icon="document-duplicate" label="Duplicar" onClick={onDuplicate} />
      <IconButton size="sm" variant="ghost" icon="trash" label="Borrar" onClick={() => send("remove", { id })} />
    </div>
  );

  if (isText(node))
    return (
      <div className="ze-fields">
        {actions}
        <Field label="Texto">
          <TextControl multiline value={node.text} onCommit={(text) => send("update", { id, text })} />
        </Field>
      </div>
    );

  const block = blockOf(node.type);
  if (!block) return null;
  const props = Object.entries(block.props.properties);
  const editable = block.html === "template";
  const presets = block.presets.filter((p) => p.node);
  const texts = textFields(node);
  const items = [
    ...(texts.length
      ? [
          {
            value: "text",
            title: "Contenido",
            content: (
              <div className="ze-fields">
                <TextSection node={node} send={send} nextId={nextId} />
              </div>
            ),
          },
        ]
      : []),
    ...(!editable && presets.length > 1
      ? [
          {
            value: "preset",
            title: "Ejemplo",
            content: (
              <Field label="Punto de partida" hint="Este bloque se inserta ya montado: aquí se cambia por otro de sus ejemplos.">
                <Select
                  size="sm"
                  block
                  value={node.preset}
                  onValueChange={onPreset}
                  options={presets.map((p) => ({ value: (p.node as ElementNode).preset ?? p.id, label: p.title }))}
                />
              </Field>
            ),
          },
        ]
      : []),
    ...(editable && props.length
      ? [
          {
            value: "props",
            title: "Ajustes",
            content: (
              <div className="ze-fields">
                {props.map(([name, schema]) => (
                  <Control
                    key={name}
                    label={name}
                    schema={schema}
                    names={variantNames(block, name)}
                    value={node.props?.[name]}
                    onCommit={(value) => send("update", { id, props: { [name]: value } })}
                  />
                ))}
              </div>
            ),
          },
        ]
      : []),
    {
      value: "style",
      title: "Estilo",
      content: (
        <div className="ze-fields">
          {Object.entries(catalog.style).map(([key, spec]) => (
            <Control
              key={key}
              label={STYLE_LABELS[key] ?? key}
              schema={{ enum: [...(spec.tokens ?? []), ...(spec.keywords ?? [])] }}
              value={node.style?.[key]}
              onCommit={(value) => send("update", { id, style: { [key]: value as string | null } })}
            />
          ))}
        </div>
      ),
    },
    {
      value: "adaptive",
      title: `En ${sizeLabel.toLowerCase()}`,
      content: (
        <div className="ze-fields">
          <AdaptiveSection doc={doc} node={node} sizeClass={sizeClass} send={send} />
        </div>
      ),
    },
  ];
  return (
    <>
      {actions}
      <p className="ze-note">{block.description}</p>
      <Accordion items={items} type="multiple" defaultValue={["text", "preset", "props"]} headingLevel={3} />
    </>
  );
}
