// Personas, efectos, multimedia, órdenes, diagramas y zout como bloques: el marcado del componente de React o el de
// html.json. Los ejemplos que se convierten solos ya se comparan al generar el catálogo; aquí, lo que esos ejemplos no tocan.
import "./helpers/dom.mjs";
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { catalog, contract, el, mount, react, valid } from "./helpers/editor.ts";
import { canonical } from "./helpers/markup.ts";
import { type ElementNode, toHTML } from "../../zui/src/editor/index.ts";

const clean = (html: string) => canonical(mount(html.replace(/>\s+</g, "><").replace(/<link rel="preload"[^>]*>/g, "")).innerHTML.trim());
const card = () => el("Card", {}, [el("Paragraph", {}, "Body")]);
const graph = {
  nodes: [
    {
      id: "a",
      position: { x: 0, y: 0 },
      data: { label: "A", status: "error" },
      ports: [
        { id: "o", kind: "source" },
        { id: "o2", kind: "source" },
      ],
    },
    { id: "z", type: "zone", position: { x: 9, y: 9 }, size: { width: 99, height: 99 }, data: { label: "Zone", color: "chart-2" } },
    { id: "b", position: { x: 300, y: 0 }, data: { label: "B" }, ports: [{ id: "i", kind: "target", label: "in" }] },
  ],
  edges: [
    { id: "e", source: "a", sourcePort: "o", target: "b", targetPort: "i", label: "yes", color: "danger", dash: "dashed", kind: "ok" },
  ],
};
const user = { name: "Ana López", handle: "@ana", role: "Design", bio: "Hi.", presence: "away" };

const same: ElementNode[] = [
  el("Persona", { name: "Ana", size: "lg", orientation: "vertical", presence: "busy", href: "/ana" }, undefined, { secondary: "Design" }),
  el("Persona", { name: "Ana", presence: "online", showPresence: false }, undefined, { secondary: "A", tertiary: "B" }),
  el("PresenceBadge", { status: "dnd", size: "lg", showLabel: true }),
  ...["cover", "compact", "profile", "neon", "portrait"].map((variant) =>
    el("UserCard", { variant, tone: "info", user, stats: [{ label: "Posts", value: "3" }], href: "/ana", headingLevel: 2 }, undefined, {
      actions: [el("Button", {}, "Follow")],
    }),
  ),
  el("ProfileHeader", { user, headingLevel: 2, stats: [{ label: "Posts", value: "3" }], meta: [{ icon: "map-pin", label: "Madrid" }] }),
  el("AttentionRing", { active: false, repeat: 5, radius: "12px" }, [el("Button", {}, "Inbox")]),
  el("Backdrop", { pattern: "stars", seed: 7, animated: true, motion: "twinkle", cell: 40, tone: "info" }, [card()]),
  el("Backdrop", { pattern: "grid", fade: "none" }, [card()]),
  el("Wallpaper", { glass: "none", fixed: true }, [card()]),
  el("Wallpaper", { seed: "zuix", still: true }, [card()]),
  el("BorderBeam", { reverse: true, paused: true, length: 30, radius: "1rem" }, [card()]),
  el("Glow", { variant: "both", radius: "8px" }, [card()]),
  el("TextEffect", { by: "letter", effect: "blur", trigger: "visible", delay: 200 }, "Two words"),
  el("TextEffect", { effect: "gradient", animated: false, as: "h2" }, "Title"),
  el("Masonry", { columns: 2, gap: "lg" }, [card(), card()]),
  el("ImageList", {
    label: "Trip",
    variant: "quilted",
    captionBelow: true,
    items: [{ src: "/a.png", alt: "A", title: "A", cols: 2, href: "/a" }],
  }),
  el("Affix", { side: "bottom", offset: 8 }, [card()]),
  el("NodeListView", { graph }),
  el("Node", {
    node: { id: "a", data: { label: "Save", icon: "bolt", tone: "accent" }, ports: [{ id: "o", kind: "source", label: "Out" }] },
  }),
  el("DiagramLegend", { graph, title: "Lines", columns: 2 }),
  el("FolderCard", { title: "A", color: "chart-2", headingLevel: 2 }, [card()], { footer: "Foot" }),
  el("DeviceSummary", { ip: "10.0.0.2", tone: "danger", meta: ["One", "Two"] }, undefined, { title: "Box" }),
  el("Redact", { kind: "ip", redacted: true }, "10.0.0.2"),
  el("Redact", { redacted: true, placeholder: "hidden" }, "ana@example.com"),
  el("SpecList", { columns: "auto", items: [{ value: "64 GB", color: "chart-3" }] }),
  el("PortPanel", {
    selected: "2",
    side: "top",
    showTargets: false,
    ports: [
      { id: "1", group: "a" },
      { id: "2", to: "NAS", group: "b" },
    ],
  }),
  el("StoragePool", {
    name: "tank",
    used: 1e12,
    size: 4e12,
    units: "decimal",
    locale: "en-US",
    vdevs: [{ layout: "raidz1", disks: 3, disk: "hdd" }],
  }),
];
describe("sale igual que su componente", () => {
  for (const [i, node] of same.entries())
    test(`${node.type} (${i})`, () => {
      const page = valid(node);
      const component = clean(react(page));
      assert.equal(clean(toHTML(page)), component);
      assert.equal(clean(react(page, false)), component);
    });
});

