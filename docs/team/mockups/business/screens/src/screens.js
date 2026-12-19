/* Builds every mock screen into <body>. Each .phone[id] is screenshotted by render.cjs. Not app code. */
const S = '../../../../../../public/samples/full/';
const PH = {
  cake: S + 'cake-candles.dc1616.jpg', choc: 'img/choc-cake.jpg', chai: S + 'kulhad-chai.8d6dc6.jpg', cafe: S + 'cafe-window.db8c63.jpg',
  balloons: S + 'party-balloons.101fd6.jpg', coffee: S + 'coffee-view.74e974.jpg', diya: S + 'diya-diwali.cadfa5.jpg',
  dupatta: S + 'dupatta-turned.3c1b69.jpg', bluewall: S + 'rajasthan-wall.613125.jpg', arches: S + 'jaipur-gate.60a57b.jpg',
  market: S + 'market-spice.cb7c95.jpg', bangles: S + 'bangles-hands.15f17f.jpg', mehendi: S + 'mehendi-hands.dbcc4d.jpg',
  marigold: S + 'flowers-window.c759f7.jpg', hands: S + 'hands-linked.918a69.jpg', thali: S + 'thali.87e867.jpg',
  chaihand: S + 'chai-hand.b7e66a.jpg', biryani: S + 'biryani.66f779.jpg', friends: S + 'friends-two-now.4f704b.jpg',
  rain: S + 'monsoon-rain.7db5cd.jpg', popcorn: S + 'popcorn-movie.5aa58f.jpg', lane: S + 'delhi-lane.36e66a.jpg',
  dosa: S + 'dosa-breakfast.8ab676.jpg', beach: S + 'friends-beach-backs.de310a.jpg', palm: S + 'palm-sky.605334.jpg',
  holi: S + 'holi-colour.e0d336.jpg', auto: S + 'autorickshaw.08b55f.jpg',
};

/* ---------- icons ---------- */
const I = {
  gear: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  back: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M20 12H5M11 5l-7 7 7 7"/></svg>',
  chev: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6l6 6-6 6"/></svg>',
  chevl: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M15 6l-6 6 6 6"/></svg>',
  redo: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/></svg>',
  plus: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  x: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  star: '<svg width="12" height="12" viewBox="0 0 24 24" fill="#d7ff3d"><path d="M12 2l3 6.9 7.5.6-5.7 4.9 1.8 7.3L12 17.8 5.4 21.7l1.8-7.3L1.5 9.5 9 8.9z"/></svg>',
  img: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/></svg>',
  words: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 6h16M4 12h10M4 18h13"/></svg>',
  look: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/></svg>',
  drop: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3s7 7.6 7 12a7 7 0 0 1-14 0c0-4.4 7-12 7-12z"/></svg>',
  type: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 5h14M12 5v15M9 20h6"/></svg>',
  grid: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/></svg>',
  note: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>',
  status: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-dasharray="4.6 2.6"><circle cx="12" cy="12" r="9.5"/></svg>',
  igpost: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="3" width="16" height="18" rx="3"/><path d="M4 15l4.5-4 4 3.5L16 12l4 3.5"/></svg>',
  story: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M9 5.5h6" stroke-linecap="round"/></svg>',
  reel: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M3 8.5h18M8 3.5l3 5M13.5 3.5l3 5"/><path d="M10 12.5v5l4.5-2.5z" fill="currentColor"/></svg>',
  save: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
  copy: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
  lock: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  drag: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>',
  check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  wa: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z"/></svg>',
  shop: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9h16M9 20v-6h6v6"/></svg>',
  list: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/></svg>',
  photos: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="14" height="14" rx="2.5"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/></svg>',
  drafts: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/></svg>',
  globe: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z"/></svg>',
  user: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.4 4.2-6.5 8-6.5s7 2.1 8 6.5"/></svg>',
  handshake: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 11l4-4 5 2 4-2 5 4-6 6-3-2-3 2z"/></svg>',
};
I.share = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.8l7.4-4.4M8.3 13.2l7.4 4.4"/></svg>';
I.waG = '<svg width="30" height="30" viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" fill="#25d366"/><path d="M9 23.5l1.1-3.6A7.5 7.5 0 1 1 13 22.6z" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/><path d="M13.2 12.6c.2-.5.5-.5.8-.5h.5c.2 0 .4.1.5.4l.7 1.6c.1.2 0 .4-.1.6l-.5.6c-.1.1-.1.3 0 .5.6 1 1.4 1.8 2.4 2.3.2.1.4.1.5-.1l.6-.7c.2-.2.4-.2.6-.1l1.5.7c.2.1.3.3.3.5 0 .9-.6 1.6-1.5 1.7-2.8.3-6.6-3-6.4-6z" fill="#fff"/></svg>';

/* ---------- Android status bar (the audience is Android India) ---------- */
const sbar = (dark, time = '10:24') => `<div class="sb" ${dark ? 'style="color:#1b1714"' : ''}><span>${time}</span><span class="ic">
<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 20.5L1.2 9.1a15.6 15.6 0 0 1 21.6 0z"/></svg>
<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M22 2v20H2z"/></svg>
<svg width="10" height="16" viewBox="0 0 10 18"><rect x="1" y="2.5" width="8" height="15" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".6"/><rect x="3.5" y=".5" width="3" height="2" rx=".6" fill="currentColor" opacity=".6"/><rect x="2.4" y="6" width="5.2" height="10.2" rx="1" fill="currentColor"/></svg></span></div>`;
const gbar = (dark) => `<div class="gbar ${dark ? 'dark' : ''}"><i></i></div>`;

