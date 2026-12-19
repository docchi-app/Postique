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
const sbar = (dark, time = '9:41') => `<div class="sb" ${dark ? 'style="color:#1b1714"' : ''}><span>${time}</span><span class="ic">
<svg width="16" height="12" viewBox="0 0 16 12" fill="currentColor"><path d="M1 11h2V8H1zM5 11h2V6H5zM9 11h2V3H9zM13 11h2V0h-2z"/></svg>
<svg width="16" height="12" viewBox="0 0 16 12" fill="currentColor"><path d="M8 11.5L.5 3.6a10.6 10.6 0 0 1 15 0z"/></svg>
<svg width="24" height="12" viewBox="0 0 24 12"><rect x=".5" y=".5" width="20" height="11" rx="3" fill="none" stroke="currentColor" opacity=".5"/><rect x="2" y="2" width="14" height="8" rx="1.6" fill="currentColor"/><rect x="21.5" y="4" width="1.8" height="4" rx=".9" fill="currentColor" opacity=".5"/></svg></span></div>`;
const gbar = (dark) => `<div class="gbar ${dark ? 'dark' : ''}"><i></i></div>`;

/* ---------- kits ---------- */
const K = {
  k0: { id: 'k0', name: 'Your shop', ini: 'Y', phone: '', city: '' },
  k1: { id: 'k1', name: 'Gulmohar Bakes', city: 'Pune', phone: '98765 43210', handle: '@gulmoharbakes', lang: 'Hinglish' },
  k2: { id: 'k2', name: 'Neel Threads', city: 'Jaipur', phone: '98290 00000', handle: '@neelthreads', lang: 'English' },
  k3: { id: 'k3', name: 'मेहर स्टूडियो', city: 'लखनऊ', phone: '94150 00000', handle: '@mehrstudio', lang: 'हिंदी', hi: true },
  kc: { id: 'kc', name: '@riya.wears', city: '', phone: '', handle: '@riya.wears', lang: 'English' },
};
function logo(k, px) {
  const s = `width:${px}px;height:${px}px`;
  if (k === 'k1') return `<span class="lg" style="${s}"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#a8325a"/>
    <g transform="translate(50 36)" fill="#ffd9e2">${[0, 72, 144, 216, 288].map((a) => `<ellipse rx="6" ry="11" transform="rotate(${a}) translate(0 -10)"/>`).join('')}<circle r="4.5" fill="#f2b54a"/></g>
    <text x="50" y="80" text-anchor="middle" font-family="Instrument Serif" font-style="italic" font-size="26" fill="#fff4f6">Gulmohar</text></svg></span>`;
  if (k === 'k2') return `<span class="lg" style="${s};border-radius:22%"><svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#2f3c8f"/>
    <rect x="9" y="9" width="82" height="82" fill="none" stroke="#c9d0ff" stroke-width="2" stroke-dasharray="1 5" stroke-linecap="round"/>
    <text x="50" y="64" text-anchor="middle" font-family="Instrument Serif" font-size="46" fill="#f1f3ff" letter-spacing="-1">NT</text></svg></span>`;
  if (k === 'k3') return `<span class="lg" style="${s}"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#56742a"/>
    <circle cx="50" cy="50" r="41" fill="none" stroke="#e3ebc8" stroke-width="1.5" stroke-dasharray="2 4"/>
    <text x="50" y="63" text-anchor="middle" font-family="Tiro Devanagari Hindi" font-size="34" fill="#f6f8ee">मेहर</text></svg></span>`;
  if (k === 'kc') return `<span class="lg" style="${s}"><svg viewBox="0 0 100 100"><defs><linearGradient id="gc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e08a5f"/><stop offset="1" stop-color="#9c3f2c"/></linearGradient></defs><circle cx="50" cy="50" r="50" fill="url(#gc)"/>
    <text x="50" y="66" text-anchor="middle" font-family="Instrument Serif" font-style="italic" font-size="50" fill="#fff6f2">r</text></svg></span>`;
  return `<span class="lg" style="${s}"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#d9d2c8" stroke="#a49a8e" stroke-width="2" stroke-dasharray="6 6"/>
    <text x="50" y="62" text-anchor="middle" font-family="Inter Tight" font-weight="600" font-size="30" fill="#6d645a">LOGO</text></svg></span>`;
}

/* ---------- copy per kit ---------- */
const C = {
  k0: { newin: ['New in', 'Product name', '000', '', 'thali'], reel: ['Product name', 'chaihand'], prices: ['Price list', [['Item one', '000'], ['Item two', '000'], ['Item three', '000'], ['Item four', '000'], ['Item five', '000'], ['Item six', '000']]],
        offer: ['00%', 'off', 'On everything\ntill Sunday', 'biryani'], restock: ['Product name', 'Only a few left', 'chai'], festival: ['Festival name', 'Order by date', 'diya'], love: ['Your customer’s words go here'], cta: 'Order on WhatsApp' },
  k1: { newin: ['New in', 'Chocolate truffle cake', '1,100', '1 kg', 'choc'], reel: ['Truffle cake, aaj fresh', 'choc'],
        prices: ['Cakes', [['Chocolate truffle · 1 kg', '1,100'], ['Red velvet · 1 kg', '1,250'], ['Rose pistachio · 1 kg', '1,400'], ['Pineapple · ½ kg', '450'], ['Black forest · 1 kg', '950']]],
        offer: ['10%', 'off', 'Brownie boxes\nis hafte', 'coffee'], restock: ['Fudge brownies', 'Sirf 6 boxes bache', 'cafe'], festival: ['Christmas cakes', 'Order by 23 Dec', 'cake'],
        love: ['Your customer’s words go here'], cta: 'WhatsApp karo' },
  k2: { newin: ['New in', 'Indigo dabu kurta', '1,850', '', 'dupatta'], reel: ['Block print, by hand', 'bluewall'],
        prices: ['Kurtas', [['Dabu kurta · cotton', '1,850'], ['Bagru kurta · cotton', '1,650'], ['Sanganeri kurta', '1,450'], ['Kurta + dupatta set', '2,900'], ['Indigo dupatta', '890']]],
        offer: ['20%', 'off', 'All block prints\ntill Sunday', 'market'], restock: ['Indigo dupattas', 'Only 6 left', 'arches'], festival: ['Christmas gifting', 'Order by 22 Dec', 'bluewall'],
        love: ['Your customer’s words go here'], cta: 'Shop on WhatsApp' },
  k3: { newin: ['नया', 'दुल्हन मेहंदी', '5,100', 'से', 'mehendi'], reel: ['शादी की मेहंदी', 'mehendi'],
        prices: ['रेट कार्ड', [['दुल्हन मेहंदी (हाथ + पैर)', '5,100'], ['सगाई की मेहंदी', '2,100'], ['अरबी डिज़ाइन (एक हाथ)', '500'], ['मेहमानों की मेहंदी (प्रति व्यक्ति)', '300'], ['हेयर स्पा', '1,200']]],
        offer: ['15%', 'छूट', 'दुल्हन पैकेज पर\n31 दिसंबर तक', 'marigold'], restock: ['दिसंबर की बुकिंग', 'सिर्फ़ 3 तारीखें बचीं', 'bangles'], festival: ['नए साल की बुकिंग', '28 दिसंबर तक बुक करें', 'marigold'],
        love: ['आपके ग्राहक की बात यहाँ'], cta: 'व्हाट्सऐप करें', ba: ['पहले', 'बाद में', 'दुल्हन मेहंदी'] },
  kc: { newin: ['New in', 'Indigo dabu dupatta', '', '', 'dupatta'], reel: ['3 ways to wear it', 'dupatta'] },
};

