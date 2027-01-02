// @zuccadev-labs/zuix-zui/editor/react — el documento de página como elementos de React (18.2+ y 19).
//
// Los bloques de solo marcado (los `template` del conector) salen con el mismo árbol que toHTML, así que el marcado
// de servidor y el del cliente coinciden con html.json. Un bloque con componente en `components` sale con su
// componente (props, huecos como ReactNode y `style` de tokens): así se usa el binding para lo que tiene
// comportamiento propio. Los bloques `preset` salen con su marcado estático (su comportamiento, con zui/dom).
// Sin hooks ni manejadores: se puede llamar desde un Server Component.

import {
  type ComponentType,
  Fragment,
  type ReactElement,
  type ReactNode,
  cloneElement,
  createElement,
  isValidElement,
  version,
} from "react";
import type { VEl, VNode } from "../core/vnode";
import { trustedHTML } from "../trusted";
import { BUILTIN_BLOCKS } from "./blocks";
import {
  type BlockSpec,
  type HtmlOptions,
  type RawHtml,
  RenderError,
  registry,
  styleOf,
  toTrees,
  treeHTML,
  decorate,
  presetHtml,
  presetProps,
  partOf,
  type RenderPart,
  unfoldPreset,
} from "./render";
import { CHILDREN, slotOf, visibleNodes } from "./tree";
import { type ElementNode, type PageDocument, type PageNode, isText } from "./types";
import { type AdaptiveSpec, variantProp } from "./adaptive";

export interface ReactOptions extends HtmlOptions {
  /**
   * Componentes por tipo. Con `{ ...zui, ...zout }` (los módulos de `@zuccadev-labs/zuix-zui` y `-zout`) cada bloque
   * sale con su componente; sin él, los bloques `template` salen con su marcado y los `none` fallan.
   */
  components?: Record<string, unknown>;
}

const MODERN = Number.parseInt(version, 10) >= 19;
const ATTR: Record<string, string> = {
  class: "className",
  for: "htmlFor",
  tabindex: "tabIndex",
  readonly: "readOnly",
  datetime: "dateTime",
  colspan: "colSpan",
  rowspan: "rowSpan",
  autocomplete: "autoComplete",
  autocapitalize: "autoCapitalize",
  autocorrect: "autoCorrect",
  spellcheck: "spellCheck",
  inputmode: "inputMode",
  enterkeyhint: "enterKeyHint",
  minlength: "minLength",
  maxlength: "maxLength",
  novalidate: "noValidate",
  // React 18 no los conoce y los escribe tal cual.
  ...(MODERN ? { popovertarget: "popoverTarget", popovertargetaction: "popoverTargetAction" } : {}),
};

const BOOLEAN = new Set([
  ...["hidden", "disabled", "required", "readonly", "multiple", "autofocus", "checked", "selected", "novalidate"],
  ...(MODERN ? ["inert"] : []),
]);

// El mismo objeto para el mismo marcado: un TrustedHTML nuevo en cada pintada haría que React reescribiera el bloque y
// perdiera lo que zui/dom le puso.
// shortcut: al pasar de 500 marcados se olvidan todos, si una página los supera los repinta; entonces, una caché por nodo.
const markups = new Map<string, { __html: string }>();
function presetMarkup(html: string): { __html: string } {
  if (markups.size > 500) markups.clear();
  const markup = markups.get(html) ?? { __html: trustedHTML(html) };
  markups.set(html, markup);
  return markup;
}

type Ctx = { blocks: Map<string, BlockSpec>; o: ReactOptions };

function toElement(node: VNode | RawHtml, key: string | number, ctx: Ctx): ReactNode {
  if (node === null || node === undefined || node === false) return null;
  if (typeof node === "string") return node;
  if ("slot" in node) {
    if ((node.slot as string) === "react") {
      const {
        node: child,
        item,
        parent,
        attrs,
      } = (node as unknown as { p: { node: PageNode; item?: AdaptiveItemPlacement; parent?: RenderPart; attrs?: Record<string, string> } })
        .p;
      const made = one(child, ctx.blocks, ctx.o, parent);
      const out = attrs && isValidElement(made) ? cloneElement(made, attrs) : made;
      return item ? placeItem(out, item) : out;
    }
    if (node.slot === "html") {
      // Marcado fijo del contrato (bloques `preset`) o el de una ficha, ya escapado. zui/dom lo cambia después y un reloj no da
      // la misma hora en el servidor: React no lo compara.
      return createElement("div", {
        key,
        className: "z-editor-preset",
        style: { display: "contents" },
        suppressHydrationWarning: true,
        dangerouslySetInnerHTML: presetMarkup(node.html),
      });
    }
    if (node.slot === "icon")
      return createElement("z-icon", {
        key,
        name: String(node.p.name),
        size: String(node.p.size),
        ...(node.p.variant === "solid" ? { variant: "solid" } : {}),
      });
    return null;
  }
  const props: Record<string, unknown> = { key };
  for (const [k, v] of Object.entries(node.a ?? {})) {
    if (v === null || v === undefined || v === false) continue;
    // Un elemento personalizado (z-icon) recibe los atributos tal cual.
    // Los de BOOLEAN son booleanos para React: con "" los quitaría.
    props[node.t.includes("-") ? k : (ATTR[k] ?? k)] = v === true && !BOOLEAN.has(k) ? "" : v;
  }
  // React espera `flexGrow`: con `flex-grow` le añadiría px al número.
  if (node.s)
    props.style = Object.fromEntries(
      Object.entries(node.s).map(([k, v]) => [k.startsWith("--") ? k : k.replace(/-(\w)/g, (_, c: string) => c.toUpperCase()), v]),
    );
  const kids = uncontrolled(node, props) ? [] : (node.c ?? []).map((c, i) => toElement(c as VNode | RawHtml, i, ctx));
  return createElement(node.t, props, ...(kids.length ? kids : []));
}

