import test from "node:test";
import assert from "node:assert/strict";
import { drills, pattern, match, result } from "./rhythm.js";
test("subdivisions stay inside the bar and every strike is playable", () => {
  for (const [, , ...codes] of drills)
    for (const code of codes) {
      const beats = pattern(code);
      beats.forEach((b, i) => {
        assert.ok(b >= 0 && b < 4);
        assert.equal(match(beats, b), i);
      });
    }
  assert.deepEqual(pattern("1-1-"), [0, 2]);
  assert.deepEqual(pattern("++++"), [0.5, 1.5, 2.5, 3.5]);
  assert.deepEqual(pattern("3---"), [0, 1 / 3, 2 / 3]);
  assert.equal(pattern("4444").length, 16);
  assert.equal(match(pattern("1111"), 0.5), -1);
  assert.equal(match(pattern("4444"), 0.126), 1);
});
test("a stronger hand cannot mask misses or extra taps", () => {
  const left = {
    name: "Left",
    beats: pattern("1111"),
    hits: [0, 0, 0, 0],
    extra: 0,
  };
  const right = {
    name: "Right",
    beats: pattern("2222"),
    hits: [0, 0, 0, 0, 0, 0, 0],
    extra: 1,
  };
  const summary = result([left, right]);
  assert.equal(summary.score, 75);
  assert.match(summary.cue, /Right.*beat 4/);
  assert.equal(result([{ ...left, hits: [], extra: 3 }]).score, 0);
});
