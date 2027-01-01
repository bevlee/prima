import { musicalText, pitchMarkup } from "./noteNames";
import { lessonControls } from "./controls";
import {
  lessons,
  noteNumber,
  label,
  chordAdvice,
  gesture,
  same,
  windowMs,
} from "./chords";
import { chordSheet } from "./sheet";
import { target } from "./ode";
import { delta } from "./timing";

const $ = (id) => document.getElementById(id);
const names = (notes) => [...notes].map(label).join(" + ");
const ms = (n) => (n == null ? "—" : n + " ms");

export function chordJourney({ show, data, save, keys, play, unlock }) {
  const state = (data.chords ??= { step: 0, tempo: 60, best: {} });
  let active = false,
    step,
    shapes,
    index,
    together,
    results,
    records,
    selection,
    firstTry,
    started,
    mark;
  let pending = [],
    auto,
    timer,
    frame,
    track,
    origin,
    period,
    running = false,
    extra,
    events;
  const held = new Map();
  const timed = () => step === 6 && together;
  const current = () => shapes[index];
  const buttons = {
    ...keys,
    c: $("bassPads").children[0],
    g: $("bassPads").children[1],
  };
  function clear() {
    clearTimeout(auto);
    clearTimeout(timer);
    pending = [];
    held.clear();
    selection = [];
    for (const button of Object.values(buttons)) {
      delete button.dataset.hint;
      delete button.dataset.result;
    }
  }
  function cancel() {
    cancelAnimationFrame(frame);
    track?.stop();
    track = null;
    running = false;
    clear();
  }
  // Choose the range for a whole lesson so keys never move between attacks.
  const supportsFive = () =>
    shapes.every((shape) => /^[CDEFGcg]+$/.test(shape));
  function keyboard(enabled) {
    document.body.classList.toggle("simultaneous", enabled);
    const compact = enabled && state.five && supportsFive();
    $("piano").classList.toggle("five", !!compact);
    $("piano").ariaLabel = compact
      ? musicalText("Piano from C to G", data.naming)
      : "One octave piano";
    for (const [n, key] of Object.entries(keys))
      key.hidden = !!compact && ["G♯", "A", "A♯", "B"].includes(n);
  }
  function leave() {
    if (!active) return;
    cancel();
    active = false;
    keyboard(false);
    document.body.classList.remove("multi", "noLabels");
    for (const id of ["bassPads", "chordActions", "chordInfo"])
      $(id).hidden = true;
  }
  function load(s, mode = state.modes?.[s] ?? s !== 0) {
    cancel();
    step = state.step = s;
    together = mode;
    save();
    const [, list, tip] = lessons[s];
    shapes = list;
    keyboard(mode);
    const passed = (i) =>
      ["build", "together", "mixed"].some((key) => state.best[i]?.[key] >= 80);
    events = list.map((_, beat) => ({ beat, length: 1 }));
    document.body.classList.toggle("noLabels", s === 2);
    lessonControls({
      show,
      lessons,
      step: s,
      passed,
      load,
      tip:
        (s === 6 && !mode
          ? "Rehearse without a clock. Switch to Together for the timed round."
          : s < 2
            ? lessons[mode ? 1 : 0][2]
            : tip) +
        (mode
          ? " Hold the keys together within 180 ms."
          : " Choose the notes in any order, then press Check."),
      mode: `<div class="chordModes"><button aria-pressed="${!mode}">One by one</button><button aria-pressed="${mode}">Together</button></div>`,
      actions: `<button id="listen">▶ Listen</button>
   ${timed() ? `<select id="tempo" aria-label="Tempo">${[48, 60, 72, 84, 96].map((v) => `<option value="${v}" ${state.tempo === v ? "selected" : ""}>${v} BPM</option>`).join("")}</select>` : ""}
   ${mode && supportsFive() ? '<button id="range" aria-label="Five white keys" aria-pressed="' + !!state.five + '">5 keys</button>' : ""}
`,
    });
    document.querySelectorAll(".chordModes button").forEach(
      (b, i) =>
        (b.onclick = () => {
          if (together === !!i) return;
          const keep =
            !running && index < shapes.length && step !== 6 ? index : 0;
          const previous = records.slice(0, keep);
          (state.modes ??= {})[s] = !!i;
          load(s, !!i);
          if (keep) {
            records = previous;
            results = previous.map(() => true);
            index = keep;
            present();
          }
        }),
    );
    if ($("range"))
      $("range").onclick = () => {
        state.five = !state.five;
        save();
        keyboard(true);
        $("range").setAttribute("aria-pressed", state.five);
      };

    if (timed()) {
      $("tempo").onchange = (e) => {
        state.tempo = +e.target.value;
        load(s);
      };
    }
    $("listen").onclick = () => {
      if (running) return load(s);
      const notes = current() || shapes[0];
      for (const n of notes) play(noteNumber(n), 0.75);
    };
    $("piano").hidden = false;
    $("bassPads").hidden = s !== 7;
    $("chordInfo").hidden = false;
    $("chordActions").hidden = together;
    $("chordActions").innerHTML =
      `<button id="undo">Clear</button><button class="primary" id="checkChord">Check</button>`;
    $("undo").onclick = () => {
      clear();
      paint("Try again");
    };
    $("checkChord").onclick = () => {
      if (results[index]) return advance();
      if (!selection.length) return;
      for (const n of selection) play(noteNumber(n), 0.75);
      grade(index, selection, performance.now());
    };
    index = extra = 0;
    results = [];
    records = [];
    present();
  }
  const portrait = matchMedia(
    "(orientation:portrait) and (max-width:620px) and (min-height:660px)",
  );
  function redraw() {
    mark = chordSheet(
      $("sheet"),
      step < 4 ? [current()] : shapes,
      step === 7,
      step >= 4 && step < 7 && portrait.matches,
    );
  }
  portrait.addEventListener("change", () => {
    if (active && step >= 4 && step < 7 && current()) {
      redraw();
      mark(index, results);
    }
  });
  function present() {
    clear();
    firstTry = true;
    started = performance.now();
    if (step < 4 || !index) redraw();
    mark(step < 4 ? 0 : index, step < 4 ? [] : results);
    paint(
      timed()
        ? "Tap any key for a four-beat count-in"
        : step === 0 && index === 0
          ? "Start with C and E. They share one stem."
          : together
            ? "Play " +
              current().length +
              (current().length === 1 ? " note" : " notes together")
            : "Select " + current().length + " · Check to hear the stack",
    );
  }
  function paint(message) {
    const ok = results[index] && !timed();
    $("prompt").innerHTML = "<span>" + pitchMarkup(message) + "</span>";
    $("chordInfo").innerHTML =
      `<span>${index + 1} / ${shapes.length}</span>` +
      Array.from(
        { length: Math.max(selection.length, current().length) },
        (_, i) =>
          `<strong class="${selection[i] ? "filled" : ""}">${selection[i] ? pitchMarkup(label(selection[i])) : "·"}</strong>`,
      ).join("");
    for (const [n, b] of Object.entries(buttons)) {
      delete b.dataset.hint;
      delete b.dataset.result;
      if (selection.includes(n)) {
        if (ok) b.dataset.result = "good";
        else if (!current().includes(n)) b.dataset.result = "bad";
        else b.dataset.hint = "";
      }
    }
    $("undo").hidden = together || ok;
    $("checkChord").hidden = together;
    $("checkChord").disabled = !ok && !selection.length;
    $("checkChord").textContent = ok
      ? index === shapes.length - 1
        ? "See results"
        : "Next →"
      : "Check";
  }
  function advance() {
    if (++index === shapes.length) return finish();
    present();
  }
  function grade(i, notes, time, group) {
    const shape = shapes[i],
      correct = same(shape, notes),
      valid = correct && (!group || group.valid);
    const offset = timed()
      ? Math.round(time - origin - i * period - (data.offset || 0))
      : null;
    const spread = group && shape.length > 1 && correct ? group.spread : null;
    if (timed() || firstTry)
      records[i] = {
        together,
        valid,
        correct,
        spread,
        overlap: group?.overlap,
        offset,
        latency: !timed() && correct ? Math.round(time - started) : null,
      };
    firstTry = false;
    results[i] = valid;
    const missing = [...shape].filter((n) => !notes.includes(n));
    const msg = !correct
      ? missing.length
        ? "Missing " + names(missing)
        : "Remove the extra note"
      : !valid
        ? !group.overlap
          ? "Keep the first key down until the others land"
          : "Press the keys closer together"
        : spread != null
          ? "Together · " + names(shape)
          : "Correct · " + names(shape);
    mark(step < 4 ? 0 : index, step < 4 ? [valid] : results);
    if (valid && together && !timed()) auto = setTimeout(advance, 480);
    paint(msg + (offset != null ? " · " + delta(offset) : ""));
  }
  function flush() {
    clearTimeout(timer);
    const group = pending;
    pending = [];
    if (!group.length) return;
    const first = group[0].time;
    const i = timed()
      ? target(events, (first - origin - (data.offset || 0)) / period)
      : index;
    if (i < 0 || (records[i] && timed())) {
      extra++;
      paint("Extra press · keep going");
      return;
    }
    grade(
      i,
      group.map((p) => p.n),
      first,
      gesture(group),
    );
  }
  function answer(n, stamp = performance.now(), id) {
    if (index >= shapes.length || (!timed() && results[index])) return;
    if (timed() && !running) return start();
    if (timed() && stamp - origin - (data.offset || 0) < -0.38 * period) return;
    play(noteNumber(n), 0.78);
    if (!together) {
      selection = selection.includes(n)
        ? selection.filter((k) => k !== n)
        : [...selection, n];
      paint(selection.length + " selected");
      return;
    }
    if (id == null) {
      paint("Use held keys or switch to One at a time");
      return;
    }
    if (held.has(id)) return;
    if (pending.length && stamp - pending[0].time > windowMs) {
      flush();
      if (!timed() && results[index]) return;
    }
    const note = { n, time: stamp };
    held.set(id, note);
    if (!pending.length) timer = setTimeout(flush, windowMs);
    pending.push(note);
    selection = pending.map((x) => x.n);
    paint(selection.length + " pressed");
  }
  function release(id, time) {
    const note = held.get(id);
    if (note) note.end = time;
    held.delete(id);
  }
  function start() {
    cancel();
    present();
    running = true;
    $("prompt").textContent = "Get ready…";
    $("listen").textContent = "Stop";
    track = unlock();
    period = 60000 / state.tempo;
    origin = (track?.audibleStart() ?? performance.now()) + 4 * period;
    if (track)
      for (let i = -4; i < shapes.length; i++) {
        const t = (i + 4) * period;
        track.click(t, i % 4 === 0);
        if (i >= 0 && i % 2 === 0)
          play(i < 4 ? 48 : 43, 0.35, track.time(t), track.bus);
      }
    let previous = -5;
    function tick() {
      if (track && previous < -1) origin = track.audibleStart() + 4 * period;
      const beat = Math.floor((performance.now() - origin) / period);
      if (beat >= shapes.length) {
        flush();
        finish();
        return;
      }
      if (beat !== previous && beat >= -4) {
        previous = beat;
        if (beat < 0)
          $("prompt").textContent = "Count in · " + (beat + 5) + " / 4";
        else {
          index = beat;
          for (let j = 0; j < index; j++) results[j] ??= false;
          mark(index, results);
          selection = [];
          paint(
            "Bar " +
              (1 + Math.floor(index / 4)) +
              " · Beat " +
              ((index % 4) + 1),
          );
        }
      }
      frame = requestAnimationFrame(tick);
    }
    tick();
  }
  function finish() {
    cancel();
    keyboard(false);
    $("range")?.remove();
    index = shapes.length;
    const count = records.filter((r) => r?.valid).length;
    const score = Math.round(
      (100 * Math.max(0, count - extra)) / shapes.length,
    );
    const mode = records.some((r) => r.together !== together)
      ? "mixed"
      : together
        ? "together"
        : "build";
    const stats = (state.best[step] ??= {});
    stats[mode] = Math.max(score, stats[mode] ?? 0);
    const advice = chordAdvice(shapes, records, extra, timed(), together);
    stats.last = { advice, score };
    save();
    if (score >= 80)
      $("steps").selectedOptions[0].textContent =
        step + 1 + ". " + lessons[step][0] + " ✓";
    $("chordInfo").hidden =
      $("chordActions").hidden =
      $("piano").hidden =
      $("bassPads").hidden =
        true;
    $("listen").disabled = true;

    $("prompt").textContent = "";
    $("sheet").innerHTML =
      `<div class="summary"><b>${score >= 80 ? "Lesson complete" : "Try once more"}</b>
   <p>${score}% · ${count}/${shapes.length} correct on the first try${extra ? " · −" + extra + " extra" : ""}</p>
   <p class="coach">${pitchMarkup(advice)}</p>
   <button class="primary" id="continue">${score < 80 ? "Try again" : step === 7 ? "Back to pairs" : "Next · " + lessons[step + 1][0]}</button></div>
   <div class="timing"><details><summary>Review each chord</summary>
   <table><tr><th>Notes</th><th>First try</th>${together ? "<th>Key gap</th>" : ""}<th>${timed() ? "Beat" : "Time"}</th></tr>${shapes
     .map((shape, i) => {
       const r = records[i];
       const result = !r
         ? "Missed"
         : !r.correct
           ? "Wrong keys"
           : r.valid
             ? "✓"
             : !r.overlap
               ? "Released early"
               : "Too far apart";
       return `<tr><td>${pitchMarkup(names(shape))}</td><td>${result}</td>${together ? "<td>" + ms(r?.spread) + "</td>" : ""}<td>${timed() && r ? delta(r.offset) : ms(r?.latency)}</td></tr>`;
     })
     .join("")}</table>
   ${together ? "<p>Key gap measures the time from the first key down to the last. Hold all keys together and press them within " + windowMs + " ms.</p>" : ""}
   <p>${timed() ? "Beat timing uses your first key press and is approximate." : "Time shows how long you took. It doesn’t affect your score."}</p></details></div>`;
    $("continue").onclick = () =>
      load(score < 80 ? step : (step + 1) % lessons.length);
  }
  return {
    get active() {
      return active;
    },
    get bass() {
      return active && step === 7;
    },
    enter() {
      active = true;
      document.body.classList.add("multi");
      load(state.step);
    },
    answer,
    release,
    leave,
    stop() {
      if (running) load(step);
      else if (current() && !results[index]) {
        clear();
        paint(
          timed() ? "Tap any key for a four-beat count-in" : "Ready to resume",
        );
        started = performance.now();
      }
    },
    progress(show) {
      const last = state.best[step]?.last;
      show(
        "Chord progress",
        `<table><tr><th>Lesson</th><th>Build</th><th>Play</th><th>Mixed</th></tr>${lessons.map(([t], i) => `<tr><td>${t}</td>${["build", "together", "mixed"].map((m) => `<td>${state.best[i]?.[m] != null ? state.best[i][m] + "%" : "—"}</td>`).join("")}</tr>`).join("")}</table>${last?.advice ? '<p id="lastAdvice"></p>' : ""}`,
      );
      if (last?.advice)
        $("lastAdvice").textContent =
          "Last round · " +
          lessons[step][0] +
          " · " +
          last.score +
          "% — " +
          musicalText(last.advice, data.naming);
    },
  };
}
