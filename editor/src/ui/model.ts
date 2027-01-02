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
  pathTo,
  type SlotRule,
  slotOf,
  slotsOf,
} from "@zuccadev-labs/zuix-zui/editor";
import data from "@zuccadev-labs/zuix-zui/editor/catalog.json";
import { namedBlocks } from "./names";

export const catalog = data as unknown as Catalog;
const byType = new Map(catalog.blocks.map((b) => [b.type, b]));
export const blockOf = (type: string) => byType.get(type);

export const titleOf = (type: string) =>
  type === "#text" ? "Texto suelto" : (namedBlocks.get(type)?.title ?? blockOf(type)?.title ?? type);
export const iconOf = (type: string) => (namedBlocks.get(type)?.icon ?? blockOf(type)?.icon ?? "puzzle-piece") as IconName;

/** Lo que más se usa va delante, como grupo propio, y no se repite en el suyo. */
const FIRST: Record<string, string[]> = {
  structure: ["Section", "Container", "Grid", "Stack", "Inline"],
  basic: ["Heading", "Paragraph", "Image", "Button", "Icon", "List", "Card", "Divider", "Quote"],
};
const GROUPS: Record<string, string> = {
  structure: "Diseño",
  basic: "Básico",
  text: "Más textos",
  media: "Imagen y medios",
  layout: "Páginas y armazones",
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

/** Sin mayúsculas ni tildes: «boton» encuentra «Botón». */
const plain = (text: string) => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");

/**
 * Bloques que se pueden insertar, por grupo y en el orden de `GROUPS`; con `query`, los que coinciden. `within` son los
 * tipos en los que se está: una pieza que solo va dentro de otra (un elemento de lista) sale cuando toca.
 */
export function palette(query = "", within: readonly string[] = []): { id: string; label: string; blocks: CatalogBlock[] }[] {
  const q = plain(query.trim());
  const groups = new Map<string, CatalogBlock[]>(Object.keys(GROUPS).map((id) => [id, []]));
  for (const block of catalog.blocks) {
    if (block.html === "none" || !block.presets.some((p) => p.node)) continue;
    if (block.parents && !block.parents.some((type) => within.includes(type))) continue;
    if (q && !plain(`${block.type} ${block.title} ${titleOf(block.type)} ${block.description}`).includes(q)) continue;
    const group = Object.keys(FIRST).find((id) => FIRST[id]?.includes(block.type)) ?? block.group;
    const list = groups.get(group);
    if (list) list.push(block);
    else groups.set(group, [block]);
  }
  for (const [id, order] of Object.entries(FIRST)) groups.get(id)?.sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type));
  return [...groups].filter(([, blocks]) => blocks.length).map(([id, blocks]) => ({ id, label: GROUPS[id] ?? id, blocks }));
}

const parentAllows = (block: CatalogBlock, parent: string | null) => !block.parents || (parent !== null && block.parents.includes(parent));

const inBody = (block: CatalogBlock) => !block.parents && accepts({ accepts: ["flow"] }, block);

/** Si el bloque puede ir en la misma lista que lo que está en `at`. */
function besides(doc: PageDocument, at: Location & { slot: string }, block: CatalogBlock): boolean {
  if (at.parent === null) return inBody(block);
  const parent = findNode(doc, at.parent) as ElementNode;
  const spec = blockOf(parent.type);
  return accepts(at.slot === CHILDREN ? spec?.children : spec?.slots[at.slot], block) && parentAllows(block, parent.type);
}

/** Si el hueco es una zona que se llena de bloques (una barra lateral, unas acciones) y no un texto. */
const isZone = (rule: SlotRule | undefined) => Boolean(rule && (rule.accepts?.includes("flow") || !rule.text));

export interface Zone {
  slot: string;
  label: string;
  rule: SlotRule;
}
/** Las zonas de un bloque que aún no tienen nada: no ocupan sitio en la página, así que se añaden desde el panel. */
export function emptyZones(node: ElementNode): Zone[] {
  const spec = blockOf(node.type);
  if (spec?.html !== "template") return [];
  return Object.entries(spec.slots).flatMap(([slot, rule]) =>
    isZone(rule) && !slotOf(node, slot).length ? [{ slot, label: SLOTS[slot] ?? slot, rule }] : [],
  );
}

/** Si soltar o insertar sobre `parent` mete el bloque dentro. Un título admite un botón, pero no es lo que se quiere al soltarlo encima. */
export function holds(parent: string, block: CatalogBlock): boolean {
  const rule = blockOf(parent)?.children;
  return accepts(rule, block) && parentAllows(block, parent) && Boolean(rule?.accepts?.includes("flow") || block.parents?.includes(parent));
}