/* ---------- template posts (placeholders in each kit's colours) ---------- */
const kh = (k, light) => `<div class="kh" style="left:6.67cqw;top:6.67cqw;${light ? 'color:#f6f1e9' : ''}">${logo(k, 0).replace('width:0px;height:0px', '')}<span>${K[k].name}</span></div>`;
const img = (key, pos = 'center') => `<img src="${PH[key]}" style="object-position:${pos}">`;
const hip = (k) => (K[k].hi ? ' hip' : '');
const collabPill = (word = 'FREE GIFT', brand = '@neelthreads', top = 6.67) => `<div style="position:absolute;left:6.67cqw;top:${top}cqw;height:4.8cqw;padding:0 2.4cqw;border-radius:99px;background:rgba(27,23,20,.85);color:#f6f1e9;font:600 2.4cqw/4.8cqw 'Inter Tight';letter-spacing:.12em;display:flex;align-items:center;gap:1.2cqw;z-index:3">${word} · ${brand}</div>`;
const P = {
  newin(k, o = {}) {
    let [lab, ttl, price, unit, ph] = C[k].newin;
    if (o.generic) { ttl = K[k].hi ? 'इस हफ़्ते नया' : 'New this week'; price = ''; }
    const photo = o.photo || ph;
    return `<div class="post r45 ${k}${hip(k)}">
      ${o.collab ? collabPill() : kh(k)}
      <div class="lab" style="position:absolute;right:6.67cqw;top:8.4cqw">${o.collab ? '' : lab}</div>
      <div class="win" style="left:6.67cqw;top:16.5cqw;width:86.66cqw;height:68cqw;border-radius:43.3cqw 43.3cqw 2.4cqw 2.4cqw">${o.nophoto ? `<svg style="position:absolute;left:50%;top:55%;width:14cqw;height:14cqw;transform:translate(-50%,-50%);opacity:.35" viewBox="0 0 24 24" fill="none" stroke="#6d645a" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/></svg>` : img(photo, o.pos || 'center')}</div>
      <div class="disp" style="position:absolute;left:6.67cqw;right:6.67cqw;top:89cqw;font-size:${K[k].hi ? 8.6 : 9.4}cqw;white-space:nowrap">${o.title || ttl}</div>
      <div style="position:absolute;left:6.67cqw;right:6.67cqw;top:106cqw;display:flex;align-items:center;justify-content:space-between">
        ${price ? `<span class="pill"><span class="rupee">₹</span>${price}${unit ? `&nbsp;<span style="opacity:.75;font-weight:500">${unit}</span>` : ''}</span>` : o.collab ? `<span class="body" style="font-size:3cqw;font-weight:600">${K.kc.name}</span>` : '<span></span>'}
        ${o.collab ? `<span class="lab" style="opacity:.7">Styled by me</span>` : o.wa === false || !K[k].phone ? (k === 'k0' && o.wa !== false ? '<span class="body wa" style="font-size:2.8cqw;opacity:.45">WhatsApp number</span>' : '') : `<span class="body wa" style="font-size:2.8cqw;font-weight:600;opacity:.85">${K[k].hi ? 'व्हाट्सऐप' : 'WhatsApp'} ${K[k].phone}</span>`}
      </div><div class="grain"></div></div>`;
  },
  reel(k, o = {}) {
    let [ttl, ph] = C[k].reel;
    if (o.generic) ttl = K[k].hi ? 'इस हफ़्ते नया' : 'New this week';
    return `<div class="post r916 ${k}${hip(k)}" style="background:#111">
      <div class="win" style="inset:0">${img(o.photo || ph, o.pos || 'center')}</div>
      <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.35) 0%,transparent 28%,transparent 52%,rgba(0,0,0,.72) 100%)"></div>
      ${o.collab ? collabPill('FREE GIFT', '@neelthreads', 24) : kh(k, true).replace('top:6.67cqw', 'top:24cqw')}
      <div class="disp" style="position:absolute;left:6.67cqw;right:20cqw;top:112cqw;font-size:${K[k].hi ? 10 : 11}cqw;color:#f6f1e9">${ttl}</div>
      ${C[k].newin[2] && !o.collab && !o.generic && !o.noprice ? `<div style="position:absolute;left:6.67cqw;top:${K[k].hi ? 140 : 136}cqw"><span class="pill"><span class="rupee">₹</span>${C[k].newin[2]}${C[k].newin[3] ? ' ' + C[k].newin[3] : ''}</span></div>` : ''}
      <div class="grain"></div></div>`;
  },
  prices(k, o = {}) {
    let [ttl, rows] = C[k].prices;
    const hi = K[k].hi;
    if (o.empty) rows = rows.map(() => [hi ? 'आइटम' : 'Item', '000']);
    const dy = o.v ? 26 : 0;
    const sh = (h) => h.replace(/top:(\d+(\.\d+)?)cqw/g, (m, n) => `top:${+n + dy}cqw`);
    return sh(`<div class="post ${o.v ? 'r916' : 'r45'} ${k}${hip(k)}">
      ${kh(k)}
      <div class="disp" style="position:absolute;left:6.67cqw;top:17cqw;font-size:${hi ? 11.5 : 14}cqw">${ttl}</div>
      <div style="position:absolute;left:6.67cqw;top:${hi ? 35 : 34}cqw;width:12cqw;height:1.1cqw;background:var(--B)"></div>
      <div style="position:absolute;left:6.67cqw;right:6.67cqw;top:42cqw;display:flex;flex-direction:column;gap:${hi ? 2.6 : 3.2}cqw;${o.empty ? 'opacity:.35' : ''}">
        ${rows.map(([n, p]) => `<div class="body" style="display:flex;align-items:baseline;gap:1.6cqw;font-size:${hi ? 3.5 : 3.6}cqw"><span style="white-space:nowrap">${n}</span><span style="flex:1;border-bottom:.35cqw dotted rgba(27,23,20,.35);transform:translateY(-.6cqw)"></span><b style="font-variant-numeric:tabular-nums;font-weight:600"><span class="rupee">₹</span>${p}</b></div>`).join('')}
      </div>
      <div class="body" style="position:absolute;left:6.67cqw;right:6.67cqw;top:110cqw;font-size:3cqw;font-weight:600;display:flex;justify-content:space-between"><span>${C[k].cta}</span><span style="opacity:.7">${K[k].phone}</span></div>
      ${o.empty ? `<span style="position:absolute;left:50%;top:${hi ? 62 : 60}cqw;transform:translateX(-50%);white-space:nowrap;height:9cqw;padding:0 4cqw;border-radius:99px;background:#0b0b0c;color:#f5f5f5;font:600 4cqw/9cqw ${hi ? 'Mukta' : 'Geist'},sans-serif">+ ${hi ? 'अपने रेट जोड़ें' : 'Add your prices'}</span>` : ''}
      <div class="grain"></div></div>`);
  },
  offer(k, o = {}) {
    const [big, off, line, ph] = C[k].offer;
    const hi = K[k].hi;
    return `<div class="post r916 bold ${k}${hip(k)}">
      ${kh(k, true).replace('top:6.67cqw', 'top:24cqw')}
      <div class="disp" style="position:absolute;left:5cqw;top:36cqw;font-size:42cqw;line-height:.85">${big}</div>
      <div class="disp" style="position:absolute;left:7cqw;top:${hi ? 70 : 72}cqw;font-size:${hi ? 13 : 17}cqw">${off}</div>
      <div class="body" style="position:absolute;left:6.67cqw;top:${hi ? 92 : 93}cqw;font-size:4.6cqw;white-space:pre-line;opacity:.92">${line}</div>
      <div class="win" style="right:-8cqw;top:106cqw;width:62cqw;height:62cqw;border-radius:50%;border:2cqw solid rgba(246,241,233,.9)">${img(ph)}</div>
      <div style="position:absolute;left:6.67cqw;top:${hi ? 140 : 138}cqw"><span class="pill" style="background:#f6f1e9;color:var(--B)">${C[k].cta}</span></div>
      <div class="grain"></div></div>`;
  },
  love(k) {
    const hi = K[k].hi;
    return `<div class="post r45 ${k}${hip(k)}" style="background:var(--paper)">
      <div class="disp" style="position:absolute;left:5cqw;top:0;font-size:44cqw;color:var(--B);line-height:1">“</div>
      <div style="position:absolute;left:6.67cqw;right:10cqw;top:36cqw;font:${hi ? '500 8.4cqw/1.4 Kalam' : '600 10cqw/1.05 Caveat'};opacity:.55">${C[k].love[0]}</div>
      <div class="body" style="position:absolute;left:6.67cqw;top:82cqw;font-size:3.2cqw;opacity:.55">— ${hi ? 'ग्राहक का नाम' : 'Customer name'}</div>
      ${kh(k).replace('top:6.67cqw', 'top:108cqw')}
      <div class="grain"></div></div>`;
  },
  restock(k) {
    const [ttl, line, ph] = C[k].restock;
    const hi = K[k].hi;
    return `<div class="post r916 ${k}${hip(k)}">
      ${kh(k).replace('top:6.67cqw', 'top:24cqw')}
      <div class="win" style="left:6.67cqw;top:36cqw;width:86.66cqw;height:82cqw;border-radius:3.4cqw">${img(ph)}</div>
      <div style="position:absolute;right:4cqw;top:102cqw;width:30cqw;height:30cqw;border-radius:50%;background:var(--B);color:var(--onB);display:grid;place-items:center;text-align:center;transform:rotate(-12deg)"><span class="lab" style="font-size:3.1cqw;line-height:1.25">${hi ? 'फिर से<br>उपलब्ध' : 'Back<br>in stock'}</span></div>
      <div class="disp" style="position:absolute;left:6.67cqw;right:6.67cqw;top:124cqw;font-size:${hi ? 9.5 : 11}cqw">${ttl}</div>
      <div class="body" style="position:absolute;left:6.67cqw;top:${hi ? 140 : 138}cqw;font-size:4.2cqw">${line}</div>
      <div class="grain"></div></div>`;
  },
  festival(k, o = {}) {
    const [ttl, by, ph] = C[k].festival;
    const hi = K[k].hi;
    const photo = o.photo || ph;
    return `<div class="post r45 deep ${k}${hip(k)}">
      ${kh(k, true)}
      <svg style="position:absolute;right:6.67cqw;top:6cqw;width:8cqw;height:8cqw" viewBox="0 0 20 20" fill="#f2c46b"><path d="M10 0l2.2 7.8L20 10l-7.8 2.2L10 20l-2.2-7.8L0 10l7.8-2.2z"/></svg>
      <div class="disp" style="position:absolute;left:6.67cqw;right:6.67cqw;top:17cqw;font-size:${hi ? 10.5 : 13}cqw;text-align:center">${ttl}</div>
      <div class="win" ${o.slot ? 'data-slot' : ''} style="left:22cqw;top:${hi ? 36 : 35}cqw;width:56cqw;height:56cqw;border-radius:50%;border:1.6cqw solid #f6f1e9;${o.empty ? 'background:rgba(246,241,233,.12);border-style:dashed;border-color:rgba(246,241,233,.5)' : ''}">${o.empty ? '' : img(photo, o.pos || 'center')}</div>
      <div style="position:absolute;left:0;right:0;top:97cqw;display:flex;justify-content:center"><span class="pill" style="height:8.4cqw;font-size:4cqw">${by}</span></div>
      <div class="body" style="position:absolute;left:0;right:0;top:110cqw;text-align:center;font-size:3cqw;font-weight:600;opacity:.8">${C[k].cta} · ${K[k].phone}</div>
      <div class="grain"></div></div>`;
  },
  ba(k) {
    const [b, a, ttl] = C[k].ba || ['Before', 'After', 'Before / after'];
    return `<div class="post r45 ${k}${hip(k)}">
      <div class="win" style="left:0;top:0;width:50%;height:94cqw;border-radius:0">${img('hands', '30% center').replace('<img', '<img style="filter:grayscale(1) contrast(.9) brightness(1.05)"')}</div>
      <div class="win" style="left:50%;top:0;width:50%;height:94cqw;border-radius:0">${img('mehendi', '60% center')}</div>
      <div style="position:absolute;left:calc(50% - .6cqw);top:0;width:1.2cqw;height:94cqw;background:#f6f1e9"></div>
      <div style="position:absolute;left:calc(50% - 4.5cqw);top:42cqw;width:9cqw;height:9cqw;border-radius:50%;background:#f6f1e9;box-shadow:0 .5cqw 2cqw rgba(0,0,0,.3)"></div>
      <span class="pill" style="position:absolute;left:4cqw;top:4cqw;background:rgba(27,23,20,.75);color:#f6f1e9">${b}</span>
      <span class="pill" style="position:absolute;right:4cqw;top:4cqw">${a}</span>
      <div class="disp" style="position:absolute;left:6.67cqw;top:99cqw;font-size:8.6cqw">${ttl}</div>
      <div style="position:absolute;right:6.67cqw;top:101cqw">${logo(k, 0).replace('width:0px;height:0px', 'width:9cqw;height:9cqw')}</div>
      <div class="grain"></div></div>`;
  },
};

