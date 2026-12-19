// Settings, persisted in localStorage.
const KEY = 'earmap.settings.v1';

export const DEFAULTS = {
  instrument: 'guitar', // 'guitar' | 'piano' | 'mixed'
  theme: 'auto', // 'auto' | 'light' | 'dark'
  volume: 0.9,
  flats: false, // show Db instead of C#
  sessionLength: 20,
  autoAdvance: true, // go to the next question after a right answer
  solfege: false, // show Do Re Mi next to scale degrees
  leftHanded: false,
  answerMode: 'buttons', // 'buttons' | 'instrument'
  dailyGoal: 50, // answers per day, 0 = off
};

let state = load();
const listeners = new Set();

function load() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return { ...DEFAULTS };
  }
}

export function settings() {
  return state;
}

export function set(patch) {
  state = { ...state, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* private mode */
  }
  listeners.forEach((fn) => fn(state, patch));
}

export function onChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
