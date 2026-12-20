// M0 motion composer (design mockup code, not app code). Loads after tpl.js (KITS, theme, logo, wordmark) and draw.js (check()).
// window.mbuild(job) builds every frame of a clip into #c once; window.mpose(t) sets the pose at clip time t (sync, no layout);
// window.mcheck(t) = mpose + the D-A4 rule check. Loop rule: pose(T_total) === pose(0) (all frame layers fade back to the static layer).
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const eo3 = (u) => 1 - Math.pow(1 - u, 3), eio = (u) => (u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const lerp = (a, b, u) => a + (b - a) * u;
const PH_ = (n) => `photos/use/${n}.jpg`;

// ---------- fake kit content (everything fictional; kits.md values) ----------
const ITEMS = {
  k1: [{ p: 'k1-brownies', fy: 45, ug: 'k1-brownie', name: 'Fudge Brownies', price: '380', unit: 'box of 4' },
       { p: 'k1-cookies', ug: 'k1-biscoff', name: 'Brown Butter Cookies', price: '450', unit: 'box of 6' },
       { p: 'k1-cake2', fy: 58, ug: 'k1-cake', name: 'Dark Chocolate Truffle Cake', price: '1,100', unit: '/ kg' }],
  k2: [{ p: 'k2-indigo', ug: 'k2-indigo', name: 'Indigo Bandhani Dupatta', price: '1,450', unit: '' },
       { p: 'k2-drape', fy: 40, ug: 'k2-drape', name: 'Bandhani Mul Dupatta', price: '990', unit: 'onwards' },
       { p: 'k2-redblue', fy: 40, ug: 'k2-redblue', name: 'Dabu Indigo Kurta', price: '1,850', unit: '' }],
  k3: [{ p: 'k3-hands', fy: 55, ug: 'k3-hand1', name: 'राजस्थानी दुल्हन मेहंदी', price: '5,100', unit: 'से' },
       { p: 'k3-hand4', ug: 'k3-hand4', name: 'अरेबिक मेहंदी, दोनों हाथ', price: '500', unit: '' },
       { p: 'k3-bridal', fy: 42, ug: 'k3-hand3', name: 'ऑर्गेनिक मेहंदी कोन', price: '600', unit: '/ 12 कोन' }],
};
const STR = {
  wa: { k1: 'WhatsApp karo · 98765\u00a043210', k2: 'Order on WhatsApp · 98290\u00a012345', k3: 'व्हाट्सऐप करें · 94150\u00a067890' },
  newin: { k1: 'New in · December', k2: 'New in · Winter edit', k3: 'नई डिज़ाइन' },
  rsTitle: { k1: 'Back in stock', k2: 'Back in stock', k3: 'फिर से उपलब्ध' },
  stamp: { k1: 'BACK', k2: '3 LEFT', k3: 'सिर्फ़ 3 बचे' },
  big: { k1: '15%', k2: '20%', k3: '20%' }, off: { k1: 'OFF', k2: 'OFF', k3: 'छूट' },
  offT: { k1: 'on every Christmas order above ₹1,500', k2: 'on every bandhani dupatta', k3: 'पूरे दुल्हन पैकेज पर' },
  ends: { k1: 'Till Sunday, 21 Dec', k2: 'Till Sunday, 21 Dec', k3: 'रविवार 21 दिसंबर तक' },
  kick: { k1: 'This weekend', k2: 'Winter sale', k3: 'दिसंबर ऑफ़र' },
  pTitle: { k1: 'Menu', k2: 'Price list', k3: 'रेट कार्ड' }, pBadge: { k1: 'December', k2: 'Winter edit', k3: 'दिसंबर' },
  pNote: { k1: 'Sab kuch eggless bhi milta hai', k2: 'Hand-tied and block-printed in Jaipur', k3: 'बुकिंग के लिए व्हाट्सऐप करें' },
  loveHead: { k1: 'Kind words from Pune ♡', k2: 'Kind words from Jaipur ♡', k3: 'हमारे ग्राहकों से ♡' },
  quotes: {
    k1: [['Cake 10 minute mein khatam. Agle birthday ka order abhi se fix!', 'Aditi, Baner'], ['Brownies reached perfectly packed. Sabko bahut pasand aaye!', 'Rohan, Kothrud'], ['Box khatam before dinner. Next week 2 kg chahiye.', 'Meera, Aundh']],
    k2: [['The indigo is even deeper in person. Asked about it five times.', 'Sana, Bengaluru'], ['So soft, and the tie-dye work is so fine. Worth the wait.', 'Ira, Delhi'], ['Fits beautifully. Easy exchange, no fuss at all.', 'Pooja, Mumbai']],
    k3: [['मेहंदी का रंग बहुत गहरा आया, सबने तारीफ़ की।', 'सुनीता, गोमती नगर'], ['समय पर आईं और डिज़ाइन बिल्कुल वैसी जैसी चाही थी।', 'नेहा, हज़रतगंज'], ['कोन ऑर्गेनिक है, हाथ पर कोई जलन नहीं हुई।', 'रितु, अलीगंज']],
  },
  before: { k1: 'Before', k2: 'Before', k3: 'पहले' }, after: { k1: 'After', k2: 'After', k3: 'बाद में' },
  greet: { k1: 'Merry Christmas', k2: 'Happy Makar Sankranti', k3: 'नया साल मुबारक' },
  gSub: { k1: 'Plum cake orders open till 23 Dec', k2: 'Orders ship till 10 Jan', k3: 'बुकिंग 28 दिसंबर तक' },
  order: { k1: 'To order', k2: 'To order', k3: 'ऑर्डर के लिए' },
  cta: { k1: 'Order on WhatsApp', k2: 'Order on WhatsApp', k3: 'व्हाट्सऐप करें' },
  beat: { k1: ['Eggless', 'Fresh daily', 'Baked to order'], k2: ['Tied by hand', 'Soft mul cotton', '6 colours'], k3: ['ऑर्गेनिक', 'गहरा रंग', 'बिना जलन'] },
};
const KITOF = { newin: 'k1', offer: 'k2', restock: 'k3', prices: 'k1', love: 'k2', ba: 'k3', fest: 'k1', reel: 'k2' };
const FRAMES_BY_ITEM = { newin: 1, love: 1, ba: 1, reel: 1 }; // one item per frame; the others show all items in one frame
const frameTime = (n) => (n <= 2 ? 5 : n <= 4 ? 4 : n <= 6 ? 3 : 2.4); // M1.2 table

// ---------- DOM helpers ----------
function mk(P, cls, st, html, m) {
  const d = document.createElement('div'); d.className = 'a ' + cls; d.style.cssText = st; if (html != null) d.innerHTML = html;
  if (m) { d.dataset.e = m.e || 'rise'; d.dataset.o = m.o ?? 0; if (m.loud) d.dataset.loud = 1; if (m.rot) d.dataset.rot = m.rot; if (m.ps) d.dataset.ps = m.ps; if (m.keep) d.dataset.keep = 1; }
  P.appendChild(d); return d;
}
function fitEls(c) {
  c.querySelectorAll('[data-fit]').forEach((el) => {
    const lines = +el.dataset.fit, min = +(el.dataset.min || 40); let size = parseFloat(getComputedStyle(el).fontSize);
    const lh = () => parseFloat(getComputedStyle(el).lineHeight) || size * 1.1; let g = 80;
    const over = () => el.scrollHeight > lines * lh() + size * 0.3;
    while (over() && size > min && g--) { size -= 2; el.style.fontSize = size + 'px'; }
    if (over()) { console.warn('FIT-FAIL', el.textContent); window.__fitfail.push(el.textContent.trim().slice(0, 30)); }
  });
}

window.mbuild = async (j) => {
  const k = KITS[KITOF[j.tpl]], hi = k.hi, bold = j.style === 'bold';
  const th = theme(k, bold ? 'bold' : 'paper');
  const st = j.fmt === 'story', W = 1080, H = st ? 1920 : 1350, reel = j.tpl === 'reel' && st;
  const items = ITEMS[k.id].slice(0, j.items || 3);
  const nItems = items.length;
  const perFrame1 = FRAMES_BY_ITEM[j.tpl];
  const nFrames = perFrame1 ? (j.only != null ? 1 : nItems) : 1;
  const T = j.T || frameTime(nFrames);
  window.__fitfail = []; window.__auto = '';
  const c = document.getElementById('c'); c.innerHTML = ''; c.className = bold ? 'bd' : '';
  c.style.width = W + 'px'; c.style.height = H + 'px'; c.style.background = th.bg;
  const top = st ? (reel ? 250 : 270) : 96, bot = st ? (reel ? 1470 : 1650) : 1254, y0 = top + 100;
  const ink = th.ink, ink2 = th.ink2, acc = th.acc, onAcc = th.onAcc;
  const card = th.dark ? PAPER : '#FFFDF9', cInk = INK, cAcc = k.acc;
  const h = hi ? ' hi' : '';
  const shadow = bold ? `box-shadow:10px 10px 0 ${th.mat}` : 'box-shadow:0 18px 40px rgba(27,23,20,.16)';
  const rad = (r) => (bold ? 0 : r);
  const src = (it) => PH_(j.ugly ? it.ug + '.ugly' : it.p);
  const fixF = j.ugly ? 'filter:brightness(1.14) contrast(1.06) saturate(1.12);' : '';
  c.appendChild(Object.assign(document.createElement('div'), { className: 'grain' }));
  const E = { rise: 'rise', fade: 'fade' };
  const pe = bold ? 'zoom' : 'rise'; // photo enter by style
  const photo = (P, x, y, w, hh, it, o = {}) => {
    const d = mk(P, 'ph', `left:${x}px;top:${y}px;width:${w}px;height:${hh}px;border-radius:${o.br ?? rad(22)}px;${o.shadow === false ? '' : shadow};background:${th.mat}`, '', o.m === null ? null : { e: o.e || pe, o: o.o ?? 1 });
    const im = document.createElement('img'); im.src = o.src || src(it); im.className = 'kb'; im.style.cssText = `object-position:${it.fx ?? 50}% ${it.fy ?? 50}%;${o.filter || fixF}transform-origin:${o.ox || '50% 50%'}`; d.appendChild(im); return d;
  };
  const txt = (P, cls, x, y, w, fs, col, html, o = {}) => mk(P, cls + (cls.match(/disp|body|lab/) ? h : '') + (o.cls || ''), `left:${x}px;top:${y}px;width:${w}px;font-size:${fs}px;color:${col};${o.align ? 'text-align:' + o.align + ';' : ''}${o.st || ''}`, html, o.m === null ? null : { e: o.e || 'rise', o: o.o ?? 1, keep: o.keep });
  const fit = (el, lines, min) => { el.dataset.fit = lines; el.dataset.min = min; return el; };
  const pill = (P, x, y, w, hh, bg, col, html, fs, o = {}) => mk(P, 'pill ' + (o.cls || 'lab' + h), `left:${x}px;top:${y}px;width:${w}px;height:${hh}px;background:${bg};color:${col};font-size:${fs}px;border-radius:${o.br ?? (bold ? 0 : hh / 2)}px;${o.st || ''}`, html, o.m === undefined ? { e: 'rise', o: o.o ?? 2 } : o.m);

  // static layer: wordmark (no motion)
  mk(c, '', `left:0;top:${top}px;width:${W}px;`, wordmark(k, ink, 40, 'center'));
  const frs = []; const els = [];
  for (let fi = 0; fi < nFrames; fi++) {
    const F = mk(c, '', `left:0;top:0;width:${W}px;height:${H}px`, ''); F.classList.add('fr'); frs.push(F);
    const it = items[perFrame1 ? (j.only ?? fi) : 0] || items[0];
    const y1 = bot, CW = 948, L = 66;
    // ---------------------------------------------------------------- templates
    if (j.tpl === 'newin') {
      txt(F, 'lab', L, y0 + 10, CW, 30, acc, STR.newin[k.id], { o: 0, e: 'fade', align: st ? 'center' : 'left', keep: 1 });
      const priceTxt = `₹${it.price}${it.unit ? ` <span style="margin-left:.22em;font-size:.55em;font-weight:500;opacity:.85">${it.unit}</span>` : ''}`;
      if (st) {
        photo(F, 160, y0 + 70, 760, 760, it, { br: bold ? 0 : 400, o: 1, ox: '50% 60%' });
        const n = fit(txt(F, 'disp', L, y0 + 890, CW, 84, ink, it.name, { align: 'center', o: 2 }), 2, 52);
        pill(F, 300, y0 + 1105, 480, 96, acc, onAcc, priceTxt, 54, { cls: 'num', o: 3, m: { e: 'pop', loud: 1, rot: -3, ps: 1.1 } });
        txt(F, 'lab', L, y1 - 40, CW, 30, ink2, STR.wa[k.id], { o: 4, e: 'fade', align: 'center', keep: 1 });
      } else {
        photo(F, L, y0 + 60, 470, 760, it, { br: bold ? 0 : 235, o: 1 });
        fit(txt(F, 'disp', 578, y0 + 90, 436, 76, ink, it.name, { o: 2 }), 4, 48);
        pill(F, 578, y0 + 520, 360, 96, acc, onAcc, priceTxt, 50, { cls: 'num', o: 3, m: { e: 'pop', loud: 1, rot: -3, ps: 1.12 } });
        txt(F, 'lab', 578, y0 + 700, 436, 30, ink2, STR.wa[k.id], { o: 4, e: 'fade', keep: 1 });
      }
    }
    if (j.tpl === 'restock') {
      const t = txt(F, 'disp', L, y0 + 10, st ? 700 : 700, st ? 100 : 92, ink, STR.rsTitle[k.id], { o: 0, e: 'fade' }); fit(t, 1, 60);
      const SZ = st ? 230 : 200;
      mk(F, `pill ${'lab' + h}`, `left:${W - L - SZ}px;top:${y0 - 20}px;width:${SZ}px;height:${SZ}px;border-radius:50%;background:${acc};color:${onAcc};font-size:${hi ? 46 : 54}px;font-weight:700;text-align:center;box-shadow:0 0 0 12px ${th.bg === acc ? th.mat : 'rgba(255,255,255,.6)'}`, STR.stamp[k.id], { e: 'pop', loud: 1, rot: -8, ps: 1.2 });
      const r0 = y0 + (st ? 290 : 250), n = nItems, gap = 26, rh = Math.min(st ? 520 : 440, Math.floor((y1 - r0 - (n - 1) * gap) / n));
      items.forEach((q, i) => {
        const y = r0 + i * (rh + gap), left = i % 2 === 0, ps = rh - 40;
        const cd = mk(F, '', `left:${L}px;top:${y}px;width:${CW}px;height:${rh}px;background:${card};border-radius:${rad(26)}px;${shadow}`, '', { e: 'rise', o: 1 + i });
        const px0 = left ? 20 : CW - 20 - ps, tx0 = left ? ps + 50 : 40, tw = CW - ps - 90;
        photo(cd, px0, 20, ps, ps, q, { shadow: false, br: rad(18), m: null });
        txt(cd, 'disp', tx0, 26, tw, 54, cInk, q.name, { m: null }); fit(cd.lastChild, n === 1 ? 3 : 2, 36);
        txt(cd, 'num', tx0, rh - 100, tw, 52, cAcc, `₹${q.price}${q.unit ? ` <span style="margin-left:.22em;font-size:.55em;font-weight:500;color:rgba(27,23,20,.62)">${q.unit}</span>` : ''}`, { m: null });
      });
    }
    if (j.tpl === 'offer') {
      txt(F, 'lab', L, y0 + 5, CW, 30, acc, STR.kick[k.id], { o: 0, e: 'fade', align: 'center' });
      const bg = st ? 210 : 150;
      txt(F, 'disp', L, y0 + 50, CW, bg, ink, `<span style="color:${acc}">${STR.big[k.id]}</span> ${STR.off[k.id]}`, { align: 'center', o: 1, st: 'white-space:nowrap' });
      F.lastChild.dataset.e = 'pop'; F.lastChild.dataset.loud = 1; F.lastChild.dataset.rot = '0'; F.lastChild.dataset.ps = '1.08';
      const ty = y0 + 50 + bg + 30;
      fit(txt(F, 'body', L + 40, ty, CW - 80, 44, ink, STR.offT[k.id], { align: 'center', o: 2 }), 2, 36);
      const hy = ty + 130, ph = st ? 220 : 180, gap2 = 24, hh = y1 - 110 - hy - (nItems > 1 ? ph + gap2 : 0);
      photo(F, L, hy, CW, hh, items[0], { o: 2 });
      if (nItems === 3) { photo(F, L, hy + hh + gap2, 462, ph, items[1], { o: 3 }); photo(F, L + 486, hy + hh + gap2, 462, ph, items[2], { o: 3 }); }
      else if (nItems === 2) photo(F, L, hy + hh + gap2, CW, ph, items[1], { o: 3 });
      pill(F, L, y1 - 80, 440, 80, card, cInk, STR.ends[k.id], 28, { o: 4, cls: 'lab' + h, st: bold ? '' : 'box-shadow:0 6px 18px rgba(0,0,0,.12)' });
      pill(F, L + 464, y1 - 80, 484, 80, acc, onAcc, STR.cta[k.id], 28, { o: 4, cls: 'lab' + h });
    }
    if (j.tpl === 'prices') {
      const th2 = txt(F, 'disp', L, y0, 640, st ? 130 : 110, ink, STR.pTitle[k.id], { o: 0 }); fit(th2, 1, 70);
      pill(F, W - L - 300, y0 + 8, 300, 76, acc, onAcc, STR.pBadge[k.id], 30, { o: 1, m: { e: 'pop', loud: 1, rot: 4 } });
      const by = y0 + (st ? 190 : 150), rh = st ? 150 : 128, rows = nItems, bh = y1 - 90 - by - rows * rh - 24;
      photo(F, L, by, CW, Math.min(bh, st ? 560 : 330), items[0], { o: 1 });
      const ry = by + Math.min(bh, st ? 560 : 330) + 24;
      items.forEach((q, i) => {
        const y = ry + i * rh;
        fit(txt(F, 'body', L, y + 40, 640, 44, ink, q.name, { o: 2 + i * 0.5, m: undefined }), 1, 30);
        txt(F, 'num', W - L - 280, y + 38, 280, 52, acc, `₹${q.price}`, { align: 'right', o: 2 + i * 0.5 });
        mk(F, '', `left:${L}px;top:${y + rh - 8}px;width:${CW}px;height:2px;background:${th.rule}`, '', { e: 'wipe', o: 2 + i * 0.5 });
      });
      txt(F, 'body', L, y1 - 44, CW, 30, ink2, STR.pNote[k.id], { o: 5, e: 'fade' });
    }
    if (j.tpl === 'love') {
      const [q, who] = STR.quotes[k.id][(j.only ?? fi) % 3];
      txt(F, 'lab', L, y0 + 5, CW, 30, acc, STR.loveHead[k.id], { o: 0, e: 'fade', align: 'center', keep: 1 });
      const d = st ? 420 : 300;
      photo(F, (W - d) / 2, y0 + 70, d, d, it, { br: bold ? 0 : d / 2, o: 1 });
      const gy = y0 + 70 + d + 30;
      txt(F, 'disp', (W - 200) / 2, gy + 10, 200, st ? 200 : 150, acc, '“', { align: 'center', o: 2, st: 'line-height:1', m: undefined });
      F.lastChild.dataset.e = 'pop'; F.lastChild.dataset.loud = 1; F.lastChild.dataset.rot = '0'; F.lastChild.dataset.ps = '1.12';
      const qy = gy + (st ? 250 : 190);
      fit(txt(F, 'disp', L + 20, qy, CW - 40, st ? 78 : 66, ink, q, { align: 'center', o: 3 }), st ? 5 : 4, 44);
      txt(F, 'lab', L, y1 - 60, CW, 32, ink2, who, { align: 'center', o: 4, e: 'fade' });
    }
    if (j.tpl === 'ba') {
      const gap = 24, nm = fit(txt(F, 'disp', L, 0, CW, st ? 70 : 56, ink, it.name, { align: 'center', o: 3 }), 1, 36);
      const pr = `₹${it.price}${it.unit ? ` <span style="margin-left:.22em;font-size:.55em;font-weight:500">${it.unit}</span>` : ''}`;
      const bf = 'filter:saturate(.25) brightness(.74) contrast(.86) sepia(.25);', pw = 462;
      if (st) {
        const ph = 500, y = y0 + 10;
        const a = photo(F, L, y, CW, ph, it, { o: 1, filter: j.ugly ? bf : bf });
        const b = photo(F, L, y + ph + gap, CW, ph, it, { e: 'wipe', o: 2 });
        pill(F, L + 24, y + 24, 200, 64, card, cInk, STR.before[k.id], 28, { o: 1.5 }).dataset.ovok = 1;
        pill(F, L + 24, y + ph + gap + 24, 200, 64, acc, onAcc, STR.after[k.id], 28, { o: 5 }).dataset.ovok = 1;
        nm.style.top = y + 2 * ph + gap + 28 + 'px';
        pill(F, 340, y + 2 * ph + gap + 28 + 125, 400, 92, acc, onAcc, pr, 50, { cls: 'num', o: 4, m: { e: 'pop', loud: 1, rot: -3, ps: 1.1 } });
      } else {
        const ph = 640, y = y0 + 10;
        photo(F, L, y, pw, ph, it, { o: 1, filter: bf });
        photo(F, L + pw + 24, y, pw, ph, it, { e: 'wipe', o: 2 });
        pill(F, L + 20, y + 20, 190, 60, card, cInk, STR.before[k.id], 26, { o: 1.5 }).dataset.ovok = 1;
        pill(F, L + pw + 44, y + 20, 190, 60, acc, onAcc, STR.after[k.id], 26, { o: 5 }).dataset.ovok = 1;
        nm.style.top = y + ph + 36 + 'px';
        pill(F, 340, y + ph + 36 + 112, 400, 88, acc, onAcc, pr, 48, { cls: 'num', o: 4, m: { e: 'pop', loud: 1, rot: -3, ps: 1.1 } });
      }
    }
    if (j.tpl === 'fest') {
      const g = fit(txt(F, 'disp', L, y0 + 10, CW, st ? 150 : 118, ink, STR.greet[k.id], { align: 'center', o: 0 }), st ? 2 : 1, st ? 70 : 52);
      const dots = Array.from({ length: 9 }, (_, i) => `<span style="display:inline-block;width:14px;height:14px;border-radius:50%;background:${i % 2 ? th.mat : acc};margin:0 14px"></span>`).join('');
      txt(F, '', L, y0 + (st ? 350 : 190), CW, 14, ink, dots, { align: 'center', o: 1, e: 'fade', st: 'line-height:14px;height:14px' });
      const oy = y1 - (st ? 400 : 280);
      if (st) photo(F, 190, y0 + 400, 700, oy - y0 - 400 - 40, items[0], { o: 1, br: bold ? 0 : 350 });
      else photo(F, L, y0 + 250, 440, y1 - 165 - (y0 + 250), items[0], { o: 1, br: bold ? 0 : 220 });
      const cx = st ? L : 548, cw = st ? CW : 466, cy = st ? oy : y0 + 250;
      const lh = st ? 54 : 78, chh = 70 + nItems * lh + 26;
      const od = mk(F, '', `left:${cx}px;top:${cy}px;width:${cw}px;height:${chh}px;background:${card};border-radius:${rad(26)}px;${shadow}`, '', { e: 'rise', o: 3 });
      txt(od, 'lab', 28, 22, cw - 56, 26, cAcc, STR.order[k.id], { m: null });
      items.forEach((q, i) => {
        fit(txt(od, 'body', 28, 70 + i * lh, cw - 200, 30, cInk, q.name, { m: null }), st ? 1 : 2, 26);
        txt(od, 'num', cw - 160, 70 + i * lh, 132, 32, cAcc, `₹${q.price}`, { m: null, align: 'right' });
      });
      pill(F, st ? 190 : L, y1 - 90, st ? 700 : CW, 90, acc, onAcc, STR.gSub[k.id], 28, { cls: 'lab' + h, o: 4, m: { e: 'pop', loud: 1, rot: -2, ps: 1.06 } });
    }
    if (j.tpl === 'reel') {
      const ph = st ? 730 : 640, py = y0 + 10;
      photo(F, L, py, CW, ph, it, { o: 1, ox: '50% 40%' });
      const cy = py + ph + 30, ch = st ? 330 : 300, cw = st ? 840 : CW;
      const cd = mk(F, '', `left:${L}px;top:${cy}px;width:${cw}px;height:${ch}px;background:${card};border-radius:${rad(26)}px;${shadow}`, '', { e: 'rise', o: 2 });
      fit(txt(cd, 'disp', 32, 26, cw - 64, st ? 68 : 62, cInk, it.name, { m: null }), 1, 40);
      const pr = `₹${it.price}${it.unit ? ` <span style="margin-left:.22em;font-size:.56em;font-weight:500">${it.unit}</span>` : ''}`;
      mk(cd, 'pill num', `left:32px;top:120px;width:${st ? 360 : 380}px;height:90px;background:${cAcc};color:${PAPER};font-size:50px;border-radius:${bold ? 0 : 45}px`, pr, { e: 'pop', loud: 1, rot: -2, ps: 1.12 });
      txt(cd, 'lab', st ? 420 : 440, 146, cw - (st ? 420 : 440) - 30, 28, cAcc, STR.beat[k.id][(j.only ?? fi) % 3], { m: null });
      txt(cd, 'body', 32, ch - 70, cw - 64, 30, 'rgba(27,23,20,.62)', STR.wa[k.id], { m: null });
    }
  }
  await document.fonts.ready; fitEls(c);
  await Promise.all([...c.querySelectorAll('img')].map((i) => i.decode().catch(() => console.warn('IMG-FAIL', i.src))));
  // cache animated elements per frame
  const q = (F) => [...F.querySelectorAll('[data-e]')], ex = [];
  frs.forEach((F) => ex.push(q(F)));
  window.MS = { T, N: nFrames, bold, frs, els: ex, kb: [...frs].map((F) => [...F.querySelectorAll('img.kb')]), j, W, H, st, reel };
  return { W, H, T, N: nFrames, total: T * nFrames };
};

window.mpose = (t) => {
  const { T, N, bold, frs, els, kb, j } = window.MS;
  if (j.xc && N > 1) return mposeXC(t);
  let i = Math.min(N - 1, Math.max(0, Math.floor(t / T + 1e-9))), lt = t - i * T;
  if (t >= N * T - 1e-9) { i = N - 1; lt = T; }
  const OFF = bold ? 16 : 30, D = bold ? 0.6 : 0.75, SG = bold ? 0.085 : 0.1, X = 0.35, xu = eio(clamp((lt - (T - X)) / X));
  frs.forEach((F, k) => { F.style.opacity = k === i ? 1 : 0; });
  for (const e of els[i]) poseEl(e, lt, xu, bold, OFF, D, SG, 0.72);
  const s = 1 + (bold ? 0.04 : 0.055) * Math.sin(Math.PI * lt / T);
  for (const im of kb[i]) im.style.transform = `scale(${s.toFixed(4)})`;
};
function poseEl(e, lt, xu, bold, OFF, D, SG, P0) {
  const o = +e.dataset.o, kind = e.dataset.e, rot = +(e.dataset.rot || 0);
  let op = 1, tf = '', cp = '';
  if (kind === 'pop') {
    const u = clamp((lt - P0) / 0.5), ps = +(e.dataset.ps || 1.3), s = bold ? (u < .5 ? lerp(ps, .95, eo3(u / .5)) : lerp(.95, 1, eio((u - .5) * 2))) : lerp(.88, 1, eo3(u)) + .04 * Math.sin(Math.PI * u);
    op = clamp(u * 4) * (1 - xu); tf = `rotate(${bold ? lerp(-10, rot, eo3(u)) : rot}deg) scale(${s})`;
  } else {
    const s0 = 0.08 + o * SG, u = clamp((lt - s0) / D), eu = eo3(u); op = eu * (1 - xu);
    if (kind === 'rise') tf = `translateY(${(1 - eu) * OFF + xu * 8}px)`;
    else if (kind === 'zoom') tf = `scale(${lerp(.93, 1, eu)})`;
    else if (kind === 'wipe') { op = u > 0 ? 1 - xu : 0; cp = `inset(0 ${(1 - eio(u)) * 100}% 0 0)`; }
  }
  e.style.opacity = op.toFixed(3); e.style.transform = tf; e.style.clipPath = cp;
}
// DA variant (j.xc): frames after the first cross-cut in 0.3 s (old item out while the new one rises, faster enter);
// chrome that is the same on every frame (data-keep: kicker, WhatsApp line, header) stays put; only the very end fades to pose(0).
function mposeXC(t) {
  const { T, N, bold, frs, els, kb } = window.MS, XC = 0.3, X = 0.35, tot = N * T;
  const OFF = bold ? 16 : 30, D = bold ? 0.6 : 0.75, SG = bold ? 0.085 : 0.1;
  const win = (k) => [k === 0 ? 0 : k * T - XC, (k + 1) * T];
  frs.forEach((F, k) => {
    const [a, b] = win(k), act = t >= a - 1e-9 && (t < b - 1e-9 || (k === N - 1 && t <= b + 1e-9));
    F.style.opacity = act ? 1 : 0; if (!act) return;
    const lt = t - a, len = b - a, last = k === N - 1;
    const xEnd = last ? eio(clamp((t - (tot - X)) / X)) : eio(clamp((t - (b - XC)) / (XC * 0.6)));
    for (const e of els[k]) {
      if (e.dataset.keep && k > 0) { const on = lt >= XC - 1e-9; e.style.opacity = on ? (1 - (last ? xEnd : 0)).toFixed(3) : 0; e.style.transform = ''; e.style.clipPath = ''; continue; }
      if (e.dataset.keep && k === 0) { poseEl(e, lt, 0, bold, OFF, D, SG, 0.72); continue; }
      if (k === 0) poseEl(e, lt, xEnd, bold, OFF, D, SG, 0.72);
      else poseEl(e, lt, xEnd, bold, OFF * 0.7, D * 0.8, SG * 0.6, 0.5);
    }
    const s = 1 + (bold ? 0.04 : 0.055) * Math.sin(Math.PI * lt / len);
    for (const im of kb[k]) im.style.transform = `scale(${s.toFixed(4)})`;
  });
}

window.mcheck = (t) => {
  window.mpose(t); const j = window.MS.j, st = j.fmt === 'story', c = document.getElementById('c');
  const fi = Math.min(window.MS.N - 1, Math.max(0, Math.floor(t / window.MS.T + 1e-9))), lt = t - fi * window.MS.T, motion = lt < 0.5 * window.MS.T;
  // a pop element is one loud sticker: during motion its inner spans are merged so rotated boxes of its own parts don't count as text-on-text
  const merged = []; if (motion) window.MS.els[fi].filter((e) => e.dataset.e === 'pop').forEach((e) => { merged.push([e, e.innerHTML]); e.textContent = e.textContent; });
  const rep = check(c, window.MS.W, window.MS.H, { target: j.tpl === 'reel' && st ? 'reel' : undefined }, st);
  // extra rules (M0): a pill/card/photo box may not overlap another animated element's box or text at its visible pose; text may not overflow its pill
  const boxy = (e) => e.classList.contains('ph') || e.classList.contains('pill') || bgAlpha(getComputedStyle(e).backgroundColor) > 0.3;
  const rectOf = (e) => { if (boxy(e)) return e.getBoundingClientRect(); const rg = document.createRange(); rg.selectNodeContents(e); return rg.getBoundingClientRect(); };
  const act = window.MS.els[fi].filter((e) => +e.style.opacity > 0.5 && !e.dataset.ovok);
  const R = act.map((e) => ({ e, r: rectOf(e), b: boxy(e) }));
  for (let a = 0; a < R.length; a++) for (let b = a + 1; b < R.length; b++) {
    if (!R[a].b && !R[b].b) continue; if (R[a].e.contains(R[b].e) || R[b].e.contains(R[a].e)) continue; const A = R[a].r, B = R[b].r;
    const ox = Math.min(A.right, B.right) - Math.max(A.left, B.left), oy = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top);
    if (ox > 6 && oy > 6) rep.overlap.push('box ' + (R[a].e.textContent || 'photo').slice(0, 14) + ' x ' + (R[b].e.textContent || 'photo').slice(0, 14));
  }
  c.querySelectorAll('.pill').forEach((p) => { if (+getComputedStyle(p.closest('.fr') || p).opacity && (p.scrollWidth > p.clientWidth + 1 || p.scrollHeight > p.clientHeight + 1)) rep.fit.push('pill overflow: ' + p.textContent.slice(0, 20)); });
  merged.forEach(([e, h]) => { e.innerHTML = h; });
  rep.pass = rep.pass && !rep.overlap.length && !rep.fit.length;
  return rep;
};
