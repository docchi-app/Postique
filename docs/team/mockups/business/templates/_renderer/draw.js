// Builds S from a job spec and draws it into #c.
window.draw = async (j) => {
  const k = j.kit === 'c1' ? KITS.k2 : KITS[j.kit];
  window.__auto = ''; window.__fitfail = [];
  let look = j.look || 'paper';
  if (j.swatch === 'deep' && look !== 'bold') look = 'deep';
  const th = theme(k, look);
  if (look === 'deep' && k.id === 'k2') { th.bg = th.ground = 'oklch(0.25 0.012 60)'; th.mat = 'oklch(0.32 0.014 60)'; }
  // Round 2 colour option: kit swatches only (tint = the default ground, paper, stone, blush; deep is the Deep look)
  // fix pass (DA r2 SHOULD 3): 3 swatches + Bold that look different at a glance: tint (the light default), mid (a real brand
  // colour, L 0.86), deep (a dark ground; K2's indigo Bold is already dark, so its deep is a warm charcoal). Paper/stone/blush were near-duplicates.
  const SW = { tint: k.ground, mid: { k1: 'oklch(0.86 0.065 12)', k2: 'oklch(0.86 0.050 262)', k3: 'oklch(0.87 0.065 108)' }[k.id] };
  if (look === 'paper' && j.swatch && SW[j.swatch]) { th.bg = th.ground = SW[j.swatch]; th.mat = `color-mix(in oklch, ${th.bg} 86%, ${k.acc})`; }
  const story = j.fmt === 'story' || !!j.status;
  const W = 1080, H = story ? 1920 : 1350;
  const set = j.photos || (PHOTOS[j.kit] || {})[j.tpl] || [];
  // ugly jobs use the kit's auto-fixed version (<slot>.fix.jpg: white balance, levels, lift, denoise; see prep2.py); hr = source >= 1600 px, allowed full bleed
  const ph = (i) => { const p = set[i % Math.max(1, set.length)] || { n: 'missing' }; return { src: P(j.ugly ? p.n + (j.raw ? '.ugly' : '.fix') : p.n), fx: p.fx, fy: p.fy, hr: !!p.hr && !j.ugly, auto: false }; };
  let copy = COPY[j.kit === 'c1' ? 'k2' : j.kit];
  if (j.copyPatch) { copy = JSON.parse(JSON.stringify(copy)); for (const key in j.copyPatch) Object.assign(copy[key], j.copyPatch[key]); }
  if (j.qaName) { copy = JSON.parse(JSON.stringify(copy)); const q = j.qaName; copy.newin.name = q; copy.reel.name = q; copy.ba.service = q; copy.restock.name = q; copy.restock.sub = q + ' वापस आ गया'; copy.offer.title = q + ' पर'; copy.fest.greet = q; }
  // Fix pass (DA r2 MUST 6): one long product name in every product-name slot (newin, reel, restock, ba, prices row 1, offer title, festival order line)
  if (j.longName) { copy = JSON.parse(JSON.stringify(copy)); const q = j.longName, hiK = (j.kit === 'k3'); copy.newin.name = q; copy.reel.name = q; copy.restock.name = q; copy.ba.service = q;
    copy.prices.sections[0][1][0][0] = q; copy.offer.title = hiK ? q + ' पर' : 'on ' + q; copy.fest.order = hiK ? q + ', बुकिंग 28 तक' : q + ', orders till 23 Dec'; }
  const S = { frame: j.frame, size: j.size, k, th, look, fmt: j.fmt || 'feed', W, H, slide: j.slide || 0, t: j.t, ugly: !!j.ugly, collab: j.kit === 'c1', dealKind: j.dealKind, ph, copy, target: j.target, beat: j.beat, bar: j.bar, drop: j.drop, forcePhase: j.forcePhase, forceWipe: j.forceWipe, forceCard: j.forceCard };
  let html;
  if (j.status && TPL[j.tpl + 'S']) {
    html = TPL[j.tpl + 'S']({ ...S, fmt: 'story', W: 1080, H: 1920, t: j.t ?? 99, cta: j.cta });
  } else if (j.status) {
    const inner = TPL[j.tpl]({ ...S, fmt: 'feed', W: 1080, H: 1350, slide: 0, t: 99 });
    const cta = j.cta || (k.hi ? `व्हाट्सऐप करें &nbsp;<span class="num">${k.wa}</span>` : `${j.tpl === 'fest' || j.tpl === 'newin' ? 'Order' : 'Order'} on WhatsApp &nbsp;<span class="num" style="font-weight:500">${k.wa}</span>`);
    html = TPL.status({ ...S, W: 1080, H: 1920, t: j.t ?? 6 }, inner, cta);
  } else html = TPL[j.tpl](S);
  const c = document.getElementById('c');
  c.style.width = W + 'px'; c.style.height = H + 'px';
  c.innerHTML = html;
  await document.fonts.ready;
  // fit text: shrink until within data-fit lines
  c.querySelectorAll('[data-fit]').forEach((el) => {
    const lines = +el.dataset.fit, min = +(el.dataset.min || 40);
    let size = parseFloat(getComputedStyle(el).fontSize);
    const lh = () => parseFloat(getComputedStyle(el).lineHeight) || size * 1.1;
    const fixedH = el.style.height;
    if (fixedH) el.style.height = 'auto';
    let guard = 60;
    const maxH = +(el.dataset.fith || 0); // fix pass: optional height budget, so a third line only comes with a smaller size
    const over = () => el.scrollHeight > lines * lh() + size * 0.3 || (maxH && el.scrollHeight > maxH);
    while (over() && size > min && guard--) { size -= 3; el.style.fontSize = size + 'px'; }
    if (fixedH) el.style.height = fixedH;
    if (over()) { console.warn('FIT-FAIL', el.textContent); window.__fitfail.push(el.textContent.trim().slice(0, 30)); }
    el.dataset.fitSize = size;
  });
  // ring text: scale the font so the label fills the circle; never stretch letter spacing (it breaks the shirorekha)
  c.querySelectorAll('text[data-ringfit]').forEach((tx) => {
    const target = +tx.dataset.ringfit, fs = +tx.getAttribute('font-size');
    const svg = tx.ownerSVGElement, NS = 'http://www.w3.org/2000/svg';
    const lp = document.createElementNS(NS, 'path'); lp.setAttribute('id', 'measure-line'); lp.setAttribute('d', 'M0,-999 h100000'); svg.querySelector('defs').appendChild(lp);
    const m = tx.cloneNode(true); m.querySelector('textPath').setAttribute('href', '#measure-line'); svg.appendChild(m);
    const len = m.getComputedTextLength(); m.remove(); lp.remove();
    if (len <= 0) return;
    if (tx.dataset.hi) { tx.setAttribute('font-size', Math.max(26, Math.min(fs * 1.25, fs * target / len)).toFixed(2)); }
    else { const tp = tx.querySelector('textPath'); tp.setAttribute('textLength', target.toFixed(1)); tp.setAttribute('lengthAdjust', 'spacing'); }
  });
  if (!j.fast) await Promise.all([...c.querySelectorAll('img')].map((i) => i.decode().catch(() => console.warn('IMG-FAIL', i.src))));
  return { W, H, rep: check(c, W, H, j, story) };
};

