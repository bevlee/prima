import test from "node:test";
import assert from "node:assert/strict";
import { pool, choose, midiAnswer } from "./trainer.js";
test("staff ranges and placement", () => {
  for (const [mode, ids, y] of [
    ["Treble", "F4 G4 A4 B4 C5 D5 E5 F5", 148],
    ["Bass", "G2 A2 B2 C3 D3 E3 F3 G3 A3", 159],
  ]) {
    const notes = pool(mode);
    assert.deepEqual(
      notes.map((n) => n.id),
      ids.split(" "),
    );
    notes.forEach((n, i) => {
      assert.equal(n.y, y - i * 11);
      assert.equal(midiAnswer([144, n.midi, 90]), n.name);
    });
  }
});
test("octave independent MIDI note-on, ignores releases and control messages", () => {
  for (const key of [36, 48, 60, 72])
    assert.equal(midiAnswer([150, key, 1]), "C");
  for (const message of [
    [144, 60, 0],
    [128, 60, 90],
    [176, 60, 90],
  ])
    assert.equal(midiAnswer(message), undefined);
});
test("mixed includes both clefs and avoids consecutive equal answers", () => {
  assert.equal(pool("Mixed").length, 17);
  for (let i = 0; i < 100; i++)
    assert.notEqual(choose("Mixed", {}, "F").name, "F");
});
