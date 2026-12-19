// Round 2 (D-A3): frames and controlled options. Loaded after templates.js; overrides the photo templates.
// Options per job: frame (one of OPTS[tpl].frames), size S | M | L, swatch (kit swatches), look paper | bold.
// Defaults differ per shop so three grids read as three brands:
//   K1 bakery  = scalloped edges + full bleed (cake-board, doily, warm and round)
//   K2 boutique = paper prints, card stacks, tickets, stamps (lookbook, crisp edges)
//   K3 mehendi  = ovals and cameos, torn-paper deckle (bridal portrait, soft)

const OPTS = {
  newin:   { frames: ['scallop', 'print', 'cameo', 'stack'], sizes: 1, def: { k1: 'scallop', k2: 'print', k3: 'cameo', c1: 'stack' } },
  reel:    { frames: ['scallop', 'stack', 'cameo', 'bleed'], sizes: 1, def: { k1: 'scallop', k2: 'stack', k3: 'cameo', c1: 'stack' } },
  prices:  { frames: ['print', 'deckle', 'scallop'], sizes: 1, def: { k1: 'scallop', k2: 'print', k3: 'deckle' }, defSize: { k1: 'S', k2: 'M', k3: 'M' } },
  offer:   { frames: ['circle', 'scallopc', 'ticket', 'stamp'], sizes: 1, def: { k1: 'scallopc', k2: 'ticket', k3: 'circle' } },
  love:    { frames: ['print', 'stack', 'deckle'], sizes: 0, def: { k1: 'print', k2: 'stack', k3: 'deckle' } },
  restock: { frames: ['bleed', 'print', 'deckle', 'cameo'], sizes: 1, def: { k1: 'bleed', k2: 'print', k3: 'deckle' } },
  ba:      { frames: ['split', 'diptych', 'stack'], sizes: 0, def: { k1: 'split', k2: 'split', k3: 'split' } },
  fest:    { frames: ['tag', 'stamp', 'roundel', 'garland'], sizes: 1, def: { k1: 'tag', k2: 'stamp', k3: 'roundel' } },
};
const SIGN = { k1: 'scallop', k2: 'print', k3: 'cameo', c1: 'stack' }; // each shop's signature frame for small photo memories
window.OPTS = OPTS;
function opt(S, tpl) {
  const O = OPTS[tpl], kid = S.collab ? 'c1' : S.k.id;
  let frame = S.frame || O.def[kid] || O.frames[0];
  const size = S.size || (O.defSize && O.defSize[kid]) || 'M';
  const bleedable = !S.ugly && S.ph(0).hr;
  let auto = false;
  if ((frame === 'bleed' || frame === 'garland') && !bleedable) { frame = tpl === 'fest' ? 'roundel' : (SIGN[kid] === 'print' && tpl === 'reel' ? 'stack' : SIGN[kid]); auto = true; } // auto-mat
  if (auto) window.__auto = frame;
  return { frame, size, auto };
}
const pick = (size, o) => o[size] || o.M;
const loud = (html) => html.replace('<div ', '<div data-loud="1" ');
const cta = (html) => html.replace('<div ', '<div data-cta="1" ');
function fo(S, extra = {}) { return { th: S.th, k: S.k, ...extra }; }
function autoChip(S, x, y) { return pill(x, y, 52, 'rgba(27,23,20,.78)', PAPER, S.k.hi ? 'साफ़ दिखने के लिए फ़्रेम किया' : 'Framed to look sharper', { cls: 'body' + hi(S), size: 26, extra: 'font-weight:600' }); }
// a smaller cousin of a frame, for detail slides and photo memories (ovals crop badly on detail crops)
const detailFrame = (f) => ({ cameo: 'deckle', circle: 'deckle', scallopc: 'scallop' }[f] || f);

// ===================== NEW IN =====================
const NEWIN_R = { feed: { S: { x: 240, y: 168, w: 600, h: 836 }, M: { x: 150, y: 150, w: 780, h: 850 }, L: { x: 72, y: 136, w: 936, h: 864 } },
                  story: { S: { x: 210, y: 364, w: 660, h: 840 }, M: { x: 120, y: 350, w: 840, h: 862 }, L: { x: 60, y: 336, w: 960, h: 880 } } };
function newinFrame(S, R, f) {
  const c = S.copy.newin;
  const cap = f === 'print' ? `<span>${S.collab ? 'new in my wardrobe' : c.label.toLowerCase()} ✦</span><span>${S.collab ? 'gifted' : c.month.toLowerCase()}</span>` : '';
  return framed(f, R, S.ph(0), fo(S, { zoom: S.ugly ? 1.22 : 1, echo: S.ugly, caption: cap, capCls: 'hand' + hi(S), capSize: 44, rot: -1.4, seed: 5 }));
}
TPL.newin = ((old) => (S) => {
  if (S.slide !== 0 && S.slide !== 4 && !(S.slide >= 1 && S.slide <= 3)) return old(S);
  const c = S.copy.newin, th = S.th, k = S.k, { frame, size } = opt(S, 'newin');
  const nm = S.collab ? 'Bandhani Mul Dupatta' : c.name;
  let h = '';
  if (S.slide === 0) {
    let R = pick(size, NEWIN_R.feed);
    if (S.collab) R = { ...R, y: 244, h: R.y + R.h - 244 }; // the label sits above the photo with a 24 px gap
    h += masthead(S, frame === 'print' ? '' : (S.collab ? 'New in my wardrobe' : `${c.label} · ${c.month}`));
    h += newinFrame(S, R, frame);
    const sz = L(S) ? 104 : 128;
    h += `<div class="a disp${hi(S)}" data-fit="3" data-fith="${L(S) ? 268 : 258}" data-min="${L(S) ? 60 : 72}" style="left:72px;top:${L(S) ? 1024 : 1030}px;width:${L(S) ? 640 : 650}px;font-size:${sz}px;color:${th.ink}">${nm}</div>`;
    h += loud(S.collab ? pill(1008, 1062, 60, th.acc, th.onAcc, `at ${C1.brand}`, { anchor: 'right', cls: 'body', size: 28, extra: 'font-weight:600' })
                       : pricePill(S, 1008, 1062, 64, c.price, c.unit, { anchor: 'right' }));
    if (S.collab) h += collabPill(S, 136);
  } else if (S.slide <= 3) {
    const i = S.slide - 1, df = detailFrame(frame);
    const z = [1.0, 1.35, 1.7][i] * (S.ugly ? 1.12 : 1), f = [[50, 50], [40, 55], [62, 45]][i];
    let R = df === 'print' ? { x: 96, y: 76, w: 888, h: 1004 } : { x: 72, y: 72, w: 936, h: 1010 };
    if (S.collab) R = { ...R, y: 180, h: R.y + R.h - 180 };
    h += framed(df, R, S.ph(0), fo(S, { zoom: z, fx: f[0], fy: f[1], rot: [-1.2, 1.0, -0.6][i], seed: 3 + i }));
    h += loud(box(72, 1120, 64, 2, `background:${th.acc}`));
    const det = S.collab ? ['Tied by hand, so soft after one wash', 'Styled with a white kurta and jhumkas', 'Use code RIYA10 at @neel.threads'][i] : c.details[i];
    h += `<div class="a disp${hi(S)}" style="left:72px;top:${L(S) ? 1146 : 1150}px;width:820px;font-size:${L(S) ? 50 : 58}px;line-height:${L(S) ? 1.25 : 1.02};color:${th.ink}">${det}</div>`;
    h += `<div class="a" style="right:72px;top:1180px;opacity:.9">${logo(k, 44, th.ink2)}</div>`;
    if (S.collab) h += collabPill(S, 72);
  } else {
    // How to order: reuse the old slide, then swap its small arch memory for the shop's frame
    const out = old(S).replace(/<div class="ph" style="left:72px;top:1080px;[^]*?<\/div><\/div>/, '').replace(/<div class="a disp" style="left:72px;top:(360|380)px/, '<div data-loud="1" class="a disp" style="left:72px;top:$1px');
    const f = detailFrame(SIGN[S.collab ? 'c1' : k.id]);
    return out.replace('<div class="grain"', framed(f === 'print' ? 'stack' : f, { x: 66, y: 1074, w: 164, h: 210 }, S.ph(0), fo(S, { zoom: 1.1, seed: 9 })) + '<div class="grain"');
  }
  return bgAndGrain(S, h);
})(TPL.newin);

