// El resto de controles de un formulario: grupos de casillas, números, deslizadores, códigos, archivos, etiquetas y listas.
// Mismo marcado que html.json; los mueve zui/dom. Un control toma de su `Field` el id y el error, como en ./forms.

import { applyMask, maskInputMode, maskTemplate, MASK_PRESETS, resolveMask } from "../../core/mask";
import { formatNumber } from "../../core/number";
import { otpBreaks, otpClean } from "../../core/otp";
import { matrixGlyph, OTP_LABELS, OTP_STATUSES } from "../../core/otp-matrix";
import { percent, snap } from "../../core/slider";
import { themeSwitchParticles } from "../../core/theme-switch-runtime";
import { fill, type VNode, h } from "../../core/vnode";
import type { BlockSpec } from "../render";
import { oneOf } from "../render";
import type { JsonSchema, JsonValue } from "../types";
import {
  ARIA,
  AUTOCOMPLETE,
  check,
  control,
  count,
  DISABLED,
  flatOptions,
  ICON,
  listOption,
  listRows,
  NAME,
  num,
  options,
  optionValue,
  REQUIRED,
  SIZES,
} from "./forms";
import {
  BLOCK,
  bool,
  CONTROL,
  el,
  enumOf,
  example,
  flag,
  icon,
  INLINE,
  listOf,
  PHRASING,
  PHRASING_STATIC,
  record,
  rows,
  s,
  text,
  zicon,
} from "./shared";

type Props = Record<string, JsonValue>;
const PLACEHOLDER = text("Texto de ejemplo mientras está vacío.");
const START = text("Con qué empieza.");
const LOCALE = text("Idioma del formato (es, en-US…). Sin él, el de la página.");
const STRINGS = (description: string): JsonSchema => ({ type: "array", items: { type: "string" }, "x-control": "json", description });
const number = (description: string): JsonSchema => ({ type: "number", "x-control": "number", description });
const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
const finite = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
const px = (size: unknown) => ICON[oneOf(size, SIZES, "md")];

/** Botón con icono dentro de un campo. */
const action = (name: string, size: number, label: string, more: Record<string, string | boolean | undefined> = {}, type = "") =>
  h("button", { type: "button", class: `z-input__action${type}`, "aria-label": label, title: label, ...more }, zicon(name, size));
const chip = (value: string, size: number, label?: string) =>
  h(
    "span",
    { class: "z-tags__tag", tabindex: label === undefined ? undefined : "-1", "data-value": value },
    h("span", { class: "z-tags__text" }, value),
    label
      ? h("button", { type: "button", class: "z-tags__remove", tabindex: "-1", "aria-label": label, title: label }, zicon("x-mark", size))
      : null,
  );

const MASKS = Object.keys(MASK_PRESETS);
const GROUP = ["InputGroup"];
/** El control de un InputGroup: el campo sin su recuadro, que lo pone el grupo. */
const grouped = (ctx: Parameters<typeof control>[0]) => {
  const own = control(ctx);
  const { props } = ctx;
  return {
    name: s(props.name),
    placeholder: s(props.placeholder),
    autocomplete: s(props.autoComplete),
    "aria-label": s(props.ariaLabel),
    disabled: props.disabled === true || ctx.parent?.props.disabled === true,
    id: own.id,
    required: own.required,
    "aria-invalid": flag(own.invalid),
    "aria-describedby": own.describedBy,
    class: "z-input-group__control",
  };
};
const GROUPED: Record<string, JsonSchema> = {
  name: NAME,
  placeholder: PLACEHOLDER,
  defaultValue: START,
  autoComplete: AUTOCOMPLETE,
  ariaLabel: ARIA,
  required: REQUIRED,
  disabled: DISABLED,
};
const MENTION: Record<string, JsonSchema> = {
  id: text("Identificador: lo que se guarda."),
  label: text("Nombre que se lee."),
  description: text("Segunda línea."),
};

