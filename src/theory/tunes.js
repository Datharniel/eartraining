// Short tune excerpts that contain each interval, played on the app's own instruments.
// Only melodies in the public domain: other songs stay as titles with a link to listen.
//
// notes: [semitones from the first note, length in beats]
// at: index of the interval's first note (the second one is at + 1)

export const TUNES = {
  m2: {
    up: { title: 'Ode to Joy', at: 1, bpm: 132, notes: [[0, 1], [0, 1], [1, 1], [3, 1], [3, 1], [1, 1], [0, 1], [-2, 2]] },
    down: { title: 'Für Elise', at: 0, bpm: 140, notes: [[0, 0.5], [-1, 0.5], [0, 0.5], [-1, 0.5], [0, 0.5], [-5, 0.5], [-2, 0.5], [-4, 0.5], [-7, 2]] },
  },
  M2: {
    up: { title: 'Happy Birthday', at: 1, bpm: 116, notes: [[0, 0.75], [0, 0.25], [2, 1], [0, 1], [5, 1], [4, 2]] },
    down: { title: 'Mary Had a Little Lamb', at: 0, bpm: 126, notes: [[0, 1], [-2, 1], [-4, 1], [-2, 1], [0, 1], [0, 1], [0, 2]] },
  },
  m3: {
    up: { title: 'Greensleeves', at: 0, bpm: 200, notes: [[0, 1], [3, 2], [5, 1], [7, 1.5], [9, 0.5], [7, 1], [5, 2], [2, 1], [-2, 3]] },
    down: { title: 'The Star-Spangled Banner', at: 0, bpm: 100, notes: [[0, 0.75], [-3, 0.25], [-7, 1], [-3, 1], [0, 1], [5, 2]] },
  },
  M3: {
    up: { title: 'When the Saints Go Marching In', at: 0, bpm: 170, notes: [[0, 1], [4, 1], [5, 1], [7, 5], [0, 1], [4, 1], [5, 1], [7, 3]] },
    down: { title: 'Beethoven’s 5th', at: 2, bpm: 190, notes: [[0, 0.5], [0, 0.5], [0, 0.5], [-4, 3], [-2, 0.5], [-2, 0.5], [-2, 0.5], [-5, 3]] },
  },
  P4: {
    up: { title: 'Here Comes the Bride', at: 0, bpm: 96, notes: [[0, 1], [5, 0.75], [5, 0.25], [5, 2], [0, 1], [7, 0.75], [4, 0.25], [5, 2]] },
    down: { title: 'O Come All Ye Faithful', at: 1, bpm: 120, notes: [[0, 1], [0, 2], [-5, 1], [0, 1], [2, 2], [-5, 2]] },
  },
  P5: {
    up: { title: 'Twinkle, Twinkle', at: 1, bpm: 126, notes: [[0, 1], [0, 1], [7, 1], [7, 1], [9, 1], [9, 1], [7, 2]] },
    down: { title: 'Minuet in G', at: 0, bpm: 126, notes: [[0, 1], [-7, 0.5], [-5, 0.5], [-3, 0.5], [-2, 0.5], [0, 1], [-7, 1], [-7, 1]] },
  },
  m6: {
    up: { title: 'The Entertainer', at: 2, bpm: 150, notes: [[0, 0.5], [1, 0.5], [2, 0.5], [10, 1], [2, 0.5], [10, 1], [2, 0.5], [10, 3]] },
  },
  M6: {
    up: { title: 'My Bonnie Lies Over the Ocean', at: 0, bpm: 150, notes: [[0, 1], [9, 1.5], [7, 0.5], [5, 1], [7, 1], [5, 1], [2, 1], [0, 1], [-3, 3]] },
  },
  P8: {
    up: { title: 'Take Me Out to the Ball Game', at: 0, bpm: 180, notes: [[0, 2], [12, 1], [9, 1], [7, 1], [4, 1], [7, 3], [2, 3]] },
  },
};

/** Tune for an interval and direction ('up' | 'down'), or null. */
export function tuneFor(id, dir) {
  return TUNES[id]?.[dir] || null;
}

/** MIDI notes of a tune with its interval starting on `first`, moved by octaves to fit the range. */
export function tuneNotes(tune, first, [lo, hi]) {
  let start = first - tune.notes[tune.at][0];
  const offsets = tune.notes.map(([s]) => s);
  while (start + Math.max(...offsets) > hi) start -= 12;
  while (start + Math.min(...offsets) < lo) start += 12;
  return offsets.map((s) => start + s);
}

/** Steps for audio.sequence(). The interval itself is played a little louder. */
export function tuneSteps(tune, first, range) {
  const beat = 60 / tune.bpm;
  return tuneNotes(tune, first, range).map((midi, i) => ({
    notes: midi,
    dur: tune.notes[i][1] * beat * 0.92,
    gap: tune.notes[i][1] * beat * 0.08,
    vel: i === tune.at || i === tune.at + 1 ? 0.95 : 0.65,
  }));
}
