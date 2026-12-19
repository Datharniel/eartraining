// App entry: routing, theme, audio unlock, service worker.
import { settings, set, onChange } from './store.js';
import * as audio from './audio/engine.js';
import { route, mount } from './ui/router.js';
import { homeScreen } from './ui/screens/home.js';
import { soundCheckScreen } from './ui/screens/soundcheck.js';
import { settingsScreen } from './ui/screens/settings.js';
import { exerciseScreen, customScreen } from './ui/screens/exercise.js';
import { tutorialScreen } from './ui/screens/tutorial.js';
import { sessionScreen } from './ui/screens/session.js';
import { resultsScreen } from './ui/screens/results.js';
import { statsScreen } from './ui/screens/stats.js';
import { dataScreen } from './ui/screens/data.js';
import { micSessionScreen } from './ui/screens/mic-session.js';

route(/^$/, homeScreen);
route(/^sound$/, soundCheckScreen);
route(/^settings$/, settingsScreen);
route(/^ex\/([a-z]+)$/, exerciseScreen);
route(/^custom\/([a-z]+)$/, customScreen);
route(/^learn\/([a-z]+)$/, tutorialScreen);
route(/^play\/([a-z]+)\/(\d+|custom)$/, sessionScreen);
route(/^results$/, resultsScreen);
route(/^stats$/, statsScreen);
route(/^data$/, dataScreen);
route(/^mic\/(\d+)$/, micSessionScreen);

function applyTheme() {
  const t = settings().theme;
  if (t === 'auto') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', t);
  const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#151c22' : '#e7ecef');
}

function applyAudio() {
  const s = settings();
  audio.setInstrument(s.instrument === 'mixed' ? 'guitar' : s.instrument);
  audio.setVolume(s.volume);
}

// Browsers (iOS especially) only allow sound after a user gesture.
let unlocked = false;
async function unlockOnce() {
  if (unlocked) return;
  unlocked = true;
  await audio.unlock();
  applyAudio();
  const inst = settings().instrument;
  audio.prewarm(inst === 'piano' ? 'piano' : 'guitar', undefined, () => {
    if (inst === 'mixed') audio.prewarm('piano');
  });
}
window.addEventListener('pointerdown', unlockOnce, { capture: true });
window.addEventListener('keydown', unlockOnce, { capture: true });

onChange((s, patch) => {
  if ('theme' in patch) applyTheme();
  if ('instrument' in patch || 'volume' in patch) {
    if (unlocked) {
      applyAudio();
      if (patch.instrument && patch.instrument !== 'mixed') audio.prewarm(patch.instrument);
      if (patch.instrument === 'mixed') {
        audio.prewarm('guitar');
        audio.prewarm('piano');
      }
    }
  }
});

matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);
applyTheme();
mount(document.getElementById('app'));

// Start fetching the recorded instrument early (decoding works before the first tap).
try {
  const inst = settings().instrument;
  if (inst !== 'piano') audio.loadSamples('guitar');
  if (inst !== 'guitar') audio.loadSamples('piano');
} catch {
  /* no Web Audio */
}

if ('serviceWorker' in navigator && window.isSecureContext) {
  // When a new version takes over, reload once so the update shows immediately.
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !reloaded) {
      reloaded = true;
      location.reload();
    }
  });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
    // Check for updates whenever the app comes back to the foreground.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') reg.update().catch(() => {});
    });
  }).catch(() => {});
}

// Debug handle for the browser console.
window.earmap = { audio, settings, set };
