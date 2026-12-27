import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// #49: connectedCallback resets _today from the wall clock but must not leave a
// stale _anchor behind when the element reconnects on a later day.
const source = readFileSync(new URL("../dist/home-calendar-card.js", import.meta.url), "utf8");
const method = source.slice(
  source.indexOf("  connectedCallback() {"),
  source.indexOf("  disconnectedCallback() {"),
);
const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const VIEWS = ["agenda", "week", "month", "planner", "year"];

const connected = new Function(
  "dayKey", "startOfDay", "VIEWS", "window", "document",
  "setInterval", "clearInterval", "setTimeout",
  `return ({${method}}).connectedCallback;`,
)(
  dayKey, startOfDay, VIEWS, { addEventListener() {}, removeEventListener() {} },
  { addEventListener() {}, removeEventListener() {} },
  () => 0, () => {},
  (fn) => { pending.push(fn); return 0; },
);

let pending;

function fakeCard(view) {
  pending = [];
  return {
    _config: { default_view: "agenda", days_to_show: 2 },
    _view: view || "agenda",
    _anchor: undefined,
    _today: undefined,
    _hass: {},
    _fetchEvents() {}, _fetchCountdowns() {}, _renderTodoList() {}, _fetchTodoCal() {},
    _render() {}, _keepAwake() {}, _ambientStart() {}, _clockTick() {},
    _startSyncTimer() {}, _updateTravel() {}, _subscribeWeather() {}, _subscribeTodo() {},
  };
}

const staleAnchor = () => { const d = new Date(); d.setDate(d.getDate() - 3); d.setHours(0, 0, 0, 0); return d; };
const todayKey = dayKey(new Date());

test("reconnect on a later day re-anchors a stale agenda and refetches", () => {
  const card = fakeCard();
  card._anchor = staleAnchor();
  connected.call(card);
  assert.equal(dayKey(card._anchor), todayKey);
  assert.equal(pending.length, 1, "a deferred _fetchEvents(false) is scheduled");
});

test("a view the user navigated away from the default keeps its anchor", () => {
  const card = fakeCard("month");
  card._anchor = staleAnchor();
  connected.call(card);
  assert.equal(dayKey(card._anchor), dayKey(staleAnchor()));
  assert.equal(pending.length, 0);
});

test("a fresh anchor is left alone", () => {
  const card = fakeCard();
  card._anchor = startOfDay(new Date());
  connected.call(card);
  assert.equal(dayKey(card._anchor), todayKey);
  assert.equal(pending.length, 0);
});

test("a config without default_view falls back to agenda and still heals", () => {
  const card = fakeCard();
  card._config = { days_to_show: 2 };
  card._anchor = staleAnchor();
  connected.call(card);
  assert.equal(dayKey(card._anchor), todayKey);
  assert.equal(pending.length, 1);
});