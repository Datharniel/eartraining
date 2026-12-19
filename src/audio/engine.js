// Web Audio engine: one AudioContext, guitar + piano voices, scheduling, feedback sounds.
import { renderGuitar, renderPiano } from './dsp.js';
import { midiToFreq } from '../theory/notes.js';

export const INSTRUMENTS = {
  guitar: {
    name: 'Guitar',
    render: (f, sr) => renderGuitar(f, sr),
    release: 0.12, // fingers muting the strings
    strum: 0.028, // seconds between strings in a chord (low → high)
    gain: 0.9,
    sampleLevel: 1.4, // samples are normalised to RMS 0.12
    range: [40, 76], // E2–E5
  },
  piano: {
    name: 'Piano',
    render: (f, sr) => renderPiano(f, sr),
    release: 0.3, // damper
    strum: 0.004, // tiny human spread
    gain: 0.85,
    sampleLevel: 1.9,
    range: [48, 84], // C3–C6
  },
};

let ctx = null;
let master = null;
let dry = null;
let wet = null;
const buses = {};
const cache = { guitar: new Map(), piano: new Map() };
// Recorded samples (sounds/manifest.json). Until they load, the synthesized voices are used.
const samples = {};
let manifestPromise = null;
const active = new Set();
let current = 'guitar';

function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.knee.value = 12;
  comp.ratio.value = 3;
  comp.attack.value = 0.003;
  comp.release.value = 0.2;
  master = ctx.createGain();
  master.gain.value = 0.9;
  master.connect(comp).connect(ctx.destination);

  // Small room: generated impulse response, kept subtle so intervals stay clear.
  const conv = ctx.createConvolver();
  conv.buffer = roomImpulse(ctx, 1.1);
  dry = ctx.createGain();
  wet = ctx.createGain();
  wet.gain.value = 0.16;
  dry.connect(master);
  wet.connect(conv).connect(master);

  // Guitar body: a little low-mid warmth, tame the top.
  const g1 = ctx.createBiquadFilter();
  g1.type = 'peaking';
  g1.frequency.value = 110;
  g1.Q.value = 1.1;
  g1.gain.value = 4;
  const g2 = ctx.createBiquadFilter();
  g2.type = 'peaking';
  g2.frequency.value = 240;
  g2.Q.value = 1.4;
  g2.gain.value = 2;
  const g3 = ctx.createBiquadFilter();
  g3.type = 'highshelf';
  g3.frequency.value = 4000;
  g3.gain.value = -4;
  const gOut = ctx.createGain();
  g1.connect(g2).connect(g3).connect(gOut);
  gOut.connect(dry);
  gOut.connect(wet);
  buses.guitarSynth = g1;

  // Recorded instruments need no body EQ: straight into the room.
  for (const name of ['guitar', 'piano', 'pianoSynth']) {
    const g = ctx.createGain();
    g.connect(dry);
    g.connect(wet);
    buses[name] = g;
  }
  wet.gain.value = 0.2;
}

function asset(path) {
  return new URL(path, document.baseURI).href;
}

/** Load and decode the recorded samples for an instrument. Safe to call repeatedly. */
export function loadSamples(inst) {
  if (samples[inst]) return samples[inst].ready;
  const entry = { notes: null, failed: false };
  manifestPromise ||= fetch(asset('sounds/manifest.json')).then((r) => r.json());
  entry.ready = manifestPromise
    .then((m) => Promise.all(m.instruments[inst].map(async (n) => {
      const data = await (await fetch(asset('sounds/' + n.file))).arrayBuffer();
      const buf = await new Promise((ok, err) => context().decodeAudioData(data, ok, err));
      return { ...n, buffer: buf };
    })))
    .then((notes) => {
      entry.notes = notes;
    })
    .catch(() => {
      entry.failed = true;
    });
  samples[inst] = entry;
  return entry.ready;
}

export function samplesReady(inst) {
  return !!samples[inst]?.notes;
}

/** Nearest recorded note; on a tie, prefer pitching a higher sample down (sounds more natural). */
function nearestSample(inst, midi) {
  const notes = samples[inst]?.notes;
  if (!notes) return null;
  let best = null;
  for (const n of notes) {
    const d = Math.abs(n.midi - midi);
    if (!best || d < Math.abs(best.midi - midi) || (d === Math.abs(best.midi - midi) && n.midi > best.midi)) best = n;
  }
  return best;
}

