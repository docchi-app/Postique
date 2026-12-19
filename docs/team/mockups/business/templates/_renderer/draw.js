// Builds S from a job spec and draws it into #c.
window.draw = async (j) => {
  const k = j.kit === 'c1' ? KITS.k2 : KITS[j.kit];
  window.__auto = '';
  let look = j.look || 'paper';
  if (j.swatch === 'deep' && look !== 'bold') look = 'deep';
  const th = theme(k, look);
  // Round 2 colour option: kit swatches only (tint = the default ground, paper, stone, blush; deep is the Deep look)
  const SW = { tint: k.ground, paper: PAPER, stone: STONE, blush: { k1: 'oklch(0.905 0.040 15)', k2: 'oklch(0.905 0.032 255)', k3: 'oklch(0.915 0.042 105)' }[k.id] };
  if (look === 'paper' && j.swatch && SW[j.swatch]) { th.bg = th.ground = SW[j.swatch]; th.mat = `color-mix(in oklch, ${th.bg} 86%, ${k.acc})`; }
  const story = j.fmt === 'story' || !!j.status;
  const W = 1080, H = story ? 1920 : 1350;
  const set = j.photos || (PHOTOS[j.kit] || {})[j.tpl] || [];
  // ugly jobs use the kit's auto-fixed version (<slot>.fix.jpg: white balance, levels, lift, denoise; see prep2.py); hr = source >= 1600 px, allowed full bleed
  const ph = (i) => { const p = set[i % Math.max(1, set.length)] || { n: 'missing' }; return { src: P(j.ugly ? p.n + (j.raw ? '.ugly' : '.fix') : p.n), fx: p.fx, fy: p.fy, hr: !!p.hr && !j.ugly, auto: false }; };
  let copy = COPY[j.kit === 'c1' ? 'k2' : j.kit];
  if (j.copyPatch) { copy = JSON.parse(JSON.stringify(copy)); for (const key in j.copyPatch) Object.assign(copy[key], j.copyPatch[key]); }
  if (j.qaName) { copy = JSON.parse(JSON.stringify(copy)); const q = j.qaName; copy.newin.name = q; copy.reel.name = q; copy.ba.service = q; copy.restock.name = q; copy.restock.sub = q + ' वापस आ गया'; copy.offer.title = q + ' पर'; copy.fest.greet = q; }
  const S = { frame: j.frame, size: j.size, k, th, look, fmt: j.fmt || 'feed', W, H, slide: j.slide || 0, t: j.t, ugly: !!j.ugly, collab: j.kit === 'c1', ph, copy, target: j.target, beat: j.beat, bar: j.bar, drop: j.drop, forcePhase: j.forcePhase, forceWipe: j.forceWipe, forceCard: j.forceCard };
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
    while (el.scrollHeight > lines * lh() + size * 0.3 && size > min && guard--) { size -= 3; el.style.fontSize = size + 'px'; }
    if (fixedH) el.style.height = fixedH;
    if (el.scrollHeight > lines * lh() + size * 0.3) console.warn('FIT-FAIL', el.textContent);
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
  const tw = document.createTreeWalker(c, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    if (!n.textContent.trim()) continue;
    const el = n.parentElement; if (!vis(el)) continue;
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
  return { minFs: Math.round(minFs * 10) / 10, minAt, unsafe: bad, loud: louds, pass: minFs >= 25.9 && !bad.length && louds === 1, auto: window.__auto || '' };
}
