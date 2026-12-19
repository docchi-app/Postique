// Postique launch film v2 (motion pass). Every frame = pure function of t. Springs everywhere, 3D phone camera, per-word kinetic type,
// whip pans + mask wipes on beats. Rendered at 60 fps and blended to 30 for motion blur (render.mjs).
const W = 1080, H = 1920;
const stage = document.getElementById('stage');
const $ = (h, p) => { const d = document.createElement('div'); d.innerHTML = h; const e = d.firstElementChild; (p || stage).appendChild(e); return e; };
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ei = x => cl(x) ** 3, eo = x => 1 - (1 - cl(x)) ** 4, ex = x => (x = cl(x)) >= 1 ? 1 : 1 - 2 ** (-10 * x);
// springs: sp = overshoot ~9.5%, settles ~0.4 s; sb = bouncier (~23%) for pops
const spf = (a, w) => s => s <= 0 ? 0 : s > 1.6 ? 1 : 1 - Math.exp(-a * s) * (Math.cos(w * s) + (a / w) * Math.sin(w * s));
const sp = spf(10, 13.3), sb = spf(7, 15);
const pulse = (s, k = .1) => s < 0 ? 0 : k * Math.exp(-s * 9) * Math.cos(s * 22);
let TL, BEATS, MARKS, V, B;
const LEAD = .02, rb = b => b * B, bt = b => b * B - LEAD;
function T3(e, o) { const { x = 0, y = 0, s = 1, sx = s, sy = s, o: op = 1, rx = 0, ry = 0, rz = 0, bl = 0 } = o; e.style.transform = `translate3d(${x}px,${y}px,0) rotateX(${rx}deg) rotateY(${ry}deg) rotate(${rz}deg) scale(${sx},${sy})`; e.style.opacity = op; e.style.filter = bl > .3 ? `blur(${bl}px)` : 'none'; }
const show = (e, on) => { e.style.display = on ? 'block' : 'none'; };
const ICON = (sz) => `<svg class="ico" width="${sz}" height="${sz}" viewBox="0 0 64 64" style="overflow:visible"><rect class="ir" width="64" height="64" rx="16" fill="#16140F" style="transform-box:fill-box;transform-origin:50% 50%"/><text class="ip" x="29" y="47" text-anchor="middle" font-family="Instrument Serif" font-style="italic" font-size="44" fill="#F5F5F5" style="transform-box:fill-box;transform-origin:50% 50%">P</text><circle class="id" cx="47.5" cy="44.5" r="5" fill="#D7FF3D" style="transform-box:fill-box;transform-origin:50% 50%"/></svg>`;
const S = {};
// kinetic line: words as inline-blocks inside .wl
function line(parent, text, css, keyIdx = -1) {
  const el = $(`<div class="wl" style="${css}"><span class="wrap">${text.split(' ').map((w, i) => `<span class="w">${w}</span>`).join('')}<i class="mark" style="display:none"></i></span></div>`, parent);
  const wrap = el.firstElementChild, ws = [...wrap.querySelectorAll('.w')], mk = wrap.querySelector('.mark');
  return { el, wrap, ws, mk, key: keyIdx, fit: null };
}
function fitLine(L, maxW = 900) { if (L.fit === null) { L.wrap.style.fontSize = '1em'; const w = L.wrap.offsetWidth; L.fit = w > maxW ? maxW / w : 1; L.wrap.style.fontSize = L.fit + 'em'; } }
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
function build() {
  S.phone = $(`<div class="phone"><div class="screen"><div class="island"></div></div></div>`);
  const scr = S.phone.querySelector('.screen');
  S.chat = $(`<div style="position:absolute;inset:0"><div class="hdr"><div class="av"></div><div class="nm">Friend</div><div class="st">online</div></div><div class="msgs"></div><div class="kb"></div><div class="inbar"></div></div>`, scr);
  const kb = S.chat.querySelector('.kb'); S.kb = kb; S.inbar = S.chat.querySelector('.inbar');
  [[10, 0], [9, 1], [7, 2]].forEach(([n, r]) => { const kw = 52, g = 7, x0 = (585 - (n * kw + (n - 1) * g)) / 2 - 14 + (r === 2 ? 0 : 0); for (let i = 0; i < n; i++) $(`<i style="left:${x0 + i * (kw + g) + (r === 1 ? 0 : 0)}px;top:${26 + r * 76}px;width:${kw}px"></i>`, kb); });
  $(`<i style="left:120px;top:${26 + 3 * 76}px;width:330px;display:none"></i>`, kb);
  const msgs = S.chat.querySelector('.msgs');
  S.M = [['me', 'kal Diwali sale hai 😩'], ['me', 'aur ek bhi post ready nahi'], ['fr', 'Postique try kar'], ['fr', 'mera 30 sec mein ban gaya']];
  S.bub = S.M.map(([w, tx], i) => { const s = $(`<div class="slot ${w}"><div class="bub">${tx}</div></div>`, msgs); if (i === 2) S.typing = $(`<div class="typing"><i></i><i></i><i></i></div>`, s); return s.firstElementChild; });
  S.app = $(`<div style="position:absolute;inset:0"><img id="appimg"></div>`, scr); S.appimg = S.app.querySelector('img');
  S.tapEls = [0, 1, 2, 3, 4, 5].map(() => { const d = $(`<div class="tap" style="display:none"></div>`, S.app); const dot = document.createElement('div'); dot.style.cssText = 'position:absolute;left:50%;top:50%;width:34px;height:34px;margin:-17px;border-radius:50%;background:rgba(22,20,15,.55);border:3px solid rgba(255,255,255,.8)'; d.appendChild(dot); return d; });
  S.intro = $(`<div class="scene"></div>`);
  S.introWord = line(S.intro, 'Introducing', 'top:640px;font-size:92px;font-weight:500;letter-spacing:-.04em;color:rgba(22,20,15,.5)');
  S.introIcon = $(`<div class="abs" style="left:420px;top:790px;width:240px;height:240px">${ICON(240)}</div>`, S.intro);
  S.introMark = $(`<div class="big serif" style="top:1090px;font-size:250px"></div>`, S.intro);
  S.introLt = [...'Postique'].map(c => $(`<span class="ltr">${c}</span>`, S.introMark)); S.introDot = $(`<span class="dot ltr"></span>`, S.introMark);
  S.words = $(`<div class="scene"></div>`);
  S.wl = [['Posts that', 700, -1], ['look like', 900, -1], ['a big brand', 700, 2], ['made them', 900, -1]].map(([tx, y, k]) => { const L = line(S.words, tx, `top:${y}px;font-size:176px`, k); if (k >= 0) { L.mk.style.display = 'block'; } return L; });
  S.appScene = $(`<div class="scene"></div>`);
  S.caps = ['Pick a template.', 'Add your photos.', 'Choose a look.', 'Post it.'].map(tx => line(S.appScene, tx, 'top:104px;font-size:74px;font-weight:600;letter-spacing:-.04em'));
  S.tag = $(`<div class="scene"></div>`);
  S.tl = [['Your shop.', -1], ['Your posts.', -1], ['In seconds.', 1]].map(([tx, k], i) => { const L = line(S.tag, tx, `top:${600 + i * 250}px;font-size:184px`, k); if (k >= 0) L.mk.style.display = 'block'; return L; });
  S.notifS = $(`<div class="scene"></div>`);
  S.notif = $(`<div class="notif"><div class="ic">${ICON(104)}</div><div class="t">Postique</div><div class="n">now</div><div class="b">Your post got 12 new orders <span id="emo" style="display:inline-block">🎉</span></div></div>`, S.notifS); S.emo = S.notif.querySelector('#emo');
  S.reply = $(`<div class="reply" style="left:240px;top:880px">LET'S GOOO</div>`, S.notifS);
  S.parts = Array.from({ length: 30 }, (_, i) => $(`<div class="p" style="width:${i % 3 ? 20 : 32}px;height:${i % 3 ? 20 : 14}px;border-radius:${i % 2 ? '50%' : '4px'};background:${i % 2 ? '#D7FF3D' : '#16140F'}"></div>`, S.notifS));
  S.logoS = $(`<div class="scene"></div>`);
  S.glow = $(`<div class="glow" style="left:240px;top:420px;width:600px;height:600px"></div>`, S.logoS);
  S.logoIcon = $(`<div class="abs" style="left:410px;top:680px;width:260px;height:260px">${ICON(260)}</div>`, S.logoS);
  S.logoMark = $(`<div class="big serif" style="top:1010px;font-size:270px"></div>`, S.logoS);
  S.logoLt = [...'Postique'].map(c => $(`<span class="ltr">${c}</span>`, S.logoMark)); S.logoDot = $(`<span class="dot ltr"></span>`, S.logoMark);
  S.veil = $(`<div style="position:absolute;inset:0;background:#F5EEE2;z-index:40;display:none"></div>`);
  S.wipe = $(`<div class="wipe"></div>`);
}
const APP_FPS = 30;
async function setApp(src) { const n = Math.max(1, Math.min(Math.round(src * APP_FPS) + 1, 9999)); const u = `/frames/f_${String(n).padStart(5, '0')}.jpg`; if (S.appimg.getAttribute('src') !== u) { S.appimg.src = u; try { await S.appimg.decode(); } catch (e) { } } }
// phone camera: never still
function phoneCam(t, o = {}) {
  const k = o.k ?? 1, ry = 8 * k * Math.sin(t * .62) + (o.ry || 0), rx = 4 * k * Math.sin(t * .43 + 1.2) + (o.rx || 0);
  T3(S.phone, { x: o.x || 0, y: (o.y || 0) + 10 * Math.sin(t * .8), s: o.s ?? 1, rx, ry, rz: o.rz || 0, o: o.o ?? 1, bl: o.bl || 0 });
  S.phone.style.boxShadow = `${(-ry * 5).toFixed(1)}px ${(50 + rx * 4).toFixed(1)}px ${(90 + Math.abs(ry) * 3).toFixed(0)}px rgba(22,20,15,${.2 - Math.abs(ry) * .004}),0 8px 20px rgba(22,20,15,.12)`;
}
function chat(t, sc, T0) {
  const e = t - T0, endT = rb(sc.at + sc.len), z = cl((t - (endT - .5)) / .5);
  const ent = sp(e / .55), push = 1 + .07 * cl(e / (sc.len * B));
  phoneCam(t, { s: (.8 + .2 * ent) * push * (1 + 3.6 * ei(z)), y: (1 - ent) * 220, ry: z * 14 });
  S.veil.style.display = z > .55 ? 'block' : 'none'; S.veil.style.opacity = eo((z - .55) / .45);
  show(S.chat, 1); show(S.app, 0);
  const kbp = sp((t - .05) / .5); S.kb.style.transform = `translateY(${(1 - kbp) * 340}px)`; S.inbar.style.bottom = (404 * kbp - 354 + 0) + 'px'; S.inbar.style.bottom = (20 + 330 * kbp) + 'px';
  // typing in the input bar for "me" messages, then send
  let txt = '';
  S.M.forEach(([w, tx], i) => { if (w !== 'me') return; const a = rb(sc.msgs[i]) - .85, b = rb(sc.msgs[i]) - .06; if (t >= a && t < b) txt = tx.slice(0, Math.ceil(tx.length * (t - a) / (b - a))); });
  S.inbar.innerHTML = txt ? `<b>${txt}</b>` : 'Message';
  S.bub.forEach((b, i) => { const s = t - bt(sc.msgs[i]); const p = sb(s / 1); T3(b, { y: (1 - cl(p, 0, 1.3)) * 28, s: .35 + .65 * p, o: cl(s / .09) }); b.style.visibility = s < 0 ? 'hidden' : 'visible'; });
  const [a, zz] = sc.typing[0], ts = t - bt(a), tOn = t >= bt(a) && t < bt(zz) - .02;
  S.typing.style.display = tOn ? 'flex' : 'none';
  if (tOn) { T3(S.typing, { s: .4 + .6 * sb(ts), o: cl(ts / .08) }); [...S.typing.children].forEach((d, k) => { const ph = (t * 6 - k * .5) % 3; d.style.transform = `translateY(${-14 * Math.abs(Math.sin(Math.PI * cl(ph, 0, 1)))}px)`; }); }
}
function intro(t, sc) {
  const h = sc.hits, s0 = t - bt(h[0]), s1 = t - bt(h[1]), s2 = t - bt(h[2]);
  const zin = 1 + .18 * (1 - sp(t - rb(sc.at)));   // arrives through the phone zoom
  S.intro.style.transform = `scale(${zin})`; S.intro.style.transformOrigin = '50% 45%';
  animLine(S.introWord, s0);
  const p1 = sb(s1);
  T3(S.introIcon, { s: s1 < 0 ? 0 : p1, rz: (1 - p1) * -25, o: s1 < 0 ? 0 : 1 });
  const ic = S.introIcon; const ir = ic.querySelector('.ir'), ip = ic.querySelector('.ip'), id = ic.querySelector('.id');
  ip.style.transform = `translateY(${(1 - sp(s1 - .07)) * 14}px)`; ip.style.opacity = cl((s1 - .05) / .1);
  id.style.transform = `translateY(${-(1 - sb(s1 - .14)) * 120}px)`; id.style.opacity = s1 > .1 ? 1 : 0;
  S.introLt.forEach((l, i) => { const si = s2 - i * .045; T3(l, { y: (1 - sp(si)) * 90, s: .9 + .1 * sp(si), o: cl(si / .07), bl: 10 * (1 - cl(si / .2)) }); });
  const sd = s2 - 8 * .045 - .1; T3(S.introDot, { y: -(1 - sb(sd)) * 110, s: Math.max(.01, sb(sd)), o: sd < 0 ? 0 : 1 });
}
function words(t, sc) {
  const h = sc.hits, endT = rb(sc.at + sc.len), g1 = rb(h[2]);
  const q0 = cl((t - (g1 - .16)) / .16), q1 = cl((t - (endT - .16)) / .16);
  const s = [t - bt(h[0]), t - bt(h[1]), t - bt(h[2]), t - bt(h[3])];
  animLine(S.wl[0], s[0], q0); animLine(S.wl[1], s[1], q0);
  animLine(S.wl[2], s[2], q1, s[2] - .2); animLine(S.wl[3], s[3], q1);
  const mk = S.wl[2].mk; mk.style.transform = `scaleX(${ex((s[2] - .1) / .3)})`;
  S.wl[2].mk.style.opacity = 1 - q1;
}
function app(t, sc) {
  const cuts = sc.cuts, end = sc.at + sc.len, nb = cuts.length; show(S.chat, 0); show(S.app, 1);
  let ci = 0; for (let i = 0; i < nb; i++) if (t >= rb(cuts[i]) - 1e-6) ci = i;
  const c0 = cuts[ci], c1 = ci + 1 < nb ? cuts[ci + 1] : end, ts = t - bt(c0), M = MARKS;
  const A = [['card_tap', sc.align[0]], ['photo_add', sc.align[1]], ['look_warm', sc.align[2]], ['preview', sc.align[3]]][ci];
  const src = M[A[0]].t + (t - rb(c0 + A[1]));
  // whip pan: enter from the right with a spring, leave to the left (not on the last cut: the next scene's wipe covers it)
  const ent = sp(ts / .5), tl = ci + 1 < nb ? cl((t - (rb(c1) - .12)) / .12) : 0;
  const x = (1 - ent) * 1250 - 1250 * ei(tl), vel = Math.abs(((1 - ent) * 1250) * (1 - cl(ts / .2))) + 1250 * tl;
  phoneCam(t, { k: .65, s: 1 + .06 * cl((t - rb(c0)) / (rb(c1) - rb(c0))) + pulse(ts, .03), x, ry: (1 - ent) * -22 + tl * 18, bl: Math.min(26, vel * .03) });
  S.caps.forEach((L, i) => { const on = i === ci; if (!on) { L.el.style.visibility = 'hidden'; return; } animLine(L, ts - .06, cl((t - (rb(c1) - .13)) / .13)); });
  const names = ['card_tap', 'look_tab', 'look_warm', 'look_vivid', 'preview', 'photo_add'];
  names.forEach((n, i) => { const m = M[n], el = S.tapEls[i]; const ds = m ? src - m.t : 9; if (m && m.x !== undefined && ds > -.02 && ds < .6) { const p = cl(ds / .6), r = 26 + 46 * eo(p); el.style.display = 'block'; el.style.left = (m.x * 1.5 - r) + 'px'; el.style.top = (m.y * 1.5 - r) + 'px'; el.style.width = el.style.height = 2 * r + 'px'; el.style.opacity = 1 - p; el.firstChild.style.transform = `scale(${1 - .3 * cl(ds / .12) + .3 * cl((ds - .12) / .2)})`; } else el.style.display = 'none'; });
  return src;
}
function tag(t, sc) {
  const h = sc.hits;
  S.tl.forEach((L, i) => { const s = t - bt(h[i]), nx = i < 2 ? t - bt(h[i + 1]) : -1, d = ex(nx / .3); animLine(L, s, 0, s - .22); L.el.style.opacity = 1 - .72 * d; L.el.style.transform = `translateY(${-18 * d}px) scale(${1 - .03 * d})`; if (L.mk.style.display !== 'none') L.mk.style.transform = `scaleX(${ex((s - .12) / .3)})`; });
}
function notif(t, sc) {
  const h = sc.hits, a = t - bt(h[0]), r = t - bt(h[1]);
  const p = sp(a / .55); S.notif.style.top = '330px'; S.notif.style.visibility = a < 0 ? 'hidden' : 'visible';
  T3(S.notif, { y: -(1 - p) * 700 + 6 * Math.sin(t * 3), rz: (1 - p) * -4, s: 1 });
  const es = a - .3; T3(S.emo, { s: es < 0 ? 0 : sb(es) * 1.0, rz: es < 0 ? 0 : (1 - sb(es)) * -40 + Math.sin(es * 14) * 6 * Math.exp(-es * 5) });
  S.reply.style.visibility = r < 0 ? 'hidden' : 'visible'; const rp = sb(r);
  T3(S.reply, { y: (1 - rp) * 90, s: .3 + .7 * rp, rz: (1 - rp) * 6, o: cl(r / .06), bl: 6 * (1 - cl(r / .12)) });
  S.parts.forEach((pe, i) => { const k = i / 30, ang = -Math.PI * (.15 + .7 * ((i * 7 % 30) / 30)), v = 700 + (i % 5) * 220, tt = Math.max(0, r - .02); const px = 760 + Math.cos(ang) * v * tt * (i % 2 ? 1 : -1), py = 1000 + Math.sin(ang) * v * tt + 1800 * tt * tt; pe.style.left = px + 'px'; pe.style.top = py + 'px'; pe.style.opacity = r < 0 ? 0 : cl(1 - (tt - .7) / .4); pe.style.transform = `rotate(${tt * (300 + i * 40)}deg)`; });
}
function logo(t, sc) {
  const s0 = t - bt(sc.hits[0]), p = sp(s0 / .6);
  const ic = S.logoIcon, ir = ic.querySelector('.ir'), ip = ic.querySelector('.ip'), id = ic.querySelector('.id');
  T3(ic, { y: 6 * Math.sin(t * 2.4), s: 1 + pulse(s0 - .1, .06) });
  ir.style.transform = `scale(${s0 < 0 ? 0 : sb(s0 / 1)}) rotate(${(1 - sb(s0)) * -20}deg)`;
  ip.style.transform = `translateY(${(1 - sp(s0 - .08)) * 16}px)`; ip.style.opacity = cl((s0 - .06) / .1);
  id.style.transform = `translateY(${-(1 - sb(s0 - .16)) * 170}px)`; id.style.opacity = s0 > .12 ? 1 : 0;
  const gp = cl(s0 / 1.1), br = .5 + .5 * Math.sin(t * 2);
  T3(S.glow, { s: 1 + 1.6 * eo(gp), o: s0 < 0 ? 0 : (1 - gp) * .9 + (gp >= 1 ? .12 + .06 * br : .0) });
  S.glow.style.left = '240px'; S.glow.style.top = '420px';
  const s1 = s0 - bt(.5) + LEAD;
  S.logoLt.forEach((l, i) => { const si = s1 - i * .045; T3(l, { y: (1 - sp(si)) * 90, s: .9 + .1 * sp(si), o: cl(si / .07), bl: 10 * (1 - cl(si / .2)) }); });
  const sd = s1 - 8 * .045 - .1; T3(S.logoDot, { y: -(1 - sb(sd)) * 130, s: Math.max(.01, sb(sd)) * (1 + (sd > 0 ? .1 * Math.sin(t * 2.2) : 0)), o: sd < 0 ? 0 : 1 });
}
function wipe(t) {
  let on = false;
  for (const b of V.wipes || []) { const s = t - rb(b); if (s > -.16 && s < .24) { on = true; let x; if (s < 0) x = -1380 * (1 - eo((s + .16) / .16)); else x = 1380 * ei(s / .24); S.wipe.style.display = 'block'; S.wipe.style.transform = `translateX(${x}px) skewX(-9deg)`; } }
  if (!on) S.wipe.style.display = 'none';
}
async function renderFrame(t, variant) {
  if (!V || V.variant !== variant) V = { ...TL.variants[variant], variant };
  for (const k of ['intro', 'words', 'appScene', 'tag', 'notifS', 'logoS']) S[k].style.display = 'none';
  S.veil.style.display = 'none';
  let phone = false, srcT = null;
  for (const sc of V.scenes) {
    const a = rb(sc.at), z = rb(sc.at + sc.len); if (t < a - 1e-6 || t >= z - 1e-6) continue;
    switch (sc.id) {
      case 'chat': phone = true; chat(t, sc, a); break;
      case 'intro': show(S.intro, 1); intro(t, sc); break;
      case 'words': show(S.words, 1); words(t, sc); break;
      case 'app': phone = true; show(S.appScene, 1); srcT = app(t, sc); break;
      case 'tag': show(S.tag, 1); tag(t, sc); break;
      case 'notif': show(S.notifS, 1); notif(t, sc); break;
      case 'logo': show(S.logoS, 1); logo(t, sc); break;
    }
  }
  show(S.phone, phone); wipe(t);
  if (srcT !== null) await setApp(srcT);
  await document.fonts.ready; return true;
}
async function init() {
  [TL, BEATS, MARKS] = await Promise.all([fetch('/timeline.json').then(r => r.json()), fetch('/beats.json').then(r => r.json()), fetch('/footage/marks.json').then(r => r.json())]);
  B = BEATS.beat; build(); await document.fonts.ready; await Promise.all([...document.fonts].map(f => f.load().catch(() => 0))); window.__ready = true;
}
window.renderFrame = renderFrame; init();
