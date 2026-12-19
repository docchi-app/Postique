// Postique launch film: every frame is a pure function of t (seconds). No CSS transitions, no rAF, no real-time.
// Scene starts + hit times come from timeline.json (beats) x beats.json (seconds); app footage from footage/app.mp4 frames.
const FPS = 30, W = 1080, H = 1920;
const $ = (h, p) => { const d = document.createElement('div'); d.innerHTML = h; const e = d.firstElementChild; (p || stage).appendChild(e); return e; };
const stage = document.getElementById('stage');
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const eo = x => 1 - Math.pow(1 - cl(x), 4);
const ex = x => (x = cl(x)) >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
const bk = (x, o = 1.9) => { x = cl(x); const c3 = o + 1; return 1 + c3 * Math.pow(x - 1, 3) + o * Math.pow(x - 1, 2); };
const ei = x => cl(x) ** 3;
let TL, BEATS, MARKS, V, B;
const LEAD = .035;                             // visuals start ~1 frame ahead of the beat so the impact frame lands ON it
const rb = b => b * B;                         // beat -> seconds (exact grid, also in beats.json)
const bt = b => b * B - LEAD;                  // animation start of an element hit
const tr = (e, x, y, s = 1, o = 1, r = 0) => { e.style.transform = `translate(${x}px,${y}px) scale(${s}) rotate(${r}deg)`; e.style.opacity = o; };
const show = (el, on) => { el.style.display = on ? 'block' : 'none'; };
const ICON = (sz) => `<svg width="${sz}" height="${sz}" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#16140F"/><text x="29" y="47" text-anchor="middle" font-family="Instrument Serif" font-style="italic" font-size="44" fill="#F5F5F5">P</text><circle cx="47.5" cy="44.5" r="5" fill="#D7FF3D"/></svg>`;
const S = {};  // scene elements

function build() {
  // ---------- phone (shared by chat + app) ----------
  S.phone = $(`<div class="phone"><div class="screen"><div class="island"></div></div></div>`);
  const scr = S.phone.querySelector('.screen');
  // chat
  S.chat = $(`<div style="position:absolute;inset:0"><div class="hdr"><div class="av"></div><div class="nm">Friend</div><div class="st">online</div></div><div class="msgs"></div><div class="inbar">Message</div></div>`, scr);
  const msgs = S.chat.querySelector('.msgs');
  const M = [['me', 'kal Diwali sale hai 😩'], ['me', 'aur ek bhi post ready nahi'], ['fr', 'Postique try kar'], ['fr', 'mera 30 sec mein ban gaya']];
  S.bub = M.map(([w, tx], i) => { const s = $(`<div class="slot ${w}"><div class="bub">${tx}</div></div>`, msgs); if (i === 2) S.typing = $(`<div class="typing"><i></i><i></i><i></i></div>`, s); return s.firstElementChild; });
  // app
  S.app = $(`<div style="position:absolute;inset:0"><img id="appimg"></div>`, scr);
  S.appimg = S.app.querySelector('img');
  S.tapEls = [0, 1, 2, 3, 4, 5].map(() => $(`<div class="tap" style="display:none"></div>`, S.app));
  // ---------- scene: intro ----------
  S.intro = $(`<div class="scene"></div>`);
  S.introWord = $(`<div class="big" style="top:640px;font-size:92px;font-weight:500;letter-spacing:-.04em;color:rgba(22,20,15,.5)">Introducing</div>`, S.intro);
  S.introIcon = $(`<div class="abs" style="left:420px;top:790px;width:240px;height:240px">${ICON(240)}</div>`, S.intro);
  S.introMark = $(`<div class="big serif" style="top:1090px;font-size:250px;letter-spacing:-.025em">Postique<span class="dot"></span></div>`, S.intro);
  // ---------- scene: words ----------
  S.words = $(`<div class="scene"></div>`);
  S.wl = [0, 1].map(() => { const m = $(`<div class="mask" style="font-size:176px"><span></span></div>`, S.words); return { m, s: m.firstElementChild }; });
  // ---------- scene: app captions ----------
  S.appScene = $(`<div class="scene"></div>`);
  S.cap = $(`<div class="cap"></div>`, S.appScene);
  // ---------- scene: tag ----------
  S.tag = $(`<div class="scene"></div>`);
  S.tl = ['Your shop.', 'Your posts.', 'In seconds.'].map((tx, i) => { const m = $(`<div class="mask" style="font-size:184px;top:${600 + i * 250}px"><span>${i === 2 ? '<i class="mark"></i>' : ''}${tx}</span></div>`, S.tag); return { m, s: m.firstElementChild, mk: m.querySelector('.mark') }; });
  // ---------- scene: notif ----------
  S.notifS = $(`<div class="scene"></div>`);
  S.notif = $(`<div class="notif"><div class="ic">${ICON(104)}</div><div class="t">Postique</div><div class="n">now</div><div class="b">Your post got 12 new orders 🎉</div></div>`, S.notifS);
  S.reply = $(`<div class="reply" style="left:240px;top:880px">LET'S GOOO</div>`, S.notifS);
  S.parts = Array.from({ length: 16 }, (_, i) => $(`<div class="p" style="width:${i % 3 ? 22 : 34}px;height:${i % 3 ? 22 : 34}px;background:${i % 2 ? '#D7FF3D' : '#16140F'}"></div>`, S.notifS));
  // ---------- scene: logo ----------
  S.logoS = $(`<div class="scene"></div>`);
  S.ring = $(`<div class="p" style="left:540px;top:800px;border:10px solid #D7FF3D;width:100px;height:100px;margin:-50px 0 0 -50px"></div>`, S.logoS);
  S.logoIcon = $(`<div class="abs" style="left:410px;top:680px;width:260px;height:260px">${ICON(260)}</div>`, S.logoS);
  S.logoMark = $(`<div class="mask" style="top:1010px;font-size:270px"><span class="serif" style="letter-spacing:-.025em;font-weight:400">Postique<span class="dot"></span></span></div>`, S.logoS);
}

