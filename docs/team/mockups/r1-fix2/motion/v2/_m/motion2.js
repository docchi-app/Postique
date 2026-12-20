// M0b motion composer (design mockup code, not app code). Loads after tpl.js (KITS, theme, box, photo, wordmark), frames.js (framed) and draw.js (check).
// Differences to M0 (D-079): one SIGNATURE move per template (the rest of the frame only fades in, quietly), a Motion intensity
// (calm / lively / bold / none = still), a frame kind from the frames.js registry (+ arch) per clip, and every clip STARTS at its
// settle pose: pose(0) = pose(total) = settle (thumbnail never empty); frame 0 holds the settle pose 0.55 s, clears 0.3 s, then plays in at once (stagger x0.6). Calm has no screen shake.
// window.mbuild(job) builds all frames once; window.mpose(t) sets the pose at clip time t; window.mcheck(t) = mpose + the rule check.
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; } // from templates.js
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const eo3 = (u) => 1 - Math.pow(1 - u, 3), eio = (u) => (u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2), eo5 = (u) => 1 - Math.pow(1 - u, 5);
const lerp = (a, b, u) => a + (b - a) * u;
const PH_ = (n) => `photos/use/${n}.jpg`;
// intensity: am = amplitude, sp = speed (durations and staggers divide by sp)
const INT = { calm: { am: 0.55, sp: 0.8 }, lively: { am: 1, sp: 1 }, bold: { am: 1.5, sp: 1.4 }, none: { am: 0, sp: 1 } };
const HOLD = 0.55, CL = 0.3, XC = 0.3; // settle hold, clear, cut between frames
const DUR = { soft: 0.7, slam: 0.5, spin: 0.95, row: 0.6, wipe: 1.0, sweep: 1.7, type: 0.25, beat: 0.6, garland: 1.5, ring: 1.4 };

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
  wa: { k1: 'WhatsApp karo · 98765 43210', k2: 'Order on WhatsApp · 98290 12345', k3: 'व्हाट्सऐप करें · 94150 67890' },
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
const frameTime = (n) => (n <= 2 ? 5 : n <= 4 ? 4 : n <= 6 ? 3 : 2.4);
const GRAPHEMES = (s) => (window.Intl && Intl.Segmenter ? [...new Intl.Segmenter('hi', { granularity: 'grapheme' }).segment(s)].map((x) => x.segment) : [...s]);

