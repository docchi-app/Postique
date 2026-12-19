// The eight Business templates. Each returns HTML for a 1080-wide canvas.
// S = { k, th, look, fmt:'feed'|'story', slide, t, ugly, collab, ph(i), copy, target:'status'|'reel' }

function hi(S) { return S.k.hi ? ' hi' : ''; }
function L(S) { return S.k.hi; }
function nameOf(S) { return S.collab ? C1.handle : S.k.name; }

function bgAndGrain(S, inner) { return box(0, 0, S.W, S.H, `background:${S.th.bg}`) + inner + grain(S.th.dark ? 0.08 : 0.055); }

function masthead(S, right) {
  const col = S.th.ink;
  const left = S.collab
    ? `<div class="a" style="left:72px;top:72px;display:flex;align-items:center;gap:14px;color:${col}">${avatar(36, S)}<span class="body" style="font-size:30px;font-weight:600">${C1.handle}</span></div>`
    : `<div class="a" style="left:72px;top:70px">${wordmark(S.k, col, 36, 'flex-start')}</div>`;
  const r = right ? `<div class="a lab${hi(S)}" style="right:72px;top:80px;font-size:${L(S) ? 28 : 24}px;color:${S.th.ink2};text-align:right">${right}</div>` : '';
  return left + r;
}
function avatar(d, S) { // creator avatar without a face: initial in a ring
  return `<div style="width:${d}px;height:${d}px;border-radius:50%;background:oklch(0.86 0.05 20);display:flex;align-items:center;justify-content:center;font-family:'Instrument Serif';font-size:${d * 0.62}px;color:${INK};box-shadow:0 0 0 2px ${S.th.bg},0 0 0 4px oklch(0.6 0.12 20)">R</div>`;
}
function pricePill(S, x, y, h, price, unit, o = {}) {
  const u = unit ? `<span style="font-weight:500;opacity:.85;margin-left:10px;font-size:.78em${L(S) ? ";font-family:Mukta" : ''}">${unit}</span>` : '';
  return pill(x, y, h, o.bg || S.th.acc, o.col || S.th.onAcc, `${rupee(price)}${u}`, { size: o.size || Math.round(h * 0.52), anchor: o.anchor || 'left', extra: o.extra || '' });
}

// ===================== 1. NEW IN (4:5 carousel) =====================
TPL.newin = (S) => {
  const c = S.copy.newin, th = S.th, k = S.k;
  const nm = S.collab ? 'Indigo Bandhani Dupatta' : c.name;
  const label = S.collab ? 'New in my wardrobe' : `${c.label} · ${c.month}`;
  let h = '';
  if (S.slide === 0) {
    const zoom = S.ugly ? 1.22 : 1.0;
    h += masthead(S, label);
    // stone arch mat, then the arch window
    h += box(132, 152, 816, 858, `background:${th.mat};border-radius:408px 408px 0 0`);
    h += photo(S.ph(0), { x: 180, y: 200, w: 720, h: 810, shape: 'arch', zoom, ground: th.ground });
    h += box(180 + 14, 200 + 14, 720 - 28, 810 - 14, `border:2px solid rgba(246,241,233,.55);border-bottom:none;border-radius:346px 346px 0 0`);
    const sz = L(S) ? 104 : 132;
    h += `<div class="a disp${hi(S)}" data-fit="2" data-min="${L(S) ? 80 : 96}" style="left:72px;top:${L(S) ? 1034 : 1046}px;width:${L(S) ? 640 : 650}px;font-size:${sz}px;color:${th.ink}">${nm}</div>`;
    h += S.collab
      ? pill(1008, 1062, 60, th.acc, th.onAcc, `at ${C1.brand}`, { anchor: 'right', cls: 'body', size: 28, extra: 'font-weight:600' })
      : pricePill(S, 1008, 1062, 64, c.price, c.unit, { anchor: 'right' });
    if (S.collab) h += collabPill(S, 128);
  } else if (S.slide >= 1 && S.slide <= 3) {
    const i = S.slide - 1;
    const z = [1.0, 1.35, 1.7][i] * (S.ugly ? 1.12 : 1);
    const f = [[50, 50], [40, 55], [62, 45]][i];
    h += photo(S.ph(0), { x: 72, y: 72, w: 936, h: 1028, shape: 'rect', r: 36, zoom: z, fx: f[0], fy: f[1], ground: th.ground });
    h += box(72, 1140, 64, 2, `background:${th.acc}`);
    const det = S.collab ? ['Tied by hand, so soft after one wash', 'Styled with a white kurta and jhumkas', 'Use code RIYA10 at @neel.threads'][i] : c.details[i];
    h += `<div class="a disp${hi(S)}" style="left:72px;top:${L(S) ? 1166 : 1172}px;width:820px;font-size:${L(S) ? 50 : 58}px;line-height:${L(S) ? 1.25 : 1.02};color:${th.ink}">${det}</div>`;
    h += `<div class="a" style="right:72px;top:1180px;opacity:.9">${logo(k, 44, th.ink2)}</div>`;
    if (S.collab) h += collabPill(S, 96);
  } else {
    // How to order
    h += `<div class="a disp${hi(S)}" style="left:72px;top:${L(S) ? 96 : 110}px;width:936px;font-size:${L(S) ? 92 : 104}px;color:${th.ink}">${S.collab ? 'Get the look' : c.orderTitle}</div>`;
    const rows = c.order;
    const rws = S.collab ? [['Find it at @neel.threads', 'Indigo bandhani dupatta, ₹1,450'], ['Use code RIYA10', '10% off your first order, till 31 Dec'], ['Gifted to me by the brand', 'My views are my own, always']] : rows;
    rws.forEach((r, i) => {
      const y = 330 + i * 232;
      h += box(72, y, 936, 2, `background:${th.rule}`);
      h += `<div class="a disp" style="left:72px;top:${y + 30}px;font-size:120px;color:${i === 0 ? th.acc : th.ink};line-height:1">${i + 1}</div>`;
      h += `<div class="a body${hi(S)}" style="left:220px;top:${y + 44}px;width:780px;font-size:${L(S) ? 44 : 44}px;font-weight:600;color:${th.ink}">${r[0]}</div>`;
      h += `<div class="a body${hi(S)}" style="left:220px;top:${y + (L(S) ? 116 : 108)}px;width:780px;font-size:${L(S) ? 34 : 34}px;color:${th.ink2}">${r[1]}</div>`;
    });
    h += box(72, 330 + 3 * 232, 936, 2, `background:${th.rule}`);
    // product memory: small arch + name + price, logo at right
    h += photo(S.ph(0), { x: 72, y: 1080, w: 150, h: 198, shape: 'arch', zoom: S.ugly ? 1.25 : 1.1, ground: th.ground });
    h += `<div class="a" style="left:252px;top:1080px;width:560px;height:198px;display:flex;flex-direction:column;justify-content:flex-end"><div class="disp${hi(S)}" style="font-size:${L(S) ? 48 : 54}px;color:${th.ink}">${S.collab ? 'Indigo Bandhani Dupatta' : c.name}</div>` +
      `<div class="num" style="margin-top:12px;font-size:34px;color:${th.ink2}">${S.collab ? C1.brand : rupee(c.price) + (c.unit ? ' ' + `<span style="${L(S) ? 'font-family:Mukta' : ''}">${c.unit}</span>` : '')}</div></div>`;
    h += `<div class="a" style="right:72px;top:1182px">${logo(k, 96, th.ink)}</div>`;
    if (S.collab) h += collabPill(S, 230);
  }
  return bgAndGrain(S, h);
};

