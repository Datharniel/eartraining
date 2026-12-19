// Exercise types shown on the home screen.
import intervals from './exercises/intervals.js';
import chords from './exercises/chords.js';
import degrees from './exercises/degrees.js';

export const EXERCISES = [
  { id: 'intervals', title: 'Intervals', blurb: 'Hear two notes, name the distance', badge: 'P5', color: 'var(--fifth)', module: intervals },
  { id: 'chords', title: 'Chord quality', blurb: 'Major, minor, diminished, sevenths…', badge: 'm7', color: 'var(--seventh)', module: chords },
  { id: 'degrees', title: 'Scale degrees', blurb: 'Hear the key, then place the note', badge: '♭3', color: 'var(--third)', module: degrees },
  { id: 'progressions', title: 'Progressions', blurb: 'Name chords by Roman numeral', badge: 'IV', color: 'var(--root)' },
  { id: 'melody', title: 'Melodic dictation', blurb: 'Play back short phrases', badge: '♪', color: 'var(--ext)' },
  { id: 'sing', title: 'Sing or play it', blurb: 'Answer through the microphone', badge: '🎤', color: 'var(--muted)' },
].map((e) => ({ ...e, available: !!e.module }));

export function exercise(id) {
  return EXERCISES.find((e) => e.id === id);
}
