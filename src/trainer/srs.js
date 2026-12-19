// Adaptive item selection: items you miss come back more often, items you nail fade out.

export const W_MIN = 0.25;
export const W_MAX = 6;

/** New weight after an answer. Fast right answers drop the weight more. */
export function updateWeight(w = 1, correct, ms = 4000) {
  if (correct) {
    const speed = ms < 2500 ? 0.65 : ms < 6000 ? 0.75 : 0.85;
    return Math.max(W_MIN, w * speed);
  }
  return Math.min(W_MAX, w * 1.7 + 0.6);
}

/**
 * Weighted random pick. Avoids repeating `last` when there is a choice.
 * weights: { item: number } (missing items count as 1)
 */
export function pickItem(items, weights = {}, last = null, rng = Math.random) {
  if (!items.length) throw new Error('No items to pick from');
  const pool = items.length > 1 ? items.filter((i) => i !== last) : items;
  const ws = pool.map((i) => weights[i] ?? 1);
  const total = ws.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < pool.length; i++) {
    r -= ws[i];
    if (r <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}
