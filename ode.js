// Beethoven, Symphony 9, IV, Joy theme (Schott, London 1867).
// First eight bars transposed from D to C, durations in quarter beats.
export const bars = [
  "EEFG",
  "GFED",
  "CCDE",
  "EDD",
  "EEFG",
  "GFED",
  "CCDE",
  "DCC",
];
export const notes = "CDEFG";
export function score(lines) {
  let beat = 0;
  return lines.flatMap((line, bar) =>
    [...line].map((name, i) => {
      const length = line.length === 3 ? [1.5, 0.5, 2][i] : 1;
      const event = { name, beat, length, bar };
      beat += length;
      return event;
    }),
  );
}
export function fresh(previous) {
  let line;
  do {
    line = "";
    let i = Math.floor(Math.random() * 5);
    while (line.length < 8) {
      line += notes[i];
      const options = [i - 2, i - 1, i + 1, i + 2].filter((j) => notes[j]);
      i = options[Math.floor(Math.random() * options.length)];
    }
  } while (line === previous);
  return [line.slice(0, 4), line.slice(4)];
}
export function target(events, beat) {
  // Short notes get disjoint early/late windows.
  return events.findIndex(
    ({ beat: b, length }, i) =>
      beat >= b - Math.min(0.38, (events[i - 1]?.length ?? 1) / 2) &&
      beat < b + Math.min(0.38, length / 2),
  );
}
