// Diagramas e inventario: el lienzo de nodos con su lista y su leyenda, un nodo suelto, y las fichas de un equipo, sus
// puertos, sus discos y sus datos.

import { type LegendEntry, colorVar, diagramLegendTree, folderTabTree, legendFromGraph } from "../../core/diagram";
import { type Graph, type GraphNode, parseGraph } from "../../core/graph";
import { withLocale } from "../../core/locale";
import { listViewTree, nodeTree } from "../../core/node-view";
import { type PanelPort, type PanelVlan, portPanelTree } from "../../core/port-panel";
import { type SensitiveKind, redactText } from "../../core/redact";
import { type PoolVdev, storagePoolTree } from "../../core/storage-pool";
import { type VEl, h } from "../../core/vnode";
import type { BlockSpec } from "../render";
import { oneOf } from "../render";
import type { JsonSchema, JsonValue } from "../types";
import { LINES, LOCALE, type Props, TONES, clamp, number, shape } from "./pieces";
import {
  BLOCK,
  FLOW,
  INLINE,
  PHRASING,
  PHRASING_STATIC,
  bool,
  el,
  enumOf,
  example,
  icon,
  jsonScript,
  listOf,
  rows,
  s,
  text,
  zicon,
} from "./shared";

const COLOR = text("Color: un tono (danger), uno de los gráficos (chart-1…) o ninguno.");
const PORT = listOf(
  {
    id: text("Identificador: con él lo nombran las conexiones."),
    kind: enumOf(["target", "source"], "target", "Recibe o envía."),
    side: {
      type: "string",
      enum: ["top", "right", "bottom", "left"],
      description: "Lado del nodo. Sin él, entradas al inicio y salidas al final.",
    },
    type: text("Tipo de dato: solo conectan los del mismo."),
    label: text("Rótulo junto al puerto."),
  },
  ["id", "kind"],
  "Puertos del nodo.",
);
const NODE_DATA = {
  label: text("Nombre."),
  icon: icon("Icono."),
  description: text("Segunda línea."),
  kind: text("Qué es, en la pestaña de una carpeta."),
  status: { type: "string", enum: ["idle", "running", "success", "error"], description: "Cómo está." } as JsonSchema,
  tone: { type: "string", enum: TONES, description: "Tono." } as JsonSchema,
  color: COLOR,
};
const TYPES: JsonSchema = {
  type: "string",
  enum: ["group", "zone", "cloud", "folder"],
  "x-control": "select",
  description: "Forma: caja si no se dice, grupo, zona, nube o carpeta.",
};
const SIZES = shape({ width: number("Ancho."), height: number("Alto.") }, ["width", "height"], "Medidas, en píxeles.");
const NODES = listOf(
  {
    id: text("Identificador."),
    type: TYPES,
    position: shape({ x: number("Horizontal."), y: number("Vertical.") }, ["x", "y"], "Dónde está."),
    size: SIZES,
    parentId: text("Grupo que lo contiene."),
    data: shape(NODE_DATA, ["label"], "Lo que se lee."),
    ports: PORT,
  },
  ["id", "position", "data"],
  "Nodos.",
);
const EDGES = listOf(
  {
    id: text("Identificador."),
    source: text("Nodo del que sale."),
    sourcePort: text("Puerto del que sale."),
    target: text("Nodo al que llega."),
    targetPort: text("Puerto al que llega."),
    label: text("Rótulo."),
    sourceLabel: text("Rótulo junto a la salida."),
    targetLabel: text("Rótulo junto a la llegada."),
    markerEnd: { type: "string", enum: ["arrow", "none"], description: "Punta de la línea." },
    weight: text("Valor de la escala de grosor: 1G, 10G."),
    tone: { type: "string", enum: ["neutral", ...TONES.filter((tone) => tone !== "info")], description: "Tono." },
    dash: { type: "string", enum: ["solid", "dashed", "dotted"], description: "Trazo." },
    double: bool(false, "Línea doble."),
    color: COLOR,
    width: number("Grosor.", { minimum: 0.5, maximum: 12 }),
    animated: bool(false, "El trazo se mueve."),
    kind: text("Categoría: la que agrupa la leyenda."),
  },
  ["id", "source", "target"],
  "Conexiones.",
);
const graphOf = (v: { nodes?: unknown; edges?: unknown }): Graph =>
  parseGraph(JSON.stringify({ nodes: rows(v.nodes), edges: rows(v.edges) })) ?? { nodes: [], edges: [] };