TPL.newinS = (S) => {
  const c = S.copy.newin, th = S.th, k = S.k, { frame, size } = opt(S, 'newin');
  const nm = S.collab ? 'Bandhani Mul Dupatta' : c.name;
  let h = '';
  if (S.collab) {
    h += `<div class="a" style="left:72px;top:262px;display:flex;align-items:center;gap:14px;color:${th.ink}">${avatar(48, S)}<span class="body" style="font-size:32px;font-weight:600">${C1.handle}</span></div>`;
    h += collabPill(S, 334, { kind: S.dealKind });
  } else {
    h += `<div class="a" style="left:72px;top:258px">${wordmark(k, th.ink, 44, 'flex-start')}</div>`;
    if (frame !== 'print') h += `<div class="a lab${hi(S)}" style="right:72px;top:272px;font-size:${L(S) ? 30 : 26}px;color:${th.ink2}">${c.label} · ${c.month}</div>`;
  }
  let RS = pick(size, NEWIN_R.story);
  if (S.collab) RS = { ...RS, y: 442, h: RS.y + RS.h - 442 - (S.dealKind === 'paid' ? 0 : 0) };
  if (S.collab && S.dealKind === 'paid') RS = { ...RS, y: 540, h: RS.h - 98 };
  h += newinFrame(S, RS, frame);
  h += `<div class="a disp${hi(S)}" data-fit="3" data-fith="300" data-min="${L(S) ? 64 : 76}" style="left:72px;top:${L(S) ? 1240 : 1252}px;width:${L(S) ? 660 : 640}px;font-size:${L(S) ? 104 : 124}px;color:${th.ink}">${nm}</div>`;
  h += loud(S.collab ? pill(1008, 1270, 68, th.acc, th.onAcc, rupee('990'), { anchor: 'right', size: 36 }) : pricePill(S, 1008, 1270, 72, c.price, c.unit, { anchor: 'right' }));
  h += cta(statusCta(S, 1580));
  return bgAndGrain(S, h);
};

