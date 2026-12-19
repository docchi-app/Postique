/**
 * Creator Offer: the canvas drawing, in export px at 1080 wide. Port of TPL.offer (design/business-templates @ 4f8ec81, `_renderer/templates2.js`).
 * Formats: 4:5 post, 9:16 Status, 9:16 Reels cut (the Offer beat Reel's frame: caption-safe, number at the top, end card on the last bar).
 */
import type { FrameId, Kit } from '../../creator/contract';
import { drawSignature, signatureGap } from '../../creator/signature';
import type { ThemeX } from './b2theme';
import { INK, LH, PAPER, addPill, ghostLines, line, lineTop, measure, pill, resetPen, roundRect, scaleAbout, setPen, type Pen } from './b2draw';
import { coverPx, drawLogo, fit, frame, markRect, markText, type Photo } from './b2glue';
import { fitSpecText, offerMaker } from './fitspecs-b2';
import { endsOnKicker, offerFrameBox, offerRow, SIZE, type OfferFmt, type OfferSize } from './offerLayout';


export type OfferCopy = {
  /** The offer number as typed ("15"); empty = not set (the "Add your offer" pill shows where the number goes). */
  big: string;
  /** "OFF" / "छूट". */
  off: string;
  title: string;
  /** "Till Sunday, 21 Dec"; empty = hidden. */
  ends: string;
  /** The small label over the number ("Special offer"). */
  kicker: string;
  /** "Order on WhatsApp". */
  cta: string;
  /** The WhatsApp number as shown ("98765 43210"); empty until given: "Taking orders?" shows instead. */
  wa: string;
  name: string;
  addOffer: string;
  addOrders: string;
  /** "WhatsApp" in the shop's script (the end card's number pill). */
  waWord: string;
};

/** The Offer Reel's clock, from the beat plan: seconds. */
export type OfferReel = { drop: number; bar: number; beat: number; endAt: number; endLen: number };

export type OfferArgs = {
  /** The shop (its signature mark sits before the wordmark). */
  kit: Pick<Kit, 'signature'>;
  fmt: OfferFmt;
  size: OfferSize;
  frame: FrameId;
  theme: ThemeX;
  hi: boolean;
  copy: OfferCopy;
  photos: Photo[];
  /** The editor canvas, the Preview sheet and Home thumbs: add pills ("Add your offer", "Taking orders?") show; an export never has them. */
  preview: boolean;
  /** Seconds into the reel (any value for a still). */
  t: number;
  reel?: OfferReel;
};

const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const ease = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
const eio = (x: number) => (x < 0.5 ? 4 * clamp01(x) ** 3 : 1 - Math.pow(-2 * clamp01(x) + 2, 3) / 2);

