import { test } from 'node:test';
import assert from 'node:assert/strict';
import { noteName, parseNote, pitchClass, midiToFreq, freqToMidi, pcName } from '../src/theory/notes.js';
import { intervalFromSemis, interval, INTERVALS, SONG_HINTS } from '../src/theory/intervals.js';
import { TUNES, tuneNotes } from '../src/theory/tunes.js';
import { chordNotes, chordPcs, guitarShape, pianoVoicing, shapeText, CHORDS, STANDARD_TUNING } from '../src/theory/chords.js';
import { scaleNotes, diatonicChords, cadence, degreeOf } from '../src/theory/keys.js';

test('note names and parsing round-trip', () => {
  assert.equal(noteName(60), 'C4');
  assert.equal(noteName(61), 'C#4');
  assert.equal(noteName(61, { flats: true }), 'Db4');
  assert.equal(parseNote('A4'), 69);
  assert.equal(parseNote('Bb2'), 46);
  assert.equal(parseNote('E2'), 40);
  assert.equal(parseNote('Cb4'), 59);
  for (let m = 21; m <= 108; m++) assert.equal(parseNote(noteName(m)), m);
  assert.equal(pitchClass(-1), 11);
  assert.equal(pcName(10, { flats: true }), 'Bb');
});

test('frequencies', () => {
  assert.equal(midiToFreq(69), 440);
  assert.ok(Math.abs(midiToFreq(60) - 261.6256) < 1e-3);
  assert.ok(Math.abs(freqToMidi(82.4069) - 40) < 1e-3);
});

test('intervals', () => {
  assert.equal(INTERVALS.length, 13);
  assert.equal(intervalFromSemis(7).id, 'P5');
  assert.equal(intervalFromSemis(-4).id, 'M3');
  assert.equal(intervalFromSemis(12).id, 'P8');
  assert.equal(interval('TT').semis, 6);
  for (const i of INTERVALS.slice(1)) assert.ok(SONG_HINTS[i.id], `hint for ${i.id}`);
});

test('chord tones and inversions', () => {
  assert.deepEqual(chordNotes(60, 'maj'), [60, 64, 67]);
  assert.deepEqual(chordNotes(60, 'maj', 1), [64, 67, 72]);
  assert.deepEqual(chordNotes(60, 'm7', 2), [67, 70, 72, 75]);
  assert.deepEqual(chordPcs(9, 'min'), [9, 0, 4]);
  for (const c of CHORDS) assert.ok(c.formula[0] === 0);
});

test('guitar shapes: well-known open chords', () => {
  const s = (pc, id) => shapeText(guitarShape(pc, id).frets);
  assert.equal(s(0, 'maj'), 'x32010'); // C
  assert.equal(s(7, 'maj'), '320003'); // G
  assert.equal(s(9, 'maj'), 'x02220'); // A
  assert.equal(s(4, 'maj'), '022100'); // E
  assert.equal(s(2, 'maj'), 'xx0232'); // D
  assert.equal(s(9, 'min'), 'x02210'); // Am
  assert.equal(s(4, 'min'), '022000'); // Em
  assert.equal(s(2, 'min'), 'xx0231'); // Dm
  assert.equal(s(5, 'maj'), '133211'); // F barre
  assert.equal(s(11, 'min'), 'x24432'); // Bm
});

test('guitar shapes contain every chord tone and the right bass', () => {
  for (let pc = 0; pc < 12; pc++) {
    for (const id of ['maj', 'min', '7', 'maj7', 'm7', 'dim', 'sus4']) {
      const shape = guitarShape(pc, id);
      assert.ok(shape, `shape for ${pc} ${id}`);
      const have = new Set(shape.notes.map(pitchClass));
      const need = chordPcs(pc, id).filter((p) => !(id.length > 2 || ['7'].includes(id)) || p !== pitchClass(pc + 7));
      for (const p of need) assert.ok(have.has(p), `${pc} ${id} missing ${p}`);
      assert.equal(pitchClass(shape.notes[0]), pc);
      shape.frets.forEach((f, i) => {
        if (f !== null) assert.equal(STANDARD_TUNING[i] + f, shape.notes[shape.frets.slice(0, i).filter((x) => x !== null).length]);
      });
    }
  }
});

test('piano voicings', () => {
  assert.deepEqual(pianoVoicing(0, 'maj'), [60, 64, 67]);
  const open = pianoVoicing(0, 'maj7', { style: 'open' });
  assert.equal(pitchClass(open[0]), 0);
  assert.ok(open[open.length - 1] - open[0] > 12);
  const two = pianoVoicing(7, '7', { style: 'twoHand' });
  assert.equal(pitchClass(two[0]), 7);
  for (let pc = 0; pc < 12; pc++) {
    const v = pianoVoicing(pc, 'min');
    assert.ok(v[0] >= 50 && v[v.length - 1] <= 76, `register of ${pc}m: ${v}`);
  }
});

test('scales, degrees and diatonic chords', () => {
  assert.deepEqual(scaleNotes(60, 'major'), [60, 62, 64, 65, 67, 69, 71, 72]);
  assert.equal(degreeOf(63, 0), '♭3');
  const c = diatonicChords(0, 'major').map((d) => d.roman);
  assert.deepEqual(c, ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°']);
  const am = diatonicChords(9, 'minor').map((d) => d.roman);
  assert.deepEqual(am, ['i', 'ii°', '♭III', 'iv', 'v', '♭VI', '♭VII']);
  const sev = diatonicChords(0, 'major', { sevenths: true }).map((d) => d.roman);
  assert.deepEqual(sev, ['Imaj7', 'ii7', 'iii7', 'IVmaj7', 'V7', 'vi7', 'viiø7']);
  assert.deepEqual(cadence(0).map((c) => c.rootPc), [0, 5, 7, 0]);
  assert.equal(cadence(9, 'minor')[2].quality, 'maj');
});

test('tunes: each one contains its interval, on the question’s notes, within range', () => {
  for (const [id, dirs] of Object.entries(TUNES)) {
    for (const [dir, tune] of Object.entries(dirs)) {
      const semis = interval(id).semis * (dir === 'down' ? -1 : 1);
      for (const [lo, hi] of [[40, 76], [48, 84]]) {
        for (let first = lo; first <= hi; first++) {
          if (first + semis < lo || first + semis > hi) continue;
          const n = tuneNotes(tune, first, [lo, hi]);
          assert.equal(n[tune.at + 1] - n[tune.at], semis, `${tune.title}`);
          assert.equal(pitchClass(n[tune.at]), pitchClass(first));
          assert.ok(Math.min(...n) >= lo && Math.max(...n) <= hi, `${tune.title} from ${first}`);
        }
      }
    }
  }
});
