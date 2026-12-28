// Everything is saved on this device until real accounts are added.
const KEY = 'swapo.v1';

export function load() {
  try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; }
}
export function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
}
export function reset() {
  try { localStorage.removeItem(KEY); indexedDB.deleteDatabase('swapo'); } catch { /* nothing to clear */ }
}

// Photos and videos are too big for localStorage, so they go in IndexedDB.
let opening;
function db() {
  opening ||= new Promise((resolve, reject) => {
    const req = indexedDB.open('swapo', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('media');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return opening;
}
const urls = new Map();

export async function putMedia(blob) {
  const id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const database = await db();
  await new Promise((resolve, reject) => {
    const tx = database.transaction('media', 'readwrite');
    tx.objectStore('media').put(blob, id);
    tx.oncomplete = resolve;
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
  return id;
}
export async function mediaUrl(id) {
  if (urls.has(id)) return urls.get(id);
  const database = await db();
  const blob = await new Promise((resolve) => {
    const req = database.transaction('media').objectStore('media').get(id);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
  if (!blob) return '';
  const url = URL.createObjectURL(blob);
  urls.set(id, url);
  return url;
}
