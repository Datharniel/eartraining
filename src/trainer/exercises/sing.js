// Sing or play it: hear a reference, then produce the target pitch (graded by the microphone).
import * as audio from '../../audio/engine.js';
import { interval } from '../../theory/intervals.js';
import { noteName, pitchClass, prefersFlats, pcName } from '../../theory/notes.js';
import { settings } from '../../store.js';
import { playCadence } from '../playback.js';
import { DEGREES } from './degrees.js';

const DEG = Object.fromEntries(DEGREES.map((d) => [d.id, d]));
const L = (name, kind, items, desc) => ({ name, kind, items, desc });

export default {
  id: 'sing',
  title: 'Sing or play it',
  screen: 'mic',
  levels: [
    L('Match the note', 'interval', ['P1'], 'Sing or play back the note you hear'),
    L('Up a 5th, 4th or octave', 'interval', ['P4', 'P5', 'P8'], 'From the note you hear'),
    L('Up a 3rd', 'interval', ['m3', 'M3', 'P5'], 'Major and minor thirds, and the 5th'),
    L('Steps', 'interval', ['m2', 'M2', 'm3', 'M3'], 'Half and whole steps up'),
    L('All intervals up', 'interval', ['m2', 'M2', 'm3', 'M3', 'P4', 'TT', 'P5', 'm6', 'M6', 'm7', 'M7', 'P8'], 'Any interval above the note'),
    L('Scale degrees', 'degree', ['1', '2', '3', '4', '5', '6', '7'], 'Hear the key, then sing the degree'),
  ],

  /** Toleration window: within this many cents of the target pitch class, held for HOLD_MS. */
  tolerance: 40,
  holdMs: 450,

  makeQuestion(item, { level, inst, rng = Math.random }) {
    const lv = this.levels[level];
    const [lo, hi] = audio.INSTRUMENTS[inst].range;
    const flats = settings().flats;
    if (lv.kind === 'interval') {
      const semis = interval(item).semis;
      const ref = lo + 5 + Math.floor(rng() * Math.max(1, hi - lo - 10 - semis));
      const target = ref + semis;
      return {
        parts: [{ answer: item, item }],
        inst,
        targetPc: pitchClass(target),
        target,
        prompt: item === 'P1' ? 'Sing or play this note' : `Sing or play a ${interval(item).name.toLowerCase()} above this note`,
        big: item === 'P1' ? 'Match it' : `${interval(item).short} up`,
        play: (when) => audio.note(ref, { inst, when, dur: 1.6 }),
        playTarget: () => audio.sequence([{ notes: ref, dur: 0.8 }, { notes: target, dur: 1.4 }], { inst }),
        describe: () => `${interval(item).name} above ${noteName(ref, { flats })} is ${noteName(target, { flats })}`,
        show: { notes: item === 'P1' ? [ref] : [ref, target] },
      };
    }
    const tonicPc = Math.floor(rng() * 12);
    let tonic = lo + 7 + pitchClass(tonicPc - (lo + 7));
    if (tonic + 12 > hi) tonic -= 12;
    const target = tonic + DEG[item].semis;
    const fl = flats || prefersFlats(tonicPc);
    return {
      parts: [{ answer: item, item }],
      inst,
      targetPc: pitchClass(target),
      target,
      context: `Key of ${pcName(tonicPc, { flats: fl })} major`,
      prompt: `Sing or play scale degree ${DEG[item].label}`,
      big: DEG[item].label,
      play: (when) => playCadence(tonicPc, 'major', inst, { when }),
      playTarget: () => audio.sequence([{ notes: tonic, dur: 0.8 }, { notes: target, dur: 1.4 }], { inst }),
      describe: () => `Degree ${DEG[item].label} in ${pcName(tonicPc, { flats: fl })} major is ${noteName(target, { flats: fl, withOctave: false })}`,
      show: { notes: [target], tonic },
    };
  },
};
