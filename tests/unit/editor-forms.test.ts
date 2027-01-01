// Los controles de formulario y las fechas como bloques: el marcado del componente de React o el de html.json.
import "./helpers/dom.mjs";
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { contract, el, mount, react, valid } from "./helpers/editor.ts";
import { canonical } from "./helpers/markup.ts";
import { type ElementNode, toHTML } from "../../zui/src/editor/index.ts";

/** Sin el panel que el componente no pinta cerrado ni lo que cada vía calcula al montarse. */
const closed = (html: string, drop: string[] = []) => {
  const host = mount(html.replace(/>\s+</g, "><"));
  for (const panel of host.querySelectorAll("[popover]")) panel.remove();
  for (const range of host.querySelectorAll(".z-slider__range")) range.removeAttribute("style");
  for (const name of drop) for (const e of host.querySelectorAll(`[${name}]`)) e.removeAttribute(name);
  return canonical(host.innerHTML.trim());
};
const cities = [
  { value: "es", label: "Spain", icon: "flag" },
  {
    label: "Americas",
    options: [
      { value: "ar", label: "Argentina" },
      { value: "br", label: "Brazil" },
    ],
  },
];

const same: [ElementNode, string[]?][] = [
  [el("Slider", { ariaLabel: "Volume", defaultValue: [63], step: 5, name: "volume" })],
  [el("Slider", { thumbLabels: ["Min", "Max"], defaultValue: [20, 80], orientation: "vertical", disabled: true })],
  [
    el("Slider", {
      ariaLabel: "Balance",
      defaultValue: [-20],
      min: -50,
      max: 50,
      origin: "center",
      marks: [{ value: -50, label: "L" }, { value: 0 }],
    }),
  ],
  [el("Slider", { ariaLabel: "Level", marks: true, step: 25, inverted: true, defaultValue: [50] })],
  [el("OTPInput", { label: "PIN", length: 4, mask: true, invalid: true, defaultValue: "12" }), ["data-mode"]],
  [el("OTPInput", { variant: "glass", groups: [3, 3], size: "lg", defaultValue: "123456", name: "code" }), ["data-mode"]],
  [el("OTPInput", { variant: "matrix", status: "verifying", defaultValue: "12" }), ["data-mode"]],
  [el("ThemeSwitch", { size: "sm", disabled: true })],
  [el("Combobox", { ariaLabel: "Country", options: cities, defaultValue: "es", name: "country", clearable: true })],
  [el("Combobox", { ariaLabel: "Countries", options: cities, multiple: true, defaultValue: ["ar", "br"], name: "c", size: "sm" })],
  [el("Combobox", { ariaLabel: "City", options: cities, allowCustomValue: true, icon: "map-pin", disabled: true })],
  [el("NumberInput", { ariaLabel: "Stock", controls: "stacked", defaultValue: 0, min: 0, size: "lg" })],
  [el("SearchInput", { defaultValue: "zuix", loading: true })],
  [
    el("Field", { required: true }, [el("InputGroup", {}, [el("InputGroupInput", { placeholder: "example" })])], {
      label: "Website",
      error: "Write it",
    }),
  ],
];

describe("sale igual que su componente", () => {
  for (const [i, [node, drop]] of same.entries())
    test(`${node.type} (${i})`, () => {
      const page = valid(node);
      const component = closed(react(page), drop);
      assert.equal(closed(toHTML(page), drop), component);
      assert.equal(closed(react(page, false), drop), component);
    });
});

