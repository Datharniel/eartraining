// Inversions: which chord tone is in the bass?
import * as audio from '../../audio/engine.js';
import { chord, chordNotes, guitarShape } from '../../theory/chords.js';
import { pcName, pitchClass } from '../../theory/notes.js';
import { settings } from '../../store.js';

const INV = {
  root: { label: 'Root position', short: 'Root', n: 0 },
  first: { label: '1st inversion', short: '1st', n: 1 },
  second: { label: '2nd inversion', short: '2nd', n: 2 },
  third: { label: '3rd inversion', short: '3rd', n: 3 },
};
const L = (name, qualities, items, desc) => ({ name, qualities, items, desc });

export default {
  id: 'inversions',
  title: 'Inversions',
  levels: [
    L('Major: root or 1st', ['maj'], ['root', 'first'], 'Is the root or the 3rd in the bass?'),
    L('Major triads', ['maj'], ['root', 'first', 'second'], 'All three positions'),
    L('Minor triads', ['min'], ['root', 'first', 'second'], 'All three positions'),
    L('Major and minor', ['maj', 'min'], ['root', 'first', 'second'], 'Any triad'),
    L('Seventh chords', ['7', 'maj7', 'm7'], ['root', 'first', 'second', 'third'], 'Root, 3rd, 5th or 7th in the bass'),
  ],

  choices(level) {
    return this.levels[level].items.map((id) => ({ id, label: INV[id].short, sub: INV[id].label.replace(INV[id].short, '').trim() || 'position' }));
  },

  makeQuestion(item, { level, inst, rng = Math.random }) {
    const lv = this.levels[level];
    const quality = lv.qualities[Math.floor(rng() * lv.qualities.length)];
    const rootPc = Math.floor(rng() * 12);
    const inv = INV[item].n;
    const formula = chord(quality).formula;
    const bassPc = pitchClass(rootPc + formula[inv]);
    let notes = null;
    if (inst === 'guitar') {
      const shape = guitarShape(rootPc, quality, { bass: bassPc });
      notes = shape?.notes ?? null;
    }
    if (!notes) {
      const base = (inst === 'guitar' ? 48 : 55) + pitchClass(rootPc - (inst === 'guitar' ? 48 : 55));
      notes = chordNotes(base, quality, inv);
      while (notes[0] > (inst === 'guitar' ? 55 : 62)) notes = notes.map((n) => n - 12);
    }
    const flats = settings().flats;
    const name = `${pcName(rootPc, { flats })}${chord(quality).symbol}`;
    return {
      parts: [{ answer: item, item }],
      inst,
      prompt: 'Which note is in the bass?',
      context: chord(quality).name,
      play: (when) => audio.chord(notes, { inst, when, dur: 2 }),
      extras: [
        { label: 'Bass note', play: () => audio.note(notes[0], { inst, dur: 1.2 }) },
        { label: 'Broken', play: () => audio.sequence(notes.map((n) => ({ notes: n, dur: 0.4 })), { inst }) },
      ],
      describe: () => `${INV[item].label} · ${name}${inv ? '/' + pcName(bassPc, { flats }) : ''}`,
      hint: () => (inv === 0 ? 'Root in the bass: solid and grounded.' : inv === 1 ? '3rd in the bass: lighter, wants to move.' : inv === 2 ? '5th in the bass: floating, a passing sound.' : '7th in the bass: strong pull downward.'),
      playChoice: (id) => {
        const n = chordNotes(48 + pitchClass(rootPc - 48), quality, INV[id].n);
        return audio.chord(n, { inst, dur: 2 });
      },
      show: { notes, chord: { rootPc, quality } },
    };
  },
};
