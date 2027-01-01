// Fechas y horas. El bloque escribe el anfitrión con sus datos y su panel vacío, que es lo que pide html.json: la rejilla del
// calendario, los segmentos del campo y las columnas de horas los pinta zui/dom con el idioma de la página.

import { readSelection, selectionText, valueText, type CalendarMode, type CalendarView } from "../../core/calendar";
import { isoWeekText, weekRangeDays, weekStartOf } from "../../core/date";
import { dateTimeRangeText } from "../../core/datetime-range";
import { TIME_RANGE_LABELS, timeRangeText } from "../../core/time-range";
import { type VAttr, type VNode, h } from "../../core/vnode";
import type { BlockSpec, RenderContext } from "../render";
import { oneOf } from "../render";
import type { JsonSchema, JsonValue } from "../types";
import { ARIA, control, DISABLED, ICON, NAME, num, REQUIRED, SIZES } from "./forms";
import { BLOCK, bool, CONTROL, enumOf, flag, listOf, record, rows, s, text, zicon } from "./shared";

type Props = Record<string, JsonValue>;
const on = (v: unknown) => (v === true ? "" : undefined);
const DATE = (description: string): JsonSchema => ({ type: "string", "x-control": "text", description });
const LOCALE = text("Idioma del formato (es, en-US…). Sin él, el de la página.");
const WEEK_START: JsonSchema = {
  type: "integer",
  enum: [0, 1, 2, 3, 4, 5, 6],
  "x-control": "select",
  description: "Primer día de la semana: 0, domingo; 1, lunes. Sin él, el del idioma.",
};
const RANGE = (from: string, to: string, more: Record<string, JsonSchema> = {}): JsonSchema => ({
  type: "object",
  additionalProperties: false,
  properties: { [from]: DATE("Principio."), [to]: DATE("Final."), ...more },
  "x-control": "json",
  description: "Con qué empieza.",
});
const PRESET = listOf(
  { label: text("Texto que se lee."), value: text("Una fecha o un plazo desde hoy: today, tomorrow, next-7-days, this-month…") },
  ["label", "value"],
  "Atajos junto al calendario.",
);
const COUNT = (description: string): JsonSchema => ({ type: "integer", minimum: 1, "x-control": "number", description });
const SIZE = enumOf(["sm", "md", "lg"], "md", "Alto del campo.");
const INVALID = bool(false, "Estado de error.");
const FIELD: Record<string, JsonSchema | true> = {
  locale: LOCALE,
  size: SIZE,
  name: NAME,
  ariaLabel: ARIA,
  required: REQUIRED,
  disabled: DISABLED,
};
const SEGMENTED: Record<string, JsonSchema | true> = {
  min: true,
  max: true,
  hourCycle: true,
  minuteStep: true,
  clearable: bool(false, "Botón para vaciarlo."),
  readOnly: bool(false, "Se lee y se copia, pero no se cambia."),
  ...FIELD,
  invalid: INVALID,
};

const sizeOf = (props: Props) => oneOf(props.size, SIZES, "md");
const presets = (v: unknown) => (rows(v).length ? JSON.stringify(rows(v)) : undefined);
const localeOf = ({ props, lang }: RenderContext) => s(props.locale) ?? lang;
const panel = (id: string, label: string, type: string, ...c: VNode[]) =>
  h("div", { id, popover: "manual", class: `z-liquid z-popover ${type}`, role: "dialog", "aria-label": label }, ...c);
const opener = (id: string, type: string, icon: string, label: string, props: Props) =>
  h(
    "button",
    {
      type: "button",
      class: `z-input__action ${type}`,
      "aria-label": label,
      title: label,
      "aria-haspopup": "dialog",
      "aria-expanded": "false",
      "aria-controls": `${id}-panel`,
      disabled: props.disabled === true || props.readOnly === true,
    },
    zicon(icon, ICON[sizeOf(props)]),
  );

