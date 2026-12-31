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
export const clefs = ["Treble", "Bass"];
export function defaultRanges() {
  return {
    depth: 1,
    Treble: { staff: true, above: false, below: false },
    Bass: { staff: true, above: false, below: false },
  };
}

export function pool(mode, ranges = defaultRanges()) {
  return clefs
    .filter((c) => mode === "Mixed" || c === mode)
    .flatMap((clef) => {
      const notes = [];
      const bottom = clef === "Treble" ? 30 : 18;
      for (let pos = -2 * ranges.depth; pos <= 8 + 2 * ranges.depth; pos++) {
        const region = pos < 0 ? "below" : pos > 8 ? "above" : "staff";
        if (!ranges[clef][region]) continue;
        const distance = Math.max(0, -pos, pos - 8);
        const step = bottom + pos,
          name = names[step % 7],
          octave = Math.floor(step / 7);
        const label = name + octave;
        // Keep existing pitch stats (including Ode's treble C4) in their original clef.
        const id = octave >= 4 === (clef === "Treble") ? label : clef + label;
        notes.push({
          clef,
          name,
          id,
          label,
          pos,
          region,
          depth: Math.ceil(distance / 2),
          lines: Math.floor(distance / 2),
          number: 12 * (octave + 1) + pitch.indexOf(name),
          y: 159 - 11 * pos,
        });
      }
      return notes;
    });
}
export function ledgerPath(note) {
  return Array.from(
    { length: note.lines },
    (_, i) =>
      "M279 " +
      (note.pos < 0 ? 159 + 22 * (i + 1) : 71 - 22 * (i + 1)) +
      "H322",
  ).join(" ");
}
export function choose(mode, stats, previous, candidates = pool(mode)) {
  const different = candidates.filter((n) => n.name !== previous);
  const options = different.length ? different : candidates;
  const weights = options.map(({ id }) => {
    const s = stats[id];
    return s
      ? 1 + 3 * (1 - s.right / s.count) + Math.min(2, s.ms / s.count / 1500)
      : 4;
  });
  let r = Math.random() * weights.reduce((a, b) => a + b);
  return options.find((_, i) => (r -= weights[i]) < 0) ?? options.at(-1);
}