// ===================== 2. PRODUCT REEL (9:16, beat) =====================
// timeline in beats: 0..7 build (bars 1-2), 8..11 drop (bar 3), 12..15 end (bar 4)
TPL.reel = (S) => {
  const c = S.copy.reel, th = S.th, k = S.k;
  const beat = S.beat || 0.6667, t = S.t || 0;
  const b = t / beat;
  const AR = { x: 120, y: 260, w: 840, h: 1120 };
  let h = '';
  // which shot
  const shots = [[0, 1.0], [0, 1.35], [1, 1.0], [1, 1.35], [2, 1.0], [2, 1.35], [3, 1.0], [3, 1.35]];
  let phase = b < 8 ? 'build' : b < 12 ? 'drop' : 'end';
  if (S.forcePhase) phase = S.forcePhase;
  const nmName = S.collab ? 'Bandhani Mul Dupatta' : c.name;
  const shade = (x, y, w, hh, a = 0.30) => box(x, y + hh - 520, w, 520, `background:linear-gradient(to bottom, rgba(27,23,20,0), rgba(27,23,20,${a}) 45%, rgba(27,23,20,${a + 0.32}))`);

  let rect = { ...AR }, radius = AR.w / 2, shot = [0, 1.0], kb = 1;
  if (phase === 'build') shot = shots[Math.min(7, Math.floor(b))];
  if (phase === 'drop') {
    const p = ease((b - 8) / 0.6);
    const full = !S.ugly;
    if (full) { rect = { x: AR.x * (1 - p), y: AR.y * (1 - p), w: AR.w + (1080 - AR.w) * p, h: AR.h + (1920 - AR.h) * p }; radius = AR.w / 2 * (1 - p); }
    shot = [0, 1.0]; kb = 1 + 0.04 * clamp01((b - 8) / 4);
  }
  if (phase === 'end') { shot = [0, 1.0]; kb = 1.04 * (1 - ease((b - 12) / 1)) + 1 * ease((b - 12) / 1); }
  // ground + mat
  h += box(0, 0, 1080, 1920, `background:${th.bg}`);
  if (rect.w < 1080) h += box(rect.x - 36, rect.y - 36, rect.w + 72, rect.h + 72, `background:${th.mat};border-radius:${radius + 36}px ${radius + 36}px 36px 36px`);
  if ((phase !== 'drop' || S.ugly) && S.target !== 'reel') h += `<div class="a" style="left:0;width:1080px;top:1560px;display:flex;justify-content:center">${S.collab ? '' : wordmark(k, th.ink, 40)}</div>`;
  const z = shot[1] * kb * (S.ugly ? 1.2 : 1);
  h += photo(S.ph(shot[0]), { x: rect.x, y: rect.y, w: rect.w, h: rect.h, shape: 'arch', r: 0, zoom: z, ground: th.ground, extra: `border-radius:${radius}px ${radius}px ${rect.w < 1080 ? 8 : 0}px ${rect.w < 1080 ? 8 : 0}px` });
  h += shade(rect.x, rect.y, rect.w, rect.h, phase === 'drop' && !S.ugly ? 0.34 : 0.30);

  // text by phase
  const nmSize = L(S) ? (nmName.length > 14 ? 112 : 128) : (nmName.length > 16 ? 132 : 150);
  const nameBlock = (op = 1, y = 1076) => `<div class="a disp${hi(S)}" style="left:168px;top:${y}px;width:720px;height:240px;display:flex;align-items:flex-end;font-size:${nmSize}px;color:${PAPER};opacity:${op}"><div style="width:720px">${nmName}</div></div>`;
  const pp = (sc = 1) => pricePill(S, 168, 1346, 68, S.collab ? '990' : c.price, S.collab ? '' : c.unit, { extra: `transform:scale(${sc});transform-origin:left center;box-shadow:0 8px 24px rgba(0,0,0,.18)` });
  if (phase === 'build') {
    if (b < 2) { h += nameBlock(1); }
    else {
      const wi = Math.min(2, Math.floor((b - 2) / 2));
      const word = (S.collab ? ['Tied by hand', 'Gifted by @neel.threads', 'Code RIYA10'] : c.words)[wi];
      const local = (b - 2 - wi * 2) * beat; // s since word start
      const n = Math.max(1, Math.ceil(word.length * clamp01(local / 0.45)));
      const shown = [...word].slice(0, L(S) ? word.length : n).join('');
      const op = L(S) ? clamp01(local / 0.25) : 1; // Hindi fades in whole: typing would break conjuncts
      h += `<div class="a${hi(S) ? ' body hi' : ' disp'}" style="left:${495 - 345}px;top:1180px;width:690px;height:180px;display:flex;align-items:flex-end;justify-content:center;text-align:center;font-size:${L(S) ? 84 : 112}px;line-height:1;${L(S) ? 'font-weight:600;' : ''}color:${PAPER};opacity:${op}">${shown}</div>`;
    }
    h += pp(1);
  } else if (phase === 'drop') {
    h += nameBlock(1);
    const sp = (b - 8) * beat;
    const sc = sp < 0 ? 0 : spring(sp / 0.45) * 1.0 + 0.15 * Math.max(0, 1 - sp / 0.3) * 0; // spring overshoot
    h += pp(sp < 0.05 ? 0.6 : Math.max(0.6, spring(Math.min(1, sp / 0.5))));
    const lo = ease(sp / 0.4);
    h += `<div class="a" style="left:0;width:1080px;top:${(S.collab ? 340 : 250) - 20 * (1 - lo)}px;display:flex;justify-content:center;opacity:${lo}">${S.collab ? `<div style="display:flex;align-items:center;gap:16px;color:${PAPER}">${avatar(64, { th: { bg: 'transparent' } })}<span class="body" style="font-size:40px;font-weight:600">${C1.handle}</span></div>` : wordmark(k, PAPER, 60)}</div>`;
  } else {
    h += nameBlock(1);
    h += pp(1);
    const op = ease(((b - 12) * beat) / 0.4);
    h += `<div class="a body${hi(S)}" style="left:${495 - 345}px;top:1440px;width:690px;text-align:center;font-size:${L(S) ? 36 : 36}px;font-weight:600;color:${th.ink};opacity:${op}">${S.collab ? `Get yours at ${C1.brand}` : (S.target === 'ig' ? c.ctaIg : c.cta)}</div>`;
  }
  if (S.collab) h += collabPill(S, 262 - 140 + 140);
  return h + grain(0.05);
};

