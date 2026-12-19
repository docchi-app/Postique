/*
 * cr-restock: "Back in stock". 9:16 Status first, plus 4:5. The ring-text stamp (BACK / 3 LEFT / सिर्फ़ 3 बचे) is the one loud thing.
 * D-A4 (design/business-templates 4f8ec81 `templates2.js` TPL.restock). A soft photo cannot go full bleed: auto-mat falls back to the shop's own frame.
 * Nothing invented (X2): "BACK" and "Back in stock" are the job itself; the city is the kit's; a name, price and count appear only when typed.
 */
import { PX } from '../../creator/contract';
import { autoFrame } from '../../creator/jobs';
import { markAll } from '../../creator/contract';
import { themeOf } from '../../creator/oklch';
import { creatorOf } from './stubs';
import type { Template } from '../../engine/types';
import { INK, PAPER, face, isHi, rrectPath } from './paint';
import { RESTOCK_R, pickSize } from './geom';
import { fitSpec, fitWord } from './fitspecs';
import { addMark, addPill, frame, fill, makeCx, paperGrain, post, sharperChip, txt, wordmark, type Cx } from './kitdraw';
import { warpRingText } from '../../engine/ring-text';
import { parsePrice } from './kitdraw';

const FIELDS: Template['fields'] = [
  { key: 'word', label: 'Stamp word', labelHi: 'स्टैंप का शब्द', value: '', placeholder: 'BACK · 3 LEFT' },
  { key: 'sub', label: 'Headline', labelHi: 'हेडलाइन', value: '', multiline: true, placeholder: 'Back in stock' },
  { key: 'name', label: 'Name', labelHi: 'नाम', value: '', multiline: true, placeholder: 'What is back' },
  { key: 'price', label: 'Price', labelHi: 'दाम', value: '', placeholder: '₹380 / box' },
  { key: 'ring', label: 'Stamp ring text', labelHi: 'स्टैंप की रिंग का टेक्स्ट', value: '' },
];
const val = (cx: Cx, k: string) => (cx.text[k] ?? '').trim();

function ringLabel(cx: Cx) {
  const typed = val(cx, 'ring');
  const city = cx.c.kit.city?.trim();
  const hiL = cx.hi || isHi(typed || city || '');
  const dot = hiL ? ' • ' : ' · ';
  const unit = typed || cx.T.backInStock + (city ? dot + (hiL ? city : city.toUpperCase()) : '');
  return { s: `${unit}${dot}${unit}${dot}`, hi: isHi(unit) };
}

