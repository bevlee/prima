import test from "node:test";
import assert from "node:assert/strict";
import { pool, choose, pitch } from "./trainer.js";
test("staff ranges and placement", () => {
  for (const [mode, ids, y] of [
    ["Treble", "E4 F4 G4 A4 B4 C5 D5 E5 F5", 159],
    ["Bass", "G2 A2 B2 C3 D3 E3 F3 G3 A3", 159],
  ]) {
    const notes = pool(mode);
    assert.deepEqual(
      notes.map((n) => n.id),
      ids.split(" "),
    );
    notes.forEach((n, i) => {
      assert.equal(n.y, y - i * 11);
      assert.equal(pitch[n.number % 12], n.name);
    });
  }
});
test("mixed includes both clefs and avoids consecutive equal answers", () => {
  assert.equal(pool("Mixed").length, 18);
  for (let i = 0; i < 100; i++)
    assert.notEqual(choose("Mixed", {}, "F").name, "F");
});

import { defaultRanges, ledgerPath } from "./trainer.js";
import { levels, question } from "./levels.js";
test("each extension adds the space and line in both directions", () => {
  for (const [number, expected] of [
    [11, "C4 D4"],
    [12, "B3 C4"],
    [13, "C4 C4"],
    [14, "G5 A5"],
    [15, "E2 F2"],
    [17, "A3 B3"],
    [18, "D4 E4"],
    [19, "B5 C6"],
    [20, "C2 D2"],
  ]) {
    assert.equal(
      levels[number - 1].focus.map((n) => n.label).join(" "),
      expected,
    );
  }
  const notes = levels.at(-1).candidates;
  assert.equal(new Set(notes.map((n) => n.id)).size, 50);
  for (const n of notes) {
    assert.equal(n.name, pitch[n.number % 12]);
    assert.equal(
      ledgerPath(n).split("M").length - 1,
      Math.floor(Math.max(Math.abs(n.y - 115) - 44, 0) / 22),
    );
  }
  assert.equal(
    ledgerPath(notes[0]),
    "M279 181H322 M279 203H322 M279 225H322 M279 247H322",
  );
  assert.equal(
    ledgerPath(notes[24]),
    "M279 49H322 M279 27H322 M279 5H322 M279 -17H322",
  );
});
test("independent free ranges allow outside-only drills", () => {
  const ranges = defaultRanges();
  ranges.Treble = { staff: false, below: true, above: false };
  ranges.Bass.above = true;
  ranges.depth = 2;
  assert.deepEqual(
    pool("Treble", ranges).map((n) => n.label),
    ["A3", "B3", "C4", "D4"],
  );
  assert.equal(pool("Bass", ranges).length, 13);
  assert.equal(pool("Mixed", ranges).length, 17);
});
test("all levels are playable and gradually introduce new positions", () => {
  assert.equal(levels.length, 24);
  for (const level of levels) {
    const seen = new Set();
    let last;
    for (let i = 0; i < level.length; i++) {
      const n = question(level, {}, last, i, seen);
      assert.ok(level.candidates.includes(n));
      assert.notEqual(n.name, last);
      seen.add(n.id);
      last = n.name;
      if (level.review.length && i === 14)
        assert.ok(
          level.focus.filter((f) => seen.has(f.id)).length >=
            Math.min(2, level.focus.length),
        );
    }
  }
});
