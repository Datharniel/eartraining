// Melodic dictation: hear the key and a short phrase starting on 1, then name each following note.
import * as audio from '../../audio/engine.js';
import { pcName, noteName, pitchClass, prefersFlats } from '../../theory/notes.js';
import { SOLFEGE } from '../../theory/keys.js';
import { settings } from '../../store.js';
import { pickItem } from '../srs.js';
import { playCadence, voiceChord } from '../playback.js';
import { DEGREES } from './degrees.js';

const DEG = Object.fromEntries(DEGREES.map((d) => [d.id, d]));
const MAJOR = ['1', '2', '3', '4', '5', '6', '7'];
const MINOR = ['1', '2', 'b3', '4', '5', 'b6', 'b7'];

const L = (name, items, length, maxLeap, desc, mode = 'major') => ({ name, items, length, maxLeap, desc, mode });

export default {
  id: 'melody',
  title: 'Melodic dictation',
  levels: [
    L('First three notes', ['1', '2', '3'], 3, 2, 'Short tunes using 1, 2 and 3'),
    L('Up to 5', ['1', '2', '3', '4', '5'], 4, 2, 'Four notes within 1–5'),
    L('Whole scale', MAJOR, 4, 2, 'Four notes, the full major scale'),
    L('With leaps', MAJOR, 5, 4, 'Five notes, bigger jumps'),
    L('Minor melodies', MINOR, 4, 2, 'Four notes in a minor key', 'minor'),
  ],

  choices(level) {
    const sol = settings().solfege;
    return this.levels[level].items.map((id) => ({ id, label: DEG[id].label, sub: sol ? SOLFEGE[DEG[id].semis] : '' }));
  },

  pickItem(level, weights, last, rng) {
    return pickItem(this.levels[level].items.filter((i) => i !== '1'), weights, last, rng);
  },

  makeQuestion(focus, { level, inst, rng = Math.random }) {
    const lv = this.levels[level];
    const scale = lv.items; // scale-step indices map onto these degree ids
    const idx = (id) => scale.indexOf(id);
    // Random walk over scale steps (staying within the level's notes), starting on 1, including the focus note.
    let melody;
    for (let attempt = 0; attempt < 200; attempt++) {
      const steps = [0];
      for (let i = 1; i < lv.length; i++) {
        const prev = steps[i - 1];
        const options = [];
        for (let d = -lv.maxLeap; d <= lv.maxLeap; d++) {
          const n = prev + d;
          if (d !== 0 && n >= 0 && n < scale.length) options.push(n);
        }
        steps.push(options[Math.floor(rng() * options.length)]);
      }
      if (steps.includes(idx(focus)) || attempt === 199) {
        melody = steps;
        break;
      }
    }
    const ids = melody.map((s) => scale[s]);

    const tonicPc = Math.floor(rng() * 12);
    const [lo, hi] = audio.INSTRUMENTS[inst].range;
    let tonic = lo + 7 + pitchClass(tonicPc - (lo + 7));
    if (tonic + 12 > hi) tonic -= 12;
    const notes = ids.map((id) => tonic + DEG[id].semis);
    const flats = settings().flats || prefersFlats(tonicPc, lv.mode);
    const tonicChord = () => voiceChord(tonicPc, lv.mode === 'minor' ? 'min' : 'maj', inst, { center: 58 });

    let first = true;
    const playMelody = (when, tempo = 1) =>
      audio.sequence(notes.map((n, i) => ({ notes: n, dur: (i === notes.length - 1 ? 1.2 : 0.55) / tempo, gap: 0.04 })), { inst, when });
    const playWithKey = (when) => {
      let t = when ?? audio.now() + 0.05;
      t = first ? playCadence(tonicPc, lv.mode, inst, { when: t }) : audio.chord(tonicChord(), { inst, when: t, dur: 1, vel: 0.5 }) + 0.3;
      first = false;
      return playMelody(t);
    };

    return {
      parts: ids.slice(1).map((id) => ({ answer: id, item: id })),
      inst,
      context: `Key of ${pcName(tonicPc, { flats })} ${lv.mode} · starts on 1`,
      prompt: ids.length === 3 ? 'After the 1, name the next two notes' : `After the 1, name the next ${ids.length - 1} notes in order`,
      play: playWithKey,
      extras: [
        { label: 'Melody only', play: () => playMelody() },
        { label: 'Slower', play: () => playMelody(undefined, 0.6) },
        { label: 'Cadence', play: () => playCadence(tonicPc, lv.mode, inst) },
      ],
      partLabel: (_, id) => DEG[id]?.label ?? id,
      describe: () => `${ids.map((id) => DEG[id].label).join(' – ')}  (${notes.map((n) => noteName(n, { flats, withOctave: false })).join(' ')})`,
      show: { notes, labels: ids.map((id) => DEG[id].label), tonic },
      reference: [tonic],
      instrumentPrompt: 'Tonic is marked. Tap the notes in order (any octave).',
      fromInstrument: (midi) => DEGREES[pitchClass(midi - tonicPc)].id,
    };
  },
};
