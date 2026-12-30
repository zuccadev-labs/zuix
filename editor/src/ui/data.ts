// Las listas y objetos de una ficha (series de un gráfico, tareas, mensajes…) como campos: qué campos tiene cada elemento,
// cómo se titula y cómo es uno nuevo. Sale del esquema del catálogo; si no los detalla (las filas de un gráfico), de los datos.
import type { JsonSchema, JsonValue } from "@zuccadev-labs/zuix-zui/editor";

type Item = Record<string, JsonValue>;
export const isObject = (value: unknown): value is Item => typeof value === "object" && value !== null && !Array.isArray(value);
const branches = (schema: JsonSchema): JsonSchema[] =>
  schema.anyOf ?? (Array.isArray(schema.type) ? schema.type.map((type) => ({ ...schema, type })) : [schema]);
const has = (schema: JsonSchema, type: string) =>
  schema.type === type || (Array.isArray(schema.type) && schema.type.includes(type as never));

const typeOf = (value: JsonValue) => (value === null ? "null" : Array.isArray(value) ? "array" : typeof value);

/**
 * Una prop con varias formas (`boolean | "short" | "long"`) se cambia con el control de la que ya usa; vacía, con el de la más
 * sencilla. Si ninguna lo tiene, se queda como está.
 */
export function plainSchema(schema: JsonSchema, value?: JsonValue): JsonSchema {
  if (schema.enum || (!schema.anyOf && !Array.isArray(schema.type))) return schema;
  const forms = branches(schema).filter((s) => s.type !== "null");
  const base = { description: schema.description, readOnly: schema.readOnly };
  const options = forms.flatMap((s) => (s.enum ? s.enum : s.type === "boolean" ? [true, false] : []));
  const simple = value === undefined || value === null || !["object", "array"].includes(typeOf(value));
  if (!simple) return schema;
  if (options.length && forms.every((s) => s.enum || s.type === "boolean")) return { ...base, enum: options, default: schema.default };
  const texts = forms.filter((s) => s.type === "string" && !s.enum);
  if (texts.length) return { ...base, type: "string", "x-control": "text" };
  if (forms.some((s) => s.type === "boolean" && !s.enum) && typeof (value ?? false) === "boolean")
    return { ...base, type: "boolean", default: schema.default, "x-control": "switch" };
  const number = forms.find((s) => (s.type === "number" || s.type === "integer") && !s.enum);
  return number && typeof (value ?? 0) === "number" ? { ...base, ...number, "x-control": "number" } : schema;
}

/** El esquema de los elementos si la prop es una lista (sola o junto a otra forma: `Item[] | false`), o `null`. */
export function listItems(schema: JsonSchema): JsonSchema | null {
  const list = branches(schema).find((s) => s.type === "array");
  return list && list.maxItems === undefined ? (typeof list.items === "object" ? list.items : {}) : null;
}

/** El esquema del objeto que es este valor; con varias formas (partes de un mensaje), la que coincide en su campo fijo. */
export function objectOf(schema: JsonSchema, value?: JsonValue): JsonSchema | null {
  const objects = branches(schema).filter((s) => s.properties);
  const fixed = (s: JsonSchema) =>
    isObject(value) && Object.entries(s.properties ?? {}).every(([key, field]) => field.const === undefined || field.const === value[key]);
  return objects.find(fixed) ?? objects[0] ?? null;
}

const kindOf = (value: JsonValue): JsonSchema =>
  typeof value === "number"
    ? { type: "number", "x-control": "number" }
    : typeof value === "boolean"
      ? { type: "boolean", "x-control": "switch" }
      : typeof value === "string"
        ? { type: "string", "x-control": "text" }
        : { "x-control": "json" };

/** Los campos de un elemento. Sin esquema, los que ya usan sus vecinos. */
export function fieldsOf(schema: JsonSchema, value: JsonValue, siblings: readonly JsonValue[] = []): [string, JsonSchema][] {
  const known = objectOf(schema, value)?.properties;
  if (known) return Object.entries(known).filter(([, field]) => field.const === undefined);
  const out = new Map<string, JsonSchema>();
  for (const row of [value, ...siblings])
    if (isObject(row)) for (const [key, v] of Object.entries(row)) if (v !== null && !out.has(key)) out.set(key, kindOf(v));
  return [...out];
}

/** Lo que dice el elemento de sí mismo, para reconocerlo plegado. */
export function titleOfItem(value: JsonValue, index: number): string {
  const named = isObject(value)
    ? (["label", "title", "name", "text", "heading", "id", "key", "type"]
        .map((key) => value[key])
        .find((v) => typeof v === "string" && v) ?? Object.values(value).find((v) => typeof v === "string" && v))
    : value;
  return typeof named === "string" || typeof named === "number" ? String(named) || `Elemento ${index + 1}` : `Elemento ${index + 1}`;
}

/** Un valor vacío que cumple el esquema. */
function blank(schema: JsonSchema): JsonValue {
  if (schema.default !== undefined) return schema.default;
  if (schema.const !== undefined) return schema.const;
  if (schema.enum) return schema.enum[0] ?? null;
  const object = objectOf(schema);
  if (object) return Object.fromEntries((object.required ?? []).map((key) => [key, blank(object.properties?.[key] ?? {})]));
  const first = schema.anyOf?.[0];
  if (first) return blank(first);
  if (has(schema, "string")) return "";
  if (has(schema, "number") || has(schema, "integer")) return 0;
  if (has(schema, "boolean")) return false;
  return has(schema, "array") ? [] : has(schema, "object") ? {} : "";
}

/** Copia de un elemento con su identificador libre: dos iguales romperían la selección y el orden de la pieza. */
export function copyOf(value: JsonValue, siblings: readonly JsonValue[]): JsonValue {
  if (!isObject(value)) return value;
  const copy = structuredClone(value);
  for (const key of ["id", "key", "value"]) {
    const own = copy[key];
    if (typeof own !== "string") continue;
    const used = new Set(siblings.map((s) => isObject(s) && s[key]));
    const base = own.replace(/-\d+$/, "") || "item";
    let next = base;
    for (let i = 2; used.has(next); i++) next = `${base}-${i}`;
    copy[key] = next;
  }
  return copy;
}

/** Un elemento nuevo: con la forma del último, para que una fila de datos nazca con las mismas columnas. */
export function newItem(schema: JsonSchema, siblings: readonly JsonValue[]): JsonValue {
  const last = siblings.at(-1);
  if (last === undefined || !isObject(last)) return copyOf(blank(schema), siblings);
  return copyOf(
    objectOf(schema, last) ? { ...(blank(objectOf(schema, last) as JsonSchema) as Item), ...pick(last, ["id", "key", "value"]) } : last,
    siblings,
  );
}
const pick = (from: Item, keys: string[]): Item => Object.fromEntries(Object.entries(from).filter(([key]) => keys.includes(key)));
