import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderGuitar, renderPiano } from '../src/audio/dsp.js';
import { detectPitch } from '../src/audio/pitch.js';

const SR = 48000;
const freq = (m) => 440 * 2 ** ((m - 69) / 12);

function centsOff(buf, m, at = 0.15) {
  const w = buf.subarray(Math.floor(SR * at), Math.floor(SR * at) + 4096);
  const p = detectPitch(w, SR, { maxFreq: 2500 });
  assert.ok(p, `pitch detected for ${m}`);
  return 1200 * Math.log2(p.freq / freq(m));
}

test('guitar notes are in tune (E2–C6, within 2 cents)', () => {
  for (let m = 40; m <= 84; m++) {
    const c = centsOff(renderGuitar(freq(m), SR), m);
    assert.ok(Math.abs(c) < 2, `MIDI ${m}: ${c.toFixed(2)} cents`);
  }
});

test('piano notes are in tune (C2–C7, within 6 cents)', () => {
  for (let m = 36; m <= 96; m += 1) {
    const c = centsOff(renderPiano(freq(m), SR), m);
    assert.ok(Math.abs(c) < 6, `MIDI ${m}: ${c.toFixed(2)} cents`);
  }
});

test('renders are deterministic, bounded and fade to silence', () => {
  const a = renderPiano(261.63, SR);
  const b = renderPiano(261.63, SR);
  assert.deepEqual(a.subarray(0, 100), b.subarray(0, 100));
  for (const buf of [a, renderGuitar(110, SR)]) {
    let peak = 0;
    for (const v of buf) peak = Math.max(peak, Math.abs(v));
    assert.ok(peak <= 0.81 && peak > 0.5);
    assert.ok(Math.abs(buf[buf.length - 1]) < 1e-3);
  }
});

test('pitch detector: sine waves and silence', () => {
  for (const f of [82.41, 220, 440, 987.77]) {
    const buf = new Float32Array(4096).map((_, i) => 0.5 * Math.sin((2 * Math.PI * f * i) / SR));
    const p = detectPitch(buf, SR);
    assert.ok(Math.abs(1200 * Math.log2(p.freq / f)) < 2, `${f}`);
  }
  assert.equal(detectPitch(new Float32Array(4096), SR), null);
});
