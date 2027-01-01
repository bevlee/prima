// Salamander Grand Piano V3, Alexander Holm (public/piano/credits.txt).
const buffers = new Map();
const root = (number) =>
  Math.max(21, Math.min(108, 3 * Math.round(number / 3)));
const decoder =
  window.OfflineAudioContext && new OfflineAudioContext(2, 1, 44100);
function load(note) {
  if (!decoder || buffers.has(note)) return;
  buffers.set(note, null);
  fetch("/piano/" + note + ".mp3")
    .then((r) => r.arrayBuffer())
    .then((bytes) => decoder.decodeAudioData(bytes))
    .then((buffer) => buffers.set(note, buffer))
    .catch(() => buffers.delete(note));
}
for (let n = 36; n <= 84; n += 3) load(n);

export function piano(audio, number, volume, t, bus) {
  const key = root(number);
  load(key);
  const sample = buffers.get(key);
  if (!sample) return false;
  const source = audio.createBufferSource();
  source.buffer = sample;
  source.playbackRate.value = 2 ** ((number - key) / 12);
  const gain = audio.createGain();
  gain.gain.setValueAtTime(volume, t);
  gain.gain.setTargetAtTime(0, t + (number < 48 ? 0.85 : 1.1), 0.45);
  source.connect(gain).connect(bus);
  source.start(t);
  source.stop(t + 3.8);
  return true;
}

// A low wooden knock with two shorter, inharmonic resonances.
export function knock(audio, t, bus, accent) {
  const base = accent ? 740 : 525;
  for (const [ratio, level, duration] of [
    [1, 0.27, 0.135],
    [1.62, 0.11, 0.075],
    [2.71, 0.055, 0.035],
  ]) {
    const osc = audio.createOscillator(),
      gain = audio.createGain();
    osc.frequency.setValueAtTime(base * ratio * 1.08, t);
    osc.frequency.exponentialRampToValueAtTime(base * ratio, t + 0.012);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(level, t + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain).connect(bus);
    osc.start(t);
    osc.stop(t + duration);
  }
}

export function transport(audio) {
  const bus = audio.createGain();
  bus.connect(audio.destination);
  const zero = audio.currentTime + 0.1;
  return {
    time(ms) {
      return zero + ms / 1000;
    },
    bus,
    audibleStart() {
      const stamp = audio.getOutputTimestamp?.();
      if (stamp?.contextTime > 0 && stamp.performanceTime > 0)
        return stamp.performanceTime + (zero - stamp.contextTime) * 1000;
      return (
        performance.now() +
        (zero -
          audio.currentTime +
          (audio.baseLatency || 0) +
          (audio.outputLatency || 0)) *
          1000
      );
    },
    stop() {
      bus.disconnect();
    },
  };
}

// A short pitch drop and a quieter overtone give each pad a distinct drum sound.
export function drum(
  audio,
  hand,
  at = audio.currentTime,
  bus = audio.destination,
) {
  const base = hand === 0 ? 112 : 196;
  for (const [ratio, level] of [
    [1, 0.44],
    [1.57, 0.12],
  ]) {
    const osc = audio.createOscillator(),
      gain = audio.createGain();
    osc.frequency.setValueAtTime(base * ratio * 2, at);
    osc.frequency.exponentialRampToValueAtTime(base * ratio, at + 0.035);
    gain.gain.setValueAtTime(0.001, at);
    gain.gain.linearRampToValueAtTime(level, at + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.18);
    osc.connect(gain).connect(bus);
    osc.start(at);
    osc.stop(at + 0.19);
  }
}