// ---- footage ----
const APP_FPS = 30;
async function setApp(src) { const n = Math.max(1, Math.min(Math.round(src * APP_FPS) + 1, 9999)); const u = `/frames/f_${String(n).padStart(5, '0')}.jpg`; if (S.appimg.getAttribute('src') !== u) { S.appimg.src = u; try { await S.appimg.decode(); } catch (e) { } } }

// ---- scenes ----
function chat(t, sc, T0) {
  const e = t - T0, ins = eo(e / .45);
  tr(S.phone, 0, (1 - ins) * 140, .94 + .06 * ins, 1);
  const out = cl((t - bt(sc.at + sc.len - .5)) / bt(.5));  // exit in last half beat
  if (out > 0) tr(S.phone, 0, -out * 40, 1 - .25 * ei(out), 1 - ei(out));
  show(S.chat, 1); show(S.app, 0);
  S.bub.forEach((b, i) => { const s = t - bt(sc.msgs[i]); const p = bk(s / .32, 1.7); tr(b, 0, (1 - eo(s / .3)) * 34, .55 + .45 * p, cl(s / .14)); b.style.visibility = s < 0 ? 'hidden' : 'visible'; });
  const [a, z] = sc.typing[0], ts = t - bt(a), tOn = t >= bt(a) && t < bt(z);
  S.typing.style.display = tOn ? 'flex' : 'none';
  if (tOn) { tr(S.typing, 0, 0, .6 + .4 * bk(ts / .25), cl(ts / .12)); [...S.typing.children].forEach((d, k) => { d.style.transform = `translateY(${-9 * Math.max(0, Math.sin(t * 9 - k * 1.1))}px)`; }); }
}
function intro(t, sc) {
  const h = sc.hits, s0 = t - bt(h[0]), s1 = t - bt(h[1]), s2 = t - bt(h[2]);
  tr(S.introWord, 0, (1 - ex(s0 / .4)) * 50, 1, cl(s0 / .16));
  tr(S.introIcon, 0, 0, s1 < 0 ? 0 : .3 + .7 * bk(s1 / .45, 2.4), cl(s1 / .1), (1 - bk(s1 / .5, 1.2)) * -12);
  S.introMark.style.opacity = cl(s2 / .14); tr(S.introMark, 0, (1 - ex(s2 / .45)) * 90, 1, cl(s2 / .14));
  // exit: introWord dims when the mark lands
  S.introWord.style.opacity = cl(s0 / .16) * (1 - .45 * cl(s2 / .3));
}
function words(t, sc) {
  const h = sc.hits, P = [['Posts that', 'look like'], ['a big brand', 'made them']];
  const grp = t < bt(h[2]) ? 0 : 1, a = grp ? h[2] : h[0], bb = grp ? h[3] : h[1];
  const lines = P[grp];
  S.wl.forEach((L, i) => {
    const ts = t - bt(i ? bb : a), y = 700 + i * 200 + (grp ? 0 : 0);
    L.s.textContent = lines[i]; L.m.style.top = y + 'px';
    L.s.style.visibility = ts < 0 ? 'hidden' : 'visible';
    L.s.style.transform = `translateY(${(1 - ex(ts / .42)) * 118}%)`;
    // fit
    L.s.style.fontSize = '1em'; const w = L.s.offsetWidth; if (w > 900) L.s.style.fontSize = (900 / w) + 'em';
    if (grp === 1 && i === 0) { /* marker on "big brand" */ }
  });
  // marker wipe behind line 1 of group 2 ("a big brand")
  let mk = S.wmk; if (!mk) { mk = S.wmk = document.createElement('i'); mk.className = 'mark'; }
  const L0 = S.wl[0].s; if (grp === 1) { if (mk.parentNode !== L0) { L0.prepend(mk); } const ts = t - bt(h[2]); mk.style.transform = `scaleX(${ex((ts - .12) / .32)})`; mk.style.display = 'block'; } else mk.style.display = 'none';
  if (grp === 1 && S.wl[0].s.firstChild !== mk) L0.prepend(mk);
}
function app(t, sc, T0) {
  const cuts = sc.cuts, end = sc.at + sc.len, nb = cuts.length;
  show(S.chat, 0); show(S.app, 1);
  let ci = 0; for (let i = 0; i < nb; i++) if (t >= rb(cuts[i]) - 1e-6) ci = i;
  const c0 = cuts[ci], c1 = ci + 1 < nb ? cuts[ci + 1] : end, ts = t - bt(c0);
  // source alignment: event lands on beat offset
  const M = MARKS, len = c1 - c0;
  const A = [['card_tap', sc.align[0]], ['photo_add', sc.align[1]], ['look_warm', sc.align[2]], ['preview', sc.align[3]]][ci];
  const src = M[A[0]].t + (t - rb(c0 + A[1]));
  tr(S.phone, 0, 0, 1 + .03 * Math.exp(-ts / .12), 1);
  S.cap.textContent = ['Pick a template.', 'Add your photos.', 'Choose a look.', 'Post it.'][ci];
  S.cap.style.transform = `translateY(${(1 - ex(ts / .35)) * 40}px)`; S.cap.style.opacity = cl(ts / .12);
  // taps
  const names = ['card_tap', 'look_tab', 'look_warm', 'look_vivid', 'preview', 'photo_add'];
  names.forEach((n, i) => { const m = M[n], el = S.tapEls[i]; const ds = m ? src - m.t : 9; if (m && m.x !== undefined && ds > -.04 && ds < .5 && (n !== 'look_tab' || true)) { const p = cl(ds / .5); el.style.display = 'block'; const r = 22 + 40 * eo(p); el.style.left = (m.x * 1.5 - r) + 'px'; el.style.top = (m.y * 1.5 - r) + 'px'; el.style.width = el.style.height = 2 * r + 'px'; el.style.opacity = (1 - p) * (ds < 0 ? 0 : 1); } else el.style.display = 'none'; });
  return src;
}
function tag(t, sc) {
  const h = sc.hits;
  S.tl.forEach((L, i) => { const ts = t - bt(h[i]); L.s.style.visibility = ts < 0 ? 'hidden' : 'visible'; L.s.style.transform = `translateY(${(1 - ex(ts / .42)) * 118}%)`; const nx = i < 2 ? t - bt(h[i + 1]) : -1; L.m.style.opacity = i < 2 ? 1 - .72 * ex(nx / .3) : 1; const fit = 900 / Math.max(900, L.s.offsetWidth); if (L.mk) L.mk.style.transform = `scaleX(${ex((ts - .14) / .34)})`; L.s.style.fontSize = fit < 1 ? fit + 'em' : '1em'; });
}
function notif(t, sc) {
  const h = sc.hits, a = t - bt(h[0]), r = t - bt(h[1]);
  S.notif.style.top = '330px'; tr(S.notif, 0, -(1 - bk(a / .5, 1.3)) * 620, 1, 1); S.notif.style.visibility = a < 0 ? 'hidden' : 'visible';
  S.reply.style.visibility = r < 0 ? 'hidden' : 'visible'; tr(S.reply, 0, (1 - eo(r / .3)) * 60, .5 + .5 * bk(r / .4, 2.2), cl(r / .1));
  S.parts.forEach((p, i) => { const ang = i / 16 * Math.PI * 2 + .3, d = 140 + (i % 4) * 70 + 260 * eo(r / .8), o = r < 0 ? 0 : cl(1 - (r - .1) / .8); p.style.left = (700 + Math.cos(ang) * d) + 'px'; p.style.top = (1010 + Math.sin(ang) * d * .8) + 'px'; p.style.opacity = o * (r < 0 ? 0 : 1); p.style.transform = `scale(${.4 + .6 * (1 - cl(r / .9))})`; });
}
function logo(t, sc) {
  const s0 = t - bt(sc.hits[0]), s1 = s0 - bt(.5);
  tr(S.logoIcon, 0, 0, s0 < 0 ? 0 : .55 + .45 * bk(s0 / .5, 2.6), cl(s0 / .08));
  const rp = cl(s0 / 1.0); S.ring.style.opacity = s0 < 0 ? 0 : (1 - rp) * .9; S.ring.style.width = S.ring.style.height = (100 + 1300 * eo(rp)) + 'px'; S.ring.style.margin = `${-(100 + 1300 * eo(rp)) / 2}px 0 0 ${-(100 + 1300 * eo(rp)) / 2}px`; S.ring.style.borderWidth = (14 * (1 - rp) + 2) + 'px';
  const sp = S.logoMark.firstElementChild; sp.style.visibility = s1 < 0 ? 'hidden' : 'visible'; sp.style.transform = `translateY(${(1 - ex(s1 / .5)) * 118}%)`;
  const d = sp.querySelector('.dot'); const br = 1 + .12 * Math.sin(t * 2.2) ; d.style.transform = `scale(${s1 < 0 ? 1 : br})`;
}