/** Dónde insertar: dentro del elegido si lo admite; si no, detrás del antecesor más cercano que lo permita; si no, al final. */
export function insertionPoint(doc: PageDocument, selected: string | null, block: CatalogBlock, slot?: string): Location {
  const node = selected ? findNode(doc, selected) : null;
  // Con una zona vacía pulsada, ahí.
  if (slot && node && !isText(node) && accepts(blockOf(node.type)?.slots[slot], block) && parentAllows(block, node.type))
    return { parent: node.id, slot, index: slotOf(node, slot).length };
  if (node && !isText(node) && holds(node.type, block)) return { parent: node.id, slot: CHILDREN, index: slotOf(node).length };
  let id = selected;
  while (id) {
    const at = locate(doc, id);
    if (!at) break;
    if (at.parent === null) return { ...at, index: at.index + 1 };
    if (besides(doc, at, block)) return { ...at, index: at.index + 1 };
    id = at.parent;
  }
  return { parent: null, slot: CHILDREN, index: doc.body.length };
}

export interface StructureNode {
  id: string;
  label: string;
  icon?: IconName;
  /** No sale en la página: está oculto él o algo que lo contiene. */
  hidden?: boolean;
  children?: StructureNode[];
}

const short = (text: string) => (text.length > 24 ? `${text.slice(0, 23)}…` : text);

/** Huecos que dan nombre al bloque: van antes que su contenido. */
const NAMES = new Set(["title", "label", "name", "legend", "message"]);

/** Los huecos, como se leen en el panel y en la estructura. */
export const SLOTS: Record<string, string> = {
  action: "Acción",
  actions: "Acciones",
  media: "Imagen",
  title: "Título",
  header: "Cabecera",
  footer: "Pie",
  badge: "Insignia",
  label: "Nombre",
  name: "Nombre",
  legend: "Título",
  message: "Mensaje",
  description: "Descripción",
  subtitle: "Subtítulo",
  eyebrow: "Antetítulo",
  count: "Cifra",
  cover: "Portada",
  tags: "Fichas",
  aside: "Dato destacado",
  corner: "Esquina",
  hint: "Ayuda",
  error: "Error",
  trailing: "Al final",
  separator: "Separador",
  heading: "Encabezado",
  completed: "Al terminar",
  trigger: "Botón",
  lead: "Entradilla",
  sidebar: "Barra lateral",
  inspector: "Panel de detalles",
  rail: "Barra de iconos",
  titlebar: "Barra de título",
  nav: "Navegación",
  filters: "Filtros",
  tabs: "Pestañas",
  list: "Lista",
  reader: "Mensaje abierto",
  folders: "Carpetas",
  details: "Detalles",
  brand: "Marca",
  tagline: "Lema",
  legal: "Aviso legal",
  leading: "Al principio",
  icon: "Icono",
  menu: "Menú",
  content: "Lo que flota",
  windowControls: "Controles de la ventana",
  saveBar: "Barra de guardar",
  breadcrumb: "Migas de pan",
};

/**
 * El árbol de la estructura: los bloques, con el comienzo de su texto para distinguirlos y el hueco en que están si no es
 * el de los hijos. Con nombre propio, solo el nombre. Los textos no son filas aparte: se editan en su bloque.
 */
