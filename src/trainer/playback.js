// Musical playback helpers shared by the sound check and the exercises.
// Everything follows the chosen instrument: guitar uses real chord shapes, piano uses piano voicings.
import * as audio from '../audio/engine.js';
import { guitarShape, guitarShapes, pianoVoicing, chordNotes } from '../theory/chords.js';
import { cadence } from '../theory/keys.js';
import { pitchClass } from '../theory/notes.js';
import { settings } from '../store.js';

/** Which instrument plays the next question ('mixed' alternates at random). */
export function pickInstrument(rng = Math.random) {
  const s = settings().instrument;
  if (s === 'mixed') return rng() < 0.5 ? 'guitar' : 'piano';
  return s;
}

/** MIDI notes for a chord on the given instrument. */
export function voiceChord(rootPc, quality, inst, { variety = 0, rng = Math.random, center } = {}) {
  if (inst === 'guitar') {
    const shapes = guitarShapes(rootPc, quality, { limit: variety ? 4 : 1 });
    if (shapes.length) return shapes[Math.floor(rng() * Math.min(shapes.length, 1 + variety))].notes;
    // Unusual chords with no comfortable shape: close voicing in the guitar register.
    return chordNotes(48 + pitchClass(rootPc - 48), quality);
  }
  const styles = variety ? ['close', 'close', 'open', 'twoHand'] : ['close'];
  const style = styles[Math.floor(rng() * styles.length)];
  return pianoVoicing(rootPc, quality, { style, center: center ?? 60 });
}

/** Play I–IV–V–I (or i–iv–V–i) on the instrument. Returns the end time. */
export function playCadence(tonicPc, mode, inst, { when, tempo = 1 } = {}) {
  const chords = cadence(tonicPc, mode);
  let t = when ?? audio.now() + 0.05;
  const dur = 0.75 / tempo;
  chords.forEach((c, i) => {
    const notes = voiceChord(c.rootPc, c.quality, inst, { center: 60 });
    audio.chord(notes, { when: t, dur: i === chords.length - 1 ? dur * 1.6 : dur, inst, vel: 0.6 });
    t += i === chords.length - 1 ? dur * 1.6 : dur;
  });
  return t + 0.15;
}

export { guitarShape };