function roomImpulse(c, seconds) {
  const len = Math.floor(c.sampleRate * seconds);
  const ir = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      lp = 0.55 * lp + 0.45 * (Math.random() * 2 - 1);
      d[i] = lp * Math.pow(1 - i / len, 3.2);
    }
  }
  return ir;
}

export function context() {
  if (!ctx) build();
  return ctx;
}

/**
 * Must be called from a user gesture (tap/click) at least once, for iOS/Safari.
 * Plays a silent buffer and resumes the context.
 */
export async function unlock() {
  const c = context();
  allowWithSilentSwitch();
  if (c.state !== 'running') await c.resume();
  const b = c.createBuffer(1, 1, c.sampleRate);
  const s = c.createBufferSource();
  s.buffer = b;
  s.connect(c.destination);
  s.start(0);
  return c.state === 'running';
}

// iPhone: Web Audio is muted by the ring/silent switch unless the page plays as media.
// Safari 17+ exposes navigator.audioSession; older versions need a looping silent <audio> element.
let silentEl = null;
function allowWithSilentSwitch() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
  } catch {
    /* not supported */
  }
  if (silentEl || !/iPhone|iPad|iPod/.test(navigator.userAgent)) return;
  silentEl = document.createElement('audio');
  silentEl.setAttribute('x-webkit-airplay', 'deny');
  silentEl.preload = 'auto';
  silentEl.loop = true;
  silentEl.src = silentWav();
  silentEl.play().catch(() => {});
}