/* ---------- kits: canonical values from D-A's kits.md (design/business-templates) ---------- */
const K = {
  k1: { name: 'Gulmohar Bakes', city: 'Pune', wa: '98765 43210', handle: '@gulmohar.bakes', lang: 'Hinglish', acc: 'oklch(0.50 0.150 8)' },
  k2: { name: 'Neel Threads', city: 'Jaipur', wa: '98290 12345', handle: '@neel.threads', lang: 'English', acc: 'oklch(0.40 0.140 268)' },
  k3: { name: 'मेहर स्टूडियो', city: 'लखनऊ', wa: '94150 67890', handle: '@mehr.studio', lang: 'हिंदी', acc: 'oklch(0.47 0.095 122)', hi: true },
  c1: { name: '@riya.wears', acc: 'oklch(0.55 0.120 40)' },
};
/* logo marks, same drawings as D-A's tpl.js; the avatar shows the mark only (no wordmark: unreadable at 32-44 px) */
function mark(k, size, col) {
  if (k === 'k1') {
    let p = '';
    for (let i = 0; i < 5; i++) p += `<ellipse cx="50" cy="27" rx="14" ry="21" transform="rotate(${i * 72} 50 50)" fill="${i === 0 ? 'none' : col}" stroke="${col}" stroke-width="5"/>`;
    return `<svg width="${size}" height="${size}" viewBox="0 0 100 100">${p}<circle cx="50" cy="50" r="6" fill="${col}"/></svg>`;
  }
  if (k === 'k2') {
    let d = '';
    for (let i = 0; i < 9; i++) { const v = 12 + i * 9.5; d += `<circle cx="${v}" cy="8" r="2.6"/><circle cx="${v}" cy="92" r="2.6"/><circle cx="8" cy="${v}" r="2.6"/><circle cx="92" cy="${v}" r="2.6"/>`; }
    return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" fill="${col}">${d}<rect x="18" y="18" width="64" height="64" fill="none" stroke="${col}" stroke-width="4"/><path d="M50 30 C62 40 64 54 50 70 C36 54 38 40 50 30 Z"/></svg>`;
  }
  if (k === 'k3') return `<svg width="${size}" height="${size}" viewBox="0 0 100 100"><path d="M60 16 C86 22 90 58 70 76 C52 92 24 84 22 62 C20 44 40 38 52 46 C60 52 56 62 48 60" fill="none" stroke="${col}" stroke-width="6" stroke-linecap="round"/><circle cx="60" cy="16" r="6" fill="${col}"/><circle cx="76" cy="10" r="4" fill="${col}"/></svg>`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 100 100"><text x="50" y="68" text-anchor="middle" font-family="Instrument Serif" font-style="italic" font-size="58" fill="${col}">R</text></svg>`;
}
const logo = (k, px) => `<span class="lg" style="width:${px}px;height:${px}px;background:${K[k].acc}">${mark(k, Math.round(px * 0.62), '#f6f1e9')}</span>`;

/* ---------- template cards = D-A's exports (da/x) or D-A's renderer with honest day-1 values (da/gen) ---------- */
const X = (f) => `da/x/${f}.jpg`, G = (f) => `da/gen/${f}.jpg`, PHO = (f) => `da/photos/${f}.jpg`;
const tcard = (src, r = '45', over = '') => `<div class="tc r${r}"><img src="${src}">${over}</div>`;
const addChip = (t, y = 50) => `<span class="addc" style="top:${y}%">${I.plus.replace('width="22" height="22"', 'width="14" height="14"')}${t}</span>`;

/* ---------- strings ---------- */
const NB = '\u2002·\u2002';
const T = {
  en: { personal: 'Personal', business: 'Business', today: 'Today', todayPost: 'Today’s post', share: 'Share', templates: 'Templates', music: 'Music',
        chips: ['Today', 'New in', 'Reels', 'Offers', 'Prices', 'Reviews', 'Restock', 'Festivals', 'Collab'],
        names: { newin: ['New in', `Carousel${NB}5 slides`], reel: ['Product Reel', `Reel${NB}on the beat`], prices: ['Price list', 'From your list'], offer: ['Offer', `Status${NB}+ post`], love: ['Customer love', 'From a review screenshot'], restock: ['Restock', `Status${NB}+ post`], fest: ['Festival + order', `Status${NB}+ post`] },
        add: { offer: 'Add your offer', prices: 'Add your prices', love: 'Paste a review' } },
  hi: { personal: 'पर्सनल', business: 'बिज़नेस', today: 'आज', todayPost: 'आज की पोस्ट', share: 'शेयर करें', templates: 'टेम्पलेट', music: 'म्यूज़िक',
        chips: ['आज', 'नया', 'रील', 'ऑफ़र', 'रेट कार्ड', 'रिव्यू', 'रीस्टॉक', 'त्योहार', 'कोलैब'],
        names: { newin: ['नया आया', `कैरोसेल${NB}5 स्लाइड`], reel: ['प्रोडक्ट रील', `रील${NB}बीट पर`], prices: ['रेट कार्ड', 'आपकी लिस्ट से'], offer: ['ऑफ़र', `स्टेटस${NB}+ पोस्ट`], love: ['ग्राहकों का प्यार', 'रिव्यू के स्क्रीनशॉट से'], restock: ['बुकिंग खुली', `स्टेटस${NB}+ पोस्ट`], fest: ['त्योहार + ऑर्डर', `स्टेटस${NB}+ पोस्ट`] },
        add: { offer: 'ऑफ़र जोड़ें', prices: 'अपने रेट जोड़ें', love: 'रिव्यू पेस्ट करें' } },
};

/* ---------- Home pieces ---------- */
function header(kit) {
  return `<header class="top"><div class="brand"><span class="logo-wm">Postique</span><span class="dot"></span></div>
    <div class="tr">${kit ? `<span class="kitav" data-tap="kit">${logo(kit, 34)}</span>` : ''}<span class="gb">${I.gear}</span></div></header>`;
}
const split = (t, right) => `<div class="split ${right ? 'right' : ''}"><span class="split-pill"></span>
  <button class="${right ? '' : 'on'}">${t.personal}<small>23</small></button><button class="${right ? 'on' : ''}">${t.business}<small>8</small></button></div>`;
