import { pitchMarkup } from "./noteNames.js";
const types = { 1: "Quarter", 1.5: "Dotted quarter", 0.5: "Eighth", 2: "Half" };
export function position(e, first) {
  return (
    "Bar " +
    (first + e.bar) +
    " · Beat " +
    (1 + Math.floor(e.beat % 4)) +
    (e.beat % 1 ? " &" : "")
  );
}
export function delta(ms) {
  return ms === 0
    ? "On beat"
    : Math.abs(ms) + " ms " + (ms < 0 ? "early" : "late");
}
// Coaching is separate from scoring. Ignore small differences and isolated outliers.
export function beatAdvice(offsets) {
  const trend = Math.max(3, Math.ceil((offsets.length * 2) / 3));
  if (offsets.filter((n) => n < -80).length >= trend)
    return "You tend to play early. Wait a little longer for the beat.";
  if (offsets.filter((n) => n > 80).length >= trend)
    return "You tend to play late. Get ready a little sooner.";
  if (offsets.filter((n) => Math.abs(n) > 80).length >= trend)
    return "Your timing varies. Count each beat evenly.";
  return "Keep the same pulse as you play.";
}
export function noteAdvice(events, hits, first, errors) {
  if (!hits.some(Boolean))
    return "Count four clicks, then come in on the next beat.";
  const i = events.findIndex((_, i) => !hits[i] || hits[i].wrong);
  if (i >= 0) {
    const e = events[i];
    const action = hits[i]
      ? "Play " + e.name + " instead of " + hits[i].wrong
      : e.beat % 1
        ? "Come in halfway between beats"
        : "Come in on the beat";
    return position(e, first) + " · " + action + ".";
  }
  if (errors)
    return "Tap once per note. Let longer notes ring across the beats.";
  return beatAdvice(hits.map((h) => h.ms));
}
export function review(events, hits, first, offset, extras = []) {
  const rows = events
    .map((e, i) => {
      const type = types[e.length];

      const hit = hits[i];

      return `<tr><td>${position(e, first)}<br>${pitchMarkup(e.name)} · ${type}</td><td>${hit ? delta(hit.ms) + (hit.wrong ? " · played " + pitchMarkup(hit.wrong) : "") : "Missed"}</td></tr>`;
    })
    .join("");
  return `<div class="timing"><details><summary>Review each note</summary><table>${rows}</table>${extras.length ? "<p>Extra taps relative to the nearest note<br>" + extras.join("<br>") + "</p>" : ""}<p>Times are estimates from the start of each note. Device correction ${offset} ms.</p></details></div>`;
}
