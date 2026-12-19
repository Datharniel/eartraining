// Full answer history in IndexedDB (falls back to memory). Used for stats.
const DB = 'earmap';
const STORE = 'attempts';
let dbPromise = null;
const memory = [];

function open() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    if (!('indexedDB' in globalThis)) return resolve(null);
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      const s = req.result.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
      s.createIndex('ex', 'ex');
      s.createIndex('t', 't');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
  return dbPromise;
}

/** attempt: { ex, level, item, answer, correct, ms, inst, key?, input? } — timestamp added here. */
export async function addAttempt(attempt) {
  const a = { t: Date.now(), ...attempt };
  const db = await open();
  if (!db) {
    memory.push(a);
    return;
  }
  await new Promise((res) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).add(a);
    tx.oncomplete = res;
    tx.onerror = res;
  });
}

export async function attempts(ex) {
  const db = await open();
  if (!db) return memory.filter((a) => !ex || a.ex === ex);
  return new Promise((res) => {
    const tx = db.transaction(STORE, 'readonly');
    const store = tx.objectStore(STORE);
    const req = ex ? store.index('ex').getAll(ex) : store.getAll();
    req.onsuccess = () => res(req.result || []);
    req.onerror = () => res([]);
  });
}

export async function clearHistory() {
  memory.length = 0;
  const db = await open();
  if (!db) return;
  await new Promise((res) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).clear();
    tx.oncomplete = res;
    tx.onerror = res;
  });
}
