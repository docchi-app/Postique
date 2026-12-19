// Postique Business templates: mockup renderer (not app code). 1 css px = 1 export px on a 1080-wide canvas.
const PAPER = '#F6F1E9', STONE = '#E7DFD3', INK = '#1B1714';
const P = (n) => `photos/use/${n}.jpg`;

// ---------- kits ----------
const KITS = {
  k1: { id: 'k1', name: 'Gulmohar Bakes', city: 'Pune', hi: false, wa: '98765 43210', handle: '@gulmohar.bakes', h: 8,
        acc: 'oklch(0.50 0.150 8)', accLight: 'oklch(0.80 0.090 8)', ground: 'oklch(0.958 0.016 20)', mat: 'oklch(0.905 0.026 20)',
        deep: 'oklch(0.255 0.060 8)', deepMat: 'oklch(0.32 0.065 8)' },
  k2: { id: 'k2', name: 'Neel Threads', city: 'Jaipur', hi: false, wa: '98290 12345', handle: '@neel.threads', h: 268,
        acc: 'oklch(0.40 0.140 268)', accLight: 'oklch(0.80 0.070 268)', ground: 'oklch(0.957 0.012 255)', mat: 'oklch(0.905 0.020 255)',
        deep: 'oklch(0.235 0.065 268)', deepMat: 'oklch(0.30 0.07 268)' },
  k3: { id: 'k3', name: 'मेहर स्टूडियो', nameLat: 'Mehr Studio', city: 'लखनऊ', hi: true, wa: '94150 67890', handle: '@mehr.studio', h: 122,
        acc: 'oklch(0.47 0.095 122)', accLight: 'oklch(0.82 0.080 110)', ground: 'oklch(0.958 0.018 105)', mat: 'oklch(0.905 0.028 105)',
        deep: 'oklch(0.255 0.045 128)', deepMat: 'oklch(0.32 0.05 128)', gold: 'oklch(0.80 0.110 82)' },
};
const C1 = { handle: '@riya.wears', followers: '8.4K', niche: 'fashion', brand: '@neel.threads', label: 'FREE GIFT' };

function theme(k, look) {
  if (look === 'deep') return { bg: k.deep, ink: PAPER, ink2: 'rgba(246,241,233,.66)', acc: k.gold || k.accLight, onAcc: INK, mat: k.deepMat, rule: 'rgba(246,241,233,.28)', ground: k.deep, dark: true };
  if (look === 'bold') return { bg: k.acc, ink: PAPER, ink2: 'rgba(246,241,233,.74)', acc: PAPER, onAcc: k.acc, mat: `color-mix(in oklch, ${k.acc} 78%, black)`, rule: 'rgba(246,241,233,.35)', ground: k.acc, dark: true };
  return { bg: k.ground, ink: INK, ink2: 'rgba(27,23,20,.62)', acc: k.acc, onAcc: PAPER, mat: k.mat, rule: 'rgba(27,23,20,.22)', ground: k.ground, dark: false };
}