// Round 2 rule check, run on every render: 26 px floor, text inside the safe zone, exactly one loud thing.
function check(c, W, H, j, story) {
  const cr = c.getBoundingClientRect();
  const reel = j.target === 'reel';
  const safe = story ? { x0: 66, x1: 1014, y0: reel ? 230 : 250, y1: reel ? 1482 : 1670 } : { x0: 66, x1: 1014, y0: 56, y1: 1294 };
  const vis = (el) => { let o = 1; for (let e = el; e && e !== c; e = e.parentElement) o *= +getComputedStyle(e).opacity; return o > 0.05; };
  let minFs = 999, minAt = '', bad = [];
  // a text fully under an opaque cover (the Offer end card while it is up) is hidden: skip it in every test
  const covers = [...c.querySelectorAll('[data-cover]')].filter(vis).map((e) => e.getBoundingClientRect());
  window.__hidden = (el) => { if (!covers.length) return false; const r = el.getBoundingClientRect(); return covers.some((q) => !el.closest('[data-cover]') && r.left >= q.left - 1 && r.right <= q.right + 1 && r.top >= q.top - 1 && r.bottom <= q.bottom + 1 && [...c.querySelectorAll('[data-cover]')].some((cv) => cv.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING)); };
  const tw = document.createTreeWalker(c, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    if (!n.textContent.trim()) continue;
    const el = n.parentElement; if (!vis(el) || window.__hidden(el)) continue;
    const svgT = el.closest('text');
    const fs = svgT ? +svgT.getAttribute('font-size') : parseFloat(getComputedStyle(el).fontSize);
    if (fs < minFs) { minFs = fs; minAt = n.textContent.trim().slice(0, 30); }
    let r;
    if (svgT) r = svgT.getBoundingClientRect(); else { const rg = document.createRange(); rg.selectNodeContents(n); r = rg.getBoundingClientRect(); }
    const x0 = r.left - cr.left, x1 = r.right - cr.left, y0 = r.top - cr.top, y1 = r.bottom - cr.top;
    if (r.width === 0) continue;
    let out = x0 < safe.x0 - 2 || x1 > safe.x1 + 2 || y0 < safe.y0 - 2 || y1 > safe.y1 + 2;
    if (reel && y1 > 730 && x1 > 906 + 2) out = true;
    if (out) bad.push(n.textContent.trim().slice(0, 24) + ` [${x0 | 0},${y0 | 0},${x1 | 0},${y1 | 0}]`);
  }
  const louds = [...c.querySelectorAll('[data-loud]')].filter(vis).length;
  const { overlap, onPhoto } = collide(c, cr, vis);
  const fit = window.__fitfail || [];
  // brand-deal label (DA r2 MUST 5): cap height >= 40 px, opaque, >= 24 px clear of every photo
  const disc = [];
  c.querySelectorAll('[data-disclosure]').forEach((d) => {
    const n = d.querySelector('.lab').firstChild, ib = inkBoxes(n, cr)[0], capH = ib ? ib.y1 - ib.y0 : 0;
    if (capH < 39.5) disc.push('cap ' + capH.toFixed(1));
    if (bgAlpha(getComputedStyle(d).backgroundColor) < 1) disc.push('not opaque');
    const r = d.getBoundingClientRect();
    c.querySelectorAll('.ph').forEach((p) => { const q = p.getBoundingClientRect(); if (getComputedStyle(p).opacity < 0.5 || /blur/.test(getComputedStyle(p.querySelector('img') || p).filter)) return;
      const gx = Math.max(q.left - r.right, r.left - q.right), gy = Math.max(q.top - r.bottom, r.top - q.bottom); if (Math.max(gx, gy) < 23.5) disc.push('gap ' + Math.round(Math.max(gx, gy))); });
  });
  return { minFs: Math.round(minFs * 10) / 10, minAt, unsafe: bad, loud: louds, overlap, onPhoto, fit, disc,
    pass: minFs >= 25.9 && !bad.length && louds === 1 && !overlap.length && !onPhoto.length && !fit.length && !disc.length, auto: window.__auto || '' };
}
// Fix pass (D-A4): text-on-text and text-on-photo collision test. Each text node gets its INK box (canvas measureText of the
// exact string in its own font: actual ascent/descent, not the line box), per rendered line. Two ink boxes from different text
// nodes may not overlap by more than 3 px both ways. A text may not sit on a photo unless it is on its own opaque pill/card
// (an ancestor with a background at >= 60% alpha) or marked data-onphoto (it has a designed shade under it).
const _mc = document.createElement('canvas').getContext('2d');
function inkBoxes(n, cr) {
  const el = n.parentElement, cs = getComputedStyle(el);
  let t = n.textContent.replace(/\s+/g, ' ').trim(); if (!t) return [];
  if (cs.textTransform === 'uppercase') t = t.toUpperCase();
  _mc.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const m = _mc.measureText(t), fa = m.fontBoundingBoxAscent, fd = m.fontBoundingBoxDescent;
  const rg = document.createRange(); rg.selectNodeContents(n);
  return [...rg.getClientRects()].filter((r) => r.width > 1).map((r) => {
    const k = r.height / (fa + fd), base = r.top + fa * k;
    return { x0: r.left - cr.left, x1: r.right - cr.left, y0: base - m.actualBoundingBoxAscent * k - cr.top, y1: base + m.actualBoundingBoxDescent * k - cr.top };
  });
}
function bgAlpha(col) {
  if (!col || col === 'transparent') return 0;
  const m = col.match(/^rgba?\(([^)]+)\)/); if (m) { const v = m[1].split(/[ ,\/]+/).filter(Boolean); return v.length > 3 ? parseFloat(v[3]) : 1; }
  const a = col.match(/\/\s*([\d.]+)(%?)\s*\)\s*$/); return a ? parseFloat(a[1]) / (a[2] ? 100 : 1) : 1; // oklch(... / a), color-mix(...)
}
function protectedText(el, c) {
  for (let e = el; e && e !== c; e = e.parentElement) {
    if (e.hasAttribute('data-onphoto')) return true;
    if (bgAlpha(getComputedStyle(e).backgroundColor) >= 0.6) return true;
  }
  return false;
}
function shapeTest(ph, cr) {
  const r = ph.getBoundingClientRect(), cs = getComputedStyle(ph);
  const R = { x0: r.left - cr.left, y0: r.top - cr.top, x1: r.right - cr.left, y1: r.bottom - cr.top };
  const cp = cs.clipPath, br = cs.borderTopLeftRadius;
  // undo any rotation on the ancestors: the AABB centre is the rotated box's centre, so test in the unrotated local box
  let ang = 0, scl = 1; for (let e = ph; e && e.id !== 'c'; e = e.parentElement) { const t = getComputedStyle(e).transform; if (t && t !== 'none') { const m = new DOMMatrix(t); ang += Math.atan2(m.b, m.a); scl *= Math.hypot(m.a, m.b); } }
  if (Math.abs(ang) > 0.001) {
    const cx = (R.x0 + R.x1) / 2, cy = (R.y0 + R.y1) / 2, w = ph.offsetWidth * scl, h = ph.offsetHeight * scl, co = Math.cos(-ang), si = Math.sin(-ang);
    const L0 = { x0: cx - w / 2, y0: cy - h / 2, x1: cx + w / 2, y1: cy + h / 2 }, Rr = R;
    const loc = (x, y) => [cx + co * (x - cx) - si * (y - cy), cy + si * (x - cx) + co * (y - cy)];
    const inner = shapeTestLocal(ph, L0, cp, br);
    return { R: Rr, inside: (x, y) => { const [lx, ly] = loc(x, y); return inner(lx, ly); } };
  }
  return { R, inside: shapeTestLocal(ph, R, cp, br) };
}
function shapeTestLocal(ph, R, cp, br) {
  let inside = (x, y) => x >= R.x0 && x <= R.x1 && y >= R.y0 && y <= R.y1;
  const mp = cp && cp.match(/path\(["'](.+)["']\)/);
  if (mp) { const P2 = new Path2D(mp[1]), sx = (R.x1 - R.x0) / ph.offsetWidth, sy = (R.y1 - R.y0) / ph.offsetHeight; inside = (x, y) => _mc.isPointInPath(P2, (x - R.x0) / sx, (y - R.y0) / sy); }
  else if (br && (br.includes('%') ? parseFloat(br) >= 49 : parseFloat(br) >= ph.offsetWidth * 0.49)) { const cx = (R.x0 + R.x1) / 2, cy = (R.y0 + R.y1) / 2, rx = (R.x1 - R.x0) / 2, ry = (R.y1 - R.y0) / 2; inside = (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1; }
  return inside;
}
function collide(c, cr, vis) {
  const T = [], tw = document.createTreeWalker(c, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    const el = n.parentElement; if (!n.textContent.trim() || el.closest('svg') || !vis(el) || window.__hidden(el)) continue;
    inkBoxes(n, cr).forEach((b) => T.push({ b, el, s: n.textContent.trim().slice(0, 22) }));
  }
  const overlap = [], onPhoto = [], seen = new Set();
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
    const a = T[i].b, b = T[j].b; if (T[i].el === T[j].el && T[i].s === T[j].s) continue;
    const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
    if (ox > 3 && oy > 3) { const key = T[i].s + '|' + T[j].s; if (!seen.has(key)) { seen.add(key); overlap.push(`${T[i].s} x ${T[j].s}`); } }
  }
  const opq = (e) => { let o = 1; for (let x = e; x && x !== c; x = x.parentElement) o *= +getComputedStyle(x).opacity; return o; };
  const PH = [...c.querySelectorAll('.ph')].filter((p) => opq(p) >= 0.5 && !/blur/.test(getComputedStyle(p.querySelector('img') || p).filter)).map((p) => shapeTest(p, cr));
  for (const t of T) {
    if (protectedText(t.el, c)) continue;
    const a = t.b;
    for (const P of PH) {
      const x0 = Math.max(a.x0, P.R.x0), x1 = Math.min(a.x1, P.R.x1), y0 = Math.max(a.y0, P.R.y0), y1 = Math.min(a.y1, P.R.y1);
      if (x1 - x0 < 3 || y1 - y0 < 3) continue;
      let hit = 0; for (let ix = 0; ix < 9; ix++) for (let iy = 0; iy < 5; iy++) if (P.inside(x0 + (x1 - x0) * (ix + .5) / 9, y0 + (y1 - y0) * (iy + .5) / 5)) hit++;
      if (hit >= 2) { onPhoto.push(t.s); break; }
    }
  }
  // text covered by a later opaque box (a pill or card painted on top of it)
  const OB = [...c.querySelectorAll('*')].filter((e) => e.id !== 'c' && bgAlpha(getComputedStyle(e).backgroundColor) >= 0.6 && opq(e) >= 0.5);
  for (const t of T) for (const e of OB) {
    if (e.contains(t.el) || !(e.compareDocumentPosition(t.el) & Node.DOCUMENT_POSITION_PRECEDING)) continue;
    const r = e.getBoundingClientRect(), x0 = Math.max(t.b.x0, r.left - cr.left), x1 = Math.min(t.b.x1, r.right - cr.left), y0 = Math.max(t.b.y0, r.top - cr.top), y1 = Math.min(t.b.y1, r.bottom - cr.top);
    if (x1 - x0 > 3 && y1 - y0 > 3) { const key = 'covered: ' + t.s; if (!seen.has(key)) { seen.add(key); overlap.push(key); } }
  }
  return { overlap, onPhoto: [...new Set(onPhoto)] };
}