const chips = (t, on = -1, dot = true, dx = 0) => `<div class="chips"><div class="in2" style="transform:translateX(${-dx}px)">${t.chips.map((c, i) => `<span class="chip ${i === on ? 'on' : ''}" ${i === on ? 'data-tap="chip"' : ''}>${i === 0 && dot ? '<i class="ld"></i>' : ''}${c}</span>`).join('')}</div></div>`;
const tabbar = (t) => `<div class="tabbar"><div class="on">${I.grid}${t.templates}</div><div>${I.note}${t.music}</div></div>`;
function card(post, [name, sub], badge, tapId, bb = true) {
  return `<div class="card" ${tapId ? `data-tap="${tapId}"` : ''}><div class="card-frame">${badge ? `<span class="badge ${bb ? 'bb' : ''}">${badge}</span>` : ''}${post}</div>
    <div class="card-meta"><span class="card-name">${name}</span><span class="card-sub">${sub}</span></div></div>`;
}
const BADGE = { newin: '⇆ 5', reel: '♪', offer: '♪', restock: '♪', fest: '♪', prices: '⇆ 1', love: '⇆ 3' };
const R916 = { reel: 1 };
function todayCard(t, img, sub, btn, r = '45') {
  return `<div class="today" data-tap="today"><div class="tp">${tcard(img, r)}</div><div class="tt">
    <span class="tl"><i class="ld"></i>${t.today}</span><b>${t.todayPost}</b><span class="ts">${sub}</span>
    <span class="tgo" data-tap="todaygo">${btn}</span></div></div>`;
}

/* ---------- screens ---------- */
const screens = [];
const add = (id, html, cls = '') => screens.push(`<div class="phone ${cls}" id="${id}">${html}</div>`);
const tilt = (src, l, t, w, deg, r = '45') => `<div style="position:absolute;left:${l}px;top:${t}px;width:${w}px;transform:rotate(${deg}deg);border-radius:7px;overflow:hidden;box-shadow:0 8px 20px -8px #000">${tcard(src, r)}</div>`;

// 01 first run
add('01-first-run', `${sbar()}<div class="app">${header()}
  <div class="fr"><h3>Who’s this for?</h3><div class="opts">
    <button class="opt"><div class="art">
      <div style="position:absolute;left:8px;top:10px;width:64px;height:84px;border-radius:8px;overflow:hidden;transform:rotate(-6deg);box-shadow:0 8px 20px -8px #000"><img src="${PH.friends}" style="width:100%;height:100%;object-fit:cover"></div>
      <div style="position:absolute;left:58px;top:4px;width:66px;height:92px;border-radius:8px;overflow:hidden;transform:rotate(5deg);box-shadow:0 8px 20px -8px #000;background:#efe7da;padding:5px"><img src="${PH.beach}" style="width:100%;height:68%;object-fit:cover;border-radius:3px"><div style="font:italic 13px 'Instrument Serif';color:#222;margin-top:3px">Goa, finally</div></div>
    </div><b>For me</b><span class="s">Trips, friends, birthdays</span></button>
    <button class="opt" data-tap="shop" style="border-color:#3a4419;background:linear-gradient(160deg,#20260f,#1c1c1f 70%)"><div class="art">
      ${tilt(X('newin-k1-s1'), 10, 8, 72, -5)}${tilt(X('fest-k3'), 62, 2, 64, 6)}
    </div><b>For my shop</b><span class="s">Your name and logo on every post</span></button>
  </div></div>
  ${split(T.en, false)}
  <div class="sechead"><h2>Pick a template. Add your photos. Post.</h2></div>
  <div class="grid">
    ${card(`<div style="aspect-ratio:4/5;background:#efe7da;padding:8px"><img src="${PH.holi}" style="width:100%;height:78%;object-fit:cover"><div style="font:italic 20px 'Instrument Serif';color:#1b1714;margin-top:6px">Holi, 2026</div></div>`, ['Twelve frames', '8 slides'], '⇆ 8', '', false)}
    ${card(`<div style="aspect-ratio:4/5;background:#121212;display:grid;grid-template-columns:1fr 1fr;gap:3px;padding:3px"><img src="${PH.chaihand}" style="width:100%;height:100%;object-fit:cover"><img src="${PH.lane}" style="width:100%;height:100%;object-fit:cover"><img src="${PH.dosa}" style="width:100%;height:100%;object-fit:cover"><img src="${PH.auto}" style="width:100%;height:100%;object-fit:cover"></div>`, ['Photo dump', '3 slides'], '⇆ 3', '', false)}
  </div>${tabbar(T.en)}</div>${gbar()}`);