// ===================== 3. PRICE LIST (4:5 and 9:16) =====================
TPL.prices = (S) => {
  const c = S.copy.prices, th = S.th, k = S.k;
  const story = S.fmt === 'story';
  let h = '';
  let y = story ? 270 : 72;
  const band = S.k.id !== 'k1';
  if (band && !story) { h += photo(S.ph(0), { x: 72, y, w: 936, h: 300, shape: 'rect', r: 36, zoom: S.ugly ? 1.3 : 1.05, ground: th.ground }); y += 300 + 44; }
  if (band && story) { h += photo(S.ph(0), { x: 72, y, w: 936, h: 360, shape: 'rect', r: 36, zoom: S.ugly ? 1.3 : 1.05, ground: th.ground }); y += 360 + 50; }
  if (!band) { h += `<div class="a" style="left:0;width:${S.W}px;top:${y}px;display:flex;justify-content:center">${logo(k, 64, th.acc)}</div>`; y += 84; }
  // masthead
  const msz = band ? (story ? 96 : 84) : 96;
  h += `<div class="a disp${hi(S)}" style="left:0;width:${S.W}px;top:${y}px;text-align:center;font-size:${msz}px;color:${th.ink}">${k.name}</div>`;
  y += msz * (L(S) ? 1.22 : 0.95) + 20;
  h += box(S.W / 2 - 120, y, 240, 2, `background:${th.ink}`);
  y += 24;
  h += `<div class="a lab${hi(S)}" style="left:0;width:${S.W}px;top:${y}px;text-align:center;font-size:${L(S) ? 30 : 26}px;color:${th.ink2}">${c.title} · ${c.sub}</div>`;
  y += 64;
  // rows
  let secs = c.sections;
  if (story && k.id === 'k1') secs = [secs[0], secs[2]]; // frame 1 of 2 (8 rows)
  const nRows = secs.reduce((a, s) => a + s[1].length, 0);
  const bottom = story ? 1440 : 1278 - 56;
  const headH = L(S) ? 72 : 66;
  const avail = bottom - y - secs.length * headH;
  const pitch = Math.min(story ? 92 : 84, Math.floor(avail / (nRows + secs.reduce((a, s) => a + s[1].filter(r => r[2]).length * 0.5, 0))));
  const fs = Math.min(story ? 44 : 40, Math.round(pitch * (L(S) ? 0.5 : 0.56)));
  const dot = `background-image:radial-gradient(circle, ${th.dark ? 'rgba(246,241,233,.35)' : 'rgba(27,23,20,.28)'} 1.6px, transparent 1.9px);background-size:12px 6px;background-repeat:repeat-x;background-position:0 50%`;
  secs.forEach(([head, rows], si) => {
    h += `<div class="a" style="left:96px;top:${y + headH - 44}px;display:flex;align-items:center;gap:16px">` +
      `<div style="width:32px;height:3px;background:${th.acc}"></div><div class="lab${hi(S)}" style="font-size:${L(S) ? 30 : 26}px;color:${th.ink}">${head}</div></div>`;
    y += headH;
    rows.forEach((r) => {
      const sub = r[2] ? `<div class="body${hi(S)}" style="font-size:${Math.max(26, Math.round(fs * 0.72))}px;color:${th.ink2};margin-top:-2px">${r[2]}</div>` : '';
      h += `<div class="a" style="left:96px;top:${y}px;width:888px;height:${pitch * (r[2] ? 1.5 : 1)}px;display:flex;flex-direction:column;justify-content:center">` +
        `<div style="display:flex;align-items:baseline;gap:14px"><span class="body${hi(S)}" style="font-size:${fs}px;color:${th.ink};white-space:nowrap">${r[0]}</span><span style="flex:1;height:${fs * 0.5}px;${dot}"></span><span class="num" style="font-size:${fs}px;color:${th.ink}">${rupee(r[1])}</span></div>${sub}</div>`;
      y += pitch * (r[2] ? 1.5 : 1);
    });
  });
  // footer
  if (!story) h += `<div class="a body${hi(S)}" style="left:0;width:${S.W}px;top:${1278 - 40}px;text-align:center;font-size:${L(S) ? 30 : 28}px;color:${th.ink2}">${c.note} &nbsp;·&nbsp; <span class="num" style="font-size:1em;font-weight:500">${L(S) ? 'व्हाट्सऐप' : 'WhatsApp'} ${k.wa}</span></div>`;
  else {
    h += `<div class="a body${hi(S)}" style="left:0;width:${S.W}px;top:1470px;text-align:center;font-size:${L(S) ? 32 : 30}px;color:${th.ink2}">${c.note}</div>`;
    h += pill(540, 1560, 76, th.acc, th.onAcc, `${L(S) ? 'व्हाट्सऐप' : 'WhatsApp'} &nbsp;${k.wa}`, { anchor: 'center', cls: 'num', size: 34 });
    if (k.id === 'k1') h += `<div class="a lab" style="right:72px;top:1586px;font-size:24px;color:${th.ink2}">1/2</div>`;
  }
  return bgAndGrain(S, h);
};

