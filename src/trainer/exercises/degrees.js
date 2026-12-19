// Scale degrees: hear the key, then name where a note sits in it (functional ear training).
import * as audio from '../../audio/engine.js';
import { pcName, noteName, pitchClass, prefersFlats } from '../../theory/notes.js';
import { SCALES, SOLFEGE } from '../../theory/keys.js';
import { settings } from '../../store.js';
import { playCadence, voiceChord } from '../playback.js';

export const DEGREES = [
  { id: '1', semis: 0, label: '1' },
  { id: 'b2', semis: 1, label: '♭2' },
  { id: '2', semis: 2, label: '2' },
  { id: 'b3', semis: 3, label: '♭3' },
  { id: '3', semis: 4, label: '3' },
  { id: '4', semis: 5, label: '4' },
  { id: '#4', semis: 6, label: '♯4' },
  { id: '5', semis: 7, label: '5' },
  { id: 'b6', semis: 8, label: '♭6' },
  { id: '6', semis: 9, label: '6' },
  { id: 'b7', semis: 10, label: '♭7' },
  { id: '7', semis: 11, label: '7' },
];
const BY_ID = Object.fromEntries(DEGREES.map((d) => [d.id, d]));
const MAJOR = ['1', '2', '3', '4', '5', '6', '7'];
const MINOR = ['1', '2', 'b3', '4', '5', 'b6', 'b7'];

const L = (name, items, mode, desc, opts = {}) => ({ name, items, mode, desc, ...opts });

// The key stays the same for a few questions so you don't hear a full cadence every time.
const KEY_RUN = 4;
let keyState = { tonicPc: null, mode: null, left: 0, inst: null };

export default {
  id: 'degrees',
  title: 'Scale degrees',
  levels: [
    L('Do, Mi, Sol', ['1', '3', '5'], 'major', 'The notes of the tonic chord'),
    L('Lower half', ['1', '2', '3', '4', '5'], 'major', 'Steps from 1 up to 5'),
    L('Major scale', MAJOR, 'major', 'All seven notes in a major key'),
    L('Minor key', MINOR, 'minor', 'All seven notes in a natural minor key'),
    L('Two octaves', MAJOR, 'major', 'Major scale, notes above and below the tonic', { wide: true }),
    L('Chromatic', DEGREES.map((d) => d.id), 'major', 'Every note, including the ones outside the key', { wide: true }),
  ],

  custom: {
    items: DEGREES.map((d) => d.id),
    label: (id) => BY_ID[id].label,
    options: { key: 'mode', label: 'Key', values: [['major', 'Major'], ['minor', 'Minor']], default: 'major' },
    defaults: ['1', '3', '5', '6'],
    levelDefaults: { wide: false },
  },

  choices(level) {
    const sol = settings().solfege;
    return this.levels[level].items.map((id) => ({ id, label: BY_ID[id].label, sub: sol ? SOLFEGE[BY_ID[id].semis] : '' }));
  },

  makeQuestion(item, { level, inst, rng = Math.random }) {
    const lv = this.levels[level];
    const mode = lv.mode;
    const newKey = keyState.left <= 0 || keyState.mode !== mode || keyState.inst !== inst;
    if (newKey) keyState = { tonicPc: Math.floor(rng() * 12), mode, left: KEY_RUN, inst };
    keyState.left--;
    const { tonicPc } = keyState;

    const [lo, hi] = audio.INSTRUMENTS[inst].range;
    // Tonic in the lower-middle of the range, so notes above (and below, when wide) fit.
    let tonic = lo + 7 + pitchClass(tonicPc - (lo + 7));
    if (tonic + 12 > hi) tonic -= 12;
    const semis = BY_ID[item].semis;
    let target = tonic + semis;
    if (lv.wide) {
      const opts = [target - 12, target, target + 12].filter((n) => n >= lo && n <= hi);
      target = opts[Math.floor(rng() * opts.length)];
    }

    const flats = settings().flats || prefersFlats(tonicPc, mode);
    const keyName = `${pcName(tonicPc, { flats })} ${mode}`;
    const tonicChord = () => voiceChord(tonicPc, mode === 'minor' ? 'min' : 'maj', inst, { center: 58 });

    const playQuestion = (full, when) => {
      let t = when ?? audio.now() + 0.05;
      if (full) t = playCadence(tonicPc, mode, inst, { when: t });
      else t = audio.chord(tonicChord(), { inst, when: t, dur: 1.1, vel: 0.55 }) + 0.25;
      return audio.note(target, { inst, when: t, dur: 1.6 });
    };
    let first = newKey;

    // Resolution: walk along the scale from the note to the nearest tonic.
    const resolve = () => {
      const steps = (mode === 'minor' ? SCALES.minor : SCALES.major).steps;
      const rel = target - tonic;
      const octBase = tonic + 12 * Math.floor(rel / 12);
      const inOct = rel - 12 * Math.floor(rel / 12);
      const up = inOct >= 7; // 5 and above go up to the next tonic; others fall
      const path = [target];
      if (up) {
        for (const s of [...steps, 12]) if (s > inOct) path.push(octBase + s);
      } else {
        for (const s of [...steps].reverse()) if (s < inOct) path.push(octBase + s);
      }
      return audio.sequence(path.map((n, i) => ({ notes: n, dur: i === path.length - 1 ? 1.2 : 0.38, gap: 0.03 })), { inst });
    };

    return {
      parts: [{ answer: item, item }],
      inst,
      context: `Key of ${keyName}`,
      prompt: newKey ? 'New key. Where does the note sit in it?' : 'Same key. Where does the note sit?',
      play: (when) => {
        const end = playQuestion(first, when);
        first = false;
        return end;
      },
      extras: [
        { label: 'Cadence', play: () => playCadence(tonicPc, mode, inst) },
        { label: 'Just the note', play: () => audio.note(target, { inst, dur: 1.4 }) },
        { label: 'Tonic', play: () => audio.note(tonic, { inst, dur: 1.4 }) },
      ],
      resolve,
      describe: () => {
        const sol = SOLFEGE[semis];
        return `Degree ${BY_ID[item].label} (${sol}) · ${noteName(target, { flats })} in ${keyName}`;
      },
      hint: () => DEGREE_FEEL[item] || null,
      playChoice: (id) => {
        const n = tonic + BY_ID[id].semis + (target - tonic - semis);
        const t = audio.chord(tonicChord(), { inst, dur: 1, vel: 0.5 }) + 0.2;
        return audio.note(n, { inst, when: t, dur: 1.4 });
      },
      show: { notes: [target], tonic },
      reference: [tonic],
      instrumentPrompt: 'Tonic is marked. Tap the note you heard (any octave).',
      fromInstrument: (midi) => DEGREES[pitchClass(midi - tonicPc)].id,
    };
  },
};

const DEGREE_FEEL = {
  1: 'Home. Completely at rest.',
  2: 'Wants to step down to 1.',
  3: 'Stable and sweet — the colour of the major key.',
  4: 'Leans down to 3.',
  5: 'Strong and stable, but not home.',
  6: 'Gentle, a little wistful; tends to fall to 5.',
  7: 'The leading tone — pulls hard up to 1.',
  b2: 'Very tense, dark; falls to 1.',
  b3: 'The minor colour — sad, falls to 2 or 1.',
  '#4': 'Bright and strange (Lydian); pushes up to 5.',
  b6: 'Dark and heavy; falls to 5.',
  b7: 'Bluesy / Mixolydian; falls to 6.',
};
