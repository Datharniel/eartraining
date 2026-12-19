// Intervals: names, semitones and song references.

export const INTERVALS = [
  { id: 'P1', semis: 0, name: 'Unison', short: 'P1' },
  { id: 'm2', semis: 1, name: 'Minor 2nd', short: 'm2' },
  { id: 'M2', semis: 2, name: 'Major 2nd', short: 'M2' },
  { id: 'm3', semis: 3, name: 'Minor 3rd', short: 'm3' },
  { id: 'M3', semis: 4, name: 'Major 3rd', short: 'M3' },
  { id: 'P4', semis: 5, name: 'Perfect 4th', short: 'P4' },
  { id: 'TT', semis: 6, name: 'Tritone', short: 'TT' },
  { id: 'P5', semis: 7, name: 'Perfect 5th', short: 'P5' },
  { id: 'm6', semis: 8, name: 'Minor 6th', short: 'm6' },
  { id: 'M6', semis: 9, name: 'Major 6th', short: 'M6' },
  { id: 'm7', semis: 10, name: 'Minor 7th', short: 'm7' },
  { id: 'M7', semis: 11, name: 'Major 7th', short: 'M7' },
  { id: 'P8', semis: 12, name: 'Octave', short: 'P8' },
];

const BY_ID = Object.fromEntries(INTERVALS.map((i) => [i.id, i]));
const BY_SEMIS = Object.fromEntries(INTERVALS.map((i) => [i.semis, i]));

export function interval(id) {
  const i = BY_ID[id];
  if (!i) throw new Error(`Unknown interval: ${id}`);
  return i;
}

/** Interval for a semitone distance (0–12). Larger distances fold into the octave, keeping P8. */
export function intervalFromSemis(semis) {
  const s = Math.abs(semis);
  if (s === 12) return BY_SEMIS[12];
  return BY_SEMIS[s % 12];
}

/** Semitone distance between two MIDI notes (always ≥ 0). */
export function distance(a, b) {
  return Math.abs(b - a);
}

// Well-known song openings to help memorise each interval. Titles only, as memory hooks.
export const SONG_HINTS = {
  m2: { up: 'Jaws theme', down: 'Für Elise' },
  M2: { up: 'Happy Birthday', down: 'Mary Had a Little Lamb' },
  m3: { up: 'Smoke on the Water (riff)', down: 'Hey Jude' },
  M3: { up: 'When the Saints Go Marching In', down: 'Swing Low, Sweet Chariot' },
  P4: { up: 'Here Comes the Bride', down: 'O Come All Ye Faithful' },
  TT: { up: 'The Simpsons theme', down: 'Black Sabbath (riff)' },
  P5: { up: 'Star Wars theme', down: 'Flintstones theme' },
  m6: { up: 'The Entertainer (2nd–3rd note)', down: 'Love Story theme' },
  M6: { up: 'My Bonnie Lies Over the Ocean', down: 'Nobody Knows the Trouble I’ve Seen' },
  m7: { up: 'Star Trek theme', down: 'An American in Paris' },
  M7: { up: 'Take On Me (chorus)', down: 'I Love You (Cole Porter)' },
  P8: { up: 'Somewhere Over the Rainbow', down: 'Willow Weep for Me' },
};
