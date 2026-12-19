// Per-exercise progress in localStorage: level unlocks, adaptive weights, recent results.
import { updateWeight } from './srs.js';

const KEY = 'earmap.progress.v1';
export const UNLOCK_ACCURACY = 0.8;
export const UNLOCK_WINDOW = 20;

let data = load();

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* storage full or private mode */
  }
}

export function exState(exId) {
  if (!data[exId]) data[exId] = { level: 0, unlocked: 0, weights: {}, recent: {}, attempts: 0, correct: 0, streak: 0, best: 0 };
  return data[exId];
}

export function setLevel(exId, level) {
  exState(exId).level = level;
  save();
}

/**
 * Record one answer. Returns { unlockedNow: levelIndex | null }.
 * attempt: { level, item, correct, ms }
 */
export function record(exId, { level, item, correct, ms }, levelCount) {
  const s = exState(exId);
  s.attempts++;
  if (correct) s.correct++;
  s.streak = correct ? s.streak + 1 : 0;
  s.best = Math.max(s.best, s.streak);
  s.weights[item] = updateWeight(s.weights[item], correct, ms);
  const r = (s.recent[level] ||= []);
  r.push(correct ? 1 : 0);
  if (r.length > UNLOCK_WINDOW) r.splice(0, r.length - UNLOCK_WINDOW);
  let unlockedNow = null;
  if (level === s.unlocked && level < levelCount - 1 && levelReady(exId, level)) {
    s.unlocked = level + 1;
    unlockedNow = level + 1;
  }
  save();
  return { unlockedNow };
}

export function levelStats(exId, level) {
  const r = exState(exId).recent[level] || [];
  const n = r.length;
  const acc = n ? r.reduce((a, b) => a + b, 0) / n : 0;
  return { n, accuracy: Math.round(acc * 100) };
}

export function levelReady(exId, level) {
  const { n, accuracy } = levelStats(exId, level);
  return n >= UNLOCK_WINDOW && accuracy >= UNLOCK_ACCURACY * 100;
}

export function exerciseSummary(exId) {
  const s = data[exId];
  if (!s) return null;
  return {
    attempts: s.attempts,
    accuracy: s.attempts ? Math.round((100 * s.correct) / s.attempts) : 0,
    level: s.level + 1,
    unlocked: s.unlocked + 1,
    best: s.best,
  };
}

export function unlockAll(exId, levelCount) {
  exState(exId).unlocked = levelCount - 1;
  save();
}

export function resetProgress(exId) {
  if (exId) delete data[exId];
  else data = {};
  save();
}

export function exportProgress() {
  return data;
}

export function importProgress(obj) {
  if (obj && typeof obj === 'object') {
    data = obj;
    save();
  }
}
