// Note names, MIDI numbers and frequencies. Pure functions, no DOM.

export const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

const LETTER_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Pitch class 0–11 of a MIDI note (works for negatives too). */
export function pitchClass(midi) {
  return ((midi % 12) + 12) % 12;
}

/** Octave number in scientific pitch notation (MIDI 60 = C4). */
export function octave(midi) {
  return Math.floor(midi / 12) - 1;
}

/** Name of a pitch class, e.g. 1 → "C#" or "Db". */
export function pcName(pc, { flats = false } = {}) {
  return (flats ? FLAT_NAMES : SHARP_NAMES)[pitchClass(pc)];
}

/** Name of a MIDI note, e.g. 61 → "C#4". */
export function noteName(midi, { flats = false, withOctave = true } = {}) {
  const name = pcName(midi, { flats });
  return withOctave ? name + octave(midi) : name;
}

/**
 * Parse "C4", "Eb3", "F#", "bb2" (case-insensitive letter). Returns a MIDI number.
 * Without an octave, octave 4 is assumed.
 */
export function parseNote(str) {
  const m = /^\s*([A-Ga-g])([#b♯♭]*)(-?\d+)?\s*$/.exec(str);
  if (!m) throw new Error(`Not a note: "${str}"`);
  const letter = m[1].toUpperCase();
  let pc = LETTER_PC[letter];
  for (const acc of m[2]) pc += acc === '#' || acc === '♯' ? 1 : -1;
  const oct = m[3] === undefined ? 4 : parseInt(m[3], 10);
  return (oct + 1) * 12 + pc;
}

/** Parse a pitch class name like "F#" → 6. */
export function parsePc(str) {
  return pitchClass(parseNote(str));
}

/** Equal-temperament frequency in Hz (A4 = 440 by default). */
export function midiToFreq(midi, a4 = 440) {
  return a4 * Math.pow(2, (midi - 69) / 12);
}

/** Nearest MIDI number (fractional) for a frequency. */
export function freqToMidi(freq, a4 = 440) {
  return 69 + 12 * Math.log2(freq / a4);
}

/** Difference in cents between two frequencies. */
export function cents(f, ref) {
  return 1200 * Math.log2(f / ref);
}

/** Keys where flats read better than sharps (by tonic pitch class). */
const FLAT_MAJOR_KEYS = new Set([5, 10, 3, 8, 1, 6]); // F Bb Eb Ab Db Gb
const FLAT_MINOR_KEYS = new Set([2, 7, 0, 5, 10, 3]); // Dm Gm Cm Fm Bbm Ebm

export function prefersFlats(tonicPc, mode = 'major') {
  const pc = pitchClass(tonicPc);
  return mode === 'minor' ? FLAT_MINOR_KEYS.has(pc) : FLAT_MAJOR_KEYS.has(pc);
}
