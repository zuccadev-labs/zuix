// El panel: cifras con su variación y su tendencia, saldo, tarjeta, clasificación, actividad reciente y la rejilla que los coloca.

import { ACTIVITY_LABELS, groupByDay, isoOf, relativeText } from "../../core/activity";
import { deltaOf, deltaTree, progressGoalTree } from "../../core/dashboard-trees";
import { GRID_LABELS, type GridItem, normalizeLayout, sortLayout } from "../../core/grid-layout";
import { localize, withLocale } from "../../core/locale";
import { METRIC_CARD_LABELS, barFractions, competitionRanks, formatValue } from "../../core/metric";
import { moneyFormat } from "../../core/money";
import { toInstant } from "../../core/relative";
import { type SparklineProps, sparklineTree } from "../../core/sparkline";
import { type VEl, type VNode, fill, h } from "../../core/vnode";
import type { BlockSpec, RenderContext, RenderPart } from "../render";
import { oneOf, safeUrl } from "../render";
import type { JsonSchema, JsonValue, SlotRule } from "../types";
import { bone } from "./feedback";
import { FORMAT, IMAGE, LOCALE, NUMBERS, type Props, TONES, avatar, clamp, finite, formatOf, localeFor, number, shape } from "./pieces";
import {
  BLOCK,
  FLOW,
  MENU_ITEMS,
  PHRASING,
  PHRASING_STATIC,
  bool,
  el,
  enumOf,
  example,
  flag,
  icon,
  link,
  listOf,
  menuEntries,
  popover,
  record,
  rows,
  s,
  text,
  zicon,
} from "./shared";

const ACTIONS: SlotRule = { accepts: ["phrasing"] };
const ACTIVITY_TONES = ["neutral", ...TONES];
const ID = text("Identificador, si la aplicación lo necesita.");
const LEVELS = [2, 3, 4, 5, 6];
const CURRENCY: JsonSchema = { ...text("Código de la moneda: EUR, USD, JPY…"), pattern: "^[A-Za-z]{3}$" };
/** Una línea de tendencia con la clase de la tarjeta que la lleva. */
const spark = (own: string, props: SparklineProps): VEl => {
  const line = sparklineTree(props);
  return { ...line, a: { ...line.a, class: `z-sparkline ${own}` } };
};
const series = (v: unknown) => (Array.isArray(v) ? v.map((n) => finite(n) ?? null) : []);