export function structure(list: readonly PageNode[], slot: string = CHILDREN, within = false): StructureNode[] {
  const prefix = slot === CHILDREN ? "" : `${SLOTS[slot] ?? slot}: `;
  return list.flatMap((node) => {
    if (isText(node)) return [];
    const slots = slotsOf(node);
    const text = slots
      .toSorted(([a], [b]) => Number(NAMES.has(b)) - Number(NAMES.has(a)))
      .flatMap(([, kids]) => kids)
      .find((kid) => isText(kid));
    // Una entrada de menú lleva su texto en `label`.
    const name = blockOf(node.type)?.props.required?.includes("label") ? node.props?.label : undefined;
    const shown = text && isText(text) ? text.text.trim() : typeof name === "string" ? name : "";
    const hidden = within || node.hidden === true;
    const children = slots.flatMap(([name, kids]) => structure(kids, name, hidden));
    const own = titleOf(node.type);
    // «Barra lateral: Barra lateral» no dice más que «Barra lateral».
    const label = prefix === `${own}: ` ? own : prefix + own;
    return [
      {
        id: node.id,
        label: node.name ?? (shown ? `${label} «${short(shown)}»` : label),
        icon: iconOf(node.type),
        ...(hidden ? { hidden } : {}),
        ...(children.length ? { children } : {}),
      },
    ];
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
  const slots = Object.entries(spec.slots);
  const rules = [
    ...slots.filter(([slot]) => NAMES.has(slot)),
    ...(spec.children ? [[CHILDREN, spec.children] as const] : []),
    ...slots.filter(([slot]) => !NAMES.has(slot)),
  ];
  return rules.flatMap(([slot, rule]): TextField[] => {
    const kids = slotOf(node, slot);
    const texts = kids.filter(isText).map((kid) => ({ slot, id: kid.id, text: kid.text }));
    return kids.length || !rule.text ? texts : [{ slot, id: null, text: "" }];
  });
}

// ── Soltar en el lienzo ──────────────────────────────────────────────────────────────────────────────────

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface Drop {
  at: Location;
  /** La línea que marca dónde quedará; sin alto ni ancho según vaya entre filas o entre columnas. */
  line: Box;
  /** Contenedor en el que cae, para resaltarlo. */
  parent: string | null;
}
export interface DropQuery {
  /** Bloque bajo el puntero, o `null` fuera de todos. */
  over: string | null;
  /** Zona de `over` en la que está el puntero, si se distingue: el sitio libre bajo la barra lateral es de ella. */
  slot?: string;
  block: CatalogBlock;
  x: number;
  y: number;
  /** Id del que se mueve, si no es nuevo. */
  moving?: string;
  rtl?: boolean;
  /** Caja de un bloque, o de la página con `null`. */
  boxOf: (id: string | null) => Box | null;
}

/** Cerca del borde de un contenedor se suelta a su lado y no dentro. */
const EDGE = 8;
const distance = (b: Box, x: number, y: number) =>
  Math.hypot(Math.max(b.x - x, 0, x - b.x - b.width), Math.max(b.y - y, 0, y - b.y - b.height));

function among(list: readonly PageNode[], at: { parent: string | null; slot: string }, q: DropQuery): Drop | null {
  const boxes = list.flatMap((node, index) => {
    const box = isText(node) ? null : q.boxOf(node.id);
    return box ? [{ box, index }] : [];
  });
  const nearest = boxes.slice().sort((a, b) => distance(a.box, q.x, q.y) - distance(b.box, q.x, q.y))[0];
  if (!nearest) {
    const box = q.boxOf(at.parent);
    return box && { at: { ...at, index: list.length }, parent: at.parent, line: { ...box, y: box.y + box.height / 2, height: 0 } };
  }
  const { box, index } = nearest;
  // Van en fila si algún hermano comparte altura con el más cercano y está a su lado.
  const row = boxes.some(
    ({ box: b }) =>
      b !== box &&
      Math.min(b.y + b.height, box.y + box.height) - Math.max(b.y, box.y) > Math.min(b.height, box.height) / 2 &&
      (b.x >= box.x + box.width - 1 || b.x + b.width <= box.x + 1),
  );
  const first = row ? q.x < box.x + box.width / 2 : q.y < box.y + box.height / 2;
  const before = row && q.rtl ? !first : first;
  return {
    at: { ...at, index: index + (before ? 0 : 1) },
    parent: at.parent,
    line: row ? { ...box, x: first ? box.x : box.x + box.width, width: 0 } : { ...box, y: first ? box.y : box.y + box.height, height: 0 },
  };
}

/** Dónde cae lo que se arrastra: dentro del contenedor bajo el puntero o entre los hermanos de lo que haya debajo. */
export function dropTarget(doc: PageDocument, q: DropQuery): Drop | null {
  if (q.moving && q.over && pathTo(doc, q.over)?.includes(q.moving)) return null;
  let id = q.over;
  while (id) {
    const node = findNode(doc, id);
    const at = locate(doc, id);
    if (!node || !at) break;
    const beside = besides(doc, at, q.block);
    const box = q.boxOf(id);
    const edge = box ? Math.min(EDGE, box.height / 4) : 0;
    const onEdge = box !== null && (q.y < box.y + edge || q.y > box.y + box.height - edge);
    const rule = id === q.over && q.slot && !isText(node) ? blockOf(node.type)?.slots[q.slot] : undefined;
    if (q.slot && !isText(node) && isZone(rule) && accepts(rule, q.block) && parentAllows(q.block, node.type) && !(onEdge && beside)) {
      const list = slotOf(node, q.slot);
      if (list.length < (rule?.max ?? Number.POSITIVE_INFINITY)) return among(list, { parent: id, slot: q.slot }, q);
    }
    if (!isText(node) && holds(node.type, q.block) && !(onEdge && beside)) return among(slotOf(node), { parent: id, slot: CHILDREN }, q);
    if (beside) {
      const list = at.parent === null ? doc.body : slotOf(findNode(doc, at.parent) as ElementNode, at.slot);
      return among(list, { parent: at.parent, slot: at.slot }, q);
    }
    id = at.parent;
  }
  return !inBody(q.block) ? null : among(doc.body, { parent: null, slot: CHILDREN }, q);
}

/** Si mover ahí deja la página igual. */
export function staysPut(doc: PageDocument, id: string, at: Location): boolean {
  const from = locate(doc, id);
  return from?.parent === at.parent && from.slot === (at.slot ?? CHILDREN) && (at.index === from.index || at.index === from.index + 1);
}