/**
 * Un campo del documento lleva su valor inicial, y la persona lo cambia después. React lo quiere en `defaultValue` y
 * `defaultChecked`; en `value`, lo dejaría fijo. Devuelve si el contenido ya va en una prop.
 */
function uncontrolled(node: VEl, props: Record<string, unknown>): boolean {
  if (node.t === "option") delete props.selected;
  if (node.t === "input") {
    if (props.checked !== undefined) props.defaultChecked = props.checked;
    delete props.checked;
    if (props.value !== undefined && !["checkbox", "radio", "hidden"].includes(props.type as string)) {
      props.defaultValue = props.value;
      delete props.value;
    }
  }
  if (node.t === "select") {
    const options = (list: VEl["c"]): VEl[] =>
      (list ?? []).flatMap((c) => (c && typeof c === "object" && "t" in c ? (c.t === "optgroup" ? options(c.c) : [c]) : []));
    const chosen = options(node.c).find((option) => option.a?.selected);
    if (chosen) props.defaultValue = chosen.a?.value;
  }
  if (node.t !== "textarea") return false;
  if (node.c?.length) props.defaultValue = node.c.join("");
  return true;
}

interface AdaptiveItemPlacement {
  id: string;
  hiddenIn?: string;
  vars: Record<string, string>;
}

/** Hijo de un AdaptiveLayout: su raíz pasa a ser `.z-adaptive__item`, con las variables de las cinco clases (como toHTML). */
function placeItem(out: ReactNode, item: AdaptiveItemPlacement): ReactNode {
  if (!isValidElement<Record<string, unknown>>(out) || typeof out.type !== "string") return out;
  const own = out.props;
  return cloneElement(out, {
    className: [own.className, "z-adaptive__item"].filter(Boolean).join(" "),
    "data-item": item.id,
    ...(item.hiddenIn ? { "data-hidden-in": item.hiddenIn } : {}),
    style: { ...item.vars, ...(own.style as object) },
  });
}

/**
 * Variante por clase del nodo (`adaptive.<clase>.variant`) llevada a la prop del componente: `adaptive` en
 * AdaptiveTabs y AdaptiveTable; en AdaptiveToolbar, `variant: "menu"` pasa todas las acciones al menú en esa clase.
 */
function adaptiveProps(node: { type: string; adaptive?: AdaptiveSpec }, props: Record<string, unknown>): void {
  const map = variantProp(node.adaptive);
  if (!map) return;
  if (node.type === "AdaptiveTabs" || node.type === "AdaptiveTable") props.adaptive = { ...map, ...(props.adaptive as object) };
  else if (node.type === "AdaptiveToolbar" && Array.isArray(props.actions))
    props.actions = props.actions.map((action: Record<string, unknown>) => ({
      ...action,
      adaptive: { ...map, ...(action.adaptive as object) },
    }));
}

/** El documento como un elemento de React (un fragmento con los bloques del cuerpo). */
export function toReact(doc: PageDocument, o: ReactOptions = {}): ReactElement {
  const blocks = registry([...BUILTIN_BLOCKS, ...(o.blocks ?? [])]);
  return createElement(Fragment, null, ...nodes(visibleNodes(doc.body), blocks, { lang: doc.lang, ...o }));
}

function nodes(list: readonly PageNode[], blocks: Map<string, BlockSpec>, o: ReactOptions): ReactNode[] {
  return list.map((node) => one(node, blocks, o));
}

/**
 * Las props de un documento sin las direcciones que ejecutan código, a cualquier profundidad. En el marcado propio las quita
 * `safeUrl`; un componente recibe las props tal cual, y React 18 las escribiría.
 */
