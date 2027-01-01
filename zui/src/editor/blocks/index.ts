// Bloques de serie del conector: los del propio conector, los de zui (de marcado, de secciones y de ficha) y los de maquetación de zout.
import type { BlockSpec } from "../render";
import { ACTION_BLOCKS } from "./actions";
import { CARD_BLOCKS } from "./cards";
import { CORE_BLOCKS } from "./core";
import { FORM_BLOCKS } from "./forms";
import { NAVIGATION_BLOCKS } from "./navigation";
import { OVERLAY_BLOCKS } from "./overlay";
import { PAGE_BLOCKS } from "./pages";
import { SECTION_BLOCKS } from "./sections";
import { SHELL_BLOCKS } from "./shell";
import { WIDGET_BLOCKS } from "./widgets";
import { ZOUT_BLOCKS } from "./zout";
import { ZUI_BLOCKS } from "./zui";

export { CORE_BLOCKS, WIDGET_BLOCKS, ZOUT_BLOCKS, ZUI_BLOCKS };
export const BUILTIN_BLOCKS: readonly BlockSpec[] = [
  ...CORE_BLOCKS,
  ...ZUI_BLOCKS,
  ...ACTION_BLOCKS,
  ...OVERLAY_BLOCKS,
  ...SECTION_BLOCKS,
  ...NAVIGATION_BLOCKS,
  ...CARD_BLOCKS,
  ...FORM_BLOCKS,
  ...WIDGET_BLOCKS,
  ...ZOUT_BLOCKS,
  ...PAGE_BLOCKS,
  ...SHELL_BLOCKS,
];
