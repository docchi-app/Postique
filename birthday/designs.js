// Eight birthday designs, plain Canvas 2D. draw(ctx, W, H, { photos, text, accent, lang, slide })
//   photos: [{ img, fx, fy }]  fx/fy = focus point 0..1 of the picture (default .5/.35: a face high in the middle)
//   text:   strings by field key   accent: 0 or 1 (index into `accents`)   lang: 'en' | 'hi'
// Fonts beyond index.html, all already in the app's type styles: Yatra One, Playfair Display, Khand, Martel, Kalam.

/* ---------- shared helpers ---------- */
const isHi = (s) => /[\u0900-\u097F]/.test(s);
const FONTS = {
  wide: ['900', 'Unbounded', '700', 'Khand'],
  tall: ['400', 'Anton', '700', 'Khand'],
  news: ['900', '"Playfair Display"', '900', 'Martel'],
  body: ['400', '"Playfair Display"', '400', 'Martel'],
  soft: ['400', '"Instrument Serif"', '700', 'Martel'],
  softi: ['italic 400', '"Instrument Serif"', '400', 'Martel'],
  hand: ['700', 'Caveat', '400', 'Kalam'],
  sans: ['600', '"Inter Tight"', '600', '"Anek Devanagari"'],
  black: ['900', '"Inter Tight"', '700', '"Anek Devanagari"'],
  mono: ['700', '"Space Mono"', '600', '"Anek Devanagari"'],
  paint: ['400', '"Yatra One"', '400', '"Yatra One"'],
  bill: ['600', 'Khand', '600', 'Khand'],
};
const font = (k, size, s = '') => {
  const [w, fam, hw, hfam] = FONTS[k];
  return isHi(s) ? `${hw} ${size}px ${hfam}, ${fam}, "Anek Devanagari", sans-serif` : `${w} ${size}px ${fam}, "Anek Devanagari", sans-serif`;
};
const rng = (seed) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const layer = (W, H) => {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  return c;
};
const upper = (s) => (isHi(s) ? s : s.toUpperCase());
const clean = (v) => String(v ?? '').trim();
const ageOf = (t) => (clean(t.age).match(/\d{1,2}/) || [''])[0].replace(/^0+/, '');

const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = '. . twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const words = (a) => (a < 20 ? ONES[a] : TENS[Math.floor(a / 10)] + (a % 10 ? '-' + ONES[a % 10] : ''));
const nth = (a) => a + (a % 100 > 10 && a % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][a % 10] || 'th');
const HI_NTH = ['', 'पहला', 'दूसरा', 'तीसरा', 'चौथा', 'पाँचवाँ', 'छठा'];
const HI_NTH_OBL = ['', 'पहले', 'दूसरे', 'तीसरे', 'चौथे', 'पाँचवें', 'छठे'];
const hiNth = (a) => HI_NTH[a] || a + 'वाँ';
const hiNthObl = (a) => HI_NTH_OBL[a] || a + 'वें';

const LIFT = new WeakMap();
/** How many times to lift a dark phone photo: 0 for a normal one, up to 3 for a very dark one. */
function lift(im) {
  if (!LIFT.has(im)) {
    const c = layer(24, 24).getContext('2d', { willReadFrequently: true });
    c.drawImage(im, 0, 0, 24, 24);
    const d = c.getImageData(0, 0, 24, 24).data, v = [];
    for (let i = 0; i < d.length; i += 4) v.push(d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11);
    v.sort((a, b) => a - b);
    const hi = v[Math.floor(v.length * 0.9)];
    LIFT.set(im, hi < 65 ? 3 : hi < 95 ? 2 : hi < 125 ? 1 : 0);
  }
  return LIFT.get(im);
}

/** Picture drawn to cover a box, keeping the focus point as near as it can to `at` (share of the box height). */
function cover(ctx, p, x, y, w, h, at = 0.36) {
  const im = p && p.img;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  if (!im) {
    ctx.fillStyle = '#b9b2a6';
    ctx.fillRect(x, y, w, h);
  } else {
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    const s = Math.max(w / iw, h / ih);
    const cl = (v, lo) => Math.min(0, Math.max(lo, v));
    const dx = cl(w / 2 - (p.fx ?? 0.5) * iw * s, w - iw * s);
    const dy = cl(h * at - (p.fy ?? 0.35) * ih * s, h - ih * s);
    ctx.drawImage(im, x + dx, y + dy, iw * s, ih * s);
    // screen over itself opens the shadows and leaves the lights alone
    const n = lift(im), L = n ? layer(Math.ceil(w), Math.ceil(h)) : null;
    if (L) L.getContext('2d').drawImage(im, dx, dy, iw * s, ih * s);
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < n; i++) {
      ctx.drawImage(L, x, y);
      const c = L.getContext('2d');
      c.globalCompositeOperation = 'screen';
      if (i < n - 1) c.drawImage(L, 0, 0);
    }
  }
  ctx.restore();
}

let TILE;
/** Print grain: a tile of noise, laid at 1:1. */
function grain(ctx, W, H, a = 0.1, mode = 'multiply', x = 0, y = 0) {
  if (!TILE) {
    TILE = layer(320, 320);
    const c = TILE.getContext('2d'), d = c.createImageData(320, 320), r = rng(7);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = r() * 255;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
      d.data[i + 3] = 255;
    }
    c.putImageData(d, 0, 0);
  }
  ctx.save();
  ctx.globalAlpha = a;
  ctx.globalCompositeOperation = mode;
  ctx.fillStyle = ctx.createPattern(TILE, 'repeat');
  ctx.fillRect(x, y, W, H);
  ctx.restore();
}
/** Specks where the ink did not take. */
function specks(ctx, x, y, w, h, n, color, seed = 3, max = 3) {
  const r = rng(seed);
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    ctx.beginPath();
    ctx.ellipse(x + r() * w, y + r() * h, 0.6 + r() * max, 0.6 + r() * max * 0.6, r() * 3, 0, 7);
    ctx.fill();
  }
}

/** Break into at most `n` lines at the biggest size that fits. Always returns something that fits. */
function fit(ctx, str, k, maxW, maxH, n, max, min = 26, lead = 1) {
  const ws = clean(str).split(/\s+/).filter(Boolean);
  const wrap = (size) => {
    ctx.font = font(k, size, str);
    const out = [];
    let cur = '';
    for (const w of ws) {
      const next = cur ? cur + ' ' + w : w;
      if (cur && ctx.measureText(next).width > maxW) {
        out.push(cur);
        cur = w;
      } else cur = next;
    }
    if (cur) out.push(cur);
    return out;
  };
  for (let size = max; ; size -= Math.max(1, size * 0.03)) {
    const s = Math.max(min, Math.round(size)), lines = wrap(s);
    const wide = Math.max(0, ...lines.map((l) => ctx.measureText(l).width));
    if ((lines.length <= n && wide <= maxW && lines.length * s * lead <= maxH) || s <= min) {
      const kept = lines.slice(0, Math.max(1, Math.min(n, Math.floor(maxH / (s * lead)))));
      if (kept.length < lines.length) kept[kept.length - 1] += '…';
      return { lines: kept, size: s, lead: s * lead, font: ctx.font, maxW };
    }
  }
}
/** Draw fitted lines from a first baseline. fillText's own maxWidth is the last safety net. */
function put(ctx, ft, x, y, color, align = 'left') {
  ctx.font = ft.font;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ft.lines.forEach((l, i) => ctx.fillText(l, x, y + i * ft.lead, ft.maxW));
  return y + (ft.lines.length - 1) * ft.lead;
}
const line = (ctx, s, k, x, y, maxW, size, color, align, min = 26) => put(ctx, fit(ctx, s, k, maxW, 9999, 1, size, min), x, y, color, align);
function shade(ctx, blur, y, a = 0.35, x = 0) {
  ctx.shadowColor = `rgba(20,10,5,${a})`;
  ctx.shadowBlur = blur;
  ctx.shadowOffsetY = y;
  ctx.shadowOffsetX = x;
}
const NAME = { key: 'name', label: 'Name', labelHi: 'नाम', value: 'Laddoo', valueHi: 'लड्डू' };
const AGE = { key: 'age', label: 'Age (can be empty)', labelHi: 'उम्र (खाली भी चलेगी)', value: '5', valueHi: '5' };
const DATE = { key: 'date', label: 'Date', labelHi: 'तारीख़', value: '22 December', valueHi: '22 दिसंबर' };

