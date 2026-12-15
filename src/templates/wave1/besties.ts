/*
 * Besties: 3 slides (wave 1 draft, Personal).
 * Concept: a night out kept the photo-booth way. Slide 1 is the strip (4 frames, taken one after another with a
 * flash) next to a stacked statement: it works alone as the cover. Slide 2 is the group slide: one big print and a
 * handwritten line (the repeatable body; variant B, two prints, for later). Slide 3's job is a tag: an empty strip
 * of four frames, "tag your 4".
 * Look: Desi pop on Berry + violet: deep violet ground, berry accents, white booth paper, doodled stars and hearts.
 * Type: Unbounded 900 (statements, stamps) + Caveat (handwritten lines): two faces.
 * Scale: 10–11 stamps · 22–26 hand lines · 24–28 statements · 40 hand line on slide 2.
 * Builds on booth (the strip); booth stays as the Status story.
 */
import { cover, easeBack, grain, heart, prog, star } from '../../engine/draw';
import { hprog, isDevanagari } from '../../engine/text';
import type { Img, Template } from '../../engine/types';
import { DISPLAY, HAND, f } from '../fonts';
import { M, SH, SW, TAU, accentOn, fitLines, ground, handSize, header, onScreen, paintLines, printAt, rise, softShadow } from '../wave0/kit';

const N = 3;
const W = SW * N;
const VIOLET = '#2A0F57';
const LILAC = '#EDE3FF';
const CREAM = '#FFF8F0';
const PAPER = '#FFFFFF';
const disp = (s: number) => f(900, s, DISPLAY);
const hand = (s: number) => f(700, s, HAND);
const stampFont = f(900, 10, DISPLAY);

/** Faint halftone dots on the violet, so it reads as a printed backdrop, not flat colour. */
function dots(ctx: CanvasRenderingContext2D, x: number, col: string) {
  ctx.fillStyle = col;
  // One path for all the dots (they never overlap), one fill.
  ctx.beginPath();
  for (let yy = 12; yy < SH; yy += 16)
    for (let xx = 12 + ((yy / 16) % 2) * 8; xx < SW; xx += 16) {
      ctx.moveTo(x + xx + 1.4, yy);
      ctx.arc(x + xx, yy, 1.4, 0, TAU);
    }
  ctx.fill();
}

/** Frame geometry of the strip: 4 frames of 104 × 76 on white paper with an 8-unit border and a 32-unit foot. */
const FW = 104;
const FH = 76;
const SB = 8;
const SFOOT = 32;
const STRIP_W = FW + SB * 2;
const STRIP_H = SB + 4 * FH + 3 * SB + SFOOT;

/**
 * The photo strip, centred on (cx, cy). With photos, each frame flashes in after the last; `empty` draws the
 * end slide's blank strip (dashed frames, numbered).
 */
function strip(ctx: CanvasRenderingContext2D, cx: number, cy: number, rot: number, t: number, photos: (Img | undefined)[] | null, foot: string, accent: string) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.translate(-STRIP_W / 2, -STRIP_H / 2);
  softShadow(ctx, 'rect', 0, 0, STRIP_W, STRIP_H, 0, 24, 10, 'rgba(10,0,30,0.45)');
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, STRIP_W, STRIP_H);
  for (let i = 0; i < 4; i++) {
    const y = SB + i * (FH + SB);
    if (photos) {
      ctx.fillStyle = '#E9E6E0';
      ctx.fillRect(SB, y, FW, FH);
      const p = prog(t, 0.3 + i * 0.4, 0.3);
      if (p > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(SB, y, FW, FH);
        ctx.clip();
        cover(ctx, photos[i], SB, y, FW, FH, 1.04);
        // The booth's flash, fading out.
        ctx.fillStyle = `rgba(255,255,255,${(1 - p) * 0.9})`;
        ctx.fillRect(SB, y, FW, FH);
        ctx.restore();
      }
    } else {
      ctx.strokeStyle = 'rgba(42,15,87,0.35)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(SB + 1, y + 1, FW - 2, FH - 2);
      ctx.setLineDash([]);
      ctx.fillStyle = accentOn(accent, PAPER);
      ctx.font = disp(24);
      ctx.textAlign = 'center';
      ctx.fillText('@', SB + FW / 2, y + FH / 2 + 4);
      ctx.fillStyle = 'rgba(42,15,87,0.5)';
      ctx.font = stampFont;
      ctx.fillText(String(i + 1), SB + FW / 2, y + FH / 2 + 24);
      ctx.textAlign = 'left';
    }
  }
  // The foot: a handwritten date, like a booth print.
  ctx.fillStyle = VIOLET;
  const fl = fitLines(ctx, hand, foot, FW, 1, handSize(foot, 20), handSize(foot, 14), 1, 'besties foot');
  ctx.textAlign = 'center';
  paintLines(ctx, fl, STRIP_W / 2, STRIP_H - 11, { keep: true });
  ctx.textAlign = 'left';
  ctx.restore();
}

