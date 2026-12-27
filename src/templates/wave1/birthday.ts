/*
 * Birthday: 4 slides (wave 1 draft, Personal).
 * Concept: the birthday as a little magazine. Slide 1: the age in huge foil numerals behind the birthday person's
 * photo, and one line: it works alone as the cover. Slides 2–3: memories from the year, the repeatable body (A: one
 * print and a line; B: two prints and a line). Slide 4's job is the comments: "drop a wish", over a candle-lit photo.
 * Look: cake pink and cherry with a silver-pink foil (Pixiedusted foil + a warm red), sprinkles, scalloped edges.
 * Type: Anton (numerals, labels) + Instrument Serif italic (lines): two faces.
 * Scale: 11–12 labels · 28 captions · 44 titles · 240 numerals.
 * The @handle starts empty and is hidden when blank ("for @…" on the cover, for a friend's birthday).
 * Builds on birthday (the 1-photo story stays as the Status version).
 */
import { easeBack, grain, photoIn, prog, rrect } from '../../engine/draw';
import { photoShape } from '../../engine/luma';
import { hprog, isDevanagari, paintText } from '../../engine/text';
import type { Img, Template } from '../../engine/types';
import { ANTON, SERIF, f } from '../fonts';
import { M, SH, SW, TAU, accentOn, fitLines, ground, header, onColour, onScreen, paintLines, printAt, rise, seeded, softShadow, wordCuts } from '../wave0/kit';

const N = 4;
const W = SW * N;
const PINK = '#FBE4EA';
const CREAM = '#FFF6F2';
const serifI = (s: number) => f(400, s, SERIF, true);
const anton = (s: number) => f(400, s, ANTON);
const label = f(400, 12, ANTON);

/** Silver-pink foil across a box: the numerals' fill. */
function foil(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, t: number) {
  const sh = ((t * 0.25) % 1) * 0.6;
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#C9CDD8');
  g.addColorStop(0.2 + sh * 0.3, '#FFFFFF');
  g.addColorStop(0.42, '#F4B9CB');
  g.addColorStop(0.62, '#B9C0CF');
  g.addColorStop(0.8, '#FFFFFF');
  g.addColorStop(1, '#E7A3B8');
  return g;
}

/** Sprinkles: short rounded dashes in the palette, seeded so they stay put. */
function sprinkles(ctx: CanvasRenderingContext2D, x: number, seed: number, cols: string[], n = 26, avoid?: (px: number, py: number) => boolean) {
  const r = seeded(seed);
  ctx.lineCap = 'round';
  ctx.lineWidth = 3;
  for (let i = 0; i < n; i++) {
    const px = x + 16 + r() * (SW - 32);
    const py = 56 + r() * (SH - 88);
    const a = r() * TAU;
    const c = cols[i % cols.length];
    if (avoid?.(px - x, py)) continue;
    ctx.strokeStyle = c;
    ctx.beginPath();
    ctx.moveTo(px - Math.cos(a) * 4, py - Math.sin(a) * 4);
    ctx.lineTo(px + Math.cos(a) * 4, py + Math.sin(a) * 4);
    ctx.stroke();
  }
}

/** The cover's photo window; its curve is a half circle, so for taps the arch is as high as half the width (`photoShape`). */
const PA = { x: 104, y: 144, w: 152, h: 192 };
const PHOTO_ARCH_SHAPE = { arch: PA.w / 2 / PA.h };

/** An arch-topped window path (a cake-box window), x/y top-left. */
function arch(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + w / 2);
  ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
}

/** A scalloped edge along y (icing), from x0 to x1, bumps of radius r, filled with `col` downwards to `to`. */
function scallop(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number, r: number, col: string, to: number) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(x0, to);
  ctx.lineTo(x0, y);
  for (let x = x0; x < x1; x += r * 2) ctx.arc(x + r, y, r, Math.PI, 0, false);
  ctx.lineTo(x1, to);
  ctx.closePath();
  ctx.fill();
}

/** One memory slide (the body unit). A: one print; B: two prints. Then one line in serif italic. */
function memory(ctx: CanvasRenderingContext2D, x: number, t: number, i: number, v: 'A' | 'B', photos: (Img | undefined)[], line: string, accent: string) {
  ground(ctx, x, PINK);
  const ink = accentOn(accent, PINK, 4.5);
  sprinkles(ctx, x, 20 + i, [accent, '#F4B9CB', '#B9C0CF'], 18, (px) => px > 32 && px < 328);
  header(ctx, x, 'MEMORY ' + String(i - 1).padStart(2, '0'), i, N, ink, label);
  const k = (s: number) => prog(t, s, 0.6, easeBack);
  if (v === 'A') {
    printAt(ctx, photos[0], { cx: x + 180, cy: 200, w: 264, h: 288, rot: -0.03, bottom: 40, shadow: 'rgba(120,20,40,0.22)' }, k(0.1));
  } else {
    printAt(ctx, photos[0], { cx: x + 128, cy: 184, w: 184, h: 224, rot: -0.06, bottom: 32, shadow: 'rgba(120,20,40,0.22)' }, k(0.1));
    printAt(ctx, photos[1], { cx: x + 240, cy: 232, w: 168, h: 200, rot: 0.05, bottom: 32, shadow: 'rgba(120,20,40,0.22)' }, k(0.3));
  }
  ctx.fillStyle = ink;
  const ll = fitLines(ctx, serifI, line, SW - M * 2, 2, isDevanagari(line) ? 26 : 32, 22, 0.95, 'bday memory ' + i);
  const base = 400 - (ll.lines.length - 1) * ll.lead;
  rise(ctx, hprog(prog(t, 0.6, 0.6)), 6, () => paintLines(ctx, ll, x + M, base, { t, start: 0.6 }));
}