/** Etiquetas y clases, para lo que difiere en textos, medidas o número de piezas. */
const shape = (html: string, selector: string) => {
  const found = mount(html.replace(/>\s+</g, "><")).querySelector(selector);
  return new Set((found ? [found, ...found.querySelectorAll("[class]")] : []).map((e) => `${e.localName}.${e.getAttribute("class")}`));
};

describe("usa las piezas del contrato", () => {
  const first = (type: string) => {
    const node = catalog.blocks.find((b) => b.type === type)?.presets.find((p) => p.node)?.node;
    assert.ok(node, type);
    return toHTML(valid(node));
  };
  // Cada etiqueta con su clase sale también en algún ejemplo del contrato del componente.
  for (const [type, selector] of Object.entries({
    Carousel: ".z-carousel",
    Gallery: ".z-gallery",
    Lightbox: ".z-lightbox",
    Menubar: ".z-menubar",
    Command: ".z-command",
    CommandPalette: "dialog",
    AdaptiveTable: ".z-adaptive-table",
    AdaptiveToolbar: ".z-adaptive-toolbar",
    FloatingPanel: ".z-floatpanel",
    PaneLayout: ".z-panelayout",
    TabStrip: ".z-tabstrip",
  }))
    test(type, () => {
      // La imagen y el pie son los del componente, que el ejemplo escrito a mano de Gallery resume.
      const own = type === "Gallery" ? ["img.z-carousel__media", "div.z-carousel__caption"] : [];
      const known = new Set((contract[type]?.examples ?? []).flatMap((e) => [...shape(e.html, selector)]).concat(own));
      const mine = [...shape(first(type), selector)];
      assert.ok(mine.length > 1, `no hay ${selector}`);
      assert.deepEqual(
        mine.filter((x) => !known.has(x)),
        [],
      );
    });
});

