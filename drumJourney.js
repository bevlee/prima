import { drumScore } from "./drumScore";
import { lessonControls } from "./controls";
import { drills, pattern, match, result } from "./rhythm";
import { delta } from "./timing";

const $ = (id) => document.getElementById(id);
export function drumJourney({ show, data, save, unlock }) {
  const state = (data.rhythm ??= { step: 0, tempo: 60, best: {} });
  let active = false,
    lanes,
    run,
    frame,
    track,
    origin,
    period,
    finished;
  const root = $("drums");
  function cancel() {
    cancelAnimationFrame(frame);
    track?.stop();
    track = null;
    run = null;
  }
  function load(step) {
    cancel();
    finished = false;
    state.step = step;
    save();
    const [, tip, ...codes] = drills[step];
    const dual = codes.length === 2;
    lessonControls({
      show,
      lessons: drills,
      step,
      passed: (i) => state.best[i] >= 80,
      load,
      tip:
        tip +
        " Tap a drum for four count-in clicks. Each note lines up with a tap dot. Rest symbols mean silence. A 3 above a beam means three even taps in one beat. Score 80% on each hand to pass. Extra taps cost a point. " +
        (dual
          ? "Use F for left and J for right."
          : "Use either hand or Space."),
      actions: `<button id="listen">▶ Listen</button><select id="tempo" aria-label="Tempo">${[40, 48, 60, 72, 84, 96].map((t) => `<option value="${t}" ${t === state.tempo ? "selected" : ""}>${t} BPM</option>`).join("")}</select>`,
    });
    $("tempo").onchange = (e) => {
      state.tempo = +e.target.value;
      load(step);
    };
    $("listen").onclick = () => (run ? load(step) : start("listen"));
    lanes = codes.map((code, i) => ({
      name: dual ? ["Left", "Right"][i] : "Drum",
      beats: pattern(code),
      hits: [],
      extra: 0,
    }));
    root.innerHTML = `<p class="drumTip">${tip}</p>
   <div class="beatGrid"><div class="beatNumbers"><span>1</span><span>2</span><span>3</span><span>4</span></div>
   ${lanes.map(({ beats, name }, i) => `${drumScore(codes[i], name)}<div class="beatRow" aria-label="${name}">${beats.map((b) => `<i style="left:${25 * b}%"></i>`).join("")}</div>`).join("")}
   <div id="sweep" hidden></div></div>
   <div id="drumStatus" role="status">Tap to start · Four-beat count-in</div>
   <div class="pads">${lanes.map(({ name }, i) => `<button class="pad">${name}<small>${dual ? ["F", "J"][i] : "Space"}</small></button>`).join("")}</div>`;
    lanes.forEach((lane, i) => {
      lane.dots = root.querySelectorAll(".beatRow")[i].querySelectorAll("i");
      lane.notes = root
        .querySelectorAll(".drumScore")
        [i].querySelectorAll(".strike");
      lane.pad = root.querySelectorAll(".pad")[i];
      lane.pad.onpointerdown = (e) => {
        if (e.button === 0) strike(i, e.timeStamp);
      };
      lane.pad.onclick = (e) => {
        if (!e.detail) strike(i, e.timeStamp);
      };
    });
  }
  function strike(hand, time) {
    if (
      !active ||
      finished ||
      run === "listen" ||
      document.hidden ||
      document.querySelector("dialog").open
    )
      return;
    if (!run) return start("play");
    const beat = (time - origin - (data.offset || 0)) / period;
    if (beat < -0.32 || beat >= 4) return;
    const lane = lanes[hand];
    track?.drum(hand);
    lane.pad.animate([{ filter: "brightness(1.35)" }, { filter: "none" }], 110);
    const i = match(lane.beats, beat);
    if (i < 0 || lane.hits[i] != null) {
      lane.extra++;
      $("drumStatus").textContent = lane.name + " · Extra tap";
      return;
    }
    const ms = Math.round((beat - lane.beats[i]) * period);
    lane.hits[i] = ms;
    lane.dots[i].className = "hit";
    lane.notes[i].classList.add("played");
    $("drumStatus").textContent =
      lane.name +
      " · " +
      (Math.abs(ms) <= 80 ? "On beat" : ms < 0 ? "Early" : "Late");
  }
  function start(mode) {
    run = mode;
    $("listen").textContent = "Stop";
    period = 60000 / state.tempo;
    track = unlock();
    const lead = mode === "play" ? 4 : 0;
    origin = (track?.audibleStart() ?? performance.now()) + lead * period;
    if (track) {
      for (let b = -lead; b < 4; b++)
        track.click((b + lead) * period, b % 4 === 0);
      if (!lead)
        lanes.forEach((lane, i) =>
          lane.beats.forEach((b) => track.drum(i, b * period)),
        );
    }
    const sweep = $("sweep");
    let last = -6;
    function tick() {
      if (track && last < -1) origin = track.audibleStart() + lead * period;
      const beat = (performance.now() - origin) / period;
      if (beat >= 4) return lead ? finish() : load(state.step);
      if (Math.floor(beat) !== last) {
        last = Math.floor(beat);
        if (last < 0)
          $("drumStatus").textContent = lead
            ? "Count in · " + Math.max(1, last + 5) + " / 4"
            : "Listen";
        else if (last === 0)
          $("drumStatus").textContent = lead ? "Play" : "Listen";
        root
          .querySelectorAll(".beatNumbers span")
          .forEach((el, i) => el.classList.toggle("now", i === last));
      }
      sweep.hidden = beat < 0;
      if (beat >= 0) sweep.style.left = 25 * beat + "%";
      for (const lane of lanes)
        lane.beats.forEach((b, i) => {
          if (!lead) {
            lane.dots[i].classList.toggle("hit", beat >= b);
            lane.notes[i].classList.toggle("played", beat >= b);
          } else if (lane.hits[i] == null && beat > b + 0.32)
            lane.dots[i].className = "miss";
        });
      frame = requestAnimationFrame(tick);
    }
    tick();
  }
  function finish() {
    cancel();
    finished = true;
    const { rows, score, cue } = result(lanes);
    const pass = score >= 80,
      step = state.step;
    state.best[step] = Math.max(score, state.best[step] ?? 0);
    save();
    if (pass)
      $("steps").selectedOptions[0].textContent =
        step + 1 + ". " + drills[step][0] + " ✓";
    $("sweep").hidden = true;
    root.querySelector(".now")?.classList.remove("now");
    for (const lane of lanes)
      lane.dots.forEach((dot, i) => {
        if (lane.hits[i] == null) {
          dot.className = "miss";
          lane.notes[i].classList.add("missed");
        }
      });
    $("drumStatus").remove();
    root.querySelector(".pads").outerHTML =
      `<div class="summary"><b>${pass ? "Pattern complete" : "Try once more"}</b>
   <p>${rows.map((r) => r.name + " " + r.count + "/" + r.total + (r.extra ? " (−" + r.extra + " extra)" : "") + " · " + r.percent + "%").join("<br>")}</p>
   <p class="coach">${cue}</p><button class="primary" id="continue">${pass ? (step === drills.length - 1 ? "Back to crotchets" : "Next · " + drills[step + 1][0]) : "Try again"}</button>
   ${pass ? '<button id="repeatDrill">Play again</button>' : ""}</div>
   <details><summary>Review taps</summary>${lanes.map((l) => `<p><strong>${l.name}</strong></p><table>${l.beats.map((b, i) => `<tr><td>Beat ${Math.floor(b) + 1} · Tap ${i + 1}</td><td>${l.hits[i] == null ? "Missed" : delta(l.hits[i])}</td></tr>`).join("")}</table>`).join("")}<p>Timing is estimated. Extra taps cost one point. Aim for 80% per hand.</p></details>`;
    $("continue").onclick = () =>
      load(pass ? (step + 1) % drills.length : step);
    if (pass) $("repeatDrill").onclick = () => load(step);
  }
  window.addEventListener("keydown", (e) => {
    if (
      !active ||
      finished ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      document.querySelector("dialog").open
    )
      return;
    const hand =
      lanes.length === 1
        ? e.code === "Space"
          ? 0
          : -1
        : ["KeyF", "KeyJ"].indexOf(e.code);
    if (
      hand < 0 ||
      (e.code === "Space" && e.target.closest?.("select,button:not(.pad),a"))
    )
      return;
    e.preventDefault();
    if (!e.repeat) strike(hand, e.timeStamp);
  });
  return {
    get active() {
      return active;
    },
    enter() {
      active = true;
      root.hidden = false;
      load(state.step);
    },
    leave() {
      if (active) {
        cancel();
        active = false;
        root.hidden = true;
        root.replaceChildren();
      }
    },
    stop() {
      if (run) load(state.step);
    },
    progress() {
      show(
        "Rhythm",
        `<table><tr><th>Pattern</th><th>Best</th></tr>${drills.map(([title], i) => `<tr><td>${title}</td><td>${state.best[i] == null ? "—" : state.best[i] + "%"}</td></tr>`).join("")}</table><p>For two hands, the lower score counts.</p>`,
      );
    },
  };
}