// ---------- logos (simple marks drawn for the fake kits) ----------
function logo(k, size, col) {
  if (k.id === 'k1') { // gulmohar flower: five petals, one streaked
    let p = '';
    for (let i = 0; i < 5; i++) {
      const a = i * 72 - 90;
      p += `<ellipse cx="50" cy="27" rx="14" ry="21" transform="rotate(${a + 90} 50 50)" fill="${i === 0 ? 'none' : col}" stroke="${col}" stroke-width="4"/>`;
    }
    return `<svg width="${size}" height="${size}" viewBox="0 0 100 100">${p}<circle cx="50" cy="50" r="6" fill="${col}"/></svg>`;
  }
  if (k.id === 'k2') { // block-print stamp: dotted square with a buta
    let dots = '';
    for (let i = 0; i < 9; i++) { const v = 12 + i * 9.5; dots += `<circle cx="${v}" cy="8" r="2.4"/><circle cx="${v}" cy="92" r="2.4"/><circle cx="8" cy="${v}" r="2.4"/><circle cx="92" cy="${v}" r="2.4"/>`; }
    return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" fill="${col}">${dots}<rect x="18" y="18" width="64" height="64" fill="none" stroke="${col}" stroke-width="3.5"/><path d="M50 30 C62 40 64 54 50 70 C36 54 38 40 50 30 Z" /><path d="M50 70 L50 76" stroke="${col}" stroke-width="3"/></svg>`;
  }
  // k3: keri (paisley) with a dot trail
  return `<svg width="${size}" height="${size}" viewBox="0 0 100 100"><path d="M60 16 C86 22 90 58 70 76 C52 92 24 84 22 62 C20 44 40 38 52 46 C60 52 56 62 48 60" fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round"/><circle cx="60" cy="16" r="5" fill="${col}"/><circle cx="76" cy="10" r="3" fill="${col}"/><circle cx="86" cy="8" r="2" fill="${col}"/></svg>`;
}
function wordmark(k, col, size = 40, align = 'center') {
  const nm = k.hi ? `<span style="font-family:'Tiro Devanagari Hindi';font-size:${size * 1.05}px">${k.name}</span>` : `<span style="font-family:'Instrument Serif';font-size:${size * 1.15}px;letter-spacing:-.01em">${k.name}</span>`;
  return `<div style="display:flex;align-items:center;gap:${size * .32}px;justify-content:${align};color:${col}">${logo(k, size, col)}${nm}</div>`;
}