/* ---------- setup: one sheet, six steps; the Christmas post at the top becomes theirs as they go ---------- */
const K0CARDS = [['k0-newin', 'newin'], ['k0-offer', 'offer'], ['k0-prices', 'prices'], ['k0-reel', 'reel', '916'], ['k0-fest', 'fest'], ['k0-restock', 'restock']];
function k0grid(n = 6) {
  return `<div class="grid">${K0CARDS.slice(0, n).map(([f, nm, r]) => card(tcard(G(f), r || '45'), T.en.names[nm], BADGE[nm])).join('')}</div>`;
}
function setupBg() {
  return `<div class="app">${header()}${split(T.en, true)}<div class="sechead"><h2>Posts for your shop</h2></div>${k0grid(4)}${tabbar(T.en)}</div>`;
}
function setup(step, body, opts = {}) {
  const segs = [1, 2, 3, 4, 5, 6].map((n) => `<i class="${n < step ? 'done' : n === step ? 'cur' : ''}"></i>`).join('');
  return `${sbar()}${setupBg()}<div class="scrim"></div>
  <div class="sheet setup ${opts.kb ? 'kbo' : ''}" style="top:72px;${opts.kb ? `bottom:${opts.kbh}px;padding-bottom:12px` : ''}"><div class="grab"><i></i></div>
    <div class="prog"><span class="seg">${segs}</span>${step < 6 ? `<span class="tbtn">Skip</span>` : '<span style="width:32px"></span>'}</div>
    ${body}</div>${opts.kb || ''}${gbar()}`;
}
// highlight boxes on D-A's fest-k1 (1080 x 1350): what this step changes
const HL = {
  name: 'left:36%;top:89.6%;width:28%;height:4%;border-radius:99px',
  logo: 'left:36.4%;top:89.4%;width:5%;height:4.4%;border-radius:50%',
  wa: 'left:32%;top:76.4%;width:36%;height:3.6%;border-radius:99px',
  photo: 'left:24.4%;top:8.8%;width:51.2%;height:50%;border-radius:50% 50% 4px 4px / 22% 22% 4px 4px',
};
const prevPost = (w, src, hl, filter = '') => `<div class="prev"><div class="pw" style="width:${w}px"><div class="tc r45"><img src="${src}" style="${filter ? `filter:${filter}` : ''}">${hl ? `<i class="hlb" style="${HL[hl]}"></i>` : ''}</div></div></div>`;
const GREY = 'grayscale(1) contrast(.95)';
const KB_ALPHA = `<div class="kb"><div class="sug"><span>Bakes</span><span>Bakers</span><span>Bakery</span></div>
  <div class="r">${'qwertyuiop'.split('').map((c) => `<span class="k">${c}</span>`).join('')}</div>
  <div class="r" style="padding:0 18px">${'asdfghjkl'.split('').map((c) => `<span class="k">${c}</span>`).join('')}</div>
  <div class="r"><span class="k w">⇧</span>${'zxcvbnm'.split('').map((c) => `<span class="k">${c}</span>`).join('')}<span class="k w">⌫</span></div>
  <div class="r"><span class="k w">?123</span><span class="k">,</span><span class="k sp"></span><span class="k">.</span><span class="k go">→</span></div></div>`;
const KB_NUM = `<div class="kb num"><div class="sug"><span></span><span></span><span></span></div>
  ${[['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ']].reduce((a, c, i) => a + (i % 3 === 0 ? '<div class="r">' : '') + `<span class="k">${c[0]}<small>${c[1] || '&nbsp;'}</small></span>` + (i % 3 === 2 ? '</div>' : ''), '')}
  <div class="r"><span class="k" style="font-size:16px">*#</span><span class="k">0<small>+</small></span><span class="k" style="background:#8ab4f8;color:#0b1a33">→</span></div></div>`;
const nextBtn = `<button class="nxt" data-tap="next" aria-label="Next"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>`;

add('02-setup-1-name', setup(1, `${prevPost(124, G('setup-a'), 'name', GREY)}
  <h2 class="q">What’s your shop called?</h2>
  <div class="field"><span>Gulmohar Bakes</span><i class="caret"></i><span style="flex:1"></span>${nextBtn}</div>
  <div class="sell"><span class="chip on" data-tap="sell">${I.check}Food</span><span class="chip">Clothes</span><span class="chip">Beauty</span><span class="chip">Creator</span><span class="chip">Other</span></div>`, { kb: KB_ALPHA, kbh: 282 }));
add('03-setup-2-logo', setup(2, `${prevPost(236, G('setup-a'), 'logo', GREY)}
  <div class="foot"><h2 class="q">Add your logo</h2><p class="qs">We take your colour from it.</p>
  <button class="btn" data-tap="logo">${I.img} Add logo</button>
  <span class="link" style="align-self:center">No logo? Use “G” for now</span></div>`));
add('04-setup-3-colour', setup(3, `${prevPost(236, G('setup-b'), 'all')}
  <div class="foot"><h2 class="q">Your colour</h2><p class="qs">Taken from your logo. Tap another if you like.</p>
  <div class="sw"><i class="on" style="background:${K.k1.acc}"></i><i style="background:#6b2d5c"></i><i style="background:#d9892b"></i><i style="background:#2f6e6a"></i><i class="dk" style="background:#1b1714"></i><i class="more"></i></div>
  <button class="btn" data-tap="next">Next</button></div>`).replace('class="prev"', 'class="prev hl-all"'));
add('05-setup-4-whatsapp', setup(4, `${prevPost(136, G('setup-c'), 'wa')}
  <h2 class="q">WhatsApp number</h2><p class="qs">Goes on your posts so people can order.</p>
  <div class="field"><span class="pre">+91</span><span>98765 43210</span><i class="caret"></i><span style="flex:1"></span>${nextBtn}</div>`, { kb: KB_NUM, kbh: 290 }));
add('06-setup-5-photos', setup(5, `${prevPost(236, G('setup-c'), 'photo')}
  <div class="foot"><h2 class="q">3 photos of what you sell</h2><p class="qs">Your posts start with these.</p>
  <button class="btn" data-tap="addphotos">${I.photos} Add photos</button></div>`));
add('06b-setup-5-photos-added', setup(5, `${prevPost(206, G('fest-k1-d1'), 'photo')}
  <div class="foot"><h2 class="q">3 photos of what you sell</h2><p class="qs">Your posts start with these.</p>
  <div class="slots"><div class="sl f"><img src="${PHO('k1-plum')}"></div><div class="sl f"><img src="${PHO('k1-cake2')}"></div><div class="sl f"><img src="${PHO('k1-cookies')}"></div></div>
  <button class="btn" data-tap="next">Next</button></div>`));
add('07-setup-6-done', setup(6, `<div class="prev" style="position:relative">
    <div class="pw" style="position:absolute;width:150px;left:calc(50% - 170px);top:calc(50% - 80px);transform:rotate(-7deg);opacity:.85">${tcard(G('prices-k1-d1'))}</div>
    <div class="pw" style="position:absolute;width:150px;left:calc(50% + 20px);top:calc(50% - 80px);transform:rotate(7deg);opacity:.85">${tcard(G('newin-k1-d1'))}</div>
    <div class="pw" style="position:relative;width:216px;z-index:2">${tcard(G('fest-k1-d1'))}</div></div>
  <div class="foot"><h2 class="q" style="text-align:center">Gulmohar Bakes is ready</h2><p class="qs" style="text-align:center">Every post now has your name, logo and colour.</p>
  <button class="btn" data-tap="next">See my posts</button></div>`));