export const CONTROL_BLOCKS: BlockSpec[] = [
  {
    type: "CheckboxGroup",
    package: "zui",
    icon: "check-circle",
    categories: BLOCK,
    wasPreset: true,
    required: ["options"],
    slots: {
      label: { ...PHRASING_STATIC, required: true },
      description: PHRASING,
      selectAll: PHRASING_STATIC,
      error: PHRASING,
    },
    props: {
      options: listOf(
        {
          label: text("Texto que se lee."),
          value: text("Valor que se envía."),
          description: text("Segunda línea."),
          disabled: bool(false, "No se puede elegir."),
        },
        ["label", "value"],
        "Casillas, en orden.",
      ),
      defaultValue: STRINGS("Valores marcados al empezar."),
      name: NAME,
      orientation: true,
      variant: true,
      invalid: true,
      disabled: DISABLED,
    },
    a11y: [{ rule: "required-text", slot: "label", message: "un grupo de casillas necesita título" }],
    render: ({ props, slot, has, id }) => {
      const list = rows(props.options);
      const chosen = strings(props.defaultValue);
      const invalid = props.invalid === true || has("error");
      const disabled = props.disabled === true;
      const usable = list.filter((o) => o.disabled !== true).map(optionValue);
      const on = usable.filter((value) => chosen.includes(value)).length;
      const described = [has("description") && `${id}-description`, has("error") && `${id}-error`].filter(Boolean).join(" ");
      return h(
        "fieldset",
        {
          class: "z-checkgroup",
          "data-orientation": oneOf(props.orientation, ["vertical", "horizontal"], "vertical"),
          "data-variant": props.variant === "card" ? "card" : undefined,
          "data-invalid": flag(invalid),
          "aria-describedby": described || undefined,
          disabled,
        },
        h("legend", { class: "z-checkgroup__legend" }, ...slot("label")),
        has("description") ? h("p", { id: `${id}-description`, class: "z-checkgroup__description" }, ...slot("description")) : null,
        has("selectAll")
          ? check({
              all: true,
              checked: on > 0 && on === usable.length ? true : on > 0 ? "indeterminate" : false,
              value: "on",
              children: slot("selectAll"),
              description: [],
              disabled,
            })
          : null,
        h(
          "div",
          { class: "z-checkgroup__items" },
          ...list.map((o) =>
            check({
              checked: chosen.includes(optionValue(o)),
              value: optionValue(o),
              children: [s(o.label) ?? optionValue(o)],
              description: s(o.description) ? [s(o.description)] : [],
              name: props.name,
              marked: invalid,
              disabled: disabled || o.disabled === true,
              card: props.variant === "card",
            }),
          ),
        ),
        has("error") ? h("p", { id: `${id}-error`, class: "z-field__error", role: "alert" }, ...slot("error")) : null,
      );
    },
  },
  {
    type: "SearchInput",
    package: "zui",
    icon: "magnifying-glass",
    categories: CONTROL,
    wasPreset: true,
    props: {
      placeholder: true,
      defaultValue: START,
      name: NAME,
      ariaLabel: text("Nombre accesible. Sin él, el texto de ejemplo."),
      size: true,
      clearLabel: true,
      loading: true,
      disabled: DISABLED,
    },
    render: (ctx) => {
      const { props } = ctx;
      const own = control(ctx);
      const size = oneOf(props.size, SIZES, "md");
      const placeholder = s(props.placeholder) ?? "Search";
      const value = s(props.defaultValue) ?? "";
      const disabled = props.disabled === true;
      return h(
        "span",
        { class: "z-input z-input--search", "data-size": size, "data-disabled": flag(disabled) },
        h("span", { class: "z-input__icon" }, zicon("magnifying-glass", ICON[size])),
        h("input", {
          "aria-label": s(props.ariaLabel) ?? (own.id ? undefined : placeholder),
          name: s(props.name),
          id: own.id,
          required: own.required,
          disabled,
          "aria-invalid": flag(own.invalid),
          "aria-describedby": own.describedBy,
          type: "search",
          placeholder,
          value,
          class: "z-input__control",
        }),
        props.loading === true
          ? h("span", { class: "z-input__trailing" }, h("span", { class: "z-input__spinner", "aria-hidden": "true" }))
          : value && !disabled
            ? action("x-mark", ICON[size], s(props.clearLabel) ?? "Clear search")
            : null,
      );
    },
  },
  {
    type: "NumberInput",
    package: "zui",
    icon: "calculator",
    categories: CONTROL,
    wasPreset: true,
    props: {
      defaultValue: number("Con qué empieza."),
      min: true,
      max: true,
      step: true,
      largeStep: true,
      formatOptions: {
        type: "object",
        additionalProperties: false,
        properties: {
          style: enumOf(["decimal", "currency", "percent", "unit"], "decimal", "Número, moneda, tanto por ciento o medida."),
          currency: text("Moneda (EUR, USD…), con «currency»."),
          unit: text("Medida (kilogram, liter…), con «unit»."),
          minimumFractionDigits: count("Mínimo de decimales."),
          maximumFractionDigits: count("Máximo de decimales."),
        },
        "x-control": "json",
        description: "Formato del número.",
      },
      locale: LOCALE,
      controls: true,
      wheel: true,
      incrementLabel: true,
      decrementLabel: true,
      name: NAME,
      ariaLabel: ARIA,
      size: true,
      invalid: true,
      required: REQUIRED,
      disabled: DISABLED,
      readOnly: true,
    },
    render: (ctx) => {
      const { props, id, lang } = ctx;
      const own = control(ctx);
      const size = oneOf(props.size, SIZES, "md");
      const controls = oneOf(props.controls, ["end", "split", "stacked", "none"], "end");
      const [value, min, max, big] = [props.defaultValue, props.min, props.max, props.largeStep].map(finite);
      const step = finite(props.step) ?? 1;
      const format = Object.keys(record(props.formatOptions)).length
        ? (record(props.formatOptions) as Intl.NumberFormatOptions)
        : undefined;
      const locale = s(props.locale);
      const disabled = props.disabled === true;
      const target = own.id ?? `${id}-input`;
      const shown = formatNumber(value ?? null, locale ?? lang, format);
      const stacked = controls === "stacked";
      const button = (up: boolean) => {
        const label = (up ? s(props.incrementLabel) : s(props.decrementLabel)) ?? (up ? "Increase" : "Decrease");
        const end = value !== undefined && (up ? max !== undefined && value >= max : min !== undefined && value <= min);
        return h(
          "button",
          {
            type: "button",
            class: "z-input__action z-number__step",
            "data-step": up ? "up" : "down",
            tabindex: "-1",
            "aria-label": label,
            "aria-controls": target,
            disabled: disabled || props.readOnly === true || end,
          },
          zicon(stacked ? (up ? "chevron-up" : "chevron-down") : up ? "plus" : "minus", stacked ? ICON[size] - 2 : ICON[size]),
        );
      };
      return h(
        "span",
        {
          class: "z-input z-number",
          "data-size": size,
          "data-controls": controls,
          "data-invalid": flag(own.invalid),
          "data-disabled": flag(disabled),
          "data-value": num(value),
          "data-min": num(min),
          "data-max": num(max),
          "data-step": step === 1 ? undefined : String(step),
          "data-large-step": num(big),
          "data-locale": locale,
          "data-format": format ? JSON.stringify(format) : undefined,
          "data-wheel": flag(props.wheel),
        },
        controls === "split" ? button(false) : null,
        h("input", {
          "aria-label": s(props.ariaLabel),
          id: target,
          required: own.required,
          "aria-invalid": flag(own.invalid),
          "aria-describedby": own.describedBy,
          type: "text",
          role: "spinbutton",
          inputmode: step % 1 === 0 && (min ?? 0) >= 0 && format?.style !== "percent" ? "numeric" : "decimal",
          autocomplete: "off",
          autocorrect: "off",
          spellcheck: "false",
          disabled,
          readonly: props.readOnly === true,
          "aria-valuenow": num(value),
          "aria-valuemin": num(min),
          "aria-valuemax": num(max),
          "aria-valuetext": value === undefined ? undefined : shown,
          class: "z-input__control z-number__input",
          value: shown,
        }),
        controls === "split" ? button(true) : null,
        stacked ? h("span", { class: "z-number__steps" }, button(true), button(false)) : null,
        controls === "end" ? h("span", { class: "z-number__steps", "data-layout": "row" }, button(false), button(true)) : null,
        s(props.name) ? h("input", { type: "hidden", name: s(props.name), value: num(value) ?? "" }) : null,
      );
    },
  },
  {
    type: "Slider",
    package: "zui",
    icon: "adjustments-horizontal",
    categories: CONTROL,
    wasPreset: true,
    props: {
      defaultValue: {
        type: "array",
        items: { type: "number" },
        default: [0],
        "x-control": "json",
        description: "Un valor, o dos para un rango.",
      },
      min: true,
      max: true,
      step: true,
      orientation: true,
      inverted: true,
      origin: true,
      size: true,
      marks: {
        anyOf: [{ type: "boolean" }, listOf({ value: number("Dónde va."), label: text("Texto de la marca.") }, ["value"])],
        "x-control": "json",
        description: "Marcas de la pista: `true` para una por paso, o su lista con texto.",
      },
      ariaLabel: ARIA,
      thumbLabels: STRINGS("Nombre de cada tirador, si hay dos."),
      name: NAME,
      disabled: DISABLED,
    },
    render: (ctx) => {
      const { props } = ctx;
      const own = control(ctx);
      const min = finite(props.min) ?? 0;
      const max = Math.max(min, finite(props.max) ?? 100);
      const step = (finite(props.step) ?? 1) > 0 ? (finite(props.step) ?? 1) : 1;
      const given = (Array.isArray(props.defaultValue) ? props.defaultValue : []).map(finite).filter((v) => v !== undefined);
      const values = (given.length ? given : [min]).map((v) => snap(v, min, max, step));
      const vertical = props.orientation === "vertical";
      const inverted = props.inverted === true;
      const disabled = props.disabled === true;
      const centered = props.origin === "center" && values.length === 1;
      const middle = (min + max) / 2;
      const lowest = values.length > 1 ? Math.min(...values) : centered ? Math.min(middle, values[0] as number) : min;
      const highest = centered ? Math.max(middle, values[0] as number) : Math.max(...values, min);
      const start = vertical ? (inverted ? "top" : "bottom") : inverted ? "inset-inline-end" : "inset-inline-start";
      // shortcut: con `true`, como mucho 101 marcas; una por paso en un recorrido mayor no se distinguiría.
      const all = Array.from({ length: Math.min(100, Math.floor((max - min) / step)) + 1 }, (_, i) => ({
        value: snap(min + i * step, min, max, step),
      }));
      const marks: Props[] = props.marks === true ? all : rows(props.marks);
      const names = strings(props.thumbLabels);
      const at = (value: number, more = "") => `calc(${percent(value, min, max) / 100} * (100% - var(--z-slider-thumb))${more})`;
      return h(
        "span",
        {
          class: "z-slider",
          "data-size": oneOf(props.size, ["sm", "md"], "md"),
          "data-orientation": vertical ? "vertical" : "horizontal",
          "data-min": String(min),
          "data-max": String(max),
          "data-step": String(step),
          "data-value": values.join(","),
          "data-disabled": disabled ? "" : undefined,
          "data-inverted": inverted ? "" : undefined,
          "data-origin": centered ? "center" : undefined,
          "data-marks": marks.length ? (marks.some((m) => s(m.label)) ? "labels" : "") : undefined,
        },
        h("span", { class: "z-slider__track" }, h("span", { class: "z-slider__range" })),
        marks.length
          ? h(
              "span",
              { class: "z-slider__marks", "aria-hidden": "true" },
              ...marks.map((mark) => {
                const value = finite(mark.value) ?? min;
                return h(
                  "span",
                  {
                    class: "z-slider__mark",
                    "data-value": String(value),
                    "data-in-range": value >= lowest && value <= highest ? "" : undefined,
                    s: { [start]: at(value, " + var(--z-slider-thumb) / 2") },
                  },
                  s(mark.label) ? h("span", { class: "z-slider__mark-label" }, s(mark.label)) : null,
                );
              }),
            )
          : null,
        ...values.map((value, i) => {
          const label = names[i] ?? s(props.ariaLabel);
          return h("span", {
            class: "z-slider__thumb",
            role: "slider",
            tabindex: disabled ? "-1" : "0",
            "aria-label": label,
            "aria-labelledby": label ? undefined : own.label,
            "aria-describedby": own.describedBy,
            "aria-valuemin": String(min),
            "aria-valuemax": String(max),
            "aria-valuenow": String(value),
            "aria-orientation": vertical ? "vertical" : "horizontal",
            "aria-disabled": flag(disabled),
            "data-disabled": disabled ? "" : undefined,
            s: { position: "absolute", [start]: at(value) },
          });
        }),
        ...(s(props.name)
          ? values.map((value) => h("input", { type: "hidden", name: s(props.name), value: String(value), disabled }))
          : []),
      );
    },
  },
  {
    type: "OTPInput",
    package: "zui",
    icon: "finger-print",
    categories: BLOCK,
    wasPreset: true,
    props: {
      label: { ...text("Nombre accesible. Sin él, la etiqueta del campo."), default: undefined } as JsonSchema,
      length: { type: "integer", minimum: 1, maximum: 12, default: 6, "x-control": "number", description: "Cuántas casillas." },
      groups: {
        type: "array",
        items: { type: "integer", minimum: 1 },
        "x-control": "json",
        description: "Casillas de cada grupo: [3, 3].",
      },
      mode: true,
      variant: true,
      size: true,
      mask: true,
      placeholder: true,
      defaultValue: START,
      status: true,
      name: NAME,
      invalid: true,
      disabled: DISABLED,
    },
    render: (ctx) => {
      const { props } = ctx;
      const own = control(ctx);
      const length = Math.min(12, Math.max(1, Math.floor(finite(props.length) ?? 6)));
      const mode = props.mode === "text" ? "text" : "numeric";
      const variant = oneOf(props.variant, ["default", "matrix", "glass"], "default");
      const status = oneOf(props.status, [...OTP_STATUSES], "idle");
      const settled = status === "verifying" || status === "verified";
      const mask = props.mask === true;
      const code = otpClean(s(props.defaultValue) ?? "", mode).slice(0, length);
      const breaks = otpBreaks(
        length,
        (Array.isArray(props.groups) ? props.groups : []).filter((n): n is number => typeof n === "number"),
      );
      const cell = (i: number) =>
        h("input", {
          class: "z-otp__cell",
          type: mask ? "password" : "text",
          inputmode: mode === "numeric" ? "numeric" : "text",
          autocomplete: i === 0 ? "one-time-code" : "off",
          maxlength: String(length),
          value: code[i] ?? "",
          disabled: props.disabled === true,
          readonly: settled,
          placeholder: s(props.placeholder),
          "aria-label": `Character ${i + 1} of ${length}`,
          "aria-invalid": flag(own.invalid || status === "error"),
          "data-filled": variant === "glass" && code[i] ? "" : undefined,
          s: variant === "glass" ? { "--z-otp-i": i } : undefined,
        });
      const slot = (i: number) =>
        h(
          "span",
          { class: "z-otp__slot", "data-filled": code[i] ? "" : undefined, s: { "--z-otp-k": i } },
          cell(i),
          h(
            "span",
            { class: "z-otp__dots", "aria-hidden": "true" },
            ...matrixGlyph(code[i], mask).map((dot) =>
              h("i", { class: "z-otp__lit", s: { "--z-otp-x": dot.x, "--z-otp-y": dot.y, "--z-otp-i": dot.i } }),
            ),
          ),
        );
      const label = s(props.label) ?? (own.label ? undefined : "Verification code");
      return h(
        "div",
        {
          role: "group",
          "aria-label": label,
          "aria-labelledby": label ? undefined : own.label,
          "aria-describedby": own.describedBy,
          "aria-busy": flag(status === "verifying"),
          class: "z-otp",
          "data-variant": variant === "default" ? undefined : variant,
          "data-size": oneOf(props.size, ["md", "lg"], "md"),
          "data-mode": mode,
          "data-status": status === "idle" ? undefined : status,
          "data-invalid": flag(own.invalid),
          "data-complete": variant === "glass" && code.length === length ? "" : undefined,
        },
        ...Array.from({ length }, (_, i): VNode[] => [
          breaks.has(i) ? h("span", { class: "z-otp__separator", "aria-hidden": "true" }) : null,
          variant === "matrix" ? slot(i) : cell(i),
        ]).flat(),
        variant === "glass" ? h("span", { class: "z-otp__glow", "aria-hidden": "true" }) : null,
        s(props.name) ? h("input", { type: "hidden", name: s(props.name), value: code }) : null,
        variant === "matrix" ? h("span", { class: "z-otp__seal", "aria-hidden": "true" }) : null,
        variant === "matrix" ? h("span", { class: "z-otp__label" }, OTP_LABELS.verified) : null,
      );
    },
  },
  {
    type: "DateInput",
    package: "zui",
    icon: "calendar",
    categories: CONTROL,
    wasPreset: true,
    props: {
      type: true,
      defaultValue: text("Con qué empieza (2027-03-15, 09:30…)."),
      min: true,
      max: true,
      name: NAME,
      ariaLabel: ARIA,
      pickerLabel: true,
      size: true,
      invalid: true,
      required: REQUIRED,
      disabled: DISABLED,
    },
    render: (ctx) => {
      const { props } = ctx;
      const own = control(ctx);
      const size = oneOf(props.size, SIZES, "md");
      const type = oneOf(props.type, ["date", "time", "datetime-local", "month"], "date");
      const disabled = props.disabled === true;
      return h(
        "span",
        { class: "z-input z-input--date", "data-size": size, "data-invalid": flag(own.invalid), "data-disabled": flag(disabled) },
        h("input", {
          name: s(props.name),
          min: s(props.min),
          max: s(props.max),
          value: s(props.defaultValue),
          "aria-label": s(props.ariaLabel),
          disabled,
          id: own.id,
          required: own.required,
          "aria-invalid": flag(own.invalid),
          "aria-describedby": own.describedBy,
          type,
          class: "z-input__control",
        }),
        action(type === "time" ? "clock" : "calendar", ICON[size], s(props.pickerLabel) ?? "Open picker", { disabled }),
      );
    },
  },
  {
    type: "FileUpload",
    package: "zui",
    icon: "arrow-up-tray",
    categories: BLOCK,
    wasPreset: true,
    // Los archivos que se eligen los recibe la aplicación: sin ella, los guarda el campo nativo.
    markup: true,
    slots: { label: PHRASING_STATIC, hint: PHRASING_STATIC },
    props: {
      accept: true,
      multiple: true,
      maxSize: true,
      icon: true,
      layout: true,
      sortable: true,
      cover: true,
      showFiles: bool(true, "Lista lo que se ha elegido."),
      size: true,
      name: NAME,
      invalid: true,
      required: REQUIRED,
      disabled: DISABLED,
    },
    render: (ctx) => {
      const { props, slot, has, id } = ctx;
      const own = control(ctx);
      const grid = props.layout === "grid";
      const size = oneOf(props.size, ["md", "lg"], "md");
      const disabled = props.disabled === true;
      return h(
        "label",
        {
          class: "z-upload",
          "data-layout": grid ? "grid" : undefined,
          "data-size": size,
          "data-sortable": grid && props.sortable === true ? "" : undefined,
          "data-cover": grid && props.cover === true ? "" : undefined,
          "data-max-size": num(props.maxSize),
          "data-invalid": flag(own.invalid),
          "data-disabled": flag(disabled),
        },
        h("input", {
          id: own.id,
          class: "z-upload__input z-sr-only",
          type: "file",
          name: s(props.name),
          accept: s(props.accept),
          multiple: props.multiple === true,
          required: own.required,
          disabled,
          "aria-labelledby": [own.label, `${id}-label`].filter(Boolean).join(" "),
          "aria-invalid": flag(own.invalid),
          "aria-describedby": [has("hint") && `${id}-hint`, own.describedBy].filter(Boolean).join(" ") || undefined,
        }),
        h("span", { class: "z-upload__icon" }, zicon(s(props.icon) ?? "arrow-up-tray", size === "lg" ? 24 : 20)),
        h(
          "span",
          { class: "z-upload__label", id: `${id}-label` },
          ...(has("label") ? slot("label") : ["Drop files here or click to browse"]),
        ),
        has("hint") ? h("span", { class: "z-upload__hint", id: `${id}-hint` }, ...slot("hint")) : null,
        grid || props.showFiles !== false ? h("ul", { class: grid ? "z-upload__files z-upload__grid" : "z-upload__files" }) : null,
      );
    },
  },
  {
    type: "InputGroup",
    package: "zui",
    icon: "pencil",
    categories: INLINE,
    layout: true,
    wasPreset: true,
    children: { types: ["InputGroupAddon", "InputGroupInput", "InputGroupTextarea"] },
    props: { size: true, invalid: bool(false, "Borde de error."), disabled: DISABLED },
    render: (ctx) => {
      const { props, children } = ctx;
      return h(
        "div",
        {
          class: "z-input-group",
          "data-size": oneOf(props.size, SIZES, "md"),
          "data-invalid": flag(control(ctx).invalid),
          "data-disabled": flag(props.disabled),
        },
        ...children,
      );
    },
  },
  {
    type: "InputGroupAddon",
    package: "zui",
    icon: "tag",
    categories: INLINE,
    parents: GROUP,
    children: { accepts: ["phrasing"], types: ["InputGroupText"] },
    props: {
      align: enumOf(["inline-start", "inline-end", "block-start", "block-end"], "inline-start", "Al inicio, al final, encima o debajo."),
      variant: enumOf(["plain", "segment"], "plain", "Dentro del recuadro, o en un tramo con fondo y separador."),
    },
    render: ({ props, children }) =>
      h(
        "div",
        {
          class: "z-input-group__addon",
          "data-align": oneOf(props.align, ["inline-start", "inline-end", "block-start", "block-end"], "inline-start"),
          "data-variant": oneOf(props.variant, ["plain", "segment"], "plain"),
        },
        ...children,
      ),
  },
  {
    type: "InputGroupText",
    package: "zui",
    icon: "language",
    categories: INLINE,
    parents: ["InputGroupAddon"],
    children: PHRASING_STATIC,
    props: {},
    render: ({ children }) => h("span", { class: "z-input-group__text" }, ...children),
  },
  {
    type: "InputGroupInput",
    package: "zui",
    icon: "pencil",
    categories: CONTROL,
    parents: GROUP,
    props: {
      type: enumOf(["text", "email", "tel", "url", "number", "search"], "text", "Qué se escribe en él."),
      inputMode: enumOf(["text", "decimal", "numeric", "tel", "search", "email", "url"], "text", "Teclado del móvil."),
      ...GROUPED,
    },
    render: (ctx) =>
      h("input", {
        ...grouped(ctx),
        type: oneOf(ctx.props.type, ["email", "tel", "url", "number", "search"], "") || undefined,
        inputmode: oneOf(ctx.props.inputMode, ["decimal", "numeric", "tel", "search", "email", "url"], "") || undefined,
        value: s(ctx.props.defaultValue),
      }),
  },
  {
    type: "InputGroupTextarea",
    package: "zui",
    icon: "bars-3-bottom-left",
    categories: CONTROL,
    parents: GROUP,
    props: { rows: { type: "integer", minimum: 1, default: 3, "x-control": "number", description: "Alto, en líneas." }, ...GROUPED },
    render: (ctx) =>
      h("textarea", { ...grouped(ctx), rows: num(ctx.props.rows) ?? "3", "data-multiline": "" }, s(ctx.props.defaultValue) ?? null),
  },
  {
    type: "ThemeSwitch",
    package: "zui",
    icon: "moon",
    categories: CONTROL,
    wasPreset: true,
    props: { defaultValue: true, label: true, size: true, disabled: DISABLED },
    render: ({ props }) => {
      const state = oneOf(props.defaultValue, ["dark", "light"], "dark");
      return h(
        "button",
        {
          type: "button",
          role: "switch",
          "aria-label": s(props.label) ?? "Dark theme",
          "aria-checked": String(state === "dark"),
          class: "z-theme-switch",
          "data-state": state,
          "data-size": oneOf(props.size, SIZES, "md"),
          disabled: props.disabled === true,
        },
        h(
          "span",
          { class: "z-theme-switch__thumb", "aria-hidden": "true" },
          h("span", { class: "z-theme-switch__rim" }),
          h(
            "span",
            { class: "z-theme-switch__icon" },
            ...themeSwitchParticles().map((p) =>
              h("span", {
                class: "z-theme-switch__px",
                s: {
                  "--z-mx": p.moon.x,
                  "--z-my": p.moon.y,
                  "--z-mo": p.moon.tone,
                  "--z-sx": p.sun.x,
                  "--z-sy": p.sun.y,
                  "--z-so": p.sun.tone,
                },
              }),
            ),
          ),
        ),
      );
    },
  },
  {
    type: "Combobox",
    package: "zui",
    icon: "magnifying-glass",
    categories: CONTROL,
    wasPreset: true,
    required: ["options"],
    props: {
      options: options({ icon: icon() }),
      placeholder: true,
      defaultValue: {
        anyOf: [{ type: "string" }, { type: "array", items: { type: "string" } }],
        "x-control": "json",
        description: "Valor elegido al empezar, o su lista con varias.",
      },
      multiple: true,
      maxSelected: true,
      allowCustomValue: true,
      clearable: true,
      icon: true,
      emptyText: true,
      clearLabel: true,
      toggleLabel: true,
      name: NAME,
      ariaLabel: ARIA,
      size: true,
      invalid: true,
      required: REQUIRED,
      disabled: DISABLED,
    },
    render: (ctx) => {
      const { props, id } = ctx;
      const own = control(ctx);
      const size = oneOf(props.size, SIZES, "md");
      const list = rows(props.options);
      const multiple = props.multiple === true;
      const values = multiple ? strings(props.defaultValue) : s(props.defaultValue) ? [props.defaultValue as string] : [];
      const all = flatOptions(list);
      const nameOf = (value: string) => s(all.find((o) => optionValue(o) === value)?.label) ?? value;
      const picked = multiple ? undefined : all.find((o) => optionValue(o) === values[0]);
      const name = s(props.ariaLabel);
      const disabled = props.disabled === true;
      const shown = s(picked?.icon) ?? s(props.icon);
      const clear = s(props.clearLabel) ?? "Clear selection";
      const toggle = s(props.toggleLabel) ?? "Show options";
      const field = s(props.name);
      return h(
        "span",
        {
          class: "z-input z-combobox",
          "data-size": size,
          "data-state": "closed",
          "data-invalid": flag(own.invalid),
          "data-disabled": flag(disabled),
          "data-value": values.length ? values.join(",") : undefined,
          "data-multiple": flag(multiple),
          "data-custom": flag(props.allowCustomValue),
          "data-max-selected": num(props.maxSelected),
          "data-name": multiple ? field : undefined,
          "data-empty-text": s(props.emptyText) === "No results" ? undefined : s(props.emptyText),
        },
        shown ? h("span", { class: "z-input__icon" }, zicon(shown, ICON[size])) : null,
        ...(multiple
          ? values.map((value) => {
              const label = `Remove ${nameOf(value)}`;
              return h(
                "span",
                { class: "z-tags__tag", "data-value": value },
                h("span", { class: "z-tags__text" }, nameOf(value)),
                disabled
                  ? null
                  : h(
                      "button",
                      { type: "button", class: "z-tags__remove", tabindex: "-1", "aria-label": label, title: label },
                      zicon("x-mark", ICON[size] - 2),
                    ),
              );
            })
          : []),
        h("input", {
          id: own.id,
          required: own.required,
          "aria-invalid": flag(own.invalid),
          "aria-describedby": own.describedBy,
          type: "text",
          role: "combobox",
          class: "z-input__control",
          "aria-label": name,
          "aria-autocomplete": "list",
          "aria-expanded": "false",
          "aria-controls": `${id}-list`,
          autocomplete: "off",
          autocapitalize: "none",
          spellcheck: "false",
          placeholder: s(props.placeholder),
          disabled,
          value: multiple ? "" : values[0] ? nameOf(values[0]) : "",
        }),
        ...(field && multiple ? values.map((value) => h("input", { type: "hidden", name: field, value })) : []),
        field && !multiple ? h("input", { type: "hidden", name: field, value: values[0] ?? "" }) : null,
        props.clearable === true && !disabled ? action("x-mark", ICON[size], clear, { tabindex: "-1", hidden: values.length === 0 }) : null,
        h(
          "button",
          {
            type: "button",
            class: "z-input__action z-combobox__toggle",
            "aria-label": toggle,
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
          h(
            "div",
            {
              id: `${id}-list`,
              role: "listbox",
              class: "z-listbox__viewport",
              "aria-label": name,
              "aria-labelledby": name ? undefined : own.label,
              "aria-multiselectable": flag(multiple),
            },
            ...listRows(id, list, (o) => listOption(o, values.includes(optionValue(o)), size, { id: `${id}-${optionValue(o)}` })),
          ),
        ),
      );
    },
  },
  {
    type: "Listbox",
    package: "zui",
    icon: "list-bullet",
    categories: BLOCK,
    wasPreset: true,
    required: ["options"],
    props: {
      options: options({ icon: icon(), description: text("Segunda línea.") }),
      selectionMode: true,
      defaultValue: {
        anyOf: [{ type: "string" }, { type: "array", items: { type: "string" } }],
        "x-control": "json",
        description: "Valor elegido al empezar, o su lista con varias.",
      },
      label: text("Nombre accesible, si no va en un campo con etiqueta."),
      orientation: true,
      size: true,
      name: NAME,
      emptyText: true,
      invalid: true,
      disabled: DISABLED,
    },
    render: (ctx) => {
      const { props, id } = ctx;
      const own = control(ctx);
      const size = oneOf(props.size, SIZES, "md");
      const list = rows(props.options);
      const all = flatOptions(list);
      const multiple = props.selectionMode === "multiple";
      const values = multiple ? strings(props.defaultValue) : s(props.defaultValue) ? [props.defaultValue as string] : [];
      const orientation = oneOf(props.orientation, ["vertical", "horizontal"], "vertical");
      const disabled = props.disabled === true;
      const usable = all.filter((o) => !disabled && o.disabled !== true);
      const stop = usable.find((o) => values.includes(optionValue(o))) ?? usable[0];
      const root = own.id ?? `${id}-list`;
      const label = s(props.label);
      const field = s(props.name);
      return h(
        "div",
        {
          class: "z-listbox",
          "data-inline": "",
          "data-size": size,
          "data-orientation": orientation,
          "data-multiple": flag(multiple),
          "data-invalid": flag(own.invalid),
          "data-disabled": flag(disabled),
          "data-name": field,
        },
        h(
          "div",
          {
            id: root,
            role: "listbox",
            class: "z-listbox__viewport",
            "aria-label": label,
            "aria-labelledby": label ? undefined : own.label,
            "aria-describedby": own.describedBy,
            "aria-invalid": flag(own.invalid),
            "aria-multiselectable": flag(multiple),
            "aria-orientation": orientation,
            "aria-disabled": flag(disabled),
          },
          ...listRows(root, list, (o) =>
            listOption({ ...o, disabled: disabled || o.disabled === true }, values.includes(optionValue(o)), size, {
              id: `${root}-${all.indexOf(o)}`,
              tabindex: o === stop ? "0" : "-1",
              "data-label": s(o.label) ?? optionValue(o),
            }),
          ),
        ),
        all.length ? null : h("div", { class: "z-listbox__empty" }, s(props.emptyText) ?? "No options"),
        ...(field ? values.map((value) => h("input", { type: "hidden", name: field, value })) : []),
      );
    },
  },
  {
    type: "TagsInput",
    package: "zui",
    icon: "tag",
    categories: CONTROL,
    wasPreset: true,
    props: {
      defaultValue: STRINGS("Etiquetas con las que empieza."),
      placeholder: PLACEHOLDER,
      delimiters: STRINGS("Caracteres que crean una etiqueta, además de Intro. Sin ellos, la coma."),
      max: count("Máximo de etiquetas."),
      maxLength: count("Máximo de caracteres de cada una."),
      allowDuplicates: true,
      addOnBlur: true,
      addOnPaste: true,
      name: NAME,
      ariaLabel: ARIA,
      size: true,
      invalid: true,
      readOnly: true,
      disabled: DISABLED,
    },
    render: (ctx) => {
      const { props } = ctx;
      const own = control(ctx);
      const size = oneOf(props.size, SIZES, "md");
      const tags = strings(props.defaultValue);
      const disabled = props.disabled === true;
      const readOnly = props.readOnly === true;
      const max = finite(props.max);
      const full = max !== undefined && tags.length >= max;
      const field = s(props.name);
      const delimiters = strings(props.delimiters);
      return h(
        "div",
        {
          class: "z-input z-tags",
          "data-size": size,
          "data-invalid": flag(own.invalid),
          "data-disabled": flag(disabled),
          "data-max": num(max),
          "data-max-length": num(props.maxLength),
          "data-delimiters": (delimiters.length ? delimiters : [","]).join(""),
          "data-name": field,
          "data-allow-duplicates": flag(props.allowDuplicates),
          "data-readonly": flag(readOnly),
          "data-no-blur": props.addOnBlur === false ? "" : undefined,
          "data-no-paste": props.addOnPaste === false ? "" : undefined,
        },
        ...tags.map((tag) => chip(tag, ICON[size] - 2, disabled || readOnly ? "" : `Remove ${tag}`)),
        h("input", {
          id: own.id,
          required: own.required,
          "aria-describedby": own.describedBy,
          class: "z-input__control z-tags__input",
          type: "text",
          "aria-label": s(props.ariaLabel),
          "aria-invalid": flag(own.invalid),
          autocomplete: "off",
          enterkeyhint: "enter",
          placeholder: full ? undefined : s(props.placeholder),
          disabled,
          readonly: readOnly || full,
          maxlength: num(props.maxLength),
          value: "",
        }),
        h("span", { class: "z-sr-only", role: "status" }),
        ...(field ? tags.map((tag) => h("input", { type: "hidden", name: field, value: tag })) : []),
      );
    },
  },
  {
    type: "Editable",
    package: "zui",
    icon: "pencil-square",
    categories: BLOCK,
    wasPreset: true,
    required: ["label"],
    props: {
      label: text("Qué es: el nombre accesible del campo."),
      defaultValue: true,
      placeholder: true,
      activationMode: true,
      controls: true,
      multiline: true,
      size: true,
      submitOnBlur: true,
      maxLength: true,
      name: NAME,
      required: true,
      disabled: DISABLED,
      hint: true,
      editLabel: true,
      saveLabel: true,
      cancelLabel: true,
    },
    a11y: [{ rule: "name", props: ["label"], message: "un texto editable necesita `label`" }],
    render: ({ props, id }) => {
      const size = oneOf(props.size, SIZES, "md");
      const label = s(props.label) ?? "";
      const value = typeof props.defaultValue === "string" ? props.defaultValue : "";
      const placeholder = s(props.placeholder) ?? "Empty";
      const mode = oneOf(props.activationMode, ["click", "focus", "dblclick", "none"], "click");
      const multiline = props.multiline === true;
      const disabled = props.disabled === true;
      const own = {
        class: "z-editable__input",
        hidden: true,
        "aria-label": label,
        maxlength: num(props.maxLength),
        required: props.required === true,
        disabled,
        placeholder,
      };
      const button = (act: string, name: string, tip: string, text: string, off = false) =>
        h(
          "button",
          {
            type: "button",
            class: "z-btn z-btn--ghost z-btn--icon",
            "data-size": "sm",
            "data-action": act,
            "aria-label": text,
            title: tip,
            disabled: off,
          },
          zicon(name, px(size)),
        );
      const edit = s(props.editLabel) ?? "Edit";
      const save = s(props.saveLabel) ?? "Save";
      const cancel = s(props.cancelLabel) ?? "Cancel";
      return h(
        "div",
        {
          class: "z-editable",
          "data-size": size,
          "data-state": "preview",
          "data-activation": mode,
          "data-multiline": flag(multiline),
          "data-disabled": flag(disabled),
          "data-required": flag(props.required),
          "data-keep": props.submitOnBlur === false ? "" : undefined,
          "data-value": value,
          "data-placeholder": placeholder,
        },
        h("span", { id: `${id}-hint`, class: "z-sr-only" }, s(props.hint) ?? "Press Enter to edit"),
        h(
          "button",
          {
            type: "button",
            class: "z-editable__preview",
            disabled,
            "aria-describedby": mode === "none" ? undefined : `${id}-hint`,
            tabindex: mode === "none" ? "-1" : undefined,
            "data-placeholder": value ? undefined : "",
          },
          h("span", { class: "z-sr-only" }, `${label}: `),
          h("span", { class: "z-editable__text" }, value || placeholder),
        ),
        multiline ? h("textarea", { ...own, rows: "3" }, value || null) : h("input", { ...own, value }),
        props.controls === true
          ? h(
              "span",
              { class: "z-editable__controls" },
              button("edit", "pencil", edit, `${edit} ${label}`, disabled),
              button("save", "check", save, save),
              button("cancel", "x-mark", cancel, cancel),
            )
          : null,
        s(props.name) ? h("input", { type: "hidden", name: s(props.name), value }) : null,
      );
    },
  },
  {
    type: "MaskedInput",
    package: "zui",
    icon: "credit-card",
    categories: CONTROL,
    wasPreset: true,
    required: ["mask"],
    props: {
      mask: text(`Una de serie (${MASKS.join(", ")}) o un patrón: 9 es una cifra, a una letra y * cualquiera de las dos.`),
      defaultValue: text("Con qué empieza, sin los separadores."),
      submit: true,
      formatHint: true,
      formatLabel: true,
      showFormat: true,
      incompleteMessage: true,
      icon: true,
      name: NAME,
      ariaLabel: ARIA,
      size: true,
      invalid: true,
      required: REQUIRED,
      disabled: DISABLED,
    },
    render: (ctx) => {
      const { props, id } = ctx;
      const own = control(ctx);
      const size = oneOf(props.size, SIZES, "md");
      const mask = s(props.mask) ?? "";
      const spec = resolveMask(mask);
      const given = s(props.defaultValue) ?? "";
      const { raw, value } = spec ? applyMask(spec, given) : { raw: given, value: given };
      const formatted = props.submit === "formatted";
      const incomplete = s(props.incompleteMessage);
      const preset = Object.hasOwn(MASK_PRESETS, mask);
      return h(
        "span",
        {
          class: "z-masked",
          "data-size": size,
          "data-mask": preset ? mask : undefined,
          "data-pattern": preset ? undefined : mask,
          "data-incomplete-message": incomplete === "Enter the complete value" ? undefined : incomplete,
        },
        h(
          "span",
          { class: props.showFormat === false ? "z-sr-only" : "z-masked__format", id: `${id}-format` },
          fill(s(props.formatLabel) ?? "Format: {format}", {
            format: s(props.formatHint) ?? spec?.hint ?? (spec ? maskTemplate(spec) : ""),
          }),
        ),
        h(
          "span",
          { class: "z-input", "data-size": size, "data-invalid": flag(own.invalid), "data-disabled": flag(props.disabled) },
          s(props.icon) ? h("span", { class: "z-input__icon" }, zicon(props.icon, ICON[size])) : null,
          h("input", {
            "aria-label": s(props.ariaLabel),
            disabled: props.disabled === true,
            id: own.id,
            required: own.required,
            "aria-invalid": flag(own.invalid),
            "aria-describedby": [`${id}-format`, own.describedBy].filter(Boolean).join(" "),
            type: "text",
            class: "z-input__control",
            inputmode: spec ? (spec.inputMode ?? maskInputMode(spec)) : undefined,
            autocomplete: spec?.autoComplete ?? "off",
            spellcheck: "false",
            autocorrect: "off",
            name: formatted ? s(props.name) : undefined,
            value,
          }),
        ),
        s(props.name) && !formatted ? h("input", { type: "hidden", name: s(props.name), value: raw }) : null,
      );
    },
  },
  {
    type: "Mentions",
    package: "zui",
    icon: "at-symbol",
    categories: BLOCK,
    wasPreset: true,
    required: ["sources"],
    children: { types: ["Textarea", "Input"], max: 1 },
    props: {
      sources: listOf(
        {
          trigger: text("Carácter que abre la lista: @, #…"),
          label: text("Nombre de la lista."),
          items: listOf(MENTION, ["id", "label"], "A quién o qué se puede mencionar."),
        },
        ["trigger", "label", "items"],
        "Listas, una por carácter.",
      ),
    },
    render: ({ props, children }) =>
      h(
        "div",
        { class: "z-mentions" },
        ...children,
        h(
          "script",
          { type: "application/json", "data-props": "" },
          // Dentro de un <script> las entidades no se leen: esos caracteres van con su escape de JSON.
          JSON.stringify({ sources: rows(props.sources) }).replace(/[&<>]/g, (ch) => `\\u00${ch.charCodeAt(0).toString(16)}`),
        ),
      ),
    presets: [
      example(
        "mencionar",
        "Mencionar a alguien",
        el(
          "Mentions",
          {
            sources: [
              {
                trigger: "@",
                label: "People",
                items: [
                  { id: "u1", label: "Ana López", description: "Design" },
                  { id: "u2", label: "Bruno Díaz", description: "Engineering" },
                ],
              },
            ],
          },
          [el("Textarea", { ariaLabel: "Comment", placeholder: "Type @" })],
        ),
      ),
    ],
  },
];
