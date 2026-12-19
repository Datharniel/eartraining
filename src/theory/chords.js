// Chord formulas plus guitar shapes and piano voicings.
import { pitchClass } from './notes.js';

export const CHORDS = [
  { id: 'maj', name: 'Major', symbol: '', formula: [0, 4, 7] },
  { id: 'min', name: 'Minor', symbol: 'm', formula: [0, 3, 7] },
  { id: 'dim', name: 'Diminished', symbol: 'dim', formula: [0, 3, 6] },
  { id: 'aug', name: 'Augmented', symbol: 'aug', formula: [0, 4, 8] },
  { id: 'sus2', name: 'Sus2', symbol: 'sus2', formula: [0, 2, 7] },
  { id: 'sus4', name: 'Sus4', symbol: 'sus4', formula: [0, 5, 7] },
  { id: '5', name: 'Power chord', symbol: '5', formula: [0, 7] },
  { id: 'maj7', name: 'Major 7th', symbol: 'maj7', formula: [0, 4, 7, 11] },
  { id: '7', name: 'Dominant 7th', symbol: '7', formula: [0, 4, 7, 10] },
  { id: 'm7', name: 'Minor 7th', symbol: 'm7', formula: [0, 3, 7, 10] },
  { id: 'm7b5', name: 'Half-diminished', symbol: 'm7♭5', formula: [0, 3, 6, 10] },
  { id: 'dim7', name: 'Diminished 7th', symbol: 'dim7', formula: [0, 3, 6, 9] },
  { id: 'mMaj7', name: 'Minor-major 7th', symbol: 'm(maj7)', formula: [0, 3, 7, 11] },
  { id: '6', name: 'Major 6th', symbol: '6', formula: [0, 4, 7, 9] },
  { id: 'm6', name: 'Minor 6th', symbol: 'm6', formula: [0, 3, 7, 9] },
  { id: 'add9', name: 'Add9', symbol: 'add9', formula: [0, 4, 7, 14] },
  { id: '9', name: 'Dominant 9th', symbol: '9', formula: [0, 4, 7, 10, 14] },
];

const BY_ID = Object.fromEntries(CHORDS.map((c) => [c.id, c]));

export function chord(id) {
  const c = BY_ID[id];
  if (!c) throw new Error(`Unknown chord: ${id}`);
  return c;
}

/** Pitch classes in a chord. */
export function chordPcs(rootPc, id) {
  return [...new Set(chord(id).formula.map((s) => pitchClass(rootPc + s)))];
}

/** Close-position chord tones from a root MIDI note, with an optional inversion. */
export function chordNotes(rootMidi, id, inversion = 0) {
  const notes = chord(id).formula.map((s) => rootMidi + s);
  for (let i = 0; i < inversion % notes.length; i++) notes.push(notes.shift() + 12);
  return notes;
}

// ---------------------------------------------------------------- piano

/**
 * Piano voicing.
 * style: 'close' (one hand, close position), 'open' (root in the left hand, spread right hand),
 *        'twoHand' (left: root + fifth/octave, right: close triad/7th an octave up).
 * Notes are centred around `center` (MIDI) so voicings sit in a comfortable register.
 */
export function pianoVoicing(rootPc, id, { style = 'close', inversion = 0, center = 60 } = {}) {
  const formula = chord(id).formula;
  // Root nearest below the centre.
  let root = center - pitchClass(center - rootPc);
  if (root > center - 3) root -= 12; // keep a bit of room above
  let notes;
  if (style === 'close') {
    notes = chordNotes(root + 12 >= center + 7 ? root : root + 12, id, inversion);
    // Keep close voicings near the centre.
    while (notes[0] > center + 2) notes = notes.map((n) => n - 12);
    while (notes[0] < center - 10) notes = notes.map((n) => n + 12);
  } else if (style === 'open') {
    // Drop-2-ish: root in the bass, upper tones spread.
    const upper = formula.slice(1).map((s) => root + 12 + s);
    if (upper.length >= 3) upper[upper.length - 2] -= 12; // drop the second-highest voice an octave
    notes = [root, ...upper].sort((a, b) => a - b);
  } else {
    const left = [root - 12, root - 12 + (formula.includes(7) ? 7 : 12)];
    const right = chordNotes(root + 12 > center + 7 ? root : root + 12, id, inversion);
    notes = [...left, ...right];
  }
  // Keep the bass out of the mud: nothing below C2.
  while (Math.min(...notes) < 36) notes = notes.map((n) => n + 12);
  return [...new Set(notes)].sort((a, b) => a - b);
}

// ---------------------------------------------------------------- guitar