// 08 before: no kit. D-A's layouts in a neutral kit, every slot empty and named ("Your product", "Your offer")
add('08-feed-before', `${sbar()}<div class="app">${header()}${split(T.en, true)}
  <div class="myc" data-tap="mk"><span class="mki">${I.shop.replace('width="20" height="20"', 'width="26" height="26"')}</span>
    <div style="flex:1;min-width:0"><b>Make it yours</b><div class="s">Your name, logo and photos on every post</div></div><span style="color:var(--muted)">${I.chev}</span></div>
  ${chips(T.en, -1, false)}${k0grid(6)}${tabbar(T.en)}</div>${gbar()}`);

// 09-11 the aha, day 1 right after setup: only what setup gave (name, logo, colour, number, 3 photos). Missing values get an Add chip.
function feedCards(k, t, order, day1) {
  return `<div class="grid">${order.map((n) => {
    const r = R916[n] ? '916' : '45';
    let img, over = '';
    if (day1) {
      img = G(`${n}-${k}-d1`);
      if (t.add[n]) over = addChip(t.add[n], n === 'love' ? 52 : n === 'offer' ? 22 : 56);
    } else img = X(n === 'reel' ? `reel-${k}-frame0` : n === 'newin' ? `newin-${k}-s1` : n === 'love' ? `love-${k}-s1` : n === 'offer' || n === 'restock' ? `${n}-${k}-feed` : `${n}-${k}`);
    return card(tcard(img, r, over), t.names[n], BADGE[n]);
  }).join('')}</div>`;
}
function feed(k, lang, today, order, day1) {
  const t = T[lang];
  return `${sbar()}<div class="app ${lang === 'hi' ? 'hi' : ''}">${header(k)}${split(t, true)}
    ${todayCard(t, today.img, today.sub, `${I.share} ${t.share}`, today.r)}
    ${chips(t)}${feedCards(k, t, order, day1)}${tabbar(t)}</div>${gbar()}`;
}
const D1 = {
  k1: feed('k1', 'en', { img: G('newin-k1-d1'), sub: 'New in, from your 3 new photos' }, ['fest', 'reel', 'offer', 'prices', 'love'], true),
  k2: feed('k2', 'en', { img: G('newin-k2-d1'), sub: 'New in, from your 3 new photos' }, ['reel', 'fest', 'prices', 'offer', 'love'], true),
  k3: feed('k3', 'hi', { img: G('newin-k3-d1'), sub: 'आपकी 3 नई फ़ोटो से' }, ['reel', 'fest', 'offer', 'prices', 'love'], true),
};
add('09-feed-after-k1', D1.k1);
add('10-feed-after-k2', D1.k2);
add('11-feed-after-k3-hi', D1.k3);
// 12-14 week 2: they have added a price list, an offer, a stock note and pasted a review, so every card is D-A's full export
add('12-feed-k1-week2-full', feed('k1', 'en', { img: X('fest-k1'), sub: 'Christmas is in 6 days' }, ['newin', 'reel', 'offer', 'prices', 'love', 'restock'], false), 'long');
add('13-feed-k2-week2-full', feed('k2', 'en', { img: X('offer-k2-feed'), sub: 'Your 20% offer ends Sunday' }, ['newin', 'reel', 'prices', 'restock', 'love', 'fest'], false), 'long');
add('14-feed-k3-hi-week2-full', feed('k3', 'hi', { img: X('love-k3-s1'), sub: 'ग्राहकों का प्यार, आपके रिव्यू से' }, ['newin', 'reel', 'prices', 'offer', 'restock', 'fest'], false), 'long');

/* ---------- Today (a later morning, Sat 19 Dec; Christmas in 6 days -> Festival + order) ---------- */
add('15-today-notification', `<div class="lock sys"><div class="wall"></div>${sbar(false, '')}
  <div class="clk">9:12</div><div class="dt">Saturday, 19 December</div>
  <div class="noti" data-tap="noti"><span class="ai"><span class="dot" style="background:#0b0b0c;width:7px;height:7px"></span></span>
    <div class="nb"><div class="nh"><span>Postique</span><span>·</span><span>now</span></div>
      <div class="nt">Today’s post is ready</div><div class="nx">Merry Christmas, with plum cake orders. Add today’s photo and share.</div></div>
    <div class="nthumb">${tcard(G('fest-k1-empty'))}</div></div>
  <div style="position:absolute;bottom:56px;left:0;right:0;display:flex;justify-content:space-between;padding:0 40px;color:#e6dde9">
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.6 3.6a1 1 0 0 1-.25 1z"/></svg>
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="6" width="18" height="14" rx="3"/><circle cx="12" cy="13" r="3.5"/><path d="M8 6l1.5-2h5L16 6"/></svg></div></div>${gbar()}`);

