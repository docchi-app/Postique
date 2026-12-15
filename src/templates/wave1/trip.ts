/*
 * Trip: 5 slides (wave 1 draft, Personal).
 * Concept: the trip as a journey. Slide 1 is a ticket (the hero photo in its window, from → to, the trip's title,
 * who and when): it works alone as the cover. Slides 2–4 are days: one repeatable unit with two looks (A: one big
 * photo; B: two tall photos side by side), each with a "DAY 01" label and one caption, so it can repeat once variable
 * slides ship. Slide 5 is the map: the stops on a dotted route, and the job, "where next?" for the comments.
 * A dotted route runs along the foot of every slide and across the seams, so the post reads as one journey.
 * Look: Editorial pack on Aqua + sand (sand paper, deep teal ink, an aqua route). Replaces ticket (as the cover) and
 * shoreline (the body); ticket stays as the Status story.
 * Type: Instrument Serif (titles, captions) + Inter Tight (labels, codes): two faces.
 * Scale: 9–11 labels · 14 small line · 18 route · 28 captions · 40–44 titles.
 * No text on photos: captions sit on the sand under each photo.
 */
import { easeBack, grain, photoIn, prog, rrect } from '../../engine/draw';
import { hprog, isDevanagari, paintText } from '../../engine/text';
import type { Img, Template } from '../../engine/types';
import { SANS, SERIF, f } from '../fonts';
import { M, SH, SW, TAU, accentOn, fitLines, ground, header, onScreen, paintLines, rise, seeded, softShadow } from '../wave0/kit';

const N = 5;
const W = SW * N;
const SAND = '#EFE6D6';
const CARD = '#FBF7EE';
const TEAL = '#0E3B43';
const MUTED = 'rgba(14,59,67,0.58)';
const serif = (s: number) => f(400, s, SERIF);
const serifI = (s: number) => f(400, s, SERIF, true);
const label = f(700, 11, SANS);
/** The route line's height on every slide. */
const ROUTE_Y = 432;

/** Sand paper with a faint fibre texture. */
function sand(ctx: CanvasRenderingContext2D, x: number, seed: number) {
  ground(ctx, x, SAND);
  const r = seeded(seed);
  ctx.strokeStyle = 'rgba(120,90,40,0.07)';
  ctx.lineWidth = 0.6;
  for (let k = 0; k < 40; k++) {
    const px = x + r() * SW;
    const py = r() * SH;
    const a = r() * TAU;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + Math.cos(a) * 6, py + Math.sin(a) * 6);
    ctx.stroke();
  }
}

/** Letter-spaced small caps label (Inter Tight), left-aligned unless `align`. */
function caps(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, col: string, align: CanvasTextAlign = 'left') {
  ctx.fillStyle = col;
  ctx.font = f(700, size, SANS);
  ctx.textAlign = align;
  ctx.fillText(isDevanagari(s) ? s : s.toUpperCase(), x, y);
  ctx.textAlign = 'left';
}