/** Lo que el calendario de un selector toma de sus atributos. */
const calendarData = (props: Props): Record<string, VAttr> => ({
  "data-week-start": num(props.weekStartsOn),
  "data-min": s(props.min),
  "data-max": s(props.max),
  "data-presets": presets(props.presets),
  "data-min-range": num(props.minRange),
  "data-max-range": num(props.maxRange),
  "data-max-selected": num(props.maxSelected),
  "data-range-unit": props.rangeUnit === "nights" ? "nights" : undefined,
  "data-length-stepper": on(props.showLengthStepper),
  "data-confirm": on(props.confirm),
  "data-today": s(props.today),
});

interface Picker {
  mode: CalendarMode;
  unit?: CalendarView;
  week?: boolean;
  months?: number;
  placeholder: string;
  label: string;
}
/** El botón con la fecha elegida y su calendario: DatePicker y los que solo cambian qué se elige en él. */
function picker(ctx: RenderContext, o: Picker) {
  const { props, id } = ctx;
  const own = control(ctx);
  const size = sizeOf(props);
  const unit = o.unit ?? "day";
  const locale = localeOf(ctx);
  const range = o.mode === "range";
  const given = props.defaultValue;
  const weeks = o.week && range ? weekRangeDays(record(given) as { from: string | null; to: string | null }) : undefined;
  const selection = readSelection(o.mode, weeks ?? (o.week && typeof given === "string" ? weekStartOf(given) : given), unit);
  // Una semana se guarda con su número (2027-W03).
  const week = (date: string | null) => (date ? isoWeekText(date) : "");
  const value = !o.week
    ? valueText(o.mode, selection)
    : range
      ? selection.range.from
        ? `${week(selection.range.from)}/${week(selection.range.to)}`
        : ""
      : week(selection.single);
  const shown = o.week ? value.replace("/", " – ") : selectionText(o.mode, selection, { locale, unit });
  const placeholder = s(props.placeholder) ?? o.placeholder;
  const label = s(props.calendarLabel) ?? o.label;
  const name = s(props.ariaLabel);
  const months = typeof props.numberOfMonths === "number" ? props.numberOfMonths : o.months;
  const disabled = props.disabled === true;
  return h(
    "span",
    {
      class: "z-select z-datepicker",
      "data-size": size,
      "data-block": on(props.block !== false),
      "data-mode": o.mode === "single" ? undefined : o.mode,
      "data-min-view": unit === "day" ? undefined : unit,
      "data-selection-unit": o.week ? "week" : undefined,
      "data-week-numbers": on(o.week),
      "data-months": months && months > 1 ? String(months) : undefined,
      "data-locale": locale,
      "data-placeholder": placeholder === (range || o.mode === "multiple" ? "Select dates" : "Select date") ? undefined : placeholder,
      ...calendarData(o.week ? { ...props, weekStartsOn: 1 } : props),
      "data-value": value || undefined,
      "data-invalid": flag(own.invalid),
      "data-disabled": flag(disabled),
    },
    h(
      "button",
      {
        type: "button",
        class: "z-select__control",
        id: own.id,
        "aria-haspopup": "dialog",
        "aria-expanded": "false",
        "aria-controls": `${id}-panel`,
        "aria-invalid": flag(own.invalid),
        // Con etiqueta de campo, la fecha elegida va como descripción.
        "aria-describedby": [own.describedBy, name ? undefined : `${id}-value`].filter(Boolean).join(" ") || undefined,
        "data-state": "closed",
        "data-placeholder": value ? undefined : "",
        disabled,
      },
      name ? h("span", { class: "z-sr-only" }, name) : null,
      h("span", { class: "z-select__value", id: `${id}-value` }, shown || placeholder),
    ),
    h(
      "span",
      { class: "z-select__chevron" },
      zicon(range ? "calendar-date-range" : o.mode === "multiple" ? "calendar-days" : "calendar", ICON[size]),
    ),
    s(props.name) ? h("input", { type: "hidden", name: s(props.name), value, disabled }) : null,
    panel(`${id}-panel`, label, "z-datepicker__panel", h("div", { class: "z-calendar" })),
  );
}