/** Dónde va una pieza de la rejilla. Sin columna ni fila, detrás de la anterior. */
const PLACE: Record<string, JsonSchema> = {
  w: number("Ancho en columnas.", { type: "integer", minimum: 1, maximum: 24, default: 4 }),
  h: number("Alto en filas.", { type: "integer", minimum: 1, maximum: 24, default: 3 }),
  x: number("Columna, desde 0. Sin ella, detrás de la anterior.", { type: "integer", minimum: 0 }),
  y: number("Fila, desde 0.", { type: "integer", minimum: 0 }),
};
const gridColumns = (props: Props) => Math.round(clamp(props.columns, 1, 24, 12));
function layoutOf(grid: RenderPart): GridItem[] {
  const columns = gridColumns(grid.props);
  let [x, y, tall] = [0, 0, 0];
  const placed = grid.items.map(({ id, props }) => {
    const w = Math.min(columns, Math.max(1, finite(props.w) ?? 4));
    const high = Math.max(1, finite(props.h) ?? 3);
    if (x + w > columns) [x, y, tall] = [0, y + tall, 0];
    const at = { id, x: finite(props.x) ?? x, y: finite(props.y) ?? y, w, h: high };
    x += w;
    tall = Math.max(tall, high);
    return at;
  });
  return normalizeLayout(placed, columns);
}
/** Una pieza de la rejilla con su cabecera. `own`, lo que cambia en un Widget. */
function gridItem(ctx: RenderContext, own: { class?: string; actions: VNode[]; body: VNode[] }) {
  const { props, parent, slot, has, id, lang } = ctx;
  const grid = parent?.type === "DashboardGrid" ? parent : undefined;
  const at = grid && layoutOf(grid).find((item) => item.id === id);
  const labels = localize("dashboardGrid", GRID_LABELS, lang);
  const title = s(props.title) ?? "";
  const editable = grid?.props.editable === true;
  const bare = props.bare === true;
  const surface = props.surface === "solid" ? "z-solid" : "z-liquid";
  const handle = editable
    ? h(
        "button",
        {
          type: "button",
          class: "z-dashboard-grid__handle",
          "aria-label": fill(labels.handle, { name: title }),
          "aria-describedby": `${grid.id}-hint`,
          "aria-pressed": "false",
        },
        zicon("arrows-pointing-out", 14),
        h(
          "span",
          { class: "z-dashboard-grid__hint", "aria-hidden": "true" },
          h("span", { class: "z-dashboard-grid__hint-rest" }, labels.hint),
          h("span", { class: "z-dashboard-grid__hint-grabbed" }, labels.hintGrabbed),
        ),
      )
    : null;
  return h(
    "section",
    {
      class: ["z-dashboard-grid__item", bare ? "" : surface, own.class].filter(Boolean).join(" "),
      "data-id": id,
      "data-name": title,
      "data-x": at?.x,
      "data-y": at?.y,
      "data-w": at?.w,
      "data-h": at?.h,
      "data-bare": bare ? "" : undefined,
      "aria-labelledby": bare ? undefined : `${id}-title`,
      "aria-label": bare ? title : undefined,
      ...(at ? { s: { "--z-x": at.x, "--z-y": at.y, "--z-w": at.w, "--z-h": at.h } } : {}),
    },
    bare
      ? handle && h("div", { class: "z-dashboard-grid__float" }, handle)
      : h(
          "header",
          { class: "z-dashboard-grid__head" },
          h(
            "div",
            { class: "z-dashboard-grid__titles" },
            h("h2", { class: "z-dashboard-grid__title", id: `${id}-title` }, title),
            has("description") ? h("p", { class: "z-dashboard-grid__description" }, ...slot("description")) : null,
          ),
          own.actions.length ? h("div", { class: "z-dashboard-grid__actions" }, ...own.actions) : null,
          handle,
        ),
    h("div", { class: "z-dashboard-grid__body" }, ...own.body),
    editable ? h("span", { class: "z-dashboard-grid__resize", "aria-hidden": "true" }) : null,
  );
}

