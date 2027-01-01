import { beatAdvice } from "./timing.js";
import { pitch } from "./trainer.js";
export const windowMs = 180;
const pairs = ["CE", "DF", "EG", "CG"];
// Beethoven, Symphony 9 IV (Schott 1867), first two bars in C with added lower voices.
const phrase = ["CE", "CE", "DF", "CEG", "CEG", "DF", "CE", "D"];
export const lessons = [
  [
    "Find the notes",
    pairs,
    "Read from the bottom up. Tap both notes in either order, then check.",
  ],
  [
    "Play pairs",
    pairs,
    "Play both keys together and release before the next pair.",
  ],
  [
    "Read the shapes",
    ["DF", "CG", "EG", "CE"],
    "Read the spacing without key labels. Look for a third or a fifth.",
  ],
  [
    "Build triads",
    ["CEG", "DFA", "EGB", "CEG"],
    "Add one more note above each pair. Listen for the colour of each triad.",
  ],
  [
    "Change chords",
    ["CEG", "DFA", "CEG", "EGB", "DFA", "EGB", "DFA", "CEG"],
    "Follow the purple stack at your own pace. Lift and move as a group.",
  ],
  ["Ode to Joy", phrase, "Keep the melody on top. The last D stands alone."],
  [
    "Play in time",
    phrase,
    "After four clicks, play one stack per beat with the bass part.",
  ],
  [
    "Two hands",
    ["cE", "E", "gF", "G", "cG", "F", "gE", "D"],
    "Play bass C3 or G2 on beats 1 and 3. Use Z and X for bass, A–G for melody.",
  ],
];
export function noteNumber(n) {
  return n === "c" ? 48 : n === "g" ? 43 : 60 + pitch.indexOf(n);
}
export function label(n) {
  return n === "c" ? "C3" : n === "g" ? "G2" : n;
}
export function same(expected, selected) {
  return (
    selected.length === expected.length &&
    [...expected].every((n) => selected.includes(n))
  );
}
export function gesture(presses) {
  const times = presses.map((p) => p.time);
  const last = Math.max(...times);
  const spread = last - Math.min(...times);
  const overlap = presses.every((p) => p.end == null || p.end >= last);
  return {
    spread: Math.round(spread),
    overlap,
    valid: overlap && spread <= windowMs,
  };
}
export function chordAdvice(shapes, records, extra, timed, together) {
  const i = shapes.findIndex((_, i) => !records[i]?.valid);
  if (i >= 0) {
    const r = records[i];
    const notes = [...shapes[i]].map(label).join(" + ");
    if (!r)
      return i === 0
        ? "Count four clicks, then play " + notes + " on the next beat."
        : "Get ready for " +
            notes +
            " on beat " +
            ((i % 4) + 1) +
            " of bar " +
            (1 + Math.floor(i / 4)) +
            ".";
    if (!r.correct)
      return "Try " + notes + " again. Check each key before you press.";
    return (
      notes +
      " · " +
      (!r.overlap
        ? "Hold the first key until the others are down."
        : "Lower your fingers together in one motion.")
    );
  }
  if (extra)
    return "Play once per beat. Lift your fingers together before the next beat.";
  if (timed) return beatAdvice(records.map((r) => r.offset));
  return together
    ? "You played the notes together. Keep that shape as you move."
    : "You found every note. Try playing them together.";
}