interface Segmented {
  type: string;
  granularity: string;
  trigger?: VNode;
  more?: Record<string, VAttr>;
  id?: string;
  label?: string;
  value?: string;
}
/** Un campo que se teclea por partes. */
function segmented(ctx: RenderContext, o: Segmented, ...after: VNode[]) {
  const { props } = ctx;
  const own = control(ctx);
  const disabled = props.disabled === true;
  const label = o.label ?? s(props.ariaLabel);
  const value = o.label ? o.value : s(props.defaultValue);
  return h(
    "div",
    {
      class: `z-input z-datefield${o.type}`,
      id: o.id ?? own.id,
      role: "group",
      "aria-label": label,
      "aria-labelledby": label ? undefined : own.label,
      "aria-describedby": o.label ? undefined : own.describedBy,
      "data-size": sizeOf(props),
      "data-locale": localeOf(ctx),
      "data-granularity": o.granularity,
      "data-hour-cycle": num(props.hourCycle),
      "data-minute-step": typeof props.minuteStep === "number" && props.minuteStep > 1 ? String(props.minuteStep) : undefined,
      "data-min": s(props.min),
      "data-max": s(props.max),
      "data-clearable": flag(props.clearable),
      "data-readonly": flag(props.readOnly),
      "data-invalid": flag(own.invalid),
      "data-disabled": flag(disabled),
      ...o.more,
      "data-value": value,
    },
    props.clearable === true && !disabled
      ? h(
          "button",
          { type: "button", class: "z-input__action z-datefield__clear", "aria-label": "Clear", title: "Clear", tabindex: "-1" },
          zicon("x-mark", ICON[sizeOf(props)]),
        )
      : null,
    o.trigger ?? null,
    o.label
      ? null
      : h("input", {
          type: "text",
          class: "z-native-input",
          "aria-hidden": "true",
          tabindex: "-1",
          name: s(props.name),
          value: value ?? "",
          required: own.required,
          disabled,
        }),
    ...after,
  );
}
const seconds = (props: Props) => (props.showSeconds === true ? "second" : "minute");
const timeData = (props: Props) => {
  const list = props.variant === "list";
  return {
    "data-variant": list ? "list" : "columns",
    "data-step": list ? (num(props.step) ?? "30") : undefined,
    "data-show-now": on(props.showNow),
  };
};
const timePicker = (ctx: RenderContext, id: string, label: string, o: Partial<Segmented> = {}) =>
  segmented(
    ctx,
    {
      type: " z-timefield z-timepicker",
      granularity: seconds(ctx.props),
      more: timeData(ctx.props),
      trigger: opener(id, "z-timepicker__trigger", "clock", label, ctx.props),
      ...o,
    },
    panel(`${id}-panel`, label, "z-timepicker__panel"),
  );

const PICKER: Record<string, JsonSchema | true> = {
  min: DATE("Lo primero que se puede elegir."),
  max: DATE("Lo último que se puede elegir."),
  placeholder: text("Texto mientras está vacío."),
  ...FIELD,
  block: bool(true, "Ocupa todo el ancho."),
  invalid: INVALID,
};
const pickerMode = (props: Props) => (props.mode === "range" ? "range" : "single");
const ONE_OR_RANGE: JsonSchema = {
  anyOf: [{ type: "string" }, RANGE("from", "to")],
  "x-control": "json",
  description: "Con qué empieza: un valor, o `{ from, to }` en un rango.",
};
const MODE = enumOf(["single", "range"], "single", "Uno solo, o desde uno hasta otro.");
const unitPicker = (type: string, icon: string, o: Omit<Picker, "mode">): BlockSpec => ({
  type,
  package: "zui",
  icon,
  categories: CONTROL,
  wasPreset: true,
  props: { mode: MODE, defaultValue: ONE_OR_RANGE, ...PICKER },
  render: (ctx) => picker(ctx, { ...o, mode: pickerMode(ctx.props) }),
});