// ===================== 4. OFFER (9:16 first + 4:5) =====================
TPL.offer = (S) => {
  const c = S.copy.offer, th = S.th, k = S.k;
  const story = S.fmt === 'story', reel = S.target === 'reel';
  const t = S.t ?? 99, beat = S.beat || 0.48;
  let h = '';
  const ins = story ? 48 : 40;
  const n = parseInt(c.big);
  // frame 0 must already read (skip-rate rule), so the number does not roll from 0: it lands with a short settle instead
  const roll = n;
  const Lo = story ? (reel ? { wm: 250, kick: 326, num: 386, numS: 380, cir: 706, d: 530, title: 1270, ends: 1414, cta: null }
                          : { wm: 262, kick: 338, num: 400, numS: 400, cir: 730, d: 570, title: 1346, ends: 1490, cta: 1560 })
                  : { wm: 84, kick: 146, num: 214, numS: 260, cir: 462, d: 420, title: 940, ends: 1100, cta: 1168 };
  // hairline frame + one sheen pass
  h += box(ins, ins, S.W - 2 * ins, S.H - 2 * ins, `border:2px solid ${th.acc}`);
  const sh = clamp01((t - 1.2) / 0.9);
  if (sh > 0 && sh < 1) h += box(ins - 1, ins - 1, S.W - 2 * ins + 2, S.H - 2 * ins + 2, `border:4px solid transparent;background:linear-gradient(115deg, transparent ${sh * 140 - 30}%, rgba(255,255,255,.95) ${sh * 140 - 15}%, transparent ${sh * 140}%) border-box;-webkit-mask:linear-gradient(#000 0 0) padding-box exclude, linear-gradient(#000 0 0);mask:linear-gradient(#000 0 0) padding-box exclude, linear-gradient(#000 0 0)`);
  h += `<div class="a" style="left:0;width:${S.W}px;top:${Lo.wm}px;display:flex;justify-content:center">${wordmark(k, th.ink, story ? 44 : 36)}</div>`;
  h += `<div class="a lab${hi(S)}" style="left:0;width:${S.W}px;top:${Lo.kick}px;text-align:center;font-size:${L(S) ? 30 : 26}px;color:${th.ink2}">${c.kicker}</div>`;
  // circle window on a paper mat, the number overlaps its top edge
  const d = Lo.d, cx = S.W / 2;
  const seg = beat * 4, since = S.drop != null && t >= S.drop ? t - S.drop : -1;
  const pi = since < 0 ? 0 : (Math.floor(since / seg) + 1) % 3;
  const zin = since < 0 ? 1 : 1.07 - 0.07 * ease((since % seg) / 0.5);
  h += box(cx - d / 2 - 22, Lo.cir - 22, d + 44, d + 44, `border-radius:50%;background:${th.dark ? 'rgba(246,241,233,.94)' : PAPER};box-shadow:0 24px 60px rgba(27,23,20,.14)`);
  h += photo(S.ph(pi), { x: cx - d / 2, y: Lo.cir, w: d, h: d, shape: 'circle', zoom: (S.ugly ? 1.25 : 1.0) * zin, ground: th.ground });
  const pulse = (since >= 0 ? 1 + 0.035 * Math.max(0, 1 - since / 0.35) : 1) * (t < 0.5 && S.drop != null ? 1.04 - 0.04 * ease(t / 0.5) : 1);
  const off = L(S) ? `<span style="font-family:'Tiro Devanagari Hindi';font-size:.36em;margin-left:.16em;position:relative;top:-.02em">${c.off}</span>`
                   : `<span style="font-family:'Inter Tight';font-weight:600;font-size:.15em;letter-spacing:.12em;vertical-align:top;position:relative;top:.42em;margin-left:.06em">${c.off}</span>`;
  h += `<div class="a disp" style="left:0;width:${S.W}px;top:${Lo.num}px;text-align:center;font-size:${Lo.numS}px;line-height:.82;letter-spacing:-.03em;color:${th.ink};white-space:nowrap;transform:scale(${pulse})">${roll}%${off}</div>`;
  h += `<div class="a disp${hi(S)}" data-fit="2" data-min="48" style="left:${reel ? 174 : 150}px;width:${reel ? 732 : 780}px;top:${Lo.title}px;text-align:center;font-size:${story ? (L(S) ? 62 : 70) : (L(S) ? 54 : 60)}px;color:${th.ink}">${c.title}</div>`;
  h += `<div class="a body${hi(S)}" style="left:0;width:${S.W}px;top:${Lo.ends}px;text-align:center;font-size:${L(S) ? 36 : 34}px;color:${th.ink2}">${c.ends}</div>`;
  if (Lo.cta) h += pill(S.W / 2, Lo.cta, story ? 80 : 72, th.acc, th.onAcc, `${c.cta} &nbsp;<span class="num" style="font-weight:500">${k.wa}</span>`, { anchor: 'center', cls: 'body' + hi(S), size: story ? 34 : 30, extra: 'font-weight:600' });
  return bgAndGrain(S, h);
};

