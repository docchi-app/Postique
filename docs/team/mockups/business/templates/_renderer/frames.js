// Round 2 (D-A3): the frame family. Replaces "arch everywhere" with distinct treatments, each a controlled option per template.
// framed(kind, R, ph, o) draws photo ph inside outer box R = {x, y, w, h} (the whole framed object, decoration included).
// Kinds: bleed, scallop, scallopc, deckle, cameo, circle, print, stack, ticket, stamp, tag, roundel, garland.
// Every path is generated in px for the box, so the shape keeps its edge size at any photo size (S / M / L).

const FR = {};
const sh = (a = .16, y = 18, b = 34) => `filter:drop-shadow(0 ${y}px ${b}px rgba(27,23,20,${a}))`;
const f1 = (v) => (+v).toFixed(1);

// scalloped rectangle: every bump is a half circle; the count fits each side exactly
function scallopRectPath(w, h, r0 = 22) {
  const nx = Math.max(4, Math.round((w - 2 * r0) / (2 * r0))), ny = Math.max(4, Math.round((h - 2 * r0) / (2 * r0)));
  const rx = (w - 2 * r0) / (2 * nx), ry = (h - 2 * r0) / (2 * ny);
  const x0 = r0, y0 = r0, x1 = w - r0, y1 = h - r0;
  let d = `M${f1(x0)} ${f1(y0)}`;
  for (let i = 0; i < nx; i++) d += ` A${f1(rx)} ${f1(rx)} 0 0 1 ${f1(x0 + (i + 1) * 2 * rx)} ${f1(y0)}`;
  for (let i = 0; i < ny; i++) d += ` A${f1(ry)} ${f1(ry)} 0 0 1 ${f1(x1)} ${f1(y0 + (i + 1) * 2 * ry)}`;
  for (let i = 0; i < nx; i++) d += ` A${f1(rx)} ${f1(rx)} 0 0 1 ${f1(x1 - (i + 1) * 2 * rx)} ${f1(y1)}`;
  for (let i = 0; i < ny; i++) d += ` A${f1(ry)} ${f1(ry)} 0 0 1 ${f1(x0)} ${f1(y1 - (i + 1) * 2 * ry)}`;
  return d + ' Z';
}
// scalloped circle (a bakery sticker / cake-board edge)
function scallopCirclePath(d, n = 28) {
  const c = d / 2, R = d / 2 - d * 0.035;
  const pt = (i) => [c + R * Math.cos(2 * Math.PI * i / n - Math.PI / 2), c + R * Math.sin(2 * Math.PI * i / n - Math.PI / 2)];
  const chord = 2 * R * Math.sin(Math.PI / n), rr = chord / 2;
  let [x, y] = pt(0), p = `M${f1(x)} ${f1(y)}`;
  for (let i = 1; i <= n; i++) { [x, y] = pt(i); p += ` A${f1(rr)} ${f1(rr)} 0 0 1 ${f1(x)} ${f1(y)}`; }
  return p + ' Z';
}
// deckle (torn paper) edge: small seeded jitter on a low wobble
function decklePath(w, h, amp = 7, seed = 11) {
  const rnd = mulberry(seed); const pts = [];
  const edge = (x0, y0, x1, y1, nx, ny) => {
    const L = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(L / 7);
    for (let i = 0; i < n; i++) {
      const t = i / n, wob = Math.sin(t * Math.PI * 3 + seed) * amp * 0.35, j = (rnd() - 0.5) * amp + wob;
      pts.push([x0 + (x1 - x0) * t + nx * j, y0 + (y1 - y0) * t + ny * j]);
    }
  };
  const m = amp;
  edge(m, m, w - m, m, 0, 1); edge(w - m, m, w - m, h - m, -1, 0); edge(w - m, h - m, m, h - m, 0, -1); edge(m, h - m, m, m, 1, 0);
  return 'M' + pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join(' L') + ' Z';
}
// stamp: straight edges bitten by half-circle perforations
function stampPath(w, h, r = 9, gap = 30) {
  const nx = Math.round(w / gap), ny = Math.round(h / gap), gx = w / nx, gy = h / ny;
  let d = 'M0 0';
  for (let i = 0; i < nx; i++) { const c = i * gx + gx / 2; d += ` L${f1(c - r)} 0 A${r} ${r} 0 0 0 ${f1(c + r)} 0`; }
  d += ` L${w} 0`;
  for (let i = 0; i < ny; i++) { const c = i * gy + gy / 2; d += ` L${w} ${f1(c - r)} A${r} ${r} 0 0 0 ${w} ${f1(c + r)}`; }
  d += ` L${w} ${h}`;
  for (let i = 0; i < nx; i++) { const c = w - (i * gx + gx / 2); d += ` L${f1(c + r)} ${h} A${r} ${r} 0 0 0 ${f1(c - r)} ${h}`; }
  d += ` L0 ${h}`;
  for (let i = 0; i < ny; i++) { const c = h - (i * gy + gy / 2); d += ` L0 ${f1(c + r)} A${r} ${r} 0 0 0 0 ${f1(c - r)}`; }
  return d + ' Z';
}
// ticket: rounded rectangle with two side bites at the perforation line (fy = 0..1)
function ticketPath(w, h, fy = 0.74, br = 30, cr = 22) {
  const y = h * fy;
  return `M${cr} 0 L${w - cr} 0 Q${w} 0 ${w} ${cr} L${w} ${f1(y - br)} A${br} ${br} 0 0 0 ${w} ${f1(y + br)} L${w} ${h - cr} Q${w} ${h} ${w - cr} ${h} L${cr} ${h} Q0 ${h} 0 ${h - cr} L0 ${f1(y + br)} A${br} ${br} 0 0 0 0 ${f1(y - br)} L0 ${cr} Q0 0 ${cr} 0 Z`;
}
// gift tag: chamfered top corners
function tagPath(w, h, c) { return `M${c} 0 L${w - c} 0 L${w} ${c} L${w} ${h - 18} Q${w} ${h} ${w - 18} ${h} L18 ${h} Q0 ${h} 0 ${h - 18} L0 ${c} Z`; }

