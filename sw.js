// Offline support: precache the app, then serve from cache and refresh in the background.
// The FILES list and CACHE name are rewritten by `npm run sw` (tools/build-sw.mjs).
const CACHE = 'earmap-0d9e03b8d3';
const FILES = [
  "./",
  "./index.html",
  "./styles.css",
  "./manifest.webmanifest",
  "./src/audio/dsp.js",
  "./src/audio/engine.js",
  "./src/audio/mic.js",
  "./src/audio/pitch.js",
  "./src/main.js",
  "./src/store.js",
  "./src/theory/chords.js",
  "./src/theory/intervals.js",
  "./src/theory/keys.js",
  "./src/theory/notes.js",
  "./src/theory/tunes.js",
  "./src/trainer/custom.js",
  "./src/trainer/exercises/chords.js",
  "./src/trainer/exercises/degrees.js",
  "./src/trainer/exercises/intervals.js",
  "./src/trainer/exercises/inversions.js",
  "./src/trainer/exercises/melody.js",
  "./src/trainer/exercises/progressions.js",
  "./src/trainer/exercises/sing.js",
  "./src/trainer/history.js",
  "./src/trainer/playback.js",
  "./src/trainer/progress.js",
  "./src/trainer/registry.js",
  "./src/trainer/session.js",
  "./src/trainer/srs.js",
  "./src/trainer/stats.js",
  "./src/trainer/tutorials.js",
  "./src/ui/dom.js",
  "./src/ui/instrument-view.js",
  "./src/ui/router.js",
  "./src/ui/screens/common.js",
  "./src/ui/screens/data.js",
  "./src/ui/screens/exercise.js",
  "./src/ui/screens/home.js",
  "./src/ui/screens/mic-session.js",
  "./src/ui/screens/results.js",
  "./src/ui/screens/session.js",
  "./src/ui/screens/settings.js",
  "./src/ui/screens/soundcheck.js",
  "./src/ui/screens/stats.js",
  "./src/ui/screens/tutorial.js",
  "./src/version.js",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon.svg",
  "./icons/maskable-512.png",
  "./icons/maskable.svg",
  "./sounds/CREDITS.md",
  "./sounds/guitar/40.mp3",
  "./sounds/guitar/43.mp3",
  "./sounds/guitar/46.mp3",
  "./sounds/guitar/49.mp3",
  "./sounds/guitar/52.mp3",
  "./sounds/guitar/55.mp3",
  "./sounds/guitar/58.mp3",
  "./sounds/guitar/61.mp3",
  "./sounds/guitar/64.mp3",
  "./sounds/guitar/67.mp3",
  "./sounds/guitar/70.mp3",
  "./sounds/guitar/73.mp3",
  "./sounds/guitar/74.mp3",
  "./sounds/manifest.json",
  "./sounds/piano/36.mp3",
  "./sounds/piano/39.mp3",
  "./sounds/piano/42.mp3",
  "./sounds/piano/45.mp3",
  "./sounds/piano/48.mp3",
  "./sounds/piano/51.mp3",
  "./sounds/piano/54.mp3",
  "./sounds/piano/57.mp3",
  "./sounds/piano/60.mp3",
  "./sounds/piano/63.mp3",
  "./sounds/piano/66.mp3",
  "./sounds/piano/69.mp3",
  "./sounds/piano/72.mp3",
  "./sounds/piano/75.mp3",
  "./sounds/piano/78.mp3",
  "./sounds/piano/81.mp3",
  "./sounds/piano/84.mp3",
  "./sounds/piano/87.mp3",
  "./sounds/piano/90.mp3",
  "./sounds/piano/93.mp3",
  "./sounds/piano/96.mp3"
];

self.addEventListener('install', (e) => {
  // cache: 'reload' skips the browser's HTTP cache, so a new version never precaches stale files.
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin !== location.origin && !isFont) return;
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(req, { ignoreSearch: url.origin === location.origin });
      const fresh = fetch(req)
        .then((res) => {
          if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
          return res;
        })
        .catch(() => cached);
      return cached || fresh;
    }),
  );
});
