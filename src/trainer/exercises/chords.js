// Chord quality: hear a chord, name its type.
import * as audio from '../../audio/engine.js';
import { chord, CHORDS } from '../../theory/chords.js';
import { pcName } from '../../theory/notes.js';
import { settings } from '../../store.js';
import { voiceChord } from '../playback.js';

const L = (name, items, desc, variety = 0) => ({ name, items, desc, variety });

export default {
  id: 'chords',
  title: 'Chord quality',
  levels: [
    L('Major or minor', ['maj', 'min'], 'The first big split: bright vs dark'),
    L('Add dim and aug', ['maj', 'min', 'dim', 'aug'], 'All four triads'),
    L('Sus chords', ['maj', 'min', 'sus2', 'sus4'], 'No third: open and unresolved'),
    L('Seventh chords', ['maj7', '7', 'm7'], 'The three most common 7ths'),
    L('All the 7ths', ['maj7', '7', 'm7', 'm7b5', 'dim7'], 'Add half-diminished and diminished', 1),
    L('Colour chords', ['6', 'm6', 'maj7', 'mMaj7', 'add9', '9'], '6ths, add9 and 9ths', 1),
    L('Everything', ['maj', 'min', 'dim', 'aug', 'sus2', 'sus4', 'maj7', '7', 'm7', 'm7b5', 'dim7', '6', 'm6'], 'Mixed voicings and inversions on piano', 2),
  ],

  custom: {
    items: CHORDS.map((c) => c.id),
    label: (id) => chord(id).symbol || 'maj',
    defaults: ['maj', 'min', '7'],
  },

  choices(level) {
    return this.levels[level].items.map((id) => ({ id, label: chord(id).name, sub: chord(id).symbol }));
  },

  makeQuestion(item, { level, inst, rng = Math.random }) {
    const lv = this.levels[level];
    const rootPc = Math.floor(rng() * 12);
    const notes = voiceChord(rootPc, item, inst, { variety: lv.variety, rng, center: 55 + Math.floor(rng() * 10) });
    const flats = settings().flats;
    const name = (id) => `${pcName(rootPc, { flats })}${chord(id).symbol}`;
    const playAs = (id, when) => {
      const n = id === item ? notes : voiceChord(rootPc, id, inst, { center: 60 });
      return audio.chord(n, { inst, when, dur: 2 });
    };
    return {
      parts: [{ answer: item, item }],
      inst,
      prompt: 'What kind of chord is this?',
      play: (when) => playAs(item, when),
      extras: [
        { label: 'Broken', play: () => audio.sequence(notes.map((n) => ({ notes: n, dur: 0.42, gap: 0.03 })), { inst }) },
        { label: 'Root', play: () => audio.note(notes[0], { inst, dur: 1.2 }) },
      ],
      describe: () => `${chord(item).name} · ${name(item)}`,
      hint: () => HINTS[item] || null,
      playChoice: (id) => playAs(id),
      show: { notes, chord: { rootPc, quality: item } },
    };
  },
};

const HINTS = {
  maj: 'Bright, stable, resolved.',
  min: 'Darker, sadder — the third is a half step lower.',
  dim: 'Tense and unstable, like it wants to move.',
  aug: 'Dreamy and unresolved — every note is a major 3rd apart.',
  sus2: 'Open and airy — a 2nd instead of the 3rd.',
  sus4: 'Hanging, wants to fall back to major.',
  maj7: 'Lush and soft — the 7th is a half step under the octave.',
  7: 'Bluesy, pulls strongly toward a new chord (the V7 sound).',
  m7: 'Mellow minor — smooth, jazzy, relaxed.',
  m7b5: 'Dark and searching — minor with a flattened 5th.',
  dim7: 'Spooky, symmetrical, very tense.',
  mMaj7: 'Mysterious, cinematic — minor with a major 7th.',
  6: 'Sweet and vintage — major with a 6th on top.',
  m6: 'Bittersweet minor, a bit noir.',
  add9: 'Shimmering major with a 9th, no 7th.',
  9: 'Dominant 7th plus a 9th — funky.',
  5: 'Just root and fifth — neither major nor minor.',
};
