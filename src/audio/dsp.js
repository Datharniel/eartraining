// Sound synthesis as pure functions that return Float32Arrays.
// No Web Audio here, so it can be unit-tested in Node (pitch accuracy matters for ear training).

/** Small deterministic PRNG so the same note always sounds the same. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normalize(buf, peak = 0.8) {
  let max = 0;
  for (let i = 0; i < buf.length; i++) max = Math.max(max, Math.abs(buf[i]));
  if (max > 0) {
    const g = peak / max;
    for (let i = 0; i < buf.length; i++) buf[i] *= g;
  }
  return buf;
}

function fadeOut(buf, sr, seconds = 0.05) {
  const n = Math.min(buf.length, Math.floor(sr * seconds));
  for (let i = 0; i < n; i++) buf[buf.length - 1 - i] *= i / n;
  return buf;
}

/**
 * Plucked string (guitar) using Karplus-Strong.
 * The string is rendered at the nearest whole-sample period and then resampled
 * so the final pitch is exact.
 * opts: brightness 0–1 (pick attack), pickPosition 0–0.5, nylon (softer, shorter)
 */
export function renderGuitar(freq, sr, { brightness = 0.6, pickPosition = 0.14, nylon = false, seed = 1, maxSeconds = 4 } = {}) {
  const N = Math.max(2, Math.floor(sr / freq - 0.5));
  const f0 = sr / (N + 0.5); // true pitch of the loop (averaging filter adds half a sample)
  const ratio = freq / f0; // ≤ 1: read the rendered string slightly slower

  // Ring time: long for low strings, shorter up the neck.
  const t60 = Math.min(6, Math.max(1.2, (nylon ? 2.6 : 4.2) * Math.sqrt(82.4 / freq)));
  const rho = Math.exp(-6.91 / (f0 * t60));
  const seconds = Math.min(maxSeconds, t60 * 0.9 + 0.2);
  const outLen = Math.floor(seconds * sr);
  const rawLen = Math.ceil(outLen * ratio) + 2;

  // Excitation: noise, low-passed for softer picks, with a pick-position comb.
  const rnd = mulberry32(seed * 7919 + Math.round(freq * 100));
  const exc = new Float32Array(N);
  const a = nylon ? 0.35 : 0.15 + 0.6 * (1 - brightness); // one-pole smoothing
  let lp = 0;
  for (let i = 0; i < N; i++) {
    lp = (1 - a) * (rnd() * 2 - 1) + a * lp;
    exc[i] = lp;
  }
  const P = Math.max(1, Math.round(N * pickPosition));
  const shaped = new Float32Array(N);
  for (let i = 0; i < N; i++) shaped[i] = exc[i] - (i >= P ? exc[i - P] : 0);

  const raw = new Float32Array(rawLen);
  for (let n = 0; n < rawLen; n++) {
    const x = n < N ? shaped[n] : 0;
    const d1 = n - N >= 0 ? raw[n - N] : 0;
    const d2 = n - N - 1 >= 0 ? raw[n - N - 1] : 0;
    raw[n] = x + rho * 0.5 * (d1 + d2);
  }

  // Resample to the exact pitch, remove DC.
  const out = new Float32Array(outLen);
  let prevIn = 0;
  let prevOut = 0;
  for (let i = 0; i < outLen; i++) {
    const p = i * ratio;
    const k = Math.floor(p);
    const t = p - k;
    const v = raw[k] * (1 - t) + raw[k + 1] * t;
    prevOut = v - prevIn + 0.995 * prevOut; // DC blocker
    prevIn = v;
    out[i] = prevOut;
  }
  return fadeOut(normalize(out, 0.8), sr, 0.15);
}

/**
 * Piano tone: additive partials with string stiffness (inharmonicity), two slightly detuned
 * strings per note, a two-stage decay and a short hammer knock. The fundamental is exact.
 */
