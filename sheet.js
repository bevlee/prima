import {
  Voice,
  StaveConnector,
  Renderer,
  Stave,
  StaveNote,
  Dot,
  Formatter,
  Barline,
} from "vexflow/bravura";

// Engrave only when the music changes. Playback recolours the existing SVG.
export function engrave(container, events, rhythm = false) {
  container.replaceChildren();
  const count = events.at(-1).bar + 1;
  const across = Math.min(2, count);
  const width = across === 1 ? 365 : 600;
  const stride = rhythm ? 132 : 100;
  const height = Math.ceil(count / across) * stride + 10;
  const renderer = new Renderer(container, Renderer.Backends.SVG);
  renderer.resize(width, height);
  const svg = container.querySelector("svg");
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("aria-label", "Treble clef, four four time");
  svg.style.width = "100%";
  container.style.width = "100%";
  container.style.height = "auto";
  svg.style.maxWidth = width + "px";
  svg.style.height = "auto";
  const context = renderer.getContext();
  const elements = [];
  for (let i = 0; i < count; i++) {
    const left = i % 2 === 0;
    const stave = new Stave(
      left ? 5 : 325,
      Math.floor(i / 2) * stride - 8,
      left ? (across === 1 ? 355 : 320) : 270,
    );
    if (left) stave.addClef("treble");
    if (!i) stave.addTimeSignature("4/4");
    if (i === count - 1) stave.setEndBarType(Barline.type.END);
    stave.setContext(context).draw();
    const group = events
      .filter((e) => e.bar === i)
      .map(({ name, length }) => {
        const note = new StaveNote({
          keys: [name.toLowerCase() + "/4"],
          duration: { 2: "h", 1: "q", 1.5: "qd", 0.5: "8" }[length],
        });
        if (length === 1.5) Dot.buildAndAttach([note]);
        return note;
      });
    Formatter.FormatAndDraw(context, stave, group);
    elements.push(...group.map((n) => n.getSVGElement()));
  }
  const plot = rhythm ? tapLane(svg, elements, events, stride, width) : null;
  return (index, results, taps) => {
    plot?.(taps);
    elements.forEach((el, i) => {
      const color =
        results[i] === true
          ? "#108466"
          : results[i] === false
            ? "#db425d"
            : i === index
              ? "#7049ef"
              : "#28273e";
      el.setAttribute("fill", color);
      el.setAttribute("stroke", color);
      el.classList.toggle("playing", i === index);
    });
  };
}

// VexFlow spaces notes for readability. Interpolate between actual noteheads
// so an exact tap always aligns with its target, even for dotted rhythms.
function tapLane(svg, elements, events, stride, width) {
  const anchors = elements.map((el, i) => {
    const box = el.querySelector(".vf-notehead").getBBox();
    return {
      x: box.x + box.width / 2,
      y: 114 + Math.floor(events[i].bar / 2) * stride,
      beat: events[i].beat,
    };
  });
  const layer = document.createElementNS(svg.namespaceURI, "g");
  svg.append(layer);
  const rows = [...new Set(anchors.map((a) => a.y))];
  layer.innerHTML =
    rows
      .map(
        (y) =>
          `<path d="M12 ${y}H${width - 12}" stroke="#d6d5e7" stroke-width="2"/>`,
      )
      .join("") +
    anchors
      .map(
        ({ x, y }) =>
          `<path class="targetTick" d="M${x} ${y - 10}v20" stroke="#797495" stroke-width="2.5"/>`,
      )
      .join("");
  const dots = document.createElementNS(svg.namespaceURI, "g");
  layer.append(dots);
  return (taps) => {
    dots.innerHTML = taps
      .map(({ beat, i, extra }) => {
        const a = anchors[i];
        const other = anchors[i + (beat < a.beat ? -1 : 1)];
        const scale =
          other?.y === a.y
            ? (other.x - a.x) / (other.beat - a.beat)
            : beat < a.beat
              ? 64
              : (width - 12 - a.x) / events[i].length;
        const x = Math.max(
          7,
          Math.min(width - 7, a.x + (beat - a.beat) * scale),
        );
        return `<circle class="tapDot" cx="${x}" cy="${a.y}" r="6.5" fill="${extra ? "#da425c" : "#7049ef"}" stroke="white" stroke-width="1.5"/>`;
      })
      .join("");
  };
}

// One isolated shape, or a pair of aligned four-beat measures.
export function chordSheet(container, shapes, hands, wrap = false) {
  container.replaceChildren();
  const single = shapes.length === 1,
    width = single || wrap ? 380 : 600,
    height = hands ? 205 : wrap ? 222 : 118;
  const renderer = new Renderer(container, Renderer.Backends.SVG);
  renderer.resize(width, height);
  const svg = container.querySelector("svg");
  container.style.cssText = "width:100%;height:auto";
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.style.cssText = `width:100%;height:auto;max-width:${width}px`;
  svg.setAttribute(
    "aria-label",
    hands ? "Piano grand staff" : "Treble clef chord exercise",
  );
  const ctx = renderer.getContext(),
    groups = [];
  for (let start = 0; start < shapes.length; start += 4) {
    const bar = shapes.slice(start, start + 4);
    const staves = (hands ? ["treble", "bass"] : ["treble"]).map(
      (clef, row) => {
        const staff = new Stave(
          start && !wrap ? 323 : 6,
          row * 88 - 6 + (start && wrap ? 104 : 0),
          single || wrap ? 368 : start ? 270 : 317,
        );
        if (!start || wrap) {
          staff.addClef(clef);
          if (!single && !start) staff.addTimeSignature("4/4");
        }
        if (single) staff.setNoteStartX(184);
        if (start + 4 >= shapes.length && !single)
          staff.setEndBarType(Barline.type.END);
        staff.setContext(ctx).draw();
        return staff;
      },
    );
    const columns = bar.map(() => []);
    const voices = staves.map((staff, row) => {
      const clef = row ? "bass" : "treble";
      const notes = bar.map((shape, i) => {
        const keys = [...shape]
          .filter((n) => (row ? n === n.toLowerCase() : n === n.toUpperCase()))
          .map((n) =>
            n === "c" ? "c/3" : n === "g" ? "g/2" : n.toLowerCase() + "/4",
          );
        const n = new StaveNote({
          keys: keys.length ? keys : ["d/3"],
          clef,
          duration: keys.length ? "q" : "qr",
          auto_stem: true,
        });
        n.setStave(staff);
        if (keys.length) columns[i].push(n);
        return n;
      });
      return new Voice({ num_beats: bar.length, beat_value: 4 }).addTickables(
        notes,
      );
    });
    const left = Math.max(...staves.map((s) => s.getNoteStartX()));
    staves.forEach((s) => s.setNoteStartX(left));
    const layout = new Formatter();
    voices.forEach((v) => layout.joinVoices([v]));
    layout.formatToStave(voices, staves[0]);
    voices.forEach((v, i) => v.draw(ctx, staves[i]));
    if (hands)
      new StaveConnector(...staves)
        .setType("singleLeft")
        .setContext(ctx)
        .draw();
    groups.push(...columns);
  }
  return (index, results) =>
    groups.forEach((group, i) =>
      group.forEach((n) => {
        const el = n.getSVGElement();
        const color =
          results[i] === true
            ? "#108466"
            : results[i] === false
              ? "#cc3458"
              : i === index
                ? "#7049ef"
                : "#26253a";
        el.setAttribute("fill", color);
        el.setAttribute("stroke", color);
        el.classList.toggle("playing", i === index);
      }),
    );
}