/* ---------- 1. Big number: a sheet of coloured film cut into the age, laid over the print ---------- */
function bigNumber(ctx, W, H, { photos, text, accent = 0, lang }) {
  const tall = H > 1500, pal = this.accents[accent] || this.accents[0];
  const edge = tall ? 1400 : 985, foot = tall ? 1496 : 1075, top = tall ? 760 : 545;
  const paint = (c) => {
    c.fillStyle = '#f6f1e7';
    c.fillRect(0, 0, W, H);
    cover(c, photos[0], 0, 0, W, edge, 0.3);
  };
  paint(ctx);
  const age = ageOf(text), name = clean(text.name);
  const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? [...new Intl.Segmenter('hi').segment(name)].map((s) => s.segment) : [...name];
  const big = age || upper(seg[0] || '★');
  const k = big.length > 1 && !isHi(big) ? 'tall' : 'wide';
  // measure by real ink so 1, 5, 12 and 50 all sit on the same foot
  ctx.font = font(k, 1000, big);
  ctx.textAlign = 'left';
  let m = ctx.measureText(big);
  const iw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, ih = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  const s = Math.min((W - 110) / iw, (foot - top) / ih);
  const film = layer(W, H), c = film.getContext('2d');
  paint(c);
  c.globalCompositeOperation = 'saturation';
  c.fillStyle = '#808080';
  c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = 'source-over';
  c.fillStyle = 'rgba(255,255,255,.6)';
  c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = 'multiply';
  c.fillStyle = pal.film;
  c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = 'destination-in';
  const x = 52, base = foot - m.actualBoundingBoxDescent * s;
  c.font = font(k, 1000 * s, big);
  c.fillText(big, x + m.actualBoundingBoxLeft * s, base);
  ctx.save();
  shade(ctx, 26, 12, 0.3, 4);
  ctx.drawImage(film, 0, 0);
  ctx.restore();
  // words
  const right = clean(text.note), room = W - 104;
  const y0 = tall ? 1628 : 1190;
  if (tall) {
    ctx.fillStyle = pal.film;
    ctx.fillRect(0, H - 150, W, 150);
  }
  const nm = fit(ctx, name, 'wide', room, tall ? 130 : 110, 1, tall ? 116 : 96, 34);
  put(ctx, nm, 52, y0, '#17130f');
  line(ctx, right, 'sans', 52, y0 + 62, room - 330, 40, '#17130f');
  line(ctx, clean(text.date), 'sans', W - 52, y0 + 62, 310, 40, pal.ink, 'right');
  grain(ctx, W, H, 0.07);
}