/** Doodles: a few stars and hearts in the accent, popping in. */
function doodles(ctx: CanvasRenderingContext2D, t: number, list: [number, number, number, 'star' | 'heart'][], col: string) {
  list.forEach(([x, y, r, kind], i) => {
    const k = prog(t, 1.4 + i * 0.12, 0.4, easeBack);
    if (k <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.2 * (i % 2 ? 1 : -1));
    ctx.scale(k, k);
    ctx.fillStyle = col;
    if (kind === 'star') star(ctx, 0, 0, r);
    else heart(ctx, 0, -r / 2, r);
    ctx.fill();
    ctx.restore();
  });
}

/** A stacked statement in Unbounded: one word group per line, up to 4 lines, in `w`. Returns the block's bottom. */
function statement(ctx: CanvasRenderingContext2D, s: string, x: number, top: number, w: number, size: number, col: string, t: number, start: number, tag: string) {
  ctx.fillStyle = col;
  const sz = isDevanagari(s) ? size - 2 : size;
  const l = fitLines(ctx, disp, s, w, 4, sz, 16, 1.08, tag);
  const base = top + l.size * 0.8;
  rise(ctx, hprog(prog(t, start, 0.6)), 8, () => paintLines(ctx, l, x, base, { t, start }));
  return base + (l.lines.length - 1) * l.lead;
}

