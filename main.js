import { piano, transport, knock } from "./instrument";
import "@fontsource-variable/manrope";
import "@vexflow-fonts/bravura/index.css";
import {
  createIcons,
  ChartNoAxesColumn,
  Settings2,
  Shuffle,
  Piano,
  Target,
  Timer,
  Flame,
  RotateCcw,
  X,
  Volume2,
  VolumeX,
} from "lucide";
import { pitch, pool, choose, midiAnswer } from "./trainer";
import { journey } from "./journey";
const $ = (id) => document.getElementById(id);
const icons = () =>
  createIcons({
    icons: {
      ChartNoAxesColumn,
      Settings2,
      Shuffle,
      Piano,
      Target,
      Timer,
      Flame,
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
let note, start, delay, session, audio, access;
const keys = {};
let whites = 0;
for (const p of pitch) {
  const key = document.createElement("button");
  keys[p] = key;
  key.ariaLabel = p;
  if (p.includes("♯")) {
    key.className = "black";
    key.style.left = (100 * whites) / 7 + "%";
  } else {
    whites++;
    key.textContent = p;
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
    answer(p, e.timeStamp, undefined, e.pointerId);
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
function play(number, volume = 1, at, output) {
  if (data.muted || !window.AudioContext) return;
  audio ??= new AudioContext();
  audio.resume();
  const t = at ?? audio.currentTime;
  const bus = output ?? audio.destination;
  if (piano(audio, number, volume, t, bus)) return;
  [0.19, 0.088, 0.042, 0.018, 0.009].forEach((amp, i) => {
    const osc = audio.createOscillator(),
      gain = audio.createGain();
    osc.frequency.value =
      440 * 2 ** ((number - 69) / 12) * (i + 1) * (1 + i * i * 0.00012);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(amp * volume, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.5 / (1 + i * 0.45));
    osc.connect(gain).connect(bus);
    osc.start(t);
    osc.stop(t + 1.6);
  });
}
$("sound").onclick = () => {
  lesson?.stop();
  data.muted = !data.muted;
  save();
  sound();
};
function next() {
  if (lesson?.active) return;
  clearTimeout(delay);
  delay = null;
  note = choose(data.mode, data.stats, note?.name);
  const treble = note.clef === "Treble";
  $("clef").textContent = treble ? "\uE050" : "\uE062";
  $("clef").setAttribute("y", treble ? 137 : 93);
  $("note").setAttribute("transform", "translate(287 " + note.y + ")");
  const up = note.y > 115;
  const stem = $("note").querySelector("rect");
  stem.setAttribute("x", up ? 24 : 0);
  stem.setAttribute("y", up ? -79 : 1);
  $("prompt").textContent = "Play the note";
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
  session = { right: 0, count: 0, ms: 0, streak: 0 };
  update();
  next();
}
function answer(p, stamp, midi, id) {
  if (dialog.open || document.hidden) return;
  if (lesson?.active) return lesson.answer(p, stamp, midi, id);
  if (!note || delay) return;
  const elapsed = performance.now() - start;
  const ok = note.name === p;
  const stat = (data.stats[note.id] ??= { right: 0, count: 0, ms: 0 });
  for (const s of [stat, session]) {
    s.count++;
    s.ms += elapsed;
    s.right += Number(ok);
  }
  session.streak = ok ? session.streak + 1 : 0;
  $("prompt").textContent = ok
    ? "Correct · " + p
    : "You played " + p + " · Answer: " + note.name;
  for (const el of [$("note"), $("prompt"), keys[p]])
    el.dataset.result = ok ? "good" : "bad";
  keys[note.name].dataset.result = "good";
  delay = setTimeout(next, ok ? 440 : 1350);
  update();
  save();
  play(
    midi ??
      (data.middle
        ? 60 + pitch.indexOf(p)
        : note.midi + pitch.indexOf(p) - pitch.indexOf(note.name)),
  );
}
function render() {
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
  $("content").innerHTML = "<h2>" + title + "</h2>" + html;
  dialog.showModal();
}
dialog.onclose = () => {
  start = performance.now();
};
document.onvisibilitychange = () => {
  if (document.hidden) lesson?.stop();
  start = performance.now();
};
$("settings").onclick = () => {
  show(
    "Practice settings",
    '<label><input type="checkbox" id="labels"> Show piano labels</label><label><input type="checkbox" id="middle"> Same octave for both clefs (C4–B4)</label><p>Applies to screen and letter keys. MIDI always sounds the key you play.</p><label>Timing correction (ms) <input type="number" id="offset" min="-300" max="300" step="5"></label><p>Positive values subtract delay from taps. Leave at zero unless you know your setup adds a consistent delay. Reset when switching devices.</p><a href="/piano/credits.txt" target="_blank">Salamander Grand Piano · Alexander Holm</a><p>Free practice: Treble F4–F5 · Bass G2–A3. Ode to Joy: C4–G4</p><p>Play any octave using the piano, MIDI or letters A–G. Slow or missed notes appear more often.</p>',
  );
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
      data.mode +
      "</p><table><tr><th>Note</th><th>Tries</th><th>Accuracy</th><th>Avg. time</th></tr>" +
      pool(data.mode)
        .map(({ id }) => {
          const s = data.stats[id];
          return (
            "<tr><td>" +
            id +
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
function midiStatus(active) {
  const button = $("midi");
  button.lastElementChild.toggleAttribute("data-active", active);
  button.lastElementChild.textContent = active
    ? "MIDI connected"
    : "Connect MIDI";
  button.ariaLabel = active ? "Disconnect MIDI" : "Connect MIDI";
}
function connect() {
  const inputs = [...access.inputs.values()].filter(
    (i) => i.state === "connected",
  );
  for (const i of inputs)
    i.onmidimessage = (e) => {
      const p = midiAnswer(e.data);
      const id = [i.id, e.data[0] & 15, e.data[1]].join(":");
      if (p) answer(p, e.timeStamp, e.data[1], id);
      else if ([128, 144].includes(e.data[0] & 240))
        lesson?.release(id, e.timeStamp);
    };
  midiStatus(inputs.length > 0);
  return inputs.length;
}
$("midi").onclick = async () => {
  if (!navigator.requestMIDIAccess)
    return show(
      "MIDI unavailable",
      "<p>Try Chrome or Edge on localhost or HTTPS.</p>",
    );
  if (access && connect()) {
    for (const i of access.inputs.values()) i.onmidimessage = null;
    access.onstatechange = null;
    access = null;
    midiStatus(false);
    return;
  }
  try {
    audio ??= new AudioContext();
    await audio.resume();
    access = await navigator.requestMIDIAccess();
    access.onstatechange = connect;
    if (!connect())
      show(
        "Waiting for MIDI",
        "<p>Plug in your piano. It will connect automatically.</p>",
      );
  } catch {
    show(
      "MIDI unavailable",
      "<p>Check MIDI permissions in your browser and try again.</p>",
    );
  }
};
document.onkeyup = (e) => lesson?.release(e.code, e.timeStamp);
window.addEventListener("blur", () => {
  if (location.hash === "#chords") lesson?.stop();
});
document.onkeydown = (e) => {
  if (
    lesson?.bass &&
    !e.repeat &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    /^[zx]$/i.test(e.key)
  )
    return answer(
      e.key.toLowerCase() === "z" ? "c" : "g",
      e.timeStamp,
      undefined,
      e.code,
    );
  if (
    !e.repeat &&
    !e.ctrlKey &&
    !e.altKey &&
    !e.metaKey &&
    /^[a-g]$/i.test(e.key)
  )
    answer(e.key.toUpperCase(), e.timeStamp, undefined, e.code);
};
let lesson;
render();
await document.fonts.load("88px Bravura");
reset();

lesson = journey({
  data,
  save,
  keys,
  play,
  resume: next,
  unlock() {
    if (data.muted || !window.AudioContext) return;
    audio ??= new AudioContext();
    audio.resume();
    const track = transport(audio);
    return {
      ...track,
      click: (ms, accent) => knock(audio, track.time(ms), track.bus, accent),
    };
  },
});
