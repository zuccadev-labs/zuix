// @zuccadev-labs/zuix-zui/dom/forms — Cascader, TreeSelect, MaskedInput, Mentions y ThemeSwitch sin framework. Registro: init(formsModule) o
// use(formsModule) junto a @zuccadev-labs/zuix-zui/dom/core.
//
// Cascader    .z-cascader con data-name, data-multiple, data-searchable, data-change-on-select, data-clearable,
//             data-required, data-disabled, data-separator, data-strategy="parent|all|child", data-placeholder,
//             data-label y `<script type="application/json" data-props>{ "options": […], "value": […],
//             "levelLabels": […], "labels": {…} }</script>`. Carga diferida: setWidgetProps(el, { loadChildren }).
//             z:change { value, labels, option }, z:load { path, options }, z:loaderror { path, error }.
// TreeSelect  .z-treeselect con data-name, data-multiple, data-searchable="false", data-clearable, data-required,
//             data-disabled, data-strategy, data-max-chips, data-placeholder, data-label y `{ "nodes": […],
//             "value": …, "defaultExpanded": […] }` en data-props. z:change { value, label | labels }.
// MaskedInput ver ../forms-masked.
// Mentions    .z-mentions con el campo dentro y `{ "sources": [{ "trigger": "@", "items": […], "label" }] }` en data-props.
//             Carga asíncrona: setMentionsLoader(el, "#", load). z:mention { item }.
// ThemeSwitch button.z-theme-switch[role="switch"] con data-state="dark|light" y aria-checked (true en oscuro). Si el
//             pulgar llega vacío, dibuja los píxeles. z:change { value, checked }. setThemeSwitchValue(el, valor).
import { registerIcons } from "@zuccadev-labs/zuix-zicon/dom";
import { check } from "@zuccadev-labs/zuix-zicon/icons/check";
import { chevronDown } from "@zuccadev-labs/zuix-zicon/icons/chevron-down";
import { chevronLeft } from "@zuccadev-labs/zuix-zicon/icons/chevron-left";
import { chevronRight } from "@zuccadev-labs/zuix-zicon/icons/chevron-right";
import { xMark } from "@zuccadev-labs/zuix-zicon/icons/x-mark";
import { cascaderWidget } from "../../core/cascader-widget";
import { treeSelectWidget } from "../../core/tree-select-widget";
import { maskedPart } from "../forms-masked";
import * as theme from "../forms-theme";
import type { DomModule } from "../shared";
import { widgetPart } from "../widgets";
import { mentionsPart } from "../widgets-domain";

export { setMask, setMaskedValue } from "../forms-masked";
export { setThemeSwitchValue } from "../forms-theme";
export { setMentionsItems, setMentionsLoader } from "../widgets-domain";
export { destroyWidget, setWidgetProps } from "../widgets";
export { applyMask, extractRaw, maskTemplate, MASK_PRESETS, type MaskPreset, type MaskSpec } from "../../core/mask";
export { searchPaths, type CascaderOption } from "../../core/cascader";
export { filterTree, strategyValue, type ShowStrategy, type TreeSelectNode } from "../../core/tree-select";

registerIcons([check, chevronDown, chevronLeft, chevronRight, xMark]);

export const formsModule: DomModule = {
  name: "forms",
  parts: [
    widgetPart(45.1, [cascaderWidget, treeSelectWidget]),
    maskedPart,
    mentionsPart,
    { rank: 45.4, setup: theme.setup, hydrate: theme.hydrate },
  ],
};
