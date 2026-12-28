import { load, save, reset, putMedia, mediaUrl } from './store.js';
import { SAMPLES, GROUPS, seed, upgrade } from './data.js';
import { findMatches, isLive, toggle, ago, escapeHtml as e } from './logic.js';

let state = upgrade(load());
const systemTheme = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
let guestTheme = systemTheme;
const theme = () => state?.theme || guestTheme;
const themeButton = () => `<button class="btn ib" data-act="theme" aria-label="Switch to ${theme() === 'dark' ? 'light' : 'dark'} mode">${icon(theme() === 'dark' ? 'sun' : 'moon', 18)}</button>`;
let query = '';
let videoFeed = 'all';
let muted = true;
let replying = null; // { thread, text }
let recorder = null;
let chatQuery = '';
const app = document.getElementById('app');
const sheet = document.getElementById('sheet');

const PATHS = {
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', chat: '<path d="M4 5h16v11H9l-5 4z"/>', shop: '<path d="M4 9l2-5h12l2 5M5 9v11h14V9M9 20v-6h6v6"/>',
  swap: '<path d="M5 9h13l-3-3M19 15H6l3 3"/>', bell: '<path d="M6 17v-6a6 6 0 0112 0v6l2 1H4zM10 21h4"/>', back: '<path d="M15 5l-7 7 7 7"/>',
  send: '<path d="M4 12l16-8-6 16-3-6z"/>', pin: '<path d="M12 21s7-6 7-12a7 7 0 10-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="9" r="2"/>',
  cam: '<path d="M4 8h4l2-3h4l2 3h4v11H4z"/><circle cx="12" cy="13" r="3.5"/>', heart: '<path d="M12 20s-8-5-8-11a4.500 4.500 0 018-3 4.500 4.500 0 018 3c0 6-8 11-8 11z"/>',
  video: '<path d="M4 4h16v16H4zM10 9l5 3-5 3z"/>', save: '<path d="M6 4h12v16l-6-4-6 4z"/>', repost: '<path d="M4 11V8h13l-3-3M20 13v3H7l3 3"/>',
  mic: '<path d="M12 4a3 3 0 00-3 3v4a3 3 0 006 0V7a3 3 0 00-3-3zM6 11a6 6 0 0012 0M12 17v3"/>', sound: '<path d="M4 9h4l5-4v14l-5-4H4zM17 9a4 4 0 010 6"/>', mute: '<path d="M4 9h4l5-4v14l-5-4H4zM17 10l4 4M21 10l-4 4"/>', smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14s1.500 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M19 5l-1.500 1.500M6.500 17.500L5 19"/>', moon: '<path d="M20 14.500A8 8 0 019.500 4 8 8 0 1020 14.500z"/>',
  people: '<circle cx="9" cy="8" r="3.200"/><path d="M3.500 19c0-3.500 2.500-5.500 5.500-5.500s5.500 2 5.500 5.500zM16 5.500a3 3 0 010 5.500M17.500 13.800c2 .7 3 2.500 3 5.200"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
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
const SECTIONS = [['home', 'Home', 'home'], ['explore', 'Businesses', 'people'], ['chats', 'Chats', 'chat'], ['videos', 'Videos', 'video'], ['alerts', 'Notifications', 'bell'], ['match', 'Swapo Match', 'swap']];
const nav = (on) => `<nav class="tabbar" aria-label="Sections">${SECTIONS.map(([path, label, i]) => `<a href="#/${path}" class="${on === path ? 'on' : ''}" aria-label="${label}" ${on === path ? 'aria-current="page"' : ''} title="${label}">${icon(i, 23)}</a>`).join('')}</nav>`;
const tabs = (items, current, act) => `<div class="tabs">${items.map(([key, label]) => `<button class="${key === current ? 'on' : ''}" data-act="${act}" data-id="${key}">${label}</button>`).join('')}</div>`;

const media = (item, cls = '') => {
  if (item.media) {
    if (item.kind === 'audio') return `<audio class="voice" data-media="${e(item.media)}" controls preload="metadata"></audio>`;
    return item.kind === 'video'
      ? `<video class="media ${cls}" data-media="${e(item.media)}" controls playsinline preload="metadata"></video>`
      : `<img class="media ${cls}" data-media="${e(item.media)}" alt="${e(item.text || item.title || 'Product photo')}">`;
  }
  return item.art ? `<div class="media art ${item.art} ${cls}">${icon('shop', 34)}<small>Sample picture</small></div>` : '';
};
const trade = (have, want, a = 'Has', b = 'Wants') => (have || want
  ? `<div class="trade"><div><small>${a}</small><b>${e(have || '-')}</b></div><i>${icon('swap', 17)}</i><div><small>${b}</small><b>${e(want || '-')}</b></div></div>` : '');

const followButton = (id) => `<button class="chip ${state.following.includes(id) ? '' : 'solid'}" data-act="follow" data-id="${id}">${state.following.includes(id) ? 'Following' : 'Follow'}</button>`;

const REACTIONS = { like: '👍', love: '❤️', wow: '😮', thanks: '🙏' };
const findPost = (id) => state.posts.find((p) => p.id === id);
const likeCount = (post) => (post.likes || 0) + (state.reactions[post.id] ? 1 : 0);
const commentCount = (post) => (state.comments[post.id] || []).length;
const reactLabel = (id) => (state.reactions[id] ? `<span class="emoji">${REACTIONS[state.reactions[id]]}</span>` : icon('smile', 19));

function postCard(post) {
  const b = biz(post.by); const mine = post.by === 'me';
  const original = post.ref ? findPost(post.ref) : null;
  const shown = original || post;
  return `<article class="card">
    <header><a href="#/b/${post.by}">${avatar(post.by)}</a><a class="who" href="#/b/${post.by}"><b>${e(b.name)}</b><small>${original ? 'reposted · ' : ''}${e(b.city)} · ${ago(post.at)}</small></a>
    ${mine ? `<button class="ghost ib" data-act="postMenu" data-id="${post.id}" aria-label="Post options">${icon('more')}</button>` : followButton(post.by)}</header>
    ${original ? `<a class="from" href="#/post/${original.id}">From <b>${e(biz(original.by).name)}</b></a>` : ''}
    ${shown.text ? `<p>${e(shown.text)}</p>` : ''}${media(shown)}${trade(shown.have, shown.want)}
    <div class="acts"><button class="ghost ${state.reactions[post.id] ? 'liked' : ''}" data-act="reactSheet" data-id="${post.id}" aria-label="React">${reactLabel(post.id)} ${likeCount(post)}</button><a class="ghost" href="#/post/${post.id}" aria-label="Comments">${icon('chat', 19)} ${commentCount(post)}</a><button class="ghost" data-act="repost" data-id="${shown.id}" aria-label="Repost">${icon('repost', 19)}</button><button class="ghost" data-act="share" data-id="${shown.by}" aria-label="Share">${icon('share', 19)}</button><button class="ghost end ${state.saved.includes(post.id) ? 'liked' : ''}" data-act="savePost" data-id="${post.id}" aria-label="Save">${icon('save', 19)}</button></div>
    ${shown.by === 'me' ? '' : `<div class="row"><button class="primary" data-act="offerSheet" data-id="${shown.by}" data-want="${e(shown.have || '')}">Make an offer</button><a class="btn ib" href="#/chat/${shown.by}" aria-label="Message">${icon('chat')}</a></div>`}
  </article>`;
}

function reel(post) {
  const b = biz(post.by);
  return `<section class="reel" data-post="${post.id}">
    ${post.media ? `<video data-media="${e(post.media)}" loop playsinline muted preload="metadata" aria-label="${e(post.text || 'Video')}"></video><button class="playbtn" data-act="playVideo" aria-label="Play or pause"></button>` : `<div class="fake ${post.art}">${icon('shop', 64)}<small>Sample video</small></div>`}
    <div class="side"><a href="#/b/${post.by}">${avatar(post.by, 48)}</a>
      <button class="${state.reactions[post.id] ? 'liked' : ''}" data-act="like" data-id="${post.id}" aria-label="Like">${icon('heart', 28)}<span>${likeCount(post)}</span></button>
      <a href="#/post/${post.id}" aria-label="Comments">${icon('chat', 28)}<span>${commentCount(post)}</span></a>
      <button class="${state.saved.includes(post.id) ? 'liked' : ''}" data-act="savePost" data-id="${post.id}" aria-label="Save">${icon('save', 28)}<span>Save</span></button>
      <button data-act="share" data-id="${post.by}" aria-label="Share">${icon('share', 28)}<span>Share</span></button></div>
    <div class="caption"><div class="line"><a href="#/b/${post.by}"><b>${e(b.name)}</b></a>${post.by === 'me' ? '' : followButton(post.by)}</div>${post.text ? `<p>${e(post.text)}</p>` : ''}${trade(post.have, post.want)}
      ${post.by === 'me' ? '' : `<button class="primary big" data-act="offerSheet" data-id="${post.by}" data-want="${e(post.have || '')}">Make an offer</button>`}</div>
  </section>`;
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
    return `<header class="top brand"><img src="assets/icon.svg" alt=""><div><h1>Swapo</h1><small>by Rizqen International</small></div><a class="btn ib" href="#/new" aria-label="Create a post">${icon('plus', 18)}</a><a class="btn ib" href="#/explore" aria-label="Search">${icon('search', 18)}</a>${themeButton()}<a class="btn ib" href="#/menu" aria-label="Menu">${icon('menu', 18)}</a></header>
      <div class="composer"><a href="#/me" aria-label="Your business page">${avatar('me', 40)}</a><a class="ask" href="#/new">What do you have to exchange?</a></div>
      <div class="makes"><a href="#/new">${icon('video', 17)} Video</a><a href="#/new">${icon('cam', 17)} Photo</a><a href="#/new/showcase">${icon('shop', 17)} Showcase</a></div>
      <div class="glass ring"><a href="#/new/status"><span class="av add" style="--s:52px">+</span><small>Status</small></a>
      ${liveStatuses().some((s) => s.by === 'me') ? `<a href="#/status/me">${avatar('me', 52)}<small>You</small></a>` : ''}
      ${owners.map((id) => `<a href="#/status/${id}">${avatar(id, 52)}<small>${e(biz(id).name.split(' ')[0])}</small></a>`).join('')}</div>
      <div class="head"><b>Showcase</b><a href="#/match">Swapo Match</a></div><div class="rail">${state.showcase.map((c) => `<a href="#/b/${c.by}">${advert(c)}</a>`).join('')}</div>
      ${tabs([['all', 'All'], ['following', 'Following'], ['near', 'Near you'], ['videos', 'Videos']], filter, 'filter')}
      ${posts.length ? posts.map(postCard).join('') : empty('empty-posts', 'Nothing here yet', 'Follow more businesses or post something.')}${nav('home')}`;
  },

  videos(first) {
    let list = state.posts.filter((p) => p.kind === 'video' && !p.ref).sort((a, b) => b.at - a.at);
    if (videoFeed === 'following') list = list.filter((p) => p.by === 'me' || state.following.includes(p.by));
    if (first) list.sort((a, b) => (b.id === first) - (a.id === first));
    return `<div class="reeltop"><a class="ghost ib" href="#/home" aria-label="Back to home">${icon('back', 22)}</a>${tabs([['all', 'For you'], ['following', 'Following']], videoFeed, 'videoFeed')}<button class="ghost ib" data-act="sound" aria-label="Sound on or off">${icon(muted ? 'mute' : 'sound', 22)}</button></div>
      <div class="reels">${list.map(reel).join('') || empty('empty-posts', 'No videos yet', 'Follow businesses or post a video.')}</div>`;
  },

  post(id) {
    const post = findPost(id);
    if (!post) return views.home();
    const list = state.comments[id] || [];
    return `${top('Comments')}${postCard(post)}
      ${list.map((c) => `<div class="comment">${avatar(c.by, 34)}<div><b>${e(biz(c.by).name)}</b><p>${e(c.text)}</p><small>${ago(c.at)}${c.by === 'me' || post.by === 'me' ? ` · <button class="link" data-act="deleteComment" data-id="${id}" data-c="${c.id}">Delete</button>` : ''}</small></div></div>`).join('') || '<p class="note">Be the first to comment.</p>'}
      <form class="compose glass" data-form="comment" data-id="${id}"><input name="text" placeholder="Write a comment" aria-label="Comment" autocomplete="off" required maxlength="300"><button class="primary ib" aria-label="Send">${icon('send', 18)}</button></form>`;
  },

  menu() {
    const items = [['me', 'shop', 'My business page'], ['saved', 'save', 'Saved posts'], ['me/showcase', 'shop', 'My showcase'], ['followers/me', 'people', 'Followers and following'], ['new/status', 'plus', 'Add a status'], ['edit', 'menu', 'Edit profile and settings']];
    return `${top('Menu')}<a class="glass person" href="#/me">${avatar('me', 46)}<div><b>${e(state.me.name)}</b><small>View your page</small></div></a>${items.map(([path, i, label]) => `<a class="glass person item" href="#/${path}">${icon(i, 20)}<div>${label}</div></a>`).join('')}<button class="btn big" data-act="theme">Switch to ${theme() === 'dark' ? 'light' : 'dark'} mode</button>${nav('menu')}`;
  },

  saved() {
    const list = state.posts.filter((p) => state.saved.includes(p.id)).sort((a, b) => b.at - a.at);
    return `${top('Saved')}${list.map(postCard).join('') || empty('empty-posts', 'Nothing saved', 'Tap the bookmark on any post or video.')}${nav('me')}`;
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

  chats(tab = 'chats') {
    const head = `${top('Chats')}<div class="tabs"><a class="${tab === 'chats' ? 'on' : ''}" href="#/chats">Messages</a><a class="${tab === 'groups' ? 'on' : ''}" href="#/chats/groups">Groups</a></div>`;
    if (tab === 'groups') {
      return `${head}${GROUPS.map((g) => `<div class="glass person"><a href="#/chat/g:${g.id}">${groupAvatar(g)}</a><a class="who" href="#/chat/g:${g.id}"><b>${e(g.name)}</b><small>${e(g.about)} · sample group</small></a><button class="chip ${state.groups.includes(g.id) ? '' : 'solid'}" data-act="joinGroup" data-id="${g.id}">${state.groups.includes(g.id) ? 'Joined' : 'Join'}</button></div>`).join('')}${nav('chats')}`;
    }
    return `${head}<input id="chatSearch" class="field gap" type="search" placeholder="Search chats" aria-label="Search chats" value="${e(chatQuery)}"><div id="chatList">${chatList()}</div>${nav('chats')}`;
  },

  chat(id) {
    const info = threadInfo(id);
    if (!info) return views.chats();
    const list = state.chats[id] || [];
    const group = id.startsWith('g:');
    if (group && !state.groups.includes(id.slice(2))) {
      return `${top(info.name, 'Sample group')}${empty('empty-chats', 'Join to take part', 'Members share offers and news here.', `<button class="primary" data-act="joinGroup" data-id="${id.slice(2)}">Join group</button>`)}`;
    }
    return `${top(info.name, group ? 'Sample group, no one will reply' : 'Sample business, it will not reply', `<button class="ghost ib ${state.pinned.includes(id) ? 'liked' : ''}" data-act="pinChat" data-id="${id}" aria-label="Pin chat">${icon('pin', 20)}</button>`)}<div class="msgs">${list.map((m, i) => bubble(id, m, i)).join('') || empty('meet-up', 'Say hello', 'Agree on the goods, then meet in a busy public place.')}</div>
    ${group ? '' : `<div class="quick"><button class="chip" data-act="offerSheet" data-id="${id}">Make an offer</button><button class="chip" data-act="meetSheet" data-id="${id}">Plan a meeting</button></div>`}
    ${replying?.thread === id ? `<div class="glass replybar"><div><small>Replying to</small>${e(replying.text)}</div><button class="ghost" data-act="cancelReply" aria-label="Cancel reply">✕</button></div>` : ''}
    <form class="compose glass" data-form="message" data-id="${id}"><label class="ib btn" aria-label="Send a photo or video">${icon('cam')}<input type="file" name="file" accept="image/*,video/*"></label><input name="text" placeholder="Write a message" aria-label="Message" autocomplete="off" maxlength="500"><button type="button" class="ib btn mic" data-act="record" data-id="${id}" aria-label="Record a voice note">${icon('mic')}</button><button class="primary ib" aria-label="Send">${icon('send', 18)}</button></form>`;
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
      <button class="btn big" data-act="theme">Switch to ${theme() === 'dark' ? 'light' : 'dark'} mode</button>
      <button class="btn big" data-act="autoplay">Auto-play videos: ${state.autoplay ? 'On' : 'Off (saves data)'}</button>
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
      ${matches.map((m) => `<article class="card"><header>${avatar(m.business.id)}<a class="who" href="#/b/${m.business.id}"><b>${e(m.business.name)}</b><small>${e(m.business.place)}</small></a></header>${trade(m.mine.have, m.theirs.have, 'You give', 'You get')}<div class="row"><button class="primary" data-act="offerSheet" data-id="${m.business.id}" data-want="${e(m.theirs.have)}">Make an offer</button></div></article>`).join('') || `<p class="note">${state.wanted.length ? 'No match yet. We check both sides: they must have what you want and want what you have.' : 'Add what you have and what you want.'}</p>`}${nav('match')}`;
  },

  alerts() {
    const items = [
      ...state.posts.filter((p) => state.following.includes(p.by)).map((p) => ({ at: p.at, by: p.by, text: p.kind === 'video' ? 'posted a video' : 'posted an update', to: 'b/' + p.by })),
      ...state.statuses.filter((s) => isLive(s) && state.following.includes(s.by)).map((s) => ({ at: s.at, by: s.by, text: 'added a status', to: 'status/' + s.by })),
    ].sort((a, b) => b.at - a.at);
    return `${top('Notifications')}${items.map((n) => `<a class="glass person" href="#/${n.to}">${avatar(n.by, 42)}<div><b>${e(biz(n.by).name)} ${n.text}</b><small>${ago(n.at)}</small></div></a>`).join('') || '<p class="note">Nothing new.</p>'}${nav('alerts')}`;
  },
};

function threadInfo(id = '') {
  if (id.startsWith('g:')) { const g = GROUPS.find((x) => x.id === id.slice(2)); return g ? { name: g.name, avatar: groupAvatar(g) } : null; }
  return SAMPLES.some((b) => b.id === id) ? { name: biz(id).name, avatar: avatar(id, 46) } : null;
}
const groupAvatar = (g) => `<span class="av ${g.color}" style="--s:46px">${initials(g.name)}</span>`;
const preview = (m) => m.text || (m.offer ? 'Exchange offer' : m.meet ? 'Meeting plan' : { audio: 'Voice note', video: 'Video', photo: 'Photo' }[m.kind] || 'Message');

function chatList() {
  const q = chatQuery.trim().toLowerCase();
  const rows = Object.keys(state.chats)
    .filter((id) => threadInfo(id) && state.chats[id].length && (!id.startsWith('g:') || state.groups.includes(id.slice(2))))
    .filter((id) => !q || [threadInfo(id).name, ...state.chats[id].map((m) => m.text || '')].join(' ').toLowerCase().includes(q))
    .sort((a, b) => state.pinned.includes(b) - state.pinned.includes(a) || state.chats[b].at(-1).at - state.chats[a].at(-1).at);
  return rows.map((id) => {
    const last = state.chats[id].at(-1); const info = threadInfo(id);
    return `<a class="glass person" href="#/chat/${id}">${info.avatar}<div><b>${e(info.name)}</b><small>${e(preview(last))}</small></div><small>${state.pinned.includes(id) ? 'Pinned · ' : ''}${ago(last.at)}</small></a>`;
  }).join('') || empty('empty-chats', 'No messages', 'Open a business profile to start a chat.');
}

function bubble(id, m, i) {
  const side = m.from === 'me' ? 'me' : '';
  const menu = `<button class="ghost menu" data-act="messageMenu" data-id="${id}" data-i="${i}" aria-label="Message options">${icon('more', 16)}</button>`;
  let body;
  if (m.offer) {
    const theirs = m.from !== 'me';
    body = `<div class="glass offer"><small>${theirs ? 'Their offer' : 'Your offer'}</small>${trade(m.offer.give, m.offer.get, 'You give', 'You get')}
      ${m.offer.state === 'open' && theirs ? `<div class="row"><button class="primary" data-act="answer" data-id="${id}" data-i="${i}" data-state="accepted">Accept</button><button class="btn" data-act="answer" data-id="${id}" data-i="${i}" data-state="declined">Decline</button></div>` : `<small class="state">${m.offer.state === 'open' ? 'Waiting for an answer' : e(m.offer.state)}</small>`}</div>`;
  } else if (m.meet) body = `<div class="glass meet">${icon('pin', 22)}<div><b>Meet face to face</b><small>${e(m.meet.when)} · ${e(m.meet.where)}</small></div></div>`;
  else if (m.media) body = `<div class="clip ${m.kind}">${media(m)}</div>`;
  else body = `<div class="msg ${side}">${m.by ? `<em>${e(biz(m.by).name)}</em>` : ''}${m.forwarded ? '<em>Forwarded</em>' : ''}${m.reply ? `<blockquote>${e(m.reply)}</blockquote>` : ''}${e(m.text)}<small>${ago(m.at)}</small></div>`;
  return `<div class="line-msg ${side}">${body}${menu}</div>`;
}

function profile(id, tab = 'all') {
  const b = biz(id); const owner = id === 'me';
  const posts = state.posts.filter((p) => p.by === id).sort((a, c) => (c.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || c.at - a.at);
  const followers = owner ? state.followers.length : state.following.includes(id) ? 1 : 0;
  const following = owner ? state.following.length : 0;
  const adverts = state.showcase.filter((c) => c.by === id);
  const shown = posts.filter((p) => tab === 'all' || p.kind === tab.slice(0, -1));
  const savedLink = owner ? `<a class="btn big" href="#/saved">${icon('save', 18)} Saved posts</a>` : '';
  const body = tab === 'showcase'
    ? `${adverts.map((c) => `${advert(c)}${owner ? `<button class="ghost remove" data-act="removeAdvert" data-id="${c.id}">Remove</button>` : `<button class="btn big" data-act="offerSheet" data-id="${id}" data-want="${e(c.title)}">Make an offer</button>`}`).join('') || '<p class="note">No showcase yet.</p>'}${owner ? '<a class="addbox" href="#/new/showcase">+ Add a product to your showcase</a>' : ''}`
    : shown.map(postCard).join('') || empty('empty-posts', 'No posts yet', owner ? 'Share your first photo or video.' : 'Check back soon.', owner ? '<a class="primary" href="#/new">Create a post</a>' : '');
  return `<div class="banner"><img ${b.banner ? `data-media="${e(b.banner)}"` : 'src="assets/banner-default.svg"'} alt=""></div>
    <div class="glass profile">${avatar(id, 80)}<h1>${e(b.name)}</h1><small>${e(b.trade)} · ${e(b.place || b.city)}</small>${b.about ? `<p>${e(b.about)}</p>` : ''}
    <div class="stats"><a href="#/followers/${id}/followers"><b>${followers}</b><small>Followers</small></a><a href="#/followers/${id}/following"><b>${following}</b><small>Following</small></a><div><b>${posts.length}</b><small>Posts</small></div></div>
    <div class="row">${owner ? `<a class="primary" href="#/edit">Edit profile</a><button class="btn" data-act="share" data-id="me">Share</button>` : `${followButton(id)}<a class="btn" href="#/chat/${id}">Message</a>`}</div>${savedLink}</div>
    <div class="tabs">${[['all', 'All'], ['videos', 'Videos'], ['photos', 'Photos'], ['showcase', 'Showcase']].map(([k, label]) => `<a class="${k === tab ? 'on' : ''}" href="#/${owner ? 'me' : 'b/' + id}/${k}">${label}</a>`).join('')}</div>${body}${nav(owner ? 'me' : 'home')}`;
}

function results(query) {
  const q = query.trim().toLowerCase();
  const list = SAMPLES.filter((b) => !q || [b.name, b.trade, b.city, b.place, ...b.items.flatMap((i) => [i.have, i.want])].join(' ').toLowerCase().includes(q));
  return list.map((b) => `<div class="glass person"><a href="#/b/${b.id}">${avatar(b.id, 46)}</a><a class="who" href="#/b/${b.id}"><b>${e(b.name)}</b><small>${e(b.city)} · has ${e(b.items[0].have)}</small></a>${followButton(b.id)}</div>`).join('') || '<p class="note">No business matches that search.</p>';
}

function welcome() {
  return `<div class="welcome"><div class="corner">${themeButton()}</div><img class="logo" src="assets/logo-dark.svg" alt="Swapo"><img src="assets/welcome.svg" alt=""><h1>Meet. Follow. Exchange.</h1><p>Where business owners find each other and swap goods face to face.</p>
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
  const reelY = document.querySelector('.reels')?.scrollTop || 0;
  document.documentElement.dataset.theme = theme();
  document.querySelector('meta[name=theme-color]').content = theme() === 'light' ? '#ffffff' : '#0f0f14';
  sheet.innerHTML = '';
  if (!state) app.innerHTML = welcome();
  else {
    const [name = 'home', ...args] = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    app.innerHTML = (Object.hasOwn(views, name) ? views[name] : views.home)(...args);
    app.dataset.view = name;
  }
  const bar = app.querySelector('.tabbar');
  if (bar) { const brand = app.querySelector('header.brand'); if (brand) brand.after(bar); else app.prepend(bar); }
  fillMedia();
  if (keepScroll && reelY) document.querySelector('.reels')?.scrollTo({ top: reelY, behavior: 'instant' });
  watchVideos();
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
const send = (id, message) => {
  const reply = replying?.thread === id ? replying.text : undefined;
  replying = null;
  (state.chats[id] ||= []).push({ from: 'me', at: Date.now(), reply, ...message }); commit();
};

function stopRecording(discard = false) {
  if (!recorder) return;
  recorder.discard = discard;
  recorder.stop();
}
async function record(id) {
  if (recorder) { stopRecording(); return; }
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { toast('Voice notes do not work in this browser.'); return; }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
  catch { toast('Allow the microphone to record a voice note.'); return; }
  if (recorder || location.hash !== '#/chat/' + id) { stream.getTracks().forEach((t) => t.stop()); return; }
  const rec = new MediaRecorder(stream); const parts = [];
  const limit = setTimeout(() => stopRecording(), 120000);
  rec.ondataavailable = (event) => parts.push(event.data);
  rec.onstop = async () => {
    clearTimeout(limit); stream.getTracks().forEach((t) => t.stop()); recorder = null;
    if (rec.discard || !parts.length) return;
    try { send(id, { kind: 'audio', media: await putMedia(new Blob(parts, { type: rec.mimeType })) }); render(); }
    catch { toast('That voice note was not saved.'); }
  };
  recorder = rec; rec.start();
  document.querySelector('.mic')?.classList.add('recording');
  toast('Recording. Tap the microphone again to send.');
}

let watcher;
function watchVideos() {
  watcher?.disconnect();
  const videos = document.querySelectorAll('.reel video');
  if (!videos.length) return;
  watcher = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      const v = target.querySelector('video');
      if (!v) continue;
      v.muted = muted;
      if (isIntersecting && state.autoplay) v.play().catch(() => {});
      else v.pause();
    }
  }, { threshold: 0.6 });
  document.querySelectorAll('.reel').forEach((r) => watcher.observe(r));
}

