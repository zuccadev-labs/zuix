// Contenido que no es texto corrido: código, cifras y fechas con formato, texto resaltado, datos en árbol, cintas, zonas
// que se desplazan y relojes. Y la tabla que compara planes.

import { DURATION_UNITS, formatDuration, toISODuration, toMs } from "../../core/duration";
import { formatByte, formatDate, formatNumber, highlightParts } from "../../core/format";
import { formatMoney } from "../../core/money";
import { toInstant } from "../../core/relative";
import { isoDuration, parseDuration, spokenDuration, timerText } from "../../core/stopwatch";
import { type VEl, type VNode, h } from "../../core/vnode";
import type { BlockSpec } from "../render";
import { oneOf, safeUrl, withAttrs } from "../render";
import type { JsonSchema } from "../types";
import { TABLE_PROPS, tableFrame } from "./data";
import { FORMAT, LINES, LOCALE, clamp, finite, formatOf, localeFor, number, shape } from "./pieces";
import { BLOCK, FLOW, INLINE, bool, el, example, flag, jsonScript, link, listOf, record, rows, s, text, zicon } from "./shared";

const WIDTHS = ["short", "long", "narrow"];
const STYLES = ["full", "long", "medium", "short"];
/** Un valor de una lista o nada: un atributo que el componente deja sin poner. */
const choice = (values: readonly string[], description: string): JsonSchema => ({
  type: "string",
  enum: [...values],
  "x-control": "select",
  description,
});
const DATE_FORMAT = shape(
  {
    dateStyle: choice(STYLES, "Cuánto se dice de la fecha."),
    timeStyle: choice(STYLES, "Cuánto se dice de la hora. Sin él, no sale."),
    timeZone: text("Zona horaria (Europe/Madrid…)."),
  },
  [],
  "Formato de la fecha.",
);
const DURATION: JsonSchema = { type: ["number", "string"], "x-control": "text" };
const CSS_SIZE = /^\d+(\.\d+)?(px|rem|em|ch|%|vw|vh|dvh)$/;
const cssSize = (v: unknown) => (CSS_SIZE.test(s(v) ?? "") ? String(v) : undefined);
const MEASURE = (description: string): JsonSchema => ({ type: "string", pattern: CSS_SIZE.source, "x-control": "text", description });
const on = (v: boolean) => (v ? "" : undefined);