function withoutScripts(value: unknown, name = ""): unknown {
  if (typeof value === "string")
    // Como el navegador: sin espacios ni caracteres de control delante ni en medio del esquema.
    return /(?:href|src|url|action|cite)$/i.test(name) && /^(?:javascript|vbscript):/i.test(value.replace(/[\0-\x20]/g, ""))
      ? undefined
      : value;
  if (Array.isArray(value)) return value.map((item) => withoutScripts(item, name));
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, withoutScripts(item, key)]));
}

function one(given: PageNode, blocks: Map<string, BlockSpec>, o: ReactOptions, parent?: RenderPart): ReactNode {
  const node = unfoldPreset(given, blocks, o.catalog);
  if (isText(node)) return node.text;
  const spec = blocks.get(node.type);
  const component = o.components?.[node.type] as ComponentType<Record<string, unknown>> | undefined;
  const block = o.catalog?.blocks.find((b) => b.type === node.type);
  if (
    component &&
    (typeof component === "function" || typeof component === "object") &&
    block?.html !== "preset" &&
    !spec?.markup &&
    !presetHtml(node, o.catalog) &&
    block?.package !== "core"
  ) {
    const props: Record<string, unknown> = {
      key: node.id,
      ...(withoutScripts(
        spec?.widget ? presetProps(node, o.catalog) : (spec?.toProps?.(node.props ?? {}, node.id) ?? node.props ?? {}),
      ) as object),
    };
    // Las props de un documento no llevan guiones.
    if (props.ariaLabel !== undefined) {
      props["aria-label"] = props.ariaLabel;
      delete props.ariaLabel;
    }
    // Un hueco de una sola pieza la recibe tal cual: `trigger` de un menú le añade sus atributos. Y el que solo lleva texto,
    // como texto: de él saca el componente un nombre o unas iniciales.
    for (const [name, list] of Object.entries(node.slots ?? {}).filter(([, list]) => list.length))
      props[name] =
        list.length === 1 && (spec?.slots?.[name]?.max === 1 || isText(list[0] as PageNode))
          ? nodes(list, blocks, o)[0]
          : createElement(Fragment, null, ...nodes(list, blocks, o));
    const style = styleOf(node.style, o.catalog?.style);
    if (Object.keys(style).length) props.style = style;
    adaptiveProps(node, props);
    const kids = slotOf(node, CHILDREN);
    if (spec?.items) {
      const items = kids.filter((kid): kid is ElementNode => !isText(kid));
      Object.assign(props, spec.items(items.filter((kid) => kid.props?.open === true).map((kid) => kid.id)));
      // shortcut: el estilo de una sección no llega al componente (sus `items` no lo admiten), hasta que lo admitan.
      props.items = items.map((kid) => {
        const { open: _open, ...own } = kid.props ?? {};
        const slots = Object.entries(kid.slots ?? {}).map(([name, list]) => [
          name,
          createElement(Fragment, null, ...nodes(list, blocks, o)),
        ]);
        const content = createElement(Fragment, null, ...nodes(slotOf(kid), blocks, o));
        return { ...own, ...Object.fromEntries(slots), value: kid.id, content };
      });
      return createElement(component, props);
    }
    // AdaptiveLayout con su componente: cada hijo va en un AdaptiveItem con su id y sus ajustes por clase.
    const item = o.components?.AdaptiveItem as ComponentType<Record<string, unknown>> | undefined;
    const children =
      node.type === "AdaptiveLayout" && item
        ? kids.map((kid) =>
            isText(kid) ? kid.text : createElement(item, { key: kid.id, id: kid.id, adaptive: kid.adaptive }, one(kid, blocks, o)),
          )
        : nodes(kids, blocks, o);
    return createElement(component, props, ...(children.length ? children : []));
  }
  if (!spec || spec.widget || presetHtml(node, o.catalog)) {
    if (!spec && block?.html !== "preset")
      throw new RenderError(`${node.type} «${node.id}»: sin componente en \`components\` ni marcado propio`, node.id);
    // Una ficha sale como un bloque de marcado: quien la mueve es zui/dom, y React no debe tocar lo de dentro.
    const [tree] = toTrees([node], blocks, o);
    return toElement({ slot: "html", html: treeHTML(tree ?? null), id: node.id }, node.id, { blocks, o });
  }
  // Bloque de marcado: el mismo árbol que toHTML; cada hijo es un hueco que se resuelve aquí (con su componente si lo hay).
  const hole = (list: PageNode[], of?: RenderPart) =>
    list.map((child) => (isText(child) ? child.text : ({ slot: "react", p: { node: child, parent: of } } as unknown as VNode)));
  const part = partOf(node, blocks, hole, o.catalog, parent);
  const el = spec.render({
    ...part,
    children: hole(slotOf(node), part),
    lang: o.lang,
    text: slotOf(node)
      .map((c) => (isText(c) ? c.text : ""))
      .join(""),
  });
  return toElement(decorate(el, node, o), node.id, { blocks, o });
}