export const birthdayW1Tpl: Template = {
  id: 'w1-birthday',
  name: 'Birthday',
  nameHi: 'बर्थडे',
  format: 'carousel',
  pages: N,
  categories: ['carousel', 'birthday'],
  light: true,
  slots: 5,
  duration: 4,
  accents: ['#C8102E', '#6A2BD9', '#0F7B5F', '#1F2A6B'],
  samples: ['flowers-window', 'party-balloons', 'popcorn-movie', 'mithai', 'cake-candles'],
  fields: [
    { key: 'age', label: 'Age (big number)', labelHi: 'उम्र (बड़ा नंबर)', value: '22' },
    { key: 'title', label: 'Cover line', labelHi: 'कवर की लाइन', value: 'and thriving' },
    { key: 'date', label: 'Date (optional)', labelHi: 'तारीख़ (चाहें तो)', value: '' },
    { key: 'handle', label: 'Their @handle (optional)', labelHi: 'उनका @हैंडल (चाहें तो)', value: '' },
    { key: 'm1', label: 'Memory 1', labelHi: 'याद 1', value: 'less cake, more drama' },
    { key: 'm2', label: 'Memory 2', labelHi: 'याद 2', value: 'the year i said yes to everything' },
    { key: 'wish', label: 'Last slide', labelHi: 'आख़िरी स्लाइड', value: 'drop a wish in the comments' },
    { key: 'wishSub', label: 'Last slide, small', labelHi: 'आख़िरी स्लाइड, छोटा', value: 'best one gets cake' },
  ],
  draw({ ctx, t, photos, text, accent }) {
    // Cherry (or any accent) as text on the pink ground is nudged only if it would fade (≥4.5); the last slide uses the accent as its ground, with whichever ink reads better on it.
    const ink = accentOn(accent, PINK, 4.5);
    const onAccent = onColour(accent, '#1A0A10', CREAM);

    // ── 1. Cover: foil age behind the photo, and one line.
    if (onScreen(ctx, 0)) {
      ground(ctx, 0, PINK);
      sprinkles(ctx, 0, 1, [accent, '#F4B9CB', '#B9C0CF'], 34, (px, py) => py > 56 && px > 32 && px < 328);
      // The header names whose birthday it is when a handle is given, else the date, else just "BIRTHDAY".
      const who = text.handle ? 'FOR ' + text.handle : text.date || 'BIRTHDAY';
      if (who.length > 22 || (text.age || '').length > 3) wordCuts.n++;
      header(ctx, 0, (isDevanagari(who) ? who : who.toUpperCase()).slice(0, 22), 1, N, ink, label);
      const age = (text.age || '').slice(0, 3);
      const nk = prog(t, 0.05, 0.7, easeBack);
      if (age && nk > 0) {
        ctx.save();
        ctx.translate(0, (1 - nk) * 24);
        ctx.globalAlpha = Math.min(1, nk * 1.5);
        // As big as fits the width: the numerals' tops stay clear above the photo, so the age always reads.
        ctx.textAlign = 'center';
        const size = fitLines(ctx, anton, age, SW - M * 2 - 8, 1, 304, 120, 1, 'bday age').size;
        ctx.font = anton(size);
        const ay = 64 + size * 0.86;
        // A cherry shadow under the foil gives the numerals depth.
        ctx.fillStyle = accent;
        paintText(ctx, age, SW / 2 + 3, ay + 4, { keep: true, plain: true });
        const aw = ctx.measureText(age).width;
        ctx.fillStyle = foil(ctx, SW / 2 - aw / 2, 64, aw, size * 0.86, t);
        paintText(ctx, age, SW / 2 - 1, ay, { keep: true, plain: true });
        ctx.textAlign = 'left';
        ctx.restore();
      }
      // The photo in an arch, over the numerals' lower half: the focal pair.
      const pk = prog(t, 0.25, 0.7, easeBack);
      if (pk > 0) {
        ctx.save();
        ctx.translate(0, (1 - pk) * 24);
        ctx.globalAlpha = Math.min(1, pk * 1.5);
        softShadow(ctx, arch, 96, 136, 168, 208, 0, 18, 8, 'rgba(120,20,40,0.25)');
        ctx.fillStyle = CREAM;
        arch(ctx, 96, 136, 168, 208);
        ctx.fill();
        photoShape(PHOTO_ARCH_SHAPE);
        photoIn(ctx, photos[0], () => arch(ctx, PA.x, PA.y, PA.w, PA.h), PA.x, PA.y, PA.w, PA.h);
        photoShape('rect');
        ctx.restore();
      }
      ctx.fillStyle = ink;
      const title = text.title || '';
      const tl = fitLines(ctx, serifI, title, SW - M * 2, 2, isDevanagari(title) ? 34 : 44, 30, 0.9, 'bday title');
      const tBase = tl.lines.length > 1 ? 412 - tl.lead : 400;
      ctx.textAlign = 'center';
      rise(ctx, hprog(prog(t, 0.6, 0.6)), 8, () => paintLines(ctx, tl, SW / 2, tBase, { t, start: 0.6 }));
      ctx.textAlign = 'left';
    }

    // ── 2–3. Memories: A, B.
    if (onScreen(ctx, 1)) memory(ctx, SW, t, 2, 'A', [photos[1]], text.m1 || '', accent);
    if (onScreen(ctx, 2)) memory(ctx, SW * 2, t, 3, 'B', [photos[2], photos[3]], text.m2 || '', accent);

    // ── 4. End: the wish. Cherry ground, a candle-lit photo under icing, the ask.
    const x4 = SW * 3;
    if (onScreen(ctx, 3)) {
      ground(ctx, x4, accent);
      header(ctx, x4, 'MAKE A WISH', 4, N, onAccent === CREAM ? 'rgba(255,246,242,0.8)' : 'rgba(26,10,16,0.75)', label);
      const ck = prog(t, 0.1, 0.6);
      ctx.save();
      ctx.globalAlpha = ck;
      photoIn(ctx, photos[4], () => rrect(ctx, x4 + M, 56, SW - M * 2, 192, 8), x4 + M, 56 - (1 - ck) * 8, SW - M * 2, 200);
      ctx.restore();
      // Icing over the photo's foot.
      ctx.save();
      ctx.beginPath();
      ctx.rect(x4, 0, SW, SH);
      ctx.clip();
      scallop(ctx, x4 + M, x4 + SW - M, 248, 8, accent, 256);
      ctx.restore();
      ctx.fillStyle = onAccent;
      const wish = text.wish || '';
      const wl = fitLines(ctx, serifI, wish, SW - M * 2, 2, isDevanagari(wish) ? 34 : 44, 30, 0.92, 'bday wish');
      rise(ctx, hprog(prog(t, 0.5, 0.6)), 8, () => paintLines(ctx, wl, x4 + M, 312, { t, start: 0.5 }));
      const wEnd = 312 + (wl.lines.length - 1) * wl.lead;
      ctx.fillStyle = onAccent === CREAM ? 'rgba(255,246,242,0.85)' : 'rgba(26,10,16,0.85)';
      const sl = fitLines(ctx, anton, (text.wishSub || '').toUpperCase(), SW - M * 2 - 40, 1, 16, 12, 1, 'bday wishSub');
      paintLines(ctx, sl, x4 + M, Math.max(wEnd + 40, 392), { keep: true, t, start: 0.8 });
      // A comment bubble after the small line.
      ctx.font = anton(sl.size);
      const bx = x4 + M + ctx.measureText(sl.lines[0] ?? '').width + 16;
      const by = Math.max(wEnd + 40, 392) - 14;
      const bk = prog(t, 1, 0.4, easeBack);
      if (bk > 0) {
        ctx.save();
        ctx.translate(bx + 12, by + 8);
        ctx.scale(bk, bk);
        ctx.fillStyle = onAccent;
        rrect(ctx, -12, -10, 24, 18, 6);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-6, 7);
        ctx.lineTo(-8, 14);
        ctx.lineTo(1, 7);
        ctx.fill();
        ctx.restore();
      }
    }
    grain(ctx, 0.1, W, SH);
  },
};

/** Example copy for the owner's review: Hinglish from the brief's bank [23][24][25], Hindi in Devanagari. */
export const birthdayCopy = {
  hinglish: {
    age: '22',
    title: 'birthday week chal raha hai, sab maaf hai',
    date: '',
    handle: '',
    m1: 'cake kam, drama zyada',
    m2: 'ek saal aur, level up ho gaya',
    wish: 'comments mein wish karo',
    wishSub: 'best wish ko cake milega',
  },
  hindi: {
    age: '22',
    title: 'बर्थडे वीक चल रहा है',
    date: '',
    handle: '',
    m1: 'केक कम, ड्रामा ज़्यादा',
    m2: 'एक साल और, लेवल अप',
    wish: 'कमेंट में विश करो',
    wishSub: 'सबसे अच्छी विश को केक',
  },
};
