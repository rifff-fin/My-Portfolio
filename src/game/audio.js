/*
 * Riff's sound, made live with the Web Audio API (no audio files): a looping lo-fi tune
 * (Am7 – Fmaj7 – Cmaj7 – G, 96 BPM: pad, bass, an arpeggio with an echo, soft drums) and the
 * game's effects. The game starts muted on every visit, with one button to turn the sound on
 * (remembered for the rest of the visit). Music and effects each have a switch and there is
 * one volume for both, remembered in localStorage. Browsers
 * only start audio after the visitor has clicked or tapped, which they have by then.
 */

const KEY = { music: "riff-music", sfx: "riff-sfx", volume: "riff-volume" };
const read = (k, d) => {
  try {
    const v = localStorage.getItem(k);
    return v === null ? d : v === "1";
  } catch {
    return d;
  }
};
const write = (k, v) => {
  try {
    localStorage.setItem(k, v ? "1" : "0");
  } catch {
    /* private mode */
  }
};

const readVolume = () => {
  try {
    const v = parseFloat(localStorage.getItem(KEY.volume));
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.8;
  } catch {
    return 0.8;
  }
};

// muted until turned on, again on every new visit
const readMuted = () => {
  try {
    return sessionStorage.getItem("riff-muted") !== "0";
  } catch {
    return true;
  }
};

const prefs = { music: read(KEY.music, true), sfx: read(KEY.sfx, true), volume: readVolume(), muted: readMuted() };
const level = () => (prefs.muted ? 0 : prefs.volume);
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn({ ...prefs }));

let ctx = null;
let master;
let musicBus;
let sfxBus;
let noiseBuf;
let timer = 0;
let mood = "game";
let step = 0;
let nextAt = 0;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = level();
  master.connect(ctx.destination);
  musicBus = ctx.createGain();
  musicBus.gain.value = prefs.music ? 0.32 : 0;
  // a dotted-eighth echo gives the arpeggio its space
  const echo = ctx.createDelay(1);
  echo.delayTime.value = 0.47;
  const fb = ctx.createGain();
  fb.gain.value = 0.32;
  const wet = ctx.createGain();
  wet.gain.value = 0.35;
  musicBus.connect(master);
  musicBus.echo = echo;
  echo.connect(fb);
  fb.connect(echo);
  echo.connect(wet);
  wet.connect(master);
  sfxBus = ctx.createGain();
  sfxBus.gain.value = prefs.sfx ? 0.55 : 0;
  sfxBus.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ctx;
}

const midi = (n) => 440 * 2 ** ((n - 69) / 12);

function tone(bus, { f, type = "sine", t, dur, gain = 0.2, attack = 0.005, cutoff = 0, to = 0, echo = false }) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node = o;
  if (cutoff) {
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = cutoff;
    o.connect(lp);
    node = lp;
  }
  node.connect(g);
  g.connect(bus);
  if (echo && bus.echo) g.connect(bus.echo);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise(bus, { t, dur, gain = 0.2, type = "highpass", f = 6000, to = 0, q = 0.7 }) {
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf;
  const bq = ctx.createBiquadFilter();
  bq.type = type;
  bq.frequency.setValueAtTime(f, t);
  if (to) bq.frequency.exponentialRampToValueAtTime(to, t + dur);
  bq.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(bq);
  bq.connect(g);
  g.connect(bus);
  s.start(t, Math.random() * 0.5);
  s.stop(t + dur + 0.05);
}

/* ---------- the tune ---------- */
const BPM = 96;
const S16 = 60 / BPM / 4;
const CHORDS = [
  [57, 60, 64, 67], // Am7
  [53, 57, 60, 64], // Fmaj7
  [48, 52, 55, 59], // Cmaj7
  [55, 59, 62, 67], // G
];
const ROOTS = [45, 41, 36, 43];
const ARP = [0, 1, 2, 3, 2, 1, 2, 3];