/* ---------- 2. Film poster: hand-painted single-screen cinema hoarding ---------- */
function filmPoster(ctx, W, H, { photos, text, accent = 0, lang }) {
  const tall = H > 1500, pal = this.accents[accent] || this.accents[0], r = rng(11);
  const cut = tall ? 1235 : 800, hi = lang === 'hi', age = ageOf(text), a = +age;
  ctx.fillStyle = pal.field;
  ctx.fillRect(0, 0, W, H);
  // painted rays from behind the title
  const cx = W / 2, cy = cut + 60;
  ctx.fillStyle = pal.ray;
  for (let i = 0; i < 22; i++) {
    const t = (i / 22) * Math.PI * 2, w = 0.072;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(t - w) * 1500, cy + Math.sin(t - w) * 1500);
    ctx.lineTo(cx + Math.cos(t + w) * 1500, cy + Math.sin(t + w) * 1500);
    ctx.fill();
  }
  // the star, with a dry-brush lower edge
  const L = layer(W, H), c = L.getContext('2d');
  cover(c, photos[0], 0, 0, W, cut + 90, 0.38);
  c.globalCompositeOperation = 'soft-light';
  c.fillStyle = pal.warm;
  c.globalAlpha = 0.55;
  c.fillRect(0, 0, W, H);
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'destination-out';
  c.lineCap = 'round';
  for (let i = 0; i < 150; i++) {
    const x = r() * W, y = cut + 96 - (x / W) * 130 - r() * 34 + r() * 60;
    c.lineWidth = 5 + r() * 22;
    c.beginPath();
    c.moveTo(x - 90 - r() * 120, y + 22);
    c.lineTo(x + 90 + r() * 120, y - 22);
    c.stroke();
  }
  c.beginPath();
  c.moveTo(0, cut + 96);
  c.lineTo(W, cut - 34);
  c.lineTo(W, H);
  c.lineTo(0, H);
  c.fill();
  ctx.drawImage(L, 0, 0);
  // strap along the top
  const sy = tall ? 262 : 78;
  const strap = clean(text.tagline);
  const sf = fit(ctx, upper(strap), 'bill', W - 260, 60, 1, 44, 28);
  ctx.font = sf.font;
  const sw = ctx.measureText(sf.lines[0] || '').width + 60;
  if (strap) {
    ctx.fillStyle = pal.field;
    ctx.beginPath();
    ctx.moveTo(W / 2 - sw / 2 - 16, sy - 46);
    ctx.lineTo(W / 2 + sw / 2 + 6, sy - 50);
    ctx.lineTo(W / 2 + sw / 2 + 18, sy + 16);
    ctx.lineTo(W / 2 - sw / 2 - 4, sy + 20);
    ctx.fill();
    put(ctx, sf, W / 2, sy, pal.cream, 'center');
  }
  // title, painted: block shadow, cream keyline, two-tone face
  const name = clean(text.name);
  ctx.save();
  ctx.translate(W / 2, cut + (tall ? 134 : 118));
  ctx.rotate(-0.075);
  const tf = fit(ctx, name, 'paint', W - 130, tall ? 300 : 270, 2, tall ? 290 : 235, 60, 0.92);
  const y0 = tf.lines.length > 1 ? -tf.lead * 0.94 : 0;
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  tf.lines.forEach((l, i) => {
    const y = y0 + i * tf.lead, d = Math.round(tf.size * 0.11);
    ctx.font = tf.font;
    ctx.strokeStyle = ctx.fillStyle = pal.block;
    ctx.lineWidth = tf.size * 0.1;
    for (let j = d; j >= 0; j -= 2) ctx.strokeText(l, j, y + j);
    ctx.strokeStyle = pal.cream;
    ctx.lineWidth = tf.size * 0.055;
    ctx.strokeText(l, 0, y);
    ctx.fillStyle = pal.face;
    ctx.fillText(l, 0, y);
    ctx.save();
    ctx.beginPath();
    ctx.rect(-W, y - tf.size * 0.3, W * 2, tf.size);
    ctx.clip();
    ctx.fillStyle = pal.face2;
    ctx.fillText(l, 0, y);
    ctx.restore();
  });
  const by = y0 + (tf.lines.length - 1) * tf.lead;
  const sub = age ? (hi ? `का ${hiNth(a)} जन्मदिन` : `in & as “${words(a)}”`) : hi ? 'का जन्मदिन' : 'The birthday picture';
  line(ctx, sub, 'paint', 0, by + (tall ? 108 : 96), W - 260, tall ? 74 : 60, pal.cream, 'center');
  ctx.restore();
  // the seal
  if (age) {
    const R = tall ? 128 : 104, sx = W - R - 44, syy = cut - (tall ? 250 : 205);
    ctx.save();
    ctx.translate(sx, syy);
    ctx.rotate(0.14);
    ctx.fillStyle = pal.block;
    for (const [col, off] of [[pal.block, 8], [pal.face, 0]]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      for (let i = 0; i < 36; i++) {
        const q = i % 2 ? R * 0.86 : R, t = (i / 36) * Math.PI * 2;
        ctx.lineTo(off + Math.cos(t) * q, off + Math.sin(t) * q);
      }
      ctx.fill();
    }
    ctx.textAlign = 'center';
    line(ctx, hi ? 'सुपरहिट' : 'SUPERHIT', 'bill', 0, -R * 0.42, R * 1.5, 34, pal.block, 'center');
    line(ctx, age, 'paint', 0, R * 0.3, R * 1.5, R * 0.95, pal.block, 'center');
    line(ctx, hi ? 'साल' : a === 1 ? 'YEAR' : 'YEARS', 'bill', 0, R * 0.62, R * 1.4, 34, pal.block, 'center');
    ctx.restore();
  }
  // billing block
  const cr = fit(ctx, upper(clean(text.credits)), 'bill', W - 150, 88, 2, 40, 28, 1.06);
  const cy0 = tall ? 1582 : 1180;
  const end = put(ctx, cr, W / 2, cy0, pal.cream, 'center');
  line(ctx, upper(clean(text.date)), 'paint', W / 2, end + (tall ? 64 : 66), W - 200, 46, pal.face, 'center');
  // border, folds and wear
  ctx.strokeStyle = pal.cream;
  ctx.lineWidth = 36;
  ctx.strokeRect(0, 0, W, H);
  ctx.globalAlpha = 0.16;
  for (const [x1, y1, x2, y2] of [[0, H / 2, W, H / 2], [W / 2, 0, W / 2, H]]) {
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.strokeStyle = '#000';
    ctx.beginPath();
    ctx.moveTo(x1 + 2, y1 + 2);
    ctx.lineTo(x2 + 2, y2 + 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.5;
  specks(ctx, 0, cut, W, H - cut, 260, pal.cream, 5, 2.2);
  ctx.globalAlpha = 1;
  grain(ctx, W, H, 0.16);
}

/* ---------- 3. Front page ---------- */
function frontPage(ctx, W, H, { photos, text, accent = 0, lang }) {
  const tall = H > 1500, pal = this.accents[accent] || this.accents[0], hi = lang === 'hi', age = ageOf(text), a = +age;
  const ink = '#1c1a18', name = clean(text.name), M = 44;
  ctx.fillStyle = pal.table;
  ctx.fillRect(0, 0, W, H);
  grain(ctx, W, H, 0.12);
  ctx.save();
  const y0 = tall ? 178 : 0;
  if (tall) {
    ctx.translate(W / 2, H / 2);
    ctx.rotate(-0.012);
    ctx.translate(-W / 2, -H / 2);
    // the rest of the bundle, underneath
    for (const [t, dy, col] of [[0.05, -64, '#cfc7b4'], [-0.034, -38, '#ddd5c4']]) {
      ctx.save();
      ctx.translate(W / 2, y0);
      ctx.rotate(t);
      shade(ctx, 26, 8, 0.4);
      ctx.fillStyle = col;
      ctx.fillRect(-W / 2 + 6, dy, W - 12, H);
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = 'rgba(28,26,24,.75)';
      ctx.fillRect(-W / 2 + 50, dy + 20, W - 100, 4);
      ctx.restore();
    }
    ctx.save();
    shade(ctx, 40, 14, 0.4);
    ctx.fillStyle = '#d8d1c0';
    ctx.fillRect(18, y0 - 12, W - 24, H);
    ctx.restore();
  }
  ctx.fillStyle = '#ece6d8';
  ctx.fillRect(tall ? 10 : 0, y0, tall ? W - 20 : W, H);
  let y = y0 + (tall ? 116 : 112);
  const mast = clean(text.paper);
  line(ctx, mast, 'news', W / 2, y, W - 2 * M - 10, tall ? 118 : 106, ink, 'center', 40);
  y += 24;
  ctx.fillStyle = ink;
  ctx.fillRect(M, y, W - 2 * M, 5);
  ctx.fillRect(M, y + 50, W - 2 * M, 2);
  line(ctx, clean(text.date), 'body', M, y + 38, 380, 28, ink);
  line(ctx, hi ? 'जन्मदिन विशेष' : 'Birthday Special', 'news', W / 2, y + 38, 300, 28, pal.spot, 'center');
  line(ctx, hi ? 'दाम: एक झप्पी' : 'Price: one hug', 'body', W - M, y + 38, 300, 28, ink, 'right');
  y += 52;
  const head = hi ? (age ? `${name} का ${hiNth(a)} जन्मदिन, घर में जश्न` : `${name} का जन्मदिन, घर में जश्न`) : age ? `${name} turns ${words(a)}, cake at large` : `It’s ${name}’s birthday, cake at large`;
  const hh = tall ? 236 : 196;
  const hf = fit(ctx, head, 'news', W - 2 * M, hh, 2, tall ? 128 : 104, 44, hi ? 1.18 : 0.98);
  const blockH = hf.lines.length * hf.lead;
  put(ctx, hf, M, y + (hh - blockH) / 2 + hf.size * (hi ? 0.98 : 0.86), ink);
  y += hh + 14;
  const ph = tall ? 945 : 662, pw = W - 2 * M;
  // photo as printed: ink on newsprint, a dot screen, plates a hair out of register
  const L = layer(pw, ph), c = L.getContext('2d');
  cover(c, photos[0], 0, 0, pw, ph, 0.4);
  ctx.drawImage(L, M, y);
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = '#f3ead6';
  ctx.fillRect(M, y, pw, ph);
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = ink;
  ctx.beginPath();
  for (let j = 0; j < ph / 7; j++) for (let i = 0; i < pw / 7; i++) ctx.rect(M + i * 7 + (j % 2) * 3.5, y + j * 7, 3, 3);
  ctx.save();
  ctx.clip();
  ctx.fillRect(M, y, pw, ph);
  ctx.restore();
  ctx.restore();
  y += ph + 34;
  line(ctx, clean(text.caption), 'body', M, y, W - 2 * M, 30, ink);
  y += 18;
  ctx.fillStyle = ink;
  ctx.fillRect(M, y, W - 2 * M, 2);
  y += 38;
  // three columns, set ragged so nothing is ever stretched
  const cw = (pw - 56) / 3, size = 28, lh = hi ? 42 : 35;
  const story = clean(text.story);
  ctx.font = font('body', size, story);
  ctx.textAlign = 'left';
  ctx.fillStyle = ink;
  const ls = [];
  let cur = '';
  for (const w of story.split(/\s+/)) {
    if (cur && ctx.measureText(cur + ' ' + w).width > cw) {
      ls.push(cur);
      cur = w;
    } else cur = cur ? cur + ' ' + w : w;
  }
  ls.push(cur);
  const rows = Math.min(Math.floor((H - y - 32) / lh) + 1, Math.max(3, Math.ceil(ls.length / 3)));
  for (let i = 0; i < Math.min(ls.length, rows * 3); i++) ctx.fillText(ls[i], M + Math.floor(i / rows) * (cw + 28), y + (i % rows) * lh, cw);
  ctx.globalAlpha = 0.5;
  for (const i of [1, 2]) ctx.fillRect(M + i * (cw + 28) - 14, y - 24, 1.5, rows * lh);
  ctx.globalAlpha = 1;
  // centre fold
  const g = ctx.createLinearGradient(0, H * 0.5 - 26, 0, H * 0.5 + 26);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.49, 'rgba(0,0,0,.10)');
  g.addColorStop(0.51, 'rgba(255,255,255,.16)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, H * 0.5 - 26, W, 52);
  grain(ctx, W, H, 0.15);
  ctx.restore();
}

/* ---------- 4. Star card: seventies stripes ---------- */
function starCard(ctx, W, H, { photos, text, accent = 0, lang }) {
  const tall = H > 1500, pal = this.accents[accent] || this.accents[0], hi = lang === 'hi', age = ageOf(text);
  const B = 38, band = tall ? 30 : 24, n = pal.bands.length, pb = tall ? 1130 : 800, pr = W - B - band * n, R = tall ? 300 : 230;
  ctx.fillStyle = pal.edge;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = pal.card;
  ctx.beginPath();
  ctx.roundRect(0, 0, W, H, 54);
  ctx.fill();
  const shape = (o) => {
    ctx.beginPath();
    ctx.roundRect(B, B, pr - B + o, pb - B + o, [24, 24 + (o ? 10 : 0), R + o, 24]);
  };
  for (let i = n; i > 0; i--) {
    shape(i * band);
    ctx.fillStyle = pal.bands[i - 1];
    ctx.fill();
  }
  ctx.save();
  shape(0);
  ctx.clip();
  cover(ctx, photos[0], B, B, pr - B, pb - B, 0.4);
  ctx.globalCompositeOperation = 'soft-light';
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#ffcf8a';
  ctx.fillRect(0, 0, W, pb);
  ctx.restore();
  // number, in the corner the curve leaves free
  let nameL = B + 14;
  const y = pb + n * band;
  if (age) {
    const D = tall ? 236 : 190, x = B + 26, by = pb - D + (tall ? 76 : 60);
    ctx.fillStyle = pal.card;
    ctx.beginPath();
    ctx.arc(x + D / 2, by + D / 2, D / 2 + 12, 0, 7);
    ctx.fill();
    ctx.fillStyle = pal.ink;
    ctx.beginPath();
    ctx.arc(x + D / 2, by + D / 2, D / 2, 0, 7);
    ctx.fill();
    ctx.font = font('tall', D * 0.7, age);
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.card;
    const m = ctx.measureText(age);
    ctx.fillText(age, x + D / 2, by + D / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  }
  const name = upper(clean(text.name)), nh = tall ? 176 : 138;
  const nf = fit(ctx, name, 'tall', W - 2 * nameL, nh, 2, tall ? 168 : 128, 40, 1.04);
  const nb = y + (tall ? 56 : 40) + nf.size * (isHi(name) ? 0.86 : 0.84);
  let yy = put(ctx, nf, nameL, nb, pal.ink);
  yy += tall ? 58 : 50;
  line(ctx, clean(text.role), 'black', nameL, yy, W - 2 * nameL, 42, pal.bands[0]);
  // the facts
  const facts = [text.fact1, text.fact2, text.fact3].map(clean).filter(Boolean), step = tall ? 58 : 50;
  yy += tall ? 28 : 20;
  facts.forEach((s, i) => {
    const [l, ...v] = s.split(':'), val = clean(v.join(':')), ly = yy + i * step;
    ctx.fillStyle = pal.ink;
    ctx.fillRect(nameL, ly, W - 2 * nameL, 2.5);
    line(ctx, clean(l), 'sans', nameL, ly + step * 0.72, 480, 34, pal.ink);
    line(ctx, val, 'black', W - nameL, ly + step * 0.72, 480, 34, pal.ink, 'right');
  });
  ctx.fillRect(nameL, yy + facts.length * step, W - 2 * nameL, 2.5);
  if (tall) pal.bands.forEach((b, i) => {
    ctx.fillStyle = b;
    ctx.beginPath();
    ctx.roundRect(B, H - B - (n - i) * band, W - 2 * B, band + 0.5, i === n - 1 ? [0, 0, 24, 24] : 0);
    ctx.fill();
  });
  ctx.globalAlpha = 0.45;
  specks(ctx, 0, pb, W, H - pb, 150, pal.card, 9, 2);
  ctx.globalAlpha = 1;
  grain(ctx, W, H, 0.12);
}

/* ---------- 5. Every year: pencil marks on the door frame ---------- */
function pencil(ctx, x1, y1, x2, y2, color, w, seed) {
  const r = rng(seed);
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    ctx.globalAlpha = 0.68;
    ctx.lineWidth = w * (0.5 + r() * 0.5);
    ctx.beginPath();
    ctx.moveTo(x1 + r() * 6, y1 + r() * 4 - 2);
    ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + r() * 6 - 3, x2 - r() * 10, y2 + r() * 4 - 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function print(ctx, p, cx, cy, w, h, rot, tape) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  const b = Math.max(9, w * 0.032);
  ctx.save();
  shade(ctx, w * 0.04, w * 0.018, 0.35);
  ctx.fillStyle = '#fbf8f1';
  ctx.fillRect(-w / 2 - b, -h / 2 - b, w + 2 * b, h + 2 * b);
  ctx.restore();
  cover(ctx, p, -w / 2, -h / 2, w, h, 0.38);
  if (tape) {
    ctx.fillStyle = tape;
    for (const [x, y, t] of [[-w / 2, -h / 2, -0.7], [w / 2, -h / 2, 0.75]]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t);
      ctx.beginPath();
      const tw = 70, th = 25;
      ctx.moveTo(-tw, -th);
      ctx.lineTo(tw, -th);
      for (let i = 0; i < 6; i++) ctx.lineTo(tw + (i % 2 ? 6 : 0), -th + (i * th * 2) / 5);
      for (let i = 5; i >= 0; i--) ctx.lineTo(-tw - (i % 2 ? 0 : 6), -th + (i * th * 2) / 5);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}
function everyYear(ctx, W, H, { photos, text, accent = 0, lang, slide = 0 }) {
  const tall = H > 1500, pal = this.accents[accent] || this.accents[0], hi = lang === 'hi', n = photos.length, last = slide >= n, i = Math.min(slide, n - 1);
  const age = ageOf(text), name = clean(text.name), J = 246;
  const given = clean(text.years).split(',').map(clean);
  const label = (j) => given[j] || (age !== '' && +age === n - 1 ? (j ? (hi ? `${j} साल` : `${j}`) : hi ? 'नन्हा सा' : 'brand new') : hi ? (j ? `साल ${j}` : 'शुरुआत') : j ? `year ${j}` : 'day one');
  ctx.fillStyle = pal.wall;
  ctx.fillRect(0, 0, W, H);
  grain(ctx, W, H, 0.13);
  // door frame: painted wood, one moulding, light from the left
  shade(ctx, 30, 0, 0.35, 10);
  ctx.fillStyle = pal.wood;
  ctx.fillRect(0, 0, J, H);
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = 'rgba(70,45,20,.16)';
  ctx.fillRect(J - 34, 0, 5, H);
  ctx.fillRect(J - 6, 0, 6, H);
  ctx.fillStyle = 'rgba(255,255,255,.5)';
  ctx.fillRect(J - 28, 0, 4, H);
  const r = rng(21);
  for (let k = 0; k < 26; k++) {
    ctx.strokeStyle = `rgba(110,80,45,${0.05 + r() * 0.07})`;
    ctx.lineWidth = 1 + r() * 2;
    const x = r() * (J - 44), y = r() * H;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + 5, y + 120, x - 5, y + 240, x + 3, y + 300 + r() * 400);
    ctx.stroke();
  }
  // marks climb quickly at first and slower later, the way children grow
  const lo = tall ? 1620 : 1270, up = tall ? 330 : 150;
  const at = (j) => lo - (lo - up) * Math.pow(n > 1 ? j / (n - 1) : 1, 0.78);
  for (let j = 0; j <= i; j++) {
    const on = j === i && !last, y = at(j), col = on ? pal.mark : '#4b4540';
    pencil(ctx, 96, y, on ? J + 60 : J - 38, y, col, on ? 13 : 8, j * 7 + 3);
    const l = label(j);
    line(ctx, l, 'hand', 24, y - 14, J - 66, n > 7 ? 46 : 78, col, 'left', 26);
  }
  if (last) {
    const cols = n <= 4 ? 2 : n <= 6 ? 2 : 3, rows = Math.ceil(n / cols), X = J + 44, AW = W - X - 44, Y = tall ? 560 : 330, AH = (tall ? 1660 : 1300) - Y;
    const cw = AW / cols, ch = Math.min(AH / rows, cw * 1.35);
    const t = fit(ctx, name, 'hand', AW, tall ? 200 : 170, 2, 150, 48, 0.9);
    const e = put(ctx, t, X, (tall ? 250 : 60) + t.size * 0.75, pal.text);
    line(ctx, clean(text.closing), 'hand', X, e + 70, AW, 58, pal.text);
    const pad = (AH - ch * rows) / 2;
    photos.forEach((p, j) => print(ctx, p, X + cw * ((j % cols) + 0.5 + (j >= n - (n % cols) ? (cols - (n % cols)) / 2 : 0)), Y + pad + ch * (Math.floor(j / cols) + 0.5), cw - 46, ch - 46, (((j * 37) % 7) - 3) * 0.012));
    return;
  }
  const pw = tall ? 700 : 690, ph = tall ? 1090 : 880, cx = J + (W - J) / 2 + 2, cy = tall ? 830 : 545;
  print(ctx, photos[i], cx, cy, pw, ph, i % 2 ? 0.014 : -0.016, pal.tape);
  const y = cy + ph / 2 + (tall ? 170 : 150), big = label(i);
  line(ctx, /^\d+$/.test(big) ? (hi ? `${big} साल` : words(+big)) : big, 'hand', cx - pw / 2, y, pw, tall ? 160 : 132, pal.text);
  if (i === 0 || i === n - 1) line(ctx, i ? clean(text.note) : name, 'hand', cx - pw / 2, y + (tall ? 88 : 74), pw, 64, pal.text);
}

/* ---------- 6. A letter: the photo is the stamp ---------- */
function letter(ctx, W, H, { photos, text, accent = 0, lang }) {
  const tall = H > 1500, pal = this.accents[accent] || this.accents[0], hi = lang === 'hi', age = ageOf(text), a = +age;
  ctx.fillStyle = pal.paper;
  ctx.fillRect(0, 0, W, H);
  // laid paper
  ctx.strokeStyle = 'rgba(40,60,90,.05)';
  ctx.lineWidth = 1;
  for (let y = 0; y < H; y += 6) ctx.strokeRect(-2, y, W + 4, 0.01);
  // airmail edge
  const e = 30;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.rect(e, e, W - 2 * e, H - 2 * e);
  ctx.clip('evenodd');
  for (let i = -30, k = 0; i < (W + H) / 62 + 4; i++, k++) {
    ctx.fillStyle = [pal.red, pal.paper, pal.blue, pal.paper][((k % 4) + 4) % 4];
    ctx.beginPath();
    const x = i * 62;
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 62, 0);
    ctx.lineTo(x + 62 - H * 0.6, H);
    ctx.lineTo(x - H * 0.6, H);
    ctx.fill();
  }
  ctx.restore();
  // stamp
  const sw = 948, sh = tall ? 1172 : 856, sx = (W - sw) / 2, sy = tall ? 84 : 48, m = 34, foot = 74;
  const L = layer(W, H), c = L.getContext('2d');
  c.fillStyle = '#fdfbf5';
  c.fillRect(sx, sy, sw, sh);
  c.globalCompositeOperation = 'destination-out';
  const holes = (len) => Math.round(len / 34);
  for (const [len, f] of [[sw, (t) => [[sx + t, sy], [sx + t, sy + sh]]], [sh, (t) => [[sx, sy + t], [sx + sw, sy + t]]]]) {
    const q = holes(len);
    for (let i = 0; i <= q; i++)
      for (const [x, y] of f((i / q) * len)) {
        c.beginPath();
        c.arc(x, y, 10.5, 0, 7);
        c.fill();
      }
  }
  c.globalCompositeOperation = 'source-over';
  cover(c, photos[0], sx + m, sy + m, sw - 2 * m, sh - m - foot, 0.38);
  const ty = sy + sh - 25;
  const mine = hi ? (age ? `${age} साल` : 'जन्मदिन') : age ? `${age} ${a === 1 ? 'year' : 'years'}` : 'birthday';
  c.font = font('news', 42, mine);
  const mw = c.measureText(mine).width;
  line(c, clean(text.name), 'news', sx + m, ty, 500 - mw, 42, pal.blue);
  line(c, mine, 'news', sx + m + Math.min(500 - mw, c.measureText(clean(text.name)).width) + 24, ty, 280, 42, pal.red);
  ctx.save();
  ctx.translate(W / 2, sy + sh / 2);
  ctx.rotate(-0.008);
  ctx.translate(-W / 2, -sy - sh / 2);
  shade(ctx, 14, 6, 0.32);
  ctx.drawImage(L, 0, 0);
  ctx.restore();
  // cancellation, over the lower right corner
  const R = tall ? 112 : 92, px = W - 200, py = sy + sh + (tall ? 18 : -16);
  const P = layer(W, H), q = P.getContext('2d');
  q.strokeStyle = q.fillStyle = pal.stamp;
  q.translate(px, py);
  q.rotate(-0.2);
  q.lineWidth = 5;
  q.beginPath();
  q.arc(0, 0, R, 0, 7);
  q.stroke();
  q.lineWidth = 2.5;
  q.beginPath();
  q.arc(0, 0, R - 11, 0, 7);
  q.stroke();
  for (let k = -2; k <= 2; k++) {
    q.lineWidth = 4.5;
    q.beginPath();
    for (let x = -R - 4; x > -R - 165; x -= 6) q.lineTo(x, k * 26 + Math.sin(x / 22) * 8);
    q.stroke();
  }
  const [d1, ...d2] = clean(text.date).split(/\s+/);
  line(q, d1 || '', 'mono', 0, -4, R * 1.3, R * 0.62, pal.stamp, 'center');
  line(q, upper(d2.join(' ')), 'mono', 0, R * 0.38, R * 1.55, 34, pal.stamp, 'center');
  q.globalCompositeOperation = 'destination-out';
  q.setTransform(1, 0, 0, 1, 0, 0);
  specks(q, px - 380, py - 140, 520, 290, 500, '#000', 13, 3);
  ctx.save();
  ctx.globalAlpha = 0.86;
  ctx.drawImage(P, 0, 0);
  ctx.restore();
  // the note
  const X = 84, y0 = sy + sh + (tall ? 104 : 80), dear = clean(text.dear) || (isHi(clean(text.name)) ? `${clean(text.name)}, सुनो…` : `Dear ${clean(text.name)},`);
  line(ctx, dear, 'hand', X, y0, 500, tall ? 76 : 66, pal.pen);
  const room = tall ? 262 : 212;
  const nf = fit(ctx, text.note, 'hand', W - 2 * X, room, 6, tall ? 62 : 54, 32, isHi(clean(text.note)) ? 1.24 : 0.98);
  const end = put(ctx, nf, X, y0 + nf.lead + 14, pal.pen);
  line(ctx, clean(text.from), 'hand', W - X, Math.min(end + nf.lead + 6, tall ? 1690 : H - 50), 520, tall ? 70 : 60, pal.pen, 'right');
  grain(ctx, W, H, 0.09);
}

/* ---------- 7. Party table: cut paper, with the photo sitting behind the cake ---------- */
function partyTable(ctx, W, H, { photos, text, accent = 0, lang }) {
  const tall = H > 1500, pal = this.accents[accent] || this.accents[0], hi = lang === 'hi', age = ageOf(text), a = +age, r = rng(31);
  const T = tall ? 1330 : 940;
  ctx.fillStyle = pal.cream;
  ctx.fillRect(0, 0, W, H);
  cover(ctx, photos[0], 0, 0, W, T + 30, 0.36);
  const cutout = (col, path, blur = 16, y = 8) => {
    ctx.save();
    shade(ctx, blur, y, 0.38, 3);
    ctx.fillStyle = col;
    ctx.beginPath();
    path(ctx);
    ctx.fill();
    ctx.restore();
  };
  // balloons, only at the edges: scissor-cut, so a little faceted
  const balloon = (x, y, R, col, bend) => {
    ctx.strokeStyle = pal.cream;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, y + R);
    ctx.bezierCurveTo(x + bend, y + R + 180, x - bend, y + R + 330, x + bend * 0.4, T + 10);
    ctx.stroke();
    cutout(col, (c) => {
      for (let i = 0; i < 26; i++) {
        const t = (i / 26) * Math.PI * 2, q = R * (0.985 + 0.03 * r()), s = Math.sin(t);
        c.lineTo(x + Math.cos(t) * q * (s > 0 ? 0.92 - 0.12 * s : 0.94), y + s * q * 1.14);
      }
      c.closePath();
    });
    cutout(col, (c) => {
      c.moveTo(x, y + R * 1.08);
      c.lineTo(x + 20, y + R * 1.08 + 32);
      c.lineTo(x - 20, y + R * 1.08 + 30);
    }, 6, 3);
  };
  const by = tall ? 640 : 430;
  balloon(20, by + 150, 118, pal.c[0], 40);
  balloon(64, by - 60, 104, pal.c[1], -30);
  balloon(W - 28, by + 40, 124, pal.c[2], -40);
  // bunting
  const swag = (x0, y0, x1, y1, sag, n, off) => {
    const pt = (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(Math.PI * t) * sag];
    ctx.strokeStyle = pal.cream;
    ctx.lineWidth = 6;
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) ctx.lineTo(...pt(i / 40));
    ctx.stroke();
    for (let i = 0; i < n; i++) {
      const [ax, ay] = pt((i + 0.08) / n), [bx, bb] = pt((i + 0.92) / n), d = (bx - ax) * 1.18;
      cutout(pal.c[(i + off) % pal.c.length], (c) => {
        c.moveTo(ax, ay - 3);
        c.lineTo(bx, bb - 3);
        c.lineTo((ax + bx) / 2 + 3 - (bb - ay) * 0.9, (ay + bb) / 2 + d);
      }, 10, 6);
    }
  };
  const u = tall ? 1 : 0.62;
  swag(-30, 26 * u, W * 0.56, 40 * u, 110 * u, 6, 0);
  swag(W * 0.5, 40 * u, W + 30, 10 * u, 100 * u, 5, 2);
  // table
  cutout(pal.cloth, (c) => c.rect(-20, T, W + 40, H), 26, -6);
  // the cloth's lace edge
  const sc = 12, sr = W / sc / 2;
  cutout(pal.cream, (c) => {
    c.moveTo(-10, T - 8);
    c.lineTo(W + 10, T - 8);
    c.lineTo(W + 10, T + 40);
    for (let i = sc - 1; i >= 0; i--) c.arc(i * sr * 2 + sr, T + 40, sr, 0, Math.PI);
    c.closePath();
  }, 12, 7);
  ctx.fillStyle = pal.cloth;
  for (let i = 0; i < sc; i++) {
    const x = i * sr * 2 + sr;
    for (const [dx, dy, q] of [[0, 58, 11], [-22, 36, 6], [22, 36, 6], [0, 24, 5]]) {
      ctx.beginPath();
      ctx.arc(x + dx, T + dy, q, 0, 7);
      ctx.fill();
    }
  }
  // cake
  const k = tall ? 1 : 0.8, cx = W * 0.7, base = T + 14;
  const tier = (w, h, y, col, ice) => {
    cutout(col, (c) => c.roundRect(cx - w / 2, y - h, w, h, 10));
    cutout(ice, (c) => {
      c.moveTo(cx - w / 2 - 8, y - h - 8);
      c.lineTo(cx + w / 2 + 8, y - h - 8);
      const d = 7, q = (w + 16) / d;
      for (let i = d - 1; i >= 0; i--) {
        const x = cx - w / 2 - 8 + i * q, drop = h * [0.42, 0.24, 0.5, 0.3, 0.46, 0.22, 0.38][i];
        c.lineTo(x + q, y - h + drop);
        c.arc(x + q / 2, y - h + drop, q / 2, 0, Math.PI);
      }
      c.closePath();
    }, 8, 5);
  };
  cutout(pal.cream, (c) => c.roundRect(cx - 290 * k, base - 18 * k, 580 * k, 26 * k, 13));
  const t1 = 132 * k, t2 = 104 * k, topY = base - 18 * k - t1 - t2;
  tier(500 * k, t1, base - 18 * k, pal.c[3], pal.cream);
  tier(330 * k, t2, base - 18 * k - t1, pal.c[0], pal.c[1]);
  const flame = (x, y, s) => {
    cutout(pal.flame, (c) => {
      c.moveTo(x, y - 46 * s);
      c.quadraticCurveTo(x + 24 * s, y - 12 * s, x, y);
      c.quadraticCurveTo(x - 22 * s, y - 14 * s, x, y - 46 * s);
    }, 6, 3);
  };
  const num = a > 9 || a === 0 ? (age && a ? age : '') : '';
  if (num) {
    const s = 170 * k;
    ctx.font = font('tall', s, num);
    ctx.textAlign = 'center';
    const w = ctx.measureText(num).width;
    ctx.save();
    shade(ctx, 10, 6, 0.38, 3);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 22 * k;
    ctx.strokeStyle = pal.cream;
    ctx.strokeText(num, cx, topY - 2);
    ctx.restore();
    ctx.fillStyle = pal.c[2];
    ctx.fillText(num, cx, topY - 2);
    flame(cx - w / 4, topY - s * 0.94, k);
    flame(cx + w / 4, topY - s * 0.94, k);
  } else {
    const q = a || 3, gap = Math.min(46 * k, (300 * k) / q);
    for (let i = 0; i < q; i++) {
      const x = cx + (i - (q - 1) / 2) * gap, h = (70 + (i % 2) * 14) * k;
      cutout(pal.c[(i + 2) % 4], (c) => c.rect(x - 8 * k, topY - 6 - h, 16 * k, h), 6, 3);
      flame(x, topY - 10 - h, k * 0.9);
    }
  }
  // presents on the other side, so the middle stays clear
  const gift = (x, w, h, col, rib) => {
    cutout(col, (c) => c.rect(x, base - h, w, h));
    cutout(rib, (c) => c.rect(x + w * 0.42, base - h, w * 0.16, h), 3, 2);
    cutout(col, (c) => c.rect(x - 8, base - h - 10, w + 16, 34 * k), 8, 5);
    for (const d of [-1, 1])
      cutout(rib, (c) => {
        const mx = x + w / 2, my = base - h - 8;
        c.moveTo(mx, my);
        c.bezierCurveTo(mx + d * 20 * k, my - 62 * k, mx + d * 74 * k, my - 56 * k, mx + d * 62 * k, my - 14 * k);
        c.closePath();
      }, 5, 3);
  };
  gift(92, 190 * k, 150 * k, pal.c[2], pal.c[1]);
  gift(92 + 160 * k, 128 * k, 92 * k, pal.c[0], pal.cream);
  // places laid along the near edge
  if (tall) for (const [x, i] of [[150, 1], [540, 0], [930, 2]]) {
    for (const [q, col] of [[176, pal.cream], [128, pal.c[i]], [112, pal.cream]]) cutout(col, (c) => c.arc(x, H + 28, q, 0, 7), 10, 4);
  }
  // name, cut from paper
  const name = upper(clean(text.name)), nh = tall ? 190 : 165, Y = T + (tall ? 104 : 112);
  const nf = fit(ctx, name, 'tall', W - 130, nh, 2, tall ? 176 : 146, 44, isHi(name) ? 1.06 : 1.14);
  let y = Y + nf.size * (isHi(name) ? 0.8 : 0.92) + Math.max(0, (nh - nf.lines.length * nf.lead) / 2);
  nf.lines.forEach((l) => {
    ctx.font = nf.font;
    ctx.textAlign = 'left';
    const parts = isHi(l) ? [l] : [...l], sp = isHi(l) ? 0 : nf.size * 0.03;
    let x = W / 2 - (ctx.measureText(l).width + sp * (parts.length - 1)) / 2;
    parts.forEach((ch) => {
      const w = ctx.measureText(ch).width;
      ctx.save();
      ctx.translate(x + w / 2, y - nf.size * 0.4);
      if (parts.length > 1) ctx.rotate((r() - 0.5) * 0.1);
      shade(ctx, 7, 5, 0.45, 2);
      ctx.fillStyle = pal.cream;
      ctx.fillText(ch, -w / 2, nf.size * 0.4 + (parts.length > 1 ? (r() - 0.5) * 8 : 0));
      ctx.restore();
      x += w + sp;
    });
    y += nf.lead;
  });
  const sub = clean(text.note) || (hi ? (age ? `${hiNth(a)} जन्मदिन मुबारक` : 'जन्मदिन मुबारक') : age ? `is ${words(a)} today` : 'Happy birthday');
  line(ctx, sub, 'black', W / 2, Y + nh + (tall ? 58 : 56), W - 160, tall ? 54 : 46, pal.sub, 'center');
  grain(ctx, W, H, 0.12);
}