// ---- driver ----
async function renderFrame(t, variant) {
  if (!V || V.variant !== variant) { V = { ...TL.variants[variant], variant }; }
  for (const k of ['intro', 'words', 'appScene', 'tag', 'notifS', 'logoS']) S[k].style.display = 'none';
  let phone = false, srcT = null;
  for (const sc of V.scenes) {
    const a = rb(sc.at), z = rb(sc.at + sc.len); if (t < a - 1e-6 || t >= z - 1e-6) continue;
    switch (sc.id) {
      case 'chat': phone = true; chat(t, sc, a); break;
      case 'intro': show(S.intro, 1); intro(t, sc); break;
      case 'words': show(S.words, 1); words(t, sc); break;
      case 'app': phone = true; show(S.appScene, 1); srcT = app(t, sc, a); break;
      case 'tag': show(S.tag, 1); tag(t, sc); break;
      case 'notif': show(S.notifS, 1); notif(t, sc); break;
      case 'logo': show(S.logoS, 1); logo(t, sc); break;
    }
  }
  S.words.style.display = S.words.style.display; show(S.phone, phone);
  if (V.scenes.find(s => s.id === 'words' && t >= rb(s.at) && t < rb(s.at + s.len))) S.words.style.display = 'block'; else S.words.style.display = 'none';
  if (srcT !== null) await setApp(srcT);
  await document.fonts.ready;
  return true;
}
async function init() {
  [TL, BEATS, MARKS] = await Promise.all([fetch('/timeline.json').then(r => r.json()), fetch('/beats.json').then(r => r.json()), fetch('/footage/marks.json').then(r => r.json())]);
  B = BEATS.beat; build(); await document.fonts.ready; await Promise.all([...document.fonts].map(f => f.load().catch(() => 0)));
  window.__ready = true;
}
window.renderFrame = renderFrame; init();