const spoken = (lang: string | undefined, tree: () => VEl) => withLocale(lang, tree);

const redacted = (value: string, kind: SensitiveKind, o: { on?: boolean; placeholder?: string } = {}) =>
  h(
    "span",
    { class: "z-redact", "data-sensitive": kind, "data-redacted": o.on ? "" : undefined },
    o.on ? (o.placeholder ?? redactText(value, kind)) : value,
  );
const LEVEL = enumOf([2, 3, 4, 5, 6], 3, "Nivel del título.");
const level = (v: JsonValue | undefined) => oneOf(v, [2, 3, 4, 5, 6], 3) as 3;

const FLOW_GRAPH: Record<"defaultNodes" | "defaultEdges", JsonValue> = {
  defaultNodes: [
    {
      id: "hook",
      position: { x: 0, y: 40 },
      data: { label: "Webhook", icon: "bolt", description: "POST /orders", tone: "accent" },
      ports: [{ id: "out", kind: "source" }],
    },
    {
      id: "save",
      position: { x: 320, y: 40 },
      data: { label: "Save order", icon: "circle-stack", description: "orders table", status: "success" },
      ports: [{ id: "in", kind: "target" }],
    },
  ],
  defaultEdges: [{ id: "e1", source: "hook", sourcePort: "out", target: "save", targetPort: "in" }],
};

