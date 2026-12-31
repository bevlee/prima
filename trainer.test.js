import test from "node:test";
import assert from "node:assert/strict";
import { pool, choose, pitch } from "./trainer.js";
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
      assert.equal(pitch[n.number % 12], n.name);
    });
  }
});
test("mixed includes both clefs and avoids consecutive equal answers", () => {
  assert.equal(pool("Mixed").length, 17);
  for (let i = 0; i < 100; i++)
    assert.notEqual(choose("Mixed", {}, "F").name, "F");
});
