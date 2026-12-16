// Nivel del título de un componente (core/heading, prop `headingLevel`): valores admitidos, el nivel de siempre por
// defecto, y el marcado de los nueve componentes que lo admiten desde la 0.6.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { render } from "./helpers/react.mjs";
import { headingLevel, headingTag } from "../../zui/src/core/heading.ts";
import { ActivityFeed } from "../../zui/src/components/dashboard/ActivityFeed.tsx";
import { ApprovalCard } from "../../zui/src/components/ai/ApprovalCard.tsx";
import { Artifact } from "../../zui/src/components/ai/Artifact.tsx";
import { CalendarHeatmap } from "../../zui/src/components/agenda/CalendarHeatmap.tsx";
import { HabitCalendar } from "../../zui/src/components/agenda/HabitCalendar.tsx";
import { KanbanBoard } from "../../zui/src/components/dashboard/KanbanBoard.tsx";
import { MessageList } from "../../zui/src/components/chat/MessageList.tsx";
import { ReviewSummary } from "../../zui/src/components/data/ReviewSummary.tsx";
import { SlotPicker } from "../../zui/src/components/agenda/SlotPicker.tsx";

describe("headingLevel", () => {
  test("acepta 2–6 como número o como texto de atributo; lo demás da el nivel por defecto", () => {
    for (const n of [2, 3, 4, 5, 6]) {
      assert.equal(headingLevel(n, 3), n);
      assert.equal(headingLevel(String(n), 4), n);
    }
    for (const bad of [1, 7, 2.5, 0, -3, "", " ", "h2", "abc", null, undefined, Number.NaN, {}]) assert.equal(headingLevel(bad, 4), 4);
    assert.equal(headingTag(5), "h5");
  });
});

/** Etiqueta del elemento con la clase dada en el marcado. */
const tagOf = (html: string, cls: string) => html.match(new RegExp(`<(h\\d)[^>]*class="${cls}"`))?.[1];

const NOW = Date.parse("2026-11-19T12:00:00Z");
const CASES: [string, (level?: number) => string, string, string][] = [
  [
    "CalendarHeatmap",
    (headingLevel) => render(CalendarHeatmap, { title: "Commits", today: "2026-11-19", values: {}, headingLevel }),
    "z-heatmap__title",
    "h3",
  ],
  [
    "HabitCalendar",
    (headingLevel) => render(HabitCalendar, { today: "2026-11-19", month: "2026-11", headingLevel }),
    "z-habit__month",
    "h3",
  ],
  ["SlotPicker", (headingLevel) => render(SlotPicker, { slots: [], now: NOW, headingLevel }), "z-slotpicker__title", "h3"],
  [
    "Artifact",
    (headingLevel) => render(Artifact, { title: "Card", versions: [{ code: "<p>Hi</p>" }], headingLevel }),
    "z-artifact__title",
    "h3",
  ],
  [
    "KanbanBoard",
    (headingLevel) => render(KanbanBoard, { label: "Board", columns: [{ id: "todo", title: "To do", cards: [] }], headingLevel }),
    "z-kanban__column-title",
    "h3",
  ],
  ["ApprovalCard", (headingLevel) => render(ApprovalCard, { id: "a", title: "Deploy", headingLevel }), "z-approval__title", "h4"],
  [
    "MessageList",
    (headingLevel) =>
      render(MessageList, {
        label: "Messages",
        me: "me",
        now: NOW,
        timeZone: "UTC",
        messages: [{ id: "1", author: { id: "ana", name: "Ana" }, text: "Hi", at: NOW - 3600_000 }],
        headingLevel,
      }),
    "z-date-separator__label",
    "h3",
  ],
  [
    "ActivityFeed",
    (headingLevel) =>
      render(ActivityFeed, {
        now: NOW,
        timeZone: "UTC",
        items: [{ id: "1", actor: { name: "Ana" }, action: "closed", target: "#42", at: NOW - 60_000 }],
        headingLevel,
      }),
    "z-activity__day",
    "h3",
  ],
  [
    "ReviewSummary",
    (headingLevel) => render(ReviewSummary, { title: "Reviews", distribution: { 5: 3, 4: 1 }, headingLevel }),
    "z-review-summary__title",
    "h3",
  ],
];

describe("componentes con headingLevel", () => {
  for (const [name, html, cls, fallback] of CASES) {
    test(`${name}: ${fallback} por defecto, el nivel pedido con headingLevel`, () => {
      assert.equal(tagOf(html(), cls), fallback, `${name} por defecto`);
      assert.equal(tagOf(html(2), cls), "h2", `${name} con headingLevel 2`);
      assert.equal(tagOf(html(5), cls), "h5", `${name} con headingLevel 5`);
    });
  }
});