// ===================== 5. CUSTOMER LOVE (4:5 carousel) =====================
function chatShot(lines, w, S) {
  // a generic chat screenshot crop (name bar already cropped away)
  const reply = S.k.hi ? 'बहुत शुक्रिया! 🙏' : (S.k.id === 'k1' ? 'Thank youuu, so happy 🥹' : 'Thank you so much! 💙');
  const all = [...lines.map((l) => [l, 0]), [reply, 1]];
  const bub = all.map(([l, out], i) => `<div style="align-self:${out ? 'flex-end' : 'flex-start'};max-width:88%;background:${out ? '#DCF3D0' : '#fff'};border-radius:${out ? '18px 2px 18px 18px' : (i ? '10px 18px 18px 18px' : '2px 18px 18px 18px')};padding:16px 22px 12px;margin-top:${i ? (out ? 18 : 8) : 0}px;box-shadow:0 1px 1px rgba(0,0,0,.08);font-family:${S.k.hi ? 'Mukta' : "'Inter Tight'"};font-weight:400;font-size:${S.k.hi ? 40 : 38}px;line-height:1.28;color:#161616">${l}<span style="font-family:'Inter Tight';font-size:22px;color:#8a8a8a;margin-left:16px;white-space:nowrap">${['9:41 pm', '9:42 pm', '9:58 pm'][i % 3]}${out ? ' ✓✓' : ''}</span></div>`).join('');
  return `<div style="width:${w}px;padding:28px 24px;background:#EFE7DE;display:flex;flex-direction:column">${bub}</div>`;
}
TPL.love = (S) => {
  const c = S.copy.love, th = S.th, k = S.k;
  let h = '';
  if (S.slide === 0) {
    h += `<div class="a" style="left:72px;top:96px;width:936px;height:1060px;display:flex;flex-direction:column;justify-content:center">` +
      `<div class="disp" style="font-size:300px;line-height:.62;height:150px;color:${th.acc};margin-left:-12px">“</div>` +
      `<div class="hand${hi(S)}" style="margin-top:40px;font-size:${L(S) ? 52 : 60}px;color:${th.ink2}">${c.head}</div>` +
      `<div class="disp${hi(S)}" data-fit="5" data-min="64" style="margin-top:${L(S) ? 20 : 26}px;font-size:${L(S) ? 92 : 112}px;line-height:${L(S) ? 1.3 : 1.0};color:${th.ink};text-wrap:pretty">${c.quote}</div>` +
      `<div class="body${hi(S)}" style="margin-top:36px;font-size:34px;color:${th.ink2}">${c.who}</div></div>`;
    h += box(72, 1180, 936, 2, `background:${th.rule}`);
    h += `<div class="a lab${hi(S)}" style="left:72px;top:1218px;font-size:${L(S) ? 30 : 26}px;color:${th.ink}">${c.count}</div>`;
    h += `<div class="a" style="right:72px;top:1208px">${wordmark(k, th.ink, 34, 'flex-end')}</div>`;
  } else if (S.slide === 1) {
    const cards = [[c.chats[0], 80, 110, -2], [c.chats[1], 196, 560, 1.5]];
    cards.forEach(([lines, x, y, rot]) => {
      h += `<div class="a" style="left:${x}px;top:${y}px;padding:22px;background:${PAPER};border-radius:24px;transform:rotate(${rot}deg);box-shadow:0 2px 4px rgba(27,23,20,.06),0 22px 50px rgba(27,23,20,.16)"><div style="border-radius:10px;overflow:hidden">${chatShot(lines, 760, S)}</div></div>`;
    });
    h += `<div class="a hand${hi(S)}" style="left:72px;top:1140px;font-size:${L(S) ? 48 : 56}px;color:${th.ink2}">${L(S) ? 'सच्चे ऑर्डर, सच्ची बातें' : (k.id === 'k1' ? 'straight from our WhatsApp' : 'straight from our DMs')}</div>`;
    h += `<div class="a" style="right:72px;top:1150px">${logo(k, 56, th.ink2)}</div>`;
  } else {
    h += `<div class="a disp${hi(S)}" style="left:0;width:1080px;top:${L(S) ? 330 : 340}px;text-align:center;font-size:${L(S) ? 120 : 150}px;color:${th.ink}">${c.last}</div>`;
    h += `<div class="a body${hi(S)}" style="left:0;width:1080px;top:${L(S) ? 540 : 540}px;text-align:center;font-size:40px;color:${th.ink2}">${c.lastSub}</div>`;
    h += `<div class="a num" style="left:0;width:1080px;top:620px;text-align:center;font-size:76px;color:${th.acc};letter-spacing:.01em">${k.wa}</div>`;
    h += photo(S.ph(0), { x: 390, y: 790, w: 300, h: 380, shape: 'arch', zoom: S.ugly ? 1.25 : 1.05, ground: th.ground });
    h += `<div class="a" style="left:0;width:1080px;top:1210px;display:flex;justify-content:center">${wordmark(k, th.ink, 34)}</div>`;
  }
  return bgAndGrain(S, h);
};

