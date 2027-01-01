// Bloques de serie del conector: los del propio conector, los de zui (de marcado, de secciones y de ficha) y los de maquetación de zout.
import type { BlockSpec } from "../render";
import { ACTION_BLOCKS } from "./actions";
import { CARD_BLOCKS } from "./cards";
import { CHAT_BLOCKS } from "./chat";
import { CONTENT_BLOCKS } from "./content";
import { CONTROL_BLOCKS } from "./controls";
import { CORE_BLOCKS } from "./core";
import { DASHBOARD_BLOCKS } from "./dashboard";
import { DATA_BLOCKS } from "./data";
import { DATE_BLOCKS } from "./dates";
import { EFFECT_BLOCKS } from "./effects";
import { LAYOUT_BLOCKS } from "./layouts";
import { MEDIA_BLOCKS } from "./media";
import { MENU_BLOCKS } from "./menus";
import { NODE_BLOCKS } from "./nodes";
import { PEOPLE_BLOCKS } from "./people";
import { FEEDBACK_BLOCKS } from "./feedback";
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
  ...CONTROL_BLOCKS,
  ...DATE_BLOCKS,
  ...DATA_BLOCKS,
  ...DASHBOARD_BLOCKS,
  ...FEEDBACK_BLOCKS,
  ...CONTENT_BLOCKS,
  ...CHAT_BLOCKS,
  ...EFFECT_BLOCKS,
  ...MEDIA_BLOCKS,
  ...MENU_BLOCKS,
  ...NODE_BLOCKS,
  ...PEOPLE_BLOCKS,
  ...WIDGET_BLOCKS,
  ...ZOUT_BLOCKS,
  ...PAGE_BLOCKS,
  ...SHELL_BLOCKS,
  ...LAYOUT_BLOCKS,
];
