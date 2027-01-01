import { noteName, pitchMarkup } from "./noteNames";
import { drumJourney } from "./drumJourney";
import { lessonControls } from "./controls";
import { chordJourney } from "./chordJourney";
import { position, delta, review, noteAdvice } from "./timing";
import { engrave } from "./sheet";
import { bars, notes, score, fresh, target } from "./ode";
import { choose, pitch } from "./trainer";
const $ = (id) => document.getElementById(id);
const stages = [
  ["Meet the notes", "Find C through G. Follow the highlighted white keys."],
  [
    "Read five notes",
    "Play 10 notes in any octave. Missed notes return more often.",
  ],
  ["First phrase", "Play bars 1–4 at your own pace. The phrase ends on D."],
  ["Second phrase", "Listen for the change in bar 8. This time, land on C."],
  ["Join the phrases", "Play both phrases. Take as long as you need."],
  [
    "Feel the rhythm",
    "Tap once per note. The dot adds half a beat. Listen first.",
  ],
  ["Perform", "Play along after four clicks. Keep going if you miss a note."],
  [
    "Fresh read",
    "Read two new bars at your own pace. Only your first answer counts.",
  ],
];
const rounds = [
  [0, 1],
  [3, 4],
  [2, 4],
  [0, 4],
];
const candidates = [...notes].map((name) => ({ name, id: name + "4" }));
const chords = [
  [48, 55, 64],
  [43, 55, 59],
  [48, 55, 64],
  [43, 55, 59],
  [48, 55, 64],
  [43, 55, 59],
  [48, 55, 64],
  [43, 55, 59],
];
function notation(events, index, results, labels, mode) {
  const bar = events[index].bar;
  const first = bar - (bar % 2);
  const single = events.length === 1;
  const x = (e) =>
    single
      ? 291
      : labels
        ? 110 + e.beat * 105
        : 100 + (e.beat - first * 4) * 59;
  const glyphs = events
    .map((e, i) => {
      if (e.bar < first || e.bar >= first + 2) return "";
      const y = 128 - notes.indexOf(e.name) * 9;
      const color =
        results[i] === true
          ? "#108466"
          : results[i] === false
            ? "#db425d"
            : i === index
              ? "#7049ef"
              : "#28273e";
      return `<g transform="translate(${x(e)} ${y})" fill="${color}">
   ${i === index ? '<rect x="-10" y="-73" width="41" height="92" rx="14" fill="#7049ef19"/>' : ""}
   ${e.name === "C" ? '<path stroke="#28273e" stroke-width="2" d="M-6 0H27"/>' : ""}
   <text>${e.length === 2 ? "&#xE0A3;" : "&#xE0A4;"}</text>
   <rect x="19.4" y="-62" width="2.3" height="62"/>
   ${e.length === 1.5 ? '<circle cx="30" cy="-9" r="3.6"/>' : ""}
   ${e.length === 0.5 ? '<text x="19.5" y="-62">&#xE240;</text>' : ""}
   ${labels ? `<text x="10" y="${161 - y}" text-anchor="middle" data-pitch="${e.name}" style="font:800 20px sans-serif">${noteName(e.name, mode)}</text>` : ""}
   </g>`;
    })
    .join("");
  return `<svg viewBox="0 0 600 178" role="img" aria-label="Treble clef exercise">
 <path d="M10 38H590 M10 56H590 M10 74H590 M10 92H590 M10 110H590 M10 38V110 M590 38V110 ${single || labels ? "" : "M324 38V110"}" stroke="#45455b" stroke-width="1.6"/>
 <text x="20" y="92">&#xE050;</text>${single || labels ? "" : '<text x="68" y="56">&#xE084;</text><text x="68" y="92">&#xE084;</text>'}${glyphs}</svg>`;
}
export function journey({ show, data, save, keys, play, resume, unlock }) {
  const drums = drumJourney({ show, data, save, unlock });
  const multi = chordJourney({ show, data, save, keys, play, unlock });
  const state = (data.ode ??= { step: 0, best: {}, tempo: 72 });
  let taps,
    track,
    hits,
    extras,
    highlight,
    active = false,
    step,
    events,
    index,
    results,
    errors,
    attempted,
    since,
    run,
    frame,
    origin;
  const firstBar = () => (step === 5 ? rounds[state.round][0] + 1 : 1);
  const timed = () => step === 5 || step === 6;
  const clearKeys = () =>
    Object.values(keys).forEach((k) => {
      delete k.dataset.result;
      delete k.dataset.hint;
    });
  function route() {
    drums.leave();
    multi.leave();
    stop();
    clearKeys();
    $("timingNow")?.remove();
    active = location.hash === "#ode";
    const chords = location.hash === "#chords";
    const rhythm = location.hash === "#rhythm";
    const learning = active || chords || rhythm;
    document.body.classList.toggle("drumming", rhythm);
    $("prompt").hidden = rhythm;
    document.body.classList.toggle("learning", learning);
    for (const link of $("paths").children) {
      if (link.hash === (learning ? location.hash : "#practice"))
        link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    for (const id of ["journey", "sheet"]) $(id).hidden = !learning;
    $("tap").hidden = true;
    $("piano").hidden = false;
    if (rhythm) {
      $("sheet").replaceChildren();
      $("sheet").hidden = $("piano").hidden = true;
      drums.enter();
    } else if (chords) multi.enter();
    else if (active) load(state.step);
    else resume();
  }
  function selectNote() {
    const unseen = candidates.filter(
      (c) => !events.some((e) => e.name === c.name),
    );
    const { name } = choose(
      "Treble",
      data.stats,
      events.at(-1)?.name,
      unseen.length ? unseen : candidates,
    );
    events.push({ name, bar: 0, beat: 0, length: 1 });
  }
  function load(s) {
    stop();
    step = state.step = s;
    let lines = bars;
    highlight = null;
    state.round ??= 0;
    const [from, to] = rounds[state.round];
    if (s === 5) lines = bars.slice(from, to);
    if (s === 0) lines = [notes];
    if (s === 2) lines = bars.slice(0, 4);
    if (s === 3) lines = bars.slice(4);
    if (s === 7) {
      lines = fresh(state.last);
      state.last = lines.join("");
    }
    events = s === 1 ? [] : score(lines);
    if (s === 1) selectNote();
    save();
    lessonControls({
      show,
      lessons: stages,
      step: s,
      passed: (i) => i in state.best,
      load,
      tip:
        stages[s][1] +
        (s === 5
          ? " The purple dot shows your tap. Left is early, right is late."
          : ""),
      actions: `   ${s !== 7 && s !== 1 ? '<button id="listen">▶ Listen</button><select id="tempo" aria-label="Tempo">' + [48, 60, 72, 84, 96, 108].map((v) => `<option value="${v}" ${v === state.tempo ? "selected" : ""}>${v} BPM</option>`).join("") + "</select>" : ""}

`,
    });
    if (s === 7) {
      $("again").title = "New music";
      $("again").ariaLabel = "New music";
    }
    if ($("tempo")) {
      $("tempo").onchange = (e) => {
        stop();
        state.tempo = +e.target.value;
        save();
      };
      $("listen").onclick = () => (run ? stop() : start("listen"));
    }
    $("tap").hidden = s !== 5;
    $("piano").hidden = s === 5;
    reset();
  }
  function reset() {
    index = errors = 0;
    attempted = false;
    results = [];
    taps = [];
    hits = [];
    extras = [];
    $("timingNow")?.remove();
    if (timed())
      $("prompt").insertAdjacentHTML(
        "afterend",
        '<div id="timingNow" role="status"></div>',
      );
    since = performance.now();
    $("tap").disabled = false;
    if (step === 5) $("tap").textContent = "Tap to start · Space";
    draw(
      step === 5
        ? `Round ${state.round + 1}/4 · Four beats to count in`
        : timed()
          ? "Tap any key for a four-beat count-in"
          : "",
    );
  }
  function draw(message) {
    clearKeys();
    const e = events[index];
    if (step === 0 || run === "listen") keys[e.name].dataset.hint = "";
    if (step >= 2) {
      highlight ??= engrave($("sheet"), events, step === 5);
      highlight(index, results, taps);
    } else
      $("sheet").innerHTML = notation(
        step === 1 ? [e] : events,
        step === 1 ? 0 : index,
        results.slice(step === 1 ? index : 0),
        step === 0,
        data.naming,
      );
    if (timed() && run === "play") {
      $("prompt").textContent =
        position(e, firstBar()) + " · " + (index + 1) + " / " + events.length;
      if (message)
        $("timingNow").innerHTML = "<span>" + pitchMarkup(message) + "</span>";
      return;
    }
    const instruction =
      message ||
      (step === 0
        ? "Play " + e.name
        : step === 1
          ? `Note ${index + 1} of 10`
          : `Bar ${e.bar + 1 + (step === 3 ? 4 : step === 5 ? rounds[state.round][0] : 0)} · Note ${index + 1} of ${events.length}`);
    $("prompt").innerHTML = "<span>" + pitchMarkup(instruction) + "</span>";
  }
  function finish() {
    stop(false);
    clearKeys();
    const correct = Math.max(0, results.filter(Boolean).length - errors);
    const percent = Math.round((100 * correct) / events.length);
    const pass = percent >= 80;
    let marked;
    if (step === 5) {
      highlight(
        -1,
        events.map((_, i) => !!results[i]),
        taps,
      );
      marked = $("sheet").querySelector("svg");
    }
    highlight = null;
    const advance = pass && step === 5 && state.round < rounds.length - 1;
    if (pass && !advance)
      state.best[step] = Math.max(state.best[step] || 0, percent);
    save();
    if (pass && !advance) {
      $("steps").options[step].textContent =
        step + 1 + ". " + stages[step][0] + " ✓";
    }
    index = events.length;
    $("sheet").innerHTML =
      `<div class="summary"><b>${advance ? "Round complete!" : pass ? (step === 7 && Object.keys(state.best).length === 8 ? "Journey complete!" : "Step complete!") : "Try once more"}</b>
   <p>${correct} / ${events.length} points · ${percent}%${errors ? " · −" + errors + " extra tap" + (errors === 1 ? "" : "s") : ""} ${pass ? "" : "· Aim for 80%"}</p>
   ${timed() ? "<p class='coach'>" + pitchMarkup(noteAdvice(events, hits, firstBar(), errors)) + "</p>" : ""}
   <button class="primary" id="continue">${advance ? "Next rhythm round" : !pass ? "Try again" : step === 7 ? "Review journey" : "Next · " + stages[step + 1][0]}</button></div>`;
    if (marked) $("sheet").prepend(marked);
    if (timed()) {
      $("timingNow")?.remove();
      $("sheet").insertAdjacentHTML(
        "beforeend",
        review(events, hits, firstBar(), data.offset || 0, extras),
      );
    }
    $("prompt").textContent = step === 7 ? "First attempts only" : "";
    if (step === 7 && pass)
      $("continue").insertAdjacentHTML(
        "afterend",
        '<a class="nextChapter" href="#chords">Chapter 2 · Play together →</a>',
      );
    $("continue").onclick = () => {
      if (step === 5 && pass) state.round = advance ? state.round + 1 : 0;
      load(advance ? 5 : pass ? (step + 1) % 8 : step);
    };
  }
  function answer(p, stamp = performance.now()) {
    if (
      index >= events.length ||
      run === "listen" ||
      document.hidden ||
      document.querySelector("dialog").open
    )
      return;
    if (timed()) {
      if (!run) return start("play");
      const elapsed = stamp - origin - (data.offset || 0);
      const beat = (elapsed * state.tempo) / 60000;
      if (beat < -0.38) return;
      const i = target(events, beat);
      if (i < 0 || results[i] !== undefined) {
        errors++;
        const nearest = events.reduce((a, b) =>
          Math.abs(a.beat - beat) <= Math.abs(b.beat - beat) ? a : b,
        );
        if (step === 5) {
          taps.push({ i: events.indexOf(nearest), beat, extra: true });
          highlight(index, results, taps);
        }
        const distance = delta(
          Math.round(elapsed - (nearest.beat * 60000) / state.tempo),
        );
        extras.push(position(nearest, firstBar()) + " · " + distance);
        $("timingNow").textContent =
          "Extra · " + distance + " vs note " + (events.indexOf(nearest) + 1);
        return;
      }
      if (step === 5) taps.push({ i, beat });
      results[i] = step === 5 || events[i].name === p;
      const ms = Math.round(elapsed - (events[i].beat * 60000) / state.tempo);
      hits[i] = { ms, wrong: results[i] ? null : p };
      draw(
        "Note " +
          (i + 1) +
          " · " +
          delta(ms) +
          (results[i] ? "" : " · wanted " + events[i].name),
      );
      if (step === 6) {
        keys[p].dataset.result = results[i] ? "good" : "bad";
        play(60 + pitch.indexOf(p));
      }
      return;
    }
    const e = events[index],
      ok = p === e.name;
    play(60 + pitch.indexOf(p));
    if (!attempted) {
      results[index] = ok;
      if (step === 1) {
        const stat = (data.stats[e.name + "4"] ??= {
          right: 0,
          count: 0,
          ms: 0,
        });
        stat.count++;
        stat.right += Number(ok);
        stat.ms += performance.now() - since;
        save();
      }
    }
    if (!ok && step !== 7) {
      attempted = true;
      draw("Try " + e.name + " again");
      keys[p].dataset.result = "bad";
      keys[e.name].dataset.hint = "";
      return;
    }
    if (step === 1 && events.length < 10) selectNote();
    index++;
    attempted = false;
    since = performance.now();
    if (index === events.length) return finish();
    draw();
    keys[p].dataset.result = ok ? "good" : "bad";
  }
  function stop(redraw = true) {
    if (!run) return;
    cancelAnimationFrame(frame);
    track?.stop();
    track = null;
    run = null;
    $("listen").textContent = "▶ Listen";

    if (redraw) reset();
  }
  function start(mode) {
    reset();
    track = unlock();
    run = mode;
    if (mode === "play" && step === 5) $("tap").focus({ preventScroll: true });
    $("listen").textContent = "Stop";
    if (mode === "play") $("prompt").textContent = "Get ready…";
    if (step === 5) {
      $("tap").disabled = mode === "listen";
      $("tap").textContent =
        mode === "listen" ? "Listening…" : "Wait for the count-in";
    }
    const period = 60000 / state.tempo;
    const lead = mode === "play" ? 4 : 0;
    origin = (track?.audibleStart() ?? performance.now()) + lead * period;
    const last = events.at(-1);
    const end = last.beat + last.length;
    // Schedule the short exercise up front. Rendering cannot delay a beat.
    if (track) {
      for (let n = -lead; n < end; n++) {
        const ms = (n + lead) * period;
        if (n < 0 || step === 5) track.click(ms, n % 4 === 0);
        if (n >= 0 && step >= 2 && step !== 5 && n % 2 === 0) {
          const abs = n + (step === 3 ? 16 : 0);
          const chord = abs === 30 ? [48, 55, 64] : chords[Math.floor(abs / 4)];
          chord.forEach((note) => play(note, 0.22, track.time(ms), track.bus));
        }
      }
      if (mode === "listen")
        for (const event of events)
          play(
            60 + pitch.indexOf(event.name),
            1,
            track.time(event.beat * period),
            track.bus,
          );
    }
    let pulse = mode === "play" ? -5 : -1,
      cursor = -1;
    function tick() {
      if (track && pulse < -1) origin = track.audibleStart() + lead * period;
      const beat = (performance.now() - origin) / period;
      if (beat >= last.beat + last.length) {
        if (mode === "listen") stop();
        else finish();
        return;
      }
      if (Math.floor(beat) > pulse) {
        pulse = Math.floor(beat);
        if (pulse < 0)
          $("prompt").textContent = "Count in · " + (pulse + 5) + " / 4";
      }
      while (events[cursor + 1]?.beat <= beat) {
        if (mode === "play" && cursor >= 0 && results[cursor] === undefined) {
          results[cursor] = false;
          $("timingNow").textContent = "Note " + (cursor + 1) + " · Missed";
        }
        index = ++cursor;
        if (step === 5 && mode === "play" && !cursor)
          $("tap").textContent = "Tap once per note · Space";

        draw(mode === "listen" ? "Listening · " + events[index].name : "");
      }
      frame = requestAnimationFrame(tick);
    }
    tick();
  }
  $("tap").onpointerdown = (e) => {
    if (e.button === 0) answer("C", e.timeStamp);
  };
  $("tap").onclick = (e) => {
    if (!e.detail) answer("C", e.timeStamp);
  };
  window.addEventListener("keydown", (e) => {
    if (
      active &&
      step === 5 &&
      e.code === "Space" &&
      run !== "listen" &&
      index < events.length &&
      (e.target === document.body ||
        e.target === document ||
        e.target === $("tap")) &&
      !document.querySelector("dialog").open
    ) {
      e.preventDefault();
      if (!e.repeat) answer("C", e.timeStamp);
    }
  });
  window.addEventListener("hashchange", route);
  route();
  return {
    get active() {
      return active || multi.active || drums.active;
    },
    get bass() {
      return multi.bass;
    },
    release: multi.release,
    answer(...args) {
      if (drums.active) return;
      if (multi.active) multi.answer(...args);
      else answer(...args);
    },
    stop() {
      if (drums.active) return drums.stop();
      if (multi.active) multi.stop();
      else stop();
    },
    progress(show) {
      if (drums.active) return drums.progress();
      if (multi.active) return multi.progress(show);
      show(
        "Ode to Joy",
        "<table><tr><th>Lesson</th><th>Best</th></tr>" +
          stages
            .map(
              ([name], i) =>
                `<tr><td>${i + 1}. ${name}</td><td>${state.best[i] !== undefined ? state.best[i] + "%" : "—"}</td></tr>`,
            )
            .join("") +
          "</table>",
      );
    },
  };
}
