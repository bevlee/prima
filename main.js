import {
  noteName,
  musicalText,
  pitchMarkup,
  setDisplayMode,
} from "./noteNames";
import { piano, transport, knock, drum } from "./instrument";
import "@fontsource-variable/manrope";
import "@vexflow-fonts/bravura/index.css";
import {
  createIcons,
  ChartNoAxesColumn,
  Settings2,
  RotateCcw,
  X,
  Volume2,
  VolumeX,
} from "lucide";
import {
  pitch,
  pool,
  choose,
  defaultRanges,
  clefs,
  ledgerPath,
} from "./trainer";
import { levels, chapters, question, hint } from "./levels";
import { journey } from "./journey";
const $ = (id) => document.getElementById(id);
const icons = () =>
  createIcons({
    icons: {
      ChartNoAxesColumn,
      Settings2,
      RotateCcw,
      X,
      Volume2,
      VolumeX,
    },
  });
const dialog = document.querySelector("dialog");
const data = JSON.parse(
  localStorage.getItem("prima1") || '{"mode":"Treble","stats":{}}',
);
const save = () => localStorage.setItem("prima1", JSON.stringify(data));
data.naming ??= "letters";
setDisplayMode(data.naming);
const display = (text) => musicalText(text, data.naming);
let note, start, delay, session, audio;
const ranges = (data.ranges ??= defaultRanges());
const best = (data.noteBest ??= {});
let level = levels[data.noteLevel - 1];
function menu() {
  const select = $("noteLevel");
  select.replaceChildren(new Option("Free practice", 0));
  let group;
  levels.forEach(({ title }, index) => {
    const number = index + 1;
    if (number === 1 || number === 11) {
      group = document.createElement("optgroup");
      const chapter = number === 1 ? 1 : 2;
      group.label = chapter + " · " + chapters[chapter - 1];
      select.append(group);
    }
    group.append(
      new Option(
        number + " · " + display(title) + (best[number] >= 80 ? " ✓" : ""),
        number,
      ),
    );
  });
  select.value = data.noteLevel || 0;
  $("modes").hidden = !!level;
  $("round").hidden = !level;
}
function selectLevel(number) {
  data.noteLevel = number;
  level = levels[number - 1];
  save();
  menu();
  reset();
}
$("noteLevel").onchange = (e) => {
  selectLevel(+e.target.value);
  e.target.blur();
};
menu();
function finish() {
  const score = Math.round((100 * session.right) / session.count);
  const pass = score >= 80,
    number = data.noteLevel;
  const forward = pass && number < levels.length;
  const chapter = number <= 10 ? 1 : 2;
  const completed = levels
    .slice(chapter === 1 ? 0 : 10, chapter === 1 ? 10 : 24)
    .every((_, i) => best[i + (chapter === 1 ? 1 : 11)] >= 80);
  const title = pass
    ? completed
      ? "Chapter " + chapter + " complete"
      : "Level complete"
    : "Keep practising";
  note = null;
  show(
    title,
    `<p>${display(level.title)} · ${session.right}/${session.count} correct · ${score}%</p>
    <p>${$("time").textContent} per note · Best ${best[number]}%${pass ? "" : " · Aim for 80%"}</p>
    <div class="noteActions">
    ${forward ? '<button class="primary" id="advance">Next · ' + display(levels[number].title) + "</button>" : ""}
    <button id="retry" class="${forward ? "" : "primary"}">Try again</button>
    <button id="free">Free practice</button></div>`,
  );
  if (forward)
    $("advance").onclick = () => {
      dialog.close();
      selectLevel(number + 1);
    };
  $("retry").onclick = () => dialog.close();
  $("free").onclick = () => {
    dialog.close();
    selectLevel(0);
  };
}
const keys = {};
let whites = 0;
for (const p of pitch) {
  const key = document.createElement("button");
  keys[p] = key;

  if (p.includes("♯")) {
    key.className = "black";
    key.style.setProperty("--after", whites);
  } else {
    whites++;
  }
  bindKey(key, p);
  $("piano").append(key);
}
for (const button of $("bassPads").children)
  bindKey(button, button.dataset.bass);
