// Formularios: el campo con su etiqueta, ayuda y error, y los controles que van dentro. Un control toma de su `Field` el id,
// lo obligatorio y el error, como hacen los componentes con su contexto.

import { PASSWORD_LABELS, passwordStrength } from "../../core/password";
import { VALIDITY_KEYS, messageAttribute } from "../../core/validity";
import { type VAttr, type VNode, h } from "../../core/vnode";
import type { BlockSpec, RenderContext } from "../render";
import { oneOf, safeUrl, str } from "../render";
import type { JsonSchema, JsonValue } from "../types";
import { BLOCK, CONTROL, FLOW, PHRASING, PHRASING_STATIC, bool, enumOf, flag, icon, listOf, record, rows, s, text, zicon } from "./shared";

export const ICON = { sm: 14, md: 16, lg: 18 } as const;
export const SIZES = ["sm", "md", "lg"] as const;
const TYPES = ["text", "email", "tel", "url", "number", "search", "date", "time"];
const FIELD_VARIANT = ["filled", "underline"];
export const AUTOCOMPLETE = text("Qué dato es, para que el navegador lo rellene (email, name, street-address…).");
export const ARIA = text("Nombre accesible, si no va en un campo con etiqueta.");
export const NAME = text("Nombre con el que se envía.");
export const REQUIRED = bool(false, "No se puede enviar vacío.");
export const DISABLED = bool(false, "No se puede usar.");
export const count = (description: string): JsonSchema => ({ type: "integer", minimum: 0, "x-control": "number", description });

/** Lo que va entre un campo y su control sin ser ninguno de los dos. */
const WRAPPERS = ["InputGroup", "Mentions"];
/** Lo que un control toma del campo en el que está. */
export function control({ parent, props }: Pick<RenderContext, "parent" | "props">) {
  const near = parent && WRAPPERS.includes(parent.type) ? parent.parent : parent;
  const field = near?.type === "Field" ? near : undefined;
  const error = field?.has("error") ?? false;
  return {
    invalid: typeof props.invalid === "boolean" && props.invalid ? true : error,
    required: props.required === true || field?.props.required === true,
    id: field && `${field.id}-control`,
    label: field?.has("label") ? `${field.id}-label` : undefined,
    describedBy: field && ([error && `${field.id}-error`, field.has("hint") && `${field.id}-hint`].filter(Boolean).join(" ") || undefined),
    floating: Boolean(field && floats(field.props) && field.has("label")),
  };
}
const floats = (props: Record<string, JsonValue>) => props.labelPlacement === "floating" && props.layout !== "inline";
export const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? String(v) : undefined);
export const variantOf = (v: unknown) => oneOf(v, FIELD_VARIANT, "") || undefined;

/** Casilla nativa oculta: lleva el valor al formulario. */
const native = (type: string, o: { name: unknown; value: string; checked: boolean; required: boolean; disabled: boolean }) =>
  h("input", {
    type,
    class: "z-native-input",
    "aria-hidden": "true",
    tabindex: "-1",
    name: s(o.name),
    value: o.value,
    checked: o.checked,
    required: o.required,
    disabled: o.disabled,
  });
const labels = (children: VNode[], description: VNode[]) =>
  children.length || description.length
    ? h(
        "span",
        { class: "z-check__text" },
        children.length ? h("span", { class: "z-check__label" }, ...children) : null,
        description.length ? h("span", { class: "z-check__description" }, ...description) : null,
      )
    : null;

const chevron = (size: (typeof SIZES)[number]) => h("span", { class: "z-select__chevron" }, zicon("chevron-up-down", ICON[size]));