// ===================== PRODUCT REEL (frame 0 + motion) =====================
const REEL_R = { S: { x: 170, y: 230, w: 740, h: 1130 }, M: { x: 96, y: 168, w: 888, h: 1300 }, L: { x: 48, y: 150, w: 984, h: 1340 } };
TPL.reel = (S) => {
  const c = S.copy.reel, th = S.th, k = S.k, { frame, size, auto } = opt(S, 'reel');
  const beat = S.beat || 0.6667, t = S.t || 0, b = t / beat;
  const p0 = S.ph(0), hr = p0.hr && !S.ugly;
  let AR = frame === 'bleed' ? { x: 0, y: 0, w: 1080, h: 1920 } : pick(size, REEL_R);
  if (S.collab && frame !== 'bleed') AR = { ...AR, y: Math.max(AR.y, 358), h: AR.y + AR.h - Math.max(AR.y, 358) }; // label 250-334, then a 24 px gap
  const SH = [[0, 1.0, 50, 55], [2, 1.4, 40, 62], [4, 1.85, 58, 48], [5, 1.85, 36, 66], [6, 1.45, 62, 40], [7, 2.1, 48, 56], [8, 1.0, 50, 55], [10, 1.6, 44, 60], [12, 1.0, 50, 55]];
  const Z = (z) => (hr ? z : 1 + (z - 1) * 0.4);
  let phase = b < 8 ? 'build' : b < 12 ? 'drop' : 'end';
  if (S.forcePhase) phase = S.forcePhase;
  let si = 0; for (let i = 0; i < SH.length; i++) if (b >= SH[i][0]) si = i;
  const next = SH[si + 1] ? SH[si + 1][0] : 16;
  const [b0, z0, fx, fy] = SH[si];
  let drift = si === 0 ? 1 : 1 + 0.045 * clamp01((b - b0) / Math.max(1, next - b0));
  if (si === SH.length - 1) drift = 1 + 0.04 * (1 - ease((b - 12) / 4));
  const canOpen = hr && (frame === 'scallop' || frame === 'stack');
  let open = !canOpen ? 0 : b < 8 ? 0 : b < 12 ? ease((b - 8) / 0.55) : 1 - easeIO((b - 12) / 0.9);
  const punch = !canOpen && frame !== 'bleed' && b >= 8 && b < 12 ? 1 + 0.06 * (1 - ease(((b - 8) % 1) / 0.8)) : 1;
  const zoom = Z(z0) * drift * punch * (S.ugly ? 1.2 : 1);
  const cam = frame === 'cameo';
  const shadeCss = 'linear-gradient(to bottom, rgba(27,23,20,0) 36%, rgba(27,23,20,.60) 58%, rgba(27,23,20,.86))'; // one shade for all frames: the name always sits on >= 60% ink
  let h = box(0, 0, 1080, 1920, `background:${th.bg}`);
  h += framed(frame, AR, p0, fo(S, { zoom, fx, fy, shade: shadeCss, echo: S.ugly, seed: 4 }));
  if (open > 0) {
    const r = { x: AR.x * (1 - open), y: AR.y * (1 - open), w: AR.w + (1080 - AR.w) * open, h: AR.h + (1920 - AR.h) * open };
    h += `<div class="a" style="left:0;top:0;opacity:${clamp01(open * 4)}">` + photo(p0, { ...r, zoom, fx, fy, ground: th.ground, extra: `border-radius:${24 * (1 - open)}px` }) +
      box(r.x, r.y + r.h * 0.5, r.w, r.h * 0.5, 'background:linear-gradient(to bottom, rgba(27,23,20,0), rgba(27,23,20,.42) 45%, rgba(27,23,20,.74))') + box(0, 0, 1080, 420, `background:linear-gradient(to top, rgba(27,23,20,0), rgba(27,23,20,${0.4 * open}))`) + '</div>';
  }
  // name + price on the photo's shade; the oval centres them where it is widest enough
  const nmName = S.collab ? 'Bandhani Mul Dupatta' : c.name;
  const nmSize = L(S) ? (nmName.length > 14 ? 96 : 112) : (nmName.length > 16 ? (cam ? 108 : 124) : 140);
  const foot = frame === 'bleed' ? (S.target === 'reel' ? 1340 : 1440) : AR.y + AR.h - (cam ? AR.h * 0.17 : 128);
  const NX = cam ? AR.x + AR.w * 0.15 : Math.max(AR.x + 54, 120), NW = cam ? AR.w * 0.7 : Math.min(690, AR.w - 108);
  const align = cam ? 'center' : 'left';
  const showWord = phase === 'build' && b >= 2;
  h += `<div data-onphoto="shade" class="a disp${hi(S)}" style="left:${NX}px;top:${foot - 108 - 300}px;width:${NW}px;height:300px;display:flex;align-items:flex-end;justify-content:${align};text-align:${align};font-size:${nmSize}px;color:${PAPER};opacity:${showWord ? 0 : 1}"><div>${nmName}</div></div>`;
  if (showWord) {
    const wi = Math.min(2, Math.floor((b - 2) / 2)), word = (S.collab ? ['Tied by hand', 'Soft mul cotton', 'Code RIYA10'] : c.words)[wi];
    const local = (b - 2 - wi * 2) * beat;
    h += `<div data-onphoto="shade" class="a${hi(S) ? ' body hi' : ' disp'}" style="left:${NX}px;top:${foot - 108 - 300}px;width:${NW}px;height:300px;display:flex;align-items:flex-end;justify-content:${align};font-size:${L(S) ? 92 : 112}px;line-height:1;${L(S) ? 'font-weight:600;' : ''}color:${PAPER};opacity:${clamp01(local / 0.22)};transform:translateY(${(28 * (1 - ease(local / 0.32))).toFixed(1)}px)">${word}</div>`; // fix pass: whole words fade and rise, never typed letter by letter
  }
  const sp = (b - 8) * beat, ppS = phase === 'drop' ? (sp < 0.05 ? 0.7 : Math.max(0.7, spring(Math.min(1, sp / 0.5)))) : 1;
  h += loud(pricePill(S, cam ? 540 : NX, foot - 72, 72, S.collab ? '990' : c.price, S.collab ? '' : c.unit, { anchor: cam ? 'center' : 'left', extra: `transform:${cam ? 'translateX(-50%) ' : ''}scale(${ppS});transform-origin:${cam ? 'center' : 'left'} center;box-shadow:0 8px 24px rgba(0,0,0,.2)` }));
  if (open > 0.02) h += `<div class="a" style="left:0;width:1080px;top:${(S.collab ? 360 : 250) - 20 * (1 - open)}px;display:flex;justify-content:center;opacity:${open}" data-onphoto="shade">${wordmark(k, PAPER, 60)}</div>`;
  const ctaTxt = S.collab ? `Get yours at ${C1.brand} · code RIYA10` : (S.target === 'ig' ? c.ctaIg : c.cta);
  const pulse = b >= 13 && b < 14.2 ? 1 + 0.07 * Math.sin(Math.PI * clamp01((b - 13) / 1.2)) : 1;
  const ctaY = S.target === 'reel' ? Math.min(1380, AR.y + AR.h - 32) : frame === 'bleed' ? 1548 : Math.max(1500, AR.y + AR.h + 30);
  const onPh = frame === 'bleed' || open > 0.5;
  h += cta(pill(495, ctaY, 84, onPh ? PAPER : th.acc, onPh ? INK : th.onAcc, ctaTxt, { anchor: 'center', cls: 'body' + hi(S), size: L(S) ? 34 : 32, extra: `font-weight:600;transform:translateX(-50%) scale(${pulse});box-shadow:0 8px 24px rgba(0,0,0,.14)` }));
  if (frame !== 'bleed' && open < 0.98 && S.target !== 'reel') h += `<div class="a" style="left:0;width:1080px;top:${Math.min(1612, Math.max(1604, AR.y + AR.h + 122))}px;display:flex;justify-content:center;opacity:${1 - open}">${S.collab ? `<div style="display:flex;align-items:center;gap:14px;color:${th.ink}">${avatar(44, S)}<span class="body" style="font-size:32px;font-weight:600">${C1.handle}</span></div>` : wordmark(k, th.ink, 38)}</div>`;
  if (frame === 'bleed' && S.target !== 'reel') h += `<div class="a" style="left:72px;top:262px;background:rgba(27,23,20,.62);padding:10px 22px 10px 16px;border-radius:40px">${wordmark(k, PAPER, 38, 'flex-start')}</div>`;
  if (auto && S.ugly) h += autoChip(S, 72, 262);
  if (S.collab) h += collabPill(S, 250);
  return h + grain(0.05);
};

