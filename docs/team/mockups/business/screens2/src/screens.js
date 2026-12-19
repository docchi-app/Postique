/* Postique Creator screens (D-B2). Each screen is a 390x844 (or 360x640) Android phone. Taps: [data-tap] (render.cjs records them for the boards).
   Art: art/*.jpg are D-A3 template renders (design/business-templates 2c18035, _renderer + renderer.patch) with this round's job list (art-jobs.py). app/*.jpg are the running app.
   D-B3 fix pass: neutral day-1 lines, solid nav, Look states carry through, Smaller text state, 40 px brand-deal label, For me row. */
const A = (n) => `art/${n}.jpg`;
const PH = (n) => `ph/${n}.jpg`;
const KIT = {
  k1: { name: 'Gulmohar Bakes', acc: 'oklch(0.50 0.150 8)', ground: 'oklch(0.958 0.016 20)', deep: 'oklch(0.255 0.060 8)', accLight: 'oklch(0.80 0.090 8)', init: 'G', wa: '98765 43210' },
  k3: { name: 'मेहर स्टूडियो', acc: 'oklch(0.47 0.095 122)', ground: 'oklch(0.958 0.018 105)', deep: 'oklch(0.255 0.045 128)', accLight: 'oklch(0.80 0.110 82)', init: 'मे', wa: '94150 67890', hi: 1 },
  c1: { name: '@riya.wears', acc: 'oklch(0.40 0.140 268)', init: 'R' },
};