// ---------- primitives ----------
const px = (v) => (typeof v === 'number' ? v + 'px' : v);
function box(x, y, w, h, style = '', inner = '') { return `<div class="a" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;${style}">${inner}</div>`; }
function txt(cls, x, y, w, size, col, s, extra = '') { return `<div class="a ${cls}" style="left:${x}px;top:${y}px;width:${w}px;font-size:${size}px;color:${col};${extra}">${s}</div>`; }
function shapeCss(shape, w, h, r) {
  if (shape === 'arch') return `border-radius:${w / 2}px ${w / 2}px ${r}px ${r}px`;
  if (shape === 'circle') return 'border-radius:50%';
  if (shape === 'rect') return `border-radius:${r}px`;
  if (shape === 'jharokha') return `clip-path:path('${jharokhaPath(w, h)}')`;
  return '';
}
function jharokhaPath(w, h) {
  const s = w * 0.42;
  return `M0 ${h} L0 ${s} C0 ${w * 0.14} ${w * 0.34} ${w * 0.16} ${w / 2} 0 C${w * 0.66} ${w * 0.16} ${w} ${w * 0.14} ${w} ${s} L${w} ${h} Z`;
}
// one photo slot with the house grade (multiply of ground 10%, matte black point, warm nudge), optional echo fill
function photo(ph, o) {
  const { x, y, w, h, shape = 'rect', r = 0, zoom = 1, grade = true, ground = PAPER, echo = false, filter = '', extra = '', fx, fy, ugly = false } = o;
  const src = ph.src + (ugly ? '' : '');
  const fxx = fx ?? ph.fx ?? 50, fyy = fy ?? ph.fy ?? 50;
  const imgStyle = `object-position:${fxx}% ${fyy}%;transform-origin:${fxx}% ${fyy}%;transform:scale(${zoom});filter:${grade ? 'sepia(.07) saturate(1.04) contrast(.97)' : ''} ${ph.auto ? 'brightness(1.32) contrast(1.06) saturate(1.12)' : ''} ${filter}`;
  let out = '';
  if (echo) out += `<div class="ph" style="left:${x - 60}px;top:${y - 60}px;width:${w + 120}px;height:${h + 120}px;opacity:.28"><img src="${src}" style="filter:blur(60px) saturate(1.1)"></div>`;
  out += `<div class="ph" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;${shapeCss(shape, w, h, r)};${extra}"><img src="${src}" style="${imgStyle}">`;
  if (grade) out += `<div class="a" style="inset:0;background:${ground};mix-blend-mode:multiply;opacity:.10"></div><div class="a" style="inset:0;background:rgb(16,13,11);mix-blend-mode:lighten"></div>`;
  out += `</div>`;
  return out;
}
function pill(x, y, h, bg, col, s, o = {}) {
  const { w = null, size = Math.round(h * 0.5), cls = 'num', anchor = 'left', extra = '' } = o;
  const pos = anchor === 'right' ? `right:${1080 - x}px` : anchor === 'center' ? `left:${x}px;transform:translateX(-50%)` : `left:${x}px`;
  return `<div class="pill ${cls}" style="${pos};top:${y}px;height:${h}px;${w ? `width:${w}px;` : `padding:0 ${h * 0.5}px;`}border-radius:${h / 2}px;background:${bg};color:${col};font-size:${size}px;${extra}">${s}</div>`;
}
function rupee(v) { return `<span style="font-size:max(26px, .8em);margin-right:4px">₹</span>${v}`; }
function grain(op = 0.06) { return `<div class="grain" style="opacity:${op}"></div>`; }
// Fix pass (D-A4, DA r2 MUST 5): the brand-deal label is an OPAQUE ink pill, 56 px type (cap height 41 px at 1080 wide,
// about 15 px on a 390 px phone), never across a photo (>= 24 px gap, see check()). The brand handle keeps its own case.
// kind 'paid' sets two lines (PAID PARTNERSHIP / with @brand), since one line would not fit 936 px at this size.
function collabPill(S, y = 262, o = {}) {
  const kind = o.kind || 'gift', x = o.x ?? 72;
  const ring = S.th.dark ? `box-shadow:0 0 0 3px ${PAPER};` : '';
  const L1 = S.k.hi ? 'विज्ञापन' : kind === 'paid' ? 'Paid partnership' : C1.label;
  if (kind === 'paid') return `<div class="a" data-disclosure="1" style="left:${x}px;top:${y}px;padding:20px 36px 22px;border-radius:30px;background:${INK};color:${PAPER};${ring}">` +
    `<div class="lab" style="font-size:56px;letter-spacing:.05em;line-height:1.1">${L1}</div><div class="body" style="font-size:56px;font-weight:600;line-height:1.15">with ${C1.brand}</div></div>`;
  return `<div class="a" data-disclosure="1" style="left:${x}px;top:${y}px;height:84px;padding:0 34px;border-radius:42px;background:${INK};color:${PAPER};display:flex;align-items:center;white-space:nowrap;${ring}">` +
    `<span class="lab${S.k.hi ? ' hi' : ''}" style="font-size:56px;letter-spacing:.05em;line-height:1">${L1}</span><span class="body" style="font-size:56px;font-weight:400;opacity:.7;margin:0 .3em;line-height:1">·</span><span class="body" style="font-size:56px;font-weight:600;line-height:1">${C1.brand}</span></div>`;
}
function ringText(d, label, col, size, fam = "'Inter Tight'", weight = 600, spacing = 0.12, isHi = false) {
  const r = d / 2 - size * 0.95;
  const c = 2 * Math.PI * r;
  return `<svg width="${d}" height="${d}" viewBox="0 0 ${d} ${d}" style="position:absolute;left:0;top:0;overflow:visible"><defs><path id="rg${d}" d="M${d / 2},${d / 2} m-${r},0 a${r},${r} 0 1,1 ${2 * r},0 a${r},${r} 0 1,1 -${2 * r},0"/></defs> <text data-ringfit="${(c * 0.97).toFixed(1)}" ${isHi ? 'data-hi="1"' : ''} font-family="${fam}" font-weight="${weight}" font-size="${size}" fill="${col}" letter-spacing="${spacing}em"><textPath href="#rg${d}">${label}</textPath></text></svg>`;
}
const ease = (t) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
const easeIO = (t) => { t = Math.max(0, Math.min(1, t)); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const spring = (t) => { t = Math.max(0, Math.min(1, t)); const c1 = 1.70158 * 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const clamp01 = (t) => Math.max(0, Math.min(1, t));

window.TPL = {};
window.KITS = KITS;
