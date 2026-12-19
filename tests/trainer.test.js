import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickItem, updateWeight, W_MIN, W_MAX } from '../src/trainer/srs.js';
import { itemAccuracy, topConfusions, daily, dayStreak, byInstrument } from '../src/trainer/stats.js';

function seeded(seed = 1) {
  let a = seed;
  return () => ((a = (a * 16807) % 2147483647) / 2147483647);
}

test('weights: wrong answers go up, right answers go down, within bounds', () => {
  let w = 1;
  for (let i = 0; i < 20; i++) w = updateWeight(w, false);
  assert.equal(w, W_MAX);
  for (let i = 0; i < 40; i++) w = updateWeight(w, true, 1000);
  assert.equal(w, W_MIN);
  assert.ok(updateWeight(1, true, 1000) < updateWeight(1, true, 9000));
});

test('pickItem follows weights and avoids immediate repeats', () => {
  const rng = seeded(7);
  const counts = { a: 0, b: 0, c: 0 };
  let last = null;
  for (let i = 0; i < 3000; i++) {
    const it = pickItem(['a', 'b', 'c'], { a: 4, b: 1, c: 1 }, last, rng);
    assert.notEqual(it, last);
    counts[it]++;
    last = it;
  }
  assert.ok(counts.a > counts.b && counts.a > counts.c);
  assert.equal(pickItem(['solo'], {}, 'solo'), 'solo');
});

const day = 86400000;
const now = new Date('2026-12-19T12:00:00').getTime();
const A = (item, answer, t = now, inst = 'guitar') => ({ item, answer, correct: item === answer, t, ms: 1000, inst });

test('item accuracy, weakest first', () => {
  const s = itemAccuracy([A('P5', 'P5'), A('P5', 'P4'), A('P4', 'P4'), A('P4', 'P4')]);
  assert.equal(s[0].item, 'P5');
  assert.equal(s[0].accuracy, 50);
  assert.equal(s[1].accuracy, 100);
});

test('confusions and instruments', () => {
  const list = [A('m6', 'M6'), A('m6', 'M6'), A('m6', 'm6', now, 'piano'), A('M3', 'P4')];
  const top = topConfusions(list);
  assert.deepEqual(top[0], { asked: 'm6', answered: 'M6', count: 2, share: 67 });
  const inst = byInstrument(list);
  assert.equal(inst.piano.accuracy, 100);
  assert.equal(inst.guitar.accuracy, 0);
});

test('daily buckets and day streak', () => {
  const list = [A('a', 'a', now), A('a', 'b', now - day), A('a', 'a', now - 3 * day)];
  const d = daily(list, 7, now);
  assert.equal(d.length, 7);
  assert.equal(d[6].n, 1);
  assert.equal(d[5].n, 1);
  assert.equal(d[3].n, 1);
  assert.equal(dayStreak(list, now), 2);
  assert.equal(dayStreak([], now), 0);
});