function mk(P, cls, st, html, m) {
  const d = document.createElement('div'); d.className = 'a ' + cls; d.style.cssText = st; if (html != null) d.innerHTML = html;
  if (m) {
    d.dataset.e = m.e || 'soft'; d.dataset.t = m.t ?? ((m.o ?? 0) * 0.1 + 0.08); if (m.loud) d.dataset.loud = 1;
    for (const k of ['rot', 'dur', 'rx', 'ry', 'rw', 'rh']) if (m[k] != null) d.dataset[k] = m[k];
  }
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
  const kid = j.kit || KITOF[j.tpl], k = KITS[kid], hi = k.hi, bold = j.style === 'bold';
  const th = theme(k, bold ? 'bold' : 'paper');
  const W = 1080, H = 1920, reel = j.tpl === 'reel';
  const items = ITEMS[k.id].slice(0, j.items || 3), nItems = items.length;
  const perFrame1 = FRAMES_BY_ITEM[j.tpl];
  const nFrames = perFrame1 ? nItems : 1;
  const T = j.T || frameTime(nFrames), inten = j.inten || 'lively', IN = INT[inten];
  window.__fitfail = [];
  const c = document.getElementById('c'); c.innerHTML = ''; c.className = bold ? 'bd' : '';
  c.style.width = W + 'px'; c.style.height = H + 'px'; c.style.background = th.bg;
  const top = reel ? 250 : 270, bot = reel ? 1470 : 1650, y0 = top + 100;
  const ink = th.ink, ink2 = th.ink2, acc = th.acc, onAcc = th.onAcc;
  const card = th.dark ? PAPER : '#FFFDF9', cInk = INK, cAcc = k.acc;
  const h = hi ? ' hi' : '';
  const shadowCss = bold ? `box-shadow:10px 10px 0 ${th.mat}` : 'box-shadow:0 18px 40px rgba(27,23,20,.16)';
  const rad = (r) => (bold ? 0 : r);
  const src = (it) => PH_(j.ugly ? it.ug + '.ugly' : it.p);
  const fr = j.fr || 'rounded';
  c.appendChild(Object.assign(document.createElement('div'), { className: 'grain' }));
  // framed photo from the registry (frames.js) + 'arch' + 'rounded'; returns a wrapper element (full canvas or card size) that animates as one object
  const fph = (P, kind, R, it, m, o = {}) => {
    const ph = { src: src(it), fx: it.fx, fy: it.fy, auto: !!j.ugly };
    const O = { th, k, zoom: o.zoom || 1, fx: it.fx, fy: it.fy, rot: o.rot ?? 0, occasion: o.occasion, caption: o.caption, seed: o.seed };
    const dsh = bold ? `filter:drop-shadow(10px 10px 0 ${th.mat})` : 'filter:drop-shadow(0 16px 30px rgba(27,23,20,.18))';
    let html;
    if (kind === 'rounded') html = `<div class="a" style="inset:0;${dsh}">${photo(ph, { ...R, shape: 'rect', r: rad(22), ground: th.ground, zoom: O.zoom })}</div>`;
    else if (kind === 'arch') html = box(R.x - 16, R.y - 16, R.w + 32, R.h + 32, `border-radius:${(R.w + 32) / 2}px ${(R.w + 32) / 2}px 24px 24px;background:${th.mat}`) + `<div class="a" style="inset:0;${dsh}">${photo(ph, { ...R, shape: 'arch', r: 8, ground: th.ground, zoom: O.zoom })}</div>`;
    else html = framed(kind, R, ph, O);
    if (kind === 'tag') html = html.replace(/<svg class="a" style="left:0;top:0;overflow:visible" width="10" height="10">.*?<\/svg>/, ''); // no string: it would cross the text above
    const cx = R.x + R.w / 2, cy = R.y + R.h / 2, ww = o.ww || W, wh = o.wh || H;
    const d = mk(P, '', `left:0;top:0;width:${ww}px;height:${wh}px;transform-origin:${cx}px ${cy}px`, html, m === null ? null : { ...m, rx: R.x, ry: R.y, rw: R.w, rh: R.h, rcx: cx, rcy: cy });
    if (m) { d.dataset.cx = cx; d.dataset.cy = cy; d.dataset.rx = R.x; d.dataset.ry = R.y; d.dataset.rw = R.w; d.dataset.rh = R.h; }
    return d;
  };
  const txt = (P, cls, x, y, w, fs, col, html, o = {}) => mk(P, cls + (cls.match(/disp|body|lab/) ? h : '') + (o.cls || ''), `left:${x}px;top:${y}px;width:${w}px;font-size:${fs}px;color:${col};${o.align ? 'text-align:' + o.align + ';' : ''}${o.st || ''}`, html, o.m === null ? null : { e: 'soft', o: o.o ?? 1, ...(o.m || {}) });
  const fit = (el, lines, min) => { el.dataset.fit = lines; el.dataset.min = min; return el; };
  const pill = (P, x, y, w, hh, bg, col, html, fs, o = {}) => mk(P, 'pill ' + (o.cls || 'lab' + h), `left:${x}px;top:${y}px;width:${w}px;height:${hh}px;background:${bg};color:${col};font-size:${fs}px;border-radius:${o.br ?? (bold ? 0 : hh / 2)}px;${o.st || ''}`, html, o.m === null ? null : { e: 'soft', o: o.o ?? 2, ...(o.m || {}) });

  mk(c, '', `left:0;top:${top}px;width:${W}px;`, wordmark(k, ink, 40, 'center')); // static wordmark layer
  const frs = [], specials = []; // specials[fi] = { slam, type, beat, ... }
  for (let fi = 0; fi < nFrames; fi++) {
    const F = mk(c, '', `left:0;top:0;width:${W}px;height:${H}px`, ''); F.classList.add('fr'); frs.push(F);
    const sp = {}; specials.push(sp);
    const it = items[perFrame1 ? fi : 0] || items[0];
    const y1 = bot, CW = 948, L = 66;
    // ------------------------------------------------------------ NEW IN: signature = photo wipe reveal
    if (j.tpl === 'newin') {
      txt(F, 'lab', L, y0 + 10, CW, 30, acc, STR.newin[k.id], { o: 0, align: 'center' });
      const priceTxt = `₹${it.price}${it.unit ? ` <span style="font-size:.55em;font-weight:500;opacity:.85">${it.unit}</span>` : ''}`;
      const RR = { circle: { x: 160, y: y0 + 70, w: 760, h: 760 }, scallopc: { x: 160, y: y0 + 70, w: 760, h: 760 }, cameo: { x: 160, y: y0 + 70, w: 760, h: 760 }, arch: { x: 170, y: y0 + 112, w: 740, h: 750 }, print: { x: 190, y: y0 + 55, w: 700, h: 820 }, rounded: { x: 160, y: y0 + 70, w: 760, h: 790 } }[fr];
      fph(F, fr, RR, it, { e: 'wipe', loud: 1, t: 0.2 }, { rot: -1.2 });
      fit(txt(F, 'disp', L, y0 + 890, CW, 84, ink, it.name, { align: 'center', o: 6 }), 2, 52);
      pill(F, 300, y0 + 1105, 480, 96, acc, onAcc, priceTxt, 54, { cls: 'num', o: 8 });
      txt(F, 'lab', L, y1 - 40, CW, 30, ink2, STR.wa[k.id], { o: 10, align: 'center' });
    }
    // ------------------------------------------------------------ RESTOCK: signature = stamp spins into place
    if (j.tpl === 'restock') {
      fit(txt(F, 'disp', L, y0 + 10, 700, 100, ink, STR.rsTitle[k.id], { o: 0 }), 1, 60);
      const SZ = 230;
      mk(F, `pill ${'lab' + h}`, `left:${W - L - SZ}px;top:${y0 - 20}px;width:${SZ}px;height:${SZ}px;border-radius:50%;background:${acc};color:${onAcc};font-size:${hi ? 46 : 54}px;font-weight:700;text-align:center;box-shadow:0 0 0 12px ${th.bg === acc ? th.mat : 'rgba(255,255,255,.6)'}`, STR.stamp[k.id], { e: 'spin', loud: 1, rot: -8, t: 0.55 });
      const r0 = y0 + 290, n = nItems, gap = 26, rh = Math.min(520, Math.floor((y1 - r0 - (n - 1) * gap) / n));
      items.forEach((q, i) => {
        const y = r0 + i * (rh + gap), left = i % 2 === 0, ps = rh - 40;
        const cd = mk(F, '', `left:${L}px;top:${y}px;width:${CW}px;height:${rh}px;background:${card};border-radius:${rad(26)}px;${shadowCss}`, '', { e: 'soft', o: 1 + i });
        const px0 = left ? 20 : CW - 20 - ps, tx0 = left ? ps + 50 : 40, tw = CW - ps - 90;
        const R = { x: px0, y: 20, w: ps, h: ps };
        if (fr === 'rounded') mk(cd, 'ph', `left:${px0}px;top:20px;width:${ps}px;height:${ps}px;border-radius:${rad(18)}px;overflow:hidden`, `<img src="${src(q)}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:${q.fx ?? 50}% ${q.fy ?? 50}%;transform-origin:${q.fx ?? 50}% ${q.fy ?? 50}%;transform:scale(1)">`);
        else fph(cd, fr, R, q, null, { ww: CW, wh: rh });
        txt(cd, 'disp', tx0, 26, tw, 54, cInk, q.name, { m: null }); fit(cd.lastChild, n === 1 ? 3 : 2, 36);
        txt(cd, 'num', tx0, rh - 100, tw, 52, cAcc, `₹${q.price}${q.unit ? ` <span style="font-size:.55em;font-weight:500;color:rgba(27,23,20,.62)">${q.unit}</span>` : ''}`, { m: null });
      });
    }
    // ------------------------------------------------------------ OFFER: signature = price stamp slams in
    if (j.tpl === 'offer') {
      txt(F, 'lab', L, y0 + 5, CW, 30, acc, STR.kick[k.id], { o: 0, align: 'center' });
      const sH = hi ? 250 : 215, bs = hi ? 140 : 150;
      const st = mk(F, 'disp' + h, `left:${L + 70}px;top:${y0 + 90}px;width:${CW - 140}px;height:${sH}px;display:flex;align-items:center;justify-content:center;font-size:${bs}px;color:${ink};border:9px solid ${acc};border-radius:${rad(30)}px;white-space:nowrap;background:${th.bg}`, `<span style="color:${acc};margin-right:.2em">${STR.big[k.id]}</span> ${STR.off[k.id]}`, { e: 'slam', loud: 1, rot: -5, t: 0.35 });
      sp.slam = st;
      const ty = y0 + 90 + sH + 36;
      fit(txt(F, 'body', L + 40, ty, CW - 80, 44, ink, STR.offT[k.id], { align: 'center', o: 6 }), 2, 36);
      const hy = ty + 130, gap2 = 24, ph = 220, y1b = y1 - 110;
      if (nItems === 1) {
        const RR = { tag: { x: 300, y: hy + 6, w: 480, h: y1b - hy - 12 }, arch: { x: 250, y: hy + 6, w: 580, h: y1b - hy - 12 }, print: { x: 215, y: hy, w: 650, h: y1b - hy }, rounded: { x: L, y: hy, w: CW, h: y1b - hy } }[fr] || { x: L, y: hy, w: CW, h: y1b - hy };
        fph(F, fr, RR, items[0], { e: 'soft', o: 4 }, { rot: 2 });
      } else {
        const hh = y1b - hy - ph - gap2;
        fph(F, fr, { x: L, y: hy, w: CW, h: hh }, items[0], { e: 'soft', o: 4 });
        fph(F, 'rounded', { x: L, y: hy + hh + gap2, w: 462, h: ph }, items[1], { e: 'soft', o: 6 });
        fph(F, 'rounded', { x: L + 486, y: hy + hh + gap2, w: 462, h: ph }, items[2], { e: 'soft', o: 7 });
      }
      pill(F, L, y1 - 80, 440, 80, card, cInk, STR.ends[k.id], 28, { o: 9, st: bold ? '' : 'box-shadow:0 6px 18px rgba(0,0,0,.12)' });
      pill(F, L + 464, y1 - 80, 484, 80, acc, onAcc, STR.cta[k.id], 28, { o: 10 });
    }
    // ------------------------------------------------------------ PRICE LIST: signature = rows appear one by one
    if (j.tpl === 'prices') {
      fit(txt(F, 'disp', L, y0, 640, 130, ink, STR.pTitle[k.id], { o: 0 }), 1, 70);
      pill(F, W - L - 300, y0 + 8, 300, 76, acc, onAcc, STR.pBadge[k.id], 30, { o: 1 });
      const by = y0 + 190, rh = 150, rows = nItems, bh = Math.min(y1 - 90 - by - rows * rh - 24, 560);
      fph(F, fr, { x: L, y: by, w: CW, h: bh }, items[0], { e: 'soft', o: 2 });
      const ry = by + bh + 24;
      items.forEach((q, i) => {
        const y = ry + i * rh, t = 0.6 + i * 0.45, M = { e: 'row', t, dur: 0.5 };
        fit(txt(F, 'body', L, y + 40, 640, 44, ink, q.name, { m: M }), 1, 30);
        txt(F, 'num', W - L - 280, y + 38, 280, 52, acc, `₹${q.price}`, { align: 'right', m: { ...M } });
        mk(F, '', `left:${L}px;top:${y + rh - 8}px;width:${CW}px;height:2px;background:${th.rule}`, '', { ...M });
      });
      F.querySelector('[data-e="row"]').dataset.loud = 1;
      txt(F, 'body', L, y1 - 44, CW, 30, ink2, STR.pNote[k.id], { o: 6, st: '' , m: { t: 0.6 + rows * 0.45 + 0.1 } });
    }
    // ------------------------------------------------------------ CUSTOMER LOVE: signature = the quote types out
    if (j.tpl === 'love') {
      const [q, who] = STR.quotes[k.id][fi % 3];
      txt(F, 'lab', L, y0 + 5, CW, 30, acc, STR.loveHead[k.id], { o: 0, align: 'center' });
      const d = 420, RR = { circle: { x: (W - d) / 2, y: y0 + 70, w: d, h: d }, scallopc: { x: (W - d) / 2, y: y0 + 70, w: d, h: d }, stamp: { x: (W - d) / 2, y: y0 + 70, w: d, h: d }, print: { x: (W - 480) / 2, y: y0 + 55, w: 480, h: 425 }, arch: { x: (W - 380) / 2, y: y0 + 60, w: 380, h: 440 }, rounded: { x: (W - d) / 2, y: y0 + 70, w: d, h: d } }[fr];
      fph(F, fr, RR, it, { e: 'soft', o: 1 }, { rot: -1.5 });
      const gy = y0 + 70 + d + 30;
      txt(F, 'disp', (W - 200) / 2, gy + 34, 200, 150, acc, '“', { align: 'center', o: 4, st: 'line-height:1' });
      const qy = gy + 250;
      const qe = txt(F, 'disp', L + 20, qy, CW - 40, 78, ink, '', { align: 'center', m: { e: 'type', loud: 1, t: 0.5 } });
      qe.innerHTML = GRAPHEMES(q).map((g) => `<span>${g}</span>`).join(''); fit(qe, 5, 44); sp.type = qe;
      txt(F, 'lab', L, y1 - 60, CW, 32, ink2, who, { align: 'center', o: 12 });
    }
    // ------------------------------------------------------------ BEFORE / AFTER: signature = slider sweeps
    if (j.tpl === 'ba') {
      const y = y0 + 10, ph = 860, R = { x: L, y, w: CW, h: ph };
      const bf = 'filter:saturate(.25) brightness(.74) contrast(.86) sepia(.25);';
      const wrap = mk(F, '', `left:0;top:0;width:${W}px;height:${H}px`, '', { e: 'sweep', loud: 1, t: 0.2 });
      const mkp = (extra) => { const d = mk(wrap, '', `left:0;top:0;width:${W}px;height:${H}px;${extra}`, ''); return d; };
      const bEl = mkp(bf), aEl = mkp('');
      const ph0 = { src: src(it), fx: it.fx, fy: it.fy, auto: !!j.ugly };
      const dsh = bold ? `filter:drop-shadow(10px 10px 0 ${th.mat})` : 'filter:drop-shadow(0 16px 30px rgba(27,23,20,.18))';
      const body = (kind) => kind === 'deckle' ? framed('deckle', R, ph0, { th, k, zoom: 1, fx: it.fx, fy: it.fy, seed: 5 }) : `<div class="a" style="inset:0;${dsh}">${photo(ph0, { ...R, shape: 'rect', r: rad(22), ground: th.ground })}</div>`;
      bEl.innerHTML = body(fr); aEl.innerHTML = body(fr);
      const line = mk(wrap, '', `left:0;top:${y - 18}px;width:6px;height:${ph + 36}px;background:#fff;box-shadow:0 0 0 2px rgba(27,23,20,.22);border-radius:3px`, '');
      const hd = mk(wrap, '', `left:-40px;top:${y + ph / 2 - 40}px;width:80px;height:80px;border-radius:50%;background:${acc};box-shadow:0 0 0 6px #fff,0 8px 22px rgba(27,23,20,.3)`, `<svg class="a" style="left:0;top:0" width="80" height="80" viewBox="0 0 80 80" fill="none" stroke="${onAcc}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M31 27 L19 40 L31 53"/><path d="M49 27 L61 40 L49 53"/></svg>`);
      wrap._ba = { aEl, line, hd, R };
      sp.sweep = wrap;
      const pl = pill(F, L + 24, y + 24, 200, 64, card, cInk, STR.before[k.id], 28, { o: 6 }); pl.dataset.ovok = 1;
      const pa = pill(F, L + CW - 24 - 200, y + 24, 200, 64, acc, onAcc, STR.after[k.id], 28, { o: 6 }); pa.dataset.ovok = 1;
      fit(txt(F, 'disp', L, y + ph + 40, CW, 70, ink, it.name, { align: 'center', o: 7 }), 1, 36);
      const pr = `₹${it.price}${it.unit ? ` <span style="font-size:.55em;font-weight:500">${it.unit}</span>` : ''}`;
      pill(F, 340, y + ph + 40 + 125, 400, 92, acc, onAcc, pr, 50, { cls: 'num', o: 9 });
    }
    // ------------------------------------------------------------ FESTIVAL: signature = garland draws itself (or the roundel ring sweeps round)
    if (j.tpl === 'fest') {
      fit(txt(F, 'disp', L, y0 + 10, CW, 150, ink, STR.greet[k.id], { align: 'center', o: 0 }), 2, 70);
      const oy = y1 - 400, cy0 = y0 + 330;
      if (fr === 'garland') {
        const R = { x: L, y: cy0, w: CW, h: 520 };
        fph(F, 'bleed', R, items[0], { e: 'soft', o: 1 });
        mk(F, '', `left:${R.x}px;top:${R.y}px;width:${R.w}px;height:260px;background:linear-gradient(to bottom, rgba(27,23,20,.5), rgba(27,23,20,0))`, '', { e: 'soft', o: 1 });
        const w = R.w; let g = `<path class="s" pathLength="1" d="M0 30 Q${w / 2} 150 ${w} 30" stroke="${PAPER}" stroke-width="3" stroke-dasharray="1 1" stroke-dashoffset="0"/>`;
        for (let i = 1; i < 14; i++) {
          const x = i * w / 14, t = x / w, y = 30 + 240 * t * (1 - t);
          g += `<g class="o" data-f="${(x / w).toFixed(3)}" style="transform-box:fill-box;transform-origin:50% 0"><path d="M${x} ${y} l0 16" stroke="${PAPER}" stroke-width="2"/>` + (i % 2 ? `<circle cx="${x}" cy="${y + 30}" r="12" stroke="${PAPER}" stroke-width="3"/><circle cx="${x}" cy="${y + 56}" r="9" stroke="${PAPER}" stroke-width="3"/>` : `<path d="M${x} ${y + 16} c13 19 9 42 0 57 c-9 -15 -13 -38 0 -57 Z" stroke="${PAPER}" stroke-width="3" fill="${acc}" fill-opacity=".85"/>`) + '</g>';
        }
        const gl = mk(F, '', `left:${R.x}px;top:${R.y}px;width:${R.w}px;height:240px`, `<svg class="a" style="left:0;top:0;overflow:visible" width="${w}" height="240" viewBox="0 0 ${w} 240" fill="none">${g}</svg>`, { e: 'garland', loud: 1, t: 0.4 });
        sp.garland = gl;
      } else {
        const D = 520, R = { x: (W - D) / 2, y: cy0 - 10, w: D, h: D };
        fph(F, 'roundel', R, items[0], { e: 'ring', loud: 1, t: 0.3 }, { occasion: k.id === 'k1' ? 'christmas' : undefined });
      }
      const cx = L, cw = CW, chh = 210;
      const od = mk(F, '', `left:${cx}px;top:${oy}px;width:${cw}px;height:${chh}px;background:${card};border-radius:${rad(26)}px;${shadowCss}`, '', { e: 'soft', o: 6 });
      txt(od, 'lab', 28, 22, cw - 56, 26, cAcc, STR.order[k.id], { m: null });
      items.forEach((q, i) => { fit(txt(od, 'body', 28, 70 + i * 54, cw - 200, 30, cInk, q.name, { m: null }), 1, 26); txt(od, 'num', cw - 160, 70 + i * 54, 132, 32, cAcc, `₹${q.price}`, { m: null, align: 'right' }); });
      pill(F, 190, y1 - 90, 700, 90, acc, onAcc, STR.gSub[k.id], 28, { o: 9 });
    }
    // ------------------------------------------------------------ PRODUCT REEL: signature = cuts on the beat
    if (j.tpl === 'reel') {
      const ph = 730, py = y0 + 10;
      const wr = fph(F, fr, { x: L, y: py, w: CW, h: ph }, it, { e: 'beat', loud: 1, t: 0.15 }, { seed: 9 });
      sp.beat = wr;
      const cy = py + ph + 30, ch = 330, cw = 840;
      const cd = mk(F, '', `left:${L}px;top:${cy}px;width:${cw}px;height:${ch}px;background:${card};border-radius:${rad(26)}px;${shadowCss}`, '', { e: 'soft', o: 3 });
      fit(txt(cd, 'disp', 32, 26, cw - 64, 68, cInk, it.name, { m: null }), 1, 40);
      const pr = `₹${it.price}${it.unit ? ` <span style="font-size:.56em;font-weight:500">${it.unit}</span>` : ''}`;
      mk(cd, 'pill num', `left:32px;top:120px;width:360px;height:90px;background:${cAcc};color:${PAPER};font-size:50px;border-radius:${bold ? 0 : 45}px`, pr);
      const lab = txt(cd, 'lab', 420, 146, cw - 420 - 30, 28, cAcc, STR.beat[k.id][fi % 3], { m: null }); sp.beatLab = lab; sp.beatWords = STR.beat[k.id]; sp.fi = fi;
      txt(cd, 'body', 32, ch - 70, cw - 64, 30, 'rgba(27,23,20,.62)', STR.wa[k.id], { m: null });
    }
  }
  await document.fonts.ready; fitEls(c);
  await Promise.all([...c.querySelectorAll('img')].map((i) => i.decode().catch(() => console.warn('IMG-FAIL', i.src))));
  // per-frame caches
  const els = frs.map((F) => [...F.querySelectorAll('[data-e]')]);
  const kb = frs.map((F) => [...F.querySelectorAll('img')].map((im) => { const m = /scale\(([\d.]+)\)/.exec(im.style.transform); return { im, z: m ? +m[1] : 1, ox: im.style.transformOrigin }; }));
  specials.forEach((sp) => { if (sp.type) sp.type._ch = [...sp.type.querySelectorAll('span')]; if (sp.garland) { sp.garland._s = sp.garland.querySelector('.s'); sp.garland._o = [...sp.garland.querySelectorAll('.o')]; } });
  window.MS = { T, N: nFrames, bold, frs, els, kb, sp: specials, j, W, H, st: true, reel, IN, none: inten === 'none', kit: k.id };
  return { W, H, T, N: nFrames, total: window.MS.none ? 1 : T * nFrames };
};