function playStep(i, t) {
  const bar = Math.floor(i / 16) % 4;
  const s = i % 16;
  const chord = CHORDS[bar];
  const calm = mood !== "game";
  if (s === 0) {
    chord.forEach((n, k) => {
      tone(musicBus, { f: midi(n), type: "sawtooth", t, dur: S16 * 16 + 0.6, gain: 0.022, attack: 0.5, cutoff: 1100 });
      tone(musicBus, { f: midi(n) * 1.004, type: "sawtooth", t: t + 0.01 * k, dur: S16 * 16 + 0.6, gain: 0.016, attack: 0.6, cutoff: 900 });
    });
  }
  if ([0, 6, 8, 14].includes(s)) {
    tone(musicBus, { f: midi(ROOTS[bar]), type: "triangle", t, dur: S16 * 3, gain: calm ? 0.12 : 0.2, cutoff: 600 });
  }
  if (s % 2 === 0) {
    const n = chord[ARP[(s / 2) % 8]] + 12;
    tone(musicBus, { f: midi(n), type: calm ? "sine" : "triangle", t, dur: S16 * 1.6, gain: calm ? 0.05 : 0.06, cutoff: 2600, echo: true });
  }
  if (calm) return;
  if (s === 0 || s === 8 || (s === 10 && bar === 3)) tone(musicBus, { f: 120, to: 42, t, dur: 0.28, gain: 0.5 });
  if (s === 4 || s === 12) noise(musicBus, { t, dur: 0.14, gain: 0.09, type: "bandpass", f: 1600, q: 0.9 });
  if (s % 2 === 1) noise(musicBus, { t, dur: 0.04, gain: s % 4 === 3 ? 0.05 : 0.025, f: 7000 });
}

function schedule() {
  while (nextAt < ctx.currentTime + 0.15) {
    playStep(step, nextAt);
    step++;
    nextAt += S16;
  }
}

export function startMusic(m = "game") {
  if (!ensure()) return;
  mood = m;
  ctx.resume();
  if (timer) return;
  step = 0;
  nextAt = ctx.currentTime + 0.1;
  timer = setInterval(schedule, 25);
}

export function stopMusic() {
  clearInterval(timer);
  timer = 0;
}

export const musicPlaying = () => Boolean(timer);

