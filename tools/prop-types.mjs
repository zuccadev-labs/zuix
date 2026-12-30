// Tipos de TypeScript de las props → JSON Schema, para el catálogo del editor. Lee la forma escrita en el manifiesto y
// busca los nombres (`TimelineTask`) entre las interfaces y alias exportados en las fuentes. No es un compilador: cubre
// lo que usan las props de datos (objetos, listas, uniones, literales, Partial, Record) y da `{}` en lo que no conoce.

const TOKEN = /\s+|\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:[^"\\]|\\.)*"|=>|[A-Za-z_$][\w$.]*|-?\d[\d_]*(?:\.\d+)?|[^\s]/g;
/** Veces que un tipo puede contenerse a sí mismo (`children: Option[]`) antes de dejarlo sin detallar. */
const MAX_NESTING = 2;

/** Declaraciones exportadas de una fuente: `nombre → { doc, text, extends }`. */
export function declarations(source, out = new Map()) {
  for (const m of source.matchAll(/^export (interface|type) (\w+)(?:<[^>{]*>)?(?: extends ([^{]+?))? ?(\{|=)/gm)) {
    if (out.has(m[2])) continue;
    const start = m.index + m[0].length - (m[4] === "{" ? 1 : 0);
    const tokens = [];
    let depth = 0;
    for (const [t] of source.slice(start).matchAll(TOKEN)) {
      if (t === ";" && depth === 0) break;
      tokens.push(t);
      if ("{[(".includes(t)) depth += 1;
      else if ("}])".includes(t)) depth -= 1;
      if (m[1] === "interface" && depth === 0) break;
    }
    out.set(m[2], { text: tokens.join(""), extends: m[3]?.split(",").map((x) => x.trim()) ?? [] });
  }
  return out;
}

const clean = (doc) =>
  doc
    .replace(/^\/\*\*?|\*\/$/g, "")
    .replace(/^\s*\* ?/gm, "")
    .replace(/\s+/g, " ")
    .trim();

/** Esquema de un tipo, o `null` si no es un dato (una función, un ReactNode). */
export function typeSchema(type, decls = new Map(), within = []) {
  const tokens = [...type.matchAll(TOKEN)].map((m) => m[0]).filter((t) => t.trim() && (!t.startsWith("/") || t.startsWith("/**")));
  let i = 0;
  const skipDocs = () => {
    let doc = "";
    while (tokens[i]?.startsWith("/**")) doc = clean(tokens[i++]);
    return doc;
  };
  const peek = () => {
    skipDocs();
    return tokens[i];
  };
  const eat = (t) => {
    if (peek() !== t) return false;
    i += 1;
    return true;
  };

  function named(name, args) {
    if (name === "string") return { type: "string" };
    if (name === "number") return { type: "number" };
    if (name === "boolean") return { type: "boolean" };
    if (name === "null") return { type: "null" };
    if (name === "true" || name === "false") return { const: name === "true" };
    if (name === "undefined") return { never: true };
    if (name === "unknown" || name === "any") return {};
    if (name === "IconName") return { type: "string", "x-control": "icon" };
    // Sus valores salen de una plantilla de tipos (`${Side}-start`), que este lector no resuelve.
    if (name === "Placement")
      return { type: "string", enum: ["top", "right", "bottom", "left"].flatMap((side) => [side, `${side}-start`, `${side}-end`]) };
    if (name === "Date") return { never: true };
    if (/^(ReactNode|ReactElement|Ref|CSSProperties|HTMLElement|Element|File|Blob|AbortSignal)$/.test(name)) return null;
    if (/^(ReadonlyArray|Array|Set|ReadonlySet)$/.test(name)) return args[0] && { type: "array", items: args[0] };
    if (name === "Readonly") return args[0];
    if (name === "Partial" && args[0]) {
      const { required: _r, ...rest } = args[0];
      return rest;
    }
    if (name === "Record") return { type: "object", ...(args[1] && Object.keys(args[1]).length ? { additionalProperties: args[1] } : {}) };
    if (/^Intl\./.test(name)) return { type: "object" };
    const d = decls.get(name);
    if (!d || within.filter((x) => x === name).length >= MAX_NESTING) return {};
    const own = typeSchema(d.text, decls, [...within, name]);
    return d.extends.filter((base) => decls.has(base)).reduce((acc, base) => merge(named(base, []), acc), own);
  }
  const merge = (a, b) =>
    a?.type === "object" && b?.type === "object"
      ? {
          type: "object",
          ...(a.properties || b.properties ? { properties: { ...a.properties, ...b.properties } } : {}),
          ...(a.required || b.required ? { required: [...new Set([...(a.required ?? []), ...(b.required ?? [])])] } : {}),
        }
      : {};

  function object() {
    const properties = {};
    const required = [];
    while (tokens[i] !== undefined) {
      const doc = skipDocs();
      if (eat("}")) break;
      if (eat(";") || eat(",")) continue;
      eat("readonly");
      if (eat("[")) {
        // Firma de índice: `[key: string]: T`.
        while (!eat("]")) i += 1;
        eat(":");
        const value = union();
        return { type: "object", ...(value && Object.keys(value).length ? { additionalProperties: value } : {}), rest: skipTo("}") };
      }
      const key = tokens[i++].replace(/^"|"$/g, "");
      const optional = eat("?");
      if (tokens[i] === "(") {
        // Método: no es un dato.
        skipMember();
        continue;
      }
      // `{ start; end }`: forma abreviada de los manifiestos, sin tipo.
      const value = eat(":") ? union() : {};
      if (value === null) continue;
      properties[key] = doc && Object.keys(value).length ? { ...value, description: doc } : value;
      if (!optional) required.push(key);
    }
    return { type: "object", ...(Object.keys(properties).length ? { properties } : {}), ...(required.length ? { required } : {}) };
  }
  function skipTo(end) {
    let open = 1;
    while (tokens[i] !== undefined && open) {
      if (tokens[i] === "{") open += 1;
      if (tokens[i] === end) open -= 1;
      i += 1;
    }
  }
  function skipMember() {
    let open = 0;
    while (tokens[i] !== undefined && !(open === 0 && (tokens[i] === ";" || tokens[i] === "," || tokens[i] === "}"))) {
      if ("([{".includes(tokens[i])) open += 1;
      if (")]}".includes(tokens[i])) open -= 1;
      i += 1;
    }
  }
  function primary() {
    const t = peek();
    if (t === undefined) return {};
    i += 1;
    if (t === "readonly") return primary();
    if (t === "{") {
      const { rest: _rest, ...schema } = object();
      return schema;
    }
    if (t === "(") {
      // Función o tipo entre paréntesis: lo es si tras cerrar viene `=>`.
      let open = 1;
      let j = i;
      while (tokens[j] !== undefined && open) {
        if (tokens[j] === "(") open += 1;
        if (tokens[j] === ")") open -= 1;
        j += 1;
      }
      if (tokens[j] === "=>") {
        i = j + 1;
        union();
        return null;
      }
      const inner = union();
      eat(")");
      return inner;
    }
    if (t === "[") {
      const list = [];
      while (peek() !== undefined && !eat("]")) {
        if (/^\w+$/.test(tokens[i]) && tokens[i + 1] === ":") i += 2;
        list.push(union() ?? {});
        eat(",");
      }
      const same = list.every((x) => JSON.stringify(x) === JSON.stringify(list[0]));
      return { type: "array", ...(same && list[0] ? { items: list[0] } : {}), minItems: list.length, maxItems: list.length };
    }
    if (t.startsWith('"')) return { const: t.slice(1, -1) };
    if (/^-?\d/.test(t)) return { const: Number(t.replaceAll("_", "")) };
    if (!/^[A-Za-z_$]/.test(t)) return {};
    const args = [];
    if (eat("<")) {
      while (peek() !== undefined && !eat(">")) {
        args.push(union());
        eat(",");
      }
    }
    return named(t, args);
  }
  function postfix() {
    let schema = primary();
    while (tokens[i] === "[") {
      if (tokens[i + 1] === "]") {
        i += 2;
        schema = schema && { type: "array", ...(Object.keys(schema).length ? { items: schema } : {}) };
      } else {
        // Acceso indexado: `KanbanLabel["tone"]`.
        schema = schema?.properties?.[tokens[i + 1]?.replace(/"/g, "")] ?? {};
        while (tokens[i] !== undefined && tokens[i] !== "]") i += 1;
        i += 1;
      }
    }
    return schema;
  }
  function inter() {
    let schema = postfix();
    while (eat("&")) schema = merge(schema, postfix());
    return schema;
  }
  function union() {
    eat("|");
    const parts = [inter()];
    while (eat("|")) parts.push(inter());
    if (parts.length === 1) return parts[0]?.never ? null : parts[0];
    return join(parts.filter((p) => p && !p.never));
  }
  const schema = union();
  // Lo que sobra es una forma que no se entiende (`0–5`).
  return peek() === undefined ? schema : {};
}

/** Une las ramas de una unión: literales en un `enum`, tipos simples en una lista de tipos y el resto en `anyOf`. */
function join(parts) {
  if (!parts.length) return null;
  const flat = parts.flatMap((p) => p.anyOf ?? [p]);
  if (flat.some((p) => !Object.keys(p).length)) return {};
  const values = [...new Set(flat.flatMap((p) => ("const" in p ? [p.const] : (p.enum ?? []))))];
  const rest = flat.filter((p) => !("const" in p) && !p.enum);
  // `string` abarca sus propios literales; un booleano escrito como sus dos valores vuelve a ser booleano.
  const literals = values.filter((v) => !rest.some((p) => p.type === typeof v));
  const out = [...rest];
  if (literals.includes(true) && literals.includes(false)) {
    out.push({ type: "boolean" });
    for (const v of [true, false]) literals.splice(literals.indexOf(v), 1);
  }
  if (literals.length) {
    const kinds = [...new Set(literals.map((v) => (typeof v === "number" && Number.isInteger(v) ? "integer" : typeof v)))];
    out.push({ type: kinds.length === 1 ? kinds[0] : kinds, enum: literals });
  }
  const unique = [...new Map(out.map((p) => [JSON.stringify(p), p])).values()];
  if (unique.length === 1) return unique[0];
  if (unique.every((p) => Object.keys(p).length === 1 && typeof p.type === "string")) return { type: unique.map((p) => p.type) };
  return { anyOf: unique };
}
