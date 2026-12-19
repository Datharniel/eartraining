import { h } from '../dom.js';
import { header, instrumentSwitch } from './common.js';
import * as audio from '../../audio/engine.js';
import { settings, onChange } from '../../store.js';
import { voiceChord, playCadence } from '../../trainer/playback.js';
import { scaleNotes } from '../../theory/keys.js';
import { noteName } from '../../theory/notes.js';

export function soundCheckScreen(root) {
  root.append(header('Sound check', { backTo: '' }));
  const main = h('main');
  root.append(main);

  const inst = () => {
    const s = settings().instrument;
    return s === 'mixed' ? 'guitar' : s;
  };

  const tiles = [
    ['Single note', 'A3, then C4', (i) => audio.sequence([{ notes: 57, dur: 0.9 }, { notes: 60, dur: 1.2 }], { inst: i })],
    ['Lowest → highest', 'Range of the instrument', (i) => {
      const [lo, hi] = audio.INSTRUMENTS[i].range;
      return audio.sequence([lo, Math.round((lo + hi) / 2), hi].map((n) => ({ notes: n, dur: 0.9 })), { inst: i });
    }],
    ['Perfect 5th', 'C4 up to G4', (i) => audio.sequence([{ notes: 60, dur: 0.8 }, { notes: 67, dur: 1.2 }], { inst: i })],
    ['Major 3rd together', 'C4 + E4 (harmonic)', (i) => audio.chord([60, 64], { inst: i, strum: 0, dur: 1.6 })],
    ['C major', 'Chord', (i) => audio.chord(voiceChord(0, 'maj', i), { inst: i })],
    ['A minor', 'Chord', (i) => audio.chord(voiceChord(9, 'min', i), { inst: i })],
    ['G7', 'Dominant 7th', (i) => audio.chord(voiceChord(7, '7', i), { inst: i })],
    ['B half-diminished', 'm7♭5', (i) => audio.chord(voiceChord(11, 'm7b5', i), { inst: i })],
    ['Cadence in C', 'I – IV – V – I', (i) => playCadence(0, 'major', i)],
    ['Cadence in A minor', 'i – iv – V – i', (i) => playCadence(9, 'minor', i)],
    ['C major scale', 'Up one octave', (i) => audio.sequence(scaleNotes(i === 'guitar' ? 48 : 60).map((n) => ({ notes: n, dur: 0.32, gap: 0.02 })), { inst: i })],
    ['Right / wrong sounds', 'Answer feedback', () => {
      audio.feedback('correct');
      setTimeout(() => audio.feedback('wrong'), 700);
    }],
  ];

  main.append(h('div.section-title', 'Instrument'), instrumentSwitch({ mixed: false }));
  main.append(h('div.section-title', 'Tap to listen'));
  const grid = h('div.grid2');
  for (const [title, sub, fn] of tiles) {
    const t = h('button.tile', {
      onclick: () => {
        audio.stopAll();
        grid.querySelectorAll('.playing').forEach((x) => x.classList.remove('playing'));
        t.classList.add('playing');
        const end = fn(inst());
        const ms = end ? (end - audio.now()) * 1000 : 1200;
        setTimeout(() => t.classList.remove('playing'), Math.max(300, ms));
      },
    }, h('b', title), h('span', sub));
    grid.append(t);
  }
  main.append(grid);

  main.append(h('div.section-title', 'Compare'));
  main.append(h('button.btn.ghost.wide', {
    onclick: () => {
      audio.stopAll();
      const t = audio.chord(voiceChord(0, 'maj7', 'guitar'), { inst: 'guitar', dur: 1.8 });
      audio.chord(voiceChord(0, 'maj7', 'piano'), { inst: 'piano', when: t + 0.3, dur: 1.8 });
    },
  }, 'Cmaj7 on guitar, then on piano'));

  const info = h('p.foot', '');
  const paint = () => {
    const [lo, hi] = audio.INSTRUMENTS[inst()].range;
    info.textContent = `${audio.INSTRUMENTS[inst()].name} range in exercises: ${noteName(lo)}–${noteName(hi)}. If you hear nothing on iPhone, check the silent switch.`;
  };
  paint();
  main.append(info);
  return onChange(paint);
}
