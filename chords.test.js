import test from "node:test";
import assert from "node:assert/strict";
import { gesture, same, lessons, noteNumber } from "./chords.js";
import { bars } from "./ode.js";
test("stack order is free but extra and repeated pitches fail", () => {
  assert.ok(same("CEG", ["G", "C", "E"]));
  for (const keys of [
    ["C", "E"],
    ["C", "E", "E"],
    ["C", "E", "G", "F"],
  ])
    assert.ok(!same("CEG", keys));
});
test("a chord requires a common hold and at most 180 ms spread", () => {
  assert.ok(gesture([{ time: 0, end: 200 }, { time: 180 }]).valid);
  assert.ok(!gesture([{ time: 0 }, { time: 181 }]).valid);
  assert.ok(!gesture([{ time: 0, end: 10 }, { time: 40 }, { time: 70 }]).valid);
});
test("the melody stays on top and bass keys keep their register", () => {
  for (const [, list] of lessons.slice(5))
    assert.equal(list.map((s) => s.at(-1)).join(""), bars.slice(0, 2).join(""));
  assert.deepEqual(["g", "c", "C", "G"].map(noteNumber), [43, 48, 60, 67]);
});
