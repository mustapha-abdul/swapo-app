import { load, save, reset, putMedia, mediaUrl } from './store.js';
import { SAMPLES, seed } from './data.js';
import { findMatches, isLive, toggle, ago, escapeHtml as e } from './logic.js';

let state = load();
let query = '';
const app = document.getElementById('app');
const sheet = document.getElementById('sheet');

const PATHS = {
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', chat: '<path d="M4 5h16v11H9l-5 4z"/>', shop: '<path d="M4 9l2-5h12l2 5M5 9v11h14V9M9 20v-6h6v6"/>',
  swap: '<path d="M5 9h13l-3-3M19 15H6l3 3"/>', bell: '<path d="M6 17v-6a6 6 0 0112 0v6l2 1H4zM10 21h4"/>', back: '<path d="M15 5l-7 7 7 7"/>',
  send: '<path d="M4 12l16-8-6 16-3-6z"/>', pin: '<path d="M12 21s7-6 7-12a7 7 0 10-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="9" r="2"/>',
  cam: '<path d="M4 8h4l2-3h4l2 3h4v11H4z"/><circle cx="12" cy="13" r="3.5"/>', heart: '<path d="M12 20s-8-5-8-11a4.500 4.500 0 018-3 4.500 4.500 0 018 3c0 6-8 11-8 11z"/>',
  share: '<path d="M14 5l6 6-6 6v-4c-6 0-9 2-10 6 0-8 4-11 10-11z"/>', more: '<path d="M5 12h.01M12 12h.01M19 12h.01"/>',
};
const icon = (name, size = 20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name]}</svg>`;

const biz = (id) => (id === 'me' ? state.me : SAMPLES.find((b) => b.id === id));
const initials = (name) => name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
const avatar = (id, size = 42) => {
  const b = biz(id);
  const pic = b.photo ? `<img data-media="${e(b.photo)}" alt="">` : e(initials(b.name));
  return `<span class="av ${b.color}" style="--s:${size}px">${pic}</span>`;
};
const commit = () => { if (!save(state)) toast('This phone is out of space, so that was not saved.'); };
const go = (path) => { location.hash = path; };
let toastTimer;
function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message; el.className = 'show';
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.className = ''; }, 2800);
}

const top = (title, sub = '', right = '') => `<header class="top"><button class="ghost ib" data-act="back" aria-label="Back">${icon('back')}</button><div><h1>${e(title)}</h1>${sub ? `<small>${e(sub)}</small>` : ''}</div>${right}</header>`;
const nav = (on) => `<nav>${[['home', 'Home', 'home'], ['explore', 'Explore', 'search'], ['new', 'Post', 'plus'], ['chats', 'Chats', 'chat'], ['me', 'Business', 'shop']]
  .map(([path, label, i]) => `<a href="#/${path}" class="${path === 'new' ? 'plus' : ''} ${on === path ? 'on' : ''}" aria-label="${label}">${icon(i, 22)}${path === 'new' ? '' : `<em>${label}</em>`}</a>`).join('')}</nav>`;
const tabs = (items, current, act) => `<div class="tabs">${items.map(([key, label]) => `<button class="${key === current ? 'on' : ''}" data-act="${act}" data-id="${key}">${label}</button>`).join('')}</div>`;

const media = (item, cls = '') => {
  if (item.media) {
    return item.kind === 'video'
      ? `<video class="media ${cls}" data-media="${e(item.media)}" controls playsinline preload="metadata"></video>`
      : `<img class="media ${cls}" data-media="${e(item.media)}" alt="${e(item.text || item.title || 'Product photo')}">`;
  }
  return item.art ? `<div class="media art ${item.art} ${cls}">${icon('shop', 34)}<small>Sample picture</small></div>` : '';
};
const trade = (have, want, a = 'Has', b = 'Wants') => (have || want
  ? `<div class="trade"><div><small>${a}</small><b>${e(have || '-')}</b></div><i>${icon('swap', 17)}</i><div><small>${b}</small><b>${e(want || '-')}</b></div></div>` : '');

const followButton = (id) => `<button class="chip ${state.following.includes(id) ? '' : 'solid'}" data-act="follow" data-id="${id}">${state.following.includes(id) ? 'Following' : 'Follow'}</button>`;

function postCard(post) {
  const b = biz(post.by); const mine = post.by === 'me'; const liked = state.likes.includes(post.id);
  return `<article class="card">
    <header><a href="#/b/${post.by}">${avatar(post.by)}</a><a class="who" href="#/b/${post.by}"><b>${e(b.name)}</b><small>${e(b.city)} · ${ago(post.at)}</small></a>
    ${mine ? `<button class="ghost ib" data-act="postMenu" data-id="${post.id}" aria-label="Post options">${icon('more')}</button>` : followButton(post.by)}</header>
    ${post.text ? `<p>${e(post.text)}</p>` : ''}${media(post)}${trade(post.have, post.want)}
    <div class="acts"><button class="ghost ${liked ? 'liked' : ''}" data-act="like" data-id="${post.id}">${icon('heart', 19)} ${(post.likes || 0) + (liked ? 1 : 0)}</button><button class="ghost" data-act="share" data-id="${post.by}">${icon('share', 19)} Share</button></div>
    ${mine ? '' : `<div class="row"><button class="primary" data-act="offerSheet" data-id="${post.by}" data-want="${e(post.have || '')}">Make an offer</button><a class="btn ib" href="#/chat/${post.by}" aria-label="Message">${icon('chat')}</a></div>`}
  </article>`;
}
const advert = (item) => `<div class="advert ${item.art || 'v'}">${media({ ...item, art: null }, 'fill')}<span class="label">${e(item.label)}</span><div><h2>${e(item.title)}</h2><small>${e(biz(item.by).name)} · wants ${e(item.want)}</small></div></div>`;
const empty = (art, title, text, action = '') => `<div class="empty"><img src="assets/${art}.svg" alt=""><b>${title}</b><small>${text}</small>${action}</div>`;

const liveStatuses = () => state.statuses.filter((s) => isLive(s) && (s.by === 'me' || state.following.includes(s.by))).sort((a, b) => b.at - a.at);

const views = {
  home() {
    const filter = state.filter;
    let posts = [...state.posts].sort((a, b) => b.at - a.at);
    if (filter === 'following') posts = posts.filter((p) => p.by === 'me' || state.following.includes(p.by));
    if (filter === 'near') posts = posts.filter((p) => biz(p.by).city.toLowerCase() === state.me.city.toLowerCase());
    if (filter === 'videos') posts = posts.filter((p) => p.kind === 'video');
    const owners = [...new Set(liveStatuses().map((s) => s.by).filter((id) => id !== 'me'))];
    return `<header class="top brand"><img src="assets/icon.svg" alt=""><div><h1>Swapo</h1><small>by Rizqen International</small></div><a class="btn ib" href="#/alerts" aria-label="Notifications">${icon('bell')}</a></header>
      <div class="glass ring"><a href="#/new/status"><span class="av add" style="--s:52px">+</span><small>Status</small></a>
      ${liveStatuses().some((s) => s.by === 'me') ? `<a href="#/status/me">${avatar('me', 52)}<small>You</small></a>` : ''}
      ${owners.map((id) => `<a href="#/status/${id}">${avatar(id, 52)}<small>${e(biz(id).name.split(' ')[0])}</small></a>`).join('')}</div>
      <div class="head"><b>Showcase</b><a href="#/match">Swapo Match</a></div><div class="rail">${state.showcase.map((c) => `<a href="#/b/${c.by}">${advert(c)}</a>`).join('')}</div>
      ${tabs([['all', 'All'], ['following', 'Following'], ['near', 'Near you'], ['videos', 'Videos']], filter, 'filter')}
      ${posts.length ? posts.map(postCard).join('') : empty('empty-posts', 'Nothing here yet', 'Follow more businesses or post something.')}${nav('home')}`;
  },

  explore() {
    return `${top('Explore', 'Find businesses and products')}<input id="search" class="field" type="search" placeholder="Search by name, product or city" aria-label="Search" value="${e(query)}"><div id="results">${results(query)}</div>${nav('explore')}`;
  },

  new(type = 'post') {
    const names = { post: 'Post', status: 'Status', showcase: 'Showcase' };
    if (!names[type]) type = 'post';
    return `${top('New ' + names[type].toLowerCase())}<div class="tabs">${Object.entries(names).map(([k, v]) => `<a class="${k === type ? 'on' : ''}" href="#/new/${k}">${v}</a>`).join('')}</div>
    <form data-form="${type}">
      <label class="drop">${icon('cam', 28)}<span id="picked">Add a photo or video</span><small>Videos up to 60 seconds and 50 MB</small><input type="file" name="file" accept="image/*,video/*"></label>
      <div id="preview"></div>
      ${type === 'showcase'
        ? '<input class="field" name="title" placeholder="Product name" required maxlength="40"><input class="field" name="want" placeholder="What you want in exchange" required maxlength="40"><select class="field" name="label" aria-label="Label"><option>Best seller</option><option>Popular</option><option>New</option></select>'
        : `<textarea class="field" name="text" placeholder="${type === 'status' ? 'What is happening today?' : 'Say something about it'}" maxlength="300" rows="3"></textarea>`}
      ${type === 'post' ? '<input class="field" name="have" placeholder="I have" maxlength="40"><input class="field" name="want" placeholder="I want" maxlength="40">' : ''}
      <button class="primary big">${type === 'status' ? 'Share for 24 hours' : type === 'showcase' ? 'Add to showcase' : 'Post'}</button>
    </form>${nav('new')}`;
  },

  chats() {
    const ids = Object.keys(state.chats);
    return `${top('Chats')}${ids.length ? ids.map((id) => {
      const last = state.chats[id].at(-1);
      return `<a class="glass person" href="#/chat/${id}">${avatar(id, 46)}<div><b>${e(biz(id).name)}</b><small>${e(last.text || (last.offer ? 'Exchange offer' : last.meet ? 'Meeting plan' : 'Photo or video'))}</small></div><small>${ago(last.at)}</small></a>`;
    }).join('') : empty('empty-chats', 'No messages yet', 'Open a business profile to start a chat.')}${nav('chats')}`;
  },

  chat(id) {
    if (!SAMPLES.some((b) => b.id === id)) return views.chats();
    const list = state.chats[id] || [];
    return `${top(biz(id).name, 'Sample business, it will not reply')}<div class="msgs">${list.map((m, i) => {
      const side = m.from === 'me' ? 'me' : '';
      if (m.offer) {
        const theirs = m.from !== 'me';
        return `<div class="glass offer"><small>${theirs ? 'Their offer' : 'Your offer'}</small>${trade(m.offer.give, m.offer.get, 'You give', 'You get')}
          ${m.offer.state === 'open' && theirs ? `<div class="row"><button class="primary" data-act="answer" data-id="${id}" data-i="${i}" data-state="accepted">Accept</button><button class="btn" data-act="answer" data-id="${id}" data-i="${i}" data-state="declined">Decline</button></div>` : `<small class="state">${m.offer.state === 'open' ? 'Waiting for an answer' : e(m.offer.state)}</small>`}</div>`;
      }
      if (m.meet) return `<div class="glass meet ${side}">${icon('pin', 22)}<div><b>Meet face to face</b><small>${e(m.meet.when)} · ${e(m.meet.where)}</small></div></div>`;
      if (m.media) return `<div class="clip ${side}">${media(m)}</div>`;
      return `<div class="msg ${side}">${e(m.text)}<small>${ago(m.at)}</small></div>`;
    }).join('') || empty('meet-up', 'Say hello', 'Agree on the goods, then meet in a busy public place.')}</div>
    <div class="quick"><button class="chip" data-act="offerSheet" data-id="${id}">Make an offer</button><button class="chip" data-act="meetSheet" data-id="${id}">Plan a meeting</button></div>
    <form class="compose glass" data-form="message" data-id="${id}"><label class="ib btn" aria-label="Send a photo or video">${icon('cam')}<input type="file" name="file" accept="image/*,video/*"></label><input name="text" placeholder="Write a message" aria-label="Message" autocomplete="off" maxlength="500"><button class="primary ib" aria-label="Send">${icon('send', 18)}</button></form>`;
  },

  me(tab) { return profile('me', tab); },
  b(id, tab) { return profile(SAMPLES.some((s) => s.id === id) ? id : 'me', tab); },

  edit() {
    const m = state.me;
    return `${top('Edit profile')}<form data-form="profile">
      <label class="banner" style="height:140px"><img ${m.banner ? `data-media="${e(m.banner)}"` : 'src="assets/banner-default.svg"'} alt="Banner"><span>${icon('cam', 17)} Banner</span><input type="file" name="banner" accept="image/*"></label>
      <label class="face">${avatar('me', 88)}<span>${icon('cam', 16)}</span><input type="file" name="photo" accept="image/*" aria-label="Profile photo"></label>
      ${[['name', 'Business name', 40], ['trade', 'What you do', 40], ['city', 'City', 30], ['place', 'Area or market', 60], ['about', 'About', 160]].map(([k, label, max]) => `<label class="lab">${label}<input class="field" name="${k}" value="${e(m[k])}" maxlength="${max}" ${k === 'name' || k === 'city' ? 'required' : ''}></label>`).join('')}
      <button class="primary big">Save</button></form>
      <div class="head"><b>Settings</b></div>
      <button class="btn big" data-act="theme">Switch to ${state.theme === 'dark' ? 'light' : 'dark'} mode</button>
      <button class="btn big danger" data-act="reset">Delete my data from this phone</button>
      <p class="note">This first version saves everything on this phone only. Other people cannot see it until accounts are added.</p>`;
  },

  followers(id, tab = 'followers') {
    const owner = id === 'me';
    if (!owner && !SAMPLES.some((b) => b.id === id)) return views.me();
    const mine = state.following.includes(id) ? ['me'] : [];
    const list = owner ? (tab === 'following' ? state.following : state.followers) : tab === 'following' ? [] : mine;
    return `${top(owner ? 'Your people' : biz(id).name)}<div class="tabs"><a class="${tab === 'followers' ? 'on' : ''}" href="#/followers/${id}/followers">Followers</a><a class="${tab === 'following' ? 'on' : ''}" href="#/followers/${id}/following">Following</a></div>
      ${list.map((pid) => `<div class="glass person"><a href="#/${pid === 'me' ? 'me' : 'b/' + pid}">${avatar(pid, 44)}</a><div><b>${e(biz(pid).name)}</b><small>${e(biz(pid).city)}</small></div>${pid === 'me' ? '<small>You</small>' : followButton(pid)}${owner && tab === 'followers' ? `<button class="ghost" data-act="removeFollower" data-id="${pid}" aria-label="Remove follower">✕</button>` : ''}</div>`).join('') || '<p class="note">No one here yet.</p>'}${nav('me')}`;
  },

  status(id, index = 0) {
    const list = state.statuses.filter((s) => s.by === id && isLive(s)).sort((a, b) => a.at - b.at);
    const i = Math.min(Number(index) || 0, list.length - 1);
    const s = list[i];
    if (!s) return views.home();
    return `<div class="viewer"><div class="bars">${list.map((_, n) => `<i class="${n <= i ? 'on' : ''}"></i>`).join('')}</div>${top(biz(id).name, ago(s.at))}
      <a class="stage" href="#/${i + 1 < list.length ? `status/${id}/${i + 1}` : 'home'}">${s.media ? '' : `<h2>${e(s.text)}</h2>`}</a>
      ${s.media ? `${media(s)}<p>${e(s.text)}</p>` : ''}
      ${id === 'me' ? `<button class="btn big danger" data-act="deleteStatus" data-id="${s.id}">Delete status</button>` : `<a class="primary big" href="#/chat/${id}">Reply</a>`}</div>`;
  },

  match() {
    const matches = findMatches(state.wanted, SAMPLES);
    return `${top('Swapo Match', 'Find someone to exchange with')}
      <form data-form="wanted" class="glass pad"><input class="field" name="have" placeholder="I have (for example, lace)" required maxlength="40"><input class="field" name="want" placeholder="I want (for example, Ankara)" required maxlength="40"><button class="primary big">Find a match</button></form>
      ${state.wanted.map((w, i) => `<div class="glass person"><div><b>${e(w.have)} for ${e(w.want)}</b></div><button class="ghost" data-act="removeWanted" data-id="${i}" aria-label="Remove">✕</button></div>`).join('')}
      <div class="head"><b>Matches</b></div>
      ${matches.map((m) => `<article class="card"><header>${avatar(m.business.id)}<a class="who" href="#/b/${m.business.id}"><b>${e(m.business.name)}</b><small>${e(m.business.place)}</small></a></header>${trade(m.mine.have, m.theirs.have, 'You give', 'You get')}<div class="row"><button class="primary" data-act="offerSheet" data-id="${m.business.id}" data-want="${e(m.theirs.have)}">Make an offer</button></div></article>`).join('') || `<p class="note">${state.wanted.length ? 'No match yet. We check both sides: they must have what you want and want what you have.' : 'Add what you have and what you want.'}</p>`}${nav('home')}`;
  },

  alerts() {
    const items = [
      ...state.posts.filter((p) => state.following.includes(p.by)).map((p) => ({ at: p.at, by: p.by, text: p.kind === 'video' ? 'posted a video' : 'posted an update', to: 'b/' + p.by })),
      ...state.statuses.filter((s) => isLive(s) && state.following.includes(s.by)).map((s) => ({ at: s.at, by: s.by, text: 'added a status', to: 'status/' + s.by })),
    ].sort((a, b) => b.at - a.at);
    return `${top('Notifications')}${items.map((n) => `<a class="glass person" href="#/${n.to}">${avatar(n.by, 42)}<div><b>${e(biz(n.by).name)} ${n.text}</b><small>${ago(n.at)}</small></div></a>`).join('') || '<p class="note">Nothing new.</p>'}${nav('home')}`;
  },
};

function profile(id, tab = 'all') {
  const b = biz(id); const owner = id === 'me';
  const posts = state.posts.filter((p) => p.by === id).sort((a, c) => (c.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || c.at - a.at);
  const followers = owner ? state.followers.length : state.following.includes(id) ? 1 : 0;
  const following = owner ? state.following.length : 0;
  const adverts = state.showcase.filter((c) => c.by === id);
  const shown = posts.filter((p) => tab === 'all' || p.kind === tab.slice(0, -1));
  const body = tab === 'showcase'
    ? `${adverts.map((c) => `${advert(c)}${owner ? `<button class="ghost remove" data-act="removeAdvert" data-id="${c.id}">Remove</button>` : `<button class="btn big" data-act="offerSheet" data-id="${id}" data-want="${e(c.title)}">Make an offer</button>`}`).join('') || '<p class="note">No showcase yet.</p>'}${owner ? '<a class="addbox" href="#/new/showcase">+ Add a product to your showcase</a>' : ''}`
    : shown.map(postCard).join('') || empty('empty-posts', 'No posts yet', owner ? 'Share your first photo or video.' : 'Check back soon.', owner ? '<a class="primary" href="#/new">Create a post</a>' : '');
  return `<div class="banner"><img ${b.banner ? `data-media="${e(b.banner)}"` : 'src="assets/banner-default.svg"'} alt=""></div>
    <div class="glass profile">${avatar(id, 80)}<h1>${e(b.name)}</h1><small>${e(b.trade)} · ${e(b.place || b.city)}</small>${b.about ? `<p>${e(b.about)}</p>` : ''}
    <div class="stats"><a href="#/followers/${id}/followers"><b>${followers}</b><small>Followers</small></a><a href="#/followers/${id}/following"><b>${following}</b><small>Following</small></a><div><b>${posts.length}</b><small>Posts</small></div></div>
    <div class="row">${owner ? `<a class="primary" href="#/edit">Edit profile</a><button class="btn" data-act="share" data-id="me">Share</button>` : `${followButton(id)}<a class="btn" href="#/chat/${id}">Message</a>`}</div></div>
    <div class="tabs">${[['all', 'All'], ['videos', 'Videos'], ['photos', 'Photos'], ['showcase', 'Showcase']].map(([k, label]) => `<a class="${k === tab ? 'on' : ''}" href="#/${owner ? 'me' : 'b/' + id}/${k}">${label}</a>`).join('')}</div>${body}${nav(owner ? 'me' : 'explore')}`;
}

function results(query) {
  const q = query.trim().toLowerCase();
  const list = SAMPLES.filter((b) => !q || [b.name, b.trade, b.city, b.place, ...b.items.flatMap((i) => [i.have, i.want])].join(' ').toLowerCase().includes(q));
  return list.map((b) => `<div class="glass person"><a href="#/b/${b.id}">${avatar(b.id, 46)}</a><a class="who" href="#/b/${b.id}"><b>${e(b.name)}</b><small>${e(b.city)} · has ${e(b.items[0].have)}</small></a>${followButton(b.id)}</div>`).join('') || '<p class="note">No business matches that search.</p>';
}

function welcome() {
  return `<div class="welcome"><img class="logo" src="assets/logo-dark.svg" alt="Swapo"><img src="assets/welcome.svg" alt=""><h1>Meet. Follow. Exchange.</h1><p>Where business owners find each other and swap goods face to face.</p>
    <form data-form="join"><input class="field" name="name" placeholder="Business name" required maxlength="40"><input class="field" name="trade" placeholder="What you sell or do" required maxlength="40"><input class="field" name="city" placeholder="Your city" required maxlength="30"><button class="primary big">Create my business page</button></form>
    <small>A product of Rizqen International. This preview saves on your phone only and shows sample businesses.</small></div>`;
}

async function fillMedia() {
  for (const el of document.querySelectorAll('[data-media]')) {
    const url = await mediaUrl(el.dataset.media).catch(() => '');
    if (url) el.src = url;
  }
}

function render(keepScroll = false) {
  const y = window.scrollY;
  document.documentElement.dataset.theme = state?.theme || 'dark';
  sheet.innerHTML = '';
  if (!state) app.innerHTML = welcome();
  else {
    const [name = 'home', ...args] = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    app.innerHTML = (Object.hasOwn(views, name) ? views[name] : views.home)(...args);
    app.dataset.view = name;
  }
  fillMedia();
  window.scrollTo(0, keepScroll ? y : app.dataset.view === 'chat' ? document.body.scrollHeight : 0);
}

// Photos are shrunk before saving. Videos are checked for size and length.
async function prepare(file) {
  if (file.type.startsWith('video/')) {
    if (file.size > 50 * 1024 * 1024) throw new Error('That video is over 50 MB.');
    const seconds = await new Promise((resolve) => {
      const v = document.createElement('video');
      v.preload = 'metadata';
      v.onloadedmetadata = () => { resolve(v.duration); URL.revokeObjectURL(v.src); };
      v.onerror = () => resolve(null);
      v.src = URL.createObjectURL(file);
    });
    if (seconds === null) throw new Error('This video cannot be played here.');
    if (seconds > 61) throw new Error('Videos can be up to 60 seconds.');
    return { blob: file, kind: 'video' };
  }
  if (!file.type.startsWith('image/')) throw new Error('Choose a photo or a video.');
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error('This photo cannot be opened.'); });
  const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(bitmap.width * scale), height: Math.round(bitmap.height * scale) });
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
  return { blob, kind: 'photo' };
}
async function attach(file) {
  if (!file?.size) return {};
  const { blob, kind } = await prepare(file);
  return { media: await putMedia(blob), kind };
}
const send = (id, message) => { (state.chats[id] ||= []).push({ from: 'me', at: Date.now(), ...message }); commit(); };

function openSheet(title, form, id, fields) {
  sheet.innerHTML = `<div class="dim" data-act="close"></div><form class="panel" data-form="${form}" data-id="${id}"><b>${title}</b>${fields}<button class="primary big">Send</button><button type="button" class="btn big" data-act="close">Cancel</button></form>`;
}

const actions = {
  back: () => (history.length > 1 ? history.back() : go('/home')),
  close: () => { sheet.innerHTML = ''; },
  follow: (id) => { state.following = toggle(state.following, id); },
  like: (id) => { state.likes = toggle(state.likes, id); },
  filter: (id) => { state.filter = id; },
  theme: () => { state.theme = state.theme === 'dark' ? 'light' : 'dark'; },
  removeFollower: (id) => { state.followers = state.followers.filter((x) => x !== id); },
  removeWanted: (i) => { state.wanted.splice(Number(i), 1); },
  removeAdvert: (id) => { state.showcase = state.showcase.filter((c) => c.id !== id); },
  deleteStatus: (id) => { state.statuses = state.statuses.filter((s) => s.id !== id); go('/home'); },
  answer: (id, el) => { state.chats[id][Number(el.dataset.i)].offer.state = el.dataset.state; },
  share: async (id) => {
    const text = `${biz(id).name} on Swapo`;
    try {
      if (navigator.share) await navigator.share({ title: 'Swapo', text, url: location.origin });
      else { await navigator.clipboard.writeText(`${text} ${location.origin}`); toast('Link copied'); }
    } catch { /* the person closed the share menu */ }
    return false;
  },
  reset: () => { if (confirm('Delete your profile, posts and chats from this phone?')) { reset(); state = null; go('/'); render(); } return false; },
  offerSheet: (id, el) => { openSheet(`Offer to ${e(biz(id).name)}`, 'offer', id, `<input class="field" name="give" placeholder="You give" required maxlength="60"><input class="field" name="get" placeholder="You get" value="${e(el.dataset.want || '')}" required maxlength="60">`); return false; },
  meetSheet: (id) => { openSheet('Plan a meeting', 'meet', id, '<input class="field" name="when" placeholder="Day and time" required maxlength="40"><input class="field" name="where" placeholder="A busy public place" required maxlength="60">'); return false; },
  postMenu: (id) => {
    const post = state.posts.find((p) => p.id === id);
    sheet.innerHTML = `<div class="dim" data-act="close"></div><div class="panel"><b>This post</b><button class="btn big" data-act="pinPost" data-id="${id}">${post.pinned ? 'Unpin' : 'Pin to top'}</button><button class="btn big danger" data-act="deletePost" data-id="${id}">Delete</button><button class="btn big" data-act="close">Cancel</button></div>`;
    return false;
  },
  pinPost: (id) => { const p = state.posts.find((x) => x.id === id); p.pinned = !p.pinned; },
  deletePost: (id) => { if (!confirm('Delete this post?')) return false; state.posts = state.posts.filter((p) => p.id !== id); return undefined; },
};

const forms = {
  join(data) {
    state = seed({ name: data.name, trade: data.trade, city: data.city, place: '', about: '', color: 'v' });
    commit(); go('/me'); render();
  },
  async post(data) {
    const file = await attach(data.file);
    if (!file.media && !data.text) throw new Error('Add a photo, a video or some words.');
    state.posts.push({ id: 'p' + Date.now(), by: 'me', at: Date.now(), text: data.text, have: data.have, want: data.want, ...file });
    commit(); go('/me');
  },
  async status(data) {
    const file = await attach(data.file);
    if (!file.media && !data.text) throw new Error('Add a photo, a video or some words.');
    state.statuses.push({ id: 't' + Date.now(), by: 'me', at: Date.now(), text: data.text, ...file });
    commit(); go('/home');
  },
  async showcase(data) {
    const file = await attach(data.file);
    state.showcase.push({ id: 'c' + Date.now(), by: 'me', title: data.title, want: data.want, label: data.label, art: 'v', ...file });
    commit(); go('/me/showcase');
  },
  async profile(data) {
    for (const key of ['photo', 'banner']) {
      const file = await attach(data[key]);
      if (file.kind === 'video') throw new Error('Choose a photo for this.');
      if (file.media) state.me[key] = file.media;
    }
    for (const key of ['name', 'trade', 'city', 'place', 'about']) state.me[key] = data[key];
    commit(); go('/me'); toast('Profile saved');
  },
  async message(data, id) {
    const file = await attach(data.file);
    if (file.media) send(id, file);
    if (data.text) send(id, { text: data.text });
    render();
  },
  offer(data, id) { send(id, { offer: { give: data.give, get: data.get, state: 'open' } }); go('/chat/' + id); render(); },
  meet(data, id) { send(id, { meet: { when: data.when, where: data.where } }); render(); },
  wanted(data) { state.wanted.push({ have: data.have, want: data.want }); commit(); render(); },
};

document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-act]');
  if (!el) return;
  event.preventDefault();
  const act = el.dataset.act;
  const result = actions[act](el.dataset.id, el);
  if (result === false || result instanceof Promise || act === 'back' || act === 'close') return;
  commit(); render(true);
});

document.addEventListener('submit', async (event) => {
  const form = event.target.closest('[data-form]');
  if (!form) return;
  event.preventDefault();
  const data = {};
  for (const [key, value] of new FormData(form)) data[key] = typeof value === 'string' ? value.trim() : value;
  const button = form.querySelector('button:not([type=button])');
  if (button.disabled) return;
  button.disabled = true;
  try { await forms[form.dataset.form](data, form.dataset.id); }
  catch (error) { toast(error.message || 'That did not work. Please try again.'); }
  button.disabled = false;
});

document.addEventListener('input', (event) => {
  if (event.target.id === 'search') { query = event.target.value; document.getElementById('results').innerHTML = results(query); fillMedia(); }
});

document.addEventListener('change', (event) => {
  const input = event.target;
  if (input.type !== 'file' || !input.files[0]) return;
  const file = input.files[0];
  const form = input.closest('form');
  if (form.dataset.form === 'message') { form.requestSubmit(); return; }
  const url = URL.createObjectURL(file);
  if (form.dataset.form === 'profile') {
    const target = input.name === 'banner' ? input.parentElement.querySelector('img') : input.parentElement.querySelector('.av');
    if (input.name === 'banner') { target.removeAttribute('data-media'); target.src = url; }
    else target.innerHTML = `<img src="${url}" alt="">`;
    return;
  }
  document.getElementById('picked').textContent = file.name;
  document.getElementById('preview').innerHTML = file.type.startsWith('video/') ? `<video class="media" src="${url}" controls playsinline></video>` : `<img class="media" src="${url}" alt="Preview">`;
});

window.addEventListener('hashchange', () => render());
render();
