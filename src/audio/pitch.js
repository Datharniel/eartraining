// Pitch detection (YIN). Used to grade sung/played answers and to test our own synths.

/**
 * Detect the fundamental frequency of a mono buffer.
 * Returns { freq, clarity } (clarity 0–1, higher is more confident) or null if unpitched/silent.
 */
export function detectPitch(buf, sr, { minFreq = 50, maxFreq = 1400, threshold = 0.12 } = {}) {
  let rms = 0;
  for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
  rms = Math.sqrt(rms / buf.length);
  if (rms < 0.005) return null;

  const maxTau = Math.min(Math.floor(sr / minFreq), Math.floor(buf.length / 2));
  const minTau = Math.max(2, Math.floor(sr / maxFreq));
  const W = buf.length - maxTau;
  if (W <= 0) return null;

  const d = new Float32Array(maxTau + 1);
  for (let tau = 1; tau <= maxTau; tau++) {
    let sum = 0;
    for (let i = 0; i < W; i++) {
      const diff = buf[i] - buf[i + tau];
      sum += diff * diff;
    }
    d[tau] = sum;
  }
  // Cumulative mean normalised difference.
  const cmnd = new Float32Array(maxTau + 1);
  cmnd[0] = 1;
  let running = 0;
  for (let tau = 1; tau <= maxTau; tau++) {
    running += d[tau];
    cmnd[tau] = running > 0 ? (d[tau] * tau) / running : 1;
  }
  let tau = -1;
  for (let t = minTau; t <= maxTau; t++) {
    if (cmnd[t] < threshold) {
      while (t + 1 <= maxTau && cmnd[t + 1] < cmnd[t]) t++;
      tau = t;
      break;
    }
  }
  if (tau === -1) {
    // No dip under the threshold: take the global minimum if it's reasonably clear.
    let best = minTau;
    for (let t = minTau; t <= maxTau; t++) if (cmnd[t] < cmnd[best]) best = t;
    if (cmnd[best] > 0.35) return null;
    tau = best;
  }
  // Parabolic interpolation for sub-sample accuracy.
  let betterTau = tau;
  if (tau > 1 && tau < maxTau) {
    const a = cmnd[tau - 1];
    const b = cmnd[tau];
    const c = cmnd[tau + 1];
    const denom = a + c - 2 * b;
    if (denom !== 0) betterTau = tau + (a - c) / (2 * denom);
  }
  return { freq: sr / betterTau, clarity: Math.max(0, 1 - cmnd[tau]) };
}