/* ---------- icons ---------- */
const I = {
  wifi: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 20.5 1.2 9.2C4.1 6.6 7.9 5 12 5s7.9 1.6 10.8 4.2L12 20.5z"/></svg>',
  sig: '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M22 2v20H2L22 2z"/></svg>',
  bat: '<svg width="10" height="17" viewBox="0 0 12 20" fill="currentColor"><rect x="3.5" y="0" width="5" height="2" rx="1"/><rect x="1" y="2" width="10" height="18" rx="2"/></svg>',
  gear: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9c.3.6.9 1 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  back: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  x: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  undo: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5"/></svg>',
  arrowR: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0b0b0c" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  check: (c = '#0b0b0c', s = 14) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>`,
  share: (c = '#0b0b0c') => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>`,
  plus: (c = '#0b0b0c', s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`,
  grid: (c) => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2"><rect x="3" y="3" width="7.5" height="7.5" rx="2.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2.5"/></svg>`,
  music: (c) => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>`,
  note: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>',
  slides: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path d="M4 8h13l-3-3M20 16H7l3 3"/></svg>',
  play: (c = '#fff', s = 10) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${c}"><path d="M7 4v16l13-8z"/></svg>`,
  photo: (c) => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>`,
  words: (c) => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h10M4 18h13"/></svg>`,
  look: (c) => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"><path d="M12 3l2.2 5.2L19.5 9l-4 3.7 1.1 5.3L12 15.4 7.4 18l1.1-5.3-4-3.7 5.3-.8z"/></svg>`,
  chev: (c = '#f5f5f5', d = 'r') => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${d === 'r' ? 'M9 6l6 6-6 6' : d === 'l' ? 'M15 6l-6 6 6 6' : 'M6 9l6 6 6-6'}"/></svg>`,
  person: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#f5f5f5" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
  wa: (c) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.3z"/><path d="M9 9.5c.3 2 2.2 4.2 4.8 5l1.4-1.3 2 1"/></svg>`,
  status: (c) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-dasharray="3.2 2.2"><circle cx="12" cy="12" r="9"/></svg>`,
  dl: (c = '#f5f5f5') => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>`,
  post: (c = '#f5f5f5') => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M4 15l5-4 4 3 3-2 4 3"/></svg>`,
  story: (c = '#f5f5f5') => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2"><rect x="6" y="2.5" width="12" height="19" rx="3"/></svg>`,
  reel: (c = '#f5f5f5') => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="4"/><path d="M3 9h18M8 4l2.5 5M14 4l2.5 5"/><path d="M10.5 12.5v4l3.5-2z" fill="${c}"/></svg>`,
  copy: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#a1a1a6" stroke-width="2"><rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
  dots: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>',
  kbdown: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9a9a9a" stroke-width="2" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>',
  bksp: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#e8e8e8" stroke-width="1.8" stroke-linejoin="round"><path d="M21 5H9l-6 7 6 7h12z"/><path d="M12 9l6 6M18 9l-6 6"/></svg>',
  shift: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#e8e8e8" stroke-width="1.8" stroke-linejoin="round"><path d="M12 4l8 9h-4v7H8v-7H4z"/></svg>',
  enter: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#062e6f" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6v6H5M9 8l-4 4 4 4"/></svg>',
  search: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#e4e1e6" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
};
// frame shape glyphs for the Look sheet (match D-A3's frames.js names)
const FR = {
  scallopc: (c) => { let p = ''; for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; p += `<circle cx="${12 + 8 * Math.cos(a)}" cy="${12 + 8 * Math.sin(a)}" r="2.2"/>`; } return `<svg width="20" height="20" viewBox="0 0 24 24" fill="${c}">${p}<circle cx="12" cy="12" r="8"/></svg>`; },
  circle: (c) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="6" fill="${c}" stroke="none"/></svg>`,
  ticket: (c) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="${c}"><path d="M3 5h18v10a2 2 0 0 0 0 4v1H3v-1a2 2 0 0 0 0-4z"/><path d="M5 16.5h14" stroke="#1c1c1f" stroke-width="1.2" stroke-dasharray="1.6 1.4"/></svg>`,
  stamp: (c) => { let p = ''; for (let i = 0; i < 6; i++) { p += `<circle cx="${4 + i * 3.2}" cy="3.5" r="1.1"/><circle cx="${4 + i * 3.2}" cy="20.5" r="1.1"/><circle cx="3.5" cy="${4 + i * 3.2}" r="1.1"/><circle cx="20.5" cy="${4 + i * 3.2}" r="1.1"/>`; } return `<svg width="20" height="20" viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" fill="${c}"/><g fill="#1c1c1f">${p}</g><rect x="6.5" y="6.5" width="11" height="11" fill="none" stroke="#1c1c1f" stroke-width="1"/></svg>`; },
  scallop: (c) => { let p = ''; for (let i = 0; i < 5; i++) { p += `<circle cx="${5 + i * 3.5}" cy="4" r="1.9"/><circle cx="${5 + i * 3.5}" cy="20" r="1.9"/><circle cx="4" cy="${5 + i * 3.5}" r="1.9"/><circle cx="20" cy="${5 + i * 3.5}" r="1.9"/>`; } return `<svg width="20" height="20" viewBox="0 0 24 24" fill="${c}">${p}<rect x="4" y="4" width="16" height="16" rx="1"/></svg>`; },
  print: (c) => `<svg width="20" height="20" viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="1" fill="${c}"/><rect x="6.5" y="5.5" width="11" height="10" fill="#1c1c1f"/></svg>`,
  cameo: (c) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.6"><ellipse cx="12" cy="12" rx="7.5" ry="10"/><ellipse cx="12" cy="12" rx="5" ry="7.2" fill="${c}" stroke="none"/></svg>`,
  stack: (c) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="${c}"><rect x="7" y="2.5" width="13" height="15" rx="1.5" opacity=".45"/><rect x="4" y="6.5" width="13" height="15" rx="1.5"/></svg>`,
};
const K1LOGO = (col, s = 24) => { let p = ''; for (let i = 0; i < 5; i++) { const a = i * 72 - 90; p += `<ellipse cx="50" cy="27" rx="14" ry="21" transform="rotate(${a + 90} 50 50)" fill="${i === 0 ? 'none' : col}" stroke="${col}" stroke-width="5"/>`; } return `<svg width="${s}" height="${s}" viewBox="0 0 100 100">${p}<circle cx="50" cy="50" r="6" fill="${col}"/></svg>`; };

/* ---------- pieces ---------- */
const sb = (time = '10:24', light) => `<div class="sb${light ? ' on-light' : ''}"><span>${time}</span><span class="ic">${I.wifi}${I.sig}${I.bat}</span></div>`;
const tap = (n) => (n ? ` data-tap="${n}"` : '');
function phone(id, inner, o = {}) {
  const w = o.w || 390, h = o.h || 844;
  return `<section class="phone${o.cls ? ' ' + o.cls : ''}" id="${id}" style="width:${w}px;height:${h}px" data-title="${o.title || ''}">${sb(o.time, o.light)}<div class="app">${inner}</div><div class="gbar"><i></i></div></section>`;
}
const mark = (k, o = {}) => {
  if (o.logo && k === KIT.k1) return `<div class="mark" style="background:${k.acc}">${K1LOGO('#F6F1E9', 26)}</div>`;
  return `<div class="mark${k.hi ? ' hi' : ''}" style="background:${k.acc}">${k.init}</div>`;
};
const topbar = (k, o = {}) => `<header class="top"><div class="brand"><span class="logo-wm">Postique</span><span class="dot"></span></div><div class="tr">${k ? mark(k, o) : ''}<div class="gb">${I.gear}</div></div></header>`;
const T = {
  en: { personal: 'Personal', creator: 'Creator', heroT: 'Start with a song', heroS: 'Pick a song, then a template. Your photos cut on its beat.', templates: 'Templates', music: 'Music' },
  hi: { personal: 'पर्सनल', creator: 'क्रिएटर', heroT: 'गाने से शुरू करें', heroS: 'गाना चुनें, फिर टेम्पलेट। फ़ोटो उसकी बीट पर कटती हैं।', templates: 'टेम्पलेट', music: 'म्यूज़िक' },
};
const hero = (L) => `<div class="hero"><span class="hero-stack"><i></i><i></i><i></i></span><span class="hero-txt"><b>${T[L].heroT}</b><span>${T[L].heroS}</span></span><span class="hero-go">${I.arrowR}</span></div>`;
const split = (L, side = 'creator', o = {}) => `<div class="split"><b class="${side === 'personal' ? 'on' : ''}">${T[L].personal} <small>23</small></b><b class="${side === 'creator' ? 'on' : ''}"${tap(o.tap)}>${T[L].creator} <small>21</small></b></div>`;
const nav = (L) => `<nav class="nav"><div class="on">${I.grid('#d7ff3d')}<span>${T[L].templates}</span></div><div>${I.music('#a1a1a6')}<span>${T[L].music}</span></div></nav>`;
const chips = (list, on = 0, o = {}) => `<div class="chips"${o.style ? ` style="${o.style}"` : ''}>${list.map((c, i) => `<span class="chip${i === on ? ' on' : ''}"${tap(o.taps && o.taps[i])}>${c}</span>`).join('')}</div>`;
const CH = {
  en: ['All', 'New in', 'Reels', 'Offers', 'Prices', 'Reviews', 'Restock', 'Festivals', 'Brand deal'],
  hi: ['सब', 'नया', 'रील', 'ऑफ़र', 'रेट कार्ड', 'रिव्यू', 'फिर से स्टॉक', 'त्योहार', 'ब्रांड डील'],
};
// a feed card. ar = width/height of the art
function card(img, name, sub, o = {}) {
  const badge = o.badge ? `<span class="badge${o.badgeR ? ' r' : ''}">${o.badge}</span>` : '';
  const add = o.add ? `<span class="addpill"${o.addTop ? ` style="top:${o.addTop}"` : ''}>${I.plus('#f5f5f5', 14)}${o.add}</span>` : '';
  return `<div class="card"${tap(o.tap)}><div class="frame"${o.h ? ` style="height:${o.h}px"` : ''}><img src="${img}"${o.h ? ' style="height:100%;object-fit:cover;object-position:top"' : ''}>${badge}${add}</div><div class="meta"><b>${name}</b>${sub ? `<span>${sub}</span>` : ''}</div></div>`;
}
const BR = { reel: (L) => `${I.note} ${L === 'hi' ? 'रील' : 'Reel'}`, status: (L) => (L === 'hi' ? 'स्टेटस + पोस्ट' : 'Status + post'), slides: (n, L) => `${I.slides} ${n} ${L === 'hi' ? 'स्लाइड' : 'slides'}` };

/* ---------- keyboards ---------- */
function kbQwerty(o = {}) {
  const r = (keys, cls = '') => `<div class="r ${cls}">${keys}</div>`;
  const ks = (s) => [...s].map((c) => `<span class="k">${c}</span>`).join('');
  const sug = o.sug || ['Bakes', 'Bakery', 'Baker'];
  return `<div class="kb"${o.style ? ` style="${o.style}"` : ''}><div class="sug">${sug.map((s) => `<span>${s}</span>`).join('')}</div>` +
    r(ks('qwertyuiop')) + r(`<span style="flex:.5"></span>${ks('asdfghjkl')}<span style="flex:.5"></span>`) +
    r(`<span class="k f" style="flex:1.5">${I.shift}</span>${ks('zxcvbnm')}<span class="k f" style="flex:1.5">${I.bksp}</span>`) +
    r(`<span class="k f" style="flex:1.5">?123</span><span class="k f">,</span><span class="k sp">English</span><span class="k f">.</span><span class="k go" style="flex:1.5">${I.enter}</span>`) +
    `<div class="bar"><span>${I.kbdown}</span><span></span></div></div>`;
}
function kbHindi(o = {}) {
  const r = (keys) => `<div class="r">${keys}</div>`;
  const ks = (a) => a.map((c) => `<span class="k" style="font-size:20px">${c}</span>`).join('');
  return `<div class="kb hi"><div class="sug">${(o.sug || ['मेहर', 'मेहरबानी', 'मेहर स्टूडियो']).map((s) => `<span class="hi">${s}</span>`).join('')}</div>` +
    r(ks(['ौ', 'ै', 'ा', 'ी', 'ू', 'ब', 'ह', 'ग', 'द', 'ज', 'ड'])) + r(ks(['ो', 'े', '्', 'ि', 'ु', 'प', 'र', 'क', 'त', 'च', 'ट'])) +
    r(`<span class="k f" style="flex:1.4">${I.shift}</span>${ks(['ं', 'म', 'न', 'व', 'ल', 'स', 'य'])}<span class="k f" style="flex:1.4">${I.bksp}</span>`) +
    r(`<span class="k f" style="flex:1.5">?१२३</span><span class="k f">,</span><span class="k sp hi">हिन्दी</span><span class="k f">।</span><span class="k go" style="flex:1.5">${I.enter}</span>`) +
    `<div class="bar"><span>${I.kbdown}</span><span></span></div></div>`;
}
function kbNum() {
  const k = (n, l = '') => `<span class="k">${n}${l ? `<small>${l}</small>` : ''}</span>`;
  const g = (a) => `<div class="r np">${a}</div>`;
  const kk = (n, l) => `<span class="k" style="flex-direction:column;display:flex;align-items:center;justify-content:center">${n}${l ? `<small>${l}</small>` : ''}</span>`;
  return `<div class="kb" style="padding-top:10px">` + g(kk('1') + kk('2', 'ABC') + kk('3', 'DEF') + `<span class="k f">−</span>`) + g(kk('4', 'GHI') + kk('5', 'JKL') + kk('6', 'MNO') + `<span class="k f">␣</span>`) +
    g(kk('7', 'PQRS') + kk('8', 'TUV') + kk('9', 'WXYZ') + `<span class="k f">${I.bksp}</span>`) + g(`<span class="k f">,</span>` + kk('0', '+') + `<span class="k f">.</span><span class="k go">${I.enter}</span>`) +
    `<div class="bar"><span>${I.kbdown}</span><span></span></div></div>`;
}
const KBH = { qwerty: 300, num: 284 };

/* ---------- editor ---------- */
// stage: puts the post art centered in [top, top+h] at max height; returns {html, box}
function stage(img, ar, top, h, o = {}) {
  const pad = o.pad ?? 14;
  let ch = h - pad * 2, cw = ch * ar;
  const maxW = (o.W || 390) - 32;
  if (cw > maxW) { cw = maxW; ch = cw / ar; }
  const x = ((o.W || 390) - cw) / 2, y = (h - ch) / 2;
  let sel = '';
  if (o.bbox) {
    const b = o.bbox, s = cw / b.W, m = 4;
    sel = `<div class="hl${o.soft ? ' soft' : ''}" style="left:${b.x * s - m}px;top:${b.y * s - m}px;width:${b.w * s + 2 * m}px;height:${b.h * s + 2 * m}px">${o.ptr ? '<i class="ptr"></i>' : ''}</div>`;
  }
  return `<div class="stage" style="top:${top}px;height:${h}px"><div class="post" style="position:absolute;left:${x}px;top:${y}px;width:${cw}px;height:${ch}px;border-radius:${o.r ?? 4}px;overflow:visible"><img src="${img}" style="border-radius:${o.r ?? 4}px">${sel}${o.over || ''}</div></div>`;
}
const ehead = (title, sub, o = {}) => `<div class="ehead"><span class="ib">${I.back}</span><div class="et"><b>${title}</b>${sub ? `<span class="${o.mv ? 'mv' : ''}">${sub}</span>` : ''}</div>${o.noUndo ? '' : `<span class="ib" style="color:#a1a1a6">${I.undo}</span>`}${o.cta === false ? '' : `<span class="cta"${tap(o.tap)}>${o.cta || 'Share'}</span>`}</div>`;
function tabs(on, list = ['Photos', 'Words', 'Look'], L = 'en') {
  const ic = { Photos: I.photo, Words: I.words, Look: I.look, फ़ोटो: I.photo, शब्द: I.words, लुक: I.look };
  return `<div class="tabs" style="grid-template-columns:repeat(${list.length},1fr)">${list.map((t, i) => `<div class="${i === on ? 'on' : ''}">${ic[t](i === on ? '#d7ff3d' : '#a1a1a6')}<span>${t}</span></div>`).join('')}</div>`;
}
const schips = (n, on, top) => `<div class="schips" style="top:${top}px">${Array.from({ length: n }, (_, i) => `<span class="sc${i === on ? ' on' : ''}">${i + 1}</span>`).join('')}</div>`;

/* ---------- share sheet parts ---------- */
const capBox = (text, o = {}) => `<div class="cap"><div class="l"><span>${o.hi ? 'कैप्शन · शेयर करते ही कॉपी' : 'Caption · copied when you share'}</span>${I.copy}</div>${text}</div>`;
const tgts = (list) => `<div class="tgts">${list.map(([ic, a, b, t]) => `<div class="tg"${tap(t)}>${ic}<b style="font-weight:600">${a}</b><span>${b}</span></div>`).join('')}</div>`;
const TG_EN = [[I.post(), 'Post', 'Instagram'], [I.story(), 'Story', 'Instagram'], [I.reel(), 'Reel', 'Instagram'], [I.dl(), 'Save', 'To phone']];

/* =====================================================================
   SCREENS
   ===================================================================== */
const S = [];
const add = (id, html) => S.push({ id, html });
const APPSHOT = (f) => `<img class="appshot" src="app/${f}.jpg" style="inset:0;height:100%">`;

/* ---------- Board 1: first run -> aha (K1) ---------- */
// 01: the real app's Home with the first-run card in the song card's place (app/personal-firstrun-en.png); tap ring set in boards
add('01-k1-first-run', phone('01-k1-first-run', APPSHOT('personal-firstrun-en') + `<span data-tap="1" style="position:absolute;left:199px;top:115px;width:158px;height:142px"></span>`));

function frName(L, k, typed, o = {}) {
  const hi = L === 'hi';
  const kinds = hi ? ['खाना', 'कपड़े', 'ब्यूटी', 'ज्वेलरी', 'क्रिएटर', 'कुछ और'] : ['Food', 'Clothes', 'Beauty', 'Jewellery', 'Creator', 'Other'];
  return `<div class="fr${hi ? ' hi' : ''}"><div class="fr-h"><div class="fr-q">${hi ? 'दुकान या पेज का नाम' : 'Your shop or page name'}</div><span class="kind" style="height:28px;font-size:12px;background:transparent;box-shadow:inset 0 0 0 1px #3a3a3f;color:#a1a1a6">${hi ? 'क्रिएटर' : 'Creator'}</span></div>
    <div class="field"><span class="v${hi ? ' hi' : ''}">${typed}<i class="caret"></i></span><span class="go"${tap(o.tap)}>${I.arrowR}</span></div>
    <div class="kinds">${kinds.map((x, i) => `<span class="kind${i === o.kind ? ' on' : ''}">${i === o.kind ? I.check('#0b0b0c', 12) : ''}${x}</span>`).join('')}</div>
    <div class="hint">${hi ? `“${o.from}” से अंदाज़ा। बदलने के लिए टैप करें। हिंदी में टाइप किया, तो पोस्ट हिंदी में।` : `Guessed from “${o.from}”. Tap to change.`}</div></div>`;
}
add('02-k1-name', phone('02-k1-name', topbar() + frName('en', KIT.k1, 'Gulmohar Bakes', { kind: 0, from: 'Bakes', tap: 2 }) + split('en') + chips(CH.en) + feedD0('k1', 'en') + kbQwerty()));

function frPhotos(L, k, o = {}) {
  const hi = L === 'hi';
  return `<div class="fr${hi ? ' hi' : ''}"><div class="done-row"><span class="ok">${I.check()}</span><b class="${hi ? 'hi' : ''}">${k.name}</b><span>${o.kind} · ${hi ? 'बदलें' : 'Edit'}</span></div>
    <div class="fr-q" style="margin-top:14px">${hi ? 'अपने काम की 3 फ़ोटो जोड़ें' : 'Add 3 photos of what you sell'}</div>
    <div class="fr-sub">${hi ? 'आपकी पोस्ट इन्हीं से बनेंगी। कैमरा या व्हाट्सऐप वाली फ़ोटो चलेंगी।' : 'Your posts start with these. Camera or WhatsApp photos are fine.'}</div>
    <div class="row2"><span class="btn lg" style="flex:1"${tap(o.tap)}>${I.plus()} ${hi ? 'फ़ोटो जोड़ें' : 'Add photos'}</span><span class="btn lg ghost">${hi ? 'बाद में' : 'Later'}</span></div></div>`;
}
function feedD0(kk, L) {
  const hi = L === 'hi';
  return `<div class="grid" style="margin-top:12px"><div class="col">${card(A(`d0-${kk}-fest`), hi ? 'त्योहार + ऑर्डर' : 'Festival + order', hi ? 'नया साल · 1 जनवरी' : 'Christmas · 25 Dec', { badge: BR.status(L) })}${card(A(`d0-${kk}-offer`), hi ? 'ऑफ़र' : 'Offer', hi ? 'अपना ऑफ़र लिखें' : 'Add your offer', { badge: BR.status(L) })}</div><div class="col">${card(A(`d0-${kk}-reel`), hi ? 'प्रोडक्ट रील' : 'Product Reel', hi ? 'बीट पर' : 'On the beat', { badge: BR.reel(L) })}</div></div>`;
}
add('03-k1-photos', phone('03-k1-photos', topbar() + frPhotos('en', KIT.k1, { kind: 'Food', tap: 3 }) + split('en') + chips(CH.en) + feedD0('k1', 'en') + nav('en')));

function picker(photos, sel, o = {}) {
  const items = photos.map((p, i) => {
    const s = sel.indexOf(i);
    const v = o.video && o.video[i];
    return `<div class="gi${s >= 0 ? ' sel' : ''}"${tap(o.taps && o.taps[i])}><img src="${PH(p)}"><span class="n">${s >= 0 ? s + 1 : ''}</span>${v ? `<span class="dur">${I.play('#fff', 10)} ${v}</span>` : ''}</div>`;
  }).join('');
  return `<div class="pk sys"><div class="hd"><span class="ib" style="color:#e4e1e6">${I.x}</span><b>${o.title || 'Select up to 3 items'}</b></div>
    <div class="seg2"><span class="on">${I.check('#d8e2ff', 14)} Photos</span><span>Albums</span></div><div class="gl">Today</div><div class="gr">${items}</div>
    <div class="ft"><span class="vs">View selected (${sel.length})</span><span class="add"${tap(o.addTap)}>Add</span></div></div>`;
}
const K1G = ['k1-cake2', 'k1-cookies', 'k1-brownies', 'k1-tray', 'k1-dough', 'k1-plate', 'k1-hand', 'k1-bowl', 'k1-cake', 'k1-pista', 'k1-plum', 'k1-stack'];
add('04-k1-picker', phone('04-k1-picker', picker(K1G, [0, 1, 2], { taps: ['4', '5', '6'], addTap: 7 })));

function todayCard(o) {
  return `<div class="today${o.hi ? ' hi' : ''}"><div class="th"><img src="${o.img}"></div><div style="min-width:0;flex:1"><div class="kick"><i></i>${o.kick}</div><div class="t">${o.t}</div><div class="s">${o.s}</div>
    <div class="acts"><span class="btn"${tap(o.tap)}>${I.share()} ${o.go}</span>${o.go2 ? `<span class="btn ghost">${o.go2}</span>` : ''}</div></div></div>`;
}
function feedD1(kk, L) {
  const hi = L === 'hi';
  return `<div class="grid"><div class="col">${card(A(`d1-${kk}-fest`), hi ? 'त्योहार + ऑर्डर' : 'Festival + order', hi ? 'नया साल · 1 जनवरी' : 'Christmas · 25 Dec', { badge: BR.status(L), add: hi ? 'बुकिंग ले रहे हैं?' : 'Taking orders?', addTop: '81%' })}${card(A(`d1-${kk}-offer`), hi ? 'ऑफ़र' : 'Offer', hi ? 'स्टेटस और रील' : 'Status and Reel', { badge: BR.status(L), add: hi ? 'अपना ऑफ़र लिखें' : 'Add your offer' })}</div><div class="col">${card(A(`d1-${kk}-reel`), hi ? 'प्रोडक्ट रील' : 'Product Reel', hi ? 'बीट पर' : 'On the beat', { badge: BR.reel(L) })}</div></div>`;
}
const AHA_K1 = (o = {}) => topbar(KIT.k1) + hero('en') + split('en') +
  todayCard({ img: A('d1-k1-newin'), kick: 'Today · Saturday', t: 'New in, from your photos', s: 'Colour from your photos · <u>Change</u>', go: 'Share', go2: 'Edit', tap: o.tap }) +
  chips(CH.en) + feedD1('k1', 'en') + nav('en');
add('05-k1-aha', phone('05-k1-aha', AHA_K1()));

/* ---------- Board 1b: K3, Hindi app ---------- */
add('06-k3-first-run', phone('06-k3-first-run', APPSHOT('personal-firstrun-hi') + `<span data-tap="1" style="position:absolute;left:199px;top:115px;width:158px;height:131px"></span>`));
add('07-k3-name', phone('07-k3-name', `<div class="hi">` + topbar() + frName('hi', KIT.k3, 'मेहर स्टूडियो', { kind: 2, from: 'स्टूडियो', tap: 2 }) + split('hi') + chips(CH.hi) + feedD0('k3', 'hi') + '</div>' + kbHindi()));
add('08-k3-photos', phone('08-k3-photos', `<div class="hi">` + topbar() + frPhotos('hi', KIT.k3, { kind: 'ब्यूटी', tap: 3 }) + split('hi') + chips(CH.hi) + feedD0('k3', 'hi') + nav('hi') + '</div>'));
const K3G = ['k3-hands', 'k3-bridal', 'k3-hand1', 'k3-hand2', 'k3-hand3', 'k3-hand4', 'k3-apply', 'k3-hand5', 'k3-paste'];
add('09-k3-picker', phone('09-k3-picker', picker(K3G, [0, 1, 2], { taps: ['4', '5', '6'], addTap: 7, title: '3 आइटम तक चुनें' }).replace('Photos</span>', 'फ़ोटो</span>').replace('>Albums<', '>एल्बम<').replace('>Today<', '>आज<').replace('View selected (3)', 'चुनी गईं (3)').replace('>Add<', '>जोड़ें<')));
add('10-k3-aha', phone('10-k3-aha', `<div class="hi">` + topbar(KIT.k3) + hero('hi') + split('hi') +
  todayCard({ hi: 1, img: A('d1-k3-newin'), kick: 'आज · शनिवार', t: 'नया, आपकी फ़ोटो से', s: 'रंग आपकी फ़ोटो से · <u>बदलें</u>', go: 'शेयर', go2: 'बदलें' }) +
  chips(CH.hi) + feedD1('k3', 'hi') + nav('hi') + '</div>'));

/* ---------- Board 2: Today -> Share -> number asked once -> which WhatsApp -> Status ---------- */
add('11-k1-today-share', phone('11-k1-today-share', AHA_K1({ tap: 1 })));
const CAP_K1 = 'New this week at Gulmohar Bakes.'; // day 1: the name is the only fact
// sheet over Home, number pad up
add('12-k1-share-ask', phone('12-k1-share-ask', AHA_K1() + `<div class="scrim"></div>
  <div class="sheet" style="bottom:${KBH.num}px;border-radius:24px 24px 0 0;box-shadow:none"><div class="grab"></div><div class="shh"><b>Share</b><span class="ib">${I.x}</span></div>
  ${capBox(CAP_K1)}
  <div class="ask"><b>Do customers order on WhatsApp?</b><p>Your number goes on your Status posts and captions. Asked once.</p>
  <div class="fl"><div class="in num"><span class="cc">+91</span><span>98765 43210<i class="caret"></i></span></div><span class="btn" style="height:48px"${tap(2)}>Add</span></div><div class="nn" style="justify-content:center;margin-top:2px">Not now</div></div><div style="height:12px"></div></div>` + kbNum()));
add('13-k1-share-which', phone('13-k1-share-which', AHA_K1() + `<div class="scrim"></div>
  <div class="sheet"><div class="grab"></div><div class="shh"><b>Share</b><span class="ib">${I.x}</span></div>
  ${capBox(CAP_K1 + ' Order on WhatsApp 98765 43210. <span class="tag">#gulmoharbakes</span>')}
  <div class="okrow"><span class="ok">${I.check()}</span><span>Number added: <b class="num">98765 43210</b></span><u>Change</u></div>
  <div class="sec">Two WhatsApps on this phone. Status goes on:</div>
  <div class="big"${tap(3)}><span class="wa">${I.wa('#0b0b0c')}</span><span class="tx"><b>WhatsApp Business</b><span>Status · 9:16 · remembered</span></span><span class="pv"><img src="${A('b2-k1-newin-status-wa')}"></span></div>
  <div class="big alt" style="height:64px"><span class="wa">${I.wa('#f5f5f5')}</span><span class="tx"><b style="font-size:16px">WhatsApp</b><span>Your personal account</span></span></div>
  ${tgts(TG_EN)}<div style="height:36px"></div></div>`));
// outside Postique: WhatsApp Business' own Status composer (drawn plain, no brand marks)
add('14-wa-status', phone('14-wa-status', `<div style="position:absolute;inset:0;background:#000"></div>
  <div style="position:absolute;top:8px;left:0;right:0;display:flex;justify-content:space-between;padding:0 8px;color:#fff"><span class="ib">${I.x}</span><span style="display:flex;gap:4px"><span class="ib" style="font:600 18px Roboto">Aa</span><span class="ib">${I.dots}</span></span></div>
  <img src="${A('b2-k1-newin-status-wa')}" style="position:absolute;top:64px;left:24px;width:342px;height:608px;object-fit:cover;border-radius:6px">
  <div class="toast sys" style="bottom:118px;background:#303034"><span>Postique: caption copied. Long-press to paste.</span></div>
  <div style="position:absolute;left:12px;right:12px;bottom:36px;display:flex;gap:10px;align-items:center" class="sys"><div style="flex:1;height:52px;border-radius:26px;background:#1f2c34;color:#8696a0;display:flex;align-items:center;padding:0 18px;font-size:16px">Add a caption…</div>
  <div data-tap="+1" style="width:52px;height:52px;border-radius:50%;background:#25d366;display:grid;place-items:center"><svg width="22" height="22" viewBox="0 0 24 24" fill="#fff"><path d="M3 20l18-8L3 4v6l12 2-12 2z"/></svg></div></div>
  <div class="outside" style="top:40px;left:16px;color:#fff;opacity:.0">.</div>`, { time: '10:26' }));
add('15-k1-share-next', phone('15-k1-share-next', topbar(KIT.k1) + hero('en') + split('en') +
  todayCard({ img: A('d1-k1-fest'), kick: 'Today · Monday', t: 'Christmas greeting', s: 'Greeting only · <u>Taking orders?</u>', go: 'Share', go2: 'Edit' }) + chips(CH.en) + feedD1('k1', 'en') + nav('en') + `<div class="scrim"></div>
  <div class="sheet"><div class="grab"></div><div class="shh"><b>Share</b><span class="ib">${I.x}</span></div>
  ${capBox('Merry Christmas from Gulmohar Bakes 🎄 Order on WhatsApp 98765 43210. <span class="tag">#gulmoharbakes #merrychristmas</span>')}
  <div class="big"${tap(2)}><span class="wa">${I.wa('#0b0b0c')}</span><span class="tx"><b>WhatsApp Business</b><span>Status · 9:16</span></span><span class="pv"><img src="${A('d1-k1-fest')}" style="object-position:center"></span></div>
  ${tgts([[I.wa('#f5f5f5'), 'WhatsApp', 'Personal'], [I.post(), 'Post', 'Instagram'], [I.story(), 'Story', 'Instagram'], [I.dl(), 'Save', 'To phone']])}<div style="height:36px"></div></div>`, { time: '9:12' }));

/* ---------- Board 3: Share -> Postique from the Gallery (day 14, full kit) ---------- */
add('16-gallery-share', phone('16-gallery-share', `<div style="position:absolute;inset:0;background:#000"></div>
  <div style="position:absolute;top:8px;left:4px;right:8px;display:flex;justify-content:space-between;color:#fff"><span class="ib">${I.back}</span><span class="ib">${I.dots}</span></div><img src="${PH('k1-stack')}" style="position:absolute;top:64px;left:0;width:390px;height:500px;object-fit:cover">
  <div class="ssh sys"><div class="pv"><img src="${PH('k1-stack')}"><div><b>Sharing 1 image</b><span>IMG_20261219_091402.jpg</span></div></div><hr>
  <div class="apps">
   <div class="app2"${tap(1)}><span class="ai pqi">P</span>Postique</div>
   <div class="app2"><span class="ai" style="background:#0f7a5c">B</span>WA Business</div>
   <div class="app2"><span class="ai" style="background:#1fa855">W</span>WhatsApp</div>
   <div class="app2"><span class="ai" style="background:linear-gradient(135deg,#f5a623,#d6249f,#285aeb)">I</span>Instagram</div>
   <div class="app2"><span class="ai" style="background:#3b6fe0">M</span>Messages</div>
   <div class="app2"><span class="ai" style="background:#5f6368">Q</span>Quick Share</div>
   <div class="app2"><span class="ai" style="background:#c5221f">G</span>Gmail</div>
   <div class="app2"><span class="ai" style="background:#188038">D</span>Drive</div></div></div>`, { time: '9:14' }));
const HOME_K1_FULL = topbar(KIT.k1, { logo: 1 }) + hero('en') + split('en') +
  todayCard({ img: A('full-restock-k1-story'), kick: 'Today · Saturday', t: 'Restock: Fudge Brownies', s: 'Back today · <u>Swap photo</u>', go: 'Share', go2: 'Edit' }) +
  chips(CH.en) + `<div class="grid"><div class="col">${card(A('full-fest-k1'), 'Festival + order', 'Christmas · 25 Dec', { badge: BR.status('en') })}</div><div class="col">${card(A('full-reel-k1-frame0'), 'Product Reel', 'On the beat', { badge: BR.reel('en') })}</div></div>` + nav('en');
function intake(o) {
  const H = 172;
  const items = o.items.map((it) => `<div style="flex:none;width:${Math.round(H * it.ar)}px"${tap(it.tap)}><div class="frame" style="height:${H}px;border-radius:12px${it.on ? ';box-shadow:0 0 0 2px #0b0b0c,0 0 0 4px #d7ff3d' : ''}"><img src="${it.img}" style="height:100%;width:100%;object-fit:cover">${it.badge ? `<span class="badge" style="top:8px;left:8px">${it.badge}</span>` : ''}</div><div class="meta" style="padding-top:8px"><b style="font-size:14px;line-height:18px">${it.name}</b><span style="font-size:12px;line-height:16px">${it.sub}</span></div></div>`).join('');
  return `<div class="scrim"></div><div class="sheet${o.hi ? ' hi' : ''}"><div class="grab"></div>
    <div style="display:flex;align-items:center;gap:12px;padding:14px 8px 0 16px">${o.mark}<div style="flex:1;min-width:0"><b style="display:block;font-size:18px;line-height:23px">${o.t}</b><span style="display:block;font-size:13px;color:#a1a1a6;line-height:17px;margin-top:2px">${o.s}</span></div><span class="ib">${I.x}</span></div>
    <div style="display:flex;gap:10px;padding:16px 16px 0;justify-content:space-between">${items}</div>
    ${o.forMe ? `<div class="forme"${tap(o.forMe.tap)}><span class="fm-i">${I.person}</span><span class="fm-t"><b>${o.forMe.t}</b><span>${o.forMe.s}</span></span>${I.chev('#6e6e73')}</div>` : ''}
    <div style="padding:${o.forMe ? 12 : 16}px 16px 0"><span class="btn ghost lg w">${o.more}</span></div><div style="height:36px"></div></div>`;
}
add('17-k1-intake', phone('17-k1-intake', HOME_K1_FULL + intake({
  mark: mark(KIT.k1, { logo: 1 }), t: 'Make a post with this photo', s: 'Already in Gulmohar Bakes’ look. Pick one.', more: 'More templates',
  forMe: { t: 'Not for the shop? For me', s: 'Photo dump · Trip, on the Personal side', tap: 'or' },
  items: [{ img: A('c-k1-newin-gen'), ar: 0.8, name: 'New in', sub: 'Today’s pick', on: 1, tap: 2 }, { img: A('c-k1-reel-gen'), ar: 0.5625, name: 'Product Reel', sub: '♪ On the beat', badge: BR.reel('en') }, { img: A('c-k1-offer'), ar: 0.5625, name: 'Offer', sub: '15% till Sun' }],
}), { time: '9:14' }));
const EST = { top: 60, h: 812 - 60 - 84 - 196 - 60 };
function nameRow(on, tapN) {
  const items = [['Double choc cookies', '480', 'box of 6'], ['Brown butter cookies', '450', 'box of 6'], ['Fudge brownies', '380', 'box of 4'], ['Walnut brownies', '420', 'box of 4']];
  return `<div class="ph" style="height:32px;margin-top:6px"><b style="font-size:15px">What is it?</b><span>From your price list</span></div>
  <div class="chips" style="margin:4px -16px 0">${items.map(([n, p, u], i) => `<span class="chip${i === on ? ' on' : ''}"${tap(i === 0 ? tapN : 0)} style="height:44px">${i === on ? I.check('#0b0b0c', 12) : ''}${n} <span style="opacity:.6;font-weight:500">₹${p}</span></span>`).join('')}</div>
  <div style="font-size:12px;color:#a1a1a6;margin-top:10px;line-height:16px">${on >= 0 ? 'Name and price added to all 5 slides and the caption.' : 'Optional. Skip it and the post says “Fresh today”.'}</div>`;
}
const edPanel = (on, tapN) => `<div class="sheet" style="bottom:84px;height:196px;box-shadow:none"><div class="grab"></div><div class="panel">${nameRow(on, tapN)}</div></div>`;
add('18-k1-editor-filled', phone('18-k1-editor-filled', ehead('New in', 'From your photo · 5 slides', { tap: 3 }) + stage(A('c-k1-newin-gen'), 0.8, EST.top, EST.h) + schips(5, 0, EST.top + EST.h + 8) + edPanel(-1, '+1') + tabs(0), { time: '9:14' }));
add('18b-k1-editor-named', phone('18b-k1-editor-named', ehead('New in', 'Double Choc Cookies · 5 slides', { tap: 3 }) + stage(A('c-k1-newin'), 0.8, EST.top, EST.h) + schips(5, 0, EST.top + EST.h + 8) + edPanel(0) + tabs(0), { time: '9:14' }));
add('19-k1-share-status', phone('19-k1-share-status', ehead('New in', 'Double Choc Cookies · 5 slides') + stage(A('c-k1-newin'), 0.8, EST.top, EST.h) + `<div class="scrim"></div>
  <div class="sheet"><div class="grab"></div><div class="shh"><b>Share</b><span class="ib">${I.x}</span></div>
  ${capBox('New in: Double Choc Cookies, ₹480 for a box of 6 🍪 Order on WhatsApp 98765 43210. <span class="tag">#punebakers #cookies</span>')}
  <div class="big"${tap(4)}><span class="wa">${I.wa('#0b0b0c')}</span><span class="tx"><b>WhatsApp Business</b><span>Status · this 9:16 version</span></span><span class="pv"><img src="${A('c-k1-newin-status')}"></span></div>
  ${tgts([[I.post(), 'Post', '5 slides'], [I.story(), 'Story', 'Instagram'], [I.wa('#f5f5f5'), 'WhatsApp', 'Personal'], [I.dl(), 'Save', 'To phone']])}<div style="height:36px"></div></div>`, { time: '9:14' }));
// the same door on the Personal side (a Personal-only person): Personal templates, no kit
add('20-personal-intake', phone('20-personal-intake', APPSHOT('personal-home21-en') + intake({
  mark: `<div class="mark" style="background:#2a2a2e;color:#d7ff3d;font-family:'Instrument Serif';font-style:italic">P</div>`, t: 'Make a post with these', s: '5 photos from your Gallery. Pick one.', more: 'More templates',
  items: [{ img: 'app/pcard-photo-dump.jpg', ar: 0.8, name: 'Photo dump', sub: '5 slides', on: 1 }, { img: 'app/pcard-photo-dump-reel.jpg', ar: 0.5625, name: 'Photo dump reel', sub: '♪ On the beat', badge: BR.reel('en') }, { img: 'app/pcard-trip.jpg', ar: 0.5625, name: 'Trip', sub: 'Long weekend' }],
}), { time: '18:40' }));

/* ---------- Board 4: Look sheet on Offer (4 rows) ---------- */
const SWK1 = [['tint', KIT.k1.ground, KIT.k1.acc], ['paper', '#F6F1E9', KIT.k1.acc], ['stone', '#E7DFD3', KIT.k1.acc], ['blush', 'oklch(0.905 0.045 10)', KIT.k1.acc], ['deep', KIT.k1.deep, KIT.k1.accLight]];
function lookSheet(o) {
  const st = (a, i) => `<span class="opt${o.style === i ? ' on' : ''}"${tap(o.t && o.t.style === i ? o.t.n : 0)}>${a}</span>`;
  const sz = ['S', 'M', 'L'].map((s, i) => `<span class="opt${o.size === s ? ' on' : ''}"${tap(o.t && o.t.size === s ? o.t.n : 0)}><svg width="22" height="22" viewBox="0 0 24 24"><rect x="3" y="2" width="18" height="20" rx="2" fill="none" stroke="#6e6e73" stroke-width="1.5"/><circle cx="12" cy="13" r="${[3.6, 5.4, 7.4][i]}" fill="${o.size === s ? '#d7ff3d' : '#a1a1a6'}"/></svg>${s}</span>`).join('');
  const fr = o.frames.map(([k, nm]) => `<span class="opt${o.frame === k ? ' on' : ''}" style="font-size:14px;gap:6px"${tap(o.t && o.t.frame === k ? o.t.n : 0)}>${FR[k](o.frame === k ? '#d7ff3d' : '#a1a1a6')}${nm}</span>`).join('');
  const sw = SWK1.map(([k, g, a]) => `<span class="swc${o.swatch === k ? ' on' : ''}"${tap(o.t && o.t.swatch === k ? o.t.n : 0)}><span class="in" style="background:${g}"><i style="background:${a}"></i></span></span>`).join('');
  return `<div class="sheet" style="bottom:84px;box-shadow:none"><div class="grab"></div><div class="panel" style="padding-bottom:14px">
    <div class="lrow"><label>Style</label><div class="seg" style="grid-template-columns:1fr 1fr">${st('Elegant', 0)}${st('Bold', 1)}</div></div>
    <div class="lrow"><label>Photo size</label><div class="seg" style="grid-template-columns:repeat(3,1fr)">${sz}</div></div>
    <div class="lrow"><label>Frame</label><div class="seg" style="grid-template-columns:repeat(${o.frames.length},1fr)">${fr}</div></div>
    <div class="lrow"><label>Colours <em>from your kit · ${o.swName}</em></label><div class="sw">${sw}</div></div></div></div>`;
}
const LOOK_H = 336;
function offerLook(id, img, o) {
  const top = 60, h = 812 - 60 - 84 - LOOK_H;
  return add(id, phone(id, ehead('Offer', 'Status and Reel · 9:16') + stage(A(img), 0.5625, top, h, { pad: 10 }) +
    lookSheet({ style: 0, size: 'M', frame: 'scallopc', swatch: 'tint', swName: 'Tint', frames: [['scallopc', 'Scallop'], ['circle', 'Circle'], ['ticket', 'Ticket'], ['stamp', 'Stamp']], ...o }) + tabs(2), { time: '10:31' }));
}
// one sequence, each screen keeps the choices made before it (Design DA r2 SHOULD 8)
offerLook('21-look-offer-m', 'o-k1-M', { t: { size: 'S', n: 1 } });
offerLook('22-look-offer-s', 'o-k1-S', { size: 'S', t: { frame: 'ticket', n: 2 } });
offerLook('23-look-offer-s-ticket', 'o-k1-S-ticket', { size: 'S', frame: 'ticket', t: { swatch: 'deep', n: 3 } });
offerLook('24-look-offer-s-ticket-deep', 'o-k1-S-ticket-deep', { size: 'S', frame: 'ticket', swatch: 'deep', swName: 'Deep', t: { style: 1, n: 4 } });
offerLook('25-look-offer-bold', 'o-k1-S-ticket-bold', { size: 'S', frame: 'ticket', style: 1, swatch: '', swName: 'Bold uses the brand colour' });

/* ---------- Board 5: words, keyboard up, no zoom ---------- */
const BB = {
  name: { x: 72, y: 1030, w: 650, h: 243, W: 1080, H: 1350 },
  price: { x: 782, y: 1062, w: 226, h: 64, W: 1080, H: 1350 },
  hi: { x: 72, y: 1024, w: 640, h: 254, W: 1080, H: 1350 },
  long: { x: 72, y: 1030, w: 650, h: 154, W: 1080, H: 1350 },     // 35 chars, stepped down 128 -> 81 px (renderer report)
  longHi: { x: 72, y: 1024, w: 640, h: 159, W: 1080, H: 1350 },   // 41 chars, 104 -> 65 px
  last: { x: 72, y: 1030, w: 650, h: 234, W: 1080, H: 1350 },     // last text that fit, 3 lines at 81 px
};
function wordsList(o) {
  const rows = o.rows.map(([l, v, fnt, t], i) => `<div${tap(t)} style="display:flex;align-items:center;gap:12px;min-height:60px;padding:8px 14px;border-radius:14px;background:#1c1c1f;margin-top:8px"><div style="flex:1;min-width:0"><div style="font-size:12px;color:#a1a1a6;font-weight:600;line-height:16px">${l}</div><div style="font:${fnt};line-height:26px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${v}</div></div>${I.chev('#6e6e73')}</div>`).join('');
  return `<div class="sheet" style="bottom:84px;box-shadow:none"><div class="grab"></div><div class="panel" style="padding-bottom:14px"><div class="ph" style="height:36px"><b style="font-size:15px">Slide 1</b><span>3 lines · slides 2–5 have 7 more</span></div>${rows}</div></div>`;
}
{
  const h = 812 - 60 - 84 - 286 - 56;
  add('27-words-list', phone('27-words-list', ehead('New in', 'Dark Chocolate Truffle Cake · 5 slides') + stage(A('w-k1-newin'), 0.8, 60, h) + schips(5, 0, 60 + h + 6) +
    wordsList({ rows: [['Label', 'New in · December', "500 18px Geist"], ['Name · line 2 of 3', 'Dark Chocolate Truffle Cake', "400 24px 'Instrument Serif'", 1], ['Price', '₹1,100 / kg', "600 18px Geist"]] }) + tabs(1), { time: '10:31' }));
}
function wordsKb(id, o) {
  const W = o.W || 390, H = o.H || 844, app = H - 32;
  const kbH = o.kbH || KBH.qwerty, barH = 132;
  const top = 60, sh = app - top - kbH - barH;
  const fit = { ok: `<span class="fit ok">${I.check('#d7ff3d', 12)} ${o.hi ? 'फ़िट' : 'Fits'}</span>`, warn: `<span class="fit warn">${I.check('#ffb547', 12)} ${o.hi ? 'छोटे अक्षर · फ़िट' : 'Smaller text · fits'}</span>`, bad: `<span class="fit bad">${o.badTxt || 'Too long'}</span>` }[o.fit];
  const inner = ehead(o.title, o.sub, { cta: o.small ? false : 'Share', noUndo: o.small }) + stage(A(o.img), 0.8, top, sh, { W, bbox: o.bbox, pad: 8, ptr: 1 }) +
    `<div class="wbar${o.hi ? ' hi' : ''}" style="bottom:${kbH}px;height:${barH}px"><div class="wmeta"><span><b>${o.label}</b> · ${o.where}</span>${fit}</div>
    <div class="wrow"><span class="step">${I.chev('#f5f5f5', 'l')}</span><div class="win" style="font-family:${o.font};min-height:72px;${o.fit === 'bad' ? 'box-shadow:inset 0 0 0 2px #ff6b5e;' : ''}${o.fs ? `font-size:${o.fs}px;line-height:${Math.round(o.fs * 1.18)}px;` : ''}">${o.lines.map((l, i) => `<span style="white-space:nowrap">${l}${i === o.lines.length - 1 ? '<i class="caret" style="background:#1b1714"></i>' : ''}</span>`).join('')}</div><span class="step">${I.chev('#f5f5f5', 'r')}</span><span class="dn">${I.check('#0b0b0c', 18)}</span></div></div>` +
    (o.hi ? kbHindi({ sug: ['मेहंदी', 'मेहंदी डिज़ाइन', 'मेहंदी वाली'] }) : kbQwerty({ sug: o.sug }));
  add(id, phone(id, inner, { w: W, h: H, time: '10:32', cls: o.cls }));
}
wordsKb('28-words-kb-390', { title: 'New in', sub: 'Slide 1 of 5', img: 'w-k1-newin', bbox: BB.name, label: 'Name', where: 'line 2 of 3 · slide 1', fit: 'ok', font: "'Instrument Serif'", fs: 26, lines: ['Dark Chocolate', 'Truffle Cake'], sug: ['Cake', 'Cakes', 'Cake,'] });
wordsKb('29-words-kb-360x640', { W: 360, H: 640, small: 1, title: 'New in', sub: 'Slide 1 of 5', img: 'w-k1-newin', bbox: BB.name, label: 'Name', where: 'line 2 of 3', fit: 'ok', font: "'Instrument Serif'", fs: 24, lines: ['Dark Chocolate', 'Truffle Cake'], sug: ['Cake', 'Cakes', 'Cake,'], kbH: 286 });
// Long names step the size down (then a 3rd line) before anything turns red (Design DA r2 MUST 6)
wordsKb('30-words-smaller', { title: 'New in', sub: 'Slide 1 of 5', img: 'w-k1-newin-long', bbox: BB.long, label: 'Name', where: '35 letters · slide 1', fit: 'warn', font: "'Instrument Serif'", fs: 22, lines: ['Eggless Dark', 'Chocolate Truffle Cake'], sug: ['Cake', 'Cakes', 'Cake,'] });
wordsKb('30b-words-smaller-hi', { hi: 1, title: 'नया', sub: 'स्लाइड 1 / 5', img: 'w-k3-newin-long', bbox: BB.longHi, label: 'नाम', where: '41 अक्षर · स्लाइड 1', fit: 'warn', font: "'Tiro Devanagari Hindi'", fs: 20, lines: ['राजस्थानी दुल्हन मेहंदी,', 'हाथ और पैर दोनों'] });
wordsKb('30c-words-too-long', { title: 'New in', sub: 'Slide 1 of 5', img: 'w-k1-newin-lastfit', bbox: BB.last, label: 'Name', where: 'post keeps the last fit', fit: 'bad', badTxt: 'Too long · 4 words over', font: "'Instrument Serif'", fs: 16, lines: ['Eggless Dark Chocolate', 'Truffle Cake with Fresh', 'Strawberries, Cream and', '<span class="over">a Handwritten Name Tag</span>'], sug: ['Tag', 'Tags', 'Tag,'] });
wordsKb('31-words-price-390', { title: 'New in', sub: 'Slide 1 of 5', img: 'w-k1-newin', bbox: BB.price, label: 'Price', where: 'line 3 of 3 · slide 1', fit: 'ok', font: 'Geist', fs: 24, lines: ['₹1,100 / kg'], sug: ['kg', 'kilo', 'kgs'] });
wordsKb('32-words-k3-hi', { hi: 1, title: 'नया', sub: 'स्लाइड 1 / 5', img: 'w-k3-newin', bbox: BB.hi, label: 'नाम', where: 'लाइन 2 / 3 · स्लाइड 1', fit: 'ok', font: "'Tiro Devanagari Hindi'", fs: 24, lines: ['राजस्थानी', 'दुल्हन मेहंदी'] });

