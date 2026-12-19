// Exercise types shown on the home screen.
import intervals from './exercises/intervals.js';
import chords from './exercises/chords.js';
import degrees from './exercises/degrees.js';
import sing from './exercises/sing.js';
import progressions from './exercises/progressions.js';
import melody from './exercises/melody.js';
import inversions from './exercises/inversions.js';

export const EXERCISES = [
  { id: 'intervals', title: 'Intervals', blurb: 'Hear two notes, name the distance', badge: 'P5', color: 'var(--fifth)', module: intervals },
  { id: 'chords', title: 'Chord quality', blurb: 'Major, minor, diminished, sevenths…', badge: 'm7', color: 'var(--seventh)', module: chords },
  { id: 'degrees', title: 'Scale degrees', blurb: 'Hear the key, then place the note', badge: '♭3', color: 'var(--third)', onColor: '#1b2128', module: degrees },
  { id: 'inversions', title: 'Inversions', blurb: 'Which note is in the bass?', badge: 'C/E', color: 'var(--seventh)', module: inversions },
  { id: 'progressions', title: 'Progressions', blurb: 'Name chords by Roman numeral', badge: 'IV', color: 'var(--root)', module: progressions },
  { id: 'melody', title: 'Melodic dictation', blurb: 'Play back short phrases', badge: '♪', color: 'var(--ext)', module: melody },
  { id: 'sing', title: 'Sing or play it', blurb: 'Answer through the microphone', badge: '🎤', color: 'var(--muted)', module: sing },
].map((e) => ({ ...e, available: !!e.module }));

/** Route that starts a session for an exercise and level ('custom' for custom sets). */
export function playRoute(id, level) {
  const e = exercise(id);
  return e?.module?.screen === 'mic' ? `mic/${level}` : `play/${id}/${level}`;
}

export function exercise(id) {
  return EXERCISES.find((e) => e.id === id);
}
