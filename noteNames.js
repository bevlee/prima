// Fixed Do. Keep the letter-based pitches for scoring, shortcuts and saved stats.
const syllables = {
  C: "Do",
  D: "Re",
  E: "Mi",
  F: "Fa",
  G: "Sol",
  A: "La",
  B: "Ti",
};
export function noteName(pitch, mode) {
  const sol = syllables[pitch[0]] + pitch.slice(1);
  return mode === "solfege"
    ? sol
    : mode === "both"
      ? pitch + " (" + sol + ")"
      : pitch;
}

// Only apply to musical text. Leave keyboard ranges like A–G unchanged.
const pitches = /(?<![\w–])[A-G]♯?\d*(?![\w–♯])/g;
export function musicalText(text, mode) {
  return text.replace(pitches, (pitch) => noteName(pitch, mode));
}
export function pitchMarkup(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replace(
      pitches,
      (pitch) =>
        `<span data-pitch="${pitch}">${noteName(pitch, displayMode)}</span>`,
    );
}
let displayMode = "letters";
export function setDisplayMode(mode) {
  displayMode = mode;
  for (const element of document.querySelectorAll("[data-pitch]")) {
    element.textContent = noteName(element.dataset.pitch, mode);
  }
}
