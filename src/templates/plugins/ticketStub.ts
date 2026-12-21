/*
 * ticketStub (S2b): the Offer card. A big number touches the frame ring, never the photo; the hero item sits in the Look's frame (a ticket carries the end date on its
 * stub); further items on the page are small framed thumbs under it. The words are the post's own (big, title, ends, kicker) and never invented (X2).
 * Port of TPL.offer (design/business-templates @ 4f8ec81). The Reel's choreography lives in ticketStubReel.ts and is a still pose off the beat engine.
 */
import { autoFrameDoc } from '../../engine/doc/frames';
import { boxFor } from '../../engine/doc/itemlayout';
import { fontOf } from '../../engine/doc/typeopts';
import { addMark, frame, ink2, onAcc, pill, txt, wordmark } from '../creator/kitdraw';
import { copyOf, formatWa } from './ticketStubCopy';
import { endsOnKicker, frameBox, heightOf, offerRow, type OfferFmt } from './ticketStubGeo';
import { clockOf, endCard, poseOf, sheen, type RtB } from './ticketStubReel';
import { say } from './ticketStubText';
import { planSmall, smallItems, stubOf } from './ticketStubSmall';
import { coverPx } from './b2glue';
import { drawSlots, numberDisc, LAY, slotMode } from './ticketStubSlots';
import { moPart } from '../../engine/doc/motion';
import { PX } from '../../creator/contract';
import { registerPlugin } from './index';

const word = (rt: RtB, k: string) => ((rt.show[k] === false ? '' : rt.page.shared[k]) ?? '').trim();

