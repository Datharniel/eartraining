// Intervals: two notes, name the distance.
import * as audio from '../../audio/engine.js';
import { interval, intervalFromSemis, SONG_HINTS } from '../../theory/intervals.js';
import { tuneFor, tuneSteps } from '../../theory/tunes.js';
import { noteName } from '../../theory/notes.js';
import { settings } from '../../store.js';

const L = (name, items, dir, desc) => ({ name, items, dir, desc });

export default {
  id: 'intervals',
  title: 'Intervals',
  levels: [
    L('Open sounds', ['P4', 'P5', 'P8'], 'up', '4th, 5th and octave, going up'),
    L('Add thirds', ['m3', 'M3', 'P4', 'P5', 'P8'], 'up', 'Major and minor 3rds join in'),
    L('Add seconds', ['m2', 'M2', 'm3', 'M3', 'P4', 'P5', 'P8'], 'up', 'Steps: half and whole'),
    L('Add sixths', ['m2', 'M2', 'm3', 'M3', 'P4', 'P5', 'm6', 'M6', 'P8'], 'up', 'Major and minor 6ths'),
    L('All intervals up', ['m2', 'M2', 'm3', 'M3', 'P4', 'TT', 'P5', 'm6', 'M6', 'm7', 'M7', 'P8'], 'up', 'Sevenths and the tritone'),
    L('Going down', ['m2', 'M2', 'm3', 'M3', 'P4', 'TT', 'P5', 'm6', 'M6', 'm7', 'M7', 'P8'], 'down', 'Every interval, descending'),
    L('Together', ['m2', 'M2', 'm3', 'M3', 'P4', 'TT', 'P5', 'm6', 'M6', 'm7', 'M7', 'P8'], 'harmonic', 'Both notes at once'),
    L('Anything goes', ['m2', 'M2', 'm3', 'M3', 'P4', 'TT', 'P5', 'm6', 'M6', 'm7', 'M7', 'P8'], 'mixed', 'Up, down or together'),
  ],

  // Custom practice: any intervals, any direction.
  custom: {
    items: ['m2', 'M2', 'm3', 'M3', 'P4', 'TT', 'P5', 'm6', 'M6', 'm7', 'M7', 'P8'],
    label: (id) => id,
    options: { key: 'dir', label: 'Direction', values: [['up', 'Up'], ['down', 'Down'], ['harmonic', 'Together'], ['mixed', 'Mixed']], default: 'up' },
    defaults: ['m3', 'M3', 'P4', 'P5'],
  },

  choices(level) {
    return this.levels[level].items.map((id) => ({ id, label: id, sub: interval(id).name }));
  },

  /** Build a question for `item` (an interval id). */
  makeQuestion(item, { level, inst, rng = Math.random }) {
    const lv = this.levels[level];
    const dir = lv.dir === 'mixed' ? ['up', 'down', 'harmonic'][Math.floor(rng() * 3)] : lv.dir;
    const semis = interval(item).semis;
    const [lo, hi] = audio.INSTRUMENTS[inst].range;
    const bottom = lo + Math.floor(rng() * (hi - lo - semis + 1));
    const top = bottom + semis;
    const [first, second] = dir === 'down' ? [top, bottom] : [bottom, top];
    const flats = settings().flats;
    const songDir = dir === 'down' ? 'down' : 'up';
    const song = SONG_HINTS[item]?.[songDir];
    const tune = tuneFor(item, songDir);
    const names = `${noteName(first, { flats })} → ${noteName(second, { flats })}`;

    const playNotes = (a, b, when) =>
      dir === 'harmonic'
        ? audio.chord([a, b], { inst, when, dur: 1.8, strum: inst === 'guitar' ? 0.012 : 0 })
        : audio.sequence([{ notes: a, dur: 0.85, gap: 0.08 }, { notes: b, dur: 1.3 }], { inst, when });

    return {
      parts: [{ answer: item, item }],
      inst,
      dir,
      notes: [first, second],
      prompt: dir === 'harmonic' ? 'Two notes together. What interval?' : `Two notes going ${dir}. What interval?`,
      play: (when) => playNotes(first, second, when),
      extras: [
        { label: 'First note', play: () => audio.note(first, { inst, dur: 1 }) },
        dir === 'harmonic' ? { label: 'One by one', play: () => audio.sequence([{ notes: bottom, dur: 0.8 }, { notes: top, dur: 1.2 }], { inst }) } : null,
      ].filter(Boolean),
      describe: () => `${interval(item).name} · ${names}`,
      hint: () => (song ? `Think: ${song}` : null),
      // A playable excerpt, with the interval on the same notes as the question.
      tune: tune && {
        title: tune.title,
        play: () => audio.sequence(tuneSteps(tune, first, audio.INSTRUMENTS[inst].range), { inst }),
      },
      // Songs we can't play ourselves: where to listen.
      listen: song && !(tune && song.startsWith(tune.title))
        ? `https://www.youtube.com/results?search_query=${encodeURIComponent(song.replace(/[()]/g, ''))}`
        : null,
      // Hear what your answer would have sounded like, from the same first note.
      playChoice: (choiceId) => {
        const s = interval(choiceId).semis;
        const other = dir === 'down' ? first - s : first + s;
        return playNotes(first, other);
      },
      show: { notes: [first, second] },
      // Answer on the instrument: the first note is shown, tap the second.
      reference: [first],
      instrumentPrompt: dir === 'down' ? 'First note is marked. Tap the second (lower) note.' : 'First note is marked. Tap the second note.',
      fromInstrument: (midi) => {
        const d = dir === 'down' ? first - midi : midi - first;
        return d >= 1 && d <= 12 ? intervalFromSemis(d).id : null;
      },
    };
  },
};