export function drawOffer(ctx: CanvasRenderingContext2D, a: OfferArgs) {
  const { fmt, size, theme: th, hi, copy: c } = a;
  const fr = a.frame;
  const { w: W, h: H } = SIZE[fmt];
  const story = fmt !== 'feed45';
  const Lo = offerRow(fmt, size);
  const ins = story ? 48 : 40;
  const cx = W / 2;
  // the number is its digits only, three at most, never above 100 ("1,500" is not a percentage; a long one would run off the post)
  const n = Math.min(100, parseInt(c.big.replace(/\D/g, '').slice(0, 3), 10));
  const hasOffer = Number.isFinite(n) && n > 0;
  const r = a.reel;
  const t = a.t;
  const since = r && t >= r.drop ? t - r.drop : -1;
  const endAt = r ? r.endAt : 1e9;
  const p0 = a.photos[0];
  const p0hr = !!p0?.sharp;
  const brk = !r || !p0hr ? 0 : since < 0 ? 0 : t < endAt ? ease(since / 0.35) : 1 - eio((t - endAt) / 0.4);
  const seg = r ? r.beat * 2 : 1;
  const nPh = Math.max(1, Math.min(3, a.photos.filter((p) => p.img && !p.img.ph).length));
  const pi = !r || since < 0 || t >= endAt + 0.4 ? 0 : Math.floor(since / seg) % nPh;
  const photoNow = a.photos[pi] ?? p0;
  const zin = since < 0 ? 1 : 1.08 - 0.08 * ease((since % seg) / 0.45);
  const punch = r && !p0hr && since >= 0 && t < endAt ? 1 + 0.035 * (1 - ease((since % seg) / 0.3)) : 1;

  // the end card (Reel, 9:16) rises over the lower half on the last bar: how far up it is (0..1). What it will cover fades out as it comes, and its own words fade in
  // once it has nearly landed, so no frame shows a word half covered or on its way across the Reels caption line (check.js: covered text, safe zone).
  const card = r && story ? clamp01(ease((t - endAt) / 0.35) - eio((t - (endAt + r.endLen - r.beat * 1.1)) / (r.beat * 0.9))) : 0;
  const under = 1 - clamp01(card / 0.3);
  const cardText = clamp01((card - 0.85) / 0.15);

  // ground + the inset rule
  ctx.fillStyle = th.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = th.acc;
  ctx.lineWidth = 2;
  ctx.strokeRect(ins, ins, W - 2 * ins, H - 2 * ins);
  // a sheen runs round the rule once, in the beat before the drop (Reel only)
  if (r) {
    const shn = clamp01((t - 2 * r.beat) / (1.8 * r.beat));
    if (shn > 0 && shn < 1) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(ins - 3, ins - 3, W - 2 * ins + 6, H - 2 * ins + 6);
      ctx.rect(ins + 3, ins + 3, W - 2 * ins - 6, H - 2 * ins - 6);
      ctx.clip('evenodd');
      const g = ctx.createLinearGradient(0, 0, W, H);
      const p = shn * 1.4;
      const stop = (v: number) => Math.max(0, Math.min(1, v));
      g.addColorStop(stop(p - 0.3), 'rgba(255,255,255,0)');
      g.addColorStop(stop(p - 0.15), 'rgba(255,255,255,.95)');
      g.addColorStop(stop(p), 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  const sp = (key: string) => offerMaker(key, { fmt, look: { style: 'elegant', size, frame: a.frame, swatch: 'tint' }, hi, text: '' })!;
  const kickText = fitSpecText(ctx, c.kicker, sp('kicker')).text;
  const endsText = c.ends ? fitSpecText(ctx, c.ends, sp('ends')).text : '';

  // wordmark (the shop name), one line, steps down for a long name
  ctx.save();
  ctx.globalAlpha = 1 - brk;
  if (c.name) {
    const mk = story ? 44 : 36; // the signature mark's size: the mockup's wordmark `size`
    const wmSize = mk * (hi ? 1.05 : 1.15);
    const lw = mk + signatureGap(mk);
    const f = fit(ctx, c.name, W - 2 * ins - 64 - lw, { lines: 1, size: wmSize, min: 30, role: 'disp', hi });
    const pen: Pen = { role: 'disp', size: f.size, hi, color: th.ink, spacing: hi ? 0 : -0.01 };
    const nameW = measure(ctx, f.lines[0], pen);
    const left = cx - (nameW + lw) / 2;
    const top = Lo.wm + (mk * 1.3 - f.size) / 2;
    const ink = line(ctx, f.lines[0], left + lw, top, pen, 'left');
    if (brk < 0.5) {
      markText(ink, { tag: 'wordmark' });
      drawLogo(ctx, a.kit, left, Lo.wm + (mk * 1.3 - mk) / 2, mk, th.ink);
    } else drawSignature(ctx, a.kit, left, Lo.wm + (mk * 1.3 - mk) / 2, mk, th.ink);
  }
  // kicker; the end date joins it unless it has its own line or sits on the ticket stub
  // the joined line is fitted as a whole (a long date gives way): inside the rule, and left of the Reels strip (nothing right of x 906)
  const joined = endsOnKicker(Lo, fr) && endsText ? `${kickText} · ${endsText}` : kickText;
  const kickSpec = sp('kicker');
  const kick = fitSpecText(ctx, joined, { ...kickSpec, box: { w: fmt === 'reel916' ? 732 : W - 2 * ins - 64 } }).text;
  if (kick) {
    const ink = line(ctx, kick, cx, Lo.kick, { role: 'lab', size: hi ? 30 : 26, hi, color: th.ink2, spacing: 0.12, upper: true }, 'center');
    if (brk < 0.5) markText(ink, { tag: 'kicker' });
  }
  ctx.restore();

  // the photo in its frame; a soft photo punches from the frame's top edge on the beat
  const { R } = offerFrameBox(fmt, size, fr);
  // (the frame painter sets some alphas itself, so a frame that has faded out is not drawn at all)
  const frameAlpha = 1 - clamp01(brk * 3);
  ctx.save();
  ctx.globalAlpha = frameAlpha;
  if (punch !== 1) scaleAbout(ctx, cx, R.y, punch);
  // the ticket's stub, under the perforation, carries the date
  const stubPen: Pen = { role: 'lab', size: hi ? 32 : 28, hi, color: INK, spacing: 0.12, upper: true };
  if (frameAlpha > 0.01 && !(a.preview && !hasOffer && (!photoNow?.img || photoNow.img.ph))) {
    frame(ctx, a.frame, R, photoNow ?? { img: undefined, sharp: false }, size, th, {
      zoom: zin,
      ...(fr === 'ticket' ? { fyLine: 0.8 } : {}),
      ...(fr === 'stamp' ? { rot: 2 } : {}),
      ...(fr === 'ticket' && endsText
        ? {
            decorate: (g, local, at) => {
              const f = local.foot;
              if (!f) return;
              const ink = line(g, endsText, f.x + f.w / 2, f.y + (f.h - stubPen.size * 1.2) / 2, stubPen, 'center');
              if (under > 0.05) markText({ ...ink, x: ink.x + at.x, y: ink.y + at.y }, { tag: 'stub' });
            },
          }
        : {}),
    });
  }
  ctx.restore();

  // the Reel's drop: a sharp photo breaks out of the frame to full width under a shade
  if (brk > 0 && photoNow) {
    const B = { x: ins + 2, y: ins + 2, w: W - 2 * ins - 4, h: R.y + R.h - ins - 2 };
    const Q = { x: R.x + (B.x - R.x) * brk, y: R.y + (B.y - R.y) * brk, w: R.w + (B.w - R.w) * brk, h: R.h + (B.h - R.h) * brk };
    ctx.save();
    ctx.globalAlpha = clamp01(brk * 3);
    roundRect(ctx, Q.x, Q.y, Q.w, Q.h, (R.w / 2) * (1 - brk));
    ctx.clip();
    coverPx(ctx, photoNow, Q, zin);
    const g = ctx.createLinearGradient(0, Q.y, 0, Q.y + Q.h);
    g.addColorStop(0, `rgba(27,23,20,${0.42 * brk})`);
    g.addColorStop(0.45, `rgba(27,23,20,${0.12 * brk})`);
    g.addColorStop(1, `rgba(27,23,20,${0.3 * brk})`);
    ctx.fillStyle = g;
    ctx.fillRect(Q.x, Q.y, Q.w, Q.h);
    ctx.restore();
    if (brk > 0.5) {
      markRect(Q, 'photo', 'breakout');
      markRect(Q, 'shade', 'breakout-shade');
    }
  }

  // the number: the one loud thing (or its empty state)
  const pulse = (since >= 0 && t < endAt ? 1 + 0.035 * Math.max(0, 1 - (since % seg) / 0.3) : 1) * (r && t < 0.5 ? 1.04 - 0.04 * ease(t / 0.5) : 1);
  const numTop = Lo.num + 60 * brk;
  const onPhoto = brk > 0.5;
  const numCol = onPhoto ? PAPER : th.ink;
  if (hasOffer) {
    const numPen: Pen = { role: 'disp', size: Lo.numS, hi: false, color: numCol, spacing: -0.03 };
    const offPx = hi ? Lo.numS * 0.36 : Math.max(26, Lo.numS * 0.15);
    const offPen: Pen = hi ? { role: 'disp', size: offPx, hi: true, color: numCol } : { role: 'lab', size: offPx, hi: false, color: numCol, spacing: 0.12, upper: true, weight: 600 };
    const numStr = `${n}%`;
    const offStr = hi ? c.off : c.off.toUpperCase();
    const wNum = measure(ctx, numStr, numPen);
    const gap = (hi ? 0.16 : 0.06) * offPx;
    const wOff = measure(ctx, offStr, offPen);
    const total = wNum + gap + wOff;
    const x0 = cx - total / 2;
    // CSS `line-height: .82` centres the glyphs in a box of .82 × size; "OFF" is `vertical-align: top` + .42em down (Latin) or baseline-aligned, .02em up (Hindi)
    setPen(ctx, numPen);
    const base = lineTop(ctx, numTop, Lo.numS, 0.82);
    setPen(ctx, offPen);
    const offBase = hi ? base - 0.02 * offPx : lineTop(ctx, numTop + 0.42 * offPx, offPx, 0.82);
    resetPen(ctx);
    ctx.save();
    scaleAbout(ctx, cx, numTop + Lo.numS * 0.45, pulse);
    if (onPhoto) {
      ctx.shadowColor = 'rgba(0,0,0,.25)';
      ctx.shadowBlur = 30;
      ctx.shadowOffsetY = 6;
    }
    setPen(ctx, numPen);
    ctx.fillText(numStr, x0, base);
    const m = ctx.measureText(numStr);
    ctx.shadowColor = 'transparent';
    setPen(ctx, offPen);
    ctx.fillText(offStr, x0 + wNum + gap, offBase);
    resetPen(ctx);
    ctx.restore();
    markText({ x: x0 - m.actualBoundingBoxLeft, y: base - m.actualBoundingBoxAscent, w: total, h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, s: numStr + ' ' + offStr, px: Lo.numS }, { loud: true, tag: 'number' });
  } else if (a.preview) {
    // day 1: no invented number. The prompt itself is the number's place: "Add your offer" big in the display face (half-strength accent), over the framed photo
    // when there is one, alone (type-led) when there is not. Preview only; the Share sheet asks for the offer first.
    const typeLed = !photoNow?.img || !!photoNow.img.ph;
    const lhG = LH('disp', hi);
    // with a photo the prompt takes the number's place (one line, as tall as the room above the frame); alone it is two big lines over the whole upper half
    const boxH = typeLed ? Math.max(200, R.y + R.h * 0.5 - numTop) : Math.max(120, R.y - numTop);
    const lines = typeLed ? 2 : 1;
    const gx = fmt === 'reel916' ? 495 : cx; // the Reels cut keeps left of x 906
    const g = fit(ctx, c.addOffer, fmt === 'reel916' ? 780 : W - 2 * ins - 160, { lines, size: Math.min(Lo.numS * (typeLed ? 0.62 : 0.5), boxH / (lines * lhG)), min: 56, role: 'disp', hi });
    const ink = ghostLines(ctx, g.lines, g.size, gx, numTop, boxH, hi, th.acc);
    ink.forEach((k, i) => markText(k, i === 0 ? { loud: true, tag: 'add-offer' } : { tag: 'add-offer' }));
  }

  // the headline (steps down, takes a second line, balanced)
  ctx.save();
  ctx.globalAlpha = under;
  const tx = fmt === 'reel916' ? 495 : cx;
  if (c.title) {
    const spec = sp('title');
    const fw = fitSpecText(ctx, c.title, spec);
    const lines = fw.res.lines;
    const lh = LH('disp', hi);
    lines.forEach((ln, i) => {
      const ink = line(ctx, ln, tx, Lo.title + i * fw.res.size * lh, { role: 'disp', size: fw.res.size, hi, color: th.ink }, 'center');
      if (under > 0.05) markText(ink, { tag: 'title' });
    });
  }
  // the end date has its own line only at S
  if (Lo.ends && fr !== 'ticket' && endsText) {
    const ink = line(ctx, endsText, cx, Lo.ends, { role: 'body', size: hi ? 36 : 34, hi, color: th.ink2 }, 'center');
    if (under > 0.05) markText(ink, { tag: 'ends' });
  }

  // the call to action: an opaque pill, or "Taking orders?" until the number is given
  const ctaH = story ? 80 : 72;
  const cs = story ? 34 : 30;
  const ctaS = r && t >= endAt + 0.2 && t < endAt + 1.2 ? 1 + 0.06 * Math.sin(Math.PI * clamp01((t - endAt - 0.2) / 1.0)) : 1;
  const ctaX = fmt === 'reel916' ? 495 : cx;
  if (c.wa) {
    const res = pill(ctx, ctaX, Lo.cta, ctaH, th.acc, [
      { s: c.cta + '\u00A0\u00A0', pen: { role: 'body', size: cs, hi, color: th.onAcc, weight: 600 } },
      { s: c.wa, pen: { role: 'num', size: cs, hi: false, color: th.onAcc, weight: 500 } },
    ], { anchor: 'center', scale: ctaS });
    if (under > 0.05) {
      markRect(res.box, 'opaque', 'cta');
      res.ink.forEach((k) => markText(k, { pill: true, tag: 'cta' }));
    }
  } else if (a.preview) {
    const pen: Pen = { role: 'body', size: cs, hi, color: th.acc, weight: 600 };
    const ink = addPill(ctx, ctaX, Lo.cta, ctaH, c.addOrders, pen, ctaH, 1.3);
    if (under > 0.05) markText(ink, { tag: 'add-orders' });
  }
  ctx.restore();

  // the end card: an accent panel that rises over the lower half; its number and wordmark end above the Reels caption line (y 1482)
  if (card > 0.005) {
    const TOP = 880;
    const y = H - (H - TOP) * card;
    const bx = ins + 2;
    const bw = W - 2 * ins - 4;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.18)';
    ctx.shadowBlur = 60;
    ctx.shadowOffsetY = -20;
    ctx.fillStyle = th.acc;
    ctx.beginPath();
    ctx.moveTo(bx, H - ins - 2);
    ctx.lineTo(bx, y + 40);
    ctx.arcTo(bx, y, bx + 40, y, 40);
    ctx.lineTo(bx + bw - 40, y);
    ctx.arcTo(bx + bw, y, bx + bw, y + 40, 40);
    ctx.lineTo(bx + bw, H - ins - 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    markRect({ x: bx, y, w: bw, h: H - ins - 2 - y }, 'opaque', 'end-card');
    if (cardText > 0.05) {
      ctx.save();
      ctx.globalAlpha = cardText;
      // centred left of the card middle like the mockup (x 495), and inside the Reels strip (nothing right of x 906): a long name or line steps down to fit 700 px
      const cxm = 495;
      const CW = 700;
      let yy = y + 64;
      if (endsText) {
        const f = fit(ctx, endsText, CW, { lines: 1, size: hi ? 32 : 28, min: 26, role: 'lab', hi });
        markText(line(ctx, f.lines[0], cxm, yy, { role: 'lab', size: f.size, hi, color: th.onAcc, spacing: 0.12, upper: true }, 'center'), { pill: true, tag: 'card-ends' });
      }
      yy += (hi ? 32 : 28) * 1.2 + 18;
      if (c.wa) {
        // no number, no "order on WhatsApp" (X2): the card then carries the date and the name only
        const fc = fit(ctx, c.cta, CW, { lines: 1, size: hi ? 84 : 96, min: 48, role: 'disp', hi });
        markText(line(ctx, fc.lines[0], cxm, yy, { role: 'disp', size: fc.size, hi, color: th.onAcc }, 'center'), { pill: true, tag: 'card-cta' });
        yy += (hi ? 84 * 1.22 : 96 * 0.95) + 36;
        const res = pill(ctx, cxm, yy, 92, th.onAcc, [{ s: `${c.waWord}\u00A0\u00A0${c.wa}`, pen: { role: 'num', size: 46, hi: false, color: th.dark ? th.acc : INK, weight: 600 } }], { anchor: 'center' });
        markRect(res.box, 'opaque', 'card-pill');
        res.ink.forEach((k) => markText(k, { pill: true, tag: 'card-wa' }));
      }
      yy += 92 + 44;
      if (c.name) {
        const fn = fit(ctx, c.name, CW, { lines: 1, size: 40 * (hi ? 1.05 : 1.15), min: 30, role: 'disp', hi });
        markText(line(ctx, fn.lines[0], cxm, yy, { role: 'disp', size: fn.size, hi, color: th.onAcc }, 'center'), { pill: true, tag: 'card-name' });
      }
      ctx.restore();
    }
  }
}