/* ---------- Board 6: Creator brand deal (C1 @riya.wears x @neel.threads) ---------- */
add('33-c1-home-brand-deal', phone('33-c1-home-brand-deal', topbar(KIT.c1) + split('en') +
  `<div style="height:4px"></div>` + chips(['All', 'Brand deal', 'Reels', 'New in', 'Tips', 'Before / after', 'Festivals'], 1, { taps: [0, 1] }) +
  `<div style="margin:-2px 16px 14px;padding:12px 14px;border-radius:16px;background:#161618;border:1px solid #2a2a2e;font-size:13px;line-height:18px;color:#a1a1a6"><b style="color:#f5f5f5;font-size:14px">For gifted or paid posts.</b> Pick Free gift or Paid in Look: a large label goes on every slide and frame, and the caption starts with it.</div>` +
  `<div class="grid"><div class="col">${card(A('c1-newin'), 'New in', '5 slides · your look', { tap: 2 })}</div><div class="col">${card(A('c1-reel'), 'Product Reel', '', { badge: BR.reel('en') })}</div></div>` + nav('en'), { time: '19:05' }));
function dealSheet(o) {
  const seg = ['No', 'Free gift', 'Paid'].map((a) => `<span class="opt${o.deal === a ? ' on' : ''}"${tap(o.t && o.t.deal === a ? o.t.n : 0)}>${a}</span>`).join('');
  const fr = [['scallop', 'Scallop'], ['print', 'Print'], ['cameo', 'Cameo'], ['stack', 'Stack']].map(([k, nm]) => `<span class="opt${o.frame === k ? ' on' : ''}" style="font-size:14px;gap:6px">${FR[k](o.frame === k ? '#d7ff3d' : '#a1a1a6')}${nm}</span>`).join('');
  return `<div class="sheet" style="bottom:84px;box-shadow:none"><div class="grab"></div><div class="panel" style="padding-bottom:14px">
    <div class="lrow"><label>Brand deal <em>ASCI label on every slide</em></label><div class="seg" style="grid-template-columns:repeat(3,1fr)">${seg}</div></div>
    ${o.deal === 'No' ? '' : `<div class="lrow"><label>Brand <em>from Recent</em></label><div style="display:flex;gap:8px;align-items:center"><div style="flex:1.25;height:48px;border-radius:14px;background:#1c1c1f;display:flex;align-items:center;padding:0 14px;font-size:16px;min-width:0">@neel.threads</div><div style="flex:1;height:48px;border-radius:14px;background:#1c1c1f;display:flex;flex-direction:column;justify-content:center;padding:0 14px;min-width:0"><span style="font-size:11px;color:#a1a1a6;line-height:13px">Code · optional</span><span style="font-size:15px;line-height:19px;font-weight:600;letter-spacing:.04em">RIYA10</span></div></div></div>`}
    ${o.note ? `<div style="margin-top:10px;padding:10px 12px;border-radius:12px;background:rgba(255,181,71,.1);color:#ffcf8a;font-size:13px;line-height:18px">${o.note}</div>` : `<div class="lrow"><label>Style</label><div class="seg" style="grid-template-columns:1fr 1fr"><span class="opt on">Elegant</span><span class="opt">Bold</span></div></div>`}
    <div class="lrow"><label>Frame</label><div class="seg" style="grid-template-columns:repeat(4,1fr)">${fr}</div></div></div></div>`;
}
const DEAL_H = 362;
function c1Look(id, img, o) {
  const h = 812 - 60 - 84 - DEAL_H;
  add(id, phone(id, ehead('New in', 'Brand deal · 5 slides', { tap: o.ctaTap }) + stage(A(img), 0.8, 60, h, { pad: 10 }) + dealSheet({ frame: 'stack', ...o }) + tabs(2), { time: '19:06' }));
}
c1Look('34-c1-look-none', 'c1-newin-none', { deal: 'No', t: { deal: 'Free gift', n: 3 } });
c1Look('35-c1-look-free-gift', 'c1-newin', { deal: 'Free gift', ctaTap: 4 });
c1Look('36-c1-look-paid', 'c1-newin-paid', { deal: 'Paid', note: 'Paid partnership: also switch on Instagram’s own “Paid partnership” label when you post. Postique can’t do that part for you.' });
add('37-c1-share', phone('37-c1-share', ehead('New in', 'Brand deal · 5 slides') + stage(A('c1-newin'), 0.8, 60, 812 - 60 - 84 - DEAL_H, { pad: 10 }) + `<div class="scrim"></div>
  <div class="sheet"><div class="grab"></div><div class="shh"><b>Share</b><span class="ib">${I.x}</span></div>
  ${capBox('<b>Ad · @neel.threads (free gift)</b><br>New in my wardrobe: the Bandhani Mul Dupatta 💙 Get it at @neel.threads, code RIYA10.')}
  <div class="big"${tap(5)}><span class="wa">${I.post('#0b0b0c')}</span><span class="tx"><b>Instagram post</b><span>5 slides · label on each</span></span><span class="pv" style="height:50px;width:40px"><img src="${A('c1-newin')}"></span></div>
  ${tgts([[I.story(), 'Story', 'Instagram'], [I.reel(), 'Reel', 'Instagram'], [I.status('#f5f5f5'), 'Status', 'WhatsApp'], [I.dl(), 'Save', 'To phone']])}<div style="height:36px"></div></div>`, { time: '19:07' }));

