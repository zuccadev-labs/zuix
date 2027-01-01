// Conversaciones, asistentes de IA y agenda: la cabecera de un chat, sus mensajes, lo que hace un agente y el calendario de
// eventos. Los mensajes y la agenda los pinta el mismo árbol que usan React y zui/dom.

import {
  AGENT_STATUS_LABELS,
  type AgentStatusProps,
  type Source,
  type UsageMeterProps,
  agentStatusNode,
  citationNode,
  usageMeterNode,
  AI_LABELS,
} from "../../core/ai-widgets";
import { ALL_AGENDA_VIEWS } from "../../core/agenda";
import { DELIVERY_LABELS, type DeliveryState } from "../../core/delivery";
import type { ChatMessage, ChatPerson } from "../../core/chat-group";
import { CHAT_LABELS, MESSAGE_ACTIONS, type MessageAction, bubbleRow, deliveryNode, threadNode, typingNode } from "../../core/chat-tree";
import { localize, withLocale } from "../../core/locale";
import { type VEl, h } from "../../core/vnode";
import type { BlockSpec } from "../render";
import { oneOf, safeUrl, withAttrs } from "../render";
import type { JsonSchema } from "../types";
import { IMAGE, LOCALE, PERSON, PRESENCE, avatar, finite, localeFor, number, plain, shape } from "./pieces";
import {
  BLOCK,
  CONTROL,
  INLINE,
  PHRASING_STATIC,
  bool,
  el,
  enumOf,
  example,
  flag,
  icon,
  jsonScript,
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

const STATES = ["sending", "sent", "delivered", "read", "failed"];
const PEOPLE = (description: string) => listOf(PERSON, ["name"], description);
const people = (v: unknown) => rows(v).map((p) => ({ name: s(p.name) ?? "", avatar: safeUrl(p.avatar, "image") })) as ChatPerson[];
const INSTANT = (description: string): JsonSchema => ({ type: ["string", "number"], "x-control": "text", description });
const ACTIONS: JsonSchema = {
  type: "array",
  items: { type: "string", enum: [...MESSAGE_ACTIONS] },
  "x-control": "json",
  description: "Acciones del mensaje. Cada una la atiende tu código.",
};
const MESSAGE: JsonSchema = shape(
  {
    id: text("Identificador del mensaje."),
    authorId: text("Identificador de quien escribe."),
    author: shape(PERSON, ["name"], "Quién escribe."),
    createdAt: INSTANT("Instante con su zona: 2026-11-19T09:30:00Z."),
    text: text("Lo que dice."),
    status: { ...enumOf(STATES, "sent", "Entrega de un mensaje propio."), default: undefined },
    forwarded: bool(false, "Reenviado."),
    editedAt: INSTANT("Cuándo se editó."),
    deletedAt: INSTANT("Cuándo se borró."),
    replyTo: shape({ id: text("Mensaje citado."), author: text("Quién lo dijo."), text: text("Lo que decía.") }, ["id"], "A qué responde."),
    reactions: listOf(
      { emoji: text("Emoji."), count: number("Cuántas."), mine: bool(false, "Una es de quien lee.") },
      ["emoji", "count"],
      "Reacciones.",
    ),
    attachments: listOf(
      {
        // Una nota de voz la reproduce la ventana de chat (ChatWindow), no un mensaje suelto.
        kind: { ...enumOf(["image", "file", "location", "link"], "image", "Qué es."), default: undefined },
        src: { ...IMAGE, description: "La imagen." },
        alt: text("Qué se ve."),
        width: number("Ancho de la imagen."),
        height: number("Alto de la imagen."),
        name: text("Nombre del archivo."),
        size: number("Bytes."),
        type: text("Tipo de archivo."),
        href: link("Destino."),
        title: text("Título."),
        address: text("Dirección."),
        image: { ...IMAGE, description: "Mapa o portada." },
        description: text("Resumen del enlace."),
        site: text("Sitio del enlace."),
        latitude: number("Latitud."),
        longitude: number("Longitud."),
      },
      ["kind"],
      "Adjuntos.",
    ),
  },
  ["createdAt"],
  "El mensaje.",
);
/** El mensaje como lo espera el componente: con sus identificadores y solo los adjuntos que se pueden enseñar aquí. */
const messageOf = (v: unknown): ChatMessage => {
  const m = record(v);
  return {
    ...m,
    id: s(m.id) ?? "message",
    authorId: s(m.authorId) ?? "author",
    createdAt: s(m.createdAt) ?? finite(m.createdAt) ?? 0,
    attachments: rows(m.attachments).filter((a) => ["image", "file", "location", "link"].includes(String(a.kind))),
  } as unknown as ChatMessage;
};
const bubbleProps = (props: Record<string, unknown>) => ({
  position: oneOf(props.position, ["single", "first", "middle", "last"], "single") as "single",
  timeZone: s(props.timeZone) ?? "UTC",
  actions: (Array.isArray(props.actions)
    ? props.actions.filter((a) => MESSAGE_ACTIONS.includes(a as MessageAction))
    : []) as MessageAction[],
});

const MODELS = listOf(
  {
    id: text("Identificador."),
    label: text("Nombre."),
    icon: icon("Icono."),
    badge: text("Marca: Beta, Nuevo…"),
    disabled: bool(false, "No se puede elegir."),
  },
  ["id", "label"],
  "Modelos que se ofrecen.",
);
const SWITCHES = (description: string) =>
  listOf(
    { id: text("Identificador."), label: text("Texto."), icon: icon("Icono."), checked: bool(false, "Encendido.") },
    ["id", "label", "checked"],
    description,
  );
const CALENDAR = { type: ["string", "number"], "x-control": "text", description: "Color: del 1 al 8." } as JsonSchema;

export const CHAT_BLOCKS: BlockSpec[] = [
  {
    type: "ChatHeader",
    package: "zui",
    icon: "chat-bubble-left-right",
    categories: BLOCK,
    wasPreset: true,
    slots: {
      title: { ...PHRASING_STATIC, required: true },
      status: PHRASING_STATIC,
      actions: { types: ["IconButton", "Button", "Menu"] },
    },
    props: {
      avatar: IMAGE,
      avatarName: true,
      presence: { type: "string", enum: PRESENCE, "x-control": "select" },
      presenceLabel: true,
      statusTone: true,
      level: enumOf([2, 3], 2, "Nivel del título."),
      moreActions: listOf(
        {
          id: text("Identificador."),
          label: text("Qué hace."),
          icon: icon("Icono."),
          active: bool(false, "Encendida."),
          disabled: bool(false, "No se puede usar."),
        },
        ["label", "icon"],
        "Acciones que en estrecho pasan a un menú.",
      ),
      moreLabel: true,
    },
    toProps: (props) => ({ ...props, moreActions: rows(props.moreActions).map((a, i) => ({ id: `action-${i}`, ...a })) }),
    render: ({ props, slot, has, id, lang }) => {
      const title = slot("title");
      const more = rows(props.moreActions);
      const moreLabel = s(props.moreLabel) ?? "More actions";
      const round = (name: string, label: string, attrs: Record<string, string | boolean | undefined> = {}) =>
        h(
          "button",
          { type: "button", title: label, "aria-label": label, class: "z-btn z-btn--icon z-btn--ghost", "data-size": "md", ...attrs },
          zicon(name, 16),
        );
      return h(
        "header",
        { class: "z-chat-header" },
        h(
          "span",
          { class: "z-chat-header__identity" },
          avatar(
            {
              src: props.avatar ?? null,
              name: s(props.avatarName) ?? plain(title) ?? null,
              status: props.presence ?? null,
              statusLabel: props.presenceLabel ?? null,
            },
            lang,
          ),
          h(
            "span",
            { class: "z-chat-header__titles" },
            h(props.level === 3 ? "h3" : "h2", { class: "z-chat-header__title" }, ...title),
            has("status")
              ? h(
                  "span",
                  { class: "z-chat-header__status", "data-tone": props.statusTone === "accent" ? "accent" : undefined },
                  ...slot("status"),
                )
              : null,
          ),
        ),
        has("actions") || more.length
          ? h(
              "span",
              { class: "z-chat-header__actions" },
              ...slot("actions"),
              more.length
                ? h(
                    "span",
                    { class: "z-chat-header__secondary" },
                    ...more.map((a) =>
                      round(s(a.icon) ?? "", s(a.label) ?? "", {
                        "data-active": flag(a.active),
                        disabled: a.disabled === true,
                      }),
                    ),
                  )
                : null,
              more.length
                ? h(
                    "span",
                    { class: "z-chat-header__more" },
                    round("ellipsis-vertical", moreLabel, {
                      "aria-haspopup": "menu",
                      "aria-expanded": "false",
                      "data-z-open": `#${id}-more`,
                    }),
                  )
                : null,
            )
          : null,
        more.length ? popover(`${id}-more`, moreLabel, "md", ...menuEntries(more.map(({ active: _, ...a }) => a))) : null,
      );
    },
    presets: [
      example(
        "contacto",
        "Contacto con acciones",
        el(
          "ChatHeader",
          {
            presence: "online",
            statusTone: "accent",
            moreActions: [
              { label: "Video call", icon: "video-camera" },
              { label: "Search in chat", icon: "magnifying-glass" },
            ],
          },
          undefined,
          { title: "Ana López", status: "online", actions: [el("IconButton", { icon: "phone", label: "Voice call" })] },
        ),
      ),
    ],
  },
  {
    type: "MessageBubble",
    package: "zui",
    icon: "chat-bubble-bottom-left-text",
    categories: BLOCK,
    wasPreset: true,
    required: ["message"],
    props: {
      message: MESSAGE,
      mine: true,
      position: true,
      showAuthor: true,
      showAvatar: true,
      group: true,
      actions: ACTIONS,
      locale: LOCALE,
      timeZone: text("Zona en la que se escribe la hora.", "UTC"),
      hourCycle: true,
    },
    toProps: (props, id) => ({ ...props, ...bubbleProps(props), message: messageOf(props.message) as never, id }),
    render: ({ props, id, lang }) =>
      withAttrs(
        bubbleRow(
          {
            message: messageOf(props.message),
            mine: props.mine === true,
            position: bubbleProps(props).position,
            showAuthor: props.showAuthor === true,
            showAvatar: typeof props.showAvatar === "boolean" ? props.showAvatar : undefined,
            group: typeof props.group === "boolean" ? props.group : undefined,
          },
          {
            labels: localize("chat", CHAT_LABELS, lang),
            uid: id,
            locale: localeFor(props, lang),
            timeZone: bubbleProps(props).timeZone,
            hourCycle: props.hourCycle === "h12" || props.hourCycle === "h23" ? props.hourCycle : undefined,
            actions: bubbleProps(props).actions,
          },
          "div",
        ),
        { id },
      ) as VEl,
    presets: [
      example(
        "recibido",
        "Mensaje recibido",
        el("MessageBubble", {
          showAuthor: true,
          message: {
            author: { name: "Ana López" },
            createdAt: "2026-11-19T09:30:00Z",
            text: "Morning! Did the new build land?",
            reactions: [{ emoji: "\u{1F44D}", count: 2 }],
          },
        }),
      ),
      example(
        "enviado",
        "Mensaje enviado",
        el("MessageBubble", {
          mine: true,
          message: { createdAt: "2026-11-19T09:32:00Z", text: "Yes, it is on staging.", status: "read" },
        }),
      ),
    ],
  },
  {
    type: "DeliveryStatus",
    package: "zui",
    icon: "check",
    categories: INLINE,
    wasPreset: true,
    required: ["status"],
    props: { status: { type: "string", enum: STATES, "x-control": "select" } },
    render: ({ props, lang }) =>
      deliveryNode(oneOf(props.status, STATES, "sent") as DeliveryState, localize("delivery", DELIVERY_LABELS, lang)),
    presets: [example("leido", "Leído", el("DeliveryStatus", { status: "read" }))],
  },
  {
    type: "ThreadSummary",
    package: "zui",
    icon: "chat-bubble-left-right",
    categories: CONTROL,
    wasPreset: true,
    required: ["count"],
    // La última respuesta («hace 3 minutos») no entra: nada la actualiza en una página ya escrita.
    props: {
      count: { type: "integer", minimum: 0, "x-control": "number" },
      participants: PEOPLE("Quién ha respondido. Se ven tres."),
    },
    toProps: (props) => ({ ...props, count: finite(props.count) ?? 0 }),
    render: ({ props, lang }) =>
      threadNode({ count: finite(props.count) ?? 0, participants: people(props.participants) }, localize("chat", CHAT_LABELS, lang)),
    presets: [
      example(
        "hilo",
        "Hilo con sus personas",
        el("ThreadSummary", { count: 12, participants: [{ name: "Ana López" }, { name: "Leo García" }, { name: "Mia Ruiz" }] }),
      ),
    ],
  },
  {
    type: "TypingIndicator",
    package: "zui",
    icon: "ellipsis-horizontal",
    categories: BLOCK,
    wasPreset: true,
    required: ["people"],
    props: { people: PEOPLE("Quién está escribiendo."), avatars: true },
    render: ({ props, lang }) => {
      const list = people(props.people);
      const said = typingNode(
        list.map((p) => p.name),
        localize("chat", CHAT_LABELS, lang),
        { people: props.avatars === true ? list : undefined },
      );
      return said ?? h("div", { class: "z-typing", hidden: true });
    },
    presets: [
      example(
        "dos-personas",
        "Dos personas escriben",
        el("TypingIndicator", { avatars: true, people: [{ name: "Ana López" }, { name: "Leo García" }] }),
      ),
    ],
  },
  {
    type: "AgentStatus",
    package: "zui",
    icon: "sparkles",
    categories: INLINE,
    wasPreset: true,
    props: {
      state: true,
      tool: true,
      detail: true,
      // El tiempo que lleva lo cuenta la aplicación.
    },
    render: ({ props, lang }) =>
      agentStatusNode({
        state: oneOf(props.state, Object.keys(AGENT_STATUS_LABELS), "idle") as AgentStatusProps["state"],
        tool: s(props.tool),
        detail: s(props.detail),
        labels: localize("agentStatus", AGENT_STATUS_LABELS, lang),
      }),
    presets: [example("herramienta", "Usando una herramienta", el("AgentStatus", { state: "tool", tool: "search_docs" }))],
  },
  {
    type: "Checkpoint",
    package: "zui",
    icon: "bookmark",
    categories: BLOCK,
    wasPreset: true,
    props: {
      label: true,
      time: true,
      dateTime: true,
      description: true,
      restored: true,
      restoreLabel: true,
      restoredLabel: true,
      disabled: true,
    },
    render: ({ props, id }) => {
      const restored = props.restored === true;
      const rule = () => h("span", { class: "z-checkpoint__rule", "aria-hidden": "true" });
      return h(
        "div",
        { class: "z-checkpoint", role: "group", "aria-labelledby": `${id}-name`, "data-restored": restored ? "" : undefined },
        rule(),
        h(
          "span",
          { class: "z-checkpoint__badge" },
          zicon("bookmark", 14),
          h("span", { class: "z-checkpoint__label", id: `${id}-name` }, s(props.label) ?? "Checkpoint"),
          s(props.time) ? h("time", { class: "z-checkpoint__time", datetime: s(props.dateTime) }, s(props.time)) : null,
        ),
        s(props.description) ? h("span", { class: "z-checkpoint__description" }, s(props.description)) : null,
        h(
          "button",
          {
            type: "button",
            class: "z-btn z-btn--ghost z-checkpoint__restore",
            "data-size": "sm",
            "aria-describedby": `${id}-name`,
            disabled: restored || props.disabled === true,
          },
          zicon(restored ? "check" : "arrow-uturn-up-left", 14),
          restored ? (s(props.restoredLabel) ?? "Restored") : (s(props.restoreLabel) ?? "Restore"),
        ),
        rule(),
      );
    },
  },
  {
    type: "Citation",
    package: "zui",
    icon: "link",
    categories: CONTROL,
    wasPreset: true,
    required: ["index", "source"],
    props: {
      index: { type: "integer", minimum: 1, "x-control": "number" },
      source: shape(
        {
          id: text("Identificador."),
          title: text("Título de la fuente."),
          url: { type: "string", "x-control": "link", description: "Dirección de la fuente, con https." },
          snippet: text("Fragmento citado."),
        },
        ["title", "url"],
        "De dónde sale.",
      ),
    },
    render: ({ props, lang }) => {
      const source = record(props.source);
      return citationNode(
        finite(props.index) ?? 1,
        { title: s(source.title) ?? "", url: s(source.url) ?? "" } satisfies Source,
        localize("ai", AI_LABELS, lang),
      ) as VEl;
    },
    presets: [
      example(
        "fuente",
        "Una fuente",
        el("Citation", { index: 1, source: { title: "Release process", url: "https://example.com/release" } }),
      ),
    ],
  },
  {
    type: "ModelPicker",
    package: "zui",
    icon: "sparkles",
    categories: BLOCK,
    wasPreset: true,
    required: ["models"],
    props: {
      models: MODELS,
      defaultValue: text("Identificador del modelo elegido. Sin él, el primero."),
      options: SWITCHES("Interruptores de arriba."),
      toggles: SWITCHES("Interruptores de abajo."),
      size: true,
      labels: shape(
        { trigger: text("Lo que se lee antes del modelo.", "Model: {model}"), options: text("", "Options"), models: text("", "Models") },
        [],
        "Textos.",
      ),
    },
    render: ({ props, id }) => {
      const labels = record(props.labels);
      const models = rows(props.models);
      const current = models.find((m) => m.id === props.defaultValue) ?? models[0];
      const toggles = (list: unknown) =>
        rows(list).map((t) =>
          h(
            "button",
            {
              type: "button",
              role: "menuitemcheckbox",
              "aria-checked": String(t.checked === true),
              class: "z-menu__item",
              tabindex: "-1",
              "data-value": s(t.id),
            },
            h("span", { class: "z-menu__icon" }, s(t.icon) ? zicon(t.icon, 14) : null),
            h("span", { class: "z-menu__text" }, s(t.label) ?? ""),
            h("span", { class: "z-menu__switch", "aria-hidden": "true" }),
          ),
        );
      const separator = () => h("div", { class: "z-menu__separator", role: "separator" });
      const name = (s(labels.trigger) ?? "Model: {model}").replace("{model}", "").trim();
      const menu = popover(
        `${id}-menu`,
        name.replace(/:$/, ""),
        "lg",
        ...(rows(props.options).length
          ? [h("div", { class: "z-menu__label" }, s(labels.options) ?? "Options"), ...toggles(props.options), separator()]
          : []),
        h(
          "div",
          { class: "z-menu__group", role: "group", "aria-labelledby": `${id}-models` },
          h("div", { class: "z-menu__label", id: `${id}-models` }, s(labels.models) ?? "Models"),
          ...models.map((m) =>
            h(
              "button",
              {
                type: "button",
                role: "menuitemradio",
                "aria-checked": String(m === current),
                class: "z-menu__item",
                tabindex: "-1",
                value: s(m.id),
                "data-disabled": m.disabled === true ? "" : undefined,
                "aria-disabled": flag(m.disabled),
              },
              s(m.icon) ? h("span", { class: "z-menu__icon", "aria-hidden": "true" }, zicon(m.icon, 14)) : null,
              h("span", { class: "z-menu__text" }, s(m.label) ?? ""),
              s(m.badge) ? h("span", { class: "z-menu__badge" }, s(m.badge)) : null,
              h(
                "span",
                { class: "z-menu__icon z-menu__check", "data-kind": "checkbox", "data-end": "", "aria-hidden": "true" },
                zicon("check", 14),
              ),
            ),
          ),
        ),
        ...(rows(props.toggles).length ? [separator(), ...toggles(props.toggles)] : []),
      );
      return h(
        "span",
        {},
        h(
          "button",
          {
            type: "button",
            class: "z-btn z-btn--ghost z-model-picker",
            "data-size": oneOf(props.size, ["sm", "md"], "sm"),
            "aria-haspopup": "menu",
            "aria-expanded": "false",
            "data-z-open": `#${id}-menu`,
          },
          h("span", { class: "z-sr-only" }, `${name} `),
          s(current?.icon) ? zicon(current?.icon, 16) : null,
          h("span", { class: "z-model-picker__label" }, s(current?.label) ?? ""),
          ...(s(current?.badge) ? [" ", h("span", { class: "z-model-picker__badge" }, s(current?.badge))] : []),
          zicon("chevron-up-down", 14),
        ),
        withAttrs(menu, { class: "z-liquid z-menu z-model-picker__menu" }),
      );
    },
    presets: [
      example(
        "modelos",
        "Modelos con interruptor",
        el("ModelPicker", {
          models: [
            { id: "aurora-3", label: "Aurora 3", icon: "sparkles", badge: "Beta" },
            { id: "orbit", label: "Orbit 5", icon: "cpu-chip" },
          ],
          toggles: [{ id: "temporary", label: "Temporary chat", icon: "clock", checked: true }],
        }),
      ),
    ],
  },
  {
    type: "UsageMeter",
    package: "zui",
    icon: "chart-bar",
    categories: BLOCK,
    wasPreset: true,
    required: ["used", "limit"],
    props: {
      used: number("Gastado."),
      limit: number("Límite."),
      breakdown: shape(
        { input: number("Entrada."), output: number("Salida."), cached: number("De la caché.") },
        [],
        "De qué se compone lo gastado.",
      ),
      cost: shape({ value: number("Importe."), currency: text("Moneda.", "USD") }, ["value"], "Lo que cuesta."),
      variant: true,
      locale: LOCALE,
      label: true,
    },
    render: ({ props, lang }): VEl =>
      withLocale(lang, () => {
        const used = record(props.breakdown);
        const cost = record(props.cost);
        const breakdown = { input: finite(used.input), output: finite(used.output), cached: finite(used.cached) };
        return usageMeterNode({
          used: finite(props.used),
          limit: finite(props.limit),
          breakdown: Object.values(breakdown).some((v) => v !== undefined) ? breakdown : undefined,
          cost: finite(cost.value) === undefined ? undefined : { value: finite(cost.value) as number, currency: s(cost.currency) },
          variant: oneOf(props.variant, ["bar", "ring", "inline"], "bar") as UsageMeterProps["variant"],
          locale: localeFor(props, lang),
          label: s(props.label),
        });
      }),
  },
  {
    type: "EventCalendar",
    package: "zui",
    icon: "calendar-days",
    categories: BLOCK,
    wasPreset: true,
    required: ["events"],
    props: {
      events: listOf(
        {
          id: text("Identificador."),
          title: text("Qué es."),
          start: text("Empieza: 2026-11-19T10:00, o 2026-11-19 si dura todo el día."),
          end: text("Termina. Un día entero acaba en el siguiente."),
          allDay: bool(false, "Todo el día."),
          timeZone: text("Zona de sus horas."),
          calendarId: text("A qué calendario pertenece."),
          color: CALENDAR,
          kind: enumOf(["event", "task", "milestone"], "event", "Cita, tarea o hito."),
          status: enumOf(["confirmed", "tentative", "cancelled"], "confirmed", "Cómo está."),
          done: bool(false, "Tarea hecha."),
          location: text("Dónde."),
          url: link("Enlace del evento."),
          rrule: text("Repetición, como en iCalendar: FREQ=WEEKLY;BYDAY=MO."),
        },
        ["id", "title", "start", "end", "calendarId"],
        "Eventos.",
      ),
      calendars: listOf(
        { id: text("Identificador."), name: text("Nombre."), color: CALENDAR, visible: bool(true, "Se ve al abrir.") },
        ["id", "name", "color"],
        "Calendarios, con su color.",
      ),
      views: {
        type: "array",
        items: { type: "string", enum: ALL_AGENDA_VIEWS.filter((v) => v !== "timeline") },
        "x-control": "json",
        description: "Vistas que se pueden elegir.",
      },
      defaultView: { type: "string", enum: ALL_AGENDA_VIEWS.filter((v) => v !== "timeline"), "x-control": "select" },
      defaultDate: text("Día en el que se abre. Sin él, hoy."),
      timeZone: text("Zona en la que se ven las horas."),
      secondaryTimeZone: text("Segunda zona, al lado de la primera."),
      locale: LOCALE,
      weekStartsOn: { type: "integer", minimum: 0, maximum: 6 },
      dayStart: text("Primera hora que se ve: 07:00."),
      dayEnd: text("Última hora que se ve: 21:00."),
      slotDuration: { type: "integer", minimum: 5, maximum: 240 },
      editable: bool(false, "Los eventos se mueven. Guardar el cambio es cosa de tu código."),
      selectable: bool(false, "Se puede elegir un hueco. Tu código decide qué hacer con él."),
      dayMaxEvents: { type: "integer", minimum: 1, maximum: 10 },
      fixedWeeks: true,
      listDays: { type: "integer", minimum: 1, maximum: 365 },
      sidebar: true,
      showWeekNumber: true,
    },
    render: ({ props, id, lang }) => {
      const num = (v: unknown) => finite(v)?.toString();
      return h(
        "div",
        {
          class: "z-agenda",
          id,
          "data-view": s(props.defaultView),
          "data-views": Array.isArray(props.views) ? props.views.join(" ") : undefined,
          "data-date": s(props.defaultDate),
          "data-time-zone": s(props.timeZone),
          "data-secondary-time-zone": s(props.secondaryTimeZone),
          "data-locale": s(props.locale) ?? lang,
          "data-week-start": num(props.weekStartsOn),
          "data-day-start": s(props.dayStart),
          "data-day-end": s(props.dayEnd),
          "data-slot-duration": num(props.slotDuration),
          "data-day-max-events": num(props.dayMaxEvents),
          "data-list-days": num(props.listDays),
          "data-editable": props.editable === true ? "" : undefined,
          "data-selectable": props.selectable === true ? "" : undefined,
          "data-fixed-weeks": props.fixedWeeks === true ? "" : undefined,
          "data-sidebar": props.sidebar === false ? "false" : undefined,
          "data-week-numbers": props.showWeekNumber === false ? "false" : undefined,
        },
        jsonScript("data-calendars", rows(props.calendars)),
        jsonScript("data-events", rows(props.events)),
      );
    },
    presets: [
      example(
        "semana",
        "Semana con dos calendarios",
        el("EventCalendar", {
          defaultView: "week",
          defaultDate: "2026-11-19",
          timeZone: "Europe/Madrid",
          weekStartsOn: 1,
          dayStart: "07:00",
          dayEnd: "21:00",
          calendars: [
            { id: "work", name: "Work", color: "1" },
            { id: "home", name: "Home", color: "3" },
          ],
          events: [
            { id: "a", title: "Design review", start: "2026-11-19T10:00", end: "2026-11-19T11:00", calendarId: "work" },
            { id: "b", title: "Gym", start: "2026-11-20T18:00", end: "2026-11-20T19:00", calendarId: "home" },
          ],
        }),
      ),
    ],
  },
];