function silentWav() {
  // 0.5 s of silence, 8 kHz mono 8-bit.
  const n = 4000;
  const b = new Uint8Array(44 + n);
  const v = new DataView(b.buffer);
  const str = (o, t) => [...t].forEach((ch, i) => (b[o + i] = ch.charCodeAt(0)));
  str(0, 'RIFF'); v.setUint32(4, 36 + n, true); str(8, 'WAVEfmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
  str(36, 'data'); v.setUint32(40, n, true);
  b.fill(128, 44);
  let bin = '';
  b.forEach((x) => (bin += String.fromCharCode(x)));
  return 'data:audio/wav;base64,' + btoa(bin);
}

export function now() {
  return context().currentTime;
}

export function setInstrument(id) {
  if (!INSTRUMENTS[id]) throw new Error(`Unknown instrument ${id}`);
  current = id;
}

export function instrument() {
  return current;
}

export function setVolume(v) {
  context();
  master.gain.value = Math.max(0, Math.min(1.5, v));
}

function buffer(inst, midi) {
  const key = Math.round(midi);
  let b = cache[inst].get(key);
  if (!b) {
    const c = context();
    const data = INSTRUMENTS[inst].render(midiToFreq(key), c.sampleRate);
    b = c.createBuffer(1, data.length, c.sampleRate);
    b.copyToChannel(data, 0);
    cache[inst].set(key, b);
  }
  return b;
}

/** Render notes ahead of time in small chunks so the first question plays instantly. */
export function prewarm(inst = current, [lo, hi] = INSTRUMENTS[inst].range, onDone) {
  context();
  loadSamples(inst).then(() => {
    if (!samples[inst].failed) return onDone?.();
    // No recordings (offline on first visit, or blocked): render the synthesized voice instead.
    const notes = [];
    for (let m = lo; m <= hi; m++) if (!cache[inst].has(m)) notes.push(m);
    const step = () => {
      const t0 = performance.now();
      while (notes.length && performance.now() - t0 < 12) buffer(inst, notes.shift());
      if (notes.length) setTimeout(step, 0);
      else onDone?.();
    };
    step();
  });
}

/**
 * Play one note. Returns the time it ends.
 * opts: when (AudioContext time, default now), dur (seconds), vel (0–1), inst
 */
export function note(midi, { when, dur = 1.2, vel = 0.8, inst = current } = {}) {
  const c = context();
  const t = Math.max(when ?? c.currentTime + 0.02, c.currentTime);
  const src = c.createBufferSource();
  const g = c.createGain();
  let level = INSTRUMENTS[inst].gain * (0.35 + 0.65 * vel);
  let offset = 0;
  let bus;
  const s = nearestSample(inst, midi);
  if (s) {
    // Recorded note, shifted to the exact pitch (corrects the recording's own tuning too).
    src.buffer = s.buffer;
    src.playbackRate.value = Math.pow(2, (midi - s.midi - s.cents / 100) / 12);
    offset = Math.max(0, s.onset - 0.004);
    level *= s.gain * INSTRUMENTS[inst].sampleLevel;
    bus = buses[inst];
  } else {
    src.buffer = buffer(inst, midi);
    bus = buses[inst + 'Synth'];
  }
  g.gain.setValueAtTime(level, t);
  const rel = INSTRUMENTS[inst].release;
  const end = t + dur;
  g.gain.setValueAtTime(level, end);
  g.gain.setTargetAtTime(0, end, rel / 3);
  src.connect(g).connect(bus);
  src.start(t, offset);
  src.stop(end + rel * 3);
  const voice = { src, g };
  active.add(voice);
  src.onended = () => active.delete(voice);
  return end;
}

/** Play several notes as a chord (strummed on guitar). Returns end time. */
export function chord(midis, { when, dur = 1.6, vel = 0.75, inst = current, strum } = {}) {
  const c = context();
  const t = when ?? c.currentTime + 0.02;
  const gap = strum ?? INSTRUMENTS[inst].strum;
  const sorted = [...midis].sort((a, b) => a - b);
  let end = t;
  sorted.forEach((m, i) => {
    end = Math.max(end, note(m, { when: t + i * gap, dur: dur - i * gap, vel: vel * (1 - 0.04 * i), inst }));
  });
  return end;
}

/**
 * Play a sequence of steps one after another.
 * steps: [{ notes: number | number[], dur, gap }]  (gap = silence after the step)
 * Returns the end time.
 */
export function sequence(steps, { when, inst = current, vel } = {}) {
  const c = context();
  let t = when ?? c.currentTime + 0.05;
  for (const s of steps) {
    const notes = Array.isArray(s.notes) ? s.notes : [s.notes];
    const dur = s.dur ?? 0.8;
    if (notes.length === 1) note(notes[0], { when: t, dur, inst, vel: s.vel ?? vel });
    else if (notes.length > 1) chord(notes, { when: t, dur, inst, vel: s.vel ?? vel });
    t += dur + (s.gap ?? 0.05);
  }
  return t;
}

/** Fade out everything currently playing (e.g. on replay or leaving a screen). */
export function stopAll(fade = 0.04) {
  if (!ctx) return;
  const t = ctx.currentTime;
  for (const v of active) {
    try {
      v.g.gain.cancelScheduledValues(t);
      v.g.gain.setValueAtTime(v.g.gain.value, t);
      v.g.gain.linearRampToValueAtTime(0, t + fade);
      v.src.stop(t + fade + 0.01);
    } catch {
      /* already stopped */
    }
  }
  active.clear();
}

/** Short UI sounds for right / wrong answers. */
export function feedback(kind) {
  const c = context();
  const t = c.currentTime + 0.01;
  const g = c.createGain();
  g.connect(master);
  const tones = kind === 'correct' ? [[1318.5, 0], [1975.5, 0.07]] : [[220, 0], [207.7, 0.09]];
  for (const [f, off] of tones) {
    const o = c.createOscillator();
    o.type = kind === 'correct' ? 'sine' : 'triangle';
    o.frequency.value = f;
    const og = c.createGain();
    og.gain.setValueAtTime(0, t + off);
    og.gain.linearRampToValueAtTime(kind === 'correct' ? 0.12 : 0.18, t + off + 0.008);
    og.gain.exponentialRampToValueAtTime(0.0001, t + off + 0.25);
    o.connect(og).connect(g);
    o.start(t + off);
    o.stop(t + off + 0.3);
  }
}

/** Drone on the tonic (two octaves, soft) to give tonal context. Returns a stop function. */
export function drone(midi, { inst = current, vel = 0.4 } = {}) {
  const c = context();
  let stopped = false;
  let timer = null;
  const loop = () => {
    if (stopped) return;
    note(midi - 12, { inst, vel, dur: 2.8 });
    note(midi, { inst, vel: vel * 0.7, dur: 2.8 });
    timer = setTimeout(loop, 2600);
  };
  loop();
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}

/** Number of voices currently sounding (for tests and debugging). */
export function activeVoices() {
  return active.size;
}