export const NODE_BLOCKS: BlockSpec[] = [
  {
    type: "NodeCanvas",
    package: "zui",
    icon: "share",
    categories: BLOCK,
    wasPreset: true,
    required: ["defaultNodes"],
    props: {
      defaultNodes: NODES,
      defaultEdges: EDGES,
      ariaLabel: text("Nombre accesible del diagrama.", "Diagram"),
      readOnly: true,
      edgeType: enumOf(["bezier", "straight", "step", "smoothstep", "orthogonal"], "bezier", "Trazado de las conexiones."),
      background: true,
      minimap: bool(true, "Enseña el mapa pequeño."),
      controls: bool(true, "Enseña los botones de zoom."),
      snap: { type: "integer", minimum: 1, default: 16, "x-control": "number", description: "Paso de la rejilla al mover." },
    },
    render: ({ props }) => {
      const background = oneOf(props.background, ["dots", "grid", "none"], "dots");
      const edges = oneOf(props.edgeType, ["bezier", "straight", "step", "smoothstep", "orthogonal"], "bezier");
      return h(
        "div",
        {
          class: "z-node-canvas",
          "data-z-node-canvas": "",
          "data-readonly": props.readOnly === true ? "" : undefined,
          "data-edge-type": edges === "bezier" ? undefined : edges,
          "data-background": background === "dots" ? undefined : background,
          "data-minimap": props.minimap === false ? "false" : undefined,
          "data-controls": props.controls === false ? "false" : undefined,
          "data-snap": String(clamp(props.snap, 1, 200, 16)),
          "aria-label": s(props.ariaLabel) ?? "Diagram",
        },
        jsonScript("data-graph", graphOf({ nodes: props.defaultNodes, edges: props.defaultEdges })),
      );
    },
    presets: [example("flujo", "Flujo", el("NodeCanvas", { ariaLabel: "Order flow", ...FLOW_GRAPH }))],
  },
  {
    type: "NodeListView",
    package: "zui",
    icon: "list-bullet",
    categories: BLOCK,
    wasPreset: true,
    required: ["graph"],
    props: { graph: shape({ nodes: NODES, edges: EDGES }, ["nodes", "edges"], "El mismo grafo que pinta el lienzo.") },
    // Sin un lienzo al lado no hay de quién quitar una conexión.
    toProps: (props) => ({ ...props, readOnly: true }),
    render: ({ props, lang }) => spoken(lang, () => listViewTree(graphOf((props.graph ?? {}) as Props), undefined, true)),
    presets: [example("flujo", "Flujo", el("NodeListView", { graph: { nodes: FLOW_GRAPH.defaultNodes, edges: FLOW_GRAPH.defaultEdges } }))],
  },
  {
    type: "Node",
    package: "zui",
    icon: "cube",
    categories: BLOCK,
    wasPreset: true,
    // El componente se coloca solo dentro de un lienzo.
    markup: true,
    required: ["node"],
    props: {
      node: shape(
        { id: text("Identificador."), type: TYPES, size: SIZES, data: shape(NODE_DATA, ["label"], "Lo que se lee."), ports: PORT },
        ["id", "data"],
        "El nodo.",
      ),
    },
    toProps: (props) => ({ node: { position: { x: 0, y: 0 }, data: {}, ...((props.node ?? {}) as Props) } }),
    render: ({ props, lang }) => {
      const node = { ...((props.node ?? {}) as Props), position: { x: 0, y: 0 } };
      const [clean] = graphOf({ nodes: [node] }).nodes;
      const tree = spoken(lang, () => nodeTree(clean ?? ({ id: "", position: { x: 0, y: 0 }, data: {} } as GraphNode), 0, 0));
      // Fuera de un lienzo ocupa su sitio en la página, no la esquina de la ventana.
      return { ...tree, s: { ...(tree.s as Record<string, string>), position: "relative" } };
    },
    presets: [
      example(
        "con-estado",
        "Con estado",
        el("Node", {
          node: { id: "save", data: { label: "Save order", icon: "circle-stack", description: "orders table", status: "running" } },
        }),
      ),
    ],
  },
  {
    type: "DiagramLegend",
    package: "zui",
    icon: "queue-list",
    categories: BLOCK,
    wasPreset: true,
    required: ["graph"],
    props: {
      graph: shape({ nodes: NODES, edges: EDGES }, ["nodes", "edges"], "El grafo del que salen las líneas y las zonas."),
      title: true,
      headingLevel: LEVEL,
      columns: enumOf([1, 2], 1, "Columnas."),
    },
    render: ({ props, lang }) =>
      spoken(lang, () =>
        diagramLegendTree({
          entries: legendFromGraph(graphOf((props.graph ?? {}) as Props)) as LegendEntry[],
          title: s(props.title),
          headingLevel: level(props.headingLevel),
          columns: oneOf(props.columns, [1, 2], 1) as 1,
        }),
      ),
    presets: [
      example(
        "red",
        "Red",
        el("DiagramLegend", {
          graph: {
            nodes: [
              { id: "net", position: { x: 0, y: 0 }, data: { label: "Internet" } },
              { id: "switch", position: { x: 0, y: 200 }, data: { label: "Switch" } },
            ],
            edges: [
              { id: "wan", source: "net", target: "switch", kind: "wan", color: "danger" },
              { id: "lan", source: "switch", target: "net", kind: "access", dash: "dashed" },
            ],
          },
        }),
      ),
    ],
  },
  {
    type: "FolderCard",
    package: "zui",
    icon: "folder",
    categories: BLOCK,
    layout: true,
    wasPreset: true,
    children: FLOW,
    slots: { footer: PHRASING },
    props: { title: text("Título, en la pestaña."), kind: text("Qué es, junto al título."), icon: true, color: COLOR, headingLevel: LEVEL },
    required: ["title"],
    render: ({ props, children, slot, has }) => {
      const color = colorVar(s(props.color));
      return h(
        "section",
        { class: "z-folder-card", s: color ? { "--z-folder-color": color } : undefined },
        folderTabTree({
          title: s(props.title) ?? "",
          kind: s(props.kind),
          icon: s(props.icon),
          as: `h${level(props.headingLevel)}` as "h3",
        }),
        h(
          "div",
          { class: "z-folder-card__body" },
          ...children,
          has("footer") ? h("div", { class: "z-folder-card__footer" }, ...slot("footer")) : null,
        ),
      );
    },
    presets: [
      example(
        "carpeta",
        "Carpeta",
        el("FolderCard", { title: "Core switch", kind: "switch", icon: "server-stack" }, [el("Paragraph", {}, "8 ports in use.")]),
      ),
    ],
  },
  {
    type: "DeviceSummary",
    package: "zui",
    icon: "server",
    categories: BLOCK,
    wasPreset: true,
    slots: { title: { ...PHRASING_STATIC, required: true }, media: PHRASING_STATIC },
    props: { icon: true, ip: true, hostname: true, meta: LINES("Líneas sueltas: sistema, versión, dónde está."), tone: true },
    render: ({ props, slot, has }) => {
      const tone = oneOf(props.tone, TONES, "");
      const ip = s(props.ip);
      const host = s(props.hostname);
      const meta = (Array.isArray(props.meta) ? props.meta : [props.meta]).filter((line) => s(line));
      return h(
        "div",
        { class: "z-device", "data-tone": tone || undefined },
        has("media") || s(props.icon)
          ? h("span", { class: "z-device__media", "aria-hidden": "true" }, ...(has("media") ? slot("media") : [zicon(props.icon, 22)]))
          : null,
        h(
          "div",
          { class: "z-device__text" },
          h("span", { class: "z-device__title" }, ...slot("title")),
          ip || host
            ? h(
                "span",
                { class: "z-device__address" },
                ip ? h("span", { class: "z-device__ip" }, redacted(ip, "ip")) : null,
                ip && host ? h("span", { class: "z-device__sep", "aria-hidden": "true" }, " · ") : null,
                host ? h("span", { class: "z-device__host" }, redacted(host, "domain")) : null,
              )
            : null,
          ...meta.map((line) => h("span", { class: "z-device__meta" }, s(line))),
        ),
      );
    },
  },
  {
    type: "Redact",
    package: "zui",
    icon: "eye-slash",
    categories: INLINE,
    wasPreset: true,
    children: { text: true },
    props: {
      kind: true,
      redacted: bool(false, "Enseña el dato tapado. Lo que se tapa no sale de la página: no guardes aquí un secreto."),
      placeholder: true,
    },
    render: ({ props, text: value }) =>
      redacted(value, oneOf(props.kind, ["auto", "domain", "ip", "email", "text"], "auto") as SensitiveKind, {
        on: props.redacted === true,
        placeholder: s(props.placeholder),
      }),
  },
  {
    type: "SpecList",
    package: "zui",
    icon: "cpu-chip",
    categories: BLOCK,
    wasPreset: true,
    required: ["items"],
    props: {
      items: listOf(
        {
          label: text("Qué es."),
          value: text("El dato."),
          note: text("Aclaración."),
          icon: icon("Icono."),
          tone: { type: "string", enum: TONES, description: "Tono." },
          color: COLOR,
        },
        ["value"],
        "Datos, en orden.",
      ),
      columns: { type: ["integer", "string"], enum: [1, 2, 3, "auto"], default: "auto", "x-control": "select" },
      title: text("Título de la lista."),
    },
    render: ({ props }) => {
      const columns = oneOf(props.columns, [1, 2, 3], 0);
      const list = h(
        "ul",
        { class: "z-spec-list", "data-columns": columns ? String(columns) : undefined },
        ...rows(props.items).map((item) => {
          const color = colorVar(s(item.color));
          return h(
            "li",
            { class: "z-spec", "data-tone": oneOf(item.tone, TONES, "") || undefined, s: color ? { "--z-spec-color": color } : undefined },
            s(item.icon) ? h("span", { class: "z-spec__icon", "aria-hidden": "true" }, zicon(item.icon, 18)) : null,
            h(
              "span",
              { class: "z-spec__text" },
              s(item.label) ? h("span", { class: "z-spec__label" }, s(item.label)) : null,
              h("span", { class: "z-spec__value" }, String(item.value ?? "")),
              s(item.note) ? h("span", { class: "z-spec__note" }, s(item.note)) : null,
            ),
          );
        }),
      );
      return s(props.title) ? h("div", { class: "z-spec-group" }, h("span", { class: "z-spec-group__title" }, s(props.title)), list) : list;
    },
    presets: [
      example(
        "equipo",
        "Equipo",
        el("SpecList", {
          title: "Hardware",
          columns: 2,
          items: [
            { label: "CPU", value: "16-core CPU", icon: "cpu-chip" },
            { label: "Memory", value: "64 GB DDR5", note: "ECC", icon: "rectangle-stack" },
          ],
        }),
      ),
    ],
  },
  {
    type: "PortPanel",
    package: "zui",
    icon: "squares-2x2",
    categories: BLOCK,
    wasPreset: true,
    required: ["ports"],
    props: {
      ports: listOf(
        {
          id: text("Identificador."),
          label: text("Rótulo sobre el conector."),
          connector: enumOf(["rj45", "sfp", "qsfp", "coax"], "rj45", "Tipo de conector."),
          state: {
            type: "string",
            enum: ["free", "linked", "disabled", "exposed"],
            description: "Cómo está. Sin él, enlazado si dice a qué.",
          },
          untagged: text("VLAN sin etiquetar."),
          tagged: { type: "array", items: { type: "string" }, description: "VLAN etiquetadas." },
          to: text("A qué está conectado."),
          speed: text("Velocidad."),
          note: text("Aclaración."),
          group: text("Grupo de puertos."),
        },
        ["id"],
        "Puertos, en orden.",
      ),
      vlans: listOf(
        { id: text("Identificador."), vlan: number("Número.", { type: "integer" }), name: text("Nombre."), color: COLOR },
        ["id"],
        "Redes que se marcan en los puertos.",
      ),
      label: true,
      selected: true,
      side: true,
      size: true,
      showTargets: true,
    },
    render: ({ props, lang }) =>
      spoken(lang, () =>
        portPanelTree({
          ports: rows(props.ports) as unknown as PanelPort[],
          vlans: rows(props.vlans) as unknown as PanelVlan[],
          label: s(props.label),
          selected: s(props.selected),
          side: oneOf(props.side, ["top", "bottom"], "bottom") as "bottom",
          size: oneOf(props.size, ["sm", "md"], "md") as "md",
          showTargets: props.showTargets !== false,
        }),
      ),
  },
  {
    type: "StoragePool",
    package: "zui",
    icon: "circle-stack",
    categories: BLOCK,
    wasPreset: true,
    required: ["name", "vdevs", "used", "size"],
    props: {
      name: text("Nombre del pool."),
      vdevs: listOf(
        {
          role: text("Papel: data, special, log, cache."),
          layout: enumOf(["single", "stripe", "mirror", "raidz1", "raidz2", "raidz3"], "single", "Cómo se reparten los discos."),
          disks: number("Cuántos discos.", { type: "integer", minimum: 1, maximum: 64 }),
          disk: enumOf(["hdd", "ssd", "nvme"], "hdd", "Tipo de disco."),
          model: text("Modelo."),
          note: text("Aclaración."),
        },
        ["layout", "disks", "disk"],
        "Grupos de discos.",
      ),
      used: number("Bytes ocupados.", { minimum: 0 }),
      size: number("Bytes útiles.", { minimum: 0 }),
      note: true,
      units: true,
      headingLevel: LEVEL,
      locale: LOCALE,
    },
    render: ({ props, lang }) =>
      spoken(lang, () =>
        storagePoolTree({
          name: s(props.name) ?? "",
          vdevs: rows(props.vdevs).map((vdev) => ({ ...vdev, disks: clamp(vdev.disks, 0, 64, 1) })) as unknown as PoolVdev[],
          used: clamp(props.used, 0, Number.MAX_SAFE_INTEGER, 0),
          size: clamp(props.size, 0, Number.MAX_SAFE_INTEGER, 0),
          note: s(props.note),
          units: oneOf(props.units, ["binary", "decimal"], "binary") as "binary",
          headingLevel: level(props.headingLevel),
          locale: s(props.locale) ?? lang,
        }),
      ),
  },
];