function stamp(cx: Cx, story: boolean, full: boolean, W: number) {
  const { ctx, th } = cx;
  const D = story ? 360 : 300;
  const sx = W - 100 - D;
  const sy = story ? 330 : 120;
  const bold = cx.c.look.style === 'bold';
  const disc = th.dark && !full && bold ? INK : cx.c.kit.colour.seed;
  const word = val(cx, 'word') || cx.T.back;
  const spec = fitSpec('cr-restock', 'word', { fmt: story ? 'status916' : 'feed45', look: cx.c.look, hi: cx.hi, text: word })!;
  const f = fitWord(ctx, word, spec);
  const cxm = sx + D / 2;
  const cym = sy + D / 2;
  ctx.save();
  ctx.translate(cxm, cym);
  ctx.rotate((-4 * Math.PI) / 180);
  ctx.translate(-cxm, -cym);
  // the disc: Paper ring 6 px, soft shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.25)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = PAPER;
  ctx.beginPath();
  ctx.arc(cxm, cym, D / 2 + 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(cxm, cym, D / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(246,241,233,.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cxm, cym, D / 2 - D * 0.17 - 1, 0, Math.PI * 2);
  ctx.stroke();
  addMark(cx, { kind: 'opaque', x: sx, y: sy, w: D, h: D, loud: true, tag: 'stamp' });
  const ring = ringLabel(cx);
  const hiR = ring.hi || cx.hi;
  const rs = story ? 32 : 26;
  const rBase = D / 2 - rs * 0.95;
  ctx.save();
  ctx.scale(PX, PX);
  const rr = warpRingText(ctx, ring.s, {
    cx: cxm / PX,
    cy: cym / PX,
    r: rBase / PX,
    size: rs,
    font: (px) => (hiR ? `700 ${px}px Mukta, "Anek Devanagari", sans-serif` : face('lab', px, false, 600)),
    color: PAPER,
    fill: 2 * Math.PI * rBase * 0.97,
  });
  ctx.restore();
  markAll(rr.marks, cx.ox, 0);
  // the word, centred in the disc
  const wHi = isHi(word);
  const lh = (wHi ? 1.15 : 0.9) * f.res.size;
  txt(cx, '', cxm, cym - (f.res.lines.length * lh) / 2, { role: wHi ? 'body' : 'disp', size: f.res.size, lines: f.res.lines, col: PAPER, align: 'center', lead: wHi ? 1.15 : 0.9, weight: wHi ? 700 : undefined, pill: true, hi: wHi, tag: 'stamp word' });
  ctx.restore();
}

function draw(cx: Cx, story: boolean) {
  const { ctx, th } = cx;
  const { look } = cx.c;
  const W = 1080;
  const H = story ? 1920 : 1350;
  const af = autoFrame('cr-restock', look.frame, cx.sharp, cx.c.kit);
  const fr = af.frame;
  const full = fr === 'bleed';
  const textCol = full ? PAPER : th.ink;
  if (full) {
    frame(cx, 'bleed', { x: 0, y: 0, w: W, h: H }, look.size, { zoom: 1.02 });
    const g = ctx.createLinearGradient(0, H - (story ? 900 : 640), 0, H);
    g.addColorStop(0, 'rgba(27,23,20,0)');
    g.addColorStop(0.45, 'rgba(27,23,20,.45)');
    g.addColorStop(1, 'rgba(27,23,20,.78)');
    ctx.fillStyle = g;
    ctx.fillRect(0, H - (story ? 900 : 640), W, story ? 900 : 640);
    const t = ctx.createLinearGradient(0, 0, 0, story ? 520 : 300);
    t.addColorStop(0, 'rgba(27,23,20,.32)');
    t.addColorStop(1, 'rgba(27,23,20,0)');
    ctx.fillStyle = t;
    ctx.fillRect(0, 0, W, story ? 520 : 300);
    addMark(cx, { kind: 'shade', x: 0, y: H - (story ? 900 : 640), w: W, h: story ? 900 : 640, tag: 'shade' });
    addMark(cx, { kind: 'shade', x: 0, y: 0, w: W, h: story ? 520 : 300, tag: 'top shade' });
  } else {
    fill(cx, 0, 0, W, H, th.bg);
    frame(cx, fr, pickSize(look.size, RESTOCK_R[story ? 'story' : 'feed']), look.size, { zoom: 1.08, rot: 1.6, seed: 12 });
  }
  wordmark(cx, 72, story ? 262 : 72, story ? 40 : 34, textCol, { maxW: 520, pill: full });
  stamp(cx, story, full, W);
  const sub = val(cx, 'sub') || cx.T.restockSub;
  const spec = fitSpec('cr-restock', 'sub', { fmt: story ? 'status916' : 'feed45', look, hi: cx.hi, text: sub })!;
  const f = fitWord(ctx, sub, spec);
  txt(cx, '', 72, story ? 1330 : full ? 950 : 962, { role: 'disp', size: f.res.size, lines: f.res.lines, col: textCol, pill: full, tag: 'headline' });
  const name = val(cx, 'name');
  const price = parsePrice(val(cx, 'price'));
  if (!name && !price) addPill(cx, cx.T.addPrice, 72, story ? 1546 : 1196, 60);
  if (name || price) {
    const y = story ? 1546 : 1196;
    let x = 72;
    if (name) {
      const ns = fitSpec('cr-restock', 'name', { fmt: story ? 'status916' : 'feed45', look, hi: cx.hi, text: name })!;
      const nf = fitWord(ctx, name, ns);
      const r = txt(cx, '', x, y + 10, { role: 'body', size: nf.res.size, lines: nf.res.lines, col: textCol, weight: 600, pill: full, hi: isHi(name), tag: 'product' });
      x = r.x1 + 20;
    }
    if (price) {
      const size = 33;
      const parts =
        'raw' in price
          ? [{ s: price.raw, font: face('num', size, false), gap: 0 }]
          : [
              { s: '₹', font: face('num', Math.max(26, size * 0.8), false), gap: 4 },
              { s: price.num, font: face('num', size, false), gap: price.unit ? 10 : 0 },
              ...(price.unit ? [{ s: price.unit, font: face('body', Math.max(26, size * 0.85 * 0.9), isHi(price.unit), 500), gap: 0 }] : []),
            ];
      outlinedPill(cx, parts, x, y, 60, full ? PAPER : 'transparent', full ? PAPER : th.ink, full ? INK : th.ink);
    }
  }
  if (af.auto) sharperChip(cx, 72, story ? 332 : 1270);
  paperGrain(cx, W, H);
}

function outlinedPill(cx: Cx, runs: { s: string; font: string; gap: number }[], x: number, y: number, h: number, bg: string, border: string, col: string) {
  const { ctx } = cx;
  const ws = runs.map((r) => {
    ctx.font = r.font;
    return ctx.measureText(r.s).width;
  });
  const inner = ws.reduce((a, b) => a + b, 0) + runs.slice(0, -1).reduce((a, r) => a + r.gap, 0);
  const w = Math.round(inner + 52);
  ctx.save();
  rrectPath(ctx, x, y, w, h, h / 2);
  if (bg !== 'transparent') {
    ctx.fillStyle = bg;
    ctx.fill();
  }
  ctx.strokeStyle = border;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  addMark(cx, { kind: 'opaque', x, y, w, h, tag: 'price' });
  let big = 0;
  ws.forEach((v, i) => v > ws[big] && (big = i));
  ctx.font = runs[big].font;
  const mb = ctx.measureText(runs[big].s);
  const base = y + h / 2 + (mb.actualBoundingBoxAscent - mb.actualBoundingBoxDescent) / 2;
  let cur = x + 26;
  runs.forEach((r, i) => {
    ctx.font = r.font;
    ctx.fillStyle = col;
    ctx.globalAlpha = i === runs.length - 1 && runs.length > 2 ? 0.8 : 1;
    ctx.fillText(r.s, cur, base);
    ctx.globalAlpha = 1;
    const m = ctx.measureText(r.s);
    addMark(cx, { kind: 'text', x: cur, y: base - m.actualBoundingBoxAscent, w: ws[i], h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, text: r.s, px: parseFloat(/([\d.]+)px/.exec(r.font)?.[1] ?? '0'), pill: true, tag: 'price' });
    cur += ws[i] + r.gap;
  });
}

function make(story: boolean): Template {
  return {
    id: story ? 'cr-restock' : 'cr-restock-feed45',
    format: story ? 'story' : 'carousel',
    pages: story ? undefined : 1,
    light: true,
    name: story ? 'Restock' : 'Restock (post)',
    nameHi: story ? 'फिर से आ गया' : 'फिर से आ गया (पोस्ट)',
    categories: ['shops'],
    hidden: true,
    slots: 1,
    duration: 6,
    fields: FIELDS,
    accents: ['#B5506B'],
    samples: ['mithai'],
    draw(a) {
      const c = creatorOf(a, 'cr-restock', story ? 'status916' : 'feed45');
      const th = themeOf(c.kit, c.look);
      const cx = makeCx(a.ctx, c, a.text, a.photos[0], th, 0);
      post(cx, story ? 1920 : 1350, () => draw(cx, story));
    },
  };
}
export const restockStatus = make(true);
export const restockFeed = make(false);
void PX;