const OPTION: Record<string, JsonSchema> = {
  label: text("Texto que se lee."),
  value: text("Valor que se envía."),
  disabled: bool(false, "No se puede elegir."),
};
/** Opciones sueltas o en grupos: un grupo lleva las suyas en `options`. */
export const options = (extra: Record<string, JsonSchema> = {}) =>
  listOf(
    {
      ...OPTION,
      ...extra,
      options: listOf({ ...OPTION, ...extra }, ["label", "value"], "Opciones del grupo. Con ellas, el texto es su título."),
    },
    ["label"],
    "Opciones, sueltas o en grupos.",
  );
export const isGroup = (o: Record<string, JsonValue>) => Array.isArray(o.options);
/** Una opción sin valor usa su texto. */
export const optionValue = (o: Record<string, JsonValue>) => (typeof o.value === "string" ? o.value : (s(o.label) ?? ""));

type Option = Record<string, JsonValue>;
/** Una opción de lista (Select, Combobox, Listbox). `more`, lo que cada lista le añade. */
export function listOption(o: Option, on: boolean, size: (typeof SIZES)[number], more: Record<string, VAttr> = {}) {
  const off = o.disabled === true;
  return h(
    "div",
    {
      class: "z-listbox__option",
      role: "option",
      "data-value": optionValue(o),
      "aria-selected": String(on),
      "data-state": on ? "checked" : "unchecked",
      "aria-disabled": flag(off),
      "data-disabled": off ? "" : undefined,
      ...more,
    },
    s(o.icon) ? h("span", { class: "z-listbox__icon" }, zicon(o.icon, ICON[size])) : null,
    s(o.description)
      ? h(
          "span",
          { class: "z-listbox__content" },
          h("span", { class: "z-listbox__text" }, s(o.label) ?? optionValue(o)),
          h("span", { class: "z-listbox__description" }, s(o.description)),
        )
      : h("span", { class: "z-listbox__text" }, s(o.label) ?? optionValue(o)),
    h("span", { class: "z-listbox__check" }, zicon("check", ICON[size])),
  );
}
/** Las filas de una lista, con sus grupos. */
export const listRows = (id: string, list: Option[], option: (o: Option) => VNode) =>
  list.map((o, i) =>
    isGroup(o)
      ? h(
          "div",
          { class: "z-listbox__group", role: "group", "aria-labelledby": `${id}-group-${i}` },
          h("div", { class: "z-listbox__label", id: `${id}-group-${i}` }, s(o.label) ?? ""),
          ...rows(o.options).map(option),
        )
      : option(o),
  );
export const flatOptions = (list: Option[]) => list.flatMap((o) => (isGroup(o) ? rows(o.options) : [o]));

interface Check {
  checked: boolean | "indeterminate";
  value: string;
  children: VNode[];
  description: VNode[];
  name?: JsonValue;
  label?: string;
  id?: string;
  describedBy?: string;
  invalid?: boolean;
  /** Con el color de error, que lo dice el grupo. */
  marked?: boolean;
  required?: boolean;
  disabled?: boolean;
  card?: boolean;
  all?: boolean;
}
/** Una casilla con su texto. */
export function check(o: Check) {
  const checked = o.checked === true;
  const state = o.checked === "indeterminate" ? "indeterminate" : checked ? "checked" : "unchecked";
  const disabled = o.disabled === true;
  return h(
    "label",
    {
      class: o.all ? "z-check z-checkgroup__all" : "z-check",
      "data-disabled": flag(disabled),
      "data-variant": o.card ? "card" : undefined,
    },
    h(
      "button",
      {
        type: "button",
        id: o.id,
        "data-select-all": o.all ? "" : undefined,
        "aria-label": o.label,
        "aria-invalid": flag(o.invalid),
        "aria-describedby": o.describedBy,
        role: "checkbox",
        "aria-checked": o.checked === "indeterminate" ? "mixed" : String(checked),
        "aria-required": flag(o.required),
        "data-state": state,
        "data-invalid": flag(o.invalid || o.marked),
        "data-disabled": disabled ? "" : undefined,
        disabled,
        value: o.value,
        class: "z-check__box",
      },
      h("span", { class: "z-check__mark", "data-state": state }),
    ),
    native("checkbox", { name: o.name, value: o.value, checked, required: o.required === true, disabled }),
    labels(o.children, o.description),
  );
}