function bindKey(key, p) {
  key.onpointerdown = (e) => {
    if (e.button !== 0) return;
    if (e.isTrusted) key.setPointerCapture(e.pointerId);
    answer(p, e.timeStamp, e.pointerId);
  };
  key.onpointerup =
    key.onpointercancel =
    key.onlostpointercapture =
      (e) => lesson?.release(e.pointerId, e.timeStamp);
  key.onclick = (e) => {
    if (!e.detail) answer(p, e.timeStamp);
  };
}
function sound() {
  $("sound").innerHTML =
    '<i data-lucide="' + (data.muted ? "volume-x" : "volume-2") + '"></i>';
  $("sound").ariaLabel = data.muted ? "Enable piano sound" : "Mute piano";
  icons();
}
function enableAudio() {
  if (data.muted || !window.AudioContext) return false;
  if (!audio || audio.state === "closed") {
    // Request media playback routing on browsers with an audio session.
    try {
      if (navigator.audioSession) navigator.audioSession.type = "playback";
    } catch {
      // Older browsers may expose a read-only session.
    }
    audio = new AudioContext();
  }
  if (audio.state !== "running") audio.resume().catch(() => {});
  return true;
}
// Touch activation may arrive after the scored pointerdown. Resume the
// queued note without submitting a second answer or altering its timestamp.
for (const type of ["pointerup", "touchend", "click"]) {
  document.addEventListener(
    type,
    () => {
      if (audio && audio.state !== "running") enableAudio();
    },
    { capture: true, passive: true },
  );
}
function play(number, volume = 1, at, output) {
  if (!enableAudio()) return;
  const t = at ?? audio.currentTime;
  const bus = output ?? audio.destination;
  if (piano(audio, number, volume, t, bus)) return;
  [0.16, 0.09, 0.052, 0.026, 0.015, 0.009].forEach((amp, i) => {
    const osc = audio.createOscillator(),
      gain = audio.createGain();
    osc.frequency.value =
      440 * 2 ** ((number - 69) / 12) * (i + 1) * (1 + i * i * 0.00012);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(amp * volume, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 3.2 / (1 + i * 0.4));
    osc.connect(gain).connect(bus);
    osc.start(t);
    osc.stop(t + 3.3);
  });
}
$("sound").onclick = () => {
  lesson?.stop();
  data.muted = !data.muted;
  save();
  sound();
  if (!data.muted) play(60, 0.65);
};
function next() {
  if (lesson?.active) return;
  clearTimeout(delay);
  delay = null;
  if (level && session.count === level.length) {
    if (!dialog.open) finish();
    return;
  }
  const candidates = level?.candidates ?? pool(data.mode, ranges);
  note = level
    ? question(level, data.stats, note?.name, session.count, session.seen)
    : choose(data.mode, data.stats, note?.name, candidates);
  if (level) $("round").textContent = session.count + 1 + " / " + level.length;
  $("ledgers").setAttribute("d", ledgerPath(note));
  const depth = Math.max(...candidates.map((n) => n.depth));
  $("staff").setAttribute(
    "viewBox",
    depth > 2 ? "0 -45 600 320" : "0 0 600 230",
  );
  const treble = note.clef === "Treble";
  $("clef").textContent = treble ? "\uE050" : "\uE062";
  $("clef").setAttribute("y", treble ? 137 : 93);
  $("note").setAttribute("transform", "translate(287 " + note.y + ")");
  const up = note.y > 115;
  const stem = $("note").querySelector("rect");
  stem.setAttribute("x", up ? 24 : 0);
  stem.setAttribute("y", up ? -79 : 1);
  $("prompt").innerHTML =
    level && session.count < (level.review.length ? 7 : 3) && !level.challenge
      ? "<span>" + pitchMarkup(hint(note)) + "</span>"
      : "Play the note";
  for (const el of [$("note"), $("prompt"), ...Object.values(keys)])
    el.removeAttribute("data-result");
  start = performance.now();
}
function update() {
  $("accuracy").textContent = session.count
    ? Math.round((session.right / session.count) * 100) + "%"
    : "—";
  $("time").textContent = session.count
    ? (session.ms / session.count / 1000).toFixed(2) + "s"
    : "—";
  $("streak").textContent = session.streak;
}
function reset() {
  session = { seen: new Set(), right: 0, count: 0, ms: 0, streak: 0 };
  update();
  next();
}
function answer(p, stamp, id) {
  if (dialog.open || document.hidden) return;
  if (lesson?.active) return lesson.answer(p, stamp, id);
  if (!note || delay || (level && session.count >= level.length)) return;
  const elapsed = performance.now() - start;
  const ok = note.name === p;
  const stat = (data.stats[note.id] ??= { right: 0, count: 0, ms: 0 });
  for (const s of [stat, session]) {
    s.count++;
    s.ms += elapsed;
    s.right += Number(ok);
  }
  if (level) {
    session.seen.add(note.id);
    if (session.count === level.length) {
      best[data.noteLevel] = Math.max(
        best[data.noteLevel] ?? 0,
        Math.round((100 * session.right) / session.count),
      );
      menu();
    }
  }
  session.streak = ok ? session.streak + 1 : 0;
  $("prompt").innerHTML =
    "<span>" +
    pitchMarkup(
      ok ? "Correct · " + p : "You played " + p + " · Answer: " + note.name,
    ) +
    "</span>";
  for (const el of [$("note"), $("prompt"), keys[p]])
    el.dataset.result = ok ? "good" : "bad";
  keys[note.name].dataset.result = "good";
  delay = setTimeout(next, ok ? 440 : 1350);
  update();
  save();
  play(
    data.middle
      ? 60 + pitch.indexOf(p)
      : note.number + pitch.indexOf(p) - pitch.indexOf(note.name),
  );
}
function renderNames() {
  const both = data.naming === "both";
  if ($("piano").classList.contains("five"))
    $("piano").ariaLabel = display("Piano from C to G");
  $("piano").dataset.naming = data.naming;
  for (const [p, key] of Object.entries(keys)) {
    key.ariaLabel = noteName(p, data.naming);
    if (!key.classList.contains("black")) {
      key.textContent = both
        ? p + "\n" + noteName(p, "solfege")
        : key.ariaLabel;
    }
  }
  for (const button of $("bassPads").children) {
    button.textContent = display(
      button.dataset.bass === "c" ? "C3 · Z" : "G2 · X",
    );
  }
  $("middleText")?.replaceChildren(
    "Use " + display("C4") + "–" + display("B4") + " in both clefs",
  );
}
function render() {
  renderNames();
  for (const b of $("modes").children) {
    b.setAttribute("aria-pressed", b.dataset.mode === data.mode);
    b.onclick = () => {
      if (data.mode !== b.dataset.mode) {
        data.mode = b.dataset.mode;
        save();
        render();
        reset();
      }
    };
  }
  $("piano").classList.toggle("hidden", !!data.hide);
  sound();
}
function show(title, html) {
  lesson?.stop();
  $("content").innerHTML = '<h2 id="dialogTitle">' + title + "</h2>" + html;
  dialog.showModal();
}
dialog.onclose = () => {
  if (!lesson?.active && !note) reset();
  else if (level && session.count === level.length && !delay && !lesson?.active)
    next();
  start = performance.now();
};
document.onvisibilitychange = () => {
  if (document.hidden) lesson?.stop();
  start = performance.now();
};
$("settings").onclick = () => {
  show(
    "Practice settings",
    `<label>Show key names <input type="checkbox" id="labels"></label>
    <label>Note names <select id="naming">
      <option value="letters">Letters (A–G)</option>
      <option value="solfege">Do–Re–Mi</option>
      <option value="both">Both</option>
    </select></label>
    <label><span id="middleText"></span> <input type="checkbox" id="middle"></label>
    <details id="ranges"><summary>Free practice ranges</summary>
    <p>Choose at least one range per clef. Levels use their own ranges.</p>
    ${clefs
      .map(
        (clef) => `<fieldset><legend>${clef}</legend>
    ${["below", "staff", "above"].map((region) => `<label><input type="checkbox" data-clef="${clef}" data-region="${region}">${region === "staff" ? "On staff" : region === "above" ? "Above" : "Below"}</label>`).join("")}</fieldset>`,
      )
      .join("")}
    <label>Max ledger lines <select id="depth"><option>1</option><option>2</option><option>3</option><option>4</option></select></label></details>
    <details><summary>Timing correction</summary>
    <label>Delay (ms) <input type="number" id="offset" min="-300" max="300" step="5"></label>
    <p>Positive values subtract delay from taps. Use zero unless you know your device’s delay.</p></details>
    <details><summary>How to play</summary>
    <p>Tap the piano or press A–G. Use Space for one drum, F and J for two, and Z and X for bass. In Notes, slow or missed notes appear more often.</p>
    <p>Choose a Notes level and score 80% to pass. Line and space hints count from the bottom.</p>
    <a href="/piano/credits.txt" target="_blank">Salamander Grand Piano · Alexander Holm</a></details>`,
  );
  function changeRange() {
    save();
    if (!level) reset();
  }
  for (const clef of clefs) {
    const inputs = [
      ...$("ranges").querySelectorAll('[data-clef="' + clef + '"]'),
    ];
    function sync() {
      const selected = ranges[clef];
      const onlyOne = Object.values(selected).filter(Boolean).length === 1;
      for (const input of inputs) {
        input.checked = selected[input.dataset.region];
        input.disabled = input.checked && onlyOne;
      }
    }
    sync();
    for (const input of inputs)
      input.onchange = () => {
        ranges[clef][input.dataset.region] = input.checked;
        sync();
        changeRange();
      };
  }
  $("depth").value = ranges.depth;
  $("depth").onchange = (e) => {
    ranges.depth = +e.target.value;
    changeRange();
  };
  $("middle").checked = !!data.middle;
  $("middle").onchange = (e) => {
    data.middle = e.target.checked;
    save();
  };
  $("offset").value = data.offset ?? 0;
  $("offset").onchange = (e) => {
    data.offset = Math.min(300, Math.max(-300, Math.round(+e.target.value)));
    e.target.value = data.offset;
    save();
  };
  $("naming").value = data.naming;
  $("naming").onchange = (e) => {
    data.naming = e.target.value;
    save();
    setDisplayMode(data.naming);
    renderNames();
    menu();
  };
  renderNames();
  $("labels").checked = !data.hide;
  $("labels").onchange = (e) => {
    data.hide = !e.target.checked;
    save();
    render();
  };
};
$("reset").onclick = () => {
  show(
    "Restart session?",
    '<p>Session counters will reset. Your progress will be kept.</p><button id="confirm">Restart session</button>',
  );
  $("confirm").onclick = () => {
    dialog.close();
    reset();
  };
};
$("history").onclick = () => {
  if (lesson?.active) return lesson.progress(show);
  show(
    "Progress",
    "<p>All sessions · " +
      (level ? display(level.title) : data.mode) +
      " · " +
      Object.values(best).filter((score) => score >= 80).length +
      "/24 levels passed" +
      "</p><table><tr><th>Note</th><th>Tries</th><th>Accuracy</th><th>Avg. time</th></tr>" +
      (level?.candidates ?? pool(data.mode, ranges))
        .map(({ id, label, clef }) => {
          const s = data.stats[id];
          return (
            "<tr><td>" +
            clef +
            " " +
            display(label) +
            "</td><td>" +
            (s?.count || 0) +
            "</td><td>" +
            (s ? Math.round((s.right / s.count) * 100) + "%" : "—") +
            "</td><td>" +
            (s ? (s.ms / s.count / 1000).toFixed(2) + "s" : "—") +
            "</td></tr>"
          );
        })
        .join("") +
      "</table>",
  );
};
document.onkeyup = (e) => lesson?.release(e.code, e.timeStamp);
window.addEventListener("blur", () => {
  if (location.hash === "#chords") lesson?.stop();
});
document.onkeydown = (e) => {
  if (e.target instanceof HTMLSelectElement && !lesson?.active) return;
  if (
    lesson?.bass &&
    !e.repeat &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    /^[zx]$/i.test(e.key)
  )
    return answer(e.key.toLowerCase() === "z" ? "c" : "g", e.timeStamp, e.code);
  if (
    !e.repeat &&
    !e.ctrlKey &&
    !e.altKey &&
    !e.metaKey &&
    /^[a-g]$/i.test(e.key)
  )
    answer(e.key.toUpperCase(), e.timeStamp, e.code);
};
let lesson;
render();
await document.fonts.load("88px Bravura");
reset();

lesson = journey({
  show,
  data,
  save,
  keys,
  play,
  resume: next,
  unlock() {
    if (!enableAudio()) return;
    const track = transport(audio);
    return {
      ...track,
      drum: (hand, ms) =>
        drum(
          audio,
          hand,
          ms == null ? audio.currentTime : track.time(ms),
          track.bus,
        ),
      click: (ms, accent) => knock(audio, track.time(ms), track.bus, accent),
    };
  },
});