// ===================== 6. RESTOCK (9:16 Status + 4:5) =====================
TPL.restock = (S) => {
  const c = S.copy.restock, th = S.th, k = S.k;
  const story = S.fmt === 'story';
  const t = S.t ?? 99;
  let h = '';
  const full = !S.ugly;
  const textCol = full ? PAPER : th.ink;
  if (full) {
    h += photo(S.ph(0), { x: 0, y: 0, w: S.W, h: S.H, zoom: 1.0 + 0.02 * clamp01(t / 4), ground: th.ground });
    h += box(0, S.H - (story ? 900 : 640), S.W, story ? 900 : 640, 'background:linear-gradient(to bottom, rgba(27,23,20,0), rgba(27,23,20,.45) 45%, rgba(27,23,20,.78))');
    h += box(0, 0, S.W, story ? 520 : 300, 'background:linear-gradient(to top, rgba(27,23,20,0), rgba(27,23,20,.32))');
  } else {
    h += box(0, 0, S.W, S.H, `background:${th.bg}`);
    const A = story ? { x: 170, y: 400, w: 740, h: 840 } : { x: 230, y: 150, w: 620, h: 720 };
    h += photo(S.ph(0), { x: A.x - 60, y: A.y - 60, w: A.w + 120, h: A.h + 60, shape: 'arch', zoom: 1.4, ground: th.ground, filter: 'blur(40px)', extra: 'opacity:.22' });
    h += box(A.x - 36, A.y - 36, A.w + 72, A.h + 36, `background:${th.mat};border-radius:${A.w / 2 + 36}px ${A.w / 2 + 36}px 0 0`);
    h += photo(S.ph(0), { ...A, shape: 'arch', zoom: 1.25, ground: th.ground });
  }
  // wordmark
  h += `<div class="a" style="left:72px;top:${story ? 262 : 72}px;${full ? 'background:rgba(27,23,20,.42);padding:10px 22px 10px 16px;border-radius:40px;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)' : ''}">${wordmark(k, textCol, story ? 40 : 34, 'flex-start')}</div>`;
  // stamp
  const D = story ? 380 : 300, sx = S.W - 72 - D, sy = story ? 330 : 150;
  const p = clamp01((t - 0.2) / 0.55);
  const sc = t >= 99 ? 1 : (p <= 0 ? 1.2 : 1 + 0.2 * (1 - spring(p)));
  const rot = t >= 99 ? -4 : -4 + 4 * (1 - spring(p)) * 1;
  const ringCol = th.dark && !full ? INK : PAPER;
  h += `<div class="a" style="left:${sx}px;top:${sy}px;width:${D}px;height:${D}px;transform:rotate(${rot}deg) scale(${sc});opacity:${t >= 99 ? 1 : clamp01(p * 3)}">` +
    `<div class="a" style="inset:0;border-radius:50%;background:${th.dark && !full ? th.acc : k.acc};box-shadow:0 0 0 6px ${PAPER},0 14px 40px rgba(0,0,0,.25)"></div>` +
    `<div class="a" style="inset:${D * 0.17}px;border-radius:50%;border:2px solid rgba(246,241,233,.55)"></div>` +
    ringText(D, c.ring, ringCol, story ? 26 : 22, L(S) ? 'Mukta' : "'Inter Tight'", 600, L(S) ? 0 : 0.14) +
    `<div class="a ${L(S) ? 'body hi' : 'disp'}" style="inset:0;display:flex;align-items:center;justify-content:center;text-align:center;font-size:${L(S) ? (story ? 52 : 42) : (c.word.length > 4 ? (story ? 80 : 64) : (story ? 96 : 78))}px;${L(S) ? 'font-weight:700;line-height:1.15;' : 'line-height:.9;'}color:${ringCol};padding:${D * 0.2}px">${c.word}</div></div>`;
  // copy
  const yS = story ? 1330 : (full ? 950 : 960);
  h += `<div class="a disp${hi(S)}" data-fit="2" data-min="56" style="left:72px;top:${yS}px;width:${story ? 900 : 936}px;font-size:${story ? (L(S) ? 76 : 88) : (L(S) ? 66 : 76)}px;color:${textCol}">${c.sub}</div>`;
  const yN = story ? 1546 : 1196;
  h += `<div class="a" style="left:72px;top:${yN}px;display:flex;align-items:center;gap:20px">` +
    `<span class="body${hi(S)}" style="font-size:${story ? 38 : 36}px;font-weight:600;color:${textCol}">${c.name}</span>` +
    `<span class="pill num" style="position:relative;height:60px;padding:0 26px;border-radius:30px;background:${full ? PAPER : th.acc};color:${full ? INK : th.onAcc};font-size:30px">${rupee(c.price)}<span style="font-weight:500;margin-left:10px;opacity:.8;font-size:.85em${L(S) ? ';font-family:Mukta' : ''}">${c.unit}</span></span></div>`;
  return h + grain(0.05);
};