/** El anfitrión y su panel, sin los segmentos ni el texto, que pinta zui/dom. */
const host = (html: string) => {
  const root = mount(html.replace(/>\s+|\s+</g, (gap) => gap.trim()));
  const panels = [...root.querySelectorAll("[popover]")];
  for (const panel of panels) panel.remove();
  for (const drawn of root.querySelectorAll(".z-datefield__input")) drawn.remove();
  const plain = [...root.children, ...panels].map((e) => canonical(e.outerHTML)).join("\n");
  return plain.replace(/ (?:name|data-name)=\S+| data-placeholder=Select (?:month|year)/g, "").replace(/data-block=\w*/g, "data-block");
};
const dates: [string, number, ElementNode["props"]][] = [
  ["Calendar", 0, { locale: "en-US", weekStartsOn: 0, defaultValue: "2026-11-13", min: "2026-11-05", max: "2026-12-20" }],
  ["Calendar", 1, { mode: "range", locale: "en-US", weekStartsOn: 1, defaultValue: { from: "2026-11-09", to: "2026-11-14" } }],
  ["DatePicker", 0, { ariaLabel: "Due date", locale: "en-US", weekStartsOn: 0, defaultValue: "2026-11-13", name: "due" }],
  ["DatePicker", 2, { ariaLabel: "Start date", locale: "en-US", placeholder: "Pick a date" }],
  ["MonthPicker", 0, { ariaLabel: "Billing month", locale: "en-US", min: "2026-01", defaultValue: "2026-11", name: "billing" }],
  ["YearPicker", 0, { ariaLabel: "Model year", locale: "en-US", min: "1990", max: "2027", defaultValue: "2024", name: "year" }],
  ["DateField", 0, { ariaLabel: "Deadline", locale: "en-US", clearable: true, defaultValue: "2026-11-13", name: "deadline" }],
  ["TimeField", 0, { ariaLabel: "Alarm", locale: "en-US", minuteStep: 5, defaultValue: "07:30", name: "alarm" }],
  ["TimePicker", 0, { ariaLabel: "Start time", locale: "en-US", minuteStep: 5, showNow: true, defaultValue: "09:30" }],
  [
    "DateTimePicker",
    0,
    { ariaLabel: "Meeting", locale: "en-US", hourCycle: 24, minuteStep: 15, defaultValue: "2026-11-24T14:30", name: "meeting" },
  ],
  ["TimeRangePicker", 0, { ariaLabel: "Opening hours", locale: "en-US", defaultValue: { start: "09:00", end: "17:30" }, name: "hours" }],
];

describe("una fecha da el anfitrión y el panel de html.json", () => {
  for (const [type, i, props] of dates)
    test(`${type} (${i})`, () => {
      assert.equal(host(toHTML(valid(el(type, props)))), host(contract[type]?.examples[i]?.html ?? ""));
    });

  test("una semana se guarda con su número y el botón abre su panel", () => {
    const root = mount(toHTML(valid(el("WeekPicker", { mode: "range", defaultValue: { from: "2026-W46", to: "2026-W48" }, name: "w" }))));
    assert.equal(root.querySelector(".z-datepicker")?.getAttribute("data-value"), "2026-W46/2026-W48");
    assert.equal(root.querySelector("input")?.value, "2026-W46/2026-W48");
    const button = root.querySelector("button");
    assert.ok(root.querySelector(`[id="${button?.getAttribute("aria-controls")}"][popover]`));
  });
});

test("lo que se menciona no puede cerrar su <script>", () => {
  const label = "</script><img src=x onerror=alert(1)> & co";
  const sources = [{ trigger: "@", label: "People", items: [{ id: "u1", label }] }];
  const page = valid(el("Mentions", { sources }, [el("Textarea", { ariaLabel: "Comment" })]));
  for (const html of [toHTML(page), react(page, false)]) {
    const root = mount(html);
    assert.equal(root.querySelector("img"), null);
    assert.equal(JSON.parse(root.querySelector(".z-mentions > script")?.textContent ?? "{}").sources[0].items[0].label, label);
  }
});

test("una zona de archivos la mueve zui/dom también en React", () => {
  const page = valid(
    el("FileUpload", { multiple: true, maxSize: 1024, layout: "grid", sortable: true, name: "photos" }, [], { hint: "PNG" }),
  );
  for (const html of [toHTML(page), react(page)]) {
    const zone = mount(html).querySelector("label.z-upload");
    assert.equal(zone?.getAttribute("data-max-size"), "1024");
    assert.ok(zone?.hasAttribute("data-sortable"));
    assert.ok(zone?.querySelector("ul.z-upload__grid"));
  }
});