// ===================== PRICE LIST (band photo frames; size S = no band, L = tall band, only when the rows still fit) =====================
TPL.prices = (S) => {
  const c = S.copy.prices, th = S.th, k = S.k, { frame, size } = opt(S, 'prices');
  const story = S.fmt === 'story';
  let secs = c.sections;
  if (story && k.id === 'k1') secs = [secs[0], secs[2]]; // frame 1 of 2 (8 rows)
  const nRows = secs.reduce((a, s) => a + s[1].length, 0);
  const order = ['S', 'M', 'L'];
  let sz = size; // the rows win: if the rows would set under 30 px, the band steps down (L -> M -> none)
  const fsFor = (z) => { const top = (story ? 270 : 72) + (z === 'S' ? 84 : (story ? { M: 360, L: 500 }[z] + 50 : { M: 300, L: 410 }[z] + 44)) + (z !== 'S' ? (story ? 96 : 84) : 96) * (L(S) ? 1.22 : 0.95) + 108;
    const av = (story ? 1440 : 1222) - top - secs.length * (L(S) ? 72 : 66); const pt = Math.min(story ? 92 : 84, Math.floor(av / (nRows + secs.reduce((a, s) => a + s[1].filter(r => r[2]).length * 0.5, 0)))); return Math.min(story ? 44 : 40, Math.round(pt * (L(S) ? 0.5 : 0.56))); };
  while (sz !== 'S' && fsFor(sz) < 30) sz = order[order.indexOf(sz) - 1];
  let h = '', y = story ? 270 : 72;
  if (sz !== 'S') {
    const bh = story ? { M: 360, L: 500 }[sz] : { M: 300, L: 410 }[sz];
    const R = frame === 'scallop' ? { x: 60, y: y - 12, w: 960, h: bh + 24 } : frame === 'print' ? { x: 72, y, w: 936, h: bh } : { x: 66, y: y - 6, w: 948, h: bh + 12 };
    h += framed(frame, R, S.ph(0), fo(S, { zoom: S.ugly ? 1.3 : 1.05, rot: 0, seed: 8 }));
    y += bh + (story ? 50 : 44);
  } else { h += `<div class="a" style="left:0;width:${S.W}px;top:${y}px;display:flex;justify-content:center">${logo(k, 64, th.acc)}</div>`; y += 84; }
  const msz = sz !== 'S' ? (story ? 96 : 84) : 96;
  h += `<div class="a disp${hi(S)}" style="left:0;width:${S.W}px;top:${y}px;text-align:center;font-size:${msz}px;color:${th.ink}">${k.name}</div>`;
  y += msz * (L(S) ? 1.22 : 0.95) + 20;
  h += box(S.W / 2 - 120, y, 240, 2, `background:${th.ink}`); y += 24;
  h += `<div class="a lab${hi(S)}" style="left:0;width:${S.W}px;top:${y}px;text-align:center;font-size:${L(S) ? 30 : 26}px;color:${th.ink2}">${c.title} · ${c.sub}</div>`;
  y += 64;
  const bottom = story ? 1440 : 1278 - 56, headH = L(S) ? 72 : 66;
  const avail = bottom - y - secs.length * headH;
  const pitch = Math.min(story ? 92 : 84, Math.floor(avail / (nRows + secs.reduce((a, s) => a + s[1].filter(r => r[2]).length * 0.5, 0))));
  const fs = Math.min(story ? 44 : 40, Math.round(pitch * (L(S) ? 0.5 : 0.56)));
  const dot = `background-image:radial-gradient(circle, ${th.dark ? 'rgba(246,241,233,.35)' : 'rgba(27,23,20,.28)'} 1.6px, transparent 1.9px);background-size:12px 6px;background-repeat:repeat-x;background-position:0 50%`;
  secs.forEach(([head, rows], si) => {
    h += `<div class="a" style="left:96px;top:${y + headH - 44}px;display:flex;align-items:center;gap:16px">` + (si === 0 ? loud(`<div style="width:32px;height:3px;background:${th.acc}"></div>`) : `<div style="width:32px;height:3px;background:${th.acc}"></div>`) + `<div class="lab${hi(S)}" style="font-size:${L(S) ? 30 : 26}px;color:${th.ink}">${head}</div></div>`;
    y += headH;
    rows.forEach((r) => {
      const sub = r[2] ? `<div class="body${hi(S)}" style="font-size:${Math.max(26, Math.round(fs * 0.72))}px;color:${th.ink2};margin-top:-2px">${r[2]}</div>` : '';
      h += `<div class="a" style="left:96px;top:${y}px;width:888px;height:${pitch * (r[2] ? 1.5 : 1)}px;display:flex;flex-direction:column;justify-content:center">` +
        `<div style="display:flex;align-items:baseline;gap:14px"><span class="body${hi(S)}" style="font-size:${fs}px;color:${th.ink};white-space:nowrap">${r[0]}</span><span style="flex:1;height:${fs * 0.5}px;${dot}"></span><span class="num" style="font-size:${fs}px;color:${th.ink}">${rupee(r[1])}</span></div>${sub}</div>`;
      y += pitch * (r[2] ? 1.5 : 1);
    });
  });
  if (!story) h += `<div class="a body${hi(S)}" style="left:0;width:${S.W}px;top:${1278 - 40}px;text-align:center;font-size:${L(S) ? 30 : 28}px;color:${th.ink2}">${c.note} &nbsp;·&nbsp; <span class="num" style="font-size:1em;font-weight:500">${L(S) ? 'व्हाट्सऐप' : 'WhatsApp'} ${k.wa}</span></div>`;
  else {
    h += `<div class="a body${hi(S)}" style="left:0;width:${S.W}px;top:1470px;text-align:center;font-size:${L(S) ? 32 : 30}px;color:${th.ink2}">${c.note}</div>`;
    h += cta(pill(540, 1560, 76, th.acc, th.onAcc, `${L(S) ? 'व्हाट्सऐप' : 'WhatsApp'} &nbsp;${k.wa}`, { anchor: 'center', cls: 'num', size: 34 }));
    if (k.id === 'k1') h += `<div class="a num" style="right:72px;top:1582px;font-size:30px;color:${th.ink2}">1/2</div>`;
  }
  return bgAndGrain(S, h);
};