// crops for the Reel beat cuts: [zoom, focus x %, focus y %]; settle crop = [1, base focus]
const CROPS = [[1.5, 28, 38], [1.9, 72, 62], [1.25, 50, 78], [2.2, 38, 42]];
const NCUT = 5; // 4 crops, then back to the settle crop

function applyFrame(i, lt, forced, layerOp) {
  const M = window.MS, { T, N, bold, frs, els, kb, sp, IN } = M, { am, sp: spd } = IN;
  const F = frs[i], f0 = i === 0 && !forced;
  const ES = i === 0 ? HOLD + CL : -XC / 2, TS = 0.6; // DA: enter starts on clear end, stagger x0.6 (no blank canvas after the clear)
  const clearing = f0 && lt < ES;
  const cop = clearing ? 1 - eio(clamp((lt - HOLD) / CL)) : 1;
  const SP = sp[i]; let shake = '';
  F.style.opacity = layerOp;
  for (const e of els[i]) {
    const kind = e.dataset.e, t = +e.dataset.t, rot = +(e.dataset.rot || 0);
    const D = (+e.dataset.dur || DUR[kind] || 0.7) / spd, start = ES + TS * t / spd;
    const u = forced || clearing ? 1 : clamp((lt - start) / D);
    let op = 1, tf = '', cp = '', flt = '', msk = '', tof = null;
    const eu = eo3(u);
    if (kind === 'soft') { op = eu; tf = u < 1 ? `translateY(${(1 - eu) * 16 * Math.max(.6, am)}px)` : ''; }
    else if (kind === 'slam') {
      const s0 = 1 + 1.15 * am, imp = .6;
      const sc = u < imp ? lerp(s0, .93, eo3(u / imp)) : lerp(.93, 1, eio((u - imp) / (1 - imp)));
      op = clamp(u * 7); tf = u < 1 ? `rotate(${lerp(-12 * am - 4, rot, eo3(clamp(u / imp)))}deg) scale(${sc.toFixed(4)})` : `rotate(${rot}deg)`;
      if (!forced && !clearing) { const ti = start + imp * D, dt = lt - ti; if (dt > 0 && dt < 0.45 && am > .6) { const a = 13 * am * Math.exp(-dt * 11); shake = `translate(${(a * Math.sin(dt * 70)).toFixed(2)}px,${(a * .7 * Math.cos(dt * 83)).toFixed(2)}px)`; } }
    } else if (kind === 'spin') {
      const deg = 330 * am + 30, sc = lerp(.2, 1, eo5(u)) + .1 * am * Math.sin(Math.PI * u) * (1 - u);
      op = clamp(u * 6); tf = `rotate(${rot - (1 - eo3(u)) * deg}deg) scale(${(u < 1 ? sc : 1).toFixed(4)})`;
    } else if (kind === 'row') { op = clamp(u * 3); cp = u < 1 ? `inset(0 ${((1 - eio(u)) * 100).toFixed(1)}% 0 0)` : ''; tf = u < 1 ? `translateY(${(1 - eu) * 14 * Math.max(.6, am)}px)` : ''; }
    else if (kind === 'wipe') {
      const cx = +e.dataset.cx, rx = +e.dataset.rx, rw = +e.dataset.rw, p = eio(u), pad = 70;
      op = u > 0 ? 1 : 0; cp = u < 1 ? `inset(0 ${(M.W - (rx - pad + (rw + 2 * pad) * p)).toFixed(1)}px 0 0)` : ''; tf = u < 1 ? `scale(${lerp(1 + .04 * am, 1, eo3(u)).toFixed(4)})` : '';
    } else if (kind === 'ring') {
      const cx = +e.dataset.cx, cy = +e.dataset.cy, a = eio(u) * 360; op = u > 0 ? 1 : 0;
      msk = u < 1 ? `conic-gradient(from 0deg at ${cx}px ${cy}px, #000 ${a.toFixed(1)}deg, transparent ${a.toFixed(1)}deg)` : '';
      tf = u < 1 ? `scale(${lerp(1 + .05 * am, 1, eo3(u)).toFixed(4)})` : '';
    } else if (kind === 'sweep') {
      const { aEl, line, hd, R } = e._ba; op = clamp((lt - start) / .4); if (forced || clearing) op = 1;
      const u2 = forced || clearing ? 1 : clamp((lt - start - .35) / (DUR.sweep / spd)), pk = lerp(.5, 1, clamp(.55 + .45 * Math.min(am, 1)));
      const p = forced || clearing ? .5 : (u2 <= 0 ? 1 : (u2 < .62 ? lerp(1, 1 - pk, eio(u2 / .62)) : lerp(1 - pk, .5, eio((u2 - .62) / .38))));
      const xx = R.x + p * R.w; aEl.style.clipPath = `inset(0 0 0 ${xx.toFixed(1)}px)`; line.style.left = (xx - 3) + 'px'; hd.style.left = (xx - 40) + 'px';
      if (u2 <= 0 && !(forced || clearing)) { aEl.style.clipPath = 'inset(0 0 0 1080px)'; line.style.left = (R.x + R.w - 3) + 'px'; hd.style.left = (R.x + R.w - 40) + 'px'; }
    } else if (kind === 'type') {
      const ch = e._ch, len = ch.length, cps = 30 * spd; op = clamp((lt - start) / .25); if (forced || clearing) op = 1;
      const ut = forced || clearing ? 1 : clamp((lt - start - .25) / (len / cps)), n = Math.floor(ut * len + 1e-9);
      ch.forEach((s, x) => { s.style.opacity = x < n || ut >= 1 ? 1 : 0; s.style.borderRight = ''; s.style.marginRight = ''; });
      if (ut < 1 && n > 0 && !(forced || clearing)) { const s = ch[n - 1]; s.style.borderRight = `4px solid ${M.bold ? '#000' : 'currentColor'}`; s.style.marginRight = '-4px'; }
      else if (ut < 1 && n === 0 && op > 0) { /* caret before first char */ }
    } else if (kind === 'garland') {
      const p = eio(u), g = e._s, os = e._o; op = 1;
      g.style.strokeDashoffset = (1 - p).toFixed(4);
      os.forEach((o) => { const f = +o.dataset.f, s = clamp((p - f) / .09), v = eo3(s); o.style.opacity = v; o.style.transform = `scale(${(s < 1 ? lerp(.3, 1, v) : 1).toFixed(3)})`; });
      if (u <= 0) g.style.strokeDashoffset = 1;
    } else if (kind === 'beat') {
      op = eu; const tb = forced || clearing ? 1e9 : lt - start - .3, B = .5 / spd; let kc = tb < 0 ? 0 : Math.min(NCUT, Math.floor(tb / B) + 1);
      const crop = kc === 0 || kc === NCUT ? [1, null, null] : CROPS[kc - 1], dlast = kc > 0 && kc < NCUT ? tb - (kc - 1) * B : (kc === NCUT ? tb - (NCUT - 1) * B : 9), pulse = Math.exp(-dlast * 9);
      for (const q of kb[i]) { if (e.contains(q.im)) { const z = crop[0] * q.z; q.im.style.transformOrigin = crop[1] == null ? q.ox : `${crop[1]}% ${crop[2]}%`; q.im.style.transform = `scale(${z.toFixed(3)})`; q.im.dataset.beat = 1; } }
      tf = `scale(${(1 + .028 * am * pulse).toFixed(4)})`; flt = `brightness(${(1 + .22 * am * pulse).toFixed(3)})`;
      const w = SP.beatWords, wi = (((SP.fi - (NCUT - kc)) % 3) + 3) % 3; if (SP.beatLab.textContent !== w[wi]) SP.beatLab.textContent = w[wi];
    }
    e.style.opacity = (clearing ? cop : op).toFixed(3); e.style.transform = tf; e.style.clipPath = cp; e.style.filter = flt;
    e.style.webkitMaskImage = msk; e.style.maskImage = msk;
  }
  F.style.transform = forced || clearing ? '' : shake;
  // Ken Burns on every photo that is not a beat photo: 0 at the settle pose, grows after the enter, back to 0 at the end
  const kbu = forced || clearing ? 0 : clamp((lt - ES) / (T - ES)), a = (M.bold ? 0.04 : 0.055) * Math.max(am, .5) * Math.sin(Math.PI * kbu);
  for (const q of kb[i]) { if (q.im.dataset.beat) continue; q.im.style.transform = `scale(${(q.z * (1 + a)).toFixed(4)})`; }
}

