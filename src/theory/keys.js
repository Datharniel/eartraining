// Scales, keys, diatonic chords and Roman numerals.
import { pitchClass } from './notes.js';

export const SCALES = {
  major: { name: 'Major', steps: [0, 2, 4, 5, 7, 9, 11] },
  minor: { name: 'Natural minor', steps: [0, 2, 3, 5, 7, 8, 10] },
  harmonicMinor: { name: 'Harmonic minor', steps: [0, 2, 3, 5, 7, 8, 11] },
  melodicMinor: { name: 'Melodic minor', steps: [0, 2, 3, 5, 7, 9, 11] },
  dorian: { name: 'Dorian', steps: [0, 2, 3, 5, 7, 9, 10] },
  phrygian: { name: 'Phrygian', steps: [0, 1, 3, 5, 7, 8, 10] },
  lydian: { name: 'Lydian', steps: [0, 2, 4, 6, 7, 9, 11] },
  mixolydian: { name: 'Mixolydian', steps: [0, 2, 4, 5, 7, 9, 10] },
  locrian: { name: 'Locrian', steps: [0, 1, 3, 5, 6, 8, 10] },
  majorPentatonic: { name: 'Major pentatonic', steps: [0, 2, 4, 7, 9] },
  minorPentatonic: { name: 'Minor pentatonic', steps: [0, 3, 5, 7, 10] },
  blues: { name: 'Blues', steps: [0, 3, 5, 6, 7, 10] },
  chromatic: { name: 'Chromatic', steps: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
};

/** MIDI notes of a scale starting at tonicMidi, optionally over several octaves (plus the top tonic). */
export function scaleNotes(tonicMidi, scaleId = 'major', octaves = 1) {
  const steps = SCALES[scaleId]?.steps;
  if (!steps) throw new Error(`Unknown scale: ${scaleId}`);
  const out = [];
  for (let o = 0; o < octaves; o++) for (const s of steps) out.push(tonicMidi + 12 * o + s);
  out.push(tonicMidi + 12 * octaves);
  return out;
}

// Scale-degree labels relative to the tonic, by semitone (major-key spelling).
export const DEGREE_LABELS = ['1', '♭2', '2', '♭3', '3', '4', '♯4', '5', '♭6', '6', '♭7', '7'];
// Movable-do solfège (do-based minor).
export const SOLFEGE = ['Do', 'Ra', 'Re', 'Me', 'Mi', 'Fa', 'Fi', 'Sol', 'Le', 'La', 'Te', 'Ti'];

/** Degree label (e.g. "♭3") for a note in the key of tonicPc. */
export function degreeOf(midi, tonicPc) {
  return DEGREE_LABELS[pitchClass(midi - tonicPc)];
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

/** Triad quality from three stacked pitch classes. */
function triadQuality(root, third, fifth) {
  const t = pitchClass(third - root);
  const f = pitchClass(fifth - root);
  if (t === 4 && f === 7) return 'maj';
  if (t === 3 && f === 7) return 'min';
  if (t === 3 && f === 6) return 'dim';
  if (t === 4 && f === 8) return 'aug';
  return 'other';
}

function seventhQuality(root, third, fifth, seventh) {
  const tri = triadQuality(root, third, fifth);
  const s = pitchClass(seventh - root);
  if (tri === 'maj' && s === 11) return 'maj7';
  if (tri === 'maj' && s === 10) return '7';
  if (tri === 'min' && s === 10) return 'm7';
  if (tri === 'min' && s === 11) return 'mMaj7';
  if (tri === 'dim' && s === 10) return 'm7b5';
  if (tri === 'dim' && s === 9) return 'dim7';
  if (tri === 'aug' && s === 11) return 'augMaj7';
  return 'other';
}

/** Roman numeral text for a degree index (0–6) and chord quality id. */
export function romanNumeral(degreeIndex, quality, { flat = false } = {}) {
  let r = ROMAN[degreeIndex];
  const lower = ['min', 'dim', 'm7', 'm7b5', 'dim7', 'mMaj7'].includes(quality);
  if (lower) r = r.toLowerCase();
  const suffix = { dim: '°', aug: '+', maj7: 'maj7', 7: '7', m7: '7', m7b5: 'ø7', dim7: '°7', mMaj7: '(maj7)', augMaj7: '+maj7' }[quality] || '';
  return (flat ? '♭' : '') + r + suffix;
}

/**
 * Diatonic chords of a key. mode: 'major' | 'minor' | 'harmonicMinor'.
 * Returns [{ degree: 0..6, roman, rootPc, quality }].
 */
export function diatonicChords(tonicPc, mode = 'major', { sevenths = false } = {}) {
  const steps = SCALES[mode].steps;
  const pcs = steps.map((s) => pitchClass(tonicPc + s));
  return pcs.map((root, i) => {
    const third = pcs[(i + 2) % 7];
    const fifth = pcs[(i + 4) % 7];
    const quality = sevenths ? seventhQuality(root, third, fifth, pcs[(i + 6) % 7]) : triadQuality(root, third, fifth);
    const flat = mode !== 'major' && [2, 5, 6].includes(i) && SCALES.major.steps[i] !== steps[i];
    return { degree: i, roman: romanNumeral(i, quality, { flat }), rootPc: root, quality };
  });
}

/**
 * Chords of the cadence used to establish a key: I–IV–V–I (major) or i–iv–V–i (minor, harmonic V).
 * Returns [{ rootPc, quality }].
 */
export function cadence(tonicPc, mode = 'major') {
  const t = pitchClass(tonicPc);
  if (mode === 'major') {
    return [
      { rootPc: t, quality: 'maj' },
      { rootPc: pitchClass(t + 5), quality: 'maj' },
      { rootPc: pitchClass(t + 7), quality: 'maj' },
      { rootPc: t, quality: 'maj' },
    ];
  }
  return [
    { rootPc: t, quality: 'min' },
    { rootPc: pitchClass(t + 5), quality: 'min' },
    { rootPc: pitchClass(t + 7), quality: 'maj' },
    { rootPc: t, quality: 'min' },
  ];
}