/** The ticket: photo window, from → to, the title, a tear line and who / when / days. Slide 1. */
function ticket(ctx: CanvasRenderingContext2D, t: number, img: Img | undefined, text: Record<string, string>, route: string) {
  const k = prog(t, 0.05, 0.7, easeBack);
  if (k <= 0) return;
  const x = M;
  const w = SW - M * 2;
  const y = 56;
  const h = 360;
  const tear = 304;
  ctx.save();
  ctx.translate(SW / 2, y + h / 2 + (1 - k) * 40);
  ctx.rotate(-0.018);
  ctx.translate(-SW / 2, -(y + h / 2));
  ctx.globalAlpha *= Math.min(1, k * 1.5);
  // Card with two notches at the tear line.
  softShadow(ctx, 'rrect', x, y, w, h, 12, 18, 8, 'rgba(14,59,67,0.25)');
  ctx.fillStyle = CARD;
  ctx.beginPath();
  rrect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.fillStyle = SAND;
  ctx.beginPath();
  ctx.arc(x, y + tear, 10, 0, TAU);
  ctx.arc(x + w, y + tear, 10, 0, TAU);
  ctx.fill();
  // Photo window, panning slowly.
  photoIn(ctx, img, () => rrect(ctx, x + 12, y + 12, w - 24, 144, 6), x + 12 - Math.min(t, 4) * 2, y + 12, w - 24 + 8, 144);
  // From → to.
  caps(ctx, 'from', x + 16, y + 184, 9, MUTED);
  caps(ctx, 'to', x + w - 16, y + 184, 9, MUTED, 'right');
  ctx.fillStyle = TEAL;
  const from = (text.from || '').toUpperCase();
  const to = (text.to || '').toUpperCase();
  const fl = fitLines(ctx, (s) => f(800, s, SANS), from, 104, 1, 18, 12, 1, 'trip from');
  const tl = fitLines(ctx, (s) => f(800, s, SANS), to, 104, 1, 18, 12, 1, 'trip to');
  const rs = Math.min(fl.size, tl.size);
  ctx.font = f(800, rs, SANS);
  paintText(ctx, fl.lines[0] ?? '', x + 16, y + 208, { keep: true, plain: true });
  ctx.textAlign = 'right';
  paintText(ctx, tl.lines[0] ?? '', x + w - 16, y + 208, { keep: true, plain: true });
  ctx.textAlign = 'left';
  // The route between them, with a plane flying along it.
  ctx.font = f(800, rs, SANS);
  const fx = x + 16 + ctx.measureText(fl.lines[0] ?? '').width + 12;
  const tx = x + w - 16 - ctx.measureText(tl.lines[0] ?? '').width - 12;
  ctx.strokeStyle = route;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([2, 4]);
  ctx.beginPath();
  ctx.moveTo(fx, y + 202);
  ctx.lineTo(tx, y + 202);
  ctx.stroke();
  ctx.setLineDash([]);
  const pp = prog(t, 0.6, 1.4);
  plane(ctx, fx + (tx - fx) * (0.15 + 0.7 * pp), y + 202, TEAL);
  // Title: the focal line of the ticket.
  ctx.fillStyle = TEAL;
  const title = text.title || '';
  const tt = fitLines(ctx, serif, title, w - 32, 2, isDevanagari(title) ? 32 : 40, 26, 0.9, 'trip title');
  const tBase = y + 256;
  rise(ctx, hprog(prog(t, 0.4, 0.6)), 6, () => paintLines(ctx, tt, x + 16, tBase, { t, start: 0.4 }));
  // Tear line.
  ctx.strokeStyle = 'rgba(14,59,67,0.25)';
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(x + 16, y + tear);
  ctx.lineTo(x + w - 16, y + tear);
  ctx.stroke();
  ctx.setLineDash([]);
  // Who / when / days.
  const cols: [string, string][] = [
    ['who', text.who || ''],
    ['when', text.when || ''],
    ['days', text.days || ''],
  ];
  const cw = [112, 120, 48];
  let cx = x + 16;
  cols.forEach(([kk, v], i) => {
    caps(ctx, kk, cx, y + 328, 9, MUTED);
    ctx.fillStyle = TEAL;
    const vl = fitLines(ctx, (s) => f(800, s, SANS), v.toUpperCase(), cw[i] - 8, 1, 14, 10, 1, 'trip ' + kk);
    paintLines(ctx, vl, cx, y + 346, { keep: true, plain: true });
    cx += cw[i];
  });
  ctx.restore();
}