export const bestiesTpl: Template = {
  id: 'w1-besties',
  name: 'Besties',
  nameHi: 'बेस्टीज़',
  format: 'carousel',
  pages: N,
  categories: ['carousel', 'friends'],
  light: false,
  slots: 5,
  duration: 4,
  accents: ['#FF4F9A', '#C6F432', '#7FD1FF', '#FFD84D'],
  samples: ['friends-beach-backs', 'friends-dhaba', 'hands-linked', 'friends-sunset-backs', 'friends-roadtrip'],
  fields: [
    { key: 'title', label: 'Cover line', labelHi: 'कवर की लाइन', value: 'the group chat, irl' },
    { key: 'date', label: 'Date on the strip', labelHi: 'पट्टी पर तारीख़', value: 'sat, 14.12' },
    { key: 'sub', label: 'Cover small line', labelHi: 'कवर की छोटी लाइन', value: 'one booth, four poses, zero chill' },
    { key: 'line', label: 'Slide 2 line', labelHi: 'स्लाइड 2 की लाइन', value: '"one last pic" … 47 pics ago' },
    { key: 'ask', label: 'Last slide', labelHi: 'आख़िरी स्लाइड', value: 'tag your 4' },
    { key: 'askSub', label: 'Last slide, small', labelHi: 'आख़िरी स्लाइड, छोटा', value: "the ones who'd fit in your strip" },
  ],
  draw({ ctx, t, photos, text, accent }) {
    const soft = 'rgba(255,248,240,0.7)';
    // The accent is hero type and doodles on the deep violet: nudged lighter only when it would fade (≥4.5 for text), and on the white print border (≥3).
    const onViolet = accentOn(accent, VIOLET, 4.5);
    const onWhite = accentOn(accent, PAPER);

    // ── 1. Cover: the strip and a stacked statement.
    if (onScreen(ctx, 0)) {
      ground(ctx, 0, VIOLET);
      dots(ctx, 0, 'rgba(255,255,255,0.05)');
      header(ctx, 0, 'PHOTO BOOTH', 1, N, soft, stampFont);
      const sk = prog(t, 0, 0.7, easeBack);
      ctx.save();
      ctx.translate(0, (1 - sk) * 40);
      strip(ctx, 96, 240, -0.035, t, photos.slice(0, 4), text.date || '', accent);
      ctx.restore();
      const bottom = statement(ctx, text.title || '', 176, 80, SW - M - 176, 30, CREAM, t, 0.4, 'besties title');
      ctx.fillStyle = onViolet;
      const sub = text.sub || '';
      const sl = fitLines(ctx, hand, sub, SW - M - 176, 3, handSize(sub, 26), handSize(sub, 18), 0.95, 'besties sub');
      rise(ctx, hprog(prog(t, 0.9, 0.5)), 6, () => paintLines(ctx, sl, 176, bottom + 40, { t, start: 0.9 }));
      doodles(
        ctx,
        t,
        [
          [296, 368, 22, 'star'],
          [224, 392, 18, 'heart'],
          [328, 320, 10, 'star'],
        ],
        onViolet,
      );
    }

    // ── 2. Group slide (body, variant A): one big print and a handwritten line.
    const x2 = SW;
    if (onScreen(ctx, 1)) {
      ground(ctx, x2, LILAC);
      dots(ctx, x2, 'rgba(42,15,87,0.06)');
      header(ctx, x2, 'THE GROUP', 2, N, 'rgba(42,15,87,0.6)', stampFont);
      printAt(ctx, photos[4], { cx: x2 + 180, cy: 192, w: 296, h: 256, rot: 0.025, bottom: 24, shadow: 'rgba(42,15,87,0.3)' }, prog(t, 0.1, 0.6, easeBack), (w, h) => {
        // A berry sticker heart on the print's corner (on the white border, not the photo).
        ctx.fillStyle = onWhite;
        heart(ctx, w / 2 - 18, h / 2 - 22, 22);
        ctx.fill();
      });
      ctx.fillStyle = VIOLET;
      const line = text.line || '';
      const ll = fitLines(ctx, hand, line, SW - M * 2, 2, handSize(line, 40), handSize(line, 26), 0.92, 'besties line');
      rise(ctx, hprog(prog(t, 0.6, 0.6)), 8, () => paintLines(ctx, ll, x2 + M, 376, { t, start: 0.6 }));
    }

    // ── 3. End: an empty strip and the job, a tag.
    const x3 = SW * 2;
    if (onScreen(ctx, 2)) {
      ground(ctx, x3, VIOLET);
      dots(ctx, x3, 'rgba(255,255,255,0.05)');
      header(ctx, x3, 'YOUR TURN', 3, N, soft, stampFont);
      strip(ctx, x3 + 96, 240, 0.03, t, null, '', accent);
      const ab = statement(ctx, text.ask || '', x3 + 176, 152, SW - M - 176, 32, onViolet, t, 0.4, 'besties ask');
      ctx.fillStyle = CREAM;
      const as = text.askSub || '';
      const asl = fitLines(ctx, hand, as, SW - M - 176, 3, handSize(as, 26), handSize(as, 18), 0.95, 'besties askSub');
      paintLines(ctx, asl, x3 + 176, ab + 40, { t, start: 0.8 });
      // An arrow down to the comments.
      const ap = prog(t, 1, 0.5);
      if (ap > 0) {
        ctx.save();
        ctx.globalAlpha = ap;
        ctx.strokeStyle = onViolet;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const ax = x3 + 200;
        const ay = Math.min(ab + 40 + (asl.lines.length - 1) * asl.lead + 32, 384);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax, ay + 32);
        ctx.moveTo(ax - 10, ay + 22);
        ctx.lineTo(ax, ay + 32);
        ctx.lineTo(ax + 10, ay + 22);
        ctx.stroke();
        ctx.restore();
      }
      doodles(
        ctx,
        t,
        [
          [x3 + 312, 88, 14, 'star'],
          [x3 + 288, 400, 18, 'heart'],
        ],
        onViolet,
      );
    }

    grain(ctx, 0.12, W, SH);
  },
};

/** Example copy for the owner's review: Hinglish from the brief's bank [15][16][17][18], Hindi in Devanagari. */
export const bestiesCopy = {
  hinglish: {
    title: 'yeh log hi meri family hai',
    date: 'sat, 14.12',
    sub: 'group chat, but irl',
    line: '"last pic" bola tha… 47 pics pehle',
    ask: 'apne 4 tag karo',
    askSub: 'jo is strip mein fit hote',
  },
  hindi: {
    title: 'यही लोग मेरी फ़ैमिली हैं',
    date: 'शनि, 14.12',
    sub: 'ग्रुप चैट, पर असली',
    line: '"आख़िरी फ़ोटो" बोला था… 47 फ़ोटो पहले',
    ask: 'अपने 4 टैग करो',
    askSub: 'जो इस पट्टी में आते',
  },
};
