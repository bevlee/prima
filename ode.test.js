import test from "node:test";
import assert from "node:assert/strict";
import { bars, score, target, fresh } from "./ode.js";
test("two four-bar phrases and distinct cadences", () => {
  const events = score(bars);
  assert.equal(events.length, 30);
  assert.deepEqual(
    events.filter((e) => e.length === 2).map((e) => [e.beat, e.name]),
    [
      [14, "D"],
      [30, "C"],
    ],
  );
  for (const [i, e] of events.entries())
    assert.equal(target(events, e.beat), i);
  assert.equal(target(events, 13.74), 13);
  assert.equal(target(events, 13.76), 14);
  assert.equal(target(events, 15), -1);
});
test("new reading uses only the five learned pitches", () => {
  const first = fresh().join("");
  const second = fresh(first).join("");
  assert.notEqual(first, second);
  assert.match(second, /^[CDEFG]{8}$/);
});
