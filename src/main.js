// App entry: routing, theme, audio unlock, service worker.
import { settings, set, onChange } from './store.js';
import * as audio from './audio/engine.js';
import { route, mount } from './ui/router.js';
import { homeScreen } from './ui/screens/home.js';
import { soundCheckScreen } from './ui/screens/soundcheck.js';
import { settingsScreen } from './ui/screens/settings.js';

route(/^$/, homeScreen);
route(/^sound$/, soundCheckScreen);
route(/^settings$/, settingsScreen);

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

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

// Debug handle for the browser console.
window.earmap = { audio, settings, set };