/* ---------- Board 7: Personal side ---------- */
add('38-personal-home-today-app', phone('38-personal-home-today-app', APPSHOT('personal-home-en'), { time: '18:40' }));
add('39-personal-home-today-card', phone('39-personal-home-today-card', APPSHOT('personal-today-en') + `<span data-tap="1" style="position:absolute;left:127px;top:323px;width:121px;height:40px"></span>`, { time: '18:40' }));
add('40-personal-home-today-card-hi', phone('40-personal-home-today-card-hi', APPSHOT('personal-today-hi'), { time: '18:40' }));

/* ---------- Board 8 (R1.1): a video in a slot ---------- */
add('41-r11-picker-video', phone('41-r11-picker-video', picker(['k1-cookies', 'k1-cake2', 'k1-brownies', 'k1-tray', 'k1-dough', 'k1-plate', 'k1-hand', 'k1-bowl', 'k1-stack'], [0, 2, 8], { title: 'Select up to 4 items', video: { 0: '0:14', 4: '0:41', 7: '0:09' }, taps: ['1', 0, '2', 0, 0, 0, 0, 0, '3'], addTap: 4 })));
{
  const CLIP_H = 300, h = 812 - 60 - 84 - CLIP_H;
  const film = Array.from({ length: 8 }, (_, i) => `<span style="flex:1;height:56px;background:url(${PH('k1-cookies')}) ${20 + i * 9}% ${30 + (i % 3) * 18}%/${260 + (i % 2) * 40}% no-repeat"></span>`).join('');
  const over = `<span class="badge" style="left:50%;transform:translateX(-50%);top:auto;bottom:40%;background:rgba(0,0,0,.66)">${I.play('#fff', 9)} Playing · 0:03</span>`;
  add('42-r11-video-slot', phone('42-r11-video-slot', ehead('Offer', 'Moving post · 8 s video', { mv: 1 }) + stage(A('v-k1-offer'), 0.5625, 60, h, { pad: 10, over }) +
    `<div class="sheet" style="bottom:84px;height:${CLIP_H}px;box-shadow:none"><div class="grab"></div><div class="panel"><div class="ph" style="height:40px"><b style="font-size:17px">Clip</b><span>Best moment picked</span></div>
    <div style="position:relative;display:flex;gap:2px;border-radius:10px;overflow:hidden;margin-top:2px">${film}<span style="position:absolute;top:0;bottom:0;left:37%;width:25%;border-radius:10px;box-shadow:0 0 0 3px #d7ff3d,0 0 0 999px rgba(0,0,0,.55)"></span></div>
    <div style="font-size:12px;color:#a1a1a6;margin-top:8px;line-height:16px">Drag the window. The beat sets its length: 2 bars, 3 s.</div>
    <div class="lrow" style="margin-top:12px"><label>Sound</label><div class="seg" style="grid-template-columns:repeat(3,1fr)"><span class="opt on">Music</span><span class="opt">Music + clip</span><span class="opt">Clip only</span></div></div>
    <div class="row2" style="margin-top:12px"><span class="btn ghost" style="flex:1;height:44px">Use a photo instead</span><span class="btn ghost" style="flex:1;height:44px">Pick another</span></div></div></div>` + tabs(0), { time: '10:40' }));
  add('43-r11-share-video', phone('43-r11-share-video', ehead('Offer', 'Moving post · 8 s video', { mv: 1 }) + stage(A('v-k1-offer'), 0.5625, 60, h, { pad: 10 }) + `<div class="scrim"></div>
    <div class="sheet"><div class="grab"></div><div class="shh"><b>Share</b><span class="ib">${I.x}</span></div>
    ${capBox('15% off every Christmas order above ₹1,500, till Sunday 21 Dec 🎄 Order on WhatsApp 98765 43210. <span class="tag">#punebakers</span>')}
    <div class="big"><span class="wa">${I.wa('#0b0b0c')}</span><span class="tx"><b>WhatsApp Business</b><span>Status · video · 8 s</span></span><span class="pv"><img src="${A('v-k1-offer')}"></span></div>
    ${tgts([[I.reel(), 'Reel', 'Video'], [I.story(), 'Story', 'Video'], [I.post(), 'Post', 'Video 4:5'], [I.dl(), 'Save', 'MP4']])}<div style="font-size:12px;color:#a1a1a6;text-align:center;margin-top:12px">Making the video takes about 20 s on this phone.</div><div style="height:36px"></div></div>`, { time: '10:41' }));
}

document.body.innerHTML = S.map((s) => s.html).join('');
window.SCREENS = S.map((s) => s.id);