export const FORM_BLOCKS: BlockSpec[] = [
  {
    type: "Form",
    package: "zui",
    icon: "clipboard-document-list",
    categories: BLOCK,
    layout: true,
    wasPreset: true,
    children: FLOW,
    props: {
      action: { type: "string", format: "uri-reference", "x-control": "link", description: "Adónde se envía." },
      method: enumOf(["get", "post"], "get", "Cómo se envía: post para guardar datos, get para buscar."),
      ariaLabel: text("Nombre accesible del formulario."),
    },
    render: ({ props, children }) =>
      h(
        "form",
        {
          novalidate: true,
          "aria-label": s(props.ariaLabel),
          action: safeUrl(props.action),
          method: props.method === "post" ? "post" : undefined,
          class: "z-form",
        },
        ...children,
      ),
  },
  {
    type: "Field",
    package: "zui",
    icon: "pencil-square",
    categories: BLOCK,
    wasPreset: true,
    children: { accepts: ["flow"], max: 1 },
    slots: { label: PHRASING_STATIC, hint: PHRASING, error: PHRASING },
    props: {
      required: true,
      optionalLabel: true,
      layout: true,
      labelPlacement: true,
      validate: {
        anyOf: [
          { type: "boolean" },
          {
            type: "object",
            additionalProperties: false,
            properties: Object.fromEntries(VALIDITY_KEYS.map((key) => [key, text()])),
          },
        ],
        "x-control": "json",
        description: "Enseña el error al salir del campo o al enviar: `true` con los textos del navegador, o un texto por motivo.",
      },
    },
    render: ({ props, children, slot, has, id }) => {
      const messages = record(props.validate);
      const validate = props.validate === true || (typeof props.validate === "object" && props.validate !== null);
      return h(
        "div",
        {
          class: "z-field",
          "data-layout": oneOf(props.layout, ["stacked", "inline"], "stacked"),
          "data-label-placement": floats(props) && has("label") ? "floating" : undefined,
          "data-invalid": flag(has("error")),
          "data-validate": validate ? "" : undefined,
          ...Object.fromEntries(VALIDITY_KEYS.map((key) => [messageAttribute(key), s(messages[key])])),
        },
        has("label")
          ? h(
              "label",
              { class: "z-field__label", id: `${id}-label`, for: `${id}-control` },
              ...slot("label"),
              props.required === true
                ? h("span", { class: "z-field__required", "aria-hidden": "true" }, "*")
                : s(props.optionalLabel)
                  ? h("span", { class: "z-field__optional" }, s(props.optionalLabel))
                  : null,
            )
          : null,
        h(
          "div",
          { class: "z-field__body" },
          ...children,
          has("error") ? h("p", { class: "z-field__error", id: `${id}-error`, role: "alert" }, ...slot("error")) : null,
          has("hint") ? h("p", { class: "z-field__hint", id: `${id}-hint` }, ...slot("hint")) : null,
        ),
      );
    },
  },
  {
    type: "Fieldset",
    package: "zui",
    icon: "rectangle-group",
    categories: BLOCK,
    layout: true,
    wasPreset: true,
    children: FLOW,
    slots: { legend: { ...PHRASING_STATIC, required: true }, description: PHRASING },
    props: { variant: true, disabled: true },
    a11y: [{ rule: "required-text", slot: "legend", message: "un grupo de campos necesita título" }],
    render: ({ props, children, slot, has }) =>
      h(
        "fieldset",
        { class: "z-fieldset", disabled: props.disabled === true, "data-variant": oneOf(props.variant, ["plain", "card"], "plain") },
        h("legend", { class: "z-fieldset__legend" }, ...slot("legend")),
        has("description") ? h("p", { class: "z-fieldset__description" }, ...slot("description")) : null,
        h("div", { class: "z-fieldset__body" }, ...children),
      ),
  },
  {
    type: "FieldGroup",
    package: "zui",
    icon: "bars-4",
    categories: BLOCK,
    layout: true,
    children: FLOW,
    props: { orientation: enumOf(["vertical", "horizontal"], "vertical", "Uno debajo de otro, o en columnas que saltan de línea.") },
    render: ({ props, children }) =>
      h(
        "div",
        { class: "z-field-group", "data-orientation": oneOf(props.orientation, ["vertical", "horizontal"], "vertical") },
        ...children,
      ),
  },
  {
    type: "Input",
    package: "zui",
    icon: "pencil",
    categories: CONTROL,
    wasPreset: true,
    slots: { trailing: PHRASING_STATIC },
    props: {
      type: enumOf(TYPES, "text", "Qué se escribe en él."),
      name: NAME,
      placeholder: text("Texto de ejemplo mientras está vacío."),
      defaultValue: { anyOf: [{ type: "string" }, { type: "number" }], "x-control": "text", description: "Con qué empieza." },
      autoComplete: AUTOCOMPLETE,
      ariaLabel: ARIA,
      icon: true,
      size: true,
      variant: true,
      mono: true,
      invalid: true,
      required: REQUIRED,
      disabled: DISABLED,
      minLength: count("Mínimo de caracteres."),
      maxLength: count("Máximo de caracteres."),
      min: { type: "number", "x-control": "number", description: "Número más bajo." },
      max: { type: "number", "x-control": "number", description: "Número más alto." },
      pattern: text("Expresión que tiene que cumplir."),
    },
    render: (ctx) => {
      const { props, slot, has } = ctx;
      const own = control(ctx);
      const size = oneOf(props.size, SIZES, "md");
      return h(
        "span",
        {
          class: "z-input",
          "data-size": size,
          "data-variant": variantOf(props.variant),
          "data-invalid": flag(own.invalid),
          "data-disabled": flag(props.disabled),
          "data-mono": flag(props.mono),
        },
        s(props.icon) ? h("span", { class: "z-input__icon" }, zicon(props.icon, ICON[size])) : null,
        h("input", {
          type: oneOf(props.type, TYPES.slice(1), "") || undefined,
          name: s(props.name),
          placeholder: s(props.placeholder) ?? (own.floating ? " " : undefined),
          value: str(props.defaultValue),
          autocomplete: s(props.autoComplete),
          "aria-label": s(props.ariaLabel),
          disabled: props.disabled === true,
          minlength: num(props.minLength),
          maxlength: num(props.maxLength),
          min: num(props.min),
          max: num(props.max),
          pattern: s(props.pattern),
          id: own.id,
          required: own.required,
          "aria-invalid": flag(own.invalid),
          "aria-describedby": own.describedBy,
          class: "z-input__control",
        }),
        has("trailing") ? h("span", { class: "z-input__trailing" }, ...slot("trailing")) : null,
      );
    },
  },
  {
    type: "PasswordInput",
    package: "zui",
    icon: "key",
    categories: CONTROL,
    wasPreset: true,
    props: {
      name: NAME,
      autoComplete: true,
      strength: bool(false, "Medidor de lo segura que es."),
      minLength: count("Mínimo de caracteres."),
      ariaLabel: ARIA,
      size: true,
      invalid: true,
      required: REQUIRED,
      disabled: DISABLED,
      defaultValue: text("Con qué empieza. Solo para enseñar el medidor."),
      toggleLabel: true,
      toggleHint: true,
    },
    render: (ctx) => {
      const { props, id } = ctx;
      const own = control(ctx);
      const size = oneOf(props.size, SIZES, "md");
      const target = own.id ?? `${id}-input`;
      const meter = props.strength === true ? `${id}-strength` : undefined;
      const toggle = s(props.toggleLabel) ?? PASSWORD_LABELS.toggle;
      const value = s(props.defaultValue);
      const { score } = passwordStrength(value ?? "");
      const face = (state: string, name: string) => h("span", { class: "z-swap__item", "data-for": state }, zicon(name, ICON[size]));
      return h(
        "div",
        { class: "z-password", "data-size": size },
        h(
          "span",
          {
            class: "z-input z-password__field",
            "data-size": size,
            "data-invalid": flag(own.invalid),
            "data-disabled": flag(props.disabled),
          },
          h("input", {
            type: "password",
            name: s(props.name),
            value,
            autocomplete: oneOf(props.autoComplete, ["current-password", "new-password", "one-time-code", "off"], "current-password"),
            autocapitalize: "none",
            autocorrect: "off",
            spellcheck: "false",
            minlength: num(props.minLength),
            "aria-label": s(props.ariaLabel),
            id: target,
            required: own.required,
            disabled: props.disabled === true,
            "aria-invalid": flag(own.invalid),
            "aria-describedby": [meter, own.describedBy].filter(Boolean).join(" ") || undefined,
            class: "z-input__control",
          }),
          h(
            "button",
            {
              type: "button",
              class: "z-input__action z-password__toggle",
              "aria-label": toggle,
              "aria-pressed": "false",
              "aria-controls": target,
              "aria-describedby": `${id}-toggle-hint`,
              title: toggle,
              disabled: props.disabled === true,
            },
            h("span", { class: "z-swap", "aria-hidden": "true", "data-effect": "fade" }, face("off", "eye"), face("on", "eye-slash")),
          ),
          h("span", { id: `${id}-toggle-hint`, class: "z-sr-only" }, s(props.toggleHint) ?? PASSWORD_LABELS.toggleHint),
        ),
        meter
          ? h(
              "div",
              { class: "z-password__meter", "data-score": value ? String(score) : undefined },
              h(
                "span",
                { class: "z-password__bars", "aria-hidden": "true" },
                ...Array.from({ length: 4 }, () => h("span", { class: "z-password__bar" })),
              ),
              h(
                "span",
                { id: meter, class: "z-password__label" },
                value ? `${PASSWORD_LABELS.strengthPrefix} ${PASSWORD_LABELS.strength[score]}` : "",
              ),
            )
          : null,
      );
    },
  },
  {
    type: "Textarea",
    package: "zui",
    icon: "bars-3-bottom-left",
    categories: CONTROL,
    wasPreset: true,
    props: {
      name: NAME,
      placeholder: text("Texto de ejemplo mientras está vacío."),
      defaultValue: text("Con qué empieza."),
      rows: { type: "integer", minimum: 1, default: 3, "x-control": "number", description: "Alto, en líneas." },
      autoComplete: AUTOCOMPLETE,
      ariaLabel: ARIA,
      size: true,
      variant: true,
      mono: true,
      invalid: true,
      resize: true,
      required: REQUIRED,
      disabled: DISABLED,
      maxLength: count("Máximo de caracteres."),
      autoRows: true,
      maxRows: true,
    },
    render: (ctx) => {
      const { props } = ctx;
      const own = control(ctx);
      const value = s(props.defaultValue) ?? "";
      const least = typeof props.rows === "number" && props.rows >= 1 ? Math.floor(props.rows) : 3;
      const most = typeof props.maxRows === "number" ? props.maxRows : 10;
      const lines = props.autoRows === true ? Math.min(most, Math.max(least, value.split("\n").length)) : least;
      return h(
        "textarea",
        {
          name: s(props.name),
          placeholder: s(props.placeholder),
          autocomplete: s(props.autoComplete),
          "aria-label": s(props.ariaLabel),
          disabled: props.disabled === true,
          maxlength: num(props.maxLength),
          id: own.id,
          required: own.required,
          "aria-invalid": flag(own.invalid),
          "aria-describedby": own.describedBy,
          rows: String(lines),
          class: "z-textarea",
          "data-size": oneOf(props.size, ["sm", "md"], "md"),
          "data-variant": variantOf(props.variant),
          "data-invalid": flag(own.invalid),
          "data-mono": flag(props.mono),
          "data-resize": oneOf(props.resize, ["none", "vertical"], "vertical"),
        },
        value || null,
      );
    },
  },
  {
    type: "NativeSelect",
    package: "zui",
    icon: "chevron-up-down",
    categories: CONTROL,
    wasPreset: true,
    required: ["options"],
    props: {
      options: options(),
      placeholder: true,
      defaultValue: text("Valor elegido al empezar."),
      name: NAME,
      ariaLabel: ARIA,
      size: true,
      block: true,
      invalid: true,
      required: REQUIRED,
      disabled: DISABLED,
    },
    render: (ctx) => {
      const { props } = ctx;
      const own = control(ctx);
      const size = oneOf(props.size, SIZES, "md");
      const placeholder = s(props.placeholder);
      const chosen = typeof props.defaultValue === "string" ? props.defaultValue : placeholder ? "" : undefined;
      const option = (o: Record<string, JsonValue>) =>
        h(
          "option",
          { value: optionValue(o), disabled: o.disabled === true, selected: optionValue(o) === chosen },
          s(o.label) ?? optionValue(o),
        );
      return h(
        "span",
        {
          class: "z-select",
          "data-size": size,
          "data-block": flag(props.block !== false),
          "data-invalid": flag(own.invalid),
          "data-disabled": flag(props.disabled),
        },
        h(
          "select",
          {
            name: s(props.name),
            "aria-label": s(props.ariaLabel),
            disabled: props.disabled === true,
            id: own.id,
            required: own.required,
            "aria-invalid": flag(own.invalid),
            "aria-describedby": own.describedBy,
            class: "z-select__control",
          },
          placeholder ? h("option", { value: "", disabled: true, hidden: true, selected: chosen === "" }, placeholder) : null,
          ...rows(props.options).map((o) =>
            isGroup(o)
              ? h("optgroup", { label: s(o.label) ?? "", disabled: o.disabled === true }, ...rows(o.options).map(option))
              : option(o),
          ),
        ),
        chevron(size),
      );
    },
  },
  {
    type: "Select",
    package: "zui",
    icon: "chevron-up-down",
    categories: CONTROL,
    wasPreset: true,
    required: ["options"],
    props: {
      options: options({ icon: icon() }),
      placeholder: true,
      defaultValue: true,
      name: true,
      ariaLabel: ARIA,
      size: true,
      variant: true,
      block: true,
      invalid: true,
      disabled: true,
    },
    render: (ctx) => {
      const { props, id } = ctx;
      const own = control(ctx);
      const size = oneOf(props.size, SIZES, "md");
      const list = rows(props.options);
      const chosen = s(props.defaultValue) ?? "";
      const picked = flatOptions(list).find((o) => chosen !== "" && optionValue(o) === chosen);
      const placeholder = s(props.placeholder);
      const name = s(props.ariaLabel);
      return h(
        "span",
        {
          class: "z-select",
          "data-size": size,
          "data-variant": variantOf(props.variant),
          "data-block": flag(props.block !== false),
          "data-invalid": flag(own.invalid),
          "data-disabled": flag(props.disabled),
          "data-value": chosen,
          "data-placeholder": placeholder,
        },
        h(
          "button",
          {
            type: "button",
            class: "z-select__control",
            role: "combobox",
            "aria-haspopup": "listbox",
            "aria-expanded": "false",
            "aria-controls": `${id}-list`,
            "aria-label": name,
            "aria-invalid": flag(own.invalid),
            "aria-required": flag(own.required),
            "aria-describedby": own.describedBy,
            id: own.id,
            disabled: props.disabled === true,
            "data-state": "closed",
            "data-placeholder": picked ? undefined : "",
          },
          s(picked?.icon) ? h("span", { class: "z-select__icon" }, zicon(picked?.icon, ICON[size])) : null,
          h("span", { class: "z-select__value" }, picked ? (s(picked.label) ?? chosen) : (placeholder ?? "")),
        ),
        chevron(size),
        s(props.name) ? h("input", { type: "hidden", name: s(props.name), value: chosen }) : null,
        h(
          "div",
          { id: `${id}-list`, popover: "manual", class: "z-liquid z-listbox", "data-size": size },
          h(
            "div",
            { class: "z-listbox__viewport", role: "listbox", "aria-label": name, "aria-labelledby": name ? undefined : own.label },
            ...listRows(id, list, (o) => listOption(o, o === picked, size)),
          ),
        ),
      );
    },
    presets: [
      {
        id: "con-iconos",
        title: "Con iconos",
        node: {
          id: "p0",
          type: "Select",
          props: {
            ariaLabel: "View",
            placeholder: "Choose a view",
            options: [
              { value: "list", label: "List", icon: "list-bullet" },
              { value: "grid", label: "Grid", icon: "squares-2x2" },
              { value: "calendar", label: "Calendar", icon: "calendar" },
            ],
          },
        },
      },
    ],
  },
  {
    type: "Checkbox",
    package: "zui",
    icon: "check-circle",
    categories: CONTROL,
    wasPreset: true,
    children: PHRASING_STATIC,
    slots: { description: PHRASING_STATIC },
    props: {
      defaultChecked: {
        type: ["boolean", "string"],
        enum: [false, true, "indeterminate"],
        default: false,
        "x-control": "select",
        description: "Empieza marcada (`true`) o a medias (`indeterminate`).",
      },
      name: true,
      value: { type: "string", default: "on", "x-control": "text", description: "Valor que se envía si está marcada." },
      variant: true,
      ariaLabel: ARIA,
      required: true,
      invalid: true,
      disabled: true,
    },
    a11y: [{ rule: "name", props: ["ariaLabel"], text: true, message: "una casilla necesita texto o `ariaLabel`" }],
    render: (ctx) => {
      const { props, children, slot } = ctx;
      const own = control(ctx);
      return check({
        checked: props.defaultChecked === "indeterminate" ? "indeterminate" : props.defaultChecked === true,
        value: s(props.value) ?? "on",
        children,
        description: slot("description"),
        name: props.name,
        label: s(props.ariaLabel),
        id: own.id,
        describedBy: own.describedBy,
        invalid: own.invalid,
        required: own.required,
        disabled: props.disabled === true,
        card: props.variant === "card",
      });
    },
  },
  {
    type: "RadioGroup",
    package: "zui",
    icon: "list-bullet",
    categories: BLOCK,
    wasPreset: true,
    children: { types: ["Radio"] },
    props: {
      defaultValue: true,
      name: true,
      ariaLabel: ARIA,
      orientation: true,
      variant: true,
      required: true,
      invalid: true,
      disabled: true,
    },
    render: (ctx) => {
      const { props, children } = ctx;
      const own = control(ctx);
      const orientation = oneOf(props.orientation, ["vertical", "horizontal"], "vertical");
      const name = s(props.ariaLabel);
      return h(
        "div",
        {
          id: own.id,
          "aria-label": name,
          "aria-labelledby": name ? undefined : own.label,
          "aria-invalid": flag(own.invalid),
          "aria-describedby": own.describedBy,
          role: "radiogroup",
          "aria-required": flag(own.required),
          "aria-orientation": orientation,
          "aria-disabled": flag(props.disabled),
          "data-orientation": orientation,
          "data-variant": props.variant === "card" ? "card" : undefined,
          "data-invalid": flag(own.invalid),
          "data-disabled": props.disabled === true ? "" : undefined,
          class: "z-radio-group",
        },
        ...children,
      );
    },
  },
  {
    type: "Radio",
    package: "zui",
    title: "Radio",
    description: "Una opción de un grupo: su texto y, si hace falta, una explicación.",
    icon: "check-circle",
    categories: [],
    wasPreset: true,
    parents: ["RadioGroup"],
    children: PHRASING_STATIC,
    slots: { description: PHRASING_STATIC },
    props: {
      value: { type: "string", "x-control": "text", description: "Valor que se envía. Sin él, el id del bloque." },
      disabled: true,
    },
    toProps: (props, id) => ({ value: id, ...props }),
    a11y: [{ rule: "name", props: [], text: true, message: "una opción necesita texto" }],
    render: ({ props, children, slot, parent, id }) => {
      const group = parent?.props ?? {};
      const value = s(props.value) ?? id;
      const chosen = s(group.defaultValue) ?? "";
      const checked = value === chosen;
      const disabled = props.disabled === true || group.disabled === true;
      return h(
        "label",
        { class: "z-radio", "data-disabled": flag(disabled), "data-variant": group.variant === "card" ? "card" : undefined },
        h(
          "button",
          {
            type: "button",
            role: "radio",
            "aria-checked": String(checked),
            "data-state": checked ? "checked" : "unchecked",
            "data-disabled": disabled ? "" : undefined,
            disabled,
            value,
            tabindex: checked ? "0" : "-1",
            class: "z-radio__dot",
          },
          checked ? h("span", { class: "z-radio__mark", "data-state": "checked" }) : null,
        ),
        native("radio", { name: group.name, value, checked, required: group.required === true, disabled }),
        labels(children, slot("description")),
      );
    },
  },
  {
    type: "Switch",
    package: "zui",
    icon: "adjustments-horizontal",
    categories: CONTROL,
    wasPreset: true,
    children: PHRASING_STATIC,
    slots: { description: PHRASING_STATIC },
    props: {
      defaultChecked: true,
      name: true,
      value: { type: "string", default: "on", "x-control": "text", description: "Valor que se envía si está encendido." },
      size: true,
      variant: true,
      labelPosition: true,
      ariaLabel: ARIA,
      required: true,
      invalid: true,
      disabled: true,
    },
    a11y: [{ rule: "name", props: ["ariaLabel"], text: true, message: "un interruptor necesita texto o `ariaLabel`" }],
    render: (ctx) => {
      const { props, children, slot, has } = ctx;
      const own = control(ctx);
      const checked = props.defaultChecked === true;
      const state = checked ? "checked" : "unchecked";
      const disabled = props.disabled === true;
      const card = props.variant === "card";
      const value = s(props.value) ?? "on";
      const label = children.length ? h("span", { class: "z-switch__label" }, ...children) : null;
      return h(
        "label",
        {
          class: "z-switch",
          "data-size": oneOf(props.size, ["sm", "md"], "md"),
          "data-label": card ? "start" : oneOf(props.labelPosition, ["start", "end"], "end"),
          "data-disabled": flag(disabled),
          "data-variant": card ? "card" : undefined,
        },
        h(
          "button",
          {
            type: "button",
            id: own.id,
            "aria-label": s(props.ariaLabel),
            "aria-invalid": flag(own.invalid),
            "aria-describedby": own.describedBy,
            role: "switch",
            "aria-checked": String(checked),
            "aria-required": flag(own.required),
            "data-state": state,
            "data-invalid": flag(own.invalid),
            "data-disabled": disabled ? "" : undefined,
            disabled,
            value,
            class: "z-switch__track",
          },
          h("span", { class: "z-switch__thumb", "data-state": state }),
        ),
        native("checkbox", { name: props.name, value, checked, required: own.required, disabled }),
        label && has("description")
          ? h("span", { class: "z-check__text" }, label, h("span", { class: "z-check__description" }, ...slot("description")))
          : label,
      );
    },
  },
];