/* ---------- switches ---------- */
export const getPrefs = () => ({ ...prefs });
export function onPrefs(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function setMusic(on) {
  prefs.music = on;
  write(KEY.music, on);
  if (ctx) musicBus.gain.setTargetAtTime(on ? 0.32 : 0, ctx.currentTime, 0.15);
  emit();
}
/** The volume of everything, 0 to 1. */
export function setVolume(v) {
  prefs.volume = Math.min(1, Math.max(0, v));
  try {
    localStorage.setItem(KEY.volume, String(prefs.volume));
  } catch {
    /* private mode */
  }
  if (ctx) master.gain.setTargetAtTime(level(), ctx.currentTime, 0.05);
  emit();
}

/** Sound off (the start) or on. */
export function setMuted(on) {
  prefs.muted = on;
  try {
    sessionStorage.setItem("riff-muted", on ? "1" : "0");
  } catch {
    /* private mode */
  }
  if (ctx) master.gain.setTargetAtTime(level(), ctx.currentTime, 0.05);
  emit();
}

export function setSfx(on) {
  prefs.sfx = on;
  write(KEY.sfx, on);
  if (ctx) sfxBus.gain.setTargetAtTime(on ? 0.55 : 0, ctx.currentTime, 0.05);
  emit();
}

/* ---------- effects ---------- */
const now = () => {
  if (!ensure()) return 0;
  if (ctx.state === "suspended") ctx.resume();
  return ctx.currentTime;
};
export const sfx = {
  coin() {
    const t = now();
    if (!ctx) return;
    tone(sfxBus, { f: 988, type: "triangle", t, dur: 0.09, gain: 0.22 });
    tone(sfxBus, { f: 1480, type: "triangle", t: t + 0.07, dur: 0.18, gain: 0.2 });
  },
  bonus() {
    const t = now();
    if (!ctx) return;
    [72, 76, 79, 84, 88].forEach((n, i) => tone(sfxBus, { f: midi(n), type: "triangle", t: t + i * 0.06, dur: 0.22, gain: 0.18 }));
  },
  hit() {
    const t = now();
    if (!ctx) return;
    tone(sfxBus, { f: 160, to: 50, type: "square", t, dur: 0.25, gain: 0.25, cutoff: 700 });
    noise(sfxBus, { t, dur: 0.2, gain: 0.3, type: "lowpass", f: 1200, to: 200 });
  },
  jump() {
    const t = now();
    if (!ctx) return;
    tone(sfxBus, { f: 320, to: 760, type: "sine", t, dur: 0.14, gain: 0.14 });
  },
  checkpoint() {
    const t = now();
    if (!ctx) return;
    [60, 64, 67, 72].forEach((n, i) => tone(sfxBus, { f: midi(n), type: "triangle", t: t + i * 0.07, dur: 0.3, gain: 0.15 }));
  },
  door() {
    const t = now();
    if (!ctx) return;
    noise(sfxBus, { t, dur: 0.7, gain: 0.22, type: "bandpass", f: 300, to: 2600, q: 1.4 });
    tone(sfxBus, { f: 1760, type: "sine", t: t + 0.15, dur: 0.6, gain: 0.07 });
    tone(sfxBus, { f: 2637, type: "sine", t: t + 0.25, dur: 0.5, gain: 0.05 });
  },
  tick() {
    const t = now();
    if (!ctx) return;
    noise(sfxBus, { t, dur: 0.025, gain: 0.12, f: 3500 });
  },
  push() {
    const t = now();
    if (!ctx) return;
    noise(sfxBus, { t, dur: 0.12, gain: 0.12, type: "lowpass", f: 500, to: 150 });
  },
  finish() {
    const t = now();
    if (!ctx) return;
    [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => tone(sfxBus, { f: midi(n), type: "triangle", t: t + i * 0.09, dur: 0.5, gain: 0.16 }));
  },
  /** the countdown: three beeps, then a higher "go" */
  beep(go = false) {
    const t = now();
    if (!ctx) return;
    tone(sfxBus, { f: go ? 1318 : 659, type: "square", t, dur: go ? 0.4 : 0.14, gain: 0.12, cutoff: 3000 });
  },
  boost() {
    const t = now();
    if (!ctx) return;
    tone(sfxBus, { f: 220, to: 1320, type: "sawtooth", t, dur: 0.3, gain: 0.1, cutoff: 2400 });
    noise(sfxBus, { t, dur: 0.35, gain: 0.12, type: "bandpass", f: 800, to: 4000, q: 1 });
  },
  combo(n = 2) {
    const t = now();
    if (!ctx) return;
    tone(sfxBus, { f: midi(76 + Math.min(n, 6) * 2), type: "triangle", t, dur: 0.16, gain: 0.14 });
  },
  /** the Bifrost: a rising sweep and a bright chord */
  bifrost() {
    const t = now();
    if (!ctx) return;
    noise(sfxBus, { t, dur: 1.1, gain: 0.22, type: "bandpass", f: 180, to: 5200, q: 1.2 });
    [60, 67, 72, 76, 79, 84].forEach((n, i) => tone(sfxBus, { f: midi(n), type: "sine", t: t + 0.1 + i * 0.05, dur: 1.2, gain: 0.07 }));
    tone(sfxBus, { f: 55, to: 110, type: "sawtooth", t, dur: 0.9, gain: 0.08, cutoff: 600 });
  },
  /** the Gauntlet goes on (or off): a metal clink */
  wear() {
    const t = now();
    if (!ctx) return;
    tone(sfxBus, { f: 1320, type: "triangle", t, dur: 0.18, gain: 0.12 });
    tone(sfxBus, { f: 1980, type: "triangle", t: t + 0.05, dur: 0.3, gain: 0.08 });
    noise(sfxBus, { t, dur: 0.05, gain: 0.1, f: 5000 });
  },
  /** the snap: a crack, a low boom, and the sound of everything going */
  snap() {
    const t = now();
    if (!ctx) return;
    noise(sfxBus, { t, dur: 0.035, gain: 0.5, type: "highpass", f: 2500 });
    tone(sfxBus, { f: 90, to: 32, type: "sine", t: t + 0.02, dur: 1.6, gain: 0.32 });
    noise(sfxBus, { t: t + 0.25, dur: 3, gain: 0.12, type: "lowpass", f: 3200, to: 300 });
    [84, 79, 76, 72, 67].forEach((n, i) => tone(sfxBus, { f: midi(n), type: "sine", t: t + 0.3 + i * 0.22, dur: 0.9, gain: 0.05 }));
  },
  /** undoing it: the same, the other way */
  unsnap() {
    const t = now();
    if (!ctx) return;
    noise(sfxBus, { t, dur: 2, gain: 0.1, type: "lowpass", f: 300, to: 3200 });
    [67, 72, 76, 79, 84].forEach((n, i) => tone(sfxBus, { f: midi(n), type: "sine", t: t + i * 0.18, dur: 0.8, gain: 0.05 }));
  },
  click() {
    const t = now();
    if (!ctx) return;
    tone(sfxBus, { f: 880, type: "sine", t, dur: 0.05, gain: 0.08 });
  },
  /* ---------- the gem quest ---------- */
  /** a brazier, a pylon, a light: a chime, higher for the last */
  rune(last = false) {
    const t = now();
    if (!ctx) return;
    (last ? [69, 76, 81, 88] : [69, 76]).forEach((n, i) => tone(sfxBus, { f: midi(n), type: "sine", t: t + i * 0.08, dur: 0.9, gain: 0.08 }));
    noise(sfxBus, { t, dur: 0.4, gain: 0.06, type: "bandpass", f: 2400, to: 6000, q: 2 });
  },
  /** the gem is free: a swell */
  free() {
    const t = now();
    if (!ctx) return;
    noise(sfxBus, { t, dur: 1.2, gain: 0.12, type: "bandpass", f: 400, to: 3000, q: 1.2 });
    [57, 64, 69, 73, 76].forEach((n, i) => tone(sfxBus, { f: midi(n), type: "triangle", t: t + 0.2 + i * 0.07, dur: 1.4, gain: 0.05 }));
  },
  /** an illusion bursts */
  illusion() {
    const t = now();
    if (!ctx) return;
    tone(sfxBus, { f: 640, to: 120, type: "sawtooth", t, dur: 0.5, gain: 0.08, cutoff: 1800 });
    noise(sfxBus, { t, dur: 0.6, gain: 0.16, type: "lowpass", f: 3000, to: 300 });
  },
  /** far thunder over the drowned temple */
  thunder() {
    const t = now();
    if (!ctx) return;
    noise(sfxBus, { t: t + 0.3, dur: 2.6, gain: 0.2, type: "lowpass", f: 420, to: 60 });
    tone(sfxBus, { f: 48, to: 30, type: "sine", t: t + 0.3, dur: 2, gain: 0.16 });
  },
  /** the gem leaves its place */
  gem() {
    const t = now();
    if (!ctx) return;
    noise(sfxBus, { t, dur: 0.9, gain: 0.14, type: "bandpass", f: 600, to: 5000, q: 1.4 });
    tone(sfxBus, { f: 440, to: 1760, type: "sine", t, dur: 0.9, gain: 0.07 });
  },
  /** it is set in the glove: a bright chord, fuller with every gem */
  set(n = 1) {
    const t = now();
    if (!ctx) return;
    const chord = [60, 64, 67, 72, 76, 79].slice(0, Math.min(6, 2 + n));
    chord.forEach((m, i) => tone(sfxBus, { f: midi(m + 12), type: "triangle", t: t + i * 0.05, dur: 1.1, gain: 0.07 }));
    tone(sfxBus, { f: 110, to: 55, type: "sine", t, dur: 0.6, gain: 0.2 });
  },
  /** five gems: the glove wakes (a deep hit, and a chord that rises) */
  mighty() {
    const t = now();
    if (!ctx) return;
    tone(sfxBus, { f: 70, to: 28, type: "sine", t, dur: 2.4, gain: 0.4 });
    noise(sfxBus, { t, dur: 0.06, gain: 0.4, type: "highpass", f: 2000 });
    [45, 52, 57, 64, 69].forEach((n, i) => tone(sfxBus, { f: midi(n), type: "sawtooth", t: t + 0.1, dur: 3, gain: 0.03 + i * 0.004, attack: 0.6, cutoff: 1400 }));
  },
  /** the price of the Soul gem: a crack, and a low, long note */
  sacrifice() {
    const t = now();
    if (!ctx) return;
    noise(sfxBus, { t, dur: 0.05, gain: 0.45, type: "highpass", f: 3000 });
    tone(sfxBus, { f: 98, to: 49, type: "sawtooth", t, dur: 3, gain: 0.08, cutoff: 500 });
    [62, 65, 69].forEach((n, i) => tone(sfxBus, { f: midi(n), type: "sine", t: t + 0.6 + i * 0.3, dur: 2.4, gain: 0.05 }));
  },
};