function editor({ title, sub, canvas, cw, panel, extra = '', cta = 'Share', time = '9:12' }) {
  return `${sbar(false, time)}<div class="app"><div class="ed-top"><span class="back">${I.back}</span><div class="tt"><b>${title}</b><span>${sub}</span></div>
    <span class="rs">${I.redo}</span><span class="cta" data-tap="share">${cta}</span></div>
    <div class="stage"><div class="cv" style="width:${cw}px">${canvas}</div></div>${panel}${extra}</div>${gbar()}`;
}
const etabs = (on = 0) => `<div class="etabs">${[[I.img, 'Photos'], [I.words, 'Words'], [I.look, 'Look'], [I.drop, 'Colour'], [I.type, 'Type']].map(([i, n], j) => `<div class="${j === on ? 'on' : ''}">${i}${n}</div>`).join('')}</div>`;
const REC = [['k1-cake2', 'Tue', 1], ['k1-cookies', 'Mon'], ['k1-brownies', 'Sun', 1], ['k1-cake', 'Sat']];
const recent = (first = '', items = REC) => `<div class="recent">${first}${items.map(([p, d, st]) => `<div class="rc"><div class="im"><img src="${PHO(p)}">${st ? `<span class="st">${I.star}</span>` : ''}</div><small>${d}</small></div>`).join('')}</div>`;
const CW = 334;
const panelPhotos = (first, hint) => `<div class="panel"><div class="grab"><i></i></div><div class="ptxt"><span>${hint}</span></div>${recent(first)}${etabs(0)}</div>`;
const addTile = `<div class="rc"><div class="im add" data-tap="addtile">${I.plus}</div><small style="color:var(--accent);font-weight:600">Today</small></div>`;
const canvasImg = (src, over = '') => `<div class="tc r45" style="border-radius:4px"><img src="${src}">${over}</div>`;
const archRing = `<i class="hlb arch" style="${HL.photo}"></i>`;

add('16-today-editor', editor({ title: 'Merry Christmas', sub: 'Today’s post', cw: CW,
  canvas: `${canvasImg(G('fest-k1-empty'), archRing)}
    <span class="addpill" data-tap="add" style="top:${CW * 1.25 * 0.34 - 24}px">${I.plus} Add today’s photo</span>
    <span class="skipl" data-tap="skip" style="top:${CW * 1.25 + 10}px">Not today, use Tue’s photo</span>`,
  panel: panelPhotos(addTile, 'Your recent photos. ★ = kept.') }));

add('17-today-photo-picker', `${sbar(false, '9:12')}<div class="app"><div class="ed-top"><span class="back">${I.back}</span><div class="tt"><b>Merry Christmas</b><span>Today’s post</span></div><span class="rs">${I.redo}</span><span class="cta">Share</span></div>
  <div class="stage"><div class="cv" style="width:${CW}px">${canvasImg(G('fest-k1-empty'))}</div></div></div>
  <div class="scrim" style="background:rgba(0,0,0,.55)"></div>
  <div class="pp sys"><div class="grab" style="height:22px"><i style="background:#8e8e98;width:32px;height:4px"></i></div>
    <div class="ph"><span class="xx">${I.x}</span><b>Select a photo</b></div>
    <div class="ptabs"><span class="on">Photos</span><span>Albums</span></div>
    <div class="dh">Today</div>
    <div class="pg"><div data-tap="pick"><img src="${PHO('k1-plum')}"></div><div><img src="${PHO('k1-plum.ugly')}"></div><div><img src="${PHO('k1-earlgrey')}"></div></div>
    <div class="dh">Yesterday</div>
    <div class="pg"><div><img src="${PH.friends}"></div><div><img src="${PH.rain}"></div><div><img src="${PH.popcorn}"></div><div><img src="${PH.chaihand}"></div><div><img src="${PH.palm}"></div><div><img src="${PH.dosa}"></div></div>
    <div class="dh">Tue, 15 Dec</div>
    <div class="pg"><div><img src="${PHO('k1-cake2')}"></div><div><img src="${PH.lane}"></div><div><img src="${PH.auto}"></div></div></div>${gbar()}`);

add('18-today-editor-photo-added', editor({ title: 'Merry Christmas', sub: 'Today’s post', cw: CW,
  canvas: canvasImg(X('fest-k1')),
  panel: panelPhotos(`<div class="rc"><div class="im" style="box-shadow:inset 0 0 0 2px var(--accent)"><img src="${PHO('k1-plum')}"></div><small style="color:var(--text);font-weight:600">Today</small></div>`, 'Tap the photo on the post to move or swap it.') }));

add('19-today-skip-chip', editor({ title: 'Merry Christmas', sub: 'Today’s post', cw: CW,
  canvas: `${canvasImg(G('fest-k1-tue'))}
    <span class="usechip" data-tap="chg" style="top:${CW * 1.25 + 12}px">${I.photos.replace('width="20" height="20"', 'width="16" height="16"')}Using your photo from Tue <span class="chg">Change</span></span>`,
  panel: panelPhotos(addTile, 'Your recent photos. ★ = kept.') }));

/* ---------- share sheet: caption, then the last target used as the big button, with a preview of what it gets ---------- */
function shareSheet({ caption, main, rest, L = ['Share', 'Caption', 'Copy'], cls = '' }) {
  return `<div class="scrim"></div><div class="sheet ${cls}"><div class="grab"><i></i></div>
    <div class="shead"><h3>${L[0]}</h3><span class="x">${I.x}</span></div>
    <div class="cap"><div class="ch"><span>${L[1]}</span><span class="acts"><button aria-label="Another caption">${I.redo.replace('width="20" height="20"', 'width="16" height="16"')}</button><button class="cp">${I.copy} ${L[2]}</button></span></div><p>${caption}</p></div>
    <button class="tgt-main" data-tap="target">${main.icon}<span class="tm"><b>${main.label}</b><small>${main.sub}</small></span><span class="tthumb">${tcard(main.thumb, '916')}</span></button>
    <div class="tgts">${rest.map(([i, n, s]) => `<div class="tgt">${i}${n}<small>${s}</small></div>`).join('')}</div></div>`;
}
const edBg = (src, title, sub = 'Today’s post', time = '9:13', cta = 'Share') => `${sbar(false, time)}<div class="app"><div class="ed-top"><span class="back">${I.back}</span><div class="tt"><b>${title}</b><span>${sub}</span></div><span class="rs">${I.redo}</span><span class="cta">${cta}</span></div>
  <div class="stage"><div class="cv" style="width:${CW}px">${canvasImg(src)}</div></div></div>`;
const IG = [[I.igpost, 'Post', 'Instagram'], [I.story, 'Story', 'Instagram'], [I.reel, 'Reel', 'Instagram'], [I.save, 'Save', 'To phone']];

