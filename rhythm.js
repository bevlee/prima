import { beatAdvice } from "./timing.js";

// Each string spans four beats. A digit gives the evenly spaced strikes
// within that beat. A dash is a rest, + is an offbeat, and h~ spans two beats.
export const drills = [
  ["Crotchets", "One tap per click. Count 1, 2, 3, 4.", "1111"],
  ["Minims", "Tap on 1 and 3. Count both beats of each minim.", "h~h~"],
  ["Quavers", "Two even taps per beat. Count 1 and 2 and.", "2222"],
  ["Change pace", "Play one, then two. Keep the clicks steady.", "1212"],
  ["Semiquavers", "Four taps per beat. Count 1 e and a.", "4444"],
  ["Subdivisions", "Play one, two, four, then two taps per beat.", "1242"],
  ["Offbeats", "Tap the ‘and’ halfway between each pair of clicks.", "++++"],
  ["Triplets", "Fit three even taps in each beat. Count 1 trip let.", "3333"],
  ["Together", "Land both hands on each click.", "1111", "1111"],
  ["Take turns", "Left on 1 and 3. Right on 2 and 4.", "1-1-", "-1-1"],
  [
    "Alternating quavers",
    "Left on the click. Right on the ‘and’.",
    "1111",
    "++++",
  ],
  [
    "Right hand doubles",
    "Keep the left steady. Add a right tap between clicks.",
    "1111",
    "2222",
  ],
  [
    "Left hand doubles",
    "Keep the right steady. Add a left tap between clicks.",
    "2222",
    "1111",
  ],
  [
    "Two against three",
    "Start each beat together. Play two left taps against three right taps.",
    "2222",
    "3333",
  ],
];

// One group per beat, shared by the score, audio and tap targets.
export function groups(code) {
  return [...code].map((symbol, beat) => {
    const count = symbol === "h" || symbol === "+" ? 1 : Number(symbol) || 0;
    const strikes = Array.from(
      { length: count },
      (_, i) => beat + (symbol === "+" ? 0.5 : i / count),
    );
    return { symbol, beat, strikes };
  });
}

export function pattern(code) {
  return groups(code).flatMap((group) => group.strikes);
}

// Adjacent windows meet at most halfway between strikes. A duplicate
// cannot fill the next slot, and the two hands never borrow each other's hits.
export function match(beats, beat) {
  return beats.findIndex(
    (b, i) =>
      beat >= b - Math.min(0.32, (b - (beats[i - 1] ?? -1)) / 2) &&
      beat < b + Math.min(0.32, ((beats[i + 1] ?? 5) - b) / 2),
  );
}
export function result(lanes) {
  const rows = lanes.map(({ name, beats, hits, extra }) => {
    const count = hits.filter(Number.isFinite).length;
    const percent = Math.max(
      0,
      Math.round((100 * (count - extra)) / beats.length),
    );
    return { name, percent, count, total: beats.length, extra };
  });
  const score = Math.min(...rows.map((r) => r.percent));
  const weakest = rows.findIndex((r) => r.percent === score);
  const { beats, hits, name, extra } = lanes[weakest];
  const missed = beats.findIndex((_, i) => hits[i] == null);
  const cue =
    missed >= 0
      ? "Try beat " +
        (Math.floor(beats[missed]) + 1 + " again. Tap once for each dot.")
      : extra
        ? "Leave the empty spaces silent."
        : beatAdvice(hits);
  return { rows, score, cue: (lanes.length > 1 ? name + " · " : "") + cue };
}
