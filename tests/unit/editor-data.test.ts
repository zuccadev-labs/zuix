// Datos, panel, avisos, contenido, chat y agenda como bloques: el marcado del componente de React o el de html.json. Los
// ejemplos que se convierten solos ya se comparan al generar el catálogo; aquí, lo que esos ejemplos no tocan.
import "./helpers/dom.mjs";
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { contract, el, mount, react, valid } from "./helpers/editor.ts";
import { canonical } from "./helpers/markup.ts";
import { type ElementNode, toHTML } from "../../zui/src/editor/index.ts";

/** Sin los menús, que el componente no pinta cerrados, ni lo que cada vía le da a zui/dom. */
const DATA = ["data-duration", "data-precision", "data-show-hours", "data-announce-every", "data-announce-final", "data-locale"];
const closed = (html: string) => {
  const host = mount(html.replace(/>\s+</g, "><"));
  for (const panel of host.querySelectorAll("[popover]")) panel.remove();
  for (const e of host.querySelectorAll(".z-timer")) for (const name of DATA) e.removeAttribute(name);
  // Un menú y su botón necesitan un padre; el componente no lo pinta.
  const root = host.firstElementChild;
  if (root?.tagName === "SPAN" && !root.attributes.length && root.childElementCount === 1) root.replaceWith(...root.childNodes);
  for (const e of host.querySelectorAll("[aria-haspopup]")) for (const name of ["data-z-open", "data-state"]) e.removeAttribute(name);
  return canonical(host.innerHTML.trim());
};
const stat = (label: string, value: string) => el("StatTile", {}, undefined, { label, value });
const same: ElementNode[] = [
  el("Avatar", { name: "Ana Ruiz", size: "xl", shape: "rounded", status: "dnd" }),
  el("Avatar", {}),
  el("Chip", { tone: "success", size: "sm", dot: true, count: 3 }, "Live"),
  el("CircularProgress", { label: "Upload", value: 30, max: 60, tone: "success", showValue: true, size: "lg" }),
  el("Progress", { label: "Storage", value: 2, max: 5, segments: 5, showValue: true }),
  el("Meter", { label: "Disk", value: 90, warningAt: 70, dangerAt: 85, showLabel: true }),
  el("RangeHistogram", { values: [1, 4, 2] }),
  el("PriceTag", { amount: 1299.5, currency: "EUR", locale: "es", size: "lg" }),
  el("PriceBreakdown", { currency: "USD", locale: "en-US", lines: [{ label: "Plan", amount: 20 }] }),
  el("Rating", { value: 2.5, max: 10, size: "lg", label: "Score" }),
  el("StatusDot", { tone: "danger", label: "Offline", pulse: true }),
  el("StatGroup", { align: "center", items: [{ label: "Countries", value: 28 }] }),
  el("Timeline", { align: "alternate", size: "sm" }, [
    el("TimelineItem", { timeLabel: "10:00", icon: "check" }, "Body", { title: "Shipped" }),
  ]),
  el("DashboardGrid", { label: "Overview", columns: 6 }, [
    el("DashboardGridItem", { title: "A", w: 4, h: 2 }, [stat("Revenue", "$1")]),
    el("DashboardGridItem", { title: "B", w: 2 }, [stat("Users", "2")]),
  ]),
  el("MetricCard", { label: "Churn", value: 0.021, format: { style: "percent" }, delta: -0.08, positive: "down", locale: "en-US" }),
  el("PaymentCard", { last4: "4242", holder: "Ana", tone: "info" }),
  el("LoadingOverlay", { blur: false, label: "Saving" }),
  el("NotificationBadge", { count: 120, max: 99, tone: "accent" }, [el("IconButton", { icon: "bell", label: "Alerts" })]),
  el("NotificationBadge", { count: 2, dot: true }),
  el("Skeleton", { variant: "circular", width: 48, height: "48px", animation: "wave" }),
  el("Skeleton", { lines: 3, width: "20rem" }),
  el("Skeleton", { pattern: "table", rows: 2, columns: 3 }),
  el("DotMatrix", { pattern: "spiral", cols: 4, rows: 4, tone: "muted", label: "" }),
  el("CodeBlock", { code: "a < b && c", wrap: true, maxHeight: "8rem", copyLabel: "Copy code" }),
  el("FormatNumber", { value: 1284000, locale: "en-US", options: { notation: "compact" } }),
  el("FormatByte", { value: 1500000, locale: "de-DE", system: "binary", unitDisplay: "long", maximumFractionDigits: 2 }),
  el("FormatDate", { value: "2026-11-20", locale: "en-US" }),
  el("FormatDuration", { value: "PT26H", format: "narrow", largestUnit: "hours", locale: "en-US" }),
  el("Highlight", { text: "A Café and a cafe", query: ["cafe", "and"], ignoreAccents: true, wholeWord: true }),
  el("Marquee", { label: "Logos", reverse: true, gap: "2rem", repeat: 3, defaultPaused: true }, [el("Badge", {}, "One")]),
  el("ScrollArea", { label: "Log", orientation: "both", shadows: false, maxHeight: "10rem" }, [el("Paragraph", {}, "Line")]),
  el("Timer", { label: "Break", duration: "PT5M", precision: "tenth", locale: "en-US" }),
  el("Timer", { mode: "stopwatch", controls: false, orientation: "vertical", locale: "en-US" }),
  el(
    "ChatHeader",
    { presence: "busy", statusTone: "accent", level: 3, moreActions: [{ label: "Mute", icon: "bell", active: true, disabled: true }] },
    undefined,
    { title: "Ana", status: "online" },
  ),
  el("MessageBubble", {
    mine: true,
    locale: "en-US",
    actions: ["reply", "edit"],
    message: {
      createdAt: "2026-11-19T09:30:00Z",
      text: "See https://example.com",
      status: "failed",
      replyTo: { id: "z", author: "Leo", text: "Where?" },
      attachments: [
        { kind: "file", name: "plan.pdf", size: 1200, href: "https://example.com/plan.pdf" },
        { kind: "link", href: "https://example.com", title: "Docs" },
      ],
      reactions: [{ emoji: "👍", count: 2, mine: true }],
    },
  }),
  el("DeliveryStatus", { status: "failed" }),
  el("ThreadSummary", { count: 2, participants: [{ name: "Ana López" }] }),
  el("TypingIndicator", { people: [{ name: "Ana" }, { name: "Leo" }, { name: "Mia" }] }),
  el("AgentStatus", { state: "waiting", detail: "Needs a file" }),
  el("UsageMeter", { used: 95, limit: 100, variant: "inline", locale: "en-US" }),
  el("Citation", { index: 2, source: { title: "No link", url: "javascript:alert(1)" } }),
  el("ModelPicker", {
    defaultValue: "b",
    models: [
      { id: "a", label: "A", icon: "sparkles" },
      { id: "b", label: "B", badge: "New" },
    ],
  }),
];