// ===================== OFFER =====================
// The photo grows: M (default) is ~1.3x the round-1 circle, L runs near full width. At M and L the end date joins the kicker.
const OFFER_L = { // number glyph bottom ~ num + 0.85 numS; the frame ring starts 24 px above it, so the number touches the ring, never the photo
  story: { S: { wm: 262, kick: 338, num: 400, numS: 400, cir: 730, d: 570, title: 1346, ends: 1490, cta: 1560, tl: 2 },
           M: { wm: 250, kick: 322, num: 356, numS: 340, cir: 622, d: 740, title: 1384, ends: 0, cta: 1572, tl: 2 },
           L: { wm: 250, kick: 322, num: 384, numS: 260, cir: 574, d: 900, title: 1494, ends: 0, cta: 1572, tl: 1 } }, // fix pass: smaller number, clear of the kicker
  reel:  { S: { wm: 236, kick: 312, num: 372, numS: 380, cir: 690, d: 530, title: 1250, ends: 0, cta: 1392, tl: 2 },
           M: { wm: 236, kick: 308, num: 340, numS: 320, cir: 590, d: 680, title: 1290, ends: 0, cta: 1384, tl: 1 },
           L: { wm: 236, kick: 308, num: 368, numS: 250, cir: 556, d: 740, title: 1310, ends: 0, cta: 1400, tl: 1 } },
  feed:  { S: { wm: 84, kick: 146, num: 214, numS: 260, cir: 462, d: 420, title: 940, ends: 1100, cta: 1168, tl: 2 },
           M: { wm: 76, kick: 136, num: 184, numS: 240, cir: 366, d: 590, title: 984, ends: 0, cta: 1180, tl: 2 },
           L: { wm: 72, kick: 130, num: 170, numS: 210, cir: 326, d: 760, title: 1112, ends: 0, cta: 1200, tl: 1 } },
};
TPL.offer = (S) => {
  const c = S.copy.offer, th = S.th, k = S.k, { frame, size } = opt(S, 'offer');
  const story = S.fmt === 'story', reel = S.target === 'reel';
  const t = S.t ?? 99, beat = S.beat || 0.48, bar = beat * 4;
  const Lo = pick(size, OFFER_L[story ? (reel ? 'reel' : 'story') : 'feed']);
  const ins = story ? 48 : 40, n = parseInt(c.big), cx = S.W / 2, d = Lo.d;
  const isReel = S.drop != null, since = isReel && t >= S.drop ? t - S.drop : -1, endAt = S.drop + 2 * bar;
  const p0hr = S.ph(0).hr && !S.ugly;
  const brk = !isReel || !p0hr ? 0 : since < 0 ? 0 : t < endAt ? ease(since / 0.35) : 1 - easeIO((t - endAt) / 0.4);
  const grow = !isReel || p0hr ? 0 : since < 0 ? 0 : t < endAt ? ease(since / 0.35) : 1 - easeIO((t - endAt) / 0.4);
  let h = box(ins, ins, S.W - 2 * ins, S.H - 2 * ins, `border:2px solid ${th.acc}`);
  const shn = clamp01((t - 1.0) / 0.9);
  if (shn > 0 && shn < 1) h += box(ins - 1, ins - 1, S.W - 2 * ins + 2, S.H - 2 * ins + 2, `border:4px solid transparent;background:linear-gradient(115deg, transparent ${shn * 140 - 30}%, rgba(255,255,255,.95) ${shn * 140 - 15}%, transparent ${shn * 140}%) border-box;-webkit-mask:linear-gradient(#000 0 0) padding-box exclude, linear-gradient(#000 0 0);mask:linear-gradient(#000 0 0) padding-box exclude, linear-gradient(#000 0 0)`);
  h += `<div class="a" style="left:0;width:${S.W}px;top:${Lo.wm}px;display:flex;justify-content:center;opacity:${1 - brk}">${wordmark(k, th.ink, story ? 44 : 36)}</div>`;
  const kick = Lo.ends || frame === 'ticket' ? c.kicker : `${c.kicker} · ${c.ends}`;
  h += `<div class="a lab${hi(S)}" style="left:0;width:${S.W}px;top:${Lo.kick}px;text-align:center;font-size:${L(S) ? 30 : 26}px;color:${th.ink2};opacity:${1 - brk}">${kick}</div>`;
  const seg = beat * 2, pi = since < 0 || t >= endAt + 0.4 ? 0 : Math.floor(since / seg) % 3;
  const zin = since < 0 ? 1 : 1.08 - 0.08 * ease((since % seg) / 0.45);
  // fix pass: a soft photo no longer grows up into the number (it sat on the photo for the whole drop); the photo swaps on the beat
  // and the number pulses instead. The punch keeps the frame's top edge fixed, so the ring never reaches the number.
  const punch = isReel && !p0hr && since >= 0 && t < endAt ? 1 + 0.035 * (1 - ease((since % seg) / 0.3)) : 1;
  const rectF = frame === 'ticket' || frame === 'stamp';
  const glyphB = Lo.num + Lo.numS * 0.85;
  const R = rectF ? { x: cx - d / 2, y: glyphB + 12, w: d, h: Lo.cir + d - glyphB - 12 } : { x: cx - d / 2, y: Lo.cir, w: d, h: d };
  const stub = frame === 'ticket' ? `<div class="lab${hi(S)}" style="font-size:${L(S) ? 32 : 28}px;color:${INK}">${c.ends}</div>` : '';
  h += `<div class="a" style="left:0;top:0;width:1080px;height:${S.H}px;transform:scale(${punch});transform-origin:${cx}px ${R.y}px;opacity:${1 - clamp01(brk * 3)}">` +
    framed(frame, R, S.ph(pi), fo(S, { zoom: (S.ugly ? 1.25 : 1) * zin, stub, fyLine: 0.8, rot: frame === 'stamp' ? 2 : 0, echo: S.ugly })) + '</div>';
  if (brk > 0) {
    const B = { x: ins + 2, y: ins + 2, w: S.W - 2 * ins - 4, h: R.y + R.h - ins - 2 };
    const Q = { x: R.x + (B.x - R.x) * brk, y: R.y + (B.y - R.y) * brk, w: R.w + (B.w - R.w) * brk, h: R.h + (B.h - R.h) * brk };
    h += `<div class="a" style="left:0;top:0;opacity:${clamp01(brk * 3)}">` + photo(S.ph(pi), { ...Q, zoom: zin, ground: th.ground, extra: `border-radius:${(d / 2) * (1 - brk)}px` }) +
      box(Q.x, Q.y, Q.w, Q.h, `background:linear-gradient(to bottom, rgba(27,23,20,${0.42 * brk}), rgba(27,23,20,${0.12 * brk}) 45%, rgba(27,23,20,${0.30 * brk}))`) + '</div>';
  }
  const pulse = (since >= 0 && t < endAt ? 1 + 0.035 * Math.max(0, 1 - (since % seg) / 0.3) : 1) * (isReel && t < 0.5 ? 1.04 - 0.04 * ease(t / 0.5) : 1);
  const off = L(S) ? `<span style="font-family:'Tiro Devanagari Hindi';font-size:.36em;margin-left:.16em;position:relative;top:-.02em">${c.off}</span>`
                   : `<span style="font-family:'Inter Tight';font-weight:600;font-size:max(26px, .15em);letter-spacing:.12em;vertical-align:top;position:relative;top:.42em;margin-left:.06em">${c.off}</span>`;
  h += loud(`<div ${brk > 0.5 ? 'data-onphoto="shade" ' : ''}class="a disp" style="left:0;width:${S.W}px;top:${Lo.num + 60 * brk}px;text-align:center;font-size:${Lo.numS}px;line-height:.82;letter-spacing:-.03em;color:${brk > 0.5 ? PAPER : th.ink};white-space:nowrap;transform:scale(${pulse});${brk > 0.5 ? 'text-shadow:0 6px 30px rgba(0,0,0,.25);' : ''}${th.dark ? '' : 'text-shadow:0 0 1px ' + th.bg + ';'}">${n}%${off}</div>`);
  const tw = reel ? 690 : 780;
  h += `<div class="a disp${hi(S)}" data-fit="${Lo.tl}" data-min="${Lo.tl === 1 ? 40 : 48}" style="left:${reel ? 495 - tw / 2 : (S.W - tw) / 2}px;width:${tw}px;top:${Lo.title}px;text-align:center;font-size:${story ? (L(S) ? 62 : 70) : (L(S) ? 54 : 60)}px;color:${th.ink}">${c.title}</div>`;
  if (Lo.ends && frame !== 'ticket') h += `<div class="a body${hi(S)}" style="left:0;width:${S.W}px;top:${Lo.ends}px;text-align:center;font-size:${L(S) ? 36 : 34}px;color:${th.ink2}">${c.ends}</div>`;
  const ctaS = isReel && t >= endAt + 0.2 && t < endAt + 1.2 ? 1 + 0.06 * Math.sin(Math.PI * clamp01((t - endAt - 0.2) / 1.0)) : 1;
  h += cta(pill(reel ? 495 : S.W / 2, Lo.cta, story ? 80 : 72, th.acc, th.onAcc, `${c.cta} &nbsp;<span class="num" style="font-weight:500">${k.wa}</span>`, { anchor: 'center', cls: 'body' + hi(S), size: story ? 34 : 30, extra: `font-weight:600;transform:translateX(-50%) scale(${ctaS})` }));
  if (isReel && story) {
    const up = ease((t - endAt) / 0.35), down = easeIO((t - (endAt + bar - beat * 1.1)) / (beat * 0.9)), e = clamp01(up - down);
    if (e > 0.005) {
      const TOP = 880, y = 1920 - (1920 - TOP) * e; // fix pass: the card rises higher so its number and wordmark end above the Reels caption line (y 1482)
      h += `<div class="a" data-cover="1" style="left:${ins + 2}px;top:${y}px;width:${S.W - 2 * ins - 4}px;height:${1920 - ins - 2 - TOP}px;background:${k.acc};border-radius:40px 40px 0 0;box-shadow:0 -20px 60px rgba(0,0,0,.18)"></div>`;
      h += `<div class="a" data-onphoto="card" style="left:0;top:${y + 64}px;width:990px;text-align:center;color:${PAPER}"><div class="lab${hi(S)}" style="font-size:${L(S) ? 32 : 28}px;opacity:.85">${c.ends}</div>` +
        `<div class="disp${hi(S)}" style="font-size:${L(S) ? 84 : 96}px;margin-top:18px">${c.cta}</div><div style="display:flex;justify-content:center;margin-top:36px"><div class="num" style="height:92px;padding:0 44px;border-radius:46px;background:${PAPER};color:${INK};font-size:46px;display:flex;align-items:center">${L(S) ? 'व्हाट्सऐप' : 'WhatsApp'}&nbsp; ${k.wa}</div></div>` +
        `<div style="display:flex;justify-content:center;margin-top:44px">${wordmark(k, PAPER, 40)}</div></div>`;
    }
  }
  return bgAndGrain(S, h);
};

