export const names = "CDEFGAB";
export const pitch = [
  "C",
  "C♯",
  "D",
  "D♯",
  "E",
  "F",
  "F♯",
  "G",
  "G♯",
  "A",
  "A♯",
  "B",
];
export function pool(mode) {
  // Staff steps measured up from C0. Treble starts one space above E4.
  return [
    [31, 38, "Treble"],
    [18, 26, "Bass"],
  ].flatMap(([low, high, clef]) =>
    mode !== "Mixed" && mode !== clef
      ? []
      : Array.from({ length: high - low + 1 }, (_, i) => {
          const step = low + i,
            name = names[step % 7],
            octave = Math.floor(step / 7);
          return {
            clef,
            name,
            id: name + octave,
            midi: 12 * (octave + 1) + pitch.indexOf(name),
            y: 159 - 11 * (step - (clef === "Treble" ? 30 : 18)),
          };
        }),
  );
}
export function choose(mode, stats, previous, candidates = pool(mode)) {
  const options = candidates.filter((n) => n.name !== previous);
  const weights = options.map(({ id }) => {
    const s = stats[id];
    return s
      ? 1 + 3 * (1 - s.right / s.count) + Math.min(2, s.ms / s.count / 1500)
      : 4;
  });
  let r = Math.random() * weights.reduce((a, b) => a + b);
  return options.find((_, i) => (r -= weights[i]) < 0) ?? options.at(-1);
}
export function midiAnswer([status, key, velocity]) {
  if ((status & 240) === 144 && velocity > 0) return pitch[key % 12];
}