window.mpose = (t) => {
  const M = window.MS, { T, N, frs } = M; if (M.none) t = 0;
  let i = Math.min(N - 1, Math.max(0, Math.floor(t / T + 1e-9))), lt = t - i * T; if (t >= N * T - 1e-9) { i = N - 1; lt = T; }
  frs.forEach((F) => { F.style.opacity = 0; });
  const inX = lt >= T - XC, u = inX ? eio((lt - (T - XC)) / XC) : 0;
  if (N === 1) { applyFrame(0, M.none ? 0 : lt, M.none || lt >= T - 1e-9, 1); return; } // single frame: ends at its settle pose (= pose(0))
  if (i === N - 1 && inX) { applyFrame(N - 1, lt, false, 1 - u); applyFrame(0, 0, true, u); return; } // loop cut: last frame -> frame 0 settle
  if (inX && i < N - 1) { applyFrame(i, lt, false, 1 - u); applyFrame(i + 1, lt - T, false, 1); return; } // DA: real cross-cut, next frame enters from mid-fade
  applyFrame(i, lt, false, inX ? 1 - u : 1);
};

window.mcheck = (t) => {
  window.mpose(t); const j = window.MS.j, c = document.getElementById('c');
  const M = window.MS, fi = Math.min(M.N - 1, Math.max(0, Math.floor(t / M.T + 1e-9))), lt = t - fi * M.T, motion = lt < 0.5 * M.T;
  // transient impact scale / spin of the stamp is not a layout state: judge those at their settle transform in motion samples
  const loudKinds = M.els[fi].filter((e) => e.dataset.e === 'slam' || e.dataset.e === 'spin');
  const keep = loudKinds.map((e) => [e, e.style.transform]); if (motion) loudKinds.forEach((e) => { e.style.transform = `rotate(${e.dataset.rot || 0}deg)`; });
  const merged = []; if (motion) loudKinds.forEach((e) => { merged.push([e, e.innerHTML]); e.textContent = e.textContent; });
  const rep = check(c, M.W, M.H, { target: j.tpl === 'reel' ? 'reel' : undefined }, true);
  const boxy = (e) => e.classList.contains('ph') || e.classList.contains('pill') || e.dataset.rw || bgAlpha(getComputedStyle(e).backgroundColor) > 0.3;
  const rectOf = (e) => { if (e.dataset.rw) { const x = +e.dataset.rx, y = +e.dataset.ry; return { left: x, top: y, right: x + +e.dataset.rw, bottom: y + +e.dataset.rh }; } if (boxy(e)) return e.getBoundingClientRect(); const rg = document.createRange(); rg.selectNodeContents(e); return rg.getBoundingClientRect(); };
  const act = M.els[fi].filter((e) => +e.style.opacity > 0.5 && !e.dataset.ovok && e.dataset.e !== 'garland' && e.dataset.e !== 'sweep' && !(e.style.height === '260px'));
  const R = act.map((e) => ({ e, r: rectOf(e), b: boxy(e) }));
  for (let a = 0; a < R.length; a++) for (let b = a + 1; b < R.length; b++) {
    if (!R[a].b && !R[b].b) continue; if (R[a].e.contains(R[b].e) || R[b].e.contains(R[a].e)) continue; const A = R[a].r, B = R[b].r;
    const ox = Math.min(A.right, B.right) - Math.max(A.left, B.left), oy = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top);
    if (ox > 6 && oy > 6) rep.overlap.push('box ' + (R[a].e.textContent || 'photo').slice(0, 14) + ' x ' + (R[b].e.textContent || 'photo').slice(0, 14));
  }
  c.querySelectorAll('.pill').forEach((p) => { if (+getComputedStyle(p.closest('.fr') || p).opacity && (p.scrollWidth > p.clientWidth + 1 || p.scrollHeight > p.clientHeight + 1)) rep.fit.push('pill overflow: ' + p.textContent.slice(0, 20)); });
  M.els[fi].filter((e) => e.dataset.e === 'slam').forEach((e) => { if (e.scrollWidth > e.clientWidth + 1) rep.fit.push('stamp overflow'); });
  merged.forEach(([e, hh]) => { e.innerHTML = hh; }); keep.forEach(([e, tf]) => { if (motion) e.style.transform = tf; });
  rep.pass = rep.pass && !rep.overlap.length && !rep.fit.length;
  return rep;
};
