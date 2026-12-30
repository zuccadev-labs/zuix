// Bloques cuyo contenido es una ficha de datos: las piezas de árbol de `core/` (gráficos, relojes, listas, chat,
// asistente…). El marcado sale del mismo `tree()` que usan React y el modo DOM, y la raíz lleva la ficha completa en
// `data-z-props`, con la que `zui/dom` monta la pieza (dom/widgets). Sus props las da el manifiesto del componente.

import {
  agentPlanWidget,
  approvalCardWidget,
  artifactWidget,
  assistantMessageWidget,
  branchPickerWidget,
  markdownWidget,
  reasoningWidget,
  sourcesWidget,
  suggestionsWidget,
  toolCallWidget,
} from "../../core/ai-widgets";
import { animatedNumberWidget } from "../../core/animated-number";
import { audioPlayerWidget, waveformWidget } from "../../core/audio-player-widget";
import { backToTopWidget } from "../../core/back-to-top";
import { cascaderWidget } from "../../core/cascader-widget";
import { categoryBarWidget } from "../../core/category-bar";
import { chartWidget } from "../../core/chart-widget";
import { chatSearchWidget } from "../../core/chat-search-widget";
import { callCardWidget, pinnedBarWidget, reactionsWidget, voiceNoteWidget } from "../../core/chat-widgets";
import { circularSliderWidget } from "../../core/circular-widget";
import { analogClockWidget, clockWidget, worldClockWidget } from "../../core/clock-widget";
import { codeViewerWidget } from "../../core/code-viewer-widget";
import {
  colorAreaWidget,
  colorFieldWidget,
  colorPickerWidget,
  colorSliderWidget,
  colorSwatchPickerWidget,
  colorTriggerWidget,
} from "../../core/color-widget";
import { composerWidget, promptInputWidget } from "../../core/composer-widget";
import { conversationListWidget } from "../../core/conversation-list-widget";
import { countdownWidget } from "../../core/countdown-widget";
import { imageCropperWidget } from "../../core/cropper-widget";
import { barListWidget, deltaWidget, funnelWidget, progressGoalWidget } from "../../core/dashboard-trees";
import { diffViewerWidget } from "../../core/diff-widget";
import { durationFieldWidget } from "../../core/duration-widget";
import { emojiPickerWidget } from "../../core/emoji-picker-widget";
import { filterBarWidget } from "../../core/filter-bar-widget";
import { freeBusyWidget } from "../../core/freebusy-widget";
import { gaugeWidget } from "../../core/gauge";
import { habitWidget } from "../../core/habit-widget";
import { heatmapWidget } from "../../core/heatmap-widget";
import { kanbanWidget } from "../../core/kanban-widget";
import { withLocale } from "../../core/locale";
import { logConsoleWidget } from "../../core/log-widget";
import { memberListWidget } from "../../core/member-list-widget";
import { messageListWidget } from "../../core/message-list-widget";
import { notificationCenterWidget } from "../../core/notification-center-widget";
import { perpetualWidget } from "../../core/perpetual-widget";
import { qrcodeWidget } from "../../core/qr-widget";
import { quarterPickerWidget } from "../../core/quarter-widget";
import { shortcutInputWidget } from "../../core/shortcut-widget";
import { signaturePadWidget } from "../../core/signature-widget";
import { slotPickerWidget } from "../../core/slots-widget";
import { sparklineWidget } from "../../core/sparkline";
import { stackTraceWidget } from "../../core/stack-trace-widget";
import { terminalWidget } from "../../core/terminal-widget";
import { timelineWidget } from "../../core/timeline-widget";
import { tableOfContentsWidget } from "../../core/toc-widget";
import { topProgressWidget } from "../../core/top-progress";
import { trackerWidget } from "../../core/tracker";
import { transferListWidget } from "../../core/transfer-widget";
import { treeSelectWidget } from "../../core/tree-select-widget";
import { voiceInputWidget } from "../../core/voice-input-widget";
import { webPreviewWidget } from "../../core/web-preview-widget";
import type { Widget } from "../../core/widget";
import type { BlockSpec } from "../render";
import type { JsonValue } from "../types";
import { BLOCK, text } from "./shared";

// biome-ignore lint/suspicious/noExplicitAny: la lista guarda piezas de props, configuración y estado distintos.
type AnyWidget = Widget<any, any, any>;