/* ---------- 8. Invitation: overprinted balloons, one of them holds the photo ---------- */
function invitation(ctx, W, H, { photos, text, accent = 0, lang }) {
  const tall = H > 1500, pal = this.accents[accent] || this.accents[0], hi = lang === 'hi', age = ageOf(text), a = +age, name = clean(text.name);
  ctx.fillStyle = pal.page;
  ctx.fillRect(0, 0, W, H);
  const path = (c, x, y, R) => {
    c.beginPath();
    c.moveTo(x, y - R * 1.12);
    c.bezierCurveTo(x + R * 0.62, y - R * 1.12, x + R, y - R * 0.66, x + R, y - R * 0.12);
    c.bezierCurveTo(x + R, y + R * 0.5, x + R * 0.4, y + R * 0.96, x, y + R * 1.12);
    c.bezierCurveTo(x - R * 0.4, y + R * 0.96, x - R, y + R * 0.5, x - R, y - R * 0.12);
    c.bezierCurveTo(x - R, y - R * 0.66, x - R * 0.62, y - R * 1.12, x, y - R * 1.12);
  };
  const knot = (x, y) => {
    ctx.beginPath();
    ctx.moveTo(x, y - 8);
    ctx.lineTo(x + 24, y + 30);
    ctx.quadraticCurveTo(x, y + 20, x - 24, y + 30);
    ctx.fill();
  };
  const R = tall ? 464 : 340, bx = tall ? W / 2 + 10 : W / 2 + 30, by = tall ? 606 : 400;
  const others = tall ? [[90, 250, 270, 0], [1000, 930, 200, 1], [50, 900, 180, 1], [985, 110, 220, 0]] : [[130, 230, 250, 0], [990, 520, 175, 1], [90, 570, 130, 1], [990, 110, 190, 0]];
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  for (const [x, y, q, c] of others) {
    ctx.fillStyle = pal.over[c];
    path(ctx, x, y, q);
    ctx.fill();
    knot(x, y + q * 1.12);
    ctx.strokeStyle = pal.over[c];
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y + q * 1.12 + 20);
    ctx.bezierCurveTo(x + 24, y + q * 1.12 + 45, x - 24, y + q * 1.12 + 65, x + 4, y + q * 1.12 + 100);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = pal.ink;
  knot(bx, by + R * 1.12);
  ctx.save();
  path(ctx, bx, by, R);
  ctx.clip();
  cover(ctx, photos[0], bx - R, by - R * 1.12, R * 2, R * 2.24, 0.42);
  ctx.restore();
  // words
  const X = 72, headY = by + R * 1.12 + (tall ? 70 : 52), AW = W - 2 * X;
  const head = hi ? (age ? `${name} के ${hiNthObl(a)} जन्मदिन पर आइए` : `${name} के जन्मदिन पर आइए`) : age ? `${name} is turning ${words(a)}` : `It’s ${name}’s birthday`;
  const hh = tall ? 270 : 210;
  const hf = fit(ctx, head, 'soft', AW - 90, hh, 2, tall ? 156 : 124, 52, isHi(head) ? 1.24 : 0.9);
  const end = put(ctx, hf, X, headY + hf.size * (isHi(head) ? 0.98 : 0.74) + 22, pal.ink);
  const dy = Math.max(end + 56, headY + hh + 6);
  ctx.fillStyle = pal.ink;
  ctx.fillRect(X, dy, AW - 60, 4);
  // the string runs round the headline and becomes the rule under it
  ctx.strokeStyle = pal.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(bx, by + R * 1.12 + 20);
  ctx.bezierCurveTo(bx + 20, headY + 10, W - 40, headY - 50, W - 48, headY + 90);
  ctx.bezierCurveTo(W - 54, headY + 190, W - 40, dy + 2, X + AW - 62, dy + 2);
  ctx.stroke();
  const when = [clean(text.day), clean(text.time)].filter(Boolean);
  const w1 = AW * 0.46;
  line(ctx, when[0] || '', 'black', X, dy + 58, w1 - 20, 46, pal.ink);
  line(ctx, when[1] || '', 'black', X, dy + 112, w1 - 20, 46, pal.ink);
  const pf = fit(ctx, text.place, 'sans', AW - w1, 108, 2, 44, 28, 1.2);
  put(ctx, pf, X + w1, dy + 58, pal.ink);
  line(ctx, clean(text.rsvp), 'sans', X, dy + (tall ? 172 : 164), AW, 34, pal.ink);
  specks(ctx, 0, 0, W, H, 90, pal.page, 17, 2.2);
  grain(ctx, W, H, 0.12);
}