/** A small plane glyph pointing right, centred on (x, y). */
function plane(ctx: CanvasRenderingContext2D, x: number, y: number, col: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(9, 0);
  ctx.lineTo(-3, -2);
  ctx.lineTo(-7, -9);
  ctx.lineTo(-9, -9);
  ctx.lineTo(-6, -2);
  ctx.lineTo(-10, -2);
  ctx.lineTo(-12, -5);
  ctx.lineTo(-13, -5);
  ctx.lineTo(-12, 0);
  ctx.lineTo(-13, 5);
  ctx.lineTo(-12, 5);
  ctx.lineTo(-10, 2);
  ctx.lineTo(-6, 2);
  ctx.lineTo(-9, 9);
  ctx.lineTo(-7, 9);
  ctx.lineTo(-3, 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * One day: the body unit. A: one big photo; B: two tall photos side by side. Then "DAY 0n" and one caption on the
 * sand. `photos` are this day's photos.
 */
function day(ctx: CanvasRenderingContext2D, x: number, t: number, i: number, n: number, v: 'A' | 'B', photos: (Img | undefined)[], cap: string) {
  sand(ctx, x, 40 + i);
  header(ctx, x, '', i, n, MUTED, label);
  caps(ctx, 'day ' + String(i - 1).padStart(2, '0'), x + M, 40, 11, TEAL);
  const k = prog(t, 0.1, 0.6);
  ctx.save();
  ctx.globalAlpha *= k;
  if (v === 'A') {
    photoIn(ctx, photos[0], () => rrect(ctx, x + M, 56, SW - M * 2, 280, 4), x + M, 56 - (1 - k) * 8, SW - M * 2, 296);
  } else {
    const w2 = (SW - M * 2 - 8) / 2;
    photoIn(ctx, photos[0], () => rrect(ctx, x + M, 56, w2, 280, 4), x + M, 56, w2, 280);
    photoIn(ctx, photos[1], () => rrect(ctx, x + M + w2 + 8, 56, w2, 280, 4), x + M + w2 + 8, 56 + (1 - k) * 12, w2, 280);
  }
  ctx.restore();
  ctx.fillStyle = TEAL;
  const cl = fitLines(ctx, serif, cap, SW - M * 2, 2, isDevanagari(cap) ? 24 : 28, 20, 1, 'trip caption ' + i);
  rise(ctx, hprog(prog(t, 0.5, 0.6)), 6, () => paintLines(ctx, cl, x + M, 376, { t, start: 0.5 }));
}

/** Points of the end map's route for `n` stops (2–6), on a gentle S across the map area. */
function routePoints(n: number, x: number) {
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const u = n === 1 ? 0.5 : i / (n - 1);
    pts.push([x + 56 + u * 248, 104 + Math.sin(u * Math.PI * 1.6 + 0.3) * -56 + u * 64 + 16]);
  }
  return pts;
}

export const tripTpl: Template = {
  id: 'w1-trip',
  name: 'Trip',
  nameHi: 'ट्रिप',
  format: 'carousel',
  pages: N,
  categories: ['carousel', 'travel'],
  light: true,
  slots: 5,
  duration: 4,
  accents: ['#22A699', '#E8833A', '#E2574C', '#3D5AFE'],
  samples: ['himachal-road', 'maggi-hills', 'spiti-valley', 'ladakh-tall', 'coffee-view'],
  fields: [
    { key: 'title', label: 'Title', labelHi: 'टाइटल', value: '48 hours in the hills' },
    { key: 'from', label: 'From', labelHi: 'कहाँ से', value: 'Delhi' },
    { key: 'to', label: 'To', labelHi: 'कहाँ तक', value: 'Manali' },
    { key: 'who', label: 'Who', labelHi: 'कौन', value: 'you + 3' },
    { key: 'when', label: 'When', labelHi: 'कब', value: '24–26 Jan' },
    { key: 'days', label: 'Days', labelHi: 'दिन', value: '3' },
    { key: 'd1', label: 'Day 1 caption', labelHi: 'दिन 1 का कैप्शन', value: 'went out for chai, ended up in the hills' },
    { key: 'd2', label: 'Day 2 caption', labelHi: 'दिन 2 का कैप्शन', value: 'no plan, so it was perfect' },
    { key: 'd3', label: 'Day 3 caption', labelHi: 'दिन 3 का कैप्शन', value: 'zero network, full peace' },
    { key: 'stops', label: 'Stops (with ·)', labelHi: 'रुकने की जगहें (· से)', value: 'Delhi · Mandi · Kasol · Manali' },
    { key: 'ask', label: 'Last slide', labelHi: 'आख़िरी स्लाइड', value: 'where should we go next?' },
    { key: 'askSub', label: 'Last slide, small', labelHi: 'आख़िरी स्लाइड, छोटा', value: 'drop a place in the comments' },
  ],
  draw({ ctx, t, photos, text, accent }) {
    // The accent is only the route and its pins. On each ground it is nudged lighter or darker only if it would fade into it.
    const onCard = accentOn(accent, CARD);
    const onSand = accentOn(accent, SAND);
    const onTeal = accentOn(accent, TEAL);

    // ── 1. Cover: the ticket.
    if (onScreen(ctx, 0)) {
      sand(ctx, 0, 1);
      header(ctx, 0, '', 1, N, MUTED, label);
      caps(ctx, 'one way', M, 40, 11, TEAL);
      ticket(ctx, t, photos[0], text, onCard);
    }

    // ── 2–4. Days: A, B, A.
    if (onScreen(ctx, 1)) day(ctx, SW, t, 2, N, 'A', [photos[1]], text.d1 || '');
    if (onScreen(ctx, 2)) day(ctx, SW * 2, t, 3, N, 'B', [photos[2], photos[3]], text.d2 || '');
    if (onScreen(ctx, 3)) day(ctx, SW * 3, t, 4, N, 'A', [photos[4]], text.d3 || '');

    // ── 5. End: the map, and the ask.
    const x5 = SW * 4;
    if (onScreen(ctx, 4)) {
      ctx.save();
      ground(ctx, x5, TEAL);
      header(ctx, x5, '', 5, N, 'rgba(251,247,238,0.7)', label);
      caps(ctx, 'the route', x5 + M, 40, 11, 'rgba(251,247,238,0.7)');
      const stops = (text.stops || '')
        .split(/\s*[·•,|>→-]\s*/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 6);
      const pts = routePoints(Math.max(stops.length, 2), x5);
      const mp = prog(t, 0.2, 1.4);
      // Contour-ish rings: a quiet map texture.
      ctx.strokeStyle = 'rgba(251,247,238,0.07)';
      ctx.lineWidth = 1;
      for (let r = 24; r < 200; r += 16) {
        ctx.beginPath();
        ctx.ellipse(x5 + 250, 150, r * 1.3, r * 0.8, -0.3, 0, TAU);
        ctx.stroke();
      }
      ctx.strokeStyle = onTeal;
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      pts.forEach(([px, py], i) => {
        if (i === 0) ctx.moveTo(px, py);
        else {
          const [qx, qy] = pts[i - 1];
          ctx.bezierCurveTo(qx + 40, qy, px - 40, py, px, py);
        }
      });
      ctx.save();
      ctx.beginPath();
      ctx.rect(x5, 0, M + 32 + 260 * mp, SH);
      ctx.clip();
      ctx.beginPath();
      pts.forEach(([px, py], i) => {
        if (i === 0) ctx.moveTo(px, py);
        else {
          const [qx, qy] = pts[i - 1];
          ctx.bezierCurveTo(qx + 40, qy, px - 40, py, px, py);
        }
      });
      ctx.stroke();
      ctx.restore();
      ctx.setLineDash([]);
      stops.forEach((s, i) => {
        const [px, py] = pts[i];
        const k = prog(t, 0.3 + i * 0.25, 0.4, easeBack);
        if (k <= 0) return;
        ctx.beginPath();
        ctx.arc(px, py, 6 * k, 0, TAU);
        ctx.fillStyle = i === stops.length - 1 ? onTeal : '#FBF7EE';
        ctx.fill();
        ctx.strokeStyle = TEAL;
        ctx.lineWidth = 2;
        ctx.stroke();
        // Labels above or below the pin, away from the line's next bend; kept inside the margins.
        ctx.fillStyle = '#FBF7EE';
        const sl = fitLines(ctx, (z) => f(800, z, SANS), isDevanagari(s) ? s : s.toUpperCase(), 96, 1, 11, 9, 1, 'trip stop');
        ctx.font = f(800, sl.size, SANS);
        const lw = ctx.measureText(sl.lines[0] ?? '').width;
        const lx = Math.min(Math.max(px - lw / 2, x5 + M), x5 + SW - M - lw);
        const below = i % 2 === 1;
        paintLines(ctx, sl, lx, below ? py + 24 : py - 14, { keep: true, plain: true });
      });
      ctx.fillStyle = '#FBF7EE';
      const ask = text.ask || '';
      const al = fitLines(ctx, serifI, ask, SW - M * 2, 2, isDevanagari(ask) ? 34 : 44, 30, 0.92, 'trip ask');
      const aBase = 352 - (al.lines.length - 1) * al.lead;
      rise(ctx, hprog(prog(t, 0.8, 0.6)), 8, () => paintLines(ctx, al, x5 + M, aBase, { t, start: 0.8 }));
      ctx.fillStyle = 'rgba(251,247,238,0.75)';
      const sl = fitLines(ctx, (s) => f(600, s, SANS), text.askSub || '', SW - M * 2 - 32, 1, 14, 12, 1.35, 'trip askSub');
      paintLines(ctx, sl, x5 + M, 392, { t, start: 1 });
      // A comment pointer after the small line.
      ctx.font = f(600, sl.size, SANS);
      const sw = ctx.measureText(sl.lines[0] ?? '').width;
      ctx.strokeStyle = onTeal;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x5 + M + sw + 12, 380);
      ctx.lineTo(x5 + M + sw + 12, 394);
      ctx.moveTo(x5 + M + sw + 7, 389);
      ctx.lineTo(x5 + M + sw + 12, 394);
      ctx.lineTo(x5 + M + sw + 17, 389);
      ctx.stroke();
      ctx.restore();
    }

    // The route along the foot of slides 1–4, across the seams, into the map.
    ctx.strokeStyle = onSand;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([2, 5]);
    ctx.beginPath();
    ctx.moveTo(M, ROUTE_Y);
    ctx.lineTo(Math.min(SW * 4 + 8, M + SW * 4 * prog(t, 0.2, 2)), ROUTE_Y);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(i * SW + SW / 2, ROUTE_Y, 3, 0, TAU);
      ctx.fillStyle = i === 0 ? onSand : SAND;
      ctx.fill();
      ctx.strokeStyle = onSand;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    grain(ctx, 0.1, W, SH);
  },
};