// ===================== 7. BEFORE / AFTER (4:5 carousel + 9:16 Reel) =====================
TPL.ba = (S) => {
  const c = S.copy.ba, th = S.th, k = S.k;
  const story = S.fmt === 'story';
  let h = '';
  const tag = (x, y, s, anchor) => pill(x, y, 52, 'rgba(27,23,20,.82)', PAPER, s, { anchor, cls: 'lab' + hi(S), size: L(S) ? 28 : 24 });
  if (!story && S.slide === 0) {
    h += photo(S.ph(0), { x: 0, y: 0, w: 538, h: 1350, zoom: S.ugly ? 1.2 : 1.0, ground: th.ground });
    h += photo(S.ph(1), { x: 542, y: 0, w: 538, h: 1350, zoom: S.ugly ? 1.2 : 1.0, ground: th.ground });
    h += box(538, 0, 4, 1350, `background:${PAPER}`);
    h += knob(540, 675);
    h += tag(72, 96, c.before, 'left') + tag(1008, 96, c.after, 'right');
    h += box(0, 1090, 1080, 260, 'background:linear-gradient(to bottom, rgba(27,23,20,0), rgba(27,23,20,.55))');
    h += `<div class="a" style="left:0;width:1080px;top:1222px;display:flex;justify-content:center">${wordmark(k, PAPER, 34)}</div>`;
  } else if (!story) {
    h += box(0, 0, 1080, 1350, `background:${th.bg}`);
    h += photo(S.ph(1), { x: 72, y: 72, w: 936, h: 940, shape: 'rect', r: 36, zoom: S.ugly ? 1.2 : 1.0, ground: th.ground });
    h += tag(104, 104, c.after, 'left');
    h += `<div class="a" style="left:72px;top:1046px;width:640px"><div class="disp${hi(S)}" style="font-size:${L(S) ? 72 : 76}px;color:${th.ink}">${c.service}</div><div class="body${hi(S)}" style="margin-top:14px;font-size:34px;color:${th.ink2}">${c.note}</div></div>`;
    h += pricePill(S, 1008, 1060, 64, c.price, c.unit, { anchor: 'right' });
    h += `<div class="a" style="right:72px;top:1212px">${logo(k, 48, th.ink2)}</div>`;
    h += grain(0.055);
    return h;
  } else {
    // Reel: wipe on the downbeat of bar 2, hold through the drop, return to before in the last beat
    const t = S.t ?? 0, bar = S.bar || 2.553;
    const wipeIn = easeIO((t - bar) / (bar * 0.5));
    const wipeOut = easeIO((t - (4 * bar - bar * 0.5)) / (bar * 0.45));
    const w = S.forceWipe ?? Math.max(0, Math.min(1, wipeIn - wipeOut));
    const X = Math.round(1080 * w);
    h += photo(S.ph(0), { x: 0, y: 0, w: 1080, h: 1920, zoom: (S.ugly ? 1.2 : 1.0) * (1.0 + 0.03 * clamp01(t / (4 * bar))), ground: th.ground });
    if (X > 0) h += `<div class="ph" style="left:0;top:0;width:${X}px;height:1920px">${photo(S.ph(1), { x: 0, y: 0, w: 1080, h: 1920, zoom: (S.ugly ? 1.2 : 1.0), ground: th.ground })}</div>`;
    if (w > 0.002 && w < 0.998) { h += box(X - 2, 0, 4, 1920, `background:${PAPER}`); h += knob(X, 960); }
    h += box(0, 0, 1080, 520, 'background:linear-gradient(to top, rgba(27,23,20,0), rgba(27,23,20,.35))');
    h += `<div class="a" style="left:72px;top:262px">${tag(0, 0, w > 0.5 ? c.after : c.before, 'left')}</div>`;
    h += `<div class="a" style="right:${1080 - 906}px;top:262px">${wordmark(k, PAPER, 36, 'flex-end')}</div>`;
    // service card from the drop
    const cp = S.forceCard ?? ease((t - 2 * bar) / 0.5) * (1 - ease((t - (4 * bar - bar * 0.6)) / 0.4));
    if (cp > 0.01) {
      h += `<div class="a" style="left:120px;top:${1290 + 30 * (1 - cp)}px;width:786px;height:180px;border-radius:32px;background:${PAPER};opacity:${cp};box-shadow:0 20px 50px rgba(0,0,0,.25);display:flex;align-items:center;justify-content:space-between;padding:0 40px">` +
        `<div><div class="disp${hi(S)}" style="font-size:${L(S) ? 60 : 64}px;color:${INK};line-height:1.15">${c.service}</div><div class="body${hi(S)}" style="font-size:28px;color:rgba(27,23,20,.6)">${c.note}</div></div>` +
        `<div class="pill num" style="position:relative;height:64px;padding:0 28px;border-radius:32px;background:${k.acc};color:${PAPER};font-size:32px">${rupee(c.price)}<span style="font-weight:500;margin-left:8px;opacity:.85;font-size:.8em${L(S) ? ';font-family:Mukta' : ''}">${c.unit}</span></div></div>`;
    }
  }
  return h + grain(0.05);
};
function knob(x, y) {
  return `<div class="a" style="left:${x - 30}px;top:${y - 30}px;width:60px;height:60px;border-radius:50%;background:${PAPER};box-shadow:0 6px 20px rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center;gap:8px"><svg width="34" height="18" viewBox="0 0 34 18"><path d="M9 2 L2 9 L9 16 M25 2 L32 9 L25 16" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`;
}