export const DASHBOARD_BLOCKS: BlockSpec[] = [
  {
    type: "DashboardGrid",
    package: "zui",
    icon: "squares-2x2",
    categories: BLOCK,
    layout: true,
    wasPreset: true,
    // El componente recibe la colocación aparte; en la página la lleva cada pieza.
    markup: true,
    children: { types: ["DashboardGridItem", "Widget"] },
    props: {
      label: true,
      columns: { type: "integer", minimum: 1, maximum: 24 },
      rowHeight: { minimum: 24 },
      editable: { description: "Quien la ve puede mover y cambiar de tamaño las piezas." },
    },
    a11y: [{ rule: "name", props: ["label"], message: "un panel necesita nombre" }],
    render: (ctx) => {
      const { props, children, id, lang } = ctx;
      const columns = gridColumns(props);
      const editable = props.editable === true;
      const order = new Map(sortLayout(layoutOf(ctx)).map((item, i) => [item.id, i]));
      const sorted = children
        .map((child, i) => ({ child, at: order.get(ctx.items[i]?.id ?? "") ?? i }))
        .sort((a, b) => a.at - b.at)
        .map(({ child }) => child);
      return h(
        "div",
        {
          role: "region",
          "aria-label": s(props.label),
          class: "z-dashboard-grid",
          "data-editable": editable ? "" : undefined,
          "data-cols": String(columns),
          s: { "--z-grid-cols": columns, "--z-grid-row": `${clamp(props.rowHeight, 24, 1000, 88)}px` },
        },
        h("div", { class: "z-dashboard-grid__canvas" }, ...sorted),
        editable ? h("span", { id: `${id}-hint`, class: "z-sr-only" }, localize("dashboardGrid", GRID_LABELS, lang).instructions) : null,
      );
    },
    presets: [
      example(
        "dos-filas",
        "Dos filas",
        el("DashboardGrid", { label: "Overview" }, [
          el("DashboardGridItem", { title: "Revenue", w: 8 }, "Chart", { description: "Last 30 days" }),
          el("DashboardGridItem", { title: "Uptime" }, "Tracker"),
          el("DashboardGridItem", { title: "Top sources", w: 6 }, "BarList"),
          el("DashboardGridItem", { title: "Activity", w: 6 }, "Feed"),
        ]),
      ),
    ],
  },
  {
    type: "DashboardGridItem",
    package: "zui",
    icon: "window",
    categories: BLOCK,
    layout: true,
    parents: ["DashboardGrid"],
    markup: true,
    children: FLOW,
    slots: { description: PHRASING, actions: ACTIONS },
    required: ["title"],
    props: {
      title: text("Título."),
      ...PLACE,
      surface: enumOf(["glass", "solid"], "glass", "De cristal u opaca."),
      bare: bool(false, "Sin marco ni cabecera: solo el contenido."),
    },
    a11y: [{ rule: "name", props: ["title"], message: "una pieza del panel necesita título" }],
    render: (ctx) => gridItem(ctx, { actions: ctx.slot("actions"), body: ctx.children }),
    presets: [example("pieza", "Pieza", el("DashboardGridItem", { title: "Overview" }, "Content"))],
  },
  {
    type: "Widget",
    package: "zui",
    icon: "window",
    categories: BLOCK,
    layout: true,
    wasPreset: true,
    markup: true,
    children: FLOW,
    slots: { description: PHRASING, actions: ACTIONS, message: PHRASING },
    required: ["title"],
    props: {
      title: true,
      menu: MENU_ITEMS,
      menuLabel: text("Nombre del botón del menú. `{title}`, el del widget.", "{title} options"),
      status: true,
      surface: true,
      ...PLACE,
    },
    a11y: [{ rule: "name", props: ["title"], message: "un widget necesita título" }],
    render: (ctx) => {
      const { props, slot, has, children, id } = ctx;
      const status = oneOf(props.status, ["ready", "loading", "empty", "error"], "ready") as "ready" | "loading" | "empty" | "error";
      const label = fill(s(props.menuLabel) ?? "{title} options", { title: s(props.title) ?? "" });
      const menu = rows(props.menu);
      const note = (glyph: string, fallback: string) =>
        h(
          "div",
          { class: "z-widget__state", "data-status": status, role: status === "error" ? "alert" : undefined },
          zicon(glyph, 20),
          h("p", { class: "z-widget__message" }, ...(has("message") ? slot("message") : [fallback])),
        );
      const state = {
        ready: () => children,
        loading: () => [
          h(
            "div",
            { class: "z-widget__state", "data-status": "loading" },
            h("span", { class: "z-spinner", "data-size": "sm", "data-tone": "accent", role: "status", "aria-label": "Loading" }),
          ),
        ],
        empty: () => [note("inbox", "No data yet")],
        error: () => [note("exclamation-triangle", "Couldn't load this widget")],
      }[status];
      return gridItem(ctx, {
        class: "z-widget",
        actions: [
          ...slot("actions"),
          ...(menu.length
            ? [
                h(
                  "button",
                  {
                    type: "button",
                    class: "z-btn z-btn--icon z-btn--ghost",
                    "data-size": "sm",
                    "aria-label": label,
                    title: label,
                    "aria-haspopup": "menu",
                    "aria-expanded": "false",
                    "data-z-open": `#${id}-menu`,
                    "data-z-placement": "bottom-end",
                  },
                  zicon("ellipsis-horizontal", 16),
                ),
                popover(`${id}-menu`, label, "md", ...menuEntries(menu)),
              ]
            : []),
        ],
        body: [
          h("div", { class: "z-widget__body", "data-status": status, "aria-busy": status === "loading" ? "true" : undefined }, ...state()),
        ],
      });
    },
    presets: [
      example(
        "con-un-dato",
        "Con un dato",
        el(
          "Widget",
          {
            title: "Revenue",
            menu: [
              { label: "Refresh", icon: "arrow-path" },
              { label: "Remove", icon: "trash", danger: true },
            ],
          },
          [el("StatTile", {}, undefined, { label: "Revenue", value: "$48.2k" })],
          { description: "Last 30 days" },
        ),
      ),
    ],
  },
  {
    type: "MetricCard",
    package: "zui",
    icon: "presentation-chart-line",
    categories: BLOCK,
    wasPreset: true,
    required: ["label"],
    slots: { hint: PHRASING, actions: ACTIONS },
    props: {
      label: true,
      value: {
        anyOf: [{ type: "number" }, { type: "string" }],
        "x-control": "text",
        description: "El valor: un número, que se escribe con su formato, o un texto.",
      },
      format: FORMAT,
      icon: true,
      previous: true,
      delta: { description: "Variación ya calculada: 0.12 es un 12 %." },
      positive: true,
      period: true,
      trend: NUMBERS("Valores de la tendencia, del más antiguo al último."),
      trendType: true,
      color: { type: "integer", minimum: 1, maximum: 8 },
      target: true,
      elapsed: { minimum: 0, maximum: 1 },
      state: true,
      href: true,
      variant: true,
      size: true,
      locale: LOCALE,
    },
    a11y: [{ rule: "name", props: ["label"], message: "una métrica necesita decir qué mide" }],
    render: ({ props, slot, has, lang }) =>
      withLocale(lang, () => {
        const l = localize("metricCard", METRIC_CARD_LABELS);
        const locale = localeFor(props, lang);
        const label = s(props.label) ?? "";
        const value = finite(props.value);
        const format = formatOf(props.format);
        const state = oneOf(props.state, ["ready", "loading", "empty", "error"], "ready");
        const ready = state === "ready";
        const variant = oneOf(props.variant, ["glass", "soft", "solid", "plain"], "glass");
        const positive = props.positive === "down" ? "down" : "up";
        const change = { value, previous: finite(props.previous), delta: finite(props.delta), positive } as const;
        const d = deltaOf(change);
        const period = s(props.period);
        const href = safeUrl(props.href);
        const trend = series(props.trend);
        const target = finite(props.target);
        const small = props.size === "sm";
        const main =
          state === "loading"
            ? h(
                "div",
                { class: "z-metric__main", "aria-hidden": "true" },
                bone("z-metric__bone", "text", { width: "52%", height: "30px" }),
                bone("z-metric__bone", "text", { width: "36%", height: "14px" }),
              )
            : ready
              ? h(
                  "div",
                  { class: "z-metric__main" },
                  h("data", { class: "z-metric__value", value }, formatValue(value ?? s(props.value), locale, format)),
                  d
                    ? h(
                        "span",
                        { class: "z-metric__delta" },
                        deltaTree({ ...change, period, locale, size: small ? "sm" : "md" }),
                        period ? h("span", { class: "z-metric__period", "aria-hidden": "true" }, fill(l.versus, { period })) : null,
                      )
                    : null,
                )
              : h(
                  "p",
                  { class: "z-metric__message", "data-tone": state === "error" ? "danger" : undefined },
                  zicon(state === "error" ? "exclamation-triangle" : "chart-bar", 14),
                  state === "error" ? l.error : l.empty,
                );
        const goal =
          ready && target !== undefined && value !== undefined
            ? progressGoalTree({ size: "sm", label: l.target, value, target, elapsed: finite(props.elapsed), valueFormat: format, locale })
            : null;
        return h(
          "article",
          {
            class: variant === "glass" ? "z-metric z-liquid" : "z-metric",
            "aria-label": label,
            "aria-busy": state === "loading" ? "true" : undefined,
            "data-variant": variant,
            "data-state": state,
            "data-size": small ? "sm" : undefined,
            "data-sentiment": ready && d ? d.sentiment : undefined,
            "data-interactive": href ? "" : undefined,
          },
          h(
            "header",
            { class: "z-metric__head" },
            s(props.icon) ? h("span", { class: "z-metric__icon", "aria-hidden": "true" }, zicon(props.icon, 16)) : null,
            href ? h("a", { class: "z-metric__label z-metric__link", href }, label) : h("span", { class: "z-metric__label" }, label),
            has("actions") ? h("span", { class: "z-metric__actions" }, ...slot("actions")) : null,
          ),
          main,
          ready && trend.length
            ? spark("z-metric__trend", {
                type: oneOf(props.trendType, ["area", "line", "bar"], "area") as "area",
                values: trend,
                color: finite(props.color),
                label,
                locale,
                valueFormat: format,
              })
            : null,
          goal && { ...goal, a: { ...goal.a, class: `${goal.a?.class} z-metric__goal` } },
          ready && has("hint") ? h("p", { class: "z-metric__hint" }, ...slot("hint")) : null,
          state === "loading" ? bone("z-metric__bone", "rounded", { height: "36px" }) : null,
        );
      }),
  },
  {
    type: "MetricGroup",
    package: "zui",
    icon: "squares-2x2",
    categories: BLOCK,
    layout: true,
    wasPreset: true,
    children: { accepts: ["flow"] },
    props: { label: true, variant: true, columns: true },
    a11y: [{ rule: "name", props: ["label"], message: "un grupo de métricas necesita nombre" }],
    render: ({ props, children }) => {
      const split = props.variant === "split";
      return h(
        "section",
        {
          "aria-label": s(props.label),
          class: split ? "z-metric-group" : "z-metric-group z-liquid",
          "data-variant": split ? "split" : "glass",
          "data-columns": LEVELS.includes(Number(props.columns)) ? String(props.columns) : undefined,
        },
        ...children,
      );
    },
  },
  {
    type: "BalanceCard",
    package: "zui",
    icon: "wallet",
    categories: BLOCK,
    wasPreset: true,
    required: ["label", "value", "currency"],
    slots: { header: PHRASING_STATIC, deltaText: PHRASING },
    props: {
      label: true,
      value: true,
      currency: CURRENCY,
      delta: { description: "Variación: 0.08 es un 8 %." },
      trend: NUMBERS("Valores de la tendencia, del más antiguo al último."),
      actions: listOf(
        { id: ID, label: text("Texto."), icon: icon("Icono."), href: link("Destino. Sin él, un botón.") },
        ["label", "icon"],
        "Acciones rápidas.",
      ),
      headingLevel: enumOf([2, 3, 4], 2, "Nivel del título."),
      locale: LOCALE,
    },
    toProps: (props) => ({ ...props, actions: rows(props.actions).map((action, i) => ({ id: `action-${i}`, ...action })) }),
    render: ({ props, slot, has, lang }) => {
      const label = s(props.label) ?? "";
      const value = finite(props.value) ?? 0;
      const delta = finite(props.delta);
      const locale = localeFor(props, lang);
      const parts = moneyFormat({ currency: (s(props.currency) ?? "EUR").toUpperCase(), locale }).formatToParts(value);
      const cut = parts.findIndex((part) => part.type === "decimal");
      const join = (list: Intl.NumberFormatPart[]) => list.map((part) => part.value).join("");
      const trend = series(props.trend);
      const actions = rows(props.actions);
      return h(
        "article",
        { class: "z-balance-card", "aria-label": label },
        has("header") ? h("div", { class: "z-balance-card__header" }, ...slot("header")) : null,
        h(`h${oneOf(props.headingLevel, [2, 3, 4], 2)}`, { class: "z-balance-card__label" }, label),
        h(
          "data",
          { class: "z-balance-card__value", value },
          join(cut < 0 ? parts : parts.slice(0, cut)),
          cut < 0 ? null : h("span", { class: "z-balance-card__fraction" }, join(parts.slice(cut))),
        ),
        delta !== undefined || has("deltaText")
          ? h(
              "p",
              { class: "z-balance-card__delta" },
              delta === undefined
                ? null
                : h(
                    "span",
                    { class: "z-balance-card__chip" },
                    zicon(delta < 0 ? "arrow-down-left" : "arrow-up-right", 12),
                    formatValue(delta, locale, { style: "percent", maximumFractionDigits: 2, signDisplay: "exceptZero" }),
                  ),
              ...slot("deltaText"),
            )
          : null,
        trend.length ? spark("z-balance-card__trend", { type: "area", values: trend, label, locale }) : null,
        actions.length
          ? h(
              "ul",
              { class: "z-balance-card__actions" },
              ...actions.map((action) => {
                const href = safeUrl(action.href);
                return h(
                  "li",
                  {},
                  h(
                    href ? "a" : "button",
                    { type: href ? undefined : "button", class: "z-balance-card__action", href },
                    h("span", { class: "z-balance-card__action-icon", "aria-hidden": "true" }, zicon(s(action.icon) ?? "plus", 18)),
                    s(action.label),
                  ),
                );
              }),
            )
          : null,
      );
    },
  },
  {
    type: "PaymentCard",
    package: "zui",
    icon: "credit-card",
    categories: BLOCK,
    wasPreset: true,
    required: ["last4"],
    slots: { issuer: PHRASING_STATIC, network: PHRASING_STATIC },
    props: {
      last4: { pattern: "^\\d{4}$", description: "Las cuatro últimas cifras: nunca el número entero." },
      holder: true,
      expires: true,
      contactless: true,
      tone: true,
      labels: shape(
        {
          card: text("Nombre de la tarjeta. `{last4}`, las últimas cifras."),
          holder: text("Sobre el titular."),
          expires: text("Sobre la caducidad."),
        },
        [],
        "Textos propios de la tarjeta.",
      ),
    },
    render: ({ props, slot, has }) => {
      const l = {
        card: "Card ending in {last4}",
        holder: "Card holder",
        expires: "Expires",
        ...(record(props.labels) as Record<string, string>),
      };
      const digits = (s(props.last4) ?? "").replace(/\D/g, "").slice(-4);
      const field = (caption: string, value: JsonValue | undefined) =>
        s(value) ? h("span", { class: "z-payment-card__field" }, h("span", { class: "z-payment-card__caption" }, caption), s(value)) : null;
      return h(
        "article",
        {
          "aria-label": l.card.replace("{last4}", digits),
          class: "z-card z-payment-card",
          "data-variant": "elevated",
          "data-surface": "metal",
          "data-tone": oneOf(props.tone, TONES, "accent"),
          "data-grain": "true",
          "data-padding": "lg",
        },
        h(
          "div",
          { class: "z-payment-card__top" },
          h("span", { class: "z-payment-card__issuer" }, ...slot("issuer")),
          props.contactless === false
            ? null
            : h("span", { class: "z-payment-card__contactless", "aria-hidden": "true" }, zicon("wifi", 20)),
        ),
        h("span", { class: "z-payment-card__chip", "aria-hidden": "true" }),
        h(
          "p",
          { class: "z-payment-card__number" },
          h("span", { "aria-hidden": "true" }, "•••• •••• •••• "),
          h("span", { class: "z-sr-only" }, l.card.replace("{last4}", "")),
          digits,
        ),
        h(
          "div",
          { class: "z-payment-card__bottom" },
          field(l.holder, props.holder),
          field(l.expires, props.expires),
          has("network") ? h("span", { class: "z-payment-card__network" }, ...slot("network")) : null,
        ),
      );
    },
  },
  {
    type: "Leaderboard",
    package: "zui",
    icon: "trophy",
    categories: BLOCK,
    wasPreset: true,
    required: ["label", "entries"],
    props: {
      label: true,
      entries: listOf(
        {
          id: text("Identificador, para destacarla."),
          name: text("Quién."),
          secondary: text("Bajo el nombre."),
          avatar: { ...IMAGE, description: "Foto. Sin ella, las iniciales." },
          value: number("Su valor."),
          previous: number("El del periodo anterior, para la variación."),
          href: link("Destino del nombre."),
        },
        ["name", "value"],
        "Quién compite. El orden lo pone el valor.",
      ),
      positive: true,
      limit: { type: "integer", minimum: 1 },
      highlight: true,
      valueFormat: FORMAT,
      rankLabel: true,
      locale: LOCALE,
    },
    a11y: [{ rule: "name", props: ["label"], message: "una clasificación necesita nombre" }],
    toProps: (props) => ({ ...props, entries: rows(props.entries).map((entry, i) => ({ id: `entry-${i}`, ...entry })) }),
    render: ({ props, lang }) =>
      withLocale(lang, () => {
        const locale = localeFor(props, lang);
        const down = props.positive === "down";
        const positive = down ? "down" : "up";
        const list = rows(props.entries).map((entry) => ({ ...entry, value: finite(entry.value) ?? 0 }) as Props & { value: number });
        const sorted = list.sort((a, b) => (down ? a.value - b.value : b.value - a.value)).slice(0, finite(props.limit) ?? list.length);
        const ranks = competitionRanks(sorted.map((entry) => entry.value));
        const bars = barFractions(sorted.map((entry) => entry.value));
        return h(
          "ol",
          { class: "z-leaderboard", "aria-label": s(props.label) },
          ...sorted.map((entry, i) => {
            const rank = ranks[i] ?? i + 1;
            const on = Boolean(s(entry.id)) && entry.id === props.highlight;
            const href = safeUrl(entry.href);
            const previous = finite(entry.previous);
            const name = s(entry.name) ?? "";
            return h(
              "li",
              {
                class: "z-leaderboard__row",
                "data-rank": rank <= 3 ? String(rank) : undefined,
                "data-current": on ? "" : undefined,
                "aria-current": flag(on),
                s: { "--z-bar": Math.round((bars[i] ?? 0) * 1000) / 1000 },
              },
              h(
                "span",
                { class: "z-leaderboard__rank" },
                h("span", { class: "z-sr-only" }, (s(props.rankLabel) ?? "Rank {rank}").replace("{rank}", String(rank))),
                h("span", { "aria-hidden": "true" }, String(rank)),
              ),
              avatar({ size: "sm", name, src: entry.avatar ?? null, alt: "" }),
              h(
                "span",
                { class: "z-leaderboard__who" },
                href ? h("a", { class: "z-leaderboard__name", href }, name) : h("span", { class: "z-leaderboard__name" }, name),
                s(entry.secondary) ? h("span", { class: "z-leaderboard__secondary" }, s(entry.secondary)) : null,
              ),
              h(
                "span",
                { class: "z-leaderboard__value" },
                h("span", { class: "z-leaderboard__number" }, formatValue(entry.value, locale, formatOf(props.valueFormat))),
                h("span", { class: "z-leaderboard__bar", "aria-hidden": "true" }),
              ),
              previous === undefined
                ? h("span", { class: "z-leaderboard__delta-gap", "aria-hidden": "true" })
                : deltaTree({ size: "sm", variant: "plain", value: entry.value, previous, positive, locale }),
            );
          }),
        );
      }),
  },
  {
    type: "ActivityFeed",
    package: "zui",
    icon: "bell",
    categories: BLOCK,
    wasPreset: true,
    required: ["items"],
    props: {
      label: true,
      items: listOf(
        {
          id: ID,
          actor: shape({ name: text("Nombre."), avatar: { ...IMAGE, description: "Foto. Sin ella, las iniciales." } }, ["name"], "Quién."),
          verb: text("Qué hizo: «cerró»."),
          object: text("Sobre qué: «la incidencia 42»."),
          href: link("Destino de lo anterior."),
          at: text("Cuándo: 2026-11-22T13:10:00Z."),
          icon: icon("Icono en vez de la foto."),
          tone: enumOf(ACTIVITY_TONES, "neutral", "Color del icono."),
          detail: text("Algo más, debajo."),
        },
        ["actor", "verb", "at"],
        "Lo que ha pasado. Se ordena por fecha.",
      ),
      groupBy: true,
      headingLevel: enumOf(LEVELS, 3, "Nivel del título de cada día."),
      timeZone: true,
      now: text("Momento con el que se comparan las fechas. Sin él, el de la publicación."),
      locale: LOCALE,
    },
    a11y: [{ rule: "name", props: ["label"], message: "la actividad necesita nombre" }],
    toProps: (props) => ({ ...props, items: rows(props.items).map((item, i) => ({ id: `item-${i}`, ...item })) }),
    render: ({ props, lang }) => {
      const l = localize("activityFeed", ACTIVITY_LABELS, lang);
      const locale = localeFor(props, lang);
      const now = toInstant(s(props.now) ?? null) ?? Date.now();
      const items = rows(props.items).map((item) => ({ ...item, at: s(item.at) ?? "" }) as Props & { at: string });
      const byDay = props.groupBy !== "none";
      const groups = byDay ? groupByDay(items, now, s(props.timeZone), locale, l) : [{ key: "all", label: "", items }];
      const entry = (item: Props & { at: string }) => {
        const actor = record(item.actor);
        const href = safeUrl(item.href);
        const object = s(item.object);
        return h(
          "li",
          { class: "z-activity__item", "data-tone": s(item.icon) ? oneOf(item.tone, ACTIVITY_TONES, "neutral") : undefined },
          h(
            "span",
            { class: "z-activity__marker" },
            s(item.icon)
              ? h("span", { class: "z-activity__icon", "aria-hidden": "true" }, zicon(item.icon, 14))
              : avatar({ size: "sm", name: actor.name ?? "", src: actor.avatar ?? null, alt: "" }),
          ),
          h(
            "div",
            { class: "z-activity__body" },
            h(
              "p",
              { class: "z-activity__text" },
              h("span", { class: "z-activity__actor" }, s(actor.name)),
              " ",
              h("span", { class: "z-activity__verb" }, s(item.verb)),
              object ? " " : null,
              object ? h(href ? "a" : "span", { class: "z-activity__object", href }, object) : null,
            ),
            s(item.detail) ? h("div", { class: "z-activity__detail" }, s(item.detail)) : null,
          ),
          h("time", { class: "z-activity__time", datetime: isoOf(item.at) }, relativeText(item.at, now, locale)),
        );
      };
      return h(
        "section",
        { class: "z-activity", "aria-label": s(props.label) },
        items.length ? null : h("p", { class: "z-activity__empty" }, l.empty),
        ...groups.map((group) => {
          const list = h("ol", { class: "z-activity__list" }, ...group.items.map(entry));
          return byDay && group.label
            ? h(
                "section",
                { class: "z-activity__group", "aria-label": group.label },
                h(`h${oneOf(props.headingLevel, LEVELS, 3)}`, { class: "z-activity__day" }, group.label),
                list,
              )
            : list;
        }),
      );
    },
  },
];
