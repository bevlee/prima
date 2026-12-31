import {
  Renderer,
  Stave,
  StaveNote,
  Dot,
  Formatter,
  Barline,
} from "vexflow/bravura";

// Engrave only when the music changes. Playback recolours the existing SVG.
export function engrave(container, events) {
  container.replaceChildren();
  const count = events.at(-1).bar + 1;
  const across = Math.min(2, count);
  const width = across === 1 ? 365 : 600;
  const height = Math.ceil(count / across) * 100 + 10;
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
      Math.floor(i / 2) * 100 - 8,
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
  return (index, results) =>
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
}