describe("lo que se abre y se relaciona queda enlazado", () => {
  const html = (node: ElementNode) => mount(toHTML(valid(node)));
  test("cada botón abre algo que existe", () => {
    const button = [el("Button", {}, "Open")];
    const host = html(el("CommandPalette", { groups: [{ commands: [{ id: "a", label: "A" }] }] }, undefined, { trigger: button }));
    const panel = html(el("FloatingPanel", {}, "Body", { trigger: [el("Button", {}, "Open")], title: "Notes" }));
    const light = html(el("Lightbox", { items: [{ src: "/a.png", alt: "A" }] }, undefined, { trigger: [el("Button", {}, "Open")] }));
    const bar = html(el("Menubar", { label: "App", menus: [{ label: "File", items: [{ label: "New" }] }] }));
    for (const [root, attr] of [
      [host, "data-z-open"],
      [panel, "data-z-panel"],
      [light, "data-z-open"],
      [bar, "data-z-open"],
    ] as const) {
      const target = root.querySelector(`[${attr}]`)?.getAttribute(attr) ?? "";
      assert.ok(target && root.querySelector(target), `${attr}="${target}"`);
    }
  });
  test("los paneles de un mosaico se nombran y sus menús apuntan a ellos", () => {
    const pane = (title: string) => el("PaneLayoutPane", {}, "Body", { title });
    const host = html(el("PaneLayout", { arrangement: "main" }, [pane("A"), pane("B"), pane("C")]));
    const panes = [...host.querySelectorAll("[data-pane-id]")];
    assert.equal(panes.length, 3);
    assert.equal(host.querySelectorAll(".z-split__divider").length, 2);
    for (const e of panes) {
      const id = e.getAttribute("data-pane-id");
      assert.ok(host.querySelector(`[id="${e.getAttribute("aria-labelledby")}"]`));
      assert.equal(host.querySelectorAll(`[data-pane-for="${id}"]`).length, 5);
    }
  });
  test("la paleta guarda el identificador y las palabras de cada orden", () => {
    const host = html(
      el("CommandPalette", { groups: [{ commands: [{ id: "a", label: "A", keywords: ["x", "y"] }] }] }, undefined, {
        trigger: [el("Button", {}, "Open")],
      }),
    );
    const option = host.querySelector("[role=option]");
    assert.equal(option?.getAttribute("data-value"), "a");
    assert.equal(option?.getAttribute("data-keywords"), "x,y");
  });
});

describe("cambia de forma con el ancho", () => {
  test("AdaptiveSwitch reparte las clases de tamaño", () => {
    const page = valid(el("AdaptiveSwitch", { until: "medium" }, undefined, { narrow: [card()], wide: [card()] }));
    assert.deepEqual(
      [...mount(toHTML(page)).querySelectorAll("[data-classes]")].map((e) => e.getAttribute("data-classes")),
      ["compact medium", "expanded large xlarge"],
    );
  });
  test("AdaptiveToolbar tiene cada acción en la barra o en el menú, nunca en los dos", () => {
    const page = valid(
      el("AdaptiveToolbar", {
        label: "Doc",
        actions: [
          { label: "Bold", icon: "bold" },
          { label: "Share", icon: "share", menuUntil: "medium" },
        ],
      }),
    );
    const [bar, entry] = [...mount(toHTML(page)).querySelectorAll("[data-menu-in]")].map((e) => e.getAttribute("data-menu-in"));
    assert.equal(bar, "compact medium");
    assert.equal(entry, "expanded large xlarge");
  });
});

test("un nodo suelto ocupa su sitio en la página", () => {
  const html = toHTML(
    valid(el("Node", { node: { id: "a", data: { label: "Save", icon: "bolt" }, ports: [{ id: "o", kind: "source" }] } })),
  );
  assert.match(mount(html).querySelector(".z-node")?.getAttribute("style") ?? "", /position:\s*relative/);
  assert.match(html, /z-node__port|z-port/);
});
test("un grafo no cierra su script", () => {
  const host = mount(
    toHTML(valid(el("NodeCanvas", { defaultNodes: [{ id: "a", position: { x: 0, y: 0 }, data: { label: "</script><img src=x>" } }] }))),
  );
  assert.equal(host.querySelector("img"), null);
  assert.equal(JSON.parse(host.querySelector("script")?.textContent ?? "").nodes[0].data.label, "</script><img src=x>");
});
test("una imagen o un enlace peligrosos no salen", () => {
  const html = toHTML({
    format: "zuix.page",
    schemaVersion: 1,
    body: [
      el("ImageList", { items: [{ src: "javascript:alert(1)", alt: "A", href: "javascript:alert(1)" }] }),
      el("UserCard", { user: { ...user, avatar: "data:image/svg+xml,<svg/>" }, href: "javascript:alert(1)" }),
    ],
  });
  assert.doesNotMatch(html, /javascript:|svg\+xml/);
});
