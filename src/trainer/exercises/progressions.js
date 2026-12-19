// Progressions: hear four chords starting on I, name chords 2–4 by Roman numeral.
import * as audio from '../../audio/engine.js';
import { chordNotes, chord } from '../../theory/chords.js';
import { pcName, pitchClass, prefersFlats } from '../../theory/notes.js';
import { settings } from '../../store.js';
import { pickItem } from '../srs.js';
import { voiceChord } from '../playback.js';

// Chord vocabulary: id → { roman, semis above tonic, quality }
export const NUMERALS = {
  I: { roman: 'I', semis: 0, quality: 'maj' },
  ii: { roman: 'ii', semis: 2, quality: 'min' },
  iii: { roman: 'iii', semis: 4, quality: 'min' },
  IV: { roman: 'IV', semis: 5, quality: 'maj' },
  V: { roman: 'V', semis: 7, quality: 'maj' },
  vi: { roman: 'vi', semis: 9, quality: 'min' },
  vii: { roman: 'vii°', semis: 11, quality: 'dim' },
  // minor keys
  i: { roman: 'i', semis: 0, quality: 'min' },
  iv: { roman: 'iv', semis: 5, quality: 'min' },
  v: { roman: 'v', semis: 7, quality: 'min' },
  bIII: { roman: '♭III', semis: 3, quality: 'maj' },
  bVI: { roman: '♭VI', semis: 8, quality: 'maj' },
  bVII: { roman: '♭VII', semis: 10, quality: 'maj' },
  // sevenths
  Imaj7: { roman: 'Imaj7', semis: 0, quality: 'maj7' },
  ii7: { roman: 'ii7', semis: 2, quality: 'm7' },
  IVmaj7: { roman: 'IVmaj7', semis: 5, quality: 'maj7' },
  V7: { roman: 'V7', semis: 7, quality: '7' },
  vi7: { roman: 'vi7', semis: 9, quality: 'm7' },
};

const L = (name, tonic, items, desc, mode = 'major') => ({ name, tonic, items, desc, mode });

export default {
  id: 'progressions',
  title: 'Progressions',
  levels: [
    L('I, IV and V', 'I', ['I', 'IV', 'V'], 'The three primary chords'),
    L('Add vi', 'I', ['I', 'IV', 'V', 'vi'], 'The pop-song four'),
    L('Add ii', 'I', ['I', 'ii', 'IV', 'V', 'vi'], 'ii–V–I territory'),
    L('All major-key chords', 'I', ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii'], 'Every diatonic triad'),
    L('Minor keys', 'i', ['i', 'iv', 'v', 'V', 'bVI', 'bVII', 'bIII'], 'Natural minor plus the major V', 'minor'),
    L('Seventh chords', 'Imaj7', ['Imaj7', 'ii7', 'IVmaj7', 'V7', 'vi7'], 'Jazz-flavoured diatonic 7ths'),
  ],

  custom: {
    items: ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii'],
    label: (id) => NUMERALS[id].roman,
    defaults: ['I', 'IV', 'V', 'vi'],
    levelDefaults: { tonic: 'I', mode: 'major' },
  },

  choices(level) {
    return this.levels[level].items.map((id) => ({ id, label: NUMERALS[id].roman }));
  },

  // Pick the chord to focus on; the progression is built around it.
  pickItem(level, weights, last, rng) {
    const items = this.levels[level].items.filter((i) => i !== this.levels[level].tonic);
    return pickItem(items.length ? items : this.levels[level].items, weights, last, rng);
  },

  makeQuestion(focus, { level, inst, rng = Math.random }) {
    const lv = this.levels[level];
    const pool = lv.items;
    // Chords 2–4: random, no immediate repeats, include the focus chord somewhere.
    const seq = [lv.tonic];
    const focusAt = 1 + Math.floor(rng() * 3);
    for (let i = 1; i < 4; i++) {
      if (i === focusAt) {
        seq.push(focus);
        continue;
      }
      let c;
      let guard = 0;
      do c = pool[Math.floor(rng() * pool.length)];
      while ((c === seq[i - 1] || (i + 1 === focusAt && c === focus)) && guard++ < 20);
      seq.push(c);
    }
    const tonicPc = Math.floor(rng() * 12);
    const flats = settings().flats || prefersFlats(tonicPc, lv.mode);
    const chords = seq.map((id) => ({ id, rootPc: pitchClass(tonicPc + NUMERALS[id].semis), quality: NUMERALS[id].quality }));
    const voiced = voiceLead(chords, inst, rng);
    const name = (c) => `${pcName(c.rootPc, { flats })}${chord(c.quality).symbol}`;

    const playAll = (when, tempo = 1) =>
      audio.sequence(voiced.map((notes, i) => ({ notes, dur: (i === 3 ? 1.6 : 0.95) / tempo, gap: 0.05 })), { inst, when, vel: 0.65 });

    return {
      parts: seq.slice(1).map((id) => ({ answer: id, item: id })),
      inst,
      context: `Key of ${pcName(tonicPc, { flats })} ${lv.mode} · starts on ${NUMERALS[lv.tonic].roman}`,
      prompt: 'Name chords 2, 3 and 4 in order',
      play: (when) => playAll(when),
      extras: [
        { label: 'Slower', play: () => playAll(undefined, 0.6) },
        { label: 'Bass line', play: () => audio.sequence(chords.map((c, i) => ({ notes: voiced[i][0], dur: 0.8 })), { inst }) },
      ],
      partLabel: (_, id) => NUMERALS[id]?.roman ?? id,
      describe: () => `${seq.map((id) => NUMERALS[id].roman).join(' – ')}  (${chords.map(name).join(' – ')})`,
      hint: () => 'Tip: follow the bass. I and vi feel like home; V wants to go back to I.',
    };
  },
};

/** Voice the chords with smooth voice leading on piano; real shapes on guitar. */
function voiceLead(chords, inst, rng) {
  if (inst === 'guitar') return chords.map((c) => voiceChord(c.rootPc, c.quality, inst, { rng }));
  const out = [];
  let prev = null;
  for (const c of chords) {
    const tones = chord(c.quality).formula.length;
    let best = null;
    let bestCost = Infinity;
    for (let inv = 0; inv < tones; inv++) {
      for (const base of [48, 60]) {
        const root = base + pitchClass(c.rootPc - base);
        const v = chordNotes(root, c.quality, inv);
        if (v[0] < 52 || v[v.length - 1] > 79) continue;
        const cost = prev ? v.reduce((a, n, i) => a + Math.abs(n - (prev[i] ?? prev[prev.length - 1])), 0) : Math.abs(v[0] - 60);
        if (cost < bestCost) {
          bestCost = cost;
          best = v;
        }
      }
    }
    // Left hand plays the root an octave or two below.
    const bass = 36 + pitchClass(c.rootPc - 36);
    out.push([bass, ...best]);
    prev = best;
  }
  void rng;
  return out;
}