add('20-share-k1', `${edBg(X('fest-k1'), 'Merry Christmas')}
  ${shareSheet({ caption: 'Merry Christmas! 🎄 Plum cake orders open till 23 Dec.\nWhatsApp 98765 43210 · Gulmohar Bakes, Pune\n<span class="tag">#punebakers #christmascake</span>',
    main: { icon: I.waG, label: 'WhatsApp Status', sub: 'This 9:16 version, moving', thumb: X('fest-k1-status') }, rest: IG })}${gbar()}`);

// 21 chips: Prices picked
add('21-home-chips-prices', `${sbar(false, '11:18')}<div class="app">${header('k1')}${split(T.en, true)}${chips(T.en, 4, true, 120)}
  <div class="grid">${card(tcard(X('prices-k1')), ['Price list', 'Menu · 12 items'], '⇆ 1', 'pcard')}${card(tcard(X('prices-k1-status'), '916'), ['Price list · Status', '8 rows a frame'], '♪')}</div>${tabbar(T.en)}</div>${gbar()}`);

// 29 the price post editor (words from the kit's lists) and 29b its share sheet
add('29-editor-price-list', editor({ title: 'Price list', sub: 'Menu · December', cw: CW, time: '11:19',
  canvas: canvasImg(X('prices-k1')),
  panel: `<div class="panel"><div class="grab"><i></i></div>
    <div class="ptxt"><span>From your price lists. Items turned off are hidden.</span></div>
    <div class="chips" style="margin:6px 0 10px"><div class="in2"><span class="chip on">All 3 lists</span><span class="chip">Cakes</span><span class="chip">Cookies & brownies</span><span class="chip">Tea loaves</span></div></div>
    <div style="padding:0 16px 14px"><span class="btn ghost" style="height:48px;font-size:15px">${I.list} Edit price lists</span></div>${etabs(1)}</div>` }));
add('29b-share-price-list', `${edBg(X('prices-k1'), 'Price list', 'Menu · December', '11:19')}
  ${shareSheet({ caption: 'December menu is here 🎂 Sab kuch eggless bhi milta hai.\nWhatsApp 98765 43210 · Gulmohar Bakes, Pune\n<span class="tag">#punebakers #homebaker</span>',
    main: { icon: I.waG, label: 'WhatsApp Status', sub: '2 frames, 8 rows each', thumb: X('prices-k1-status') }, rest: IG })}${gbar()}`);

// 22 Settings row
add('22-settings-kit-row', `${sbar()}<div class="app"><div class="ptop c"><span class="back">${I.chevl}</span><h1>Settings</h1></div>
  <div class="grp"><div class="row" data-tap="kitrow">${logo('k1', 44)}<div class="rt"><b>Gulmohar Bakes</b><span>Your shop · Pune</span></div><span class="rv">${I.chev}</span></div>
    <div class="row"><span class="ri">${I.list}</span><div class="rt"><b>Price lists</b><span>3 lists · 12 items</span></div><span class="rv">${I.chev}</span></div>
    <div class="row"><span class="ri">${I.photos}</span><div class="rt"><b>Photos</b><span>Recent 9 · Kept 3</span></div><span class="rv">${I.chev}</span></div></div>
  <div class="grp"><div class="row"><span class="ri">${I.drafts}</span><div class="rt"><b>Drafts</b><span>2 drafts</span></div><span class="rv">${I.chev}</span></div>
    <div class="row"><span class="ri">${I.globe}</span><div class="rt"><b>Language</b></div><span class="segc" style="margin:0;width:96px;grid-template-columns:1fr 1fr"><span class="on" style="height:32px">EN</span><span style="height:32px">हि</span></span></div></div>
  <div class="grp"><div class="row"><span class="ri" style="background:#1f2410;color:var(--accent)">${I.lock}</span><div class="rt"><b>About and privacy</b><span>Your kit stays on this phone.</span></div><span class="rv">${I.chev}</span></div></div></div>${gbar()}`);

// 23 kit page
function kitPage(k, title, sub, rows, strip) {
  return `${sbar()}<div class="app"><div class="ptop"><span class="back">${I.chevl}</span><h1>${title}</h1></div>
    <div style="display:flex;align-items:center;gap:14px;padding:4px 16px 16px">${logo(k, 64)}<div style="flex:1;min-width:0"><div style="font-size:22px;font-weight:600">${K[k].name}</div><div style="color:var(--muted);font-size:14px;margin-top:2px">${sub}</div></div><span class="btn sm ghost">Edit</span></div>
    <div style="display:flex;gap:10px;padding:0 16px 16px;overflow:hidden">${strip.map(([src, r]) => `<div style="width:116px;flex:none;border-radius:10px;overflow:hidden;align-self:flex-start">${tcard(src, r || '45')}</div>`).join('')}</div>
    <div class="grp">${rows.map(([i, n, v, tap]) => `<div class="row" style="min-height:52px" ${tap ? `data-tap="${tap}"` : ''}><span class="ri">${i}</span><div class="rt"><b style="font-size:15px">${n}</b></div><span class="rv">${v}</span></div>`).join('')}</div></div>${gbar()}`;
}
const dotc = (c) => `<i style="width:22px;height:22px;border-radius:50%;background:${c};display:block"></i>`;
add('23-kit-page-k1', kitPage('k1', 'Your shop', 'Posts in Hinglish', [
  [I.drop, 'Colour', dotc(K.k1.acc)], [I.wa, 'WhatsApp', '98765 43210'], [I.user, 'Instagram', '@gulmohar.bakes'],
  [I.globe, 'City', 'Pune'], [I.list, 'Price lists', `3 lists ${I.chev}`, 'lists'], [I.photos, 'Photos', `Recent 9 · Kept 3 ${I.chev}`],
  [I.look, 'Postique logo on posts', '<span class="tog"></span>'],
], [[X('newin-k1-s1')], [X('prices-k1')], [X('fest-k1')]]));