/* ---------- strings ---------- */
const T = {
  en: { personal: 'Personal', business: 'Business', today: 'Today', todayPost: 'Today’s post', share: 'Share', templates: 'Templates', music: 'Music',
        chips: ['Today', 'New in', 'Reels', 'Offers', 'Prices', 'Reviews', 'Restock', 'Festivals', 'Collab'],
        names: { newin: ['New in', 'Carousel · 4 slides'], reel: ['Product Reel', 'Reel · on the beat'], prices: ['Price list', 'From your list'], offer: ['Offer', 'Status + post'], love: ['Customer love', 'Paste a review'], restock: ['Restock', 'Status + post'], festival: ['Festival + order', 'Status + post'], ba: ['Before / after', 'Reel · wipe on the beat'] } },
  hi: { personal: 'पर्सनल', business: 'बिज़नेस', today: 'आज', todayPost: 'आज की पोस्ट', share: 'शेयर करें', templates: 'टेम्पलेट', music: 'म्यूज़िक',
        chips: ['आज', 'नया', 'रील', 'ऑफ़र', 'रेट', 'रिव्यू', 'रीस्टॉक', 'त्योहार', 'कोलैब'],
        names: { newin: ['नया आया', 'कैरोसेल · 4 स्लाइड'], reel: ['प्रोडक्ट रील', 'रील · बीट पर'], prices: ['रेट कार्ड', 'आपकी लिस्ट से'], offer: ['ऑफ़र', 'स्टेटस + पोस्ट'], love: ['ग्राहकों का प्यार', 'रिव्यू पेस्ट करें'], restock: ['बुकिंग खुली', 'स्टेटस + पोस्ट'], festival: ['त्योहार + ऑर्डर', 'स्टेटस + पोस्ट'], ba: ['पहले / बाद में', 'रील · बीट पर'] } },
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
function feedGrid(k, t, order, day1) {
  const badge = { newin: '⇆ 4', reel: '♪', offer: '♪', ba: '♪', restock: '♪', festival: '♪', prices: '⇆ 2', love: '⇆ 3' };
  return `<div class="grid">${order.map((n) => card(n === 'prices' && day1 ? P.prices(k, { empty: true }) : P[n](k, { noprice: day1 }), t.names[n], badge[n])).join('')}</div>`;
}
function todayCard(k, t, post, sub, btn, ttl) {
  return `<div class="today" data-tap="today"><div class="tp">${post}</div><div class="tt">
    <span class="tl"><i class="ld"></i>${t.today}</span><b>${ttl || t.todayPost}</b><span class="ts">${sub}</span>
    <span class="tgo" data-tap="todaygo">${btn}</span></div></div>`;
}

/* ---------- screens ---------- */
const screens = [];
const add = (id, html, cls = '') => screens.push(`<div class="phone ${cls}" id="${id}">${html}</div>`);

// 01 first run
add('01-first-run', `${sbar()}<div class="app">${header()}
  <div class="fr"><h3>Who’s this for?</h3><div class="opts">
    <button class="opt"><div class="art">
      <div style="position:absolute;left:8px;top:10px;width:64px;height:84px;border-radius:8px;overflow:hidden;transform:rotate(-6deg);box-shadow:0 8px 20px -8px #000"><img src="${PH.friends}" style="width:100%;height:100%;object-fit:cover"></div>
      <div style="position:absolute;left:58px;top:4px;width:66px;height:92px;border-radius:8px;overflow:hidden;transform:rotate(5deg);box-shadow:0 8px 20px -8px #000;background:#efe7da;padding:5px"><img src="${PH.beach}" style="width:100%;height:68%;object-fit:cover;border-radius:3px"><div style="font:italic 13px 'Instrument Serif';color:#222;margin-top:3px">Goa, finally</div></div>
    </div><b>For me</b><span class="s">Trips, friends, birthdays</span></button>
    <button class="opt" data-tap="shop" style="border-color:#3a4419;background:linear-gradient(160deg,#20260f,#1c1c1f 70%)"><div class="art">
      <div style="position:absolute;left:10px;top:8px;width:72px;transform:rotate(-5deg);border-radius:7px;overflow:hidden;box-shadow:0 8px 20px -8px #000">${P.newin('k1')}</div>
      <div style="position:absolute;left:64px;top:2px;width:58px;transform:rotate(6deg);border-radius:7px;overflow:hidden;box-shadow:0 8px 20px -8px #000">${P.offer('k2')}</div>
    </div><b>For my shop</b><span class="s">Your name and logo on every post</span></button>
  </div></div>
  ${split(T.en, false)}
  <div class="sechead"><h2>Pick a template. Add your photos. Post.</h2></div>
  <div class="grid">
    ${card(`<div style="aspect-ratio:4/5;background:#efe7da;padding:8px"><img src="${PH.holi}" style="width:100%;height:78%;object-fit:cover"><div style="font:italic 20px 'Instrument Serif';color:#1b1714;margin-top:6px">Holi, 2026</div></div>`, ['Twelve frames', '8 slides'], '⇆ 8', '', false)}
    ${card(`<div style="aspect-ratio:4/5;background:#121212;display:grid;grid-template-columns:1fr 1fr;gap:3px;padding:3px"><img src="${PH.chaihand}" style="width:100%;height:100%;object-fit:cover"><img src="${PH.lane}" style="width:100%;height:100%;object-fit:cover"><img src="${PH.dosa}" style="width:100%;height:100%;object-fit:cover"><img src="${PH.auto}" style="width:100%;height:100%;object-fit:cover"></div>`, ['Photo dump', '3 slides'], '⇆ 3', '', false)}
  </div>${tabbar(T.en)}</div>${gbar()}`);

// setup sheet helper: one sheet, six steps. The post at the top becomes theirs as they go; the ring shows what this step changes.
function setupBg() {
  return `<div class="app">${header()}${split(T.en, true)}<div class="sechead"><h2>Posts for your shop</h2></div>${feedGrid('k0', T.en, ['newin', 'offer', 'prices', 'reel'])}${tabbar(T.en)}</div>`;
}
function setup(step, body, opts = {}) {
  const segs = [1, 2, 3, 4, 5, 6].map((n) => `<i class="${n < step ? 'done' : n === step ? 'cur' : ''}"></i>`).join('');
  return `${sbar()}${setupBg()}<div class="scrim"></div>
  <div class="sheet setup ${opts.kb ? 'kbo' : ''}" style="top:72px;${opts.kb ? `bottom:${opts.kbh}px;padding-bottom:12px` : ''}"><div class="grab"><i></i></div>
    <div class="prog"><span class="seg">${segs}</span>${step < 6 ? `<span class="tbtn">Skip</span>` : '<span style="width:32px"></span>'}</div>
    ${body}</div>${opts.kb || ''}${gbar()}`;
}
const prevPost = (w, html, hl = '') => `<div class="prev hl-${hl}"><div class="pw" style="width:${w}px">${html}</div></div>`;
const named = (html) => html.replace('<span>Your shop</span>', '<span>Gulmohar Bakes</span>');
const KB_ALPHA = `<div class="kb"><div class="sug"><span>Bakes</span><span>Bakers</span><span>Bakery</span></div>
  <div class="r">${'qwertyuiop'.split('').map((c) => `<span class="k">${c}</span>`).join('')}</div>
  <div class="r" style="padding:0 18px">${'asdfghjkl'.split('').map((c) => `<span class="k">${c}</span>`).join('')}</div>
  <div class="r"><span class="k w">⇧</span>${'zxcvbnm'.split('').map((c) => `<span class="k">${c}</span>`).join('')}<span class="k w">⌫</span></div>
  <div class="r"><span class="k w">?123</span><span class="k">,</span><span class="k sp"></span><span class="k">.</span><span class="k go">→</span></div></div>`;
const KB_NUM = `<div class="kb num"><div class="sug"><span></span><span></span><span></span></div>
  ${[['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ']].reduce((a, c, i) => a + (i % 3 === 0 ? '<div class="r">' : '') + `<span class="k">${c[0]}<small>${c[1] || '&nbsp;'}</small></span>` + (i % 3 === 2 ? '</div>' : ''), '')}
  <div class="r"><span class="k" style="font-size:16px">*#</span><span class="k">0<small>+</small></span><span class="k" style="background:#8ab4f8;color:#0b1a33">→</span></div></div>`;
const nextBtn = `<button class="nxt" data-tap="next" aria-label="Next"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>`;
const k0g = (o = {}) => named(P.newin('k0', { generic: true, nophoto: true, wa: false, ...o }));

// 02 name (+ what they sell: one optional tap that picks the right sample words; "Creator" switches to a creator kit)
add('02-setup-1-name', setup(1, `${prevPost(124, k0g(), 'kh')}
  <h2 class="q">What’s your shop called?</h2>
  <div class="field"><span>Gulmohar Bakes</span><i class="caret"></i><span style="flex:1"></span>${nextBtn}</div>
  <div class="sell"><span class="chip on">${I.check}Food</span><span class="chip">Clothes</span><span class="chip">Beauty</span><span class="chip">Creator</span><span class="chip">Other</span></div>`, { kb: KB_ALPHA, kbh: 282 }));

// 03 logo
add('03-setup-2-logo', setup(2, `${prevPost(236, k0g(), 'logo')}
  <div class="foot"><h2 class="q">Add your logo</h2><p class="qs">We take your colour from it.</p>
  <button class="btn" data-tap="logo">${I.img} Add logo</button>
  <span class="link" style="align-self:center">No logo? Use “G” for now</span></div>`));

// 04 colour
add('04-setup-3-colour', setup(3, `${prevPost(236, P.newin('k1', { generic: true, nophoto: true, wa: false }), 'all')}
  <div class="foot"><h2 class="q">Your colour</h2><p class="qs">Taken from your logo. Tap another if you like.</p>
  <div class="sw"><i class="on" style="background:#a8325a"></i><i style="background:#6b2d5c"></i><i style="background:#d9892b"></i><i style="background:#2f6e6a"></i><i class="dk" style="background:#1b1714"></i><i class="more"></i></div>
  <button class="btn" data-tap="next">Next</button></div>`));

// 05 WhatsApp
add('05-setup-4-whatsapp', setup(4, `${prevPost(136, P.newin('k1', { generic: true, nophoto: true }), 'wa')}
  <h2 class="q">WhatsApp number</h2><p class="qs">Goes on your posts so people can order.</p>
  <div class="field"><span class="pre">+91</span><span>98765 43210</span><i class="caret"></i><span style="flex:1"></span>${nextBtn}</div>`, { kb: KB_NUM, kbh: 290 }));

// 06 photos
add('06-setup-5-photos', setup(5, `${prevPost(206, P.newin('k1', { generic: true, photo: 'choc', pos: '55% 60%' }), 'win')}
  <div class="foot"><h2 class="q">3 photos of what you sell</h2><p class="qs">Your posts start with these.</p>
  <div class="slots"><div class="sl f">${img('choc')}</div><div class="sl f">${img('cake')}</div><div class="sl f">${img('cafe')}</div></div>
  <button class="btn" data-tap="next">Next</button></div>`));

// 07 done
add('07-setup-6-done', setup(6, `<div class="prev" style="position:relative">
    <div class="pw" style="position:absolute;width:150px;left:calc(50% - 170px);top:calc(50% - 80px);transform:rotate(-7deg);opacity:.85">${P.prices('k1', { empty: true })}</div>
    <div class="pw" style="position:absolute;width:150px;left:calc(50% + 20px);top:calc(50% - 80px);transform:rotate(7deg);opacity:.85">${P.festival('k1')}</div>
    <div class="pw" style="position:relative;width:216px;z-index:2">${P.newin('k1', { generic: true, photo: 'choc', pos: '55% 60%' })}</div></div>
  <div class="foot"><h2 class="q" style="text-align:center">Gulmohar Bakes is ready</h2><p class="qs" style="text-align:center">Every post now has your name, logo and colour.</p>
  <button class="btn" data-tap="next">See my posts</button></div>`));

// 08 before (Business side, no kit)
add('08-feed-before', `${sbar()}<div class="app">${header()}${split(T.en, true)}
  <div class="myc" data-tap="mk"><span class="mki">${I.shop.replace('width="20" height="20"', 'width="26" height="26"')}</span>
    <div style="flex:1;min-width:0"><b>Make it yours</b><div class="s">Your name, logo and photos on every post</div></div><span style="color:var(--muted)">${I.chev}</span></div>
  ${chips(T.en, -1, false)}
  ${feedGrid('k0', T.en, ['newin', 'offer', 'prices', 'reel', 'festival', 'restock'])}${tabbar(T.en)}</div>${gbar()}`);

// 09-11 after
function after(k, lang, todayPost, todaySub, order, extraTtl) {
  const t = T[lang];
  return `${sbar()}<div class="app ${lang === 'hi' ? 'hi' : ''}">${header(k)}${split(t, true)}
    ${todayCard(k, t, todayPost, todaySub, `${I.status.replace('width="26" height="26"', 'width="18" height="18"')} ${t.share}`, extraTtl)}
    ${chips(t)}${feedGrid(k, t, order, true)}${tabbar(t)}</div>${gbar()}`;
}
const A1 = after('k1', 'en', P.newin('k1', { generic: true, photo: 'choc', pos: '55% 60%' }), 'New in, from your 3 new photos', ['festival', 'offer', 'prices', 'reel', 'love', 'restock']);
const A2 = after('k2', 'en', P.reel('k2', { photo: 'dupatta', generic: true }), 'A Reel from your 3 new photos', ['offer', 'newin', 'prices', 'restock', 'festival', 'love']);
const A3 = after('k3', 'hi', P.newin('k3', { generic: true }), 'आपकी 3 नई फ़ोटो से', ['ba', 'prices', 'offer', 'reel', 'festival', 'love']);
add('09-feed-after-k1', A1);
add('10-feed-after-k2', A2);
add('11-feed-after-k3-hi', A3);
// long versions (whole feed)
add('12-feed-k1-full', A1, 'long');
add('13-feed-k2-full', A2, 'long');
add('14-feed-k3-hi-full', A3, 'long');

// 15 lock screen notification
add('15-today-notification', `<div class="lock sys"><div class="wall"></div>${sbar(false, '')}
  <div class="clk">9:12</div><div class="dt">Saturday, 19 December</div>
  <div class="noti" data-tap="noti"><span class="ai"><span class="dot" style="background:#0b0b0c;width:7px;height:7px"></span></span>
    <div class="nb"><div class="nh"><span>Postique</span><span>·</span><span>now</span></div>
      <div class="nt">Today’s post is ready</div><div class="nx">Christmas cakes. Add today’s photo and share.</div></div>
    <div class="nthumb">${P.festival('k1', { empty: true })}</div></div>
  <div style="position:absolute;bottom:56px;left:0;right:0;display:flex;justify-content:space-between;padding:0 40px;color:#e6dde9">
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.6 3.6a1 1 0 0 1-.25 1z"/></svg>
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="6" width="18" height="14" rx="3"/><circle cx="12" cy="13" r="3.5"/><path d="M8 6l1.5-2h5L16 6"/></svg></div></div>${gbar()}`);

// editor shell
function editor({ k = 'k1', title, sub, canvas, cw, panel, extra = '', ctaTap = 'share', cta = 'Share', time = '9:12' }) {
  return `${sbar(false, time)}<div class="app"><div class="ed-top"><span class="back">${I.back}</span><div class="tt"><b>${title}</b><span>${sub}</span></div>
    <span class="rs">${I.redo}</span><span class="cta" data-tap="${ctaTap}">${cta}</span></div>
    <div class="stage"><div class="cv" style="width:${cw}px">${canvas}</div></div>${panel}${extra}</div>${gbar()}`;
}
const etabs = (on = 0) => `<div class="etabs">${[[I.img, 'Photos'], [I.words, 'Words'], [I.look, 'Look'], [I.drop, 'Colour'], [I.type, 'Type']].map(([i, n], j) => `<div class="${j === on ? 'on' : ''}">${i}${n}</div>`).join('')}</div>`;
const recent = (items, first = '') => `<div class="recent">${first}${items.map(([p, d, st]) => `<div class="rc"><div class="im">${img(p)}${st ? `<span class="st">${I.star}</span>` : ''}</div><small>${d}</small></div>`).join('')}</div>`;
const REC = [['cake', 'Tue', 1], ['cafe', 'Mon'], ['chai', 'Sun', 1], ['coffee', 'Sat']];
const CW = 334; // canvas width: 4:5 -> 418 tall
const ringAt = () => {
  // window of festival: left 22cqw, top 35cqw, size 56cqw (cqw = CW/100)
  const u = CW / 100;
  return `<div class="ring" style="left:${22 * u}px;top:${35 * u}px;width:${56 * u}px;height:${56 * u}px;border-radius:50%"></div>`;
};
const panelPhotos = (first, hint) => `<div class="panel"><div class="grab"><i></i></div><div class="ptxt"><span>${hint}</span></div>${recent(REC, first)}${etabs(0)}</div>`;
const addTile = `<div class="rc"><div class="im add" data-tap="addtile">${I.plus}</div><small style="color:var(--accent);font-weight:600">Today</small></div>`;

// 16 editor, today's photo asked
add('16-today-editor', editor({ title: 'Christmas cakes', sub: 'Today’s post', cw: CW,
  canvas: `<div style="border-radius:4px;overflow:hidden">${P.festival('k1', { empty: true })}</div>${ringAt()}
    <span class="addpill" data-tap="add" style="top:${(35 + 28) * CW / 100 - 24}px">${I.plus} Add today’s photo</span>
    <span class="skipl" data-tap="skip" style="top:${CW * 1.25 + 10}px">Not today, use Tue’s photo</span>`,
  panel: panelPhotos(addTile, 'Your recent photos. ★ = kept.') }));

// 17 Android Photo Picker (system UI)
const ugly = 'filter:brightness(.72) saturate(.8) sepia(.25) contrast(.92)';
add('17-today-photo-picker', `${sbar(false, '9:12')}<div class="app"><div class="ed-top"><span class="back">${I.back}</span><div class="tt"><b>Christmas cakes</b><span>Today’s post</span></div><span class="rs">${I.redo}</span><span class="cta">Share</span></div>
  <div class="stage"><div class="cv" style="width:${CW}px;border-radius:4px;overflow:hidden">${P.festival('k1', { empty: true })}</div></div></div>
  <div class="scrim" style="background:rgba(0,0,0,.55)"></div>
  <div class="pp sys"><div class="grab" style="height:22px"><i style="background:#8e8e98;width:32px;height:4px"></i></div>
    <div class="ph"><span class="xx">${I.x}</span><b>Select a photo</b></div>
    <div class="ptabs"><span class="on">Photos</span><span>Albums</span></div>
    <div class="dh">Today</div>
    <div class="pg"><div data-tap="pick"><img src="${PH.choc}"></div><div><img src="${PH.choc}" style="${ugly};transform:scale(1.4) rotate(8deg)"></div><div><img src="${PH.cake}" style="${ugly};object-position:30% 60%;transform:scale(1.5)"></div></div>
    <div class="dh">Yesterday</div>
    <div class="pg"><div><img src="${PH.friends}"></div><div><img src="${PH.rain}"></div><div><img src="${PH.popcorn}"></div><div><img src="${PH.chaihand}"></div><div><img src="${PH.palm}"></div><div><img src="${PH.dosa}"></div></div>
    <div class="dh">Tue, 15 Dec</div>
    <div class="pg"><div><img src="${PH.cake}"></div><div><img src="${PH.lane}"></div><div><img src="${PH.auto}"></div></div></div>${gbar()}`);

// 18 editor with today's photo
add('18-today-editor-photo-added', editor({ title: 'Christmas cakes', sub: 'Today’s post', cw: CW,
  canvas: `<div style="border-radius:4px;overflow:hidden">${P.festival('k1', { photo: 'choc', pos: '55% 60%' })}</div>`,
  panel: panelPhotos(`<div class="rc"><div class="im" style="box-shadow:inset 0 0 0 2px var(--accent)">${img('choc')}</div><small style="color:var(--text);font-weight:600">Today</small></div>`, 'Tap the photo on the post to move or swap it.') }));

// 19 skip path: newest Recent with a dated chip
add('19-today-skip-chip', editor({ title: 'Christmas cakes', sub: 'Today’s post', cw: CW,
  canvas: `<div style="border-radius:4px;overflow:hidden">${P.festival('k1', { photo: 'cake' })}</div>
    <span class="usechip" data-tap="chg" style="top:${CW * 1.25 + 12}px">${I.photos.replace('width="20" height="20"', 'width="16" height="16"')}Using your photo from Tue <span class="chg">Change</span></span>`,
  panel: panelPhotos(addTile, 'Your recent photos. ★ = kept.') }));

// 20 share sheet (K1)
function shareSheet({ caption, mainIcon, mainLabel, mainSub, rest, toast, L = ['Share', 'Caption', 'Copy'], cls = '' }) {
  return `<div class="scrim"></div><div class="sheet ${cls}"><div class="grab"><i></i></div>
    <div class="shead"><h3>${L[0]}</h3><span class="x">${I.x}</span></div>
    <div class="cap"><div class="ch"><span>${L[1]}</span><span class="acts"><button aria-label="Another caption">${I.redo.replace('width="20" height="20"', 'width="16" height="16"')}</button><button class="cp">${I.copy} ${L[2]}</button></span></div><p>${caption}</p></div>
    <button class="tgt-main" data-tap="target">${mainIcon}<b>${mainLabel}</b><span>${mainSub}</span></button>
    <div class="tgts">${rest.map(([i, n, s]) => `<div class="tgt">${i}${n}<small>${s}</small></div>`).join('')}</div></div>${toast || ''}`;
}
const edBg = (k, post, title, time = '9:13') => `${sbar(false, time)}<div class="app"><div class="ed-top"><span class="back">${I.back}</span><div class="tt"><b>${title}</b><span>Today’s post</span></div><span class="rs">${I.redo}</span><span class="cta">Share</span></div>
  <div class="stage"><div class="cv" style="width:${CW}px;border-radius:4px;overflow:hidden">${post}</div></div></div>`;
add('20-share-k1', `${edBg('k1', P.festival('k1', { photo: 'choc', pos: '55% 60%' }), 'Christmas cakes')}
  ${shareSheet({ caption: 'Christmas cakes aa gaye! 🎄 23 Dec tak order karo.\nWhatsApp 98765 43210 · Gulmohar Bakes, Pune\n<span class="tag">#punebakers #christmascake</span>',
    mainIcon: I.status, mainLabel: 'WhatsApp Status', mainSub: 'Video · 9:16',
    rest: [[I.igpost, 'Post', 'Instagram'], [I.story, 'Story', 'Instagram'], [I.reel, 'Reel', 'Instagram'], [I.save, 'Save', 'To phone']] })}${gbar()}`);

// 21 chips row: Prices picked
add('21-home-chips-prices', `${sbar()}<div class="app">${header('k1')}${split(T.en, true)}${chips(T.en, 4, true, 120)}
  <div class="grid">${card(P.prices('k1'), ['Price list · Cakes', '5 items'], '⇆ 2', 'pcard')}${card(P.prices('k1').replace('>Cakes<', '>Cookies<').replace(/Chocolate truffle · 1 kg|Red velvet · 1 kg|Rose pistachio · 1 kg|Pineapple · ½ kg|Black forest · 1 kg/g, (m) => ({ 'Chocolate truffle · 1 kg': 'Choco chip · 250 g', 'Red velvet · 1 kg': 'Oatmeal raisin · 250 g', 'Rose pistachio · 1 kg': 'Nankhatai · 250 g', 'Pineapple · ½ kg': 'Coconut · 250 g', 'Black forest · 1 kg': 'Gift tin · 500 g' })[m]).replace(/1,100|1,250|1,400|>450<|>950</g, (m) => ({ '1,100': '320', '1,250': '300', '1,400': '260', '>450<': '>280<', '>950<': '>650<' })[m]), ['Price list · Cookies', '4 items'], '⇆ 2')}
  ${card(P.prices('k1').replace('>Cakes<', '>Menu<'), ['Whole menu', '3 slides'], '⇆ 3')}${card(P.prices('k1', { v: true }), ['Price list · Status', '8 rows a frame'], '♪')}</div>${tabbar(T.en)}</div>${gbar()}`);

// 22 Settings row
add('22-settings-kit-row', `${sbar()}<div class="app"><div class="ptop c"><span class="back">${I.chevl}</span><h1>Settings</h1></div>
  <div class="grp"><div class="row" data-tap="kitrow">${logo('k1', 44)}<div class="rt"><b>Gulmohar Bakes</b><span>Your shop · Pune</span></div><span class="rv">${I.chev}</span></div>
    <div class="row"><span class="ri">${I.list}</span><div class="rt"><b>Price lists</b><span>3 lists · 12 items</span></div><span class="rv">${I.chev}</span></div>
    <div class="row"><span class="ri">${I.photos}</span><div class="rt"><b>Photos</b><span>Recent 9 · Kept 3</span></div><span class="rv">${I.chev}</span></div></div>
  <div class="grp"><div class="row"><span class="ri">${I.drafts}</span><div class="rt"><b>Drafts</b><span>2 drafts</span></div><span class="rv">${I.chev}</span></div>
    <div class="row"><span class="ri">${I.globe}</span><div class="rt"><b>Language</b></div><span class="segc" style="margin:0;width:96px;grid-template-columns:1fr 1fr"><span class="on" style="height:32px">EN</span><span style="height:32px">हि</span></span></div></div>
  <div class="grp"><div class="row"><span class="ri" style="background:#1f2410;color:var(--accent)">${I.lock}</span><div class="rt"><b>About and privacy</b><span>Your kit stays on this phone.</span></div><span class="rv">${I.chev}</span></div></div></div>${gbar()}`);

// 23 Kit page
function kitPage(k, sub, rows, strip) {
  return `${sbar()}<div class="app"><div class="ptop"><span class="back">${I.chevl}</span><h1>${k === 'kc' ? 'Your creator kit' : 'Your shop'}</h1></div>
    <div style="display:flex;align-items:center;gap:14px;padding:4px 16px 16px">${logo(k, 64)}<div style="flex:1;min-width:0"><div style="font-size:22px;font-weight:600">${K[k].name}</div><div style="color:var(--muted);font-size:14px;margin-top:2px">${sub}</div></div><span class="btn sm ghost">Edit</span></div>
    <div style="display:flex;gap:10px;padding:0 16px 16px;overflow:hidden">${strip.map((p) => `<div style="width:116px;flex:none;border-radius:10px;overflow:hidden;align-self:flex-start">${p}</div>`).join('')}</div>
    <div class="grp">${rows.map(([i, n, v, tap]) => `<div class="row" style="min-height:56px" ${tap ? `data-tap="${tap}"` : ''}><span class="ri">${i}</span><div class="rt"><b style="font-size:15px">${n}</b></div><span class="rv">${v}</span></div>`).join('')}</div></div>${gbar()}`;
}
add('23-kit-page-k1', kitPage('k1', 'Pune · posts in Hinglish', [
  [I.drop, 'Colour', '<i style="width:22px;height:22px;border-radius:50%;background:#a8325a;display:block"></i>'],
  [I.wa, 'WhatsApp', '98765 43210'], [I.user, 'Instagram', '@gulmoharbakes'],
  [I.list, 'Price lists', `3 lists ${I.chev}`, 'lists'], [I.photos, 'Photos', `Recent 9 · Kept 3 ${I.chev}`],
  [I.look, 'Postique logo on posts', '<span class="tog"></span>'],
], [P.newin('k1'), P.prices('k1'), P.festival('k1')]));

// 24 price lists
const PL = [['Chocolate truffle', '1 kg', '1,100', 1], ['Red velvet', '1 kg', '1,250', 1], ['Rose pistachio', '1 kg', '1,400', 1], ['Pineapple', '½ kg', '450', 1], ['Black forest', '1 kg', '950', 1], ['Mango cheesecake', 'Summer only', '1,300', 0]];
add('24-price-lists', `${sbar()}<div class="app"><div class="ptop"><span class="back">${I.chevl}</span><h1>Price lists</h1></div>
  <div class="seg3"><span class="chip on">Cakes <small>5</small></span><span class="chip">Cookies <small>4</small></span><span class="chip">Brownies <small>3</small></span></div>
  <div class="grp">${PL.map(([n, s, p, on]) => `<div class="pl-row ${on ? '' : 'off'}"><span class="drag">${I.drag}</span><div class="nm"><b>${n}</b><span>${s}</span></div><span class="pr">₹${p}</span><span class="tog ${on ? 'on' : ''}" ${on ? '' : 'data-tap="toggle"'}></span></div>`).join('')}
    <div class="addrow">${I.plus} Add item</div></div>
  <p style="margin:-4px 20px 0;color:var(--muted);font-size:13px;line-height:18px">Items turned off stay saved. They don’t show on posts.</p>
  <div style="position:absolute;left:16px;right:16px;bottom:40px"><button class="btn" data-tap="mkpost">Make a price post</button></div></div>${gbar()}`);

// 25 creator kit (C1)
add('25-creator-kit-c1', kitPage('kc', 'Creator · Fashion', [
  [I.drop, 'Colour', '<i style="width:22px;height:22px;border-radius:50%;background:#b5523b;display:block"></i>'],
  [I.user, 'Instagram', '@riya.wears'], [I.look, 'Niche', 'Fashion'],
  [I.handshake, 'Collab label', `Paid partnership ${I.chev}`], [I.photos, 'Photos', `Recent 14 ${I.chev}`],
  [I.globe, 'Post language', 'English'],
], [P.newin('kc', { collab: true }), P.reel('kc', { collab: true, pos: '50% 30%' }), P.newin('kc', { collab: true, photo: 'bluewall' })]));

// 26 Collab toggle in the editor
add('26-collab-toggle', `${sbar()}<div class="app"><div class="ed-top"><span class="back">${I.back}</span><div class="tt"><b>New in</b><span>Creator · @riya.wears</span></div><span class="rs">${I.redo}</span><span class="cta">Share</span></div>
  <div class="stage"><div class="cv" style="width:236px;border-radius:4px;overflow:hidden">${P.newin('kc', { collab: true })}</div></div></div>
  <div class="sheet" style="padding-bottom:40px;box-shadow:0 -1px 0 var(--line)"><div class="grab"><i></i></div>
    <div class="shead"><h3>Collab</h3><span class="tog on" data-tap="collab"></span></div>
    <div class="row" style="background:var(--raised);border-radius:16px;min-height:56px;margin-bottom:12px"><div class="rt"><span style="margin:0 0 2px">Brand</span><b style="font-size:16px">@neelthreads</b></div><span class="rv" style="font-size:14px">Change</span></div>
    <div class="segc" style="grid-template-columns:1.5fr 1fr .6fr"><span>Paid partnership</span><span class="on" data-tap="gift">Free gift</span><span>Ad</span></div>
    <div class="lblprev"><img src="${PH.dupatta}"><span>FREE GIFT · @neelthreads</span><small>On every slide</small></div>
    <p style="display:flex;gap:8px;align-items:flex-start;margin:4px 4px 16px;color:var(--muted);font-size:13px;line-height:18px"><span style="margin-top:2px">${I.lock}</span><span>The label stays on every slide and frame while Collab is on. Follows ASCI’s label guidelines.</span></p>
    <button class="btn">Done</button></div>${gbar()}`);

// 27 share, Collab Reel (C1)
add('27-share-collab-c1', `${edBg('kc', P.reel('kc', { collab: true, pos: '50% 30%' }).replace('r916', 'r45'), 'Product Reel').replace('Today’s post', 'Creator · @riya.wears')}
  ${shareSheet({ caption: 'Free gift · @neelthreads\nOne indigo dupatta, 3 ways to wear it. Hand block printed in Jaipur 💙',
    mainIcon: I.reel, mainLabel: 'Instagram Reel', mainSub: 'With beat · 9:16',
    rest: [[I.status, 'Status', 'WhatsApp'], [I.igpost, 'Post', 'Instagram'], [I.story, 'Story', 'Instagram'], [I.save, 'Save', 'To phone']] })}${gbar()}`);

// 29 editor for a price post made from a chip (words come from the kit's list)
add('29-editor-price-list', editor({ title: 'Price list', sub: 'Cakes · 5 items', cw: CW, time: '11:20',
  canvas: `<div style="border-radius:4px;overflow:hidden">${P.prices('k1')}</div>`,
  panel: `<div class="panel"><div class="grab"><i></i></div>
    <div class="ptxt"><span>From your price list. Turned-off items are hidden.</span></div>
    <div style="display:flex;gap:8px;padding:8px 16px 14px"><span class="chip on">Cakes</span><span class="chip">Cookies</span><span class="chip">Brownies</span><span class="chip">All</span></div>
    <div style="padding:0 16px 14px"><span class="btn ghost" style="height:48px;font-size:15px">${I.list} Edit price list</span></div>${etabs(1)}</div>` }));

// 28 share sheet in Hindi (K3): matras, Devanagari caption
add('28-share-k3-hi', `${edBg('k3', P.newin('k3', { generic: true }), 'इस हफ़्ते नया').replace('Today’s post', 'आज की पोस्ट').replace('<span class="cta">Share</span>', '<span class="cta">शेयर</span>')}
  ${shareSheet({ caption: 'इस हफ़्ते नया ✨ दुल्हन मेहंदी की बुकिंग शुरू।\nव्हाट्सऐप 94150 00000 · मेहर स्टूडियो, लखनऊ\n<span class="tag">#lucknowmehendi #bridalmehendi</span>',
    mainIcon: I.status, mainLabel: 'व्हाट्सऐप स्टेटस', mainSub: 'वीडियो · 9:16', L: ['शेयर करें', 'कैप्शन', 'कॉपी'], cls: 'hi',
    rest: [[I.igpost, 'पोस्ट', 'इंस्टाग्राम'], [I.story, 'स्टोरी', 'इंस्टाग्राम'], [I.reel, 'रील', 'इंस्टाग्राम'], [I.save, 'सेव', 'फ़ोन में']] })}${gbar()}`);

document.body.innerHTML = screens.join('');
window.__ready = true;