function clipPhoto(ph, R, path, o) { return PHs(o)(ph, { x: R.x, y: R.y, w: R.w, h: R.h, zoom: o.zoom || 1, fx: o.fx, fy: o.fy, ground: o.th.ground, extra: `clip-path:path('${path}')`, filter: o.filter || '' }); }
function svgAt(R, inner, extra = '') { return `<svg class="a" style="left:${R.x}px;top:${R.y}px;overflow:visible;${extra}" width="${R.w}" height="${R.h}" viewBox="0 0 ${R.w} ${R.h}" fill="none">${inner}</svg>`; }
function wrap(R, inner, rot = 0, extra = '') { return `<div class="a" style="left:0;top:0;width:1px;height:1px;transform-origin:${R.x + R.w / 2}px ${R.y + R.h / 2}px;transform:rotate(${rot}deg);${extra}">${inner}</div>`; }

// returns html; o = { th, k, zoom, fx, fy, rot, caption, value (stamp denomination), stub (ticket text), occasion, echo }
function PHs(o) { return (p, q) => { const s = photo(p, q); return o.shade ? s.replace(/<\/div>$/, `<div class="a" style="inset:0;background:${o.shade}"></div></div>`) : s; }; }
function framed(kind, R, ph, o) {
  const PH = PHs(o);
  const th = o.th, acc = th.acc, paper = th.dark ? 'rgba(246,241,233,.96)' : PAPER;
  const Z = o.zoom || 1;
  let h = '';
  if (o.echo) h += photo(ph, { x: R.x - 40, y: R.y - 40, w: R.w + 80, h: R.h + 80, zoom: 1.5, grade: false, filter: 'blur(50px) saturate(1.1)', extra: 'opacity:.30' });
  switch (kind) {
    case 'bleed':
      return h + PH(ph, { ...R, zoom: Z, fx: o.fx, fy: o.fy, ground: th.ground });
    case 'scallop': { // the photo itself takes the scalloped edge; a hairline scallop in the accent echoes it 16 px out
      const r0 = Math.max(16, Math.min(24, R.w / 34)), g = 16;
      const inner = { x: R.x + g, y: R.y + g, w: R.w - 2 * g, h: R.h - 2 * g };
      h += svgAt(R, `<path d="${scallopRectPath(R.w, R.h, r0 + 2)}" stroke="${acc}" stroke-width="2" opacity=".9"/>`);
      h += `<div class="a" style="left:0;top:0;${sh(.14, 14, 28)}">${clipPhoto(ph, inner, scallopRectPath(inner.w, inner.h, r0), { ...o, zoom: Z })}</div>`;
      return h;
    }
    case 'scallopc': {
      const g = 18, inner = { x: R.x + g, y: R.y + g, w: R.w - 2 * g, h: R.w - 2 * g };
      h += svgAt({ ...R, h: R.w }, `<path d="${scallopCirclePath(R.w, 30)}" stroke="${acc}" stroke-width="2"/>`);
      h += `<div class="a" style="left:0;top:0;${sh(.16, 18, 36)}">${clipPhoto(ph, inner, scallopCirclePath(inner.w, 30), { ...o, zoom: Z })}</div>`;
      return h;
    }
    case 'circle': { // round cameo with a double hairline (owner liked the circle; it is now bigger)
      const g = 26, inner = { x: R.x + g, y: R.y + g, w: R.w - 2 * g, h: R.w - 2 * g };
      h += box(R.x, R.y, R.w, R.w, `border-radius:50%;border:2px solid ${acc}`);
      h += box(R.x + 10, R.y + 10, R.w - 20, R.w - 20, `border-radius:50%;border:1px solid ${acc};opacity:.6`);
      h += `<div class="a" style="left:0;top:0;${sh(.16, 18, 36)}">${PH(ph, { ...inner, extra: 'border-radius:50%', zoom: Z, fx: o.fx, fy: o.fy, ground: th.ground })}</div>`;
      return h;
    }
    case 'cameo': { // oval with a double keyline, the bridal-portrait frame
      const g = 30, inner = { x: R.x + g, y: R.y + g, w: R.w - 2 * g, h: R.h - 2 * g };
      h += box(R.x, R.y, R.w, R.h, `border-radius:50%;border:2px solid ${acc}`);
      h += box(R.x + 12, R.y + 12, R.w - 24, R.h - 24, `border-radius:50%;border:1px solid ${acc};opacity:.55`);
      h += `<div class="a" style="left:0;top:0;${sh(.14, 16, 30)}">${PH(ph, { ...inner, extra: 'border-radius:50%', zoom: Z, fx: o.fx, fy: o.fy, ground: th.ground })}</div>`;
      return h;
    }
    case 'deckle': { // the photo with a torn paper edge, lying flat
      h += `<div class="a" style="left:0;top:0;${sh(.18, 10, 22)}">${clipPhoto(ph, R, decklePath(R.w, R.h, 8, o.seed || 7), { ...o, zoom: Z })}</div>`;
      return h;
    }
    case 'print': { // a paper print: even border, deeper foot that carries a caption; slight tilt
      const b = Math.round(Math.max(22, R.w * 0.034)), foot = o.caption ? Math.round(Math.max(96, R.h * 0.11)) : b;
      const inner = { x: R.x + b, y: R.y + b, w: R.w - 2 * b, h: R.h - b - foot };
      let s = box(R.x, R.y, R.w, R.h, `background:${paper};box-shadow:0 2px 3px rgba(27,23,20,.08),0 22px 50px rgba(27,23,20,.18)`);
      s += PH(ph, { ...inner, zoom: Z, fx: o.fx, fy: o.fy, ground: th.ground });
      if (o.caption) s += `<div class="a ${o.capCls || 'hand'}" style="left:${inner.x}px;top:${inner.y + inner.h}px;width:${inner.w}px;height:${foot}px;display:flex;align-items:center;justify-content:space-between;font-size:${o.capSize || 40}px;color:${INK}">${o.caption}</div>`;
      return h + wrap(R, s, o.rot ?? -1.6);
    }
    case 'stack': { // offset card stack: two tinted cards fanned behind the photo card
      const r = 18;
      let s = box(R.x + 10, R.y + 30, R.w - 20, R.h - 40, `border-radius:${r}px;background:${th.dark ? 'rgba(246,241,233,.18)' : o.k.accLight};transform:rotate(4.5deg);opacity:.75`);
      s += box(R.x + 4, R.y + 14, R.w - 8, R.h - 20, `border-radius:${r}px;background:${th.mat};transform:rotate(-3deg)`);
      s += `<div class="a" style="left:0;top:0;${sh(.18, 18, 36)}">${PH(ph, { x: R.x + 18, y: R.y + 18, w: R.w - 36, h: R.h - 36, extra: `border-radius:${r}px`, zoom: Z, fx: o.fx, fy: o.fy, ground: th.ground })}</div>`;
      return h + s;
    }
    case 'ticket': { // coupon: notches + perforation; the stub under the line carries o.stub
      const fy = o.fyLine || 0.76, y = R.h * fy;
      let s = `<div class="a" style="left:0;top:0;${sh(.16, 18, 36)}">` + `<div class="a" style="left:${R.x}px;top:${R.y}px;width:${R.w}px;height:${R.h}px;clip-path:path('${ticketPath(R.w, R.h, fy)}');background:${paper}"></div>` +
        PH(ph, { x: R.x, y: R.y, w: R.w, h: y, zoom: Z, fx: o.fx, fy: o.fy, ground: th.ground, extra: `clip-path:path('${ticketPath(R.w, R.h, fy)}')` }) + '</div>';
      s += box(R.x + 44, R.y + y - 1, R.w - 88, 0, `border-top:3px dashed ${acc};opacity:.7`);
      if (o.stub) s += `<div class="a" style="left:${R.x}px;top:${R.y + y}px;width:${R.w}px;height:${R.h - y}px;display:flex;align-items:center;justify-content:center;text-align:center">${o.stub}</div>`;
      return h + s;
    }
    case 'stamp': { // postage stamp: perforated paper, photo inset, price as the denomination
      const m = Math.round(Math.max(22, R.w * 0.04));
      let s = `<div class="a" style="left:0;top:0;${sh(.16, 14, 28)}"><div class="a" style="left:${R.x}px;top:${R.y}px;width:${R.w}px;height:${R.h}px;clip-path:path('${stampPath(R.w, R.h)}');background:${paper}"></div></div>`;
      s += PH(ph, { x: R.x + m, y: R.y + m, w: R.w - 2 * m, h: R.h - 2 * m, zoom: Z, fx: o.fx, fy: o.fy, ground: th.ground });
      if (o.value) s += `<div class="a num" style="left:${R.x + m}px;top:${R.y + m}px;padding:14px 18px;background:${paper};color:${INK};font-size:${o.valueSize || 34}px;border-bottom-right-radius:14px">${o.value}</div>`;
      return h + wrap(R, s, o.rot ?? 0);
    }
    case 'tag': { // gift tag: chamfered top, eyelet and string; photo inset under the eyelet
      const c = R.w * 0.18, m = 26, top = Math.round(R.w * 0.2);
      let s = `<div class="a" style="left:0;top:0;${sh(.18, 18, 36)}"><div class="a" style="left:${R.x}px;top:${R.y}px;width:${R.w}px;height:${R.h}px;clip-path:path('${tagPath(R.w, R.h, c)}');background:${paper}"></div></div>`;
      s += PH(ph, { x: R.x + m, y: R.y + top, w: R.w - 2 * m, h: R.h - top - m, zoom: Z, fx: o.fx, fy: o.fy, ground: th.ground, extra: 'border-radius:10px' });
      const ex = R.x + R.w / 2, ey = R.y + top / 2;
      s += box(ex - 22, ey - 22, 44, 44, `border-radius:50%;border:3px solid ${acc};background:${th.bg}`);
      s += `<svg class="a" style="left:0;top:0;overflow:visible" width="10" height="10"><path d="M${ex} ${ey} C ${ex - 40} ${ey - 120}, ${ex + 160} ${R.y - 150}, ${ex + 80} ${R.y - 260}" stroke="${acc}" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
      return h + wrap(R, s, o.rot ?? 3);
    }
    case 'roundel': { // festive roundel: circle photo in a ring of line ornaments (rangoli petals, a wreath, or kites)
      const D = R.w, c = D / 2, rIn = D * 0.36, inner = { x: R.x + c - rIn, y: R.y + c - rIn, w: 2 * rIn, h: 2 * rIn };
      let g = `<circle cx="${c}" cy="${c}" r="${rIn + 14}" stroke="${acc}" stroke-width="2"/><circle cx="${c}" cy="${c}" r="${c - 6}" stroke="${acc}" stroke-width="1.5" stroke-dasharray="1.5 10" stroke-linecap="round"/>`;
      const n = o.occasion === 'kites' ? 12 : 24, rr = (rIn + 14 + c - 6) / 2, len = (c - 6 - rIn - 14) * 0.42;
      for (let i = 0; i < n; i++) {
        const a = i * 360 / n;
        if (o.occasion === 'christmas') g += `<g transform="rotate(${a} ${c} ${c})"><path d="M${c} ${c - rr - len} C ${c + len * .55} ${c - rr - len * .3}, ${c + len * .4} ${c - rr + len * .6}, ${c} ${c - rr + len} C ${c - len * .4} ${c - rr + len * .6}, ${c - len * .55} ${c - rr - len * .3}, ${c} ${c - rr - len} Z" stroke="${acc}" stroke-width="2" transform="rotate(28 ${c} ${c - rr})"/>${i % 2 ? `<circle cx="${c + len * .7}" cy="${c - rr + len * .5}" r="5" fill="${acc}"/>` : ''}</g>`;
        else if (o.occasion === 'kites') g += `<g transform="rotate(${a} ${c} ${c})"><path d="M${c} ${c - rr - len} L${c + len * .7} ${c - rr} L${c} ${c - rr + len} L${c - len * .7} ${c - rr} Z M${c} ${c - rr - len} L${c} ${c - rr + len}" stroke="${acc}" stroke-width="2"/></g>`;
        else g += `<g transform="rotate(${a} ${c} ${c})"><path d="M${c} ${c - rr - len} C ${c + len * .5} ${c - rr - len * .2}, ${c + len * .5} ${c - rr + len * .6}, ${c} ${c - rr + len} C ${c - len * .5} ${c - rr + len * .6}, ${c - len * .5} ${c - rr - len * .2}, ${c} ${c - rr - len} Z" stroke="${acc}" stroke-width="2"/><circle cx="${c}" cy="${c - rr - len - 14}" r="4" fill="${acc}"/></g>`;
      }
      h += svgAt({ ...R, h: D }, g);
      h += `<div class="a" style="left:0;top:0;${sh(.2, 16, 34)}">${PH(ph, { ...inner, extra: 'border-radius:50%', zoom: Z, fx: o.fx, fy: o.fy, ground: th.ground })}</div>`;
      return h;
    }
    case 'garland': { // full-width photo with a line garland strung across its top edge
      h += PH(ph, { ...R, zoom: Z, fx: o.fx, fy: o.fy, ground: th.ground });
      h += box(R.x, R.y, R.w, 260, 'background:linear-gradient(to bottom, rgba(27,23,20,.45), rgba(27,23,20,0))');
      let g = `<path d="M0 30 Q${R.w / 2} 150 ${R.w} 30" stroke="${PAPER}" stroke-width="2"/>`;
      for (let i = 1; i < 14; i++) {
        const x = i * R.w / 14, t = x / R.w, y = 30 + 4 * 120 * t * (1 - t) * 0.5 * 2;
        g += o.occasion === 'kites' ? `<path d="M${x} ${y} l0 ${18 + (i % 3) * 10}" stroke="${PAPER}" stroke-width="1.5"/><path d="M${x} ${y + 30 + (i % 3) * 10} l14 18 l-14 22 l-14 -22 Z" stroke="${PAPER}" stroke-width="2"/>`
          : `<path d="M${x} ${y} l0 16" stroke="${PAPER}" stroke-width="1.5"/>` + (i % 2 ? `<circle cx="${x}" cy="${y + 28}" r="11" stroke="${PAPER}" stroke-width="2"/><circle cx="${x}" cy="${y + 52}" r="9" stroke="${PAPER}" stroke-width="2"/>` : `<path d="M${x} ${y + 16} c12 18 8 40 0 54 c-8 -14 -12 -36 0 -54 Z" stroke="${PAPER}" stroke-width="2"/>`);
      }
      h += svgAt({ x: R.x, y: R.y, w: R.w, h: 220 }, g);
      return h;
    }
  }
  return h + PH(ph, { ...R, zoom: Z, ground: th.ground });
}
window.framed = framed;
