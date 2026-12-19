// Pure statistics over attempt history (so they can be unit-tested).

export function itemAccuracy(attempts) {
  const by = {};
  for (const a of attempts) {
    const s = (by[a.item] ||= { item: a.item, n: 0, right: 0, ms: 0 });
    s.n++;
    if (a.correct) s.right++;
    s.ms += a.ms || 0;
  }
  return Object.values(by)
    .map((s) => ({ ...s, accuracy: Math.round((100 * s.right) / s.n), avgMs: Math.round(s.ms / s.n) }))
    .sort((a, b) => a.accuracy - b.accuracy || b.n - a.n);
}

/** { asked: { answered: count } } for wrong and right answers. */
export function confusion(attempts) {
  const m = {};
  for (const a of attempts) {
    const row = (m[a.item] ||= {});
    row[a.answer] = (row[a.answer] || 0) + 1;
  }
  return m;
}

/** Most common mix-ups: [{ asked, answered, count, share }] */
export function topConfusions(attempts, limit = 5) {
  const m = confusion(attempts);
  const out = [];
  for (const [asked, row] of Object.entries(m)) {
    const total = Object.values(row).reduce((a, b) => a + b, 0);
    for (const [answered, count] of Object.entries(row)) {
      if (answered !== asked) out.push({ asked, answered, count, share: Math.round((100 * count) / total) });
    }
  }
  return out.sort((a, b) => b.count - a.count || b.share - a.share).slice(0, limit);
}

/** Answers per day for the last `days` days (local time), oldest first. */
export function daily(attempts, days = 14, now = Date.now()) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const t0 = start.getTime() - (days - 1) * 86400000;
  const out = Array.from({ length: days }, (_, i) => ({ day: new Date(t0 + i * 86400000), n: 0, right: 0 }));
  for (const a of attempts) {
    const d = new Date(a.t);
    d.setHours(0, 0, 0, 0);
    const i = Math.round((d.getTime() - t0) / 86400000);
    if (i >= 0 && i < days) {
      out[i].n++;
      if (a.correct) out[i].right++;
    }
  }
  return out;
}

export function byInstrument(attempts) {
  const out = {};
  for (const a of attempts) {
    const s = (out[a.inst] ||= { n: 0, right: 0 });
    s.n++;
    if (a.correct) s.right++;
  }
  for (const s of Object.values(out)) s.accuracy = Math.round((100 * s.right) / s.n);
  return out;
}

/** Consecutive days with practice, ending today or yesterday. */
export function dayStreak(attempts, now = Date.now()) {
  const days = new Set(attempts.map((a) => new Date(a.t).toDateString()));
  let streak = 0;
  const d = new Date(now);
  if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1);
  while (days.has(d.toDateString())) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}
