// Lógica de la interfaz sin React: dónde cae un bloque, el árbol de la estructura y el texto que se edita.
import type { IconName } from "@zuccadev-labs/zuix-zicon";
import {
  accepts,
  type Catalog,
  type CatalogBlock,
  CHILDREN,
  type ElementNode,
  findNode,
  isText,
  locate,
  type Location,
  type PageDocument,
  type PageNode,
  slotOf,
  slotsOf,
} from "@zuccadev-labs/zuix-zui/editor";
import data from "@zuccadev-labs/zuix-zui/editor/catalog.json";

export const catalog = data as unknown as Catalog;
const byType = new Map(catalog.blocks.map((b) => [b.type, b]));
export const blockOf = (type: string) => byType.get(type);

const GROUPS: Record<string, string> = {
  text: "Texto",
  media: "Imagen y medios",
  layout: "Maquetación",
  actions: "Acciones",
  content: "Contenido",
  data: "Datos",
  forms: "Formularios",
  navigation: "Navegación",
  feedback: "Estado",
  overlay: "Superposición",
  dashboard: "Panel de control",
  charts: "Gráficos",
  carousel: "Carruseles",
  people: "Personas",
  agenda: "Agenda",
  time: "Tiempo",
  chat: "Chat",
  ai: "Asistente",
  nodes: "Diagramas",
  terminal: "Terminal",
  effects: "Efectos",
};

/**
 * Bloques que se pueden insertar, por grupo y en el orden de `GROUPS`; con `query`, los que coinciden. `within` son los
 * tipos en los que se está: una pieza que solo va dentro de otra (un elemento de lista) sale cuando toca.
 */
export function palette(query = "", within: readonly string[] = []): { id: string; label: string; blocks: CatalogBlock[] }[] {
  const q = query.trim().toLowerCase();
  const groups = new Map<string, CatalogBlock[]>(Object.keys(GROUPS).map((id) => [id, []]));
  for (const block of catalog.blocks) {
    if (block.html === "none" || !block.presets.some((p) => p.node)) continue;
    if (block.parents && !block.parents.some((type) => within.includes(type))) continue;
    if (q && !`${block.type} ${block.title} ${block.description}`.toLowerCase().includes(q)) continue;
    const list = groups.get(block.group);
    if (list) list.push(block);
    else groups.set(block.group, [block]);
  }
  return [...groups].filter(([, blocks]) => blocks.length).map(([id, blocks]) => ({ id, label: GROUPS[id] ?? id, blocks }));
}

const parentAllows = (block: CatalogBlock, parent: string | null) => !block.parents || (parent !== null && block.parents.includes(parent));

/** Dónde insertar: dentro del elegido si lo admite; si no, detrás del antecesor más cercano que lo permita; si no, al final. */
export function insertionPoint(doc: PageDocument, selected: string | null, block: CatalogBlock): Location {
  const node = selected ? findNode(doc, selected) : null;
  if (node && !isText(node) && accepts(blockOf(node.type)?.children, block) && parentAllows(block, node.type))
    return { parent: node.id, slot: CHILDREN, index: slotOf(node).length };
  let id = selected;
  while (id) {
    const at = locate(doc, id);
    if (!at) break;
    if (at.parent === null) return { ...at, index: at.index + 1 };
    const parent = findNode(doc, at.parent) as ElementNode;
    const spec = blockOf(parent.type);
    const rule = at.slot === CHILDREN ? spec?.children : spec?.slots[at.slot];
    if (accepts(rule, block) && parentAllows(block, parent.type)) return { ...at, index: at.index + 1 };
    id = at.parent;
  }
  return { parent: null, slot: CHILDREN, index: doc.body.length };
}

export interface StructureNode {
  id: string;
  label: string;
  icon?: IconName;
  children?: StructureNode[];
}

const short = (text: string) => (text.length > 40 ? `${text.slice(0, 39)}…` : text);

/** El árbol de la estructura: cada bloque con el hueco en que está, si no es el de los hijos. */
export function structure(list: readonly PageNode[], slot: string = CHILDREN): StructureNode[] {
  const prefix = slot === CHILDREN ? "" : `${slot}: `;
  return list.map((node) => {
    if (isText(node)) return { id: node.id, label: `${prefix}«${short(node.text)}»` };
    const children = slotsOf(node).flatMap(([name, kids]) => structure(kids, name));
    return {
      id: node.id,
      label: prefix + node.type,
      icon: blockOf(node.type)?.icon as IconName | undefined,
      ...(children.length ? { children } : {}),
    };
  });
}

/** Destino en el documento de una pieza soltada en el árbol. */
export function dropLocation(doc: PageDocument, target: string, position: "before" | "inside" | "after"): Location | null {
  if (position === "inside") {
    const node = findNode(doc, target);
    return node && !isText(node) ? { parent: target, slot: CHILDREN, index: slotOf(node).length } : null;
  }
  const at = locate(doc, target);
  return at && { ...at, index: at.index + (position === "after" ? 1 : 0) };
}

export interface TextField {
  slot: string;
  /** El nodo de texto que ya está, o `null` si el hueco está vacío. */
  id: string | null;
  text: string;
}

/** Los textos de un bloque que se editan en el panel: los que tiene y los huecos de texto vacíos. */
export function textFields(node: ElementNode): TextField[] {
  const spec = blockOf(node.type);
  if (!spec || spec.html === "preset") return [];
  const rules = [...(spec.children ? [[CHILDREN, spec.children] as const] : []), ...Object.entries(spec.slots)];
  return rules.flatMap(([slot, rule]): TextField[] => {
    const kids = slotOf(node, slot);
    const texts = kids.filter(isText).map((kid) => ({ slot, id: kid.id, text: kid.text }));
    return kids.length || !rule.text ? texts : [{ slot, id: null, text: "" }];
  });
}