export const STANDARD_TUNING = [40, 45, 50, 55, 59, 64]; // E2 A2 D3 G3 B3 E4, low → high

/**
 * Find a playable guitar shape.
 * Returns { frets: [f|null per string, low → high], notes: [MIDI], position } or null.
 * frets[i] === null means the string is muted, 0 means open.
 *
 * Rules: all chord tones present (the 5th may be dropped from 4+ note chords), the lowest
 * sounding note is the bass note (root unless `bass` pitch class given), no muted strings
 * between sounding ones, a hand span of at most 4 frets (open strings are free),
 * and at least 3 sounding strings (2 for power chords).
 */
export function guitarShape(rootPc, id, { tuning = STANDARD_TUNING, minFret = 0, maxFret = 12, bass } = {}) {
  const shapes = guitarShapes(rootPc, id, { tuning, minFret, maxFret, bass, limit: 1 });
  return shapes[0] || null;
}

export function guitarShapes(rootPc, id, { tuning = STANDARD_TUNING, minFret = 0, maxFret = 12, bass, limit = 8 } = {}) {
  const pcs = chordPcs(rootPc, id);
  const formula = chord(id).formula;
  const fifthPc = formula.includes(7) ? pitchClass(rootPc + 7) : null;
  const bassPc = bass === undefined ? pitchClass(rootPc) : pitchClass(bass);
  const required = pcs.length >= 4 && fifthPc !== null ? pcs.filter((p) => p !== fifthPc) : pcs;
  const minStrings = id === '5' ? 2 : 3;
  const n = tuning.length;
  const results = [];
  const seen = new Set();

  for (let start = Math.max(minFret, 1); start <= maxFret; start++) {
    const lo = start;
    const hi = start + 3;
    // Options per string: muted, open (if chord tone), or a chord tone within [lo, hi].
    const options = tuning.map((open) => {
      const opts = [null];
      // Open strings only make sense alongside low frets (open position).
      if (minFret === 0 && lo <= 2 && pcs.includes(pitchClass(open))) opts.push(0);
      for (let f = lo; f <= hi; f++) if (pcs.includes(pitchClass(open + f))) opts.push(f);
      return opts;
    });
    const frets = new Array(n);
    const recurse = (s) => {
      if (s === n) {
        evaluate(frets.slice());
        return;
      }
      for (const o of options[s]) {
        frets[s] = o;
        recurse(s + 1);
      }
    };
    const evaluate = (fr) => {
      const sounding = fr.map((f, i) => (f === null ? null : i)).filter((i) => i !== null);
      if (sounding.length < minStrings) return;
      const first = sounding[0];
      const last = sounding[sounding.length - 1];
      if (last - first + 1 !== sounding.length) return; // no muted strings in the middle
      const notes = sounding.map((i) => tuning[i] + fr[i]);
      if (pitchClass(notes[0]) !== bassPc) return;
      if (Math.min(...notes) !== notes[0]) return;
      const have = new Set(notes.map(pitchClass));
      if (!required.every((p) => have.has(p))) return;
      const fretted = fr.filter((f) => f !== null && f > 0);
      if (fretted.length && Math.max(...fretted) - Math.min(...fretted) > 3) return;
      // Playability: four fingers, or a barre on the lowest fret plus up to three fingers.
      const minF = fretted.length ? Math.min(...fretted) : 0;
      if (fr.includes(0) && fretted.some((f) => f > 3)) return; // open strings only in open position
      let fingers = fretted.length;
      if (fingers > 4) {
        const barreFrom = fr.indexOf(minF);
        if (fr.some((f, i) => i > barreFrom && f === 0)) return; // a barre would cover an open string
        fingers = fretted.filter((f) => f !== minF).length + 1;
        if (fingers > 4) return;
      }
      const key = fr.join(',');
      if (seen.has(key)) return;
      seen.add(key);
      // Score: fuller chords, compact hand, low position, open strings when available.
      const span = fretted.length ? Math.max(...fretted) - minF : 0;
      const score =
        sounding.length * 5 +
        have.size * 6 -
        span * 3 -
        minF * 1.5 -
        fretted.length +
        fr.filter((f) => f === 0).length * 2 -
        (fingers === 4 ? 3 : 0);
      results.push({ frets: fr, notes, position: fretted.length ? minF : 0, score });
    };
    recurse(0);
  }
  results.sort((a, b) => b.score - a.score);
  return results.slice(0, limit).map(({ frets, notes, position }) => ({ frets, notes, position }));
}

/** Short text form of a shape, low → high, e.g. "x32010". */
export function shapeText(frets) {
  return frets.map((f) => (f === null ? 'x' : f > 9 ? `(${f})` : String(f))).join('');
}
