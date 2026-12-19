// Builds S from a job spec and draws it into #c.
window.draw = async (j) => {
  const k = j.kit === 'c1' ? KITS.k2 : KITS[j.kit];
  const look = j.look || 'paper';
  const th = theme(k, look);
  const story = j.fmt === 'story' || !!j.status;
  const W = 1080, H = story ? 1920 : 1350;
  const set = j.photos || (PHOTOS[j.kit] || {})[j.tpl] || [];
  // ugly jobs use the kit's auto-fixed version (<slot>.fix.jpg: white balance, levels, lift, denoise; see prep2.py); hr = source >= 1600 px, allowed full bleed
  const ph = (i) => { const p = set[i % Math.max(1, set.length)] || { n: 'missing' }; return { src: P(j.ugly ? p.n + (j.raw ? '.ugly' : '.fix') : p.n), fx: p.fx, fy: p.fy, hr: !!p.hr && !j.ugly, auto: false }; };
  let copy = COPY[j.kit === 'c1' ? 'k2' : j.kit];
  if (j.copyPatch) { copy = JSON.parse(JSON.stringify(copy)); for (const key in j.copyPatch) Object.assign(copy[key], j.copyPatch[key]); }
  if (j.qaName) { copy = JSON.parse(JSON.stringify(copy)); const q = j.qaName; copy.newin.name = q; copy.reel.name = q; copy.ba.service = q; copy.restock.name = q; copy.restock.sub = q + ' वापस आ गया'; copy.offer.title = q + ' पर'; copy.fest.greet = q; }
  const S = { k, th, look, fmt: j.fmt || 'feed', W, H, slide: j.slide || 0, t: j.t, ugly: !!j.ugly, collab: j.kit === 'c1', ph, copy, target: j.target, beat: j.beat, bar: j.bar, drop: j.drop, forcePhase: j.forcePhase, forceWipe: j.forceWipe, forceCard: j.forceCard };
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
  await Promise.all([...c.querySelectorAll('img')].map((i) => i.decode().catch(() => console.warn('IMG-FAIL', i.src))));
  return { W, H };
};