// ===================== CUSTOMER LOVE (chat-card treatment + end-slide photo) =====================
TPL.love = ((old) => (S) => {
  const { frame } = opt(S, 'love'), c = S.copy.love, th = S.th, k = S.k;
  if (S.slide === 2) {
    let out = old(S).replace(/<div class="ph" style="left:390px;top:790px;[^]*?<\/div><\/div>/, '').replace('<div class="a num" style="left:0;width:1080px;top:620px;', '<div data-loud="1" class="a num" style="left:0;width:1080px;top:620px;');
    const f = SIGN[k.id];
    return out.replace('<div class="grain"', framed(f, f === 'cameo' ? { x: 380, y: 770, w: 320, h: 410 } : { x: 370, y: 780, w: 340, h: 400 }, S.ph(0), fo(S, { zoom: 1.05, rot: -2, seed: 6 })) + '<div class="grain"');
  }
  if (S.slide === 0) return old(S).replace('<div class="disp" style="font-size:300px;line-height:.62;height:150px;color:', '<div data-loud="1" class="disp" style="font-size:300px;line-height:.62;height:150px;margin-left:-4px!important;color:');
  if (S.slide === 1 && frame === 'print') return old(S).replace('<div class="a" style="left:80px;top:110px;', '<div data-loud="1" class="a" style="left:80px;top:110px;');
  let h = '';
  [[c.chats[0], 80, 110, 0], [c.chats[1], 196, 580, 1]].forEach(([lines, x, y, ci]) => {
    const shot = `<div style="border-radius:${frame === 'deckle' ? 0 : 14}px;overflow:hidden">${chatShot(lines, 800, S, ci)}</div>`;
    if (frame === 'stack') {
      h += box(x + 22, y + 22, 800, 380, `border-radius:20px;background:${th.mat}`);
      h += `<div ${ci ? '' : 'data-loud="1"'} class="a" style="left:${x}px;top:${y}px;box-shadow:0 22px 50px rgba(27,23,20,.16);border-radius:14px">${shot}</div>`;
    } else {
      h += `<div ${ci ? '' : 'data-loud="1"'} class="a" style="left:${x}px;top:${y}px;${sh(.18, 10, 22)}"><div style="clip-path:path('${decklePath(800, 420, 8, 3 + ci)}');width:800px">${shot}</div></div>`;
    }
  });
  h += `<div class="a hand${hi(S)}" style="left:72px;top:1140px;font-size:${L(S) ? 48 : 56}px;color:${th.ink2}">${L(S) ? 'सीधे हमारे व्हाट्सऐप से' : (k.id === 'k1' ? 'straight from our WhatsApp' : 'straight from our DMs')}</div>`;
  h += `<div class="a" style="right:72px;top:1150px">${logo(k, 56, th.ink2)}</div>`;
  return bgAndGrain(S, h);
})(TPL.love);

// ===================== RESTOCK =====================
const RESTOCK_R = { story: { S: { x: 230, y: 430, w: 620, h: 760 }, M: { x: 150, y: 410, w: 780, h: 870 }, L: { x: 72, y: 390, w: 936, h: 900 } },
                    feed: { S: { x: 250, y: 150, w: 580, h: 700 }, M: { x: 170, y: 136, w: 740, h: 780 }, L: { x: 96, y: 126, w: 888, h: 800 } } };
TPL.restock = (S) => {
  const c = S.copy.restock, th = S.th, k = S.k, { frame, size, auto } = opt(S, 'restock');
  const story = S.fmt === 'story', t = S.t ?? 99;
  const full = frame === 'bleed';
  const textCol = full ? PAPER : th.ink;
  let h = '';
  if (full) {
    h += photo(S.ph(0), { x: 0, y: 0, w: S.W, h: S.H, zoom: 1.0 + 0.02 * clamp01(t / 4), ground: th.ground });
    h += box(0, S.H - (story ? 900 : 640), S.W, story ? 900 : 640, 'background:linear-gradient(to bottom, rgba(27,23,20,0), rgba(27,23,20,.45) 45%, rgba(27,23,20,.78))');
    h += box(0, 0, S.W, story ? 520 : 300, 'background:linear-gradient(to top, rgba(27,23,20,0), rgba(27,23,20,.32))');
  } else {
    h += box(0, 0, S.W, S.H, `background:${th.bg}`);
    h += framed(frame, pick(size, RESTOCK_R[story ? 'story' : 'feed']), S.ph(0), fo(S, { zoom: S.ugly ? 1.25 : 1.08, echo: S.ugly, rot: 1.6, seed: 12 }));
  }
  h += `<div class="a" style="left:72px;top:${story ? 262 : 72}px;${full ? 'background:rgba(27,23,20,.62);padding:10px 22px 10px 16px;border-radius:40px' : ''}">${wordmark(k, textCol, story ? 40 : 34, 'flex-start')}</div>`;
  const D = story ? 360 : 300, sx = S.W - 100 - D, sy = story ? 330 : 120;
  const p = clamp01((t - 0.2) / 0.55), sc = t >= 99 ? 1 : (p <= 0 ? 1.2 : 1 + 0.2 * (1 - spring(p))), rot = t >= 99 ? -4 : -4 + 4 * (1 - spring(p));
  const ringCol = PAPER, disc = th.dark && !full && S.look === 'bold' ? INK : k.acc;
  h += loud(`<div class="a" data-onphoto="disc" style="left:${sx}px;top:${sy}px;width:${D}px;height:${D}px;transform:rotate(${rot}deg) scale(${sc});opacity:${t >= 99 ? 1 : clamp01(p * 3)}">` +
    `<div class="a" style="inset:0;border-radius:50%;background:${disc};box-shadow:0 0 0 6px ${PAPER},0 14px 40px rgba(0,0,0,.25)"></div>` +
    `<div class="a" style="inset:${D * 0.17}px;border-radius:50%;border:2px solid rgba(246,241,233,.55)"></div>` +
    ringText(D, c.ring, ringCol, story ? 32 : 26, L(S) ? 'Mukta' : "'Inter Tight'", 600, 0, L(S)) +
    `<div class="a ${L(S) ? 'body hi' : 'disp'}" style="inset:0;display:flex;align-items:center;justify-content:center;text-align:center;font-size:${L(S) ? (story ? 50 : 42) : (c.word.length > 4 ? (story ? 76 : 62) : (story ? 92 : 76))}px;${L(S) ? 'font-weight:700;line-height:1.15;' : 'line-height:.9;'}color:${ringCol};padding:${D * 0.2}px">${c.word}</div></div>`);
  const yS = story ? 1330 : (full ? 950 : 962);
  h += `<div ${full ? 'data-onphoto="shade" ' : ''}class="a disp${hi(S)}" data-fit="2" data-min="56" style="left:72px;top:${yS}px;width:${story ? 900 : 936}px;font-size:${story ? (L(S) ? 76 : 88) : (L(S) ? 66 : 76)}px;color:${textCol}">${c.sub}</div>`;
  const yN = story ? 1546 : 1196;
  h += `<div ${full ? 'data-onphoto="shade" ' : ''}class="a" style="left:72px;top:${yN}px;display:flex;align-items:center;gap:20px"><span class="body${hi(S)}" style="font-size:${story ? 38 : 36}px;font-weight:600;color:${textCol}">${c.name}</span>` +
    `<span class="pill num" style="position:relative;height:60px;padding:0 26px;border-radius:30px;background:${full ? PAPER : 'transparent'};border:2px solid ${full ? PAPER : th.ink};color:${full ? INK : th.ink};font-size:33px">${rupee(c.price)}<span style="font-weight:500;margin-left:10px;opacity:.8;font-size:.85em${L(S) ? ';font-family:Mukta' : ''}">${c.unit}</span></span></div>`;
  if (auto && S.ugly) h += autoChip(S, 72, story ? 332 : 1270); // fix pass: under the wordmark, never over the name row
  return h + grain(0.05);
};

// ===================== BEFORE / AFTER (feed cover treatments) =====================
TPL.ba = ((old) => (S) => {
  const { frame } = opt(S, 'ba');
  if (S.fmt !== 'story' && S.slide === 1) return old(S).replace('<div class="pill num" style="right:72px;top:1060px', '<div data-loud="1" class="pill num" style="right:72px;top:1060px');
  if (S.fmt === 'story') return old(S).replace('<div class="pill num" style="position:relative;height:64px', '<div data-loud="1" class="pill num" style="position:relative;height:64px');
  if (S.fmt === 'story' || S.slide !== 0) return old(S);
  if (frame === 'split') return old(S).replace('<div class="a" style="left:510px;top:645px', '<div data-loud="1" class="a" style="left:510px;top:645px');
  const c = S.copy.ba, th = S.th, k = S.k;
  const tag = (x, y, s, anchor) => pill(x, y, 56, 'rgba(27,23,20,.82)', PAPER, s, { anchor, cls: 'lab' + hi(S), size: L(S) ? 30 : 26 });
  let h = masthead(S, '');
  if (frame === 'diptych') {
    h += photo(S.ph(0), { x: 72, y: 170, w: 456, h: 880, zoom: 1.15, fx: 50, ground: th.ground, extra: 'border-radius:24px 0 0 24px' });
    h += photo(S.ph(1), { x: 552, y: 170, w: 456, h: 880, zoom: 1.15, fx: 50, ground: th.ground, extra: 'border-radius:0 24px 24px 0' });
    h += tag(96, 194, c.before, 'left') + tag(984, 194, c.after, 'right');
  } else {
    h += framed('print', { x: 96, y: 180, w: 440, h: 560 }, S.ph(0), fo(S, { rot: -5, zoom: 1.2 }));
    h += tag(130, 214, c.before, 'left');
    h += framed('print', { x: 400, y: 330, w: 600, h: 740 }, S.ph(1), fo(S, { rot: 2.5, zoom: 1.1 }));
    h += tag(950, 370, c.after, 'right');
  }
  h += `<div class="a" style="left:72px;top:1090px;width:640px"><div class="disp${hi(S)}" style="font-size:${L(S) ? 72 : 76}px;color:${th.ink}">${c.service}</div><div class="body${hi(S)}" style="margin-top:14px;font-size:34px;color:${th.ink2}">${c.note}</div></div>`;
  h += loud(pricePill(S, 1008, 1110, 64, c.price, c.unit, { anchor: 'right' }));
  return bgAndGrain(S, h);
})(TPL.ba);

// ===================== FESTIVAL + ORDER: three non-arch compositions =====================
const FEST_R = {
  feed: { tag: { x: 340, y: 180, w: 400, h: 600 }, stamp: { x: 300, y: 130, w: 480, h: 620 }, roundel: { x: 240, y: 110, w: 600, h: 600 }, garland: { x: 0, y: 0, w: 1080, h: 790 } },
  story: { tag: { x: 300, y: 420, w: 480, h: 700 }, stamp: { x: 250, y: 380, w: 580, h: 740 }, roundel: { x: 170, y: 400, w: 740, h: 740 }, garland: { x: 0, y: 0, w: 1080, h: 1150 } },
};
const scaleR = (R, s, maxB) => { const w = R.w * s, h = R.h * s; const y = Math.max(R.y - (h - R.h) / 2, 96); return { x: R.x + (R.w - w) / 2, y, w, h: Math.min(h, maxB - y) }; };
function festArt(S, story) {
  const c = S.copy.fest, th = S.th, { frame, size } = opt(S, 'fest');
  const base = FEST_R[story ? 'story' : 'feed'][frame];
  const s = frame === 'garland' ? 1 : { S: 0.84, M: 1, L: 1.14 }[size] || 1;
  let R = frame === 'garland' ? { ...base, h: base.h + { S: -90, M: 0, L: 40 }[size] } : scaleR(base, s, story ? 1170 : 815);
  if (frame === 'roundel') R.h = R.w;
  let h = '';
  // light motif in the free corners (never behind the photo)
  if (frame === 'tag' || frame === 'stamp') {
    const m = motif(c.occasion === 'toran' ? 'kites' : c.occasion, th.acc, 1080, story ? 1200 : 820, { x: -999, y: -999, w: 0, h: 0 });
    h += `<div class="a" style="left:0;top:${story ? 300 : 0}px;width:1080px;height:${story ? 900 : 820}px;opacity:.9">${m.replace(/<circle[^>]*r="(2\.5|4\.5)"[^>]*\/>/g, '')}</div>`;
  }
  if (frame === 'tag') h += framed('tag', R, S.ph(0), fo(S, { zoom: S.ugly ? 1.25 : 1.05, rot: 3, echo: S.ugly }));
  if (frame === 'stamp') {
    h += framed('stamp', R, S.ph(0), fo(S, { zoom: S.ugly ? 1.25 : 1.05, rot: -2, echo: S.ugly }));
    const D = story ? 250 : 210, px0 = R.x + R.w - D * 0.62, py0 = R.y + R.h - D * 0.7;
    const pm = (S.k.hi ? `${S.k.city} • ` : `${S.k.city.toUpperCase()} · `) + (c.occasion === 'kites' ? '14 JAN' : c.occasion === 'christmas' ? '25 DEC' : '31 DEC');
    h += `<div class="a" style="left:${px0}px;top:${py0}px;width:${D}px;height:${D}px;transform:rotate(-14deg);opacity:.92">` +
      `<div class="a" style="inset:0;border-radius:50%;border:3px solid ${th.acc}"></div><div class="a" style="inset:${D * 0.25}px;border-radius:50%;border:2px solid ${th.acc}"></div>` +
      ringText(D, pm + ' · ' + pm + ' · ', th.acc, 26, S.k.hi ? 'Mukta' : "'Inter Tight'", 600, 0, S.k.hi) + `<div class="a" style="inset:0;display:flex;align-items:center;justify-content:center">${logo(S.k, D * 0.34, th.acc)}</div></div>`;
    h += `<svg class="a" style="left:${px0 - 300}px;top:${py0 + D * 0.3}px;overflow:visible" width="10" height="10"><path d="M0 0 q40 -16 80 0 t80 0 t80 0 t80 0 M0 26 q40 -16 80 0 t80 0 t80 0 t80 0 M0 52 q40 -16 80 0 t80 0 t80 0 t80 0" stroke="${th.acc}" stroke-width="2.5" fill="none" opacity=".75"/></svg>`;
  }
  if (frame === 'roundel') h += framed('roundel', R, S.ph(0), fo(S, { zoom: S.ugly ? 1.25 : 1.1, occasion: c.occasion, echo: S.ugly }));
  if (frame === 'garland') h += framed('garland', R, S.ph(0), fo(S, { zoom: 1.05, occasion: c.occasion }));
  return { h: `<div class="a" data-loud="1" style="left:0;top:0;width:1px;height:1px">${h}</div>`, R, frame };
}
TPL.fest = (S) => {
  const c = S.copy.fest, th = S.th, k = S.k;
  const { h: art, R, frame } = festArt(S, false);
  const top = Math.max(838, R.y + R.h + 40);
  let h = art + `<div class="a" style="left:72px;top:${top}px;width:936px;display:flex;flex-direction:column;align-items:center;text-align:center">` +
    `<div class="disp${hi(S)}" data-fit="2" data-min="72" style="font-size:${L(S) ? 100 : 112}px;color:${th.ink};width:936px">${c.greet}</div>` +
    `<div class="body${hi(S)}" style="margin-top:${L(S) ? 14 : 26}px;font-size:38px;color:${th.ink}">${c.order}</div>` +
    `<div class="lab${hi(S)}" style="margin-top:12px;font-size:${L(S) ? 30 : 26}px;color:${th.ink2}">${L(S) ? 'व्हाट्सऐप' : 'WhatsApp'} <span class="num" style="letter-spacing:.04em">${k.wa}</span></div></div>`;
  h += `<div class="a" style="left:0;width:1080px;top:1232px;display:flex;justify-content:center">${wordmark(k, th.ink, 34)}</div>`;
  if (frame === 'garland') h = h.replace(`top:1232px`, 'top:1236px');
  return bgAndGrain(S, h);
};
TPL.festS = (S) => {
  const c = S.copy.fest, th = S.th, k = S.k;
  const { h: art, R, frame } = festArt(S, true);
  let h = art + `<div class="a" style="left:72px;top:${Math.max(1196, R.y + R.h + 50)}px;width:936px;display:flex;flex-direction:column;align-items:center;text-align:center">` +
    `<div class="disp${hi(S)}" data-fit="2" data-min="80" style="font-size:${L(S) ? 108 : 120}px;color:${th.ink};width:936px">${c.greet}</div>` +
    `<div class="body${hi(S)}" style="margin-top:${L(S) ? 14 : 24}px;font-size:40px;color:${th.ink}">${c.order}</div></div>`;
  h += cta(statusCta(S, 1572));
  h += `<div class="a" style="left:0;width:1080px;top:262px;display:flex;justify-content:center">${frame === 'garland' ? `<div style="background:rgba(27,23,20,.62);padding:8px 22px 8px 16px;border-radius:40px">${wordmark(k, PAPER, 40)}</div>` : wordmark(k, th.ink, 40)}</div>`; // fix pass: on the garland photo the wordmark gets a real pill
  return bgAndGrain(S, h);
};