// 24 price lists (D-A's 12 items in 3 lists, plus one seasonal item turned off)
const PL = [['Chocolate truffle', 'per kg', '1,100', 1], ['Gulkand pista', 'per kg', '1,200', 1], ['Red velvet', 'per kg', '1,150', 1], ['Lotus Biscoff', 'per kg', '1,350', 1], ['Christmas plum cake', 'with rum-soaked fruit, or without', '900', 1], ['Mango cheesecake', 'per kg · summer only', '1,300', 0]];
add('24-price-lists', `${sbar()}<div class="app"><div class="ptop"><span class="back">${I.chevl}</span><h1>Price lists</h1></div>
  <div class="seg3"><span class="chip on">Cakes <small>6</small></span><span class="chip">Cookies & brownies <small>4</small></span><span class="chip">Tea loaves <small>3</small></span></div>
  <div class="grp">${PL.map(([n, s, p, on]) => `<div class="pl-row ${on ? '' : 'off'}"><span class="drag">${I.drag}</span><div class="nm"><b>${n}</b><span>${s}</span></div><span class="pr">₹${p}</span><span class="tog ${on ? 'on' : ''}" ${on ? '' : 'data-tap="toggle"'}></span></div>`).join('')}
    <div class="addrow">${I.plus} Add item</div></div>
  <p style="margin:-4px 20px 0;color:var(--muted);font-size:13px;line-height:18px">Items turned off stay saved. They don’t show on posts.</p>
  <div style="position:absolute;left:16px;right:16px;bottom:40px"><button class="btn" data-tap="mkpost">Make a price post</button></div></div>${gbar()}`);

// 25 creator kit (C1)
add('25-creator-kit-c1', kitPage('c1', 'Your creator kit', 'Creator · Fashion · 8.4K', [
  [I.drop, 'Colour', dotc(K.c1.acc)], [I.user, 'Instagram', '@riya.wears'], [I.look, 'Niche', 'Fashion'],
  [I.handshake, 'Collab label', `Free gift ${I.chev}`], [I.photos, 'Photos', `Recent 14 ${I.chev}`], [I.globe, 'Post language', 'English'],
], [[X('newin-c1-s1')], [X('newin-c1-status'), '916'], [X('newin-c1-s2')]]));

// 26 Collab sheet in the editor
add('26-collab-toggle', `${sbar()}<div class="app"><div class="ed-top"><span class="back">${I.back}</span><div class="tt"><b>New in</b><span>Creator · @riya.wears</span></div><span class="rs">${I.redo}</span><span class="cta">Share</span></div>
  <div class="stage"><div class="cv" style="width:236px">${canvasImg(X('newin-c1-s1'))}</div></div></div>
  <div class="sheet" style="padding-bottom:40px;box-shadow:0 -1px 0 var(--line)"><div class="grab"><i></i></div>
    <div class="shead"><h3>Collab</h3><span class="tog on" data-tap="collab"></span></div>
    <div class="row" style="background:var(--raised);border-radius:16px;min-height:56px;margin-bottom:12px"><div class="rt"><span style="margin:0 0 2px">Brand</span><b style="font-size:16px">@neel.threads</b></div><span class="rv" style="font-size:14px">Change</span></div>
    <div class="segc" style="grid-template-columns:1.5fr 1fr .6fr"><span>Paid partnership</span><span class="on" data-tap="gift">Free gift</span><span>Ad</span></div>
    <div class="lblprev"><img src="${PHO('k2-drape')}"><span>FREE GIFT · @neel.threads</span><small>On every slide</small></div>
    <p style="display:flex;gap:8px;align-items:flex-start;margin:4px 4px 16px;color:var(--muted);font-size:13px;line-height:18px"><span style="margin-top:2px">${I.lock}</span><span>The label stays on every slide and frame while Collab is on. Follows ASCI’s label guidelines.</span></p>
    <button class="btn">Done</button></div>${gbar()}`);

// 27 Collab share (C1): caption first line per kits.md
add('27-share-collab-c1', `${edBg(X('newin-c1-s1'), 'New in', 'Creator · @riya.wears', '18:40')}
  ${shareSheet({ caption: 'Ad · @neel.threads (free gift)\nThis indigo bandhani dupatta, 3 ways to wear it. Code RIYA10 for 10% off till 31 Dec 💙',
    main: { icon: I.reel, label: 'Instagram Reel', sub: 'With beat · label on every frame', thumb: X('reel-c1-frame0') },
    rest: [[I.waG.replace('width="30" height="30"', 'width="24" height="24"'), 'Status', 'WhatsApp'], [I.igpost, 'Post', 'Instagram'], [I.story, 'Story', 'Instagram'], [I.save, 'Save', 'To phone']] })}${gbar()}`);

// 28 share sheet in Hindi (K3)
add('28-share-k3-hi', `${edBg(X('newin-k3-s1'), 'राजस्थानी दुल्हन मेहंदी', 'आज की पोस्ट', '10:05', 'शेयर')}
  ${shareSheet({ caption: 'नई डिज़ाइन: राजस्थानी दुल्हन मेहंदी, ₹5,100 से ✨\nव्हाट्सऐप 94150 67890\u2002·\u2002मेहर स्टूडियो, लखनऊ\n<span class="tag">#lucknowmehendi #bridalmehendi</span>',
    main: { icon: I.waG, label: 'व्हाट्सऐप स्टेटस', sub: 'यह 9:16 वर्ज़न, चलता हुआ', thumb: X('newin-k3-status') }, L: ['शेयर करें', 'कैप्शन', 'कॉपी'], cls: 'hi',
    rest: [[I.igpost, 'पोस्ट', 'इंस्टाग्राम'], [I.story, 'स्टोरी', 'इंस्टाग्राम'], [I.reel, 'रील', 'इंस्टाग्राम'], [I.save, 'सेव', 'फ़ोन में']] })}${gbar()}`);

document.body.innerHTML = screens.join('');
window.__ready = true;