/** Example copy for the owner's review: Hinglish from the brief's bank [11][12][13][14], Hindi in Devanagari. */
export const tripCopy = {
  hinglish: {
    title: 'long weekend tha, poora trip kar diya',
    from: 'Delhi',
    to: 'Manali',
    who: 'tum + 3',
    when: '24–26 Jan',
    days: '3',
    d1: 'chai peene nikle the, pahaadon mein pahunch gaye',
    d2: 'plan nahi tha, isliye perfect tha',
    d3: '48 ghante, zero network, full sukoon',
    stops: 'Delhi · Mandi · Kasol · Manali',
    ask: 'ab agla trip kahan?',
    askSub: 'comments mein jagah batao',
  },
  hindi: {
    title: 'पहाड़ों में 48 घंटे',
    from: 'दिल्ली',
    to: 'मनाली',
    who: 'तुम + 3',
    when: '24–26 जनवरी',
    days: '3',
    d1: 'चाय पीने निकले थे, पहाड़ों में पहुँच गए',
    d2: 'प्लान नहीं था, इसलिए परफ़ेक्ट था',
    d3: 'नेटवर्क ज़ीरो, सुकून पूरा',
    stops: 'दिल्ली · मंडी · कसोल · मनाली',
    ask: 'अगला ट्रिप कहाँ?',
    askSub: 'कमेंट में जगह बताओ',
  },
};
