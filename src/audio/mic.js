// Microphone pitch tracking: getUserMedia → analyser → YIN, ~30 readings per second.
import { context } from './engine.js';
import { detectPitch } from './pitch.js';
import { freqToMidi } from '../theory/notes.js';

let stream = null;
let source = null;
let analyser = null;
let raf = 0;

export function micSupported() {
  return !!navigator.mediaDevices?.getUserMedia;
}

/**
 * Start listening. onReading({ freq, midi, clarity, rms } | null) is called every frame.
 * Throws if permission is denied.
 */
export async function startMic(onReading) {
  stopMic();
  const ctx = context();
  if (ctx.state !== 'running') await ctx.resume();
  stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
  source = ctx.createMediaStreamSource(stream);
  analyser = ctx.createAnalyser();
  analyser.fftSize = 4096;
  source.connect(analyser);
  const buf = new Float32Array(analyser.fftSize);
  let last = 0;
  const loop = (t) => {
    raf = requestAnimationFrame(loop);
    if (t - last < 30) return;
    last = t;
    analyser.getFloatTimeDomainData(buf);
    const p = detectPitch(buf, ctx.sampleRate, { minFreq: 65, maxFreq: 1200 });
    if (p && p.clarity > 0.8) onReading({ ...p, midi: freqToMidi(p.freq) });
    else onReading(null);
  };
  raf = requestAnimationFrame(loop);
}

export function stopMic() {
  cancelAnimationFrame(raf);
  raf = 0;
  try {
    source?.disconnect();
  } catch {
    /* ignore */
  }
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  source = null;
  analyser = null;
}