// ===================== 8. FESTIVAL + ORDER (4:5 + Status) =====================
function motif(kind, col, W, H, win) {
  let s = `<svg class="a" style="left:0;top:0" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">`;
  const rnd = mulberry(kind.length * 7 + 3);
  if (kind === 'christmas') {
    const star = (x, y, r) => `<path d="M${x} ${y - r} C${x + r * .12} ${y - r * .12} ${x + r * .12} ${y - r * .12} ${x + r} ${y} C${x + r * .12} ${y + r * .12} ${x + r * .12} ${y + r * .12} ${x} ${y + r} C${x - r * .12} ${y + r * .12} ${x - r * .12} ${y + r * .12} ${x - r} ${y} C${x - r * .12} ${y - r * .12} ${x - r * .12} ${y - r * .12} ${x} ${y - r} Z"/>`;
    const pts = [[150, 170, 34], [210, 330, 16], [120, 470, 22], [930, 150, 26], [880, 300, 40], [960, 470, 16], [180, 640, 14], [905, 640, 20], [250, 92, 12], [820, 90, 14]];
    pts.forEach(([x, y, r]) => s += star(x, y, r));
    // a fine garland of dots following the arch
    for (let i = 0; i <= 26; i++) { const a = Math.PI * (i / 26); const x = win.x + win.w / 2 - Math.cos(a) * (win.w / 2 + 52); const y = win.y + win.w * 0.42 - Math.sin(a) * (win.w * 0.42 + 40); s += `<circle cx="${x}" cy="${y}" r="${i % 2 ? 2.5 : 4.5}" fill="${col}" stroke="none"/>`; }
  } else if (kind === 'kites') {
    const kite = (x, y, sz, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M0 ${-sz} L${sz * .78} 0 L0 ${sz * 1.15} L${-sz * .78} 0 Z"/><path d="M0 ${-sz} L0 ${sz * 1.15} M${-sz * .78} 0 Q0 ${-sz * .35} ${sz * .78} 0"/><path d="M0 ${sz * 1.15} q${sz * .3} ${sz * .4} 0 ${sz * .8} q-${sz * .3} ${sz * .4} 0 ${sz * .8}"/><path d="M-10 ${sz * 1.15 + sz * .8} l20 0 M-8 ${sz * 1.15 + sz * 1.6} l16 0"/></g>`;
    s += kite(160, 200, 70, -14) + kite(915, 150, 52, 12) + kite(900, 560, 34, 18) + kite(150, 560, 28, -8);
    s += `<path d="M160 300 C 260 520, 120 760, 40 1000" stroke-dasharray="2 9"/><path d="M915 240 C 1000 420, 980 520, 1040 700" stroke-dasharray="2 9"/>`;
  } else { // toran: mango leaves and marigolds across the top, diyas at the base
    s += `<path d="M40 64 Q540 120 1040 64"/>`;
    for (let i = 0; i < 15; i++) {
      const x = 76 + i * 66; const y = 64 + 56 * Math.sin(Math.PI * (x - 40) / 1000) * 1.0 - 0;
      if (i % 2 === 0) s += `<path d="M${x} ${y} C${x + 18} ${y + 30} ${x + 12} ${y + 64} ${x} ${y + 86} C${x - 12} ${y + 64} ${x - 18} ${y + 30} ${x} ${y} Z M${x} ${y + 8} L${x} ${y + 78}"/>`;
      else { s += `<path d="M${x} ${y} L${x} ${y + 30}"/>`; for (let j = 0; j < 3; j++) s += `<circle cx="${x}" cy="${y + 42 + j * 22}" r="10"/>`; }
    }
    const diya = (x, y) => `<path d="M${x - 46} ${y} Q${x} ${y + 44} ${x + 46} ${y} Z"/><path d="M${x} ${y - 6} C${x + 12} ${y - 22} ${x + 4} ${y - 40} ${x} ${y - 52} C${x - 4} ${y - 40} ${x - 12} ${y - 22} ${x} ${y - 6} Z"/>`;
    s += diya(win.x - 70, win.y + win.h - 10) + diya(win.x + win.w + 70, win.y + win.h - 10);
  }
  return s + '</svg>';
}
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
TPL.fest = (S) => {
  const c = S.copy.fest, th = S.th, k = S.k;
  let h = '';
  const win = { x: 290, y: 150, w: 500, h: 640 };
  h += motif(c.occasion, th.acc, 1080, 1350, win);
  // outer keyline jharokha
  const o = 22;
  h += `<svg class="a" style="left:${win.x - o}px;top:${win.y - o}px" width="${win.w + 2 * o}" height="${win.h + o}"><path d="${jharokhaPath(win.w + 2 * o, win.h + o)}" fill="none" stroke="${th.acc}" stroke-width="2"/></svg>`;
  h += photo(S.ph(0), { ...win, shape: 'jharokha', zoom: S.ugly ? 1.25 : 1.05, ground: th.ground });
  h += `<div class="a" style="left:72px;top:838px;width:936px;height:440px;display:flex;flex-direction:column;align-items:center;text-align:center">` +
    `<div class="disp${hi(S)}" data-fit="2" data-min="72" style="font-size:${L(S) ? 100 : 112}px;color:${th.ink};width:936px">${c.greet}</div>` +
    `<div class="body${hi(S)}" style="margin-top:${L(S) ? 18 : 30}px;font-size:${L(S) ? 38 : 38}px;color:${th.ink}">${c.order}</div>` +
    `<div class="lab${hi(S)}" style="margin-top:14px;font-size:${L(S) ? 30 : 26}px;color:${th.ink2}">${L(S) ? 'व्हाट्सऐप' : 'WhatsApp'} <span class="num" style="letter-spacing:.04em">${k.wa}</span></div></div>`;
  h += `<div class="a" style="left:0;width:1080px;top:1222px;display:flex;justify-content:center">${wordmark(k, th.ink, 34)}</div>`;
  return bgAndGrain(S, h);
};

// ===================== Status adapter (generic, for the static ones) =====================
TPL.status = (S, inner, cta) => {
  const th = S.th, k = S.k;
  let h = box(0, 0, 1080, 1920, `background:${th.bg}`);
  h += `<div class="a" style="left:0;width:1080px;top:262px;display:flex;justify-content:center">${S.collab ? '' : wordmark(k, th.ink, 44)}</div>`;
  const sc = 840 / 1080, push = 1 + 0.04 * clamp01((S.t ?? 6) / 6);
  h += `<div class="a" style="left:0;top:285px;width:1080px;height:1350px;transform:scale(${sc * push});transform-origin:540px 675px;border-radius:${28 / sc}px;overflow:hidden;box-shadow:0 2px 6px rgba(27,23,20,.08),0 40px 80px rgba(27,23,20,.16)">${inner}</div>`;
  const pp = S.t == null ? 1 : spring(clamp01((S.t - 0.4) / 0.5));
  h += pill(540, 1560, 80, th.acc, th.onAcc, cta, { anchor: 'center', cls: 'body' + hi(S), size: 34, extra: `font-weight:600;transform:translateX(-50%) scale(${pp})` });
  return h + grain(0.05);
};