export const DATE_BLOCKS: BlockSpec[] = [
  {
    type: "Calendar",
    package: "zui",
    icon: "calendar-days",
    categories: BLOCK,
    wasPreset: true,
    props: {
      mode: true,
      defaultValue: {
        anyOf: [{ type: "string" }, RANGE("from", "to"), { type: "array", items: { type: "string" } }],
        "x-control": "json",
        description: "Con qué empieza: una fecha (2027-03-15), `{ from, to }` en un rango o una lista con varias.",
      },
      defaultMonth: DATE("Mes que enseña al empezar (2027-03)."),
      min: true,
      max: true,
      numberOfMonths: true,
      captionLayout: true,
      weekStartsOn: WEEK_START,
      locale: LOCALE,
      cellSize: true,
      showWeekNumber: true,
      showOutsideDays: true,
      fixedWeeks: true,
      showTodayButton: true,
      presets: PRESET,
      minRange: true,
      maxRange: true,
      maxSelected: true,
      rangeUnit: true,
      showLengthStepper: true,
      legend: {
        type: "object",
        additionalProperties: false,
        properties: { today: text("Hoy."), selected: text("Lo elegido."), unavailable: text("Lo que no se puede elegir.") },
        "x-control": "json",
        description: "Textos de la leyenda bajo el calendario.",
      },
    },
    render: (ctx) => {
      const { props } = ctx;
      const mode = oneOf(props.mode, ["single", "range", "multiple"], "single") as CalendarMode;
      const months = typeof props.numberOfMonths === "number" && props.numberOfMonths > 1 ? props.numberOfMonths : undefined;
      const caption = oneOf(props.captionLayout, ["label", "dropdown", "dropdown-months", "dropdown-years"], "label");
      const legend = record(props.legend);
      return h("div", {
        class: "z-calendar",
        "data-mode": mode,
        "data-locale": localeOf(ctx),
        ...calendarData(props),
        "data-value": valueText(mode, readSelection(mode, props.defaultValue)) || undefined,
        "data-month": s(props.defaultMonth),
        "data-months": num(months),
        "data-caption": caption === "label" ? undefined : caption,
        "data-cell-size": props.cellSize === "sm" || props.cellSize === "lg" ? props.cellSize : undefined,
        "data-week-numbers": on(props.showWeekNumber),
        "data-outside-days": props.showOutsideDays === false ? "false" : undefined,
        "data-fixed-weeks": on(props.fixedWeeks),
        "data-today-button": on(props.showTodayButton),
        "data-legend": Object.keys(legend).length ? JSON.stringify(legend) : undefined,
      });
    },
  },
  {
    type: "DatePicker",
    package: "zui",
    icon: "calendar",
    categories: CONTROL,
    wasPreset: true,
    props: {
      mode: enumOf(["single", "range", "multiple"], "single", "Una fecha, desde una hasta otra, o varias sueltas."),
      defaultValue: {
        anyOf: [{ type: "string" }, RANGE("from", "to"), { type: "array", items: { type: "string" } }],
        "x-control": "json",
        description: "Con qué empieza: una fecha (2027-03-15), `{ from, to }` en un rango o una lista con varias.",
      },
      ...PICKER,
      numberOfMonths: true,
      weekStartsOn: WEEK_START,
      presets: PRESET,
      confirm: true,
      maxSelected: COUNT("Máximo de fechas, con varias."),
      calendarLabel: true,
    },
    render: (ctx) => {
      const mode = oneOf(ctx.props.mode, ["single", "range", "multiple"], "single") as CalendarMode;
      return picker(ctx, { mode, placeholder: mode === "single" ? "Select date" : "Select dates", label: "Choose date" });
    },
  },
  {
    type: "DateRangePicker",
    package: "zui",
    icon: "calendar-date-range",
    categories: CONTROL,
    wasPreset: true,
    props: {
      defaultValue: RANGE("from", "to"),
      ...PICKER,
      numberOfMonths: true,
      weekStartsOn: WEEK_START,
      minRange: true,
      maxRange: true,
      rangeUnit: true,
      showLengthStepper: true,
      presets: PRESET,
      confirm: true,
    },
    render: (ctx) => picker(ctx, { mode: "range", months: 2, placeholder: "Select dates", label: "Choose date" }),
  },
  unitPicker("MonthPicker", "calendar", { unit: "month", placeholder: "Select month", label: "Choose month" }),
  unitPicker("WeekPicker", "calendar-days", { week: true, placeholder: "Select week", label: "Choose week" }),
  unitPicker("YearPicker", "calendar", { unit: "year", placeholder: "Select year", label: "Choose year" }),
  {
    type: "DateField",
    package: "zui",
    icon: "calendar",
    categories: CONTROL,
    wasPreset: true,
    props: { defaultValue: DATE("Con qué empieza (2027-03-15 o 2027-03-15T09:30)."), granularity: true, ...SEGMENTED },
    render: (ctx) => segmented(ctx, { type: "", granularity: oneOf(ctx.props.granularity, ["day", "hour", "minute", "second"], "day") }),
  },
  {
    type: "TimeField",
    package: "zui",
    icon: "clock",
    categories: CONTROL,
    wasPreset: true,
    props: { defaultValue: DATE("Con qué empieza, en 24 horas (09:30)."), showSeconds: true, ...SEGMENTED },
    render: (ctx) => segmented(ctx, { type: " z-timefield", granularity: seconds(ctx.props) }),
  },
  {
    type: "TimePicker",
    package: "zui",
    icon: "clock",
    categories: CONTROL,
    wasPreset: true,
    props: {
      defaultValue: DATE("Con qué empieza, en 24 horas (09:30)."),
      variant: true,
      step: true,
      showNow: true,
      showSeconds: true,
      ...SEGMENTED,
      pickerLabel: true,
    },
    render: (ctx) => timePicker(ctx, ctx.id, s(ctx.props.pickerLabel) ?? "Choose time"),
  },
  {
    type: "DateTimePicker",
    package: "zui",
    icon: "calendar-days",
    categories: CONTROL,
    wasPreset: true,
    props: {
      defaultValue: DATE("Con qué empieza (2027-03-15T09:30)."),
      granularity: true,
      ...SEGMENTED,
      weekStartsOn: WEEK_START,
      calendarLabel: true,
      timeLabel: true,
      applyLabel: true,
    },
    render: (ctx) => {
      const { props, id } = ctx;
      const label = s(props.calendarLabel) ?? "Choose date";
      const text = (v: unknown, def: string) => (s(v) === def ? undefined : s(v));
      return segmented(
        ctx,
        {
          type: " z-datetimepicker",
          granularity: oneOf(props.granularity, ["day", "minute", "second"], "minute"),
          trigger: opener(id, "z-datetimepicker__trigger", "calendar", label, props),
          more: {
            "data-week-start": num(props.weekStartsOn),
            "data-time-label": text(props.timeLabel, "Time"),
            "data-apply-label": text(props.applyLabel, "Apply"),
          },
        },
        panel(`${id}-panel`, label, "z-datepicker__panel z-datetimepicker__panel", h("div", { class: "z-calendar" })),
      );
    },
  },
  {
    type: "TimeRangePicker",
    package: "zui",
    icon: "clock",
    categories: BLOCK,
    wasPreset: true,
    props: {
      defaultValue: RANGE("start", "end"),
      allowOvernight: true,
      minDuration: COUNT("Duración mínima, en minutos."),
      maxDuration: COUNT("Duración máxima, en minutos."),
      showDuration: true,
      variant: true,
      step: true,
      hourCycle: true,
      ...FIELD,
      invalid: true,
    },
    render: (ctx) => {
      const { props, id } = ctx;
      const own = control(ctx);
      const size = sizeOf(props);
      const range = record(props.defaultValue);
      const value = { start: s(range.start) ?? null, end: s(range.end) ?? null };
      const label = s(props.ariaLabel);
      const disabled = props.disabled === true;
      const time = (at: "start" | "end") => {
        const node = timePicker(ctx, `${id}-${at}`, TIME_RANGE_LABELS[at], {
          id: `${id}-${at}`,
          label: TIME_RANGE_LABELS[at],
          value: value[at] ?? undefined,
          more: props.variant === "list" ? timeData(props) : {},
        });
        return node;
      };
      return h(
        "div",
        {
          class: "z-timerange",
          role: "group",
          "aria-label": label,
          "aria-labelledby": label ? undefined : own.label,
          "aria-describedby": [own.describedBy, `${id}-meta`].filter(Boolean).join(" "),
          "data-size": size,
          "data-allow-overnight": on(props.allowOvernight),
          "data-min-duration": num(props.minDuration),
          "data-max-duration": num(props.maxDuration),
          "data-show-duration": props.showDuration === false ? "false" : undefined,
          "data-invalid": flag(own.invalid),
          "data-disabled": flag(disabled),
          "data-name": s(props.name),
        },
        time("start"),
        h("span", { class: "z-timerange__sep", "aria-hidden": "true" }, zicon("arrow-right", ICON[size])),
        time("end"),
        h("span", { class: "z-timerange__meta", id: `${id}-meta`, "aria-live": "polite" }),
        h("input", {
          type: "text",
          class: "z-native-input",
          "aria-hidden": "true",
          tabindex: "-1",
          name: s(props.name),
          value: timeRangeText(value),
          required: own.required,
          disabled,
        }),
      );
    },
  },
  {
    type: "DateTimeRangePicker",
    package: "zui",
    icon: "calendar-date-range",
    categories: CONTROL,
    wasPreset: true,
    props: {
      defaultValue: RANGE("start", "end", { timeZone: text("Zona horaria (Europe/Madrid), si se pide.") }),
      showTimeZone: true,
      timeZones: {
        type: "array",
        items: { type: "string" },
        "x-control": "json",
        description: "Zonas que se ofrecen. Sin ellas, todas las del navegador.",
      },
      min: true,
      max: true,
      presets: PRESET,
      numberOfMonths: true,
      weekStartsOn: WEEK_START,
      hourCycle: true,
      ...FIELD,
      block: true,
      invalid: true,
    },
    render: (ctx) => {
      const { props, id } = ctx;
      const own = control(ctx);
      const size = sizeOf(props);
      const range = record(props.defaultValue);
      const zone = s(range.timeZone);
      const value = dateTimeRangeText({ start: s(range.start) ?? null, end: s(range.end) ?? null, ...(zone ? { timeZone: zone } : {}) });
      const name = s(props.ariaLabel);
      const disabled = props.disabled === true;
      const zones = Array.isArray(props.timeZones) ? props.timeZones.filter((z) => typeof z === "string") : [];
      return h(
        "span",
        {
          class: "z-select z-dtrange",
          "data-picker": "",
          "data-size": size,
          "data-block": on(props.block !== false),
          "data-name": s(props.name),
          "data-time-zone": on(props.showTimeZone),
          "data-time-zones": zones.length ? zones.join(",") : undefined,
          "data-locale": localeOf(ctx),
          "data-hour-cycle": num(props.hourCycle),
          "data-months": num(props.numberOfMonths),
          ...calendarData(props),
          "data-value": value || undefined,
          "data-invalid": flag(own.invalid),
          "data-disabled": flag(disabled),
        },
        h(
          "button",
          {
            type: "button",
            class: "z-select__control",
            id: own.id,
            "aria-haspopup": "dialog",
            "aria-expanded": "false",
            "aria-controls": `${id}-panel`,
            "aria-invalid": flag(own.invalid),
            "aria-describedby": [own.describedBy, name ? undefined : `${id}-value`].filter(Boolean).join(" ") || undefined,
            "data-state": "closed",
            "data-placeholder": value ? undefined : "",
            disabled,
          },
          name ? h("span", { class: "z-sr-only" }, name) : null,
          h("span", { class: "z-select__value", id: `${id}-value` }, value ? "" : "Select date and time range"),
        ),
        h("span", { class: "z-select__chevron" }, zicon("calendar-date-range", ICON[size])),
        h("input", {
          type: "text",
          class: "z-native-input",
          "aria-hidden": "true",
          tabindex: "-1",
          name: s(props.name),
          value,
          required: own.required,
          disabled,
        }),
        panel(`${id}-panel`, "Choose date and time range", "z-datepicker__panel z-dtrange__panel"),
      );
    },
  },
  {
    type: "TimeZoneSelect",
    package: "zui",
    icon: "globe-alt",
    categories: CONTROL,
    wasPreset: true,
    props: {
      defaultValue: DATE("Zona con la que empieza (Europe/Madrid)."),
      zones: {
        type: "array",
        items: { type: "string" },
        "x-control": "json",
        description: "Zonas que se ofrecen. Sin ellas, todas las del navegador.",
      },
      showOffset: true,
      showTime: true,
      placeholder: true,
      ...FIELD,
      ariaLabel: text("Nombre accesible.", "Time zone"),
    },
    render: (ctx) => {
      const { props, id } = ctx;
      const own = control(ctx);
      const size = sizeOf(props);
      const name = s(props.ariaLabel) ?? "Time zone";
      const disabled = props.disabled === true;
      const zones = Array.isArray(props.zones) ? props.zones.filter((z) => typeof z === "string") : [];
      const value = s(props.defaultValue);
      return h(
        "span",
        {
          class: "z-input z-combobox",
          "data-size": size,
          "data-state": "closed",
          "data-z-tz-select": "",
          "data-locale": localeOf(ctx),
          "data-zones": zones.length ? zones.join(" ") : undefined,
          "data-show-offset": props.showOffset === false ? "false" : undefined,
          "data-show-time": props.showTime === false ? "false" : undefined,
          "data-value": value,
          "data-invalid": flag(own.invalid),
          "data-disabled": flag(disabled),
        },
        h("span", { class: "z-input__icon" }, zicon("globe-alt", ICON[size])),
        h("input", {
          class: "z-input__control",
          type: "text",
          role: "combobox",
          id: own.id,
          required: own.required,
          disabled,
          "aria-label": name,
          "aria-describedby": own.describedBy,
          "aria-autocomplete": "list",
          "aria-expanded": "false",
          "aria-controls": `${id}-list`,
          autocomplete: "off",
          autocapitalize: "none",
          spellcheck: "false",
          placeholder: s(props.placeholder) ?? "Search a time zone",
        }),
        s(props.name) ? h("input", { type: "hidden", name: s(props.name), value: value ?? "" }) : null,
        h(
          "button",
          {
            type: "button",
            class: "z-input__action z-combobox__toggle",
            "aria-label": "Show options",
            "aria-expanded": "false",
            "aria-controls": `${id}-list`,
            tabindex: "-1",
            disabled,
          },
          zicon("chevron-down", ICON[size]),
        ),
        h(
          "div",
          { popover: "manual", class: "z-liquid z-listbox", "data-size": size, role: "presentation" },
          h("div", { class: "z-listbox__viewport", id: `${id}-list`, role: "listbox", "aria-label": name }),
        ),
      );
    },
  },
];
