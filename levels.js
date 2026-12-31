import { choose, pool } from "./trainer.js";

const all = { staff: true, above: true, below: true };
const notes = pool("Mixed", { depth: 4, Treble: all, Bass: all });
export const chapters = ["Within the staff", "Beyond the staff"];
export const levels = [];
function add(title, filter, review = [], challenge = false) {
  const focus = notes.filter(filter);
  const candidates = [...new Set([...focus, ...review])];
  levels.push({
    title,
    focus,
    review,
    candidates,
    challenge,
    length: challenge || review.length ? 20 : 10,
  });
}

const staff = notes.filter((n) => !n.depth);
for (const clef of ["Treble", "Bass"]) {
  const onStaff = (n) => n.clef === clef && !n.depth;
  add(
    clef + " landmarks",
    (n) => onStaff(n) && [0, clef === "Treble" ? 2 : 6, 8].includes(n.pos),
  );
  add(clef + " spaces", (n) => onStaff(n) && n.pos % 2 === 1);
  add(clef + " lines", (n) => onStaff(n) && n.pos % 2 === 0);
  add("All " + clef.toLowerCase() + " notes", onStaff);
}
add("Mixed clefs", (n) => !n.depth);
add("Staff fluency", (n) => !n.depth, [], true);

function extend(clef, region, depth) {
  const title = (region === "above" ? "Above " : "Below ") + clef.toLowerCase();
  add(
    title + (depth === 2 ? " · 2 lines" : ""),
    (n) => n.clef === clef && n.region === region && n.depth === depth,
    notes.filter(
      (n) =>
        n.clef === clef &&
        n.depth < depth &&
        (n.region === region || (region === "above" ? n.pos >= 6 : n.pos <= 2)),
    ),
  );
}
extend("Treble", "below", 1);
extend("Bass", "above", 1);
add(
  "Middle C",
  (n) => n.label === "C4",
  notes.filter(
    (n) => ["A3", "B3", "D4", "E4"].includes(n.label) && n.depth <= 1,
  ),
);
extend("Treble", "above", 1);
extend("Bass", "below", 1);
add("One ledger line", (n) => n.depth === 1, staff);
extend("Treble", "below", 2);
extend("Bass", "above", 2);
extend("Treble", "above", 2);
extend("Bass", "below", 2);
add("Mixed range", (n) => n.depth <= 2);
for (const depth of [3, 4])
  add(
    depth === 3 ? "Three ledger lines" : "Four ledger lines",
    (n) => n.depth === depth,
    notes.filter((n) => n.depth === depth - 1),
  );
add("Extended fluency", () => true, [], true);

export function question(level, stats, previous, index, seen) {
  // In each teaching round, introduce new positions more frequently, then mix freely.
  const teaching = level.review.length > 0 && index < 15;
  const focus = [2, 6, 8, 10, 12, 14].includes(index);
  const group = teaching
    ? focus
      ? level.focus
      : level.review
    : level.candidates;
  const fresh = group.filter((n) => !seen.has(n.id) && n.name !== previous);
  const candidates =
    (teaching || !level.review.length) && fresh.length ? fresh : group;
  return choose("Mixed", stats, previous, candidates);
}

export function hint(note) {
  if (!note.depth)
    return (
      note.clef +
      " · " +
      (note.pos % 2
        ? "Space " + (note.pos + 1) / 2
        : "Line " + (note.pos / 2 + 1)) +
      " from bottom"
    );
  const anchor = note.clef === "Treble" ? ["E", "F"] : ["G", "A"];
  const distance = note.pos < 0 ? -note.pos : note.pos - 8;
  return (
    distance +
    (distance === 1 ? " step " : " steps ") +
    note.region +
    " " +
    anchor[Number(note.pos > 8)]
  );
}