export const CONTENT_BLOCKS: BlockSpec[] = [
  {
    type: "CodeBlock",
    package: "zui",
    icon: "code-bracket",
    categories: BLOCK,
    wasPreset: true,
    required: ["code"],
    props: {
      code: text("El código, tal cual."),
      title: text("Nombre del archivo o título."),
      language: true,
      wrap: true,
      maxHeight: MEASURE("Alto máximo; a partir de ahí se desplaza."),
      hideCopy: bool(false, "Quita el botón de copiar. En una página sin React ese botón lo conecta tu código."),
      copyLabel: true,
      copiedLabel: true,
      label: true,
    },
    render: ({ props }) => {
      const title = s(props.title);
      const language = s(props.language);
      const head = Boolean(title || language);
      const maxHeight = cssSize(props.maxHeight);
      const copy =
        props.hideCopy === true
          ? null
          : h(
              "button",
              { type: "button", class: "z-code__copy" },
              zicon("copy", 14),
              h("span", { "aria-live": "polite" }, s(props.copyLabel) ?? "Copy"),
            );
      return h(
        "div",
        { class: "z-code", "data-language": language, "data-wrap": flag(props.wrap), "data-header": flag(head) },
        head
          ? h(
              "div",
              { class: "z-code__header" },
              h("span", { class: "z-code__title" }, title ?? language),
              title && language ? h("span", { class: "z-code__language" }, language) : null,
              copy,
            )
          : copy,
        h(
          "pre",
          {
            class: "z-code__pre",
            tabindex: "0",
            role: "region",
            "aria-label": s(props.label) ?? "Code",
            ...(maxHeight ? { s: { "max-height": maxHeight } } : {}),
          },
          h("code", {}, s(props.code) ?? ""),
        ),
      );
    },
  },
  {
    type: "FormatNumber",
    package: "zui",
    icon: "calculator",
    categories: INLINE,
    wasPreset: true,
    required: ["value"],
    props: { value: number("La cifra."), locale: LOCALE, options: FORMAT },
    toProps: (props) => ({ ...props, value: finite(props.value) ?? 0 }),
    render: ({ props, lang }) => {
      const options = formatOf(props.options);
      const value = finite(props.value) ?? 0;
      return h(
        "data",
        {
          class: "z-format",
          value: String(value),
          "data-format": "number",
          "data-locale": s(props.locale),
          "data-options": options ? JSON.stringify(options) : undefined,
        },
        formatNumber(value, localeFor(props, lang), options),
      );
    },
    presets: [
      example("compacto", "Compacto", el("FormatNumber", { value: 1284000, options: { notation: "compact", maximumFractionDigits: 1 } })),
      example("moneda", "Moneda", el("FormatNumber", { value: 1299.5, options: { style: "currency", currency: "EUR" } })),
    ],
  },
  {
    type: "FormatByte",
    package: "zui",
    icon: "server",
    categories: INLINE,
    wasPreset: true,
    required: ["value"],
    props: {
      value: number("Bytes."),
      locale: LOCALE,
      system: true,
      unitDisplay: true,
      maximumFractionDigits: { type: "integer", minimum: 0, maximum: 20 },
    },
    toProps: (props) => ({ ...props, value: finite(props.value) ?? 0 }),
    render: ({ props, lang }) => {
      const system = oneOf(props.system, ["decimal", "binary"], "decimal") as "decimal";
      const unitDisplay = oneOf(props.unitDisplay, WIDTHS, "short") as "short";
      const maximumFractionDigits = Math.round(clamp(props.maximumFractionDigits, 0, 20, 1));
      const value = finite(props.value) ?? 0;
      return h(
        "data",
        {
          class: "z-format",
          value: String(value),
          "data-format": "byte",
          "data-locale": s(props.locale),
          "data-system": system,
          "data-unit-display": unitDisplay,
          "data-fraction": String(maximumFractionDigits),
        },
        formatByte(value, localeFor(props, lang), { system, unitDisplay, maximumFractionDigits }),
      );
    },
    presets: [example("tamano", "Tamaño de un archivo", el("FormatByte", { value: 1500000 }))],
  },
  {
    type: "FormatDate",
    package: "zui",
    icon: "calendar",
    categories: INLINE,
    wasPreset: true,
    required: ["value"],
    props: {
      value: { type: "string", "x-control": "text", description: "Fecha (2026-11-20) o instante con su zona (2026-11-20T09:30:00Z)." },
      locale: LOCALE,
      options: DATE_FORMAT,
    },
    render: ({ props, lang }) => {
      const options = Object.keys(record(props.options)).length ? (record(props.options) as Intl.DateTimeFormatOptions) : undefined;
      const { text: said, datetime } = formatDate(s(props.value) ?? "", localeFor(props, lang), options);
      return h(
        "time",
        {
          class: "z-format",
          datetime,
          "data-format": "date",
          "data-locale": s(props.locale),
          "data-options": options ? JSON.stringify(options) : undefined,
        },
        said,
      );
    },
  },
  {
    type: "FormatDuration",
    package: "zui",
    icon: "clock",
    categories: INLINE,
    wasPreset: true,
    required: ["value"],
    props: {
      value: { ...DURATION, description: "PT1H30M, 1:30:00 o milisegundos." },
      format: true,
      largestUnit: choice(DURATION_UNITS, "Unidad más grande."),
      smallestUnit: choice(DURATION_UNITS, "Unidad más pequeña."),
      locale: LOCALE,
    },
    render: ({ props, lang }) => {
      const raw = s(props.value);
      const ms = toMs(raw && /^\d+$/.test(raw) ? Number(raw) : (raw ?? finite(props.value)));
      const unit = (v: unknown) => DURATION_UNITS.find((u) => u === v);
      const style = oneOf(props.format, ["long", "short", "narrow", "digital"], "short") as "short";
      const largestUnit = unit(props.largestUnit);
      const smallestUnit = unit(props.smallestUnit);
      return h(
        "time",
        {
          class: "z-format",
          datetime: toISODuration(ms),
          "data-format": "duration",
          "data-style": style,
          "data-locale": s(props.locale),
          "data-largest-unit": largestUnit,
          "data-smallest-unit": smallestUnit,
        },
        formatDuration(ms, { style, largestUnit, smallestUnit, locale: localeFor(props, lang) }),
      );
    },
  },
  {
    type: "RelativeTime",
    package: "zui",
    icon: "clock",
    categories: INLINE,
    wasPreset: true,
    required: ["value"],
    props: {
      value: { type: "string", "x-control": "text", description: "Instante con su zona (2026-11-19T09:30:00Z)." },
      locale: LOCALE,
      format: true,
      numeric: true,
      minUnit: true,
    },
    render: ({ props, lang }) => {
      const at = toInstant(s(props.value) ?? null);
      const locale = localeFor(props, lang);
      const numeric = oneOf(props.numeric, ["auto", "always"], "auto");
      const format = oneOf(props.format, ["long", "short", "narrow"], "long");
      return h(
        "time",
        {
          class: "z-relative-time",
          datetime: at === null ? undefined : new Date(at).toISOString(),
          "data-locale": locale,
          "data-format": format === "long" ? undefined : format,
          "data-numeric": numeric === "auto" ? undefined : numeric,
          "data-min-unit": s(props.minUnit),
        },
        // La fecha, hasta que zui/dom pone «hace 3 minutos»: aquí no se sabe cuándo se leerá la página.
        at === null ? "" : formatDate(at, locale, { dateStyle: "medium", timeZone: "UTC" }).text,
      );
    },
  },
  {
    type: "Highlight",
    package: "zui",
    icon: "magnifying-glass",
    categories: INLINE,
    wasPreset: true,
    required: ["text", "query"],
    props: {
      text: text("El texto entero."),
      query: { anyOf: [{ type: "string" }, LINES("")], "x-control": "text", description: "Lo que se marca: una palabra o una lista." },
      ignoreCase: true,
      ignoreAccents: true,
      wholeWord: true,
      variant: true,
    },
    render: ({ props }) => {
      const query = Array.isArray(props.query) ? props.query.filter((q): q is string => typeof q === "string") : (s(props.query) ?? "");
      const ignoreCase = props.ignoreCase !== false;
      const ignoreAccents = props.ignoreAccents === true;
      const wholeWord = props.wholeWord === true;
      return h(
        "span",
        {
          class: "z-highlight",
          "data-variant": oneOf(props.variant, ["fill", "underline"], "fill"),
          "data-query": typeof query === "string" ? query : query.join("\n"),
          "data-ignore-case": ignoreCase ? undefined : "false",
          "data-ignore-accents": on(ignoreAccents),
          "data-whole-word": on(wholeWord),
        },
        ...highlightParts(s(props.text) ?? "", query, { ignoreCase, ignoreAccents, wholeWord }).map((p) =>
          p.match ? h("mark", { class: "z-highlight__mark" }, p.text) : p.text,
        ),
      );
    },
  },
  {
    type: "JsonTree",
    package: "zui",
    icon: "code-bracket",
    categories: BLOCK,
    wasPreset: true,
    required: ["value"],
    props: {
      value: { "x-control": "json", description: "Los datos que se enseñan." },
      label: true,
      defaultExpandDepth: { type: "integer", minimum: 0, maximum: 20 },
      maxStringLength: { type: "integer", minimum: 1 },
      rootName: true,
      copyPath: true,
      copiedLabel: true,
    },
    render: ({ props }) =>
      h(
        "div",
        {
          class: "z-jsontree",
          "data-label": s(props.label),
          "data-expand-depth": finite(props.defaultExpandDepth)?.toString(),
          "data-max-string-length": finite(props.maxStringLength)?.toString(),
          "data-root-name": s(props.rootName),
          "data-copy-path": on(props.copyPath === true),
          "data-copied-label": s(props.copiedLabel),
        },
        jsonScript("data-value", props.value ?? null),
      ),
    presets: [
      example(
        "respuesta",
        "Datos de una respuesta",
        el("JsonTree", {
          label: "Response",
          defaultExpandDepth: 2,
          copyPath: true,
          value: { id: 42, name: "Atlas", active: true, owner: null, tags: ["design", "tokens"], stats: { views: 1204, ratio: 0.82 } },
        }),
      ),
    ],
  },
  {
    type: "Marquee",
    package: "zui",
    icon: "arrows-right-left",
    categories: BLOCK,
    layout: true,
    wasPreset: true,
    required: ["label"],
    // Las copias de la cinta repiten lo que llevan dentro: nada que se pueda enfocar ni ids.
    children: { accepts: ["flow"], rejects: ["interactive"] },
    props: {
      label: true,
      duration: number("Segundos de una vuelta.", { exclusiveMinimum: 0 }),
      orientation: true,
      reverse: true,
      pauseOnHover: true,
      fade: true,
      gap: MEASURE("Separación entre piezas."),
      repeat: { type: "integer", minimum: 2, maximum: 10 },
      showControl: true,
      pauseLabel: true,
      playLabel: true,
      defaultPaused: true,
    },
    a11y: [{ rule: "name", props: ["label"], message: "una cinta necesita nombre" }],
    render: ({ props, children }) => {
      const paused = props.defaultPaused === true;
      const pause = s(props.pauseLabel) ?? "Pause";
      const play = s(props.playLabel) ?? "Play";
      const gap = cssSize(props.gap);
      return h(
        "div",
        {
          role: "region",
          "aria-label": s(props.label),
          class: "z-marquee",
          "data-orientation": oneOf(props.orientation, ["horizontal", "vertical"], "horizontal"),
          "data-reverse": on(props.reverse === true),
          "data-pause-on-hover": on(props.pauseOnHover !== false),
          "data-fade": on(props.fade !== false),
          "data-paused": on(paused),
          s: { "--z-marquee-duration": `${finite(props.duration) ?? 30}s`, ...(gap ? { "--z-marquee-gap": gap } : {}) },
        },
        h(
          "div",
          { class: "z-marquee__viewport" },
          h(
            "div",
            { class: "z-marquee__track" },
            ...Array.from({ length: Math.round(clamp(props.repeat, 2, 10, 2)) }, (_, i) =>
              h("div", { class: "z-marquee__group", "aria-hidden": i ? "true" : undefined, inert: i > 0 }, ...children),
            ),
          ),
        ),
        props.showControl === false
          ? null
          : h(
              "button",
              { type: "button", class: "z-marquee__control", "data-pause-label": pause, "data-play-label": play },
              zicon(paused ? "play" : "pause", 14),
              h("span", { class: "z-sr-only" }, paused ? play : pause),
            ),
      );
    },
  },
  {
    type: "PricingComparison",
    package: "zui",
    icon: "table-cells",
    categories: BLOCK,
    wasPreset: true,
    // La acción de cada plan es un botón del componente; en el documento, su texto y su destino.
    markup: true,
    required: ["caption", "plans", "groups"],
    props: {
      caption: TABLE_PROPS.caption as JsonSchema,
      captionHidden: bool(false, "El título lo leen solo los lectores de pantalla."),
      density: true,
      stickyHeader: true,
      framed: bool(true, "Con marco."),
      plans: listOf(
        {
          id: text("Identificador: con él se busca su valor en cada característica."),
          name: text("Nombre."),
          amount: number("Precio."),
          currency: text("Moneda.", "USD"),
          period: text("Cada cuánto: / month."),
          featured: bool(false, "El plan que se recomienda."),
          badge: text("Marca del recomendado."),
          action: text("Texto del botón."),
          href: link("Destino del botón."),
        },
        ["id", "name"],
        "Planes, uno por columna.",
      ),
      groups: listOf(
        {
          title: text("Título de la sección."),
          features: listOf(
            {
              label: text("Característica."),
              hint: text("Aclaración."),
              values: {
                type: "object",
                additionalProperties: { type: ["boolean", "string"] },
                "x-control": "json",
                description: "Por plan: true, false o un texto.",
              },
            },
            ["label", "values"],
            "Características.",
          ),
        },
        ["features"],
        "Secciones de la tabla.",
      ),
      locale: LOCALE,
      labels: shape(
        {
          included: text("Lo que se lee en un sí.", "Included"),
          excluded: text("Lo que se lee en un no.", "Not included"),
          feature: text("Título de la primera columna.", "Feature"),
        },
        [],
        "Textos.",
      ),
    },
    a11y: [{ rule: "name", props: ["caption"], message: "una tabla necesita título" }],
    render: ({ props, lang }) => {
      const plans = rows(props.plans);
      const labels = record(props.labels);
      const on = (p: Record<string, unknown>) => flag(p.featured);
      const head = plans.map((p) => {
        const amount = finite(p.amount);
        const href = safeUrl(p.href);
        const button = {
          class: `z-btn z-btn--${p.featured === true ? "primary" : "secondary"}`,
          "data-size": "md",
          ...(href ? { href } : { type: "button" }),
        };
        return h(
          "th",
          { scope: "col", class: "z-pricing-comparison__plan", "data-featured": on(p) },
          h(
            "span",
            { class: "z-pricing-comparison__name" },
            s(p.name) ?? "",
            p.featured === true && s(p.badge) ? h("span", { class: "z-pricing-comparison__badge" }, s(p.badge)) : null,
          ),
          amount === undefined
            ? null
            : h(
                "span",
                { class: "z-pricing-comparison__price" },
                h(
                  "span",
                  { class: "z-pricing-comparison__amount" },
                  formatMoney(amount, { currency: s(p.currency) ?? "USD", locale: localeFor(props, lang), trimZeros: true }),
                ),
                s(p.period) ? h("span", { class: "z-pricing-comparison__period" }, ` ${s(p.period)}`) : null,
              ),
          s(p.action) ? h("span", { class: "z-pricing-comparison__action" }, h(href ? "a" : "button", button, s(p.action))) : null,
        );
      });
      const mark = (value: unknown): VNode[] =>
        typeof value === "string"
          ? [value]
          : [
              zicon(value === true ? "check" : "minus", 18),
              h(
                "span",
                { class: "z-sr-only" },
                value === true ? (s(labels.included) ?? "Included") : (s(labels.excluded) ?? "Not included"),
              ),
            ];
      const table = tableFrame(
        props,
        { class: "z-table z-pricing-comparison" },
        h(
          "thead",
          {},
          h(
            "tr",
            {},
            h(
              "th",
              { scope: "col", class: "z-pricing-comparison__corner" },
              h("span", { class: "z-sr-only" }, s(labels.feature) ?? "Feature"),
            ),
            ...head,
          ),
        ),
        ...rows(props.groups).map((group) =>
          h(
            "tbody",
            {},
            s(group.title)
              ? h(
                  "tr",
                  {},
                  h(
                    "th",
                    { scope: "rowgroup", colspan: String(plans.length + 1), class: "z-pricing-comparison__group" },
                    h("span", { class: "z-pricing-comparison__title" }, s(group.title)),
                  ),
                )
              : null,
            ...rows(group.features).map((f) =>
              h(
                "tr",
                {},
                h(
                  "th",
                  { scope: "row", class: "z-pricing-comparison__feature" },
                  s(f.label) ?? "",
                  s(f.hint) ? h("span", { class: "z-pricing-comparison__hint" }, s(f.hint)) : null,
                ),
                ...plans.map((p) => {
                  const value = record(f.values)[s(p.id) ?? ""] ?? false;
                  return h("td", { "data-featured": on(p), "data-included": value === false ? undefined : "" }, ...mark(value));
                }),
              ),
            ),
          ),
        ),
      );
      return withAttrs(table, { class: "z-table-wrap z-pricing-comparison__wrap" }) as VEl;
    },
    presets: [
      example(
        "tres-planes",
        "Tres planes con precio",
        el("PricingComparison", {
          caption: "Compare plans",
          plans: [
            { id: "basic", name: "Basic", amount: 29, period: "/ month", action: "Choose Basic" },
            {
              id: "pro",
              name: "Professional",
              amount: 39,
              period: "/ month",
              featured: true,
              badge: "Most popular",
              action: "Choose Professional",
            },
            { id: "team", name: "Team", amount: 99, period: "/ month", action: "Choose Team" },
          ],
          groups: [
            {
              title: "Workspace",
              features: [
                { label: "Projects", values: { basic: "3", pro: "Unlimited", team: "Unlimited" } },
                { label: "Private pages", hint: "Only people you invite can open them", values: { pro: true, team: true } },
              ],
            },
            { title: "Support", features: [{ label: "Priority support", values: { team: true } }] },
          ],
        }),
      ),
    ],
  },
  {
    type: "ScrollArea",
    package: "zui",
    icon: "arrows-up-down",
    categories: BLOCK,
    layout: true,
    wasPreset: true,
    required: ["label"],
    children: FLOW,
    props: {
      label: true,
      orientation: true,
      maxHeight: MEASURE("Alto máximo; a partir de ahí se desplaza."),
      shadows: true,
      scrollbar: true,
    },
    a11y: [{ rule: "name", props: ["label"], message: "una zona que se desplaza necesita nombre" }],
    render: ({ props, children }) => {
      const max = cssSize(props.maxHeight);
      return h(
        "div",
        {
          role: "region",
          tabindex: "0",
          "aria-label": s(props.label),
          class: "z-scroll-area",
          "data-orientation": oneOf(props.orientation, ["vertical", "horizontal", "both"], "vertical"),
          "data-shadows": on(props.shadows !== false),
          "data-scrollbar": oneOf(props.scrollbar, ["thin", "auto"], "thin"),
          ...(max ? { s: { "--z-scroll-max": max } } : {}),
        },
        ...children,
      );
    },
  },
  {
    type: "Timer",
    package: "zui",
    icon: "clock",
    categories: BLOCK,
    wasPreset: true,
    props: {
      mode: true,
      duration: { ...DURATION, description: "PT5M, 5:00 o segundos, en una cuenta atrás." },
      autoStart: true,
      precision: true,
      showHours: bool(false, "Siempre con horas."),
      controls: true,
      announceEvery: { type: "integer", minimum: 0 },
      announceFinal: { type: "integer", minimum: 0 },
      locale: LOCALE,
      orientation: true,
      label: true,
      startLabel: true,
      pauseLabel: true,
      resumeLabel: true,
      resetLabel: true,
      doneLabel: true,
      pausedLabel: true,
      leftLabel: true,
    },
    render: ({ props, lang }) => {
      const mode = oneOf(props.mode, ["countdown", "stopwatch"], "countdown") as "countdown";
      const precision = oneOf(props.precision, ["second", "tenth"], "second") as "second" | "tenth";
      const locale = localeFor(props, lang);
      const down = mode === "countdown";
      const duration = s(props.duration) ?? finite(props.duration)?.toString();
      const total = down ? parseDuration(duration) : 0;
      const spoken = spokenDuration(total, locale, mode);
      const every = finite(props.announceEvery);
      const final = finite(props.announceFinal);
      const own = (v: unknown, def: string) => (s(v) === def ? undefined : s(v));
      return h(
        "div",
        {
          class: "z-timer",
          role: "group",
          "aria-label": s(props.label) ?? "Timer",
          "data-mode": mode,
          "data-duration": down ? duration : undefined,
          "data-precision": precision === "tenth" ? precision : undefined,
          "data-show-hours": on(props.showHours === true),
          "data-announce-every": every === undefined || every === 60 ? undefined : String(every),
          "data-announce-final": final ? String(final) : undefined,
          "data-autostart": on(props.autoStart === true),
          "data-locale": s(props.locale) ?? lang,
          "data-start-label": own(props.startLabel, "Start"),
          "data-pause-label": own(props.pauseLabel, "Pause"),
          "data-resume-label": own(props.resumeLabel, "Resume"),
          "data-done-label": own(props.doneLabel, "Time's up"),
          "data-paused-label": own(props.pausedLabel, "Paused"),
          "data-left-label": own(props.leftLabel, "left"),
          "data-state": "idle",
          "data-orientation": oneOf(props.orientation, ["horizontal", "vertical"], "horizontal"),
        },
        h(
          "time",
          { class: "z-timer__display", datetime: isoDuration(total) },
          h(
            "span",
            { role: "timer", "aria-label": down ? `${spoken} ${s(props.leftLabel) ?? "left"}` : spoken },
            timerText(total, { mode, precision, hours: props.showHours === true ? true : undefined, locale }),
          ),
        ),
        props.controls === false
          ? null
          : h(
              "span",
              { class: "z-timer__actions" },
              h(
                "button",
                { type: "button", class: "z-btn z-btn--primary z-timer__toggle", "data-size": "sm", disabled: down && !total },
                zicon("play", 14),
                s(props.startLabel) ?? "Start",
              ),
              h(
                "button",
                { type: "button", class: "z-btn z-btn--ghost z-timer__reset", "data-size": "sm", disabled: true },
                zicon("arrow-path", 14),
                s(props.resetLabel) ?? "Reset",
              ),
            ),
        h("span", { class: "z-sr-only z-timer__status", role: "status" }),
      );
    },
  },
];