function openSheet(title, form, id, fields) {
  sheet.innerHTML = `<div class="dim" data-act="close"></div><form class="panel" data-form="${form}" data-id="${id}"><b>${title}</b>${fields}<button class="primary big">Send</button><button type="button" class="btn big" data-act="close">Cancel</button></form>`;
}

const actions = {
  back: () => (history.length > 1 ? history.back() : go('/home')),
  close: () => { sheet.innerHTML = ''; },
  follow: (id) => { state.following = toggle(state.following, id); },
  like: (id) => { if (state.reactions[id]) delete state.reactions[id]; else state.reactions[id] = 'love'; },
  react: (id, el) => { if (state.reactions[id] === el.dataset.r) delete state.reactions[id]; else state.reactions[id] = el.dataset.r; },
  reactSheet: (id) => { sheet.innerHTML = `<div class="dim" data-act="close"></div><div class="panel"><b>React</b><div class="reacts">${Object.entries(REACTIONS).map(([k, v]) => `<button class="btn" data-act="react" data-id="${id}" data-r="${k}" aria-label="${k}">${v}</button>`).join('')}</div></div>`; return false; },
  savePost: (id) => { state.saved = toggle(state.saved, id); toast(state.saved.includes(id) ? 'Saved' : 'Removed from saved'); },
  repost: (id) => {
    if (state.posts.some((p) => p.by === 'me' && p.ref === id)) { toast('You already reposted this'); return false; }
    state.posts.push({ id: 'r' + Date.now(), by: 'me', ref: id, at: Date.now() }); toast('Reposted to your page'); return undefined;
  },
  deleteComment: (id, el) => { state.comments[id] = state.comments[id].filter((c) => c.id !== el.dataset.c); },
  videoFeed: (id) => { videoFeed = id; },
  sound: () => { muted = !muted; document.querySelectorAll('.reel video').forEach((v) => { v.muted = muted; }); document.querySelector('[data-act=sound]').innerHTML = icon(muted ? 'mute' : 'sound', 22); return false; },
  playVideo: (_id, el) => { const v = el.previousElementSibling; if (v.paused) v.play().catch(() => {}); else v.pause(); return false; },
  autoplay: () => { state.autoplay = !state.autoplay; },
  joinGroup: (id) => { state.groups = toggle(state.groups, id); },
  pinChat: (id) => { state.pinned = toggle(state.pinned, id); },
  cancelReply: () => { replying = null; },
  messageMenu: (id, el) => {
    const i = el.dataset.i; const m = state.chats[id][Number(i)];
    sheet.innerHTML = `<div class="dim" data-act="close"></div><div class="panel"><b>Message</b><button class="btn big" data-act="replyTo" data-id="${id}" data-i="${i}">Reply</button>${m.offer || m.meet ? '' : `<button class="btn big" data-act="forwardSheet" data-id="${id}" data-i="${i}">Forward</button>`}<button class="btn big danger" data-act="deleteMessage" data-id="${id}" data-i="${i}">Delete for me</button><button class="btn big" data-act="close">Cancel</button></div>`;
    return false;
  },
  replyTo: (id, el) => { replying = { thread: id, text: preview(state.chats[id][Number(el.dataset.i)]).slice(0, 80) }; },
  deleteMessage: (id, el) => { state.chats[id].splice(Number(el.dataset.i), 1); },
  forwardSheet: (id, el) => {
    const to = [...SAMPLES.map((b) => b.id), ...state.groups.map((g) => 'g:' + g)].filter((x) => x !== id);
    sheet.innerHTML = `<div class="dim" data-act="close"></div><div class="panel"><b>Forward to</b>${to.map((t) => `<button class="btn big" data-act="forward" data-id="${t}" data-from="${id}" data-i="${el.dataset.i}">${e(threadInfo(t).name)}</button>`).join('')}<button class="btn big" data-act="close">Cancel</button></div>`;
    return false;
  },
  forward: (id, el) => {
    const { text, media: file, kind } = state.chats[el.dataset.from][Number(el.dataset.i)];
    (state.chats[id] ||= []).push({ from: 'me', at: Date.now(), text, media: file, kind, forwarded: true }); toast('Forwarded');
  },
  record: (id) => { record(id); return false; },
  filter: (id) => { state.filter = id; },
  theme: () => { const next = theme() === 'dark' ? 'light' : 'dark'; if (state) return void (state.theme = next); guestTheme = next; render(); return false; },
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
  deletePost: (id) => { if (!confirm('Delete this post?')) return false; state.posts = state.posts.filter((p) => p.id !== id && p.ref !== id); delete state.comments[id]; return undefined; },
};

const forms = {
  join(data) {
    state = upgrade(seed({ name: data.name, trade: data.trade, city: data.city, place: '', about: '', color: 'v' }));
    state.theme = guestTheme;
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
  comment(data, id) { (state.comments[id] ||= []).push({ id: 'k' + Date.now(), by: 'me', at: Date.now(), text: data.text }); commit(); render(true); },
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
  if (!button) return;
  if (button.disabled) return;
  button.disabled = true;
  try { await forms[form.dataset.form](data, form.dataset.id); }
  catch (error) { toast(error.message || 'That did not work. Please try again.'); }
  button.disabled = false;
});

document.addEventListener('input', (event) => {
  if (event.target.id === 'chatSearch') { chatQuery = event.target.value; document.getElementById('chatList').innerHTML = chatList(); fillMedia(); }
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

window.addEventListener('hashchange', () => { stopRecording(true); replying = null; render(); });
render();