export function renderPiano(freq, sr, { brightness = 0.6, seed = 1, maxSeconds = 4 } = {}) {
  const midi = 69 + 12 * Math.log2(freq / 440);
  const B = 0.000005 * Math.pow(2, (midi - 21) / 14); // stiffer strings higher up
  const sustain = Math.min(10, Math.max(0.9, 7 * Math.pow(261.6 / freq, 0.65)));
  const seconds = Math.min(maxSeconds, sustain * 0.7 + 0.3);
  const len = Math.floor(seconds * sr);
  const out = new Float32Array(len);
  const nyq = sr * 0.45;
  const hammerPos = 1 / 8.5;
  const rnd = mulberry32(seed * 104729 + Math.round(freq * 100));

  const maxK = Math.min(24, Math.floor(nyq / freq));
  // Partial amplitudes. Hammer strike position removes some partials; brightness tilts the spectrum.
  const amps = [];
  for (let k = 1; k <= maxK; k++) {
    const approx = k * freq * Math.sqrt(1 + B * k * k);
    let amp = Math.abs(Math.sin(Math.PI * k * hammerPos)) / Math.pow(k, 1.25 - 0.45 * brightness);
    amp *= Math.exp(-(approx / 5000) * (1.4 - brightness)); // highs roll off
    if (freq < 120 && k === 1) amp *= 0.6; // low notes: fundamental is weaker than the 2nd partial
    amps.push(approx < nyq ? amp : 0);
  }
  // Tune to the perceived pitch: stiff strings stretch the partials sharp, and the ear (and
  // pitch trackers) hear a weighted mix of them. Centre that mix on the target frequency.
  let wSum = 0;
  let sSum = 0;
  amps.forEach((a, i) => {
    const k = i + 1;
    const w = (a * a) / k;
    wSum += w;
    sSum += w * Math.log2(Math.sqrt(1 + B * k * k));
  });
  const norm = Math.pow(2, sSum / wSum);
  for (let k = 1; k <= maxK; k++) {
    const amp = amps[k - 1];
    if (amp < 1e-4) continue;
    const fk = (k * freq * Math.sqrt(1 + B * k * k)) / norm;
    if (fk >= nyq) continue;
    const tauFast = (sustain * 0.18) / Math.pow(k, 0.6);
    const tauSlow = sustain / Math.pow(k, 0.35);
    // Two strings, detuned by under a cent (unison beating), random phases.
    for (const detune of [-0.35, 0.35]) {
      const f = fk * Math.pow(2, (detune * (1 + 0.1 * k)) / 1200);
      const w = (2 * Math.PI * f) / sr;
      // Rotation oscillator (cheaper than Math.sin per sample).
      const cw = Math.cos(w);
      const sw = Math.sin(w);
      const ph = rnd() * 2 * Math.PI;
      let c = Math.cos(ph);
      let s = Math.sin(ph);
      const df = Math.exp(-1 / (tauFast * sr));
      const ds = Math.exp(-1 / (tauSlow * sr));
      let ef = 0.65 * amp * 0.5;
      let es = 0.35 * amp * 0.5;
      for (let i = 0; i < len; i++) {
        out[i] += s * (ef + es);
        const nc = c * cw - s * sw;
        s = s * cw + c * sw;
        c = nc;
        ef *= df;
        es *= ds;
      }
    }
  }

  // Hammer knock: a few ms of filtered noise.
  const knockLen = Math.floor(sr * 0.012);
  let lp = 0;
  for (let i = 0; i < knockLen; i++) {
    lp = 0.6 * lp + 0.4 * (rnd() * 2 - 1);
    out[i] += lp * 0.06 * (1 - i / knockLen);
  }
  // 2 ms attack ramp to avoid a click.
  const atk = Math.floor(sr * 0.002);
  for (let i = 0; i < atk; i++) out[i] *= i / atk;
  return fadeOut(normalize(out, 0.8), sr, 0.2);
}
