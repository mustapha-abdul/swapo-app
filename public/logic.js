// Pure rules, kept apart from the screens so they can be tested.
export const DAY = 24 * 60 * 60 * 1000;

const words = (text) => String(text || '').toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2)
  .map((w) => w.replace(/(es|s)$/, ''));

export const sameGoods = (a, b) => { const set = new Set(words(a)); return words(b).some((w) => set.has(w)); };

// A match is two-way: they have what I want AND they want what I have.
export function findMatches(mine, others) {
  const found = [];
  for (const item of mine) {
    for (const business of others) {
      for (const theirs of business.items || []) {
        if (sameGoods(theirs.have, item.want) && sameGoods(theirs.want, item.have)) found.push({ business, mine: item, theirs });
      }
    }
  }
  return found;
}

export const isLive = (status, now = Date.now()) => now - status.at < DAY;

export const toggle = (list, id) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

export function ago(at, now = Date.now()) {
  const m = Math.floor((now - at) / 60000);
  if (m < 1) return 'now';
  if (m < 60) return `${m} min ago`;
  if (m < 1440) return `${Math.floor(m / 60)} h ago`;
  return `${Math.floor(m / 1440)} d ago`;
}

export const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
