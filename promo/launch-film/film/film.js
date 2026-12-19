// Postique launch film v2 (motion pass). Every frame = pure function of t. Springs everywhere, 3D phone camera, per-word kinetic type,
// whip pans + mask wipes on beats. Rendered at 60 fps and blended to 30 for motion blur (render.mjs).
const W = 1080, H = 1920;
const stage = document.getElementById('stage');
const $ = (h, p) => { const d = document.createElement('div'); d.innerHTML = h; const e = d.firstElementChild; (p || stage).appendChild(e); return e; };
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ei = x => cl(x) ** 3, eo = x => 1 - (1 - cl(x)) ** 4, ex = x => (x = cl(x)) >= 1 ? 1 : 1 - 2 ** (-10 * x);
// springs: sp = overshoot ~9.5%, settles ~0.4 s; sb = bouncier (~23%) for pops
const spf = (a, w) => s => s <= 0 ? 0 : s > 1.6 ? 1 : 1 - Math.exp(-a * s) * (Math.cos(w * s) + (a / w) * Math.sin(w * s));
const sp = spf(10, 13.3), sb = spf(7, 15), sm = spf(4.5, 6.5);   // sm: slow soft spring for the photo->post morph
const pulse = (s, k = .1) => s < 0 ? 0 : k * Math.exp(-s * 9) * Math.cos(s * 22);
let TL, BEATS, MARKS, V, B;
const LEAD = .02, rb = b => b * B, bt = b => b * B - LEAD;
function T3(e, o) { const { x = 0, y = 0, s = 1, sx = s, sy = s, o: op = 1, rx = 0, ry = 0, rz = 0, bl = 0 } = o; e.style.transform = `translate3d(${x}px,${y}px,0) rotateX(${rx}deg) rotateY(${ry}deg) rotate(${rz}deg) scale(${sx},${sy})`; e.style.opacity = op; e.style.filter = bl > .3 ? `blur(${bl}px)` : 'none'; }
const show = (e, on) => { e.style.display = on ? 'block' : 'none'; };
const ICON = (sz) => `<svg class="ico" width="${sz}" height="${sz}" viewBox="0 0 64 64" style="overflow:visible"><rect class="ir" width="64" height="64" rx="16" fill="#16140F" style="transform-box:fill-box;transform-origin:50% 50%"/><text class="ip" x="29" y="47" text-anchor="middle" font-family="Instrument Serif" font-style="italic" font-size="44" fill="#F5F5F5" style="transform-box:fill-box;transform-origin:50% 50%">P</text><circle class="id" cx="47.5" cy="44.5" r="5" fill="#D7FF3D" style="transform-box:fill-box;transform-origin:50% 50%"/></svg>`;
const S = {};
// kinetic line: words as inline-blocks inside .wl
function line(parent, text, css, keyIdx = -1) {
  const el = $(`<div class="wl" style="${css}"><span class="wrap">${text.split(/ (?![^<]*>)/).map((w, i) => `<span class="w">${w}</span>`).join('')}<i class="mark" style="display:none"></i></span></div>`, parent);
  const wrap = el.firstElementChild, ws = [...wrap.querySelectorAll('.w')], mk = wrap.querySelector('.mark');
  return { el, wrap, ws, mk, key: keyIdx, fit: null };
}
function fitLine(L, maxW = 980) { if (L.fit === null) { L.wrap.style.fontSize = '1em'; const w = L.wrap.offsetWidth; L.fit = w > maxW ? maxW / w : 1; L.wrap.style.fontSize = L.fit + 'em'; } }
// enter progress s seconds since line hit; exit q 0..1
function animLine(L, s, q = 0, keyS = null, stag = .06) {
  fitLine(L);
  L.ws.forEach((w, i) => {
    const si = s - i * stag, p = sp(si), bl = 12 * (1 - cl(si / .22));
    let y = (1 - p) * 40, sc = .92 + .08 * p, o = cl(si / .07);
    if (i === L.key && keyS !== null) sc *= 1 + pulse(keyS, .12);
    if (q > 0) { y -= 150 * ei(q) * (1 + i * .1); o *= 1 - ei(q); }
    T3(w, { y, s: sc, o: s < 0 ? 0 : o, bl: bl + (q > 0 ? 10 * q : 0) });
  });
  L.el.style.visibility = s < 0 || q >= 1 ? 'hidden' : 'visible';
}
// ===== v4: close-up camera, group chat, huge type, dark scene, lock screen, photo->post morph =====
const APP_FPS = 30, PC = 1000, ZM = 1.14;   // v5: whole phone always visible (ZM 1.14 -> phone 78% of frame height at s=1, <=1.08x push-in)
let TF = 0;                                 // frozen output-frame time: chat bubble pops are evaluated at TF in all blend sub-frames (no ghosting)
const IM = {};
const MSGS = [
  ['Rohan', '😎', 'fr', 'Diwali sale kal hai na? 🪔', '9:41', '#FFE3B3', '#B45F06'],
  ['Anita', '👩‍🍳', 'me', 'haan, par ek bhi post ready nahi 😩', '9:41', '#E9E2D2', '#16140F'],
  ['Meera', '🧁', 'co', 'pichli Diwali post: <b>9 likes</b> 😩', '9:42', '#E8D5FF', '#7B3FBF'],
  ['Rohan', '😎', 'fr', 'Postique try kar 👀', '9:42', '#FFE3B3', '#B45F06'],
  ['Meera', '🧁', 'co', 'mera 30 sec mein ban gaya 🤯', '9:43', '#E8D5FF', '#7B3FBF'],
];
const follow = (a, k = .3, m = 45) => Math.max(-m, Math.min(m, (PC - a) * k));   // gentle camera follow, never enough to crop the phone
function build() {
  S.dkbg = $(`<div class="dkbg"></div>`);
  S.phoneW = $(`<div class="abs" style="left:0;top:0;width:1080px;height:1920px;transform-origin:540px ${PC}px"></div>`);
  S.phone = $(`<div class="phone"><div class="screen"><div class="island"></div></div></div>`, S.phoneW);
  const scr = S.phone.querySelector('.screen');
  S.chat = $(`<div style="position:absolute;inset:0"><div class="hdr"><div class="av" style="display:flex;align-items:center;justify-content:center;font-size:36px">🪔</div><div class="nm">Mithai House 🪔</div><div class="st">Anita, Rohan, Meera</div></div><div class="msgs" style="top:196px;gap:22px"><div class="tlab">Today 9:41 AM</div></div></div>`, scr);
  const msgs = S.chat.querySelector('.msgs'); S.hdrEl = S.chat.querySelector('.hdr');
  S.slots = MSGS.map(([nm, em, k, tx, tm, bg, nc]) => {
    const av = `<div class="av" style="background:${bg}">${em}</div>`;
    const col = `<div class="col">${k === 'me' ? '' : `<div class="nm2" style="color:${nc}">${nm}</div>`}<div class="bub">${tx}</div><div class="tm" ${k === 'me' ? 'style="text-align:right"' : ''}>${tm}${k === 'me' ? ' ✓✓' : ''}</div></div>`;
    const el = $(`<div class="msg ${k}" style="transform-origin:${k === 'me' ? '100%' : '0%'} 100%">${k === 'me' ? col + av : av + col}</div>`, msgs);
    return el;
  });
  S.dots = MSGS.map((m, i) => $(`<div class="dots" style="display:none;${m[2] === 'me' ? 'left:auto;right:72px;background:var(--ink)' : ''}"><i></i><i></i><i></i></div>`, S.slots[i]));
  S.app = $(`<div style="position:absolute;inset:0"><img id="appimg"></div>`, scr); S.appimg = S.app.querySelector('img');
  S.tap = $(`<div class="tap" style="display:none"><div style="position:absolute;left:50%;top:50%;width:34px;height:34px;margin:-17px;border-radius:50%;background:rgba(22,20,15,.55);border:3px solid rgba(255,255,255,.8)"></div></div>`, S.app);
  S.lock = $(`<div style="position:absolute;inset:0"><div class="lockbg"></div><div class="lk-date">Saturday, 19 December</div><div class="lk-time">9:41</div></div>`, scr);
  const nl = (top, ic, t, b) => $(`<div class="lk-n" style="top:${top}px"><div class="ic">${ic}</div><div class="t">${t}</div><div class="n">now</div><div class="b">${b}</div></div>`, S.lock);
  S.n1 = nl(560, ICON(84), 'Postique', 'Your post got 12 new orders <span style="display:inline-block" id="emo">🎉</span>'); S.emo = S.n1.querySelector('#emo');
  S.n2 = nl(780, '<div style="width:84px;height:84px;border-radius:50%;background:#E8D5FF;display:flex;align-items:center;justify-content:center;font-size:48px">🧁</div>', 'Meera', 'LET\'S GOOOO 🔥🎉');
  $(`<div class="lk-btn" style="left:70px">🔦</div><div class="lk-btn" style="right:70px">📷</div>`, S.lock);
  // scenes
  S.intro = $(`<div class="scene"></div>`);
  S.iL = [line(S.intro, 'Introducing', 'top:520px;font-size:230px;font-weight:700;letter-spacing:-.05em'),
    line(S.intro, '<b class="pico"></b> <i class="serifw">Postique<s class="dot"></s></i>', 'top:860px;font-size:300px;font-weight:700'),
    line(S.intro, 'for every shop in India.', 'top:1250px;font-size:92px;font-weight:500;letter-spacing:-.04em;color:rgba(22,20,15,.5)')];
  S.words = $(`<div class="scene"></div>`); S.dkw = $(`<div class="scene dk"></div>`);
  S.wcache = {};
  S.home = $(`<div class="scene"></div>`);
  S.morph = $(`<div class="scene"></div>`);
  S.mc1 = line(S.morph, 'Your photo.', 'top:150px;font-size:150px'); S.mc2 = line(S.morph, 'A real <em>post.</em>', 'top:150px;font-size:150px');
  // photo -> post: the photo box shrinks into the post's photo slot; the post's pieces (logo, tag, headline, price pill) spring in around it
  const k = 960 / 2160, reg = (n, [x0, y0, x1, y1]) => `<div class="mp ${n}" style="position:absolute;inset:0;transform-origin:${(x0 + x1) / 2 * k}px ${(y0 + y1) / 2 * k}px"><img src="/img/post-newin.jpg" style="clip-path:inset(${y0 / 27}% ${100 - x1 / 21.6}% ${100 - y1 / 27}% ${x0 / 21.6}%)"></div>`;
  S.mcard = $(`<div class="mcard" style="left:60px;top:400px;width:960px;height:1200px;border-radius:60px;background:#F4EDE5"><div class="mph" style="position:absolute;overflow:hidden"><img class="ph" src="/img/photo.jpg"></div>${reg('slot', [270, 270, 1890, 2030])}${reg('logo', [120, 110, 640, 240])}${reg('tag', [1470, 110, 2040, 240])}${reg('head', [120, 2050, 1420, 2300])}${reg('pill', [1560, 2050, 2050, 2300])}</div>`, S.morph);
  S.ring = $(`<div style="position:absolute;left:540px;top:1000px;width:300px;height:300px;margin:-150px;border-radius:50%;border:14px solid #D7FF3D;display:none"></div>`, S.morph);
  S.sp = Array.from({ length: 16 }, (_, i) => $(`<div class="p" style="width:${i % 3 ? 22 : 34}px;height:${i % 3 ? 22 : 14}px;border-radius:${i % 2 ? '50%' : '5px'};background:${i % 2 ? '#D7FF3D' : '#16140F'}"></div>`, S.morph));
  S.swipe = $(`<div class="scene"></div>`);
  S.pc = [['post-offer', 880, 1564], ['post-restock', 880, 1564], ['post-newin', 960, 1200]].map(([n, w, h]) => $(`<div class="pcard" style="left:${(1080 - w) / 2}px;top:${(1920 - h) / 2 - 50}px;width:${w}px;height:${h}px;border-radius:50px"><img src="/img/${n}.jpg"></div>`, S.swipe));
  S.dotsI = [0, 1, 2].map(i => $(`<div style="position:absolute;left:${540 + (i - 1) * 54 - 12}px;top:1790px;width:24px;height:24px;border-radius:50%;background:#16140F"></div>`, S.swipe));
  S.logoS = $(`<div class="scene"></div>`);
  S.glow = $(`<div class="glow" style="left:240px;top:360px;width:600px;height:600px"></div>`, S.logoS);
  S.logoIcon = $(`<div class="abs" style="left:410px;top:560px;width:260px;height:260px">${ICON(260)}</div>`, S.logoS);
  S.logoMark = $(`<div class="big serif" style="top:900px;font-size:290px"></div>`, S.logoS);
  S.logoLt = [...'Postique'].map(c => $(`<span class="ltr">${c}</span>`, S.logoMark)); S.logoDot = $(`<span class="dot ltr"></span>`, S.logoMark);
  S.wipe = $(`<div class="wipe"></div>`);
  for (const s of ['wcache']) { }
  document.head.insertAdjacentHTML('beforeend', '<style>.serifw{font-family:"Instrument Serif",serif;font-style:italic;font-weight:400;letter-spacing:-.02em}</style>');
}
async function setApp(src) { const n = Math.max(1, Math.min(Math.round(src * APP_FPS) + 1, 9999)); const u = `/frames/f_${String(n).padStart(5, '0')}.jpg`; if (S.appimg.getAttribute('src') !== u) { S.appimg.src = u; try { await S.appimg.decode(); } catch (e) { } } }
const PH = (o) => T3(S.phoneW, o);
// stage-space helper for a point of the phone screen
const scrPt = (sx, sy) => [181.5 + (22 + sx) * ZM, 253.1 + (22 + sy) * ZM];
function measure() {
  PH({ s: 1 }); S.phoneW.style.opacity = 1; show(S.chat, 1); show(S.app, 0); show(S.lock, 0); show(S.phoneW, 1);
  S.slots.forEach(e => e.style.visibility = 'visible');
  S.cs = S.slots.map(e => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; });
  const h = S.hdrEl.getBoundingClientRect(); S.ch = h.top + h.height / 2 + 120;
}
function chat(t, sc, T0) {
  const e = t - T0, endT = rb(sc.at + sc.len), z = cl((t - (endT - .6)) / .6);
  const idx = sc.pick;
  // camera anchor: header -> bubble 0 -> bubble 1 ...
  let a = S.ch;
  idx.forEach((mi, k) => { const ts = rb(sc.msgs[k]) - .42, p = eo((t - ts) / .55); if (t > ts) a = a + (S.cs[mi] - a) * p; });
  const ent = sp(e / .7), s = .96 + .04 * ent + .02 * e / (sc.len * B) + .06 * ei(z);   // 1.0 -> ~1.08 max
  PH({ s, y: follow(a) + (1 - ent) * 260, rz: (1 - ent) * 2 + z * -2 });
  show(S.chat, 1); show(S.app, 0); show(S.lock, 0);
  S.slots.forEach((el, mi) => {
    const k = idx.indexOf(mi); if (k < 0) { el.style.display = 'none'; return; } el.style.display = 'flex';
    const mt = bt(sc.msgs[k]), q = TF - mt, p = sb(q), ty = (sc.typing || []).find(x => x.i === k);
    const vis = q >= 0; el.style.visibility = ty && !vis ? 'hidden' : (vis ? 'visible' : 'hidden');
    if (vis) T3(el, { y: (1 - cl(p, 0, 1.3)) * 30, s: .4 + .6 * p, o: cl(q / .08) }); else T3(el, {});
    const d = S.dots[mi], on = ty && TF >= bt(ty.a) && TF < mt; d.style.display = on ? 'flex' : 'none'; d.style.visibility = 'visible';
    if (on) { const ts = TF - bt(ty.a); T3(d, { s: .4 + .6 * sb(ts), o: cl(ts / .08) }); [...d.children].forEach((c, j) => { const ph = (t * 6 - j * .5) % 3; c.style.transform = `translateY(${-14 * Math.abs(Math.sin(Math.PI * cl(ph, 0, 1)))}px)`; }); }
  });
}
function intro(t, sc) {
  const h = sc.hits;
  animLine(S.iL[0], t - bt(h[0]), 0, null, .0);
  animLine(S.iL[1], t - bt(h[1]), 0, 0, .09);
  animLine(S.iL[2], t - bt(h[2]), 0, null, .05);
}
function words(t, sc, dark) {
  const root = dark ? S.dkw : S.words, scr = sc.screens, endT = rb(sc.at + sc.len);
  let k = 0; scr.forEach((x, i) => { if (t >= rb(x.at) - 1e-6) k = i; });
  if (dark) { S.dkbg.style.display = 'block'; S.dkbg.style.zIndex = 0; }
  const key = sc.at + ':' + k; if (!S.wcache[key]) {
    const n = scr[k].lines.length, fs = dark ? 250 : (n > 1 ? 215 : 250), lh = fs * 1.08;
    S.wcache[key] = scr[k].lines.map((tx, i) => line(root, tx, `top:${960 - n * lh / 2 + i * lh}px;font-size:${fs}px`));
  }
  for (const kk in S.wcache) { if (!kk.startsWith(sc.at + ':')) continue; const j = +kk.split(':')[1]; if (j !== k) S.wcache[kk].forEach(L => L.el.style.visibility = 'hidden'); }
  const nxt = k + 1 < scr.length ? rb(scr[k + 1].at) : endT, q = cl((t - (nxt - .16)) / .16);
  S.wcache[key].forEach((L, i) => animLine(L, t - bt(scr[k].at) - i * .1, q, null, .07));
}
function home(t, sc) {
  const M = MARKS.card_tap, s0 = 1, e = t - rb(sc.at), ent = sp(e / .5);
  const src = Math.max(0, M.t + (t - rb(sc.at + sc.tap))), [px, py] = scrPt(M.x * 1.5, M.y * 1.5);
  const s = s0 + .06 * cl(e / (sc.len * B)) + pulse(t - bt(sc.at + sc.tap), .02);
  const tx = Math.max(-30, Math.min(30, (540 - px) * .12)), ty = follow(py, .15, 30);
  PH({ s, x: tx, y: ty + (1 - ent) * 1300, rz: (1 - ent) * 3 });
  show(S.chat, 0); show(S.app, 1); show(S.lock, 0);
  const ds = src - M.t; if (ds > -.02 && ds < .6) { const p = cl(ds / .6), r = 26 + 46 * eo(p), el = S.tap; el.style.display = 'block'; el.style.left = (M.x * 1.5 - r) + 'px'; el.style.top = (M.y * 1.5 - r) + 'px'; el.style.width = el.style.height = (2 * r) + 'px'; el.style.opacity = 1 - p * .8; } else S.tap.style.display = 'none';
  return src;
}
function morph(t, sc) {
  const [h0, h1, h2] = sc.hits, endT = rb(sc.at + sc.len), q = cl((t - (endT - .16)) / .16);
  const s0 = t - bt(h0), s1 = t - bt(h1), s2 = t - bt(h2), cardIn = sp(s0 / .55);
  const x = -1400 * ei(q), sc2 = 1 + pulse(s2, .02);
  T3(S.mcard, { x, y: (1 - cardIn) * 900, s: (.9 + .1 * cardIn) * sc2, rz: -3 * (1 - cardIn) + Math.sin(t * 1.1) * .4 });
  // photo box: full card -> the slot rect (spring, a little overshoot), corners round off as it settles
  const pq = sm(s1), L = (a, b) => a + (b - a) * pq, mph = S.mcard.querySelector('.mph'), mp = c => S.mcard.querySelector('.mp.' + c);
  Object.assign(mph.style, { left: L(0, 132) + 'px', top: L(0, 133) + 'px', width: L(960, 696) + 'px', height: L(1200, 756) + 'px', borderRadius: L(0, 54) + 'px' });
  mph.firstElementChild.style.transform = 'none';
  // the real slot (scalloped frame + photo from the post) fades in over the photo as it lands
  const sl = mp('slot'), so = cl((s1 - .5) / .2); sl.style.opacity = so; sl.style.transform = `scale(${1 + .03 * (1 - so)})`;
  // staggered pieces around it
  const piece = (c, d, f) => { const e = mp(c), si = s1 - d, p = sp(si); e.style.visibility = si <= 0 ? 'hidden' : 'visible'; f(e, p, si); };
  piece('logo', .35, (e, p, si) => T3(e, { x: (1 - p) * -90, o: cl(si / .1), s: .94 + .06 * p }));
  piece('tag', .47, (e, p, si) => T3(e, { x: (1 - p) * 90, o: cl(si / .1), s: .94 + .06 * p }));
  piece('head', .6, (e, p, si) => T3(e, { y: (1 - p) * 90, o: cl(si / .1) }));
  piece('pill', .78, (e, p, si) => { const b = sb(si); T3(e, { s: Math.max(.01, .2 + .8 * b), rz: (1 - b) * -12, o: cl(si / .06) }); });
  // captions: 1 until the morph, 2 after
  animLine(S.mc1, s0 - .05, cl((t - (bt(h1) - .1)) / .16), null, .07);
  animLine(S.mc2, s1 - .12, q, 3, .07);
  S.ring.style.display = s1 > 0 && s1 < .7 ? 'block' : 'none'; if (s1 > 0) { const r = ex(s1 / .6); T3(S.ring, { s: 1 + 4.5 * r, o: (1 - r) * .9 }); }
  S.sp.forEach((e, i) => { const tt = s1 > 0 ? s1 : s2 > 0 ? s2 : -1, on = tt > 0 && tt < 1.1; e.style.visibility = on ? 'visible' : 'hidden'; if (!on) return; const ang = (i / 16) * Math.PI * 2 + i, v = 700 + (i % 5) * 160; e.style.left = (540 + Math.cos(ang) * v * tt * .55) + 'px'; e.style.top = (992 + Math.sin(ang) * v * tt * .55 + 900 * tt * tt) + 'px'; e.style.opacity = 1 - tt / 1.1; });
}
function swipe(t, sc) {
  const cuts = sc.cuts, endT = rb(sc.at + sc.len); let ci = 0; cuts.forEach((c, i) => { if (t >= rb(c) - 1e-6) ci = i; });
  S.pc.forEach((el, i) => {
    if (i !== ci && !(i === ci - 1 && t < rb(cuts[ci]) + .3)) { el.style.visibility = 'hidden'; return; }
    el.style.visibility = 'visible';
    const ts = t - bt(cuts[i]), ent = sp(ts / .5), last = i === cuts.length - 1, ne = last ? endT : rb(cuts[i + 1]);
    const tl = last ? cl((t - (ne - .16)) / .16) : cl((t - (ne - .12)) / .12);
    const x = (1 - ent) * 1300 - 1400 * ei(tl), vel = Math.abs((1 - ent) * 1300 * (1 - cl(ts / .2))) + 1300 * tl;
    T3(el, { x, y: Math.sin(t * .9 + i) * 8, s: 1 + pulse(ts, .03) + .03 * cl((t - rb(cuts[i])) / (ne - rb(cuts[i]))), rz: (1 - ent) * 4 - tl * 5, bl: Math.min(26, vel * .03) });
  });
  S.dotsI.forEach((d, i) => { d.style.background = i === ci ? '#16140F' : 'rgba(22,20,15,.2)'; d.style.transform = `scale(${i === ci ? 1.25 : 1})`; });
}
function notif(t, sc) {
  const [h0, h1] = sc.hits, e = t - rb(sc.at), ent = sp(e / .55), a = t - bt(h0), r = t - bt(h1);
  const s = 1 + .06 * cl(e / (sc.len * B));
  PH({ s, y: (1 - ent) * 1300 });
  show(S.chat, 0); show(S.app, 0); show(S.lock, 1);
  const p = sp(a / .55); S.n1.style.visibility = a < 0 ? 'hidden' : 'visible'; T3(S.n1, { y: -(1 - p) * 420, s: .92 + .08 * p, o: cl(a / .1) });
  const es = a - .3; T3(S.emo, { s: es < 0 ? 0 : sb(es), rz: es < 0 ? 0 : (1 - sb(es)) * -40 + Math.sin(es * 14) * 6 * Math.exp(-es * 5) });
  const rp = sb(r); S.n2.style.visibility = r < 0 ? 'hidden' : 'visible'; T3(S.n2, { y: (1 - rp) * -90, s: .8 + .2 * rp, o: cl(r / .08) });
  S.n1.style.top = (r > 0 ? 560 : 560) + 'px';
}
function logo(t, sc) {
  const s0 = t - bt(sc.hits[0]), w0 = t - rb(sc.wordAt), p = sp(s0 / .6);
  const ic = S.logoIcon, ir = ic.querySelector('.ir'), ip = ic.querySelector('.ip'), id = ic.querySelector('.id');
  T3(ic, { y: 6 * Math.sin(t * 2.4), s: 1 + pulse(s0 - .1, .06), o: s0 < 0 ? 0 : 1 });
  ir.style.transform = `scale(${s0 < 0 ? 0 : sb(s0 / 1)}) rotate(${(1 - sb(s0)) * -20}deg)`;
  ip.style.transform = `translateY(${(1 - sp(s0 - .08)) * 16}px)`; ip.style.opacity = cl((s0 - .06) / .1);
  id.style.transform = `translateY(${-(1 - sb(s0 - .16)) * 170}px)`; id.style.opacity = s0 > .12 ? 1 : 0;
  const gp = cl(s0 / 1.1), br = .5 + .5 * Math.sin(t * 2);
  T3(S.glow, { s: 1 + 1.6 * eo(gp), o: s0 < 0 ? 0 : (1 - gp) * .9 + (gp >= 1 ? .12 + .06 * br : 0) });
  S.logoLt.forEach((l, i) => { const si = w0 - i * .045; T3(l, { y: (1 - sp(si)) * 110, s: .9 + .1 * sp(si), o: cl(si / .07), bl: 10 * (1 - cl(si / .2)) }); });
  const sd = w0 - 8 * .045 - .1; T3(S.logoDot, { y: -(1 - sb(sd)) * 130, s: Math.max(.01, sb(sd)) * (1 + (sd > 0 ? .1 * Math.sin(t * 2.2) : 0)), o: sd < 0 ? 0 : 1 });
  S.logoMark.style.transform = `translateY(${s0 > 0 ? 40 * Math.min(1, ex(s0 / .4)) : 0}px)`;
}
function wipe(t) {
  let on = false;
  for (const w of V.wipes || []) { const b = w.at, s = t - rb(b); if (s > -.16 && s < .24) { on = true; let x; if (s < 0) x = -1380 * (1 - eo((s + .16) / .16)); else x = 1380 * ei(s / .24); S.wipe.style.display = 'block'; S.wipe.style.background = w.c === 'ink' ? '#0C0B09' : '#D7FF3D'; S.wipe.style.transform = `translateX(${x}px) skewX(-9deg)`; } }
  if (!on) S.wipe.style.display = 'none';
}
async function renderFrame(t, variant, tf) {
  TF = tf === undefined ? t : tf;
  if (!V || V.variant !== variant) V = { ...TL.variants[variant], variant };
  for (const k of ['intro', 'words', 'dkw', 'home', 'morph', 'swipe', 'logoS']) S[k].style.display = 'none';
  S.dkbg.style.display = 'none';
  let phone = false, srcT = null;
  for (const sc of V.scenes) {
    const a = rb(sc.at), z = rb(sc.at + sc.len); if (t < a - 1e-6 || t >= z - 1e-6) continue;
    switch (sc.id) {
      case 'chat': phone = true; chat(t, sc, a); break;
      case 'intro': show(S.intro, 1); intro(t, sc); break;
      case 'words': show(sc.dark ? S.dkw : S.words, 1); words(t, sc, sc.dark); break;
      case 'home': phone = true; srcT = home(t, sc); break;
      case 'morph': show(S.morph, 1); morph(t, sc); break;
      case 'swipe': show(S.swipe, 1); swipe(t, sc); break;
      case 'notif': phone = true; notif(t, sc); break;
      case 'logo': show(S.logoS, 1); logo(t, sc); break;
    }
  }
  show(S.phoneW, phone); wipe(t);
  if (srcT !== null) await setApp(srcT);
  await document.fonts.ready; return true;
}
async function init() {
  [TL, BEATS, MARKS] = await Promise.all([fetch('/timeline.json').then(r => r.json()), fetch('/beats.json').then(r => r.json()), fetch('/footage/marks.json').then(r => r.json())]);
  B = BEATS.beat; build(); await document.fonts.ready; await Promise.all([...document.fonts].map(f => f.load().catch(() => 0)));
  await Promise.all([...document.images].map(i => i.decode().catch(() => 0)));
  measure(); window.__ready = true;
}
window.renderFrame = renderFrame; init();