const PIECES: Record<string, AnyWidget> = {
  AgentPlan: agentPlanWidget,
  AnalogClock: analogClockWidget,
  AnimatedNumber: animatedNumberWidget,
  ApprovalCard: approvalCardWidget,
  Artifact: artifactWidget,
  AssistantMessage: assistantMessageWidget,
  AudioPlayer: audioPlayerWidget,
  BackToTop: backToTopWidget,
  BarList: barListWidget,
  BranchPicker: branchPickerWidget,
  CalendarHeatmap: heatmapWidget,
  CallCard: callCardWidget,
  Cascader: cascaderWidget,
  CategoryBar: categoryBarWidget,
  ChatSearch: chatSearchWidget,
  CircularSlider: circularSliderWidget,
  Clock: clockWidget,
  CodeViewer: codeViewerWidget,
  ColorArea: colorAreaWidget,
  ColorField: colorFieldWidget,
  ColorPicker: colorPickerWidget,
  ColorPickerTrigger: colorTriggerWidget,
  ColorSlider: colorSliderWidget,
  ColorSwatchPicker: colorSwatchPickerWidget,
  Composer: composerWidget,
  ConversationList: conversationListWidget,
  Countdown: countdownWidget,
  DeltaBadge: deltaWidget,
  DiffViewer: diffViewerWidget,
  DurationField: durationFieldWidget,
  EmojiPicker: emojiPickerWidget,
  FilterBar: filterBarWidget,
  FreeBusy: freeBusyWidget,
  FunnelChart: funnelWidget,
  Gauge: gaugeWidget,
  HabitCalendar: habitWidget,
  ImageCropper: imageCropperWidget,
  KanbanBoard: kanbanWidget,
  LogConsole: logConsoleWidget,
  Markdown: markdownWidget,
  MemberList: memberListWidget,
  MessageList: messageListWidget,
  NotificationCenter: notificationCenterWidget,
  PerpetualYear: perpetualWidget,
  PinnedBar: pinnedBarWidget,
  ProgressGoal: progressGoalWidget,
  PromptInput: promptInputWidget,
  QRCode: qrcodeWidget,
  QuarterPicker: quarterPickerWidget,
  Reactions: reactionsWidget,
  Reasoning: reasoningWidget,
  ShortcutInput: shortcutInputWidget,
  SignaturePad: signaturePadWidget,
  SlotPicker: slotPickerWidget,
  Sources: sourcesWidget,
  Sparkline: sparklineWidget,
  StackTrace: stackTraceWidget,
  Suggestions: suggestionsWidget,
  TableOfContents: tableOfContentsWidget,
  Terminal: terminalWidget,
  TimelineView: timelineWidget,
  ToolCall: toolCallWidget,
  TopProgress: topProgressWidget,
  Tracker: trackerWidget,
  TransferList: transferListWidget,
  TreeSelect: treeSelectWidget,
  VoiceInput: voiceInputWidget,
  VoiceNote: voiceNoteWidget,
  Waveform: waveformWidget,
  WebPreview: webPreviewWidget,
  WorldClock: worldClockWidget,
};
const CHARTS = ["area", "bar", "bullet", "combo", "donut", "heatmap", "line", "pie", "radar", "scatter"];

type Props = Record<string, JsonValue>;
/** El componente de React recibe una prop con un nombre y la pieza con otro. */
const rename =
  (from: string, to: string) =>
  ({ [from]: value, ...props }: Props): Props =>
    value === undefined ? props : { ...props, [to]: value };
const TO_PIECE: Record<string, (props: Props) => Props> = {
  ApprovalCard: rename("requestId", "id"),
  PerpetualYear: rename("highlight", "defaultHighlight"),
};
const round =
  (type: string) =>
  ({ valueLabel = "", ...props }: Props): Props => ({ ...props, type, series: [{ key: "value", label: valueLabel }] });

export interface WidgetBlock extends BlockSpec {
  widget: AnyWidget;
  /** Las props del documento (las del componente) como las recibe la pieza. */
  toPiece(props: Props): Props;
}

/** Selectores sin etiqueta propia: fuera de un `Field`, su nombre va en `aria-label`. */
const NAMED = ["Cascader", "QuarterPicker", "TreeSelect"];

const block = (type: string, widget: AnyWidget, toPiece = TO_PIECE[type] ?? ((props: Props) => props)): WidgetBlock => ({
  type,
  package: "zui",
  icon: "cube",
  categories: BLOCK,
  props: NAMED.includes(type) ? { ariaLabel: text("Nombre accesible, si no va en un campo con etiqueta.") } : {},
  widget,
  toPiece,
  render: ({ props, id, lang }) =>
    withLocale(lang, () => {
      const own = toPiece(props);
      // Formato fijo en la salida estática (la del servidor no depende de su configuración); al montarse, el de la página.
      const config = widget.configure({ locale: lang ?? "en-US", ...own });
      const uid = `z-${id}`;
      const state = widget.initial(config);
      const el = widget.tree(config, widget.control ? widget.control(config, state) : state, uid);
      return { ...el, a: { ...el.a, id: el.a?.id ?? uid, "data-z-props": JSON.stringify(own) } };
    }),
});

export const WIDGET_BLOCKS: readonly WidgetBlock[] = [
  ...Object.entries(PIECES).map(([type, widget]) => block(type, widget)),
  ...CHARTS.map((type) =>
    block(
      `${type[0]?.toUpperCase()}${type.slice(1)}Chart`,
      chartWidget,
      type === "donut" || type === "pie" ? round(type) : (props) => ({ ...props, type }),
    ),
  ),
];
