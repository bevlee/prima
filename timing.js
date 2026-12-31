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
export function review(events, hits, first, offset, extras = []) {
  const groups = new Map();
  const rows = events
    .map((e, i) => {
      const type = types[e.length];
      if (!groups.has(type)) groups.set(type, []);
      const hit = hits[i];
      groups.get(type).push(hit);
      return `<tr><td>${position(e, first)}<br>${e.name} · ${type}</td><td>${hit ? delta(hit.ms) + (hit.wrong ? " · played " + hit.wrong : "") : "Missed"}</td></tr>`;
    })
    .join("");
  const averages = Array.from(groups, ([type, all]) => {
    const taps = all.filter(Boolean);
    const mean = taps.length
      ? Math.round(taps.reduce((s, t) => s + Math.abs(t.ms), 0) / taps.length)
      : null;
    return `<tr><td>${type}</td><td>${taps.length}/${all.length}</td><td>${mean === null ? "—" : mean + " ms"}</td></tr>`;
  }).join("");
  return `<div class="timing"><table><tr><th>Note value</th><th>Hits</th><th>Avg. error</th></tr>${averages}</table><details ${events.length <= 4 ? "open" : ""}><summary>Every note · early or late</summary><table>${rows}</table>${extras.length ? "<p>Extra taps relative to the nearest note<br>" + extras.join("<br>") + "</p>" : ""}</details><p>Estimated start times only. Average error uses matched taps, early or late. Device correction ${offset} ms.</p></div>`;
}