/* ---------- the list ---------- */
export const DESIGNS = [
  {
    id: 'bday-number', name: 'Big number', nameHi: 'बड़ा नंबर', slots: 1,
    accents: [{ film: '#ff3b1f', ink: '#d42a10' }, { film: '#1f5bff', ink: '#1746d1' }],
    fields: [NAME, AGE, { key: 'note', label: 'Small line', labelHi: 'छोटी लाइन', value: 'is having the best day', valueHi: 'जन्मदिन मुबारक हो' }, DATE],
    draw: bigNumber,
  },
  {
    id: 'bday-film', name: 'Superhit', nameHi: 'सुपरहिट', slots: 1,
    accents: [
      { field: '#a3161c', ray: '#c4281f', warm: '#ffb14a', cream: '#fff0cf', block: '#33080c', face: '#ffd21f', face2: '#ff9d14' },
      { field: '#0d5a63', ray: '#137380', warm: '#ffc46b', cream: '#fff0cf', block: '#07282e', face: '#ffe04d', face2: '#ff8a3c' },
    ],
    fields: [NAME, AGE,
      { key: 'tagline', label: 'Top line', labelHi: 'ऊपर की लाइन', value: 'A full family entertainer', valueHi: 'पूरे परिवार का मनोरंजन' },
      { key: 'credits', label: 'Credits', labelHi: 'क्रेडिट', value: 'Story and mischief: the birthday star · Produced by Mum and Dad · Snacks: Nani · Stunts: the sofa', valueHi: 'कहानी और शरारत: बर्थडे स्टार · निर्माता: मम्मी-पापा · नाश्ता: नानी · स्टंट: सोफ़ा' },
      { ...DATE, value: 'Releasing 22 December', valueHi: '22 दिसंबर से, घर-घर में' }],
    draw: filmPoster,
  },
  {
    id: 'bday-news', name: 'Front page', nameHi: 'पहला पन्ना', slots: 1,
    accents: [{ table: '#c8341f', spot: '#b3200f' }, { table: '#1f4a3d', spot: '#1f5a48' }],
    fields: [NAME, AGE,
      { key: 'paper', label: 'Paper name', labelHi: 'अख़बार का नाम', value: 'The Cake Courier', valueHi: 'केक समाचार' }, DATE,
      { key: 'caption', label: 'Caption', labelHi: 'कैप्शन', value: 'The star of the day, moments before the candles. Photo: family', valueHi: 'मोमबत्तियों से ठीक पहले, आज का सितारा। फ़ोटो: परिवार' },
      { key: 'story', label: 'Story', labelHi: 'ख़बर',
        value: 'Neighbours report loud singing since breakfast. Witnesses say one corner of the icing was missing well before the candles were lit. Nobody has come forward. Grandparents have called the day “historic” and asked for more photos. Balloons are expected to stay up until Thursday. Bedtime has been moved, after long talks, to “five more minutes”. The family thanks everyone for the love, the calls and the gifts that make noise.',
        valueHi: 'सुबह से घर में गाने की आवाज़ें आ रही हैं। चश्मदीदों के मुताबिक़ मोमबत्तियाँ जलने से पहले ही केक का एक कोना ग़ायब था। अब तक किसी ने ज़िम्मेदारी नहीं ली। दादा-दादी ने दिन को “ऐतिहासिक” बताया और और फ़ोटो माँगी हैं। सोने का समय “बस पाँच मिनट और” कर दिया गया है। परिवार ने सबके प्यार के लिए धन्यवाद कहा है।' }],
    draw: frontPage,
  },
  {
    id: 'bday-card', name: 'Star card', nameHi: 'स्टार कार्ड', slots: 1,
    accents: [
      { edge: '#2a1a12', card: '#f5ead2', ink: '#2a1a12', bands: ['#c8401c', '#e8862a', '#f2bf49', '#2f7f78'] },
      { edge: '#14213a', card: '#f3eddc', ink: '#14213a', bands: ['#1f4fa3', '#3f8fc4', '#f0b93a', '#d9482b'] },
    ],
    fields: [NAME, AGE,
      { key: 'role', label: 'Position', labelHi: 'पोज़िशन', value: 'Captain, living room', valueHi: 'कप्तान, ड्रॉइंग रूम' },
      { key: 'fact1', label: 'Fact 1 (name: value)', labelHi: 'बात 1 (नाम: जवाब)', value: 'Naps refused: 412', valueHi: 'नींद से इनकार: 412 बार' },
      { key: 'fact2', label: 'Fact 2', labelHi: 'बात 2', value: 'Best move: the zoomies', valueHi: 'ख़ास दाँव: सोफ़े से छलाँग' },
      { key: 'fact3', label: 'Fact 3', labelHi: 'बात 3', value: 'Signed for: cake', valueHi: 'फ़ीस: सिर्फ़ केक' }],
    draw: starCard,
  },
  {
    id: 'bday-years', name: 'Every year', nameHi: 'हर साल', slots: 10, minSlots: 2,
    slides: (n) => n + 1, // one per photo, then all of them together
    accents: [
      { wall: '#7d9483', wood: '#f1e8d6', mark: '#c93a22', text: '#fffaf0', tape: 'rgba(240,226,180,.82)' },
      { wall: '#c9785a', wood: '#efe6d6', mark: '#1f4fa3', text: '#fff6ea', tape: 'rgba(240,226,180,.82)' },
    ],
    fields: [NAME, AGE,
      { key: 'years', label: 'Marks, with commas (can be empty)', labelHi: 'निशान, कॉमा लगाकर (खाली भी चलेगा)', value: '', valueHi: '' },
      { key: 'note', label: 'Last photo', labelHi: 'आख़िरी फ़ोटो', value: 'and still growing', valueHi: 'और अभी बढ़ना बाक़ी है' },
      { key: 'closing', label: 'Last page', labelHi: 'आख़िरी पन्ना', value: 'every year, so far', valueHi: 'अब तक का हर साल' }],
    draw: everyYear,
  },
  {
    id: 'bday-letter', name: 'A letter', nameHi: 'एक चिट्ठी', slots: 1,
    accents: [
      { paper: '#dfe8ec', red: '#c8372d', blue: '#24477f', pen: '#1d2f66', stamp: '#23262e' },
      { paper: '#f0e4cd', red: '#b5432c', blue: '#2f5d50', pen: '#2b2722', stamp: '#4a2230' },
    ],
    fields: [NAME, AGE,
      { key: 'dear', label: 'Greeting (empty: from the name)', labelHi: 'संबोधन (खाली: नाम से)', value: '', valueHi: '' },
      { key: 'note', label: 'Your note', labelHi: 'आपकी बात', value: 'You asked for a dinosaur and a bigger bed. The bed is coming. Thank you for all the questions we could not answer. We love you more than you love cake.', valueHi: 'तुमने एक डायनासोर और बड़ा पलंग माँगा था। पलंग आ रहा है। इतने सारे मुश्किल सवालों के लिए शुक्रिया। हम तुम्हें केक से भी ज़्यादा प्यार करते हैं।' },
      { key: 'from', label: 'From', labelHi: 'किसकी ओर से', value: 'Mum and Dad', valueHi: 'मम्मी और पापा' }, DATE],
    draw: letter,
  },
  {
    id: 'bday-table', name: 'Party table', nameHi: 'पार्टी टेबल', slots: 1,
    accents: [
      { cream: '#fbf1dd', cloth: '#d8402a', sub: '#ffd98a', flame: '#ffb52e', c: ['#f2a7b5', '#f4b62f', '#2c7d74', '#8c2f45'] },
      { cream: '#fbf3e2', cloth: '#1f6b5c', sub: '#ffd98a', flame: '#ffb52e', c: ['#ee6a4d', '#f4b62f', '#2b4f8f', '#e79bb0'] },
    ],
    fields: [NAME, AGE, { key: 'note', label: 'Line under the name', labelHi: 'नाम के नीचे', value: '', valueHi: '' }],
    draw: partyTable,
  },
  {
    id: 'bday-invite', name: 'Come to the party', nameHi: 'पार्टी का न्योता', slots: 1,
    accents: [
      { page: '#f8d866', ink: '#1d2c6b', over: ['#ff8f86', '#7fc4c0'] },
      { page: '#f4d3cc', ink: '#5a1230', over: ['#f5a83c', '#7fb0d8'] },
    ],
    fields: [NAME, AGE,
      { key: 'day', label: 'Day', labelHi: 'दिन', value: 'Sunday 27 Dec', valueHi: 'रविवार, 27 दिसंबर' },
      { key: 'time', label: 'Time', labelHi: 'समय', value: '5 pm', valueHi: 'शाम 5 बजे' },
      { key: 'place', label: 'Place', labelHi: 'जगह', value: 'At our home, up on the terrace', valueHi: 'हमारे घर, छत पर' },
      { key: 'rsvp', label: 'Reply line', labelHi: 'जवाब', value: 'Tell us you’re coming. Bring socks for jumping.', valueHi: 'आ रहे हों तो बता दीजिए। भूख साथ लाइए।' }],
    draw: invitation,
  },
];