registerPlugin('ticketStub', (rt0, _box, args) => {
  const rt = rt0 as RtB;
  const { cx, th, kit, hi, W } = rt;
  const { ctx } = cx;
  const fmt = String(args.fmt ?? rt.c.fmt) as OfferFmt;
  const H = heightOf(fmt);
  const story = fmt !== 'feed45';
  const lay = slotMode(rt, fmt);
  const Lo0 = offerRow(fmt, rt.look.size);
  // with layouts the headline and call to action sit on fixed rows under the photo area (the end date always joins the kicker: slots carry no stub)
  const Lo = lay ? { ...Lo0, ends: 0, title: LAY[fmt].title, cta: LAY[fmt].cta, tl: LAY[fmt].tl } : Lo0;
  const c = copyOf(kit);
  const ins = story ? 48 : 40;
  const mid = W / 2;
  const items = rt.page.items;
  const clock = clockOf(rt);
  const photos = items.filter((i) => i.photo && !i.photo.ph);
  const hero0 = items[0];
  const p = poseOf(clock, lay ? false : !!hero0?.sharp, lay ? 1 : photos.length || 1, story);
  const hero = (clock && photos[p.pi]) || hero0;
  const small = items.slice(1, 4);
  const digits = parseInt(word(rt, 'big').replace(/\D/g, '').slice(0, 3), 10);
  const n = Math.min(100, digits);
  const has = Number.isFinite(n) && n > 0;
  const ends = word(rt, 'ends');
  const wa = formatWa(kit.wa?.number);
  const af = autoFrameDoc(rt.doc, rt.look.frame, !!hero?.sharp, kit);
  const fr = af.frame;
  // the inset rule
  ctx.save();
  ctx.globalAlpha = 0.35; // a pale hairline (D-A4), not the full accent
  ctx.strokeStyle = th.acc;
  ctx.lineWidth = 2;
  ctx.strokeRect(ins, ins, W - 2 * ins, H - 2 * ins);
  ctx.restore();
  sheen(rt, clock, ins);
  ctx.save();
  ctx.globalAlpha = 1 - p.brk;
  if (kit.name.trim()) wordmark(cx, mid, Lo.wm + 4, story ? 44 : 36, th.ink, { maxW: W - 2 * ins - 64, align: 'center' });
  const kick = word(rt, 'kicker') || c.kicker;
  const joined = endsOnKicker(Lo, lay ? 'print' : fr) && ends ? `${kick} · ${ends}` : kick;
  say(rt, joined, { x: mid, top: Lo.kick, w: fmt === 'reel916' ? 732 : W - 2 * ins - 64, size: hi ? 30 : 26, role: 'label', col: ink2(th), upper: true, track: hi ? 0 : 0.12, tag: 'kicker', fixedSize: true });
  ctx.restore();
  const dy = 0; // (a headline nudge to give small items more room failed the covered-text lint on long titles)
  const ticket = fr === 'ticket';
  if (lay) {
    ctx.save();
    ctx.globalAlpha = 1 - Math.min(1, p.brk * 3);
    drawSlots(rt, lay, p.punch);
    ctx.restore();
    if (has) numberDisc(rt, lay, { n, off: c.off, hi, pulse: p.pulse, rows: { wm: Lo.wm, kick: Lo.kick } });
  } else {
  // the hero in its frame; with small items it steps in to leave them a row under it
  const R0 = frameBox(fmt, rt.look.size, fr);
  // a 4:5 post with a free line before the CTA gives its headline 50 px down (Latin) when small items need the room above it
  const at = { maxW: fmt === 'reel916' ? 780 : W - 2 * 72, limit: Lo.title + dy };
  const plan = small.length ? planSmall(R0, small.length, small.some((i) => i.name.trim()), at) : { k: 1, d: 0 };
  const k = plan.k;
  const R = { x: mid - (R0.w * k) / 2, y: R0.y, w: R0.w * k, h: R0.h * k };
  ctx.save();
  ctx.globalAlpha = 1 - Math.min(1, p.brk * 3);
  if (p.punch !== 1) {
    ctx.translate(mid, R.y);
    ctx.scale(p.punch, p.punch);
    ctx.translate(-mid, -R.y);
  }
  if (!(rt.c.preview && !has && !hero?.photo) && ctx.globalAlpha > 0.01)
    frame({ ...cx, photo: hero?.photo, sharp: !!hero?.sharp }, fr, boxFor(fr, R), rt.look.size, {
      zoom: p.zin,
      ...(ticket ? { fyLine: 0.8 } : {}),
      ...(fr === 'stamp' ? { rot: 2 } : {}),
      // the gift tag's string stays under the big number (Design DA M1 SHOULD 3)
      ...(fr === 'tag' ? { stringRise: Math.max(6, (R.y - (Lo.num + Lo.numS * 0.82) - 14) / PX) } : {}),
      ...(ticket && ends ? { decorate: stubOf(rt, R, ends) } : {}),
    });
  ctx.restore();
  smallItems(rt, small, R, ticket || fr === 'stamp', { mid: fmt === 'reel916' ? 495 : mid, d: plan.d });
  // a sharp photo breaks out of its frame to full width under a shade (Reel drop)
  if (p.brk > 0 && hero?.photo) {
    const B = { x: ins + 2, y: ins + 2, w: W - 2 * ins - 4, h: R.y + R.h - ins - 2 };
    const Q = { x: R.x + (B.x - R.x) * p.brk, y: R.y + (B.y - R.y) * p.brk, w: R.w + (B.w - R.w) * p.brk, h: R.h + (B.h - R.h) * p.brk };
    ctx.save();
    ctx.globalAlpha = Math.min(1, p.brk * 3);
    ctx.beginPath();
    ctx.roundRect(Q.x, Q.y, Q.w, Q.h, (R.w / 2) * (1 - p.brk));
    ctx.clip();
    coverPx(ctx, { img: hero.photo, sharp: true }, Q, p.zin);
    ctx.fillStyle = `rgba(27,23,20,${0.2 * p.brk})`;
    ctx.fillRect(Q.x, Q.y, Q.w, Q.h);
    ctx.restore();
    if (p.brk > 0.5) addMark(cx, { kind: 'photo', x: Q.x, y: Q.y, w: Q.w, h: Q.h, tag: 'breakout' });
  }
  // the number: the one loud thing (or nothing: the empty state is a preview chip, S3.6)
  let numTop = Lo.num + 60 * p.brk;
  const onPhoto = p.brk > 0.5;
  if (has) {
    const numCol = onPhoto ? '#F6F1E9' : th.ink;
    const off = hi ? c.off : c.off.toUpperCase();
    const offPx = hi ? Lo.numS * 0.36 : Math.max(26, Lo.numS * 0.15);
    const numS = Math.max(26, Math.round(Lo.numS * (rt.opt.scale < 1 ? 0.9 : 1)));
    // a tall display face (Anton) sets its digits higher in the box: nudge the number down until its ink clears the kicker line
    ctx.font = fontOf(rt.opt.pair, 'display', numS, false);
    const m = ctx.measureText(`${n}%`);
    const A = m.fontBoundingBoxAscent ?? numS * 0.9;
    const inkTop = numTop + (numS * 0.82 - (A + (m.fontBoundingBoxDescent ?? numS * 0.25))) / 2 + A - m.actualBoundingBoxAscent;
    numTop += Math.max(0, Lo.kick + (hi ? 38 : 34) + 6 - inkTop);
    if (onPhoto) {
      // a scrim behind a white number on a (maybe light) photo: ≥ 40 % ground at the number, fading out above and below (the number never sits on bare photo)
      const sy0 = numTop - 70;
      const sh = numS * 0.82 + 140;
      const gr = ctx.createLinearGradient(0, sy0, 0, sy0 + sh);
      gr.addColorStop(0, 'rgba(27,23,20,0)');
      gr.addColorStop(0.28, 'rgba(27,23,20,.55)');
      gr.addColorStop(0.72, 'rgba(27,23,20,.55)');
      gr.addColorStop(1, 'rgba(27,23,20,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(ins + 2, sy0, W - 2 * ins - 4, sh);
      addMark(cx, { kind: 'shade', x: ins + 2, y: sy0, w: W - 2 * ins - 4, h: sh, tag: 'number scrim' });
    }
    moPart(rt, 'stamp', { x: mid - 420, y: numTop, w: 840, h: numS }, () => {
      ctx.save();
      ctx.translate(mid, numTop + numS * 0.45);
      ctx.scale(p.pulse, p.pulse);
      ctx.translate(-mid, -(numTop + numS * 0.45));
      if (onPhoto) Object.assign(ctx, { shadowColor: 'rgba(0,0,0,.25)', shadowBlur: 30, shadowOffsetY: 6 });
      ctx.font = fontOf(rt.opt.pair, 'display', numS, false);
      const wNum = ctx.measureText(`${n}%`).width;
      ctx.font = fontOf(rt.opt.pair, 'label', offPx, hi);
      const gap = (hi ? 0.16 : 0.06) * offPx;
      const x0 = mid - (wNum + gap + ctx.measureText(off).width) / 2;
      txt(cx, `${n}%`, x0, numTop, { role: 'disp', size: numS, font: fontOf(rt.opt.pair, 'display', numS, false), col: numCol, lead: 0.82, track: -0.03, loud: true, tag: 'number', hi: false });
      ctx.shadowColor = 'transparent';
      // Latin "OFF" hangs from the number's top (.42em down); Hindi "छूट" shares the number's baseline (.12em up: its matras clear a card frame), as in the mockup
      const base = numTop + (numS * 0.82 - (A + (m.fontBoundingBoxDescent ?? numS * 0.25))) / 2 + A;
      ctx.font = fontOf(rt.opt.pair, 'label', offPx, hi);
      const o = ctx.measureText('Hg');
      const oA = o.fontBoundingBoxAscent ?? offPx * 0.9;
      const offTop = hi ? base - 0.12 * offPx - oA - (offPx * 0.82 - (oA + (o.fontBoundingBoxDescent ?? offPx * 0.25))) / 2 : numTop + 0.42 * offPx;
      txt(cx, off, x0 + wNum + gap, offTop, { role: 'lab', size: offPx, font: fontOf(rt.opt.pair, 'label', offPx, hi), col: numCol, lead: 0.82, track: hi ? 0 : 0.12, upper: !hi, pill: onPhoto, tag: 'number', hi });
      ctx.restore();

    });
  }
  }
  // the headline, the end date (its own line only at S), the call to action
  ctx.save();
  ctx.globalAlpha = p.under;
  const tx = fmt === 'reel916' ? 495 : mid;
  const hlh = Lo.tl;
  say(rt, word(rt, 'title'), { x: tx, top: Lo.title + dy, w: fmt === 'reel916' ? 690 : 780, size: story ? (hi ? 62 : 70) : hi ? 54 : 60, min: hlh === 1 ? 40 : 48, lines: hlh, maxH: (Lo.ends && !ticket ? Lo.ends : Lo.cta) - Lo.title - dy - (Lo.ends && !ticket ? 6 : 22), role: 'display', col: th.ink, tag: 'title', balance: true });
  if (Lo.ends && !ticket && ends) say(rt, ends, { x: mid, top: Lo.ends, w: W - 2 * ins - 64, size: hi ? 36 : 34, role: 'body', col: ink2(th), tag: 'ends', fixedSize: true });
  if (wa) {
    const sz = story ? 34 : 30;
    pill(rt.cx, [{ s: c.cta[kit.kind] + '\u00A0\u00A0', font: fontOf(rt.opt.pair, 'body', sz, hi), gap: 0 }, { s: wa, font: fontOf(rt.opt.pair, 'num', sz, false), gap: 0 }], { x: tx, y: Lo.cta, h: lay && fmt === 'reel916' ? 64 : story ? 80 : 72, bg: th.acc, col: onAcc(th), anchor: 'center', tag: 'cta' });
  }
  ctx.restore();
  if (p.card > 0.005) {
    // the content behind fades to the ground as the card rises: the hero is never half visible above the card's edge
    ctx.save();
    ctx.globalAlpha = Math.min(1, p.card * 2.2);
    ctx.fillStyle = th.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  endCard(rt, p, ins, { ends, cta: c.cta[kit.kind], wa, waWord: c.waWord, name: kit.name.trim() });
});
