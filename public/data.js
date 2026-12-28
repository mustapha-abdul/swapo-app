// Sample businesses so the app can be tried before real people join.
const H = 3600000;

export const SAMPLES = [
  { id: 'bola', name: 'Bola Fabrics', trade: 'Fabrics', place: 'Balogun, Lagos', city: 'Lagos', color: 'p', about: 'Ankara and lace in all colours.', items: [{ have: 'Ankara', want: 'Lace' }] },
  { id: 'kano', name: 'Kano Phone Hub', trade: 'Phone accessories', place: 'Sabon Gari, Kano', city: 'Kano', color: 't', about: 'Chargers, cables and earphones.', items: [{ have: 'Chargers', want: 'Phone cases' }] },
  { id: 'ife', name: 'Ife Foods', trade: 'Food supplies', place: 'Dugbe, Ibadan', city: 'Ibadan', color: 'a', about: 'Garri, beans and palm oil.', items: [{ have: 'Palm oil', want: 'Rice' }] },
  { id: 'lekki', name: 'Lekki Beauty', trade: 'Beauty', place: 'Lekki, Lagos', city: 'Lagos', color: 'v', about: 'Hair and skin products.', items: [{ have: 'Hair cream', want: 'Handbags' }] },
];

export const GROUPS = [
  { id: 'balogun', name: 'Balogun Traders', about: 'Fabric and fashion sellers', color: 'p' },
  { id: 'phones', name: 'Phone Sellers Naija', about: 'Phones and accessories', color: 't' },
  { id: 'food', name: 'Food Suppliers', about: 'Foodstuff exchange', color: 'a' },
];

// Added for everyone, including people who joined before these features.
export function upgrade(state) {
  if (!state) return state;
  state.reactions ||= Object.fromEntries((state.likes || []).map((id) => [id, 'like']));
  state.saved ||= [];
  state.groups ||= [];
  state.pinned ||= [];
  state.autoplay ||= false;
  state.comments ||= { s1: [{ id: 'k1', by: 'ife', at: Date.now() - 3600000, text: 'Do you have it in blue?' }] };
  const now = Date.now();
  const extras = [
    { id: 'v1', by: 'bola', at: now - 1800000, kind: 'video', art: 'p', text: 'See our new Ankara designs.', have: 'Ankara', want: 'Lace', likes: 64 },
    { id: 'v2', by: 'kano', at: now - 10800000, kind: 'video', art: 't', text: 'Unboxing new chargers.', have: 'Chargers', want: 'Phone cases', likes: 31 },
    { id: 'v3', by: 'ife', at: now - 25200000, kind: 'video', art: 'a', text: 'Fresh palm oil from the farm.', have: 'Palm oil', want: 'Rice', likes: 22 },
  ];
  if (!state.videoSamples) { state.posts.push(...extras); state.videoSamples = true; }
  state.chats['g:balogun'] ||= [{ from: 'them', by: 'bola', at: now - 7200000, text: 'Who has lace to exchange this week?' }];
  return state;
}

export function seed(me) {
  const now = Date.now();
  return {
    me, theme: 'dark', filter: 'all',
    following: ['bola', 'kano'],
    followers: ['bola', 'ife'],
    likes: [], wanted: [], messagesRead: [],
    posts: [
      { id: 's1', by: 'bola', at: now - 2 * H, text: 'New Ankara designs just arrived.', have: 'Ankara', want: 'Lace', art: 'p', likes: 48 },
      { id: 's2', by: 'kano', at: now - 5 * H, text: 'Extra chargers available this week.', have: 'Chargers', want: 'Phone cases', art: 't', likes: 17 },
      { id: 's3', by: 'lekki', at: now - 8 * H, text: 'Fresh stock of hair cream.', have: 'Hair cream', want: 'Handbags', art: 'v', likes: 9 },
    ],
    showcase: [{ id: 'c1', by: 'bola', title: 'Ankara bundles', want: 'Lace', label: 'Best seller', art: 'p' }],
    statuses: [
      { id: 't1', by: 'bola', at: now - H / 5, text: 'New lace just landed. Ready to exchange today!' },
      { id: 't2', by: 'kano', at: now - H, text: 'Open till 8pm today.' },
    ],
    chats: { bola: [
      { from: 'them', at: now - H, text: 'Good morning. Would you like to exchange?' },
      { from: 'them', at: now - H + 60000, offer: { give: 'Your lace pieces', get: '10 yards Ankara', state: 'open' } },
    ] },
  };
}
