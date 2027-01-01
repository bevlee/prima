import { groups } from "./rhythm.js";

// Bravura glyphs on a single percussion line. Fixed beat widths keep both
// hands, the playhead and tap targets aligned even for two against three.
const unit = 110;
const values = {
  1: "crotchet",
  2: "two quavers",
  3: "quaver triplet",
  4: "four semiquavers",
  h: "minim",
  "-": "crotchet rest",
  "+": "quaver rest and quaver",
};
export function drumScore(code, name) {
  const bar = groups(code);
  const description = bar
    .map(({ symbol }) => values[symbol])
    .filter(Boolean)
    .join(", ");
  const music = bar
    .map(({ symbol, beat, strikes }) => {
      const x = beat * unit;
      if (symbol === "~") return "";
      if (symbol === "-") return `<text x="${x}" y="57">&#xE4E5;</text>`;
      if (symbol === "+")
        return `<text x="${x}" y="57">&#xE4E6;</text><g class="strike" transform="translate(${strikes[0] * unit - 7} 57)"><text text-anchor="start">&#xE1D7;</text></g>`;
      const notes = strikes
        .map(
          (b) => `<g class="strike" transform="translate(${unit * b} 57)">
      <text>${symbol === "h" ? "&#xE0A3;" : "&#xE0A4;"}</text>
      <path d="M6 -1V-38" stroke="currentColor" stroke-width="1.6"/>
    </g>`,
        )
        .join("");
      if (strikes.length === 1) return notes;
      const width = (strikes.at(-1) - beat) * unit;
      const beam = `<path d="M${x + 5.2} 19h${width + 1.6}v5.5h-${width + 1.6}Z"/>`;
      const extra =
        symbol === "4"
          ? `<g transform="translate(0 9)">${beam}</g>`
          : symbol === "3"
            ? `<text class="triplet" x="${x + 6 + width / 2}" y="15">3</text>`
            : "";
      return notes + beam + extra;
    })
    .join("");
  return `<svg class="drumScore" role="img" aria-label="${name}, four four time, ${description}" viewBox="0 0 440 78">
   <path d="M-40 57H440 M-40 37V77 M433 37V77" stroke="currentColor" stroke-width="1.5"/>
   <path d="M439 37V77" stroke="currentColor" stroke-width="5"/>
   ${name === "Drum" ? "" : `<text class="handLabel" x="-56" y="63">${name[0]}</text>`}
   <g class="meter"><text x="-25" y="47">&#xE084;</text><text x="-25" y="67">&#xE084;</text></g>
   ${music}</svg>`;
}