describe("sale igual que su componente", () => {
  for (const [i, node] of same.entries())
    test(`${node.type} (${i})`, () => {
      const page = valid(node);
      const component = closed(react(page));
      assert.equal(closed(toHTML(page)), component);
      assert.equal(closed(react(page, false)), component);
    });
});

/** Solo la pieza, sin ids ni el tamaño de los iconos (el ejemplo del Timer los escribe a 16 y el componente los pinta a 14). */
const piece = (html: string, selector: string) =>
  canonical(mount(html.replace(/>\s+</g, "><")).querySelector(selector)?.outerHTML ?? "").replace(
    / (?:id|aria-labelledby)=\S+|(?<=<icon [\w-]+) \d+/g,
    "",
  );
describe("da el marcado del contrato", () => {
  const cases: [string, number, string, ElementNode["props"]][] = [
    ["Timer", 0, ".z-timer", { label: "Break", duration: "PT5M", announceFinal: 5 }],
    ["Timer", 1, ".z-timer", { label: "Lap", mode: "stopwatch", precision: "tenth", announceEvery: 0 }],
  ];
  for (const [type, i, selector, props] of cases)
    test(`${type} (${i})`, () =>
      assert.equal(
        piece(toHTML(valid(el(type, props))), selector).replace(/ data-block=\S+/g, ""),
        piece(contract[type]?.examples[i]?.html ?? "", selector),
      ));
});

describe("lo que se escribe no sale de su sitio", () => {
  test("un JsonTree no cierra su script", () => {
    const html = toHTML(valid(el("JsonTree", { value: { a: "</script><img src=x onerror=alert(1)>" } })));
    assert.equal((html.match(/<\/script>/g) ?? []).length, 1);
    const script = mount(html).querySelector("script[data-value]");
    assert.equal(JSON.parse(script?.textContent ?? "").a, "</script><img src=x onerror=alert(1)>");
  });
  test("el botón de un plan no lleva a una dirección peligrosa", () => {
    const plan = { id: "a", name: "A", action: "Go", href: "javascript:alert(1)" };
    const html = toHTML({
      format: "zuix.page",
      schemaVersion: 1,
      body: [el("PricingComparison", { caption: "Plans", plans: [plan], groups: [] })],
    } as never);
    assert.doesNotMatch(html, /javascript:/);
    assert.match(html, /<button/);
  });
  test("una nota de voz suelta no se pinta: no hay quien la reproduzca", () => {
    const html = toHTML({
      format: "zuix.page",
      schemaVersion: 1,
      body: [el("MessageBubble", { message: { createdAt: 0, text: "Hi", attachments: [{ kind: "voice", src: "/a.mp3", duration: 3 }] } })],
    } as never);
    assert.doesNotMatch(html, /a\.mp3/);
  });
  test("la agenda lleva sus eventos en un script que lee zui/dom", () => {
    const event = { id: "a", title: "Review", start: "2026-11-19T10:00", end: "2026-11-19T11:00", calendarId: "work" };
    const host = mount(toHTML(valid(el("EventCalendar", { events: [event], defaultView: "month", sidebar: false }))));
    const agenda = host.querySelector(".z-agenda") as HTMLElement;
    assert.equal(agenda.dataset.view, "month");
    assert.equal(agenda.dataset.sidebar, "false");
    assert.deepEqual(JSON.parse(agenda.querySelector("script[data-events]")?.textContent ?? ""), [event]);
  });
});
