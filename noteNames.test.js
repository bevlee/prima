import test from "node:test";
import assert from "node:assert/strict";
import { musicalText, noteName } from "./noteNames.js";
test("fixed Do preserves accidentals, octaves and letter shortcuts", () => {
  assert.equal(noteName("C♯", "both"), "C♯ (Do♯)");
  assert.equal(
    musicalText("Play bass C3 or G2. Use A–G for melody.", "solfege"),
    "Play bass Do3 or Sol2. Use A–G for melody.",
  );
  assert.equal(musicalText("C + E + G", "both"), "C (Do) + E (Mi) + G (Sol)");
  assert.equal(musicalText("Middle C", "letters"), "Middle C");
});
