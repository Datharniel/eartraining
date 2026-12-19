// Measures pitch (cents off), onset and loudness of each sample. Writes sounds/manifest.json.
// Needs ffmpeg. Run: node tools/analyze-samples.mjs
import { execFileSync } from 'node:child_process';
import { readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { detectPitch } from '../src/audio/pitch.js';

const root = new URL('../sounds/', import.meta.url).pathname;
const SR = 44100;
const decode = (f) => {
  const buf = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', String(SR), '-']);
  return new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4);
};
const manifest = { sampleRate: SR, instruments: {} };
for (const inst of ['piano', 'guitar']) {
  const notes = [];
  for (const file of readdirSync(join(root, inst)).filter((f) => f.endsWith('.mp3')).sort((a, b) => parseInt(a) - parseInt(b))) {
    const midi = parseInt(file, 10);
    const x = decode(join(root, inst, file));
    // Onset: first sample above -40 dB of the peak.
    let peak = 0;
    for (const v of x) peak = Math.max(peak, Math.abs(v));
    let onset = 0;
    while (onset < x.length && Math.abs(x[onset]) < peak * 0.01) onset++;
    // Loudness: RMS over the first 400 ms after onset.
    let s = 0;
    const n = Math.min(x.length - onset, Math.floor(SR * 0.4));
    for (let i = 0; i < n; i++) s += x[onset + i] ** 2;
    const rms = Math.sqrt(s / n);
    // Pitch: median over several windows after the attack.
    const want = 440 * 2 ** ((midi - 69) / 12);
    const cents = [];
    for (const t of [0.25, 0.4, 0.6, 0.8, 1.0]) {
      const i = onset + Math.floor(SR * t);
      const w = x.subarray(i, i + 8192);
      if (w.length < 8192) continue;
      const p = detectPitch(w, SR, { minFreq: Math.max(30, want / 1.5), maxFreq: want * 1.5 });
      if (p) cents.push(1200 * Math.log2(p.freq / want));
    }
    cents.sort((a, b) => a - b);
    const c = cents.length ? cents[Math.floor(cents.length / 2)] : 0;
    notes.push({ midi, file: `${inst}/${file}`, cents: Math.round(c * 10) / 10, onset: Math.round((onset / SR) * 1000) / 1000, gain: Math.round((0.12 / rms) * 1000) / 1000 });
  }
  manifest.instruments[inst] = notes;
}
writeFileSync(join(root, 'manifest.json'), JSON.stringify(manifest, null, 1));
for (const [inst, notes] of Object.entries(manifest.instruments)) {
  console.log(inst);
  for (const n of notes) console.log(`  ${n.midi}\t${n.cents}c\tonset ${n.onset}s\tgain ${n.gain}`);
}
