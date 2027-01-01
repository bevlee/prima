import test from "node:test";
import assert from "node:assert/strict";
import { beatAdvice, noteAdvice } from "./timing.js";
import { chordAdvice } from "./chords.js";

test("timing coaching distinguishes consistent direction, mixed taps and outliers", () => {
  assert.match(beatAdvice([-100, -95, -120, 1]), /early/);
  assert.match(beatAdvice([90, 120, 100]), /late/);
  assert.match(beatAdvice([-120, 95, -150, 120]), /varies/);
  assert.match(beatAdvice([200, 1, 0, -12]), /same pulse/);
  assert.match(beatAdvice([90, 120]), /same pulse/);
});
test("rhythm coaching locates the first missed or wrong note", () => {
  const events = [
    { bar: 0, beat: 0, name: "E" },
    { bar: 0, beat: 1.5, name: "D" },
  ];
  assert.match(noteAdvice(events, [], 4, 0), /four clicks/);
  assert.match(noteAdvice(events, [{ ms: 0 }], 4, 0), /Bar 4.*halfway/);
  assert.match(
    noteAdvice(events, [{ ms: 0, wrong: "C" }], 4, 0),
    /Play E instead of C/,
  );
  assert.match(
    noteAdvice(events, [{ ms: 0 }, { ms: 0 }], 4, 1),
    /once per note/,
  );
});
test("chord advice distinguishes a wrong pitch, lack of overlap and a missed beat", () => {
  const advice = (r) =>
    chordAdvice(["CE", "DF"], [{ valid: true }, r], 0, true, true);
  assert.match(advice({ correct: false }), /D \+ F again/);
  assert.match(advice({ correct: true, overlap: false }), /Hold the first/);
  assert.match(advice({ correct: true, overlap: true }), /one motion/);
  assert.match(advice(undefined), /beat 2 of bar 1/);
});
