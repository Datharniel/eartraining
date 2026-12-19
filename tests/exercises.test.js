// Generates many questions per exercise/level/instrument and checks that what is played
// really matches the expected answer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import intervals from '../src/trainer/exercises/intervals.js';
import chords from '../src/trainer/exercises/chords.js';
import degrees, { DEGREES } from '../src/trainer/exercises/degrees.js';
import inversions from '../src/trainer/exercises/inversions.js';
import progressions, { NUMERALS } from '../src/trainer/exercises/progressions.js';
import melody from '../src/trainer/exercises/melody.js';
import sing from '../src/trainer/exercises/sing.js';
import { chordPcs, chord } from '../src/theory/chords.js';
import { interval } from '../src/theory/intervals.js';
import { pitchClass } from '../src/theory/notes.js';
import { pickItem } from '../src/trainer/srs.js';

const RANGE = { guitar: [38, 82], piano: [33, 96] };
const N = 300;
function rng(seed) {
  let a = seed;
  return () => ((a = (a * 16807) % 2147483647) / 2147483647);
}
const pcs = (notes) => new Set(notes.map(pitchClass));

function each(ex, fn) {
  for (let level = 0; level < ex.levels.length; level++) {
    for (const inst of ['guitar', 'piano']) {
      const r = rng(1 + level * 7 + (inst === 'piano' ? 1000 : 0));
      const ids = new Set(ex.choices ? ex.choices(level).map((c) => c.id) : ex.levels[level].items);
      for (let k = 0; k < N; k++) {
        const item = ex.pickItem ? ex.pickItem(level, {}, null, r) : pickItem(ex.levels[level].items, {}, null, r);
        const q = ex.makeQuestion(item, { level, inst, rng: r });
        for (const p of q.parts) assert.ok(ids.has(p.answer), `${ex.id} L${level + 1}: answer ${p.answer} not among the buttons`);
        for (const n of q.show?.notes || []) assert.ok(n >= RANGE[inst][0] && n <= RANGE[inst][1], `${ex.id} L${level + 1} ${inst}: note ${n} out of range`);
        fn(q, item, level, inst);
      }
    }
  }
}

test('intervals: the two notes are the named distance apart', () => {
  each(intervals, (q, item, level) => {
    const [a, b] = q.notes;
    assert.equal(Math.abs(b - a), interval(item).semis, `L${level + 1} ${item}`);
    if (q.dir === 'up') assert.ok(b > a);
    if (q.dir === 'down') assert.ok(b < a);
    assert.equal(q.fromInstrument(q.dir === 'down' ? a - interval(item).semis : a + interval(item).semis), item);
  });
});

test('chords: the voicing contains the chord tones and nothing else', () => {
  each(chords, (q, item) => {
    const { rootPc, quality } = q.show.chord;
    assert.equal(quality, item);
    const want = new Set(chordPcs(rootPc, item));
    const have = pcs(q.show.notes);
    for (const p of have) assert.ok(want.has(p), `${item}: stray note`);
    const fifth = pitchClass(rootPc + 7);
    for (const p of want) if (!(p === fifth && chord(item).formula.length >= 4)) assert.ok(have.has(p), `${item}: missing chord tone`);
  });
});

test('scale degrees: the note sits on the named degree of the key', () => {
  each(degrees, (q, item) => {
    const semis = DEGREES.find((d) => d.id === item).semis;
    assert.equal(pitchClass(q.show.notes[0] - q.show.tonic), semis);
    assert.equal(q.fromInstrument(q.show.notes[0] + 12), item);
  });
});

test('inversions: the lowest note is the right chord tone', () => {
  const pos = { root: 0, first: 1, second: 2, third: 3 };
  each(inversions, (q, item) => {
    const { rootPc, quality } = q.show.chord;
    const lowest = Math.min(...q.show.notes);
    assert.equal(pitchClass(lowest), pitchClass(rootPc + chord(quality).formula[pos[item]]), `${quality} ${item}`);
    const want = new Set(chordPcs(rootPc, quality));
    for (const p of pcs(q.show.notes)) assert.ok(want.has(p));
  });
});

test('progressions: four chords, starting on the tonic, answers in the level', () => {
  each(progressions, (q, item, level) => {
    assert.equal(q.parts.length, 3);
    assert.ok(q.parts.some((p) => p.answer === item), 'focus chord included');
    for (const p of q.parts) assert.ok(progressions.levels[level].items.includes(p.answer));
    for (let k = 1; k < q.parts.length; k++) assert.notEqual(q.parts[k].answer, q.parts[k - 1].answer, 'no immediate repeat');
  });
});

test('melody: notes match the degrees, and the first answer is not always the same', () => {
  each(melody, (q, item, level) => {
    const ids = [q.show.labels[0], ...q.parts.map((p) => p.answer)];
    q.show.notes.forEach((n, k) => {
      const semis = pitchClass(n - q.show.tonic);
      const d = DEGREES.find((x) => x.semis === semis);
      assert.ok(d, 'degree exists');
      if (k > 0) assert.equal(d.id, q.parts[k - 1].answer, `L${level + 1} note ${k}`);
    });
    void ids;
  });
  for (let level = 0; level < melody.levels.length; level++) {
    const r = rng(42 + level);
    const firsts = new Set();
    for (let k = 0; k < 200; k++) {
      const it = melody.pickItem(level, {}, null, r);
      firsts.add(melody.makeQuestion(it, { level, inst: 'piano', rng: r }).parts[0].answer);
    }
    assert.ok(firsts.size >= 2, `melody L${level + 1}: the first answer is always ${[...firsts][0]}`);
  }
});

test('sing: target matches the prompt', () => {
  for (let level = 0; level < sing.levels.length; level++) {
    const r = rng(level + 5);
    for (const inst of ['guitar', 'piano']) {
      for (let k = 0; k < 100; k++) {
        const item = pickItem(sing.levels[level].items, {}, null, r);
        const q = sing.makeQuestion(item, { level, inst, rng: r });
        assert.equal(q.targetPc, pitchClass(q.target));
        assert.ok(q.target >= RANGE[inst][0] && q.target <= RANGE[inst][1]);
      }
    }
  }
});
