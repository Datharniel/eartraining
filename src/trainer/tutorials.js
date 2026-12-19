// "How it works" tutorials, one per exercise. Each step has text, an optional row of example
// answer buttons (`mock`), and an optional demo that plays an example and lights up the answer.
// demo(inst) returns { end, cues: [{ t, id }] } — t is AudioContext time when chip `id` should light up.
import * as audio from '../audio/engine.js';
import { playCadence, voiceChord } from './playback.js';
import { chordNotes } from '../theory/chords.js';

// Guitar plays an octave lower so examples sit in its natural register.
const base = (inst) => (inst === 'guitar' ? 48 : 60);

function seq(inst, steps, gap = 0.08) {
  let t = audio.now() + 0.05;
  const cues = [];
  for (const s of steps) {
    const notes = Array.isArray(s.notes) ? s.notes : [s.notes];
    if (notes.length > 1) audio.chord(notes, { inst, when: t, dur: s.dur });
    else audio.note(notes[0], { inst, when: t, dur: s.dur });
    if (s.cue) cues.push({ t: t + (s.cueAt ?? s.dur * 0.6), id: s.cue });
    t += s.dur + gap;
  }
  return { end: t, cues };
}

export const TUTORIALS = {
  intervals: [
    {
      title: 'An interval is the distance between two notes',
      text: 'Every distance has its own sound. A perfect 5th sounds open and strong; a minor 2nd sounds tense and close. You’ll learn to recognise them by ear, not by counting.',
      demo: { label: 'Play a perfect 5th', play: (i) => seq(i, [{ notes: base(i), dur: 0.8 }, { notes: base(i) + 7, dur: 1.3, cue: 'P5' }]) },
      mock: ['P4', 'P5', 'P8'],
    },
    {
      title: 'What you do',
      text: 'You’ll hear two notes. Tap the name of the distance between them. It doesn’t matter which notes they are — only how far apart.',
      demo: {
        label: 'Play three examples',
        play: (i) => {
          const b = base(i);
          return seq(i, [
            { notes: b + 2, dur: 0.6 }, { notes: b + 7, dur: 1.1, cue: 'P4' },
            { notes: b, dur: 0.6 }, { notes: b + 7, dur: 1.1, cue: 'P5' },
            { notes: b + 5, dur: 0.6 }, { notes: b + 17, dur: 1.2, cue: 'P8' },
          ]);
        },
      },
      mock: ['P4', 'P5', 'P8'],
    },
    {
      title: 'Going up, down or together',
      text: 'Early levels go up. Later ones go down, or play both notes at once — same names, different feel. Tap “First note” to hear where it started.',
      demo: {
        label: 'Up, down, together',
        play: (i) => {
          const b = base(i);
          return seq(i, [{ notes: b, dur: 0.6 }, { notes: b + 7, dur: 1, cue: 'up' }, { notes: b + 7, dur: 0.6 }, { notes: b, dur: 1, cue: 'down' }, { notes: [b, b + 7], dur: 1.4, cue: 'together' }]);
        },
      },
      mock: ['up', 'down', 'together'],
    },
    {
      title: 'Learn from every answer',
      text: 'After you answer, you’ll see both notes on the fretboard or keyboard, plus a song that starts with that interval. Missed it? Tap “Hear …” to compare your answer with the right one.',
    },
  ],

  chords: [
    {
      title: 'Chords have a character',
      text: 'Major chords sound bright and settled. Minor chords sound darker. You’re naming that character — the chord’s quality — not which note it’s built on.',
      demo: {
        label: 'Major, then minor',
        play: (i) => {
          let t = audio.now() + 0.05;
          const cues = [];
          t = audio.chord(voiceChord(0, 'maj', i), { inst: i, when: t, dur: 1.6 });
          cues.push({ t: t - 0.8, id: 'Major' });
          t = audio.chord(voiceChord(0, 'min', i), { inst: i, when: t + 0.3, dur: 1.6 });
          cues.push({ t: t - 0.8, id: 'Minor' });
          return { end: t, cues };
        },
      },
      mock: ['Major', 'Minor'],
    },
    {
      title: 'What you do',
      text: 'You’ll hear one chord, in any key. Tap what type it is. New types join as you level up: diminished, augmented, sus, and the 7th chords.',
    },
    {
      title: 'Stuck? Break it up',
      text: '“Broken” plays the chord one note at a time, low to high. Listen to the middle note: a major chord’s third is higher than a minor chord’s.',
      demo: {
        label: 'Broken major, then minor',
        play: (i) => {
          const b = base(i);
          const steps = [];
          chordNotes(b, 'maj').forEach((n, k) => steps.push({ notes: n, dur: 0.45, cue: k === 1 ? 'Major' : undefined, cueAt: 0.1 }));
          steps.push({ notes: b + 12, dur: 0.01 });
          chordNotes(b, 'min').forEach((n, k) => steps.push({ notes: n, dur: 0.45, cue: k === 1 ? 'Minor' : undefined, cueAt: 0.1 }));
          return seq(i, steps.filter((x) => x.dur > 0.1), 0.05);
        },
      },
      mock: ['Major', 'Minor'],
    },
  ],

  degrees: [
    {
      title: 'Every key has a home',
      text: 'Before each question you’ll hear a short chord pattern (a cadence). It sets the key. The note it keeps coming back to is home: degree 1.',
      demo: { label: 'Play a cadence in C', play: (i) => ({ end: playCadence(0, 'major', i), cues: [] }) },
    },
    {
      title: 'What you do',
      text: 'Then you hear one note. Tap where it sits in the key, counting up from home: 1, 2, 3… It’s about its place in the key, not its letter name.',
      demo: {
        label: 'Cadence, then degree 3',
        play: (i) => {
          let t = playCadence(0, 'major', i);
          const n = (i === 'guitar' ? 52 : 64);
          const end = audio.note(n, { inst: i, when: t, dur: 1.4 });
          return { end, cues: [{ t: t + 0.6, id: '3' }] };
        },
      },
      mock: ['1', '2', '3', '4', '5', '6', '7'],
    },
    {
      title: 'Feel the pull',
      text: 'Each degree has a feel: 1 is at rest, 7 pulls up to 1, 4 leans down to 3. After answering, tap “Resolve” to hear the note walk home. The key stays the same for a few questions.',
      demo: {
        label: 'Hear 7 resolve to 1',
        play: (i) => {
          const b = i === 'guitar' ? 48 : 60;
          return seq(i, [{ notes: b + 11, dur: 0.9, cue: '7' }, { notes: b + 12, dur: 1.3, cue: '1' }]);
        },
      },
      mock: ['7', '1'],
    },
  ],

  inversions: [
    {
      title: 'Same chord, different bass note',
      text: 'A chord can be stacked with any of its notes at the bottom. In root position the root is lowest; in 1st inversion the 3rd is; in 2nd inversion the 5th is.',
      demo: {
        label: 'C in three positions',
        play: (i) => {
          const b = base(i);
          let t = audio.now() + 0.05;
          const cues = [];
          [['Root', 0], ['1st', 1], ['2nd', 2]].forEach(([id, inv]) => {
            const end = audio.chord(chordNotes(b, 'maj', inv), { inst: i, when: t, dur: 1.3 });
            cues.push({ t: t + 0.5, id });
            t = end + 0.25;
          });
          return { end: t, cues };
        },
      },
      mock: ['Root', '1st', '2nd'],
    },
    {
      title: 'What you do',
      text: 'You’ll hear one chord. Listen to the lowest note and tap which chord tone it is. “Bass note” plays just that note.',
    },
    {
      title: 'How they feel',
      text: 'Root position sounds solid and finished. 1st inversion sounds lighter. 2nd inversion sounds like it’s floating, waiting to move.',
    },
  ],

  progressions: [
    {
      title: 'Chords are numbered by their place in the key',
      text: 'Roman numerals name chords by the scale degree they’re built on: I is the home chord, IV and V are its strongest neighbours. Upper case is major, lower case (ii, iii, vi) is minor.',
      demo: {
        label: 'Play I – IV – V – I',
        play: (i) => {
          let t = audio.now() + 0.05;
          const cues = [];
          [['I', 0, 'maj'], ['IV', 5, 'maj'], ['V', 7, 'maj'], ['I', 0, 'maj']].forEach(([id, root, q]) => {
            const end = audio.chord(voiceChord(root, q, i, { center: 60 }), { inst: i, when: t, dur: 0.9 });
            cues.push({ t: t + 0.2, id });
            t = end + 0.08;
          });
          return { end: t, cues };
        },
      },
      mock: ['I', 'IV', 'V'],
    },
    {
      title: 'What you do',
      text: 'You’ll hear four chords. The first is always I (home). Tap the numerals for chords 2, 3 and 4, in order. Each answer appears as a chip as you go.',
      demo: {
        label: 'I – vi – IV – V',
        play: (i) => {
          let t = audio.now() + 0.05;
          const cues = [];
          [['I', 0, 'maj'], ['vi', 9, 'min'], ['IV', 5, 'maj'], ['V', 7, 'maj']].forEach(([id, root, q]) => {
            const end = audio.chord(voiceChord(root, q, i, { center: 60 }), { inst: i, when: t, dur: 0.95 });
            cues.push({ t: t + 0.2, id });
            t = end + 0.08;
          });
          return { end: t, cues };
        },
      },
      mock: ['I', 'IV', 'V', 'vi'],
    },
    {
      title: 'Follow the bass',
      text: 'The bass note usually gives it away. “Bass line” plays just the lowest notes. V wants to go back to I; vi sounds like a sad version of home.',
    },
  ],

  melody: [
    {
      title: 'Short tunes, starting from home',
      text: 'You’ll hear the key, then a short melody. It always starts on 1 (home), so you only need to name the notes after it.',
      demo: {
        label: 'Play 1 – 2 – 3',
        play: (i) => {
          const b = i === 'guitar' ? 48 : 60;
          return seq(i, [{ notes: b, dur: 0.6, cue: '1' }, { notes: b + 2, dur: 0.6, cue: '2' }, { notes: b + 4, dur: 1.1, cue: '3' }], 0.05);
        },
      },
      mock: ['1', '2', '3', '4', '5'],
    },
    {
      title: 'What you do',
      text: 'Tap the degree of each following note, in order. If a melody has four notes, you’ll tap three answers. In Settings you can switch to tapping the notes on the fretboard or keyboard instead.',
    },
    {
      title: 'Tips',
      text: 'Most melodies move by step — next door in the scale. Use “Melody only” to hear it again without the key, and “Slower” when it goes by too fast.',
    },
  ],

  sing: [
    {
      title: 'Answer with your voice or your instrument',
      text: 'You’ll hear a reference note. Then sing or play the target — on your real guitar or piano — and the microphone checks your pitch live.',
      demo: { label: 'Play a reference note', play: (i) => seq(i, [{ notes: base(i) + 9, dur: 1.4 }]) },
    },
    {
      title: 'What counts as right',
      text: 'Hold the note within a small margin for about half a second. Any octave counts, so sing wherever is comfortable. The meter shows whether you’re sharp or flat.',
    },
    {
      title: 'Before you start',
      text: 'Allow the microphone when your browser asks. The app ignores what it hears while its own sound is playing, so it can’t answer for you. A quiet room helps.',
    },
  ],
};

export function tutorialSeen(id) {
  try {
    return localStorage.getItem('earmap.tut.' + id) === '1';
  } catch {
    return true;
  }
}

export function markTutorialSeen(id) {
  try {
    localStorage.setItem('earmap.tut.' + id, '1');
  } catch {
    /* ignore */
  }
}

