/*
 * Festive card: 1 slide, and its 3-slide variant (wave 1 draft, Personal + Creator).
 * Concept: a greeting card for the calendar. One photo in a jharokha (Mughal arch) window, a short greeting in bold
 * type, one line underneath. The look is picked with the colour swatch: each swatch is an occasion with its own
 * ground, motif and palette. Lohri (bonfire sparks, haldi + fire), Sankranti (kites on a sky ground), Republic Day
 * (saffron, white and green bunting on cream; no flag or emblem) and a festive look (marigold toran on rani) that
 * Holi, Eid, Diwali and others reach by copy alone.
 * 3-slide variant: the card as the cover, a body slide with two more photos and a line, and an end slide whose job
 * is a share: "send this to the family group".
 * Look: Desi pop. Type: Unbounded 900 (greeting, kicker) + Instrument Serif italic (lines): two faces.
 * Scale: 10 kicker · 20–22 lines · 28 end statement · 36–40 greeting.
 * The @handle starts empty and is hidden when blank. No text on photos.
 */
import { easeBack, grain, photoIn, prog } from '../../engine/draw';
import { hprog, isDevanagari } from '../../engine/text';
import type { Img, Template } from '../../engine/types';
import { DISPLAY, SERIF, f } from '../fonts';
import { M, SH, SW, TAU, fitLines, ground, header, paintLines, rise, seeded } from './kit';

const disp = (s: number) => f(900, s, DISPLAY);
const serifI = (s: number) => f(400, s, SERIF, true);
const kickFont = f(900, 10, DISPLAY);

type Look = {
  id: 'lohri' | 'sankranti' | 'republic' | 'festive';
  bg: string;
  /** Greeting colour. */
  ink: string;
  /** Kicker, line and small marks. */
  soft: string;
  /** The arch's frame. */
  frame: string;
  /** Motif colours. */
  cols: string[];
};

const LOOKS: Look[] = [
  { id: 'lohri', bg: '#2A0B0B', ink: '#FFE9C7', soft: 'rgba(255,233,199,0.78)', frame: '#F7B500', cols: ['#FF7A1A', '#F7B500', '#FFD27A'] },
  { id: 'sankranti', bg: '#D6F0FF', ink: '#0B2A4A', soft: 'rgba(11,42,74,0.72)', frame: '#FFFFFF', cols: ['#E91E63', '#F7B500', '#12A150', '#3D5AFE'] },
  { id: 'republic', bg: '#FFF6E6', ink: '#0A1F5C', soft: 'rgba(10,31,92,0.72)', frame: '#FFFFFF', cols: ['#FF8F1F', '#FFFFFF', '#138808'] },
  { id: 'festive', bg: '#A3104A', ink: '#FFF3D6', soft: 'rgba(255,243,214,0.8)', frame: '#FFC21A', cols: ['#FF9F1C', '#FFC21A', '#2E7D32'] },
];
/** Swatches shown in the colour picker: one per occasion (its main colour). */
const SWATCHES = ['#FF7A1A', '#E91E63', '#138808', '#A3104A'];
const lookOf = (accent: string) => LOOKS[Math.max(0, SWATCHES.indexOf(accent))];

/** A jharokha (Mughal arch) window: straight sides, an ogee top meeting in a point. x/y top-left. */
function jharokha(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const s = y + w * 0.42;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, s);
  ctx.bezierCurveTo(x, y + w * 0.14, x + w * 0.34, y + w * 0.16, x + w / 2, y);
  ctx.bezierCurveTo(x + w * 0.66, y + w * 0.16, x + w, y + w * 0.14, x + w, s);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
}

/** The framed arch with a photo: frame, inner line, photo. */
function archPhoto(ctx: CanvasRenderingContext2D, img: Img | undefined, x: number, y: number, w: number, h: number, L: Look, k: number) {
  if (k <= 0) return;
  ctx.save();
  ctx.translate(0, (1 - k) * 20);
  ctx.globalAlpha *= Math.min(1, k * 1.5);
  ctx.shadowColor = 'rgba(0,0,0,0.28)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = L.frame;
  jharokha(ctx, x, y, w, h);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  if (L.id === 'republic') {
    // A saffron and green inner line: the tricolour without the flag.
    ctx.strokeStyle = L.cols[0];
    ctx.lineWidth = 2;
    jharokha(ctx, x + 3, y + 4, w - 6, h - 7);
    ctx.stroke();
    ctx.strokeStyle = L.cols[2];
    jharokha(ctx, x + 6, y + 8, w - 12, h - 14);
    ctx.stroke();
  }
  photoIn(ctx, img, () => jharokha(ctx, x + 8, y + 12, w - 16, h - 20), x + 8, y + 12, w - 16, h - 20);
  ctx.restore();
}

/** The occasion's motif, across the top of a slide (sparks also rise over the ground). */
function motif(ctx: CanvasRenderingContext2D, x: number, t: number, L: Look, seed: number) {
  const r = seeded(seed);
  if (L.id === 'lohri') {
    // A warm glow from below and sparks rising.
    const g = ctx.createRadialGradient(x + SW / 2, SH + 40, 20, x + SW / 2, SH + 40, 360);
    g.addColorStop(0, 'rgba(255,122,26,0.55)');
    g.addColorStop(1, 'rgba(255,122,26,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, SW, SH);
    for (let i = 0; i < 46; i++) {
      const sx = x + 8 + r() * (SW - 16);
      const sp = 12 + r() * 30;
      const sy = (((r() * SH - t * sp) % SH) + SH) % SH;
      const rr = 0.8 + r() * 1.8;
      ctx.fillStyle = L.cols[i % L.cols.length];
      ctx.globalAlpha = 0.35 + (sy / SH) * 0.6;
      ctx.beginPath();
      ctx.arc(sx, sy, rr, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (L.id === 'sankranti') {
    // Kites with tails and strings, drifting a little.
    const kites: [number, number, number, number][] = [
      [56, 64, 22, -0.3],
      [300, 52, 28, 0.25],
      [320, 196, 16, 0.4],
      [40, 236, 14, -0.2],
    ];
    kites.forEach(([kx, ky, s, rot], i) => {
      const dx = Math.sin(t * 1.2 + i) * 3;
      const col = L.cols[i % L.cols.length];
      ctx.save();
      ctx.translate(x + kx + dx, ky);
      ctx.rotate(rot);
      ctx.strokeStyle = 'rgba(11,42,74,0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, s);
      ctx.bezierCurveTo(s * 0.6, s * 2, -s * 0.8, s * 3, s * 0.4, s * 4.4);
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.8, 0);
      ctx.lineTo(0, s);
      ctx.lineTo(-s * 0.8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(0, s);
      ctx.moveTo(-s * 0.8, 0);
      ctx.lineTo(s * 0.8, 0);
      ctx.stroke();
      // Tail bows.
      ctx.fillStyle = L.cols[(i + 1) % L.cols.length];
      ctx.beginPath();
      ctx.moveTo(0, s);
      ctx.lineTo(-4, s + 7);
      ctx.lineTo(4, s + 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
  } else if (L.id === 'republic') {
    // Bunting: saffron, white and green pennants on a sagging string.
    const y0 = 16;
    const sag = 14;
    const at = (u: number) => y0 + Math.sin(u * Math.PI) * sag;
    ctx.strokeStyle = 'rgba(10,31,92,0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let u = 0; u <= 1.001; u += 0.05) {
      const px = x - 8 + u * (SW + 16);
      if (u === 0) ctx.moveTo(px, at(u));
      else ctx.lineTo(px, at(u));
    }
    ctx.stroke();
    const n = 11;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      const px = x - 8 + u * (SW + 16);
      const py = at(u);
      const k = prog(t, 0.1 + i * 0.05, 0.4, easeBack);
      if (k <= 0) continue;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(Math.cos(u * Math.PI) * -0.25 + Math.sin(t * 2 + i) * 0.04);
      ctx.scale(1, k);
      ctx.fillStyle = L.cols[i % 3];
      ctx.shadowColor = 'rgba(10,31,92,0.18)';
      ctx.shadowBlur = 3;
      ctx.shadowOffsetY = 1;
      ctx.beginPath();
      ctx.moveTo(-11, 0);
      ctx.lineTo(11, 0);
      ctx.lineTo(0, 26);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else {
    // A marigold toran: a garland of flowers with mango leaves hanging between.
    const y0 = 14;
    ctx.strokeStyle = 'rgba(255,243,214,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(x + SW, y0);
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const px = x + 15 + i * 30;
      const drop = 16 + ((i % 3) === 1 ? 12 : 0);
      if (i % 2 === 1) {
        // Leaf.
        ctx.save();
        ctx.translate(px, y0);
        ctx.fillStyle = L.cols[2];
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(8, 14, 0, 30);
        ctx.quadraticCurveTo(-8, 14, 0, 0);
        ctx.fill();
        ctx.restore();
        continue;
      }
      for (let j = 0; j < 3; j++) {
        const fy = y0 + 6 + j * 11 + (j === 2 ? drop - 16 : 0);
        if (j === 2 && drop < 20) continue;
        ctx.fillStyle = L.cols[(i / 2 + j) % 2 === 0 ? 0 : 1];
        ctx.beginPath();
        for (let p = 0; p < 8; p++) {
          const a = (p / 8) * TAU;
          ctx.moveTo(px, fy);
          ctx.arc(px + Math.cos(a) * 3, fy + Math.sin(a) * 3, 3.2, 0, TAU);
        }
        ctx.fill();
      }
    }
  }
}

type Txt = Record<string, string>;

/** The card: motif, arch photo, kicker (+ handle), greeting and line. Slide 1 of both versions. */
function card(ctx: CanvasRenderingContext2D, x: number, t: number, img: Img | undefined, text: Txt, L: Look, i: number, n: number) {
  ground(ctx, x, L.bg);
  motif(ctx, x, t, L, 3 + i);
  if (n > 1) header(ctx, x, '', i, n, L.soft, kickFont);
  archPhoto(ctx, img, x + 88, 56, 184, 240, L, prog(t, 0.1, 0.7, easeBack));
  // Kicker: the date, and the handle when there is one.
  const kick = [text.kicker || '', text.handle || ''].filter(Boolean).join(' · ');
  ctx.fillStyle = L.soft;
  ctx.textAlign = 'center';
  const kl = fitLines(ctx, (s) => f(900, s, DISPLAY), isDevanagari(kick) ? kick : kick.toUpperCase(), SW - M * 2, 1, 10, 9, 1, 'fest kicker');
  paintLines(ctx, kl, x + SW / 2, 320, { keep: true, plain: true });
  // Greeting: the focal line.
  ctx.fillStyle = L.ink;
  const greet = text.greet || '';
  const gl = fitLines(ctx, disp, greet, SW - M * 2, 2, isDevanagari(greet) ? 32 : 36, 22, 1.02, 'fest greet');
  const gBase = gl.lines.length > 1 ? 352 : 364;
  rise(ctx, hprog(prog(t, 0.5, 0.6)), 8, () => paintLines(ctx, gl, x + SW / 2, gBase, { t, start: 0.5 }));
  const gEnd = gBase + (gl.lines.length - 1) * gl.lead;
  ctx.fillStyle = L.soft;
  const line = text.line || '';
  const ll = fitLines(ctx, serifI, line, SW - M * 2, 1, isDevanagari(line) ? 18 : 22, 16, 1, 'fest line');
  paintLines(ctx, ll, x + SW / 2, Math.max(gEnd + 30, 400), { t, start: 0.9 });
  ctx.textAlign = 'left';
}

export const festiveTpl: Template = {
  id: 'w1-festive',
  name: 'Festive card: 1 photo',
  nameHi: 'त्योहार कार्ड: 1 फ़ोटो',
  format: 'carousel',
  pages: 1,
  categories: ['friends', 'shops'],
  light: (a) => lookOf(a).id === 'sankranti' || lookOf(a).id === 'republic',
  slots: 1,
  duration: 4,
  accents: SWATCHES,
  samples: ['diya-diwali'],
  fields: [
    { key: 'greet', label: 'Greeting', labelHi: 'बधाई', value: 'happy lohri' },
    { key: 'line', label: 'Line', labelHi: 'लाइन', value: 'from us, with gajak and love' },
    { key: 'kicker', label: 'Date', labelHi: 'तारीख़', value: '13 January' },
    { key: 'handle', label: 'Your @handle (optional)', labelHi: 'आपका @हैंडल (चाहें तो)', value: '' },
  ],
  draw({ ctx, t, photos, text, accent }) {
    card(ctx, 0, t, photos[0], text, lookOf(accent), 1, 1);
    grain(ctx, 0.1, SW, SH);
  },
};

export const festive3Tpl: Template = {
  id: 'w1-festive-3',
  name: 'Festive card: 3 slides',
  nameHi: 'त्योहार कार्ड: 3 स्लाइड',
  format: 'carousel',
  pages: 3,
  categories: ['carousel', 'friends', 'shops'],
  light: festiveTpl.light,
  slots: 3,
  duration: 4,
  accents: SWATCHES,
  samples: ['diya-diwali', 'mithai', 'flowers-window'],
  fields: [
    { key: 'greet', label: 'Greeting', labelHi: 'बधाई', value: 'happy lohri' },
    { key: 'line', label: 'Line', labelHi: 'लाइन', value: 'from us, with gajak and love' },
    { key: 'kicker', label: 'Date', labelHi: 'तारीख़', value: '13 January' },
    { key: 'handle', label: 'Your @handle (optional)', labelHi: 'आपका @हैंडल (चाहें तो)', value: '' },
    { key: 'mid', label: 'Slide 2 line', labelHi: 'स्लाइड 2 की लाइन', value: 'bonfire, gajak and our people' },
    { key: 'end', label: 'Last slide', labelHi: 'आख़िरी स्लाइड', value: 'send this to the family group' },
    { key: 'endSub', label: 'Last slide, small', labelHi: 'आख़िरी स्लाइड, छोटा', value: "they'll forward it anyway" },
  ],
  draw({ ctx, t, photos, text, accent }) {
    const L = lookOf(accent);
    card(ctx, 0, t, photos[0], text, L, 1, 3);

    // ── 2. Body: two more arches and a line.
    const x2 = SW;
    ground(ctx, x2, L.bg);
    motif(ctx, x2, t, L, 9);
    header(ctx, x2, '', 2, 3, L.soft, kickFont);
    archPhoto(ctx, photos[1], x2 + M, 72, 148, 216, L, prog(t, 0.1, 0.7, easeBack));
    archPhoto(ctx, photos[2], x2 + SW - M - 148, 104, 148, 216, L, prog(t, 0.3, 0.7, easeBack));
    ctx.fillStyle = L.ink;
    const mid = text.mid || '';
    const ml = fitLines(ctx, serifI, mid, SW - M * 2, 2, isDevanagari(mid) ? 26 : 32, 22, 0.95, 'fest mid');
    rise(ctx, hprog(prog(t, 0.6, 0.6)), 6, () => paintLines(ctx, ml, x2 + M, 376, { t, start: 0.6 }));

    // ── 3. End: the share.
    const x3 = SW * 2;
    ground(ctx, x3, L.bg);
    motif(ctx, x3, t, L, 13);
    header(ctx, x3, '', 3, 3, L.soft, kickFont);
    // A small copy of the card's arch: the thing being sent.
    archPhoto(ctx, photos[0], x3 + M, 64, 88, 120, L, prog(t, 0.1, 0.6, easeBack));
    ctx.fillStyle = L.ink;
    const end = text.end || '';
    const el = fitLines(ctx, disp, end, SW - M * 2, 4, isDevanagari(end) ? 30 : 34, 22, 1.08, 'fest end');
    const eTop = 248;
    rise(ctx, hprog(prog(t, 0.4, 0.6)), 8, () => paintLines(ctx, el, x3 + M, eTop, { t, start: 0.4 }));
    const eEnd = eTop + (el.lines.length - 1) * el.lead;
    ctx.fillStyle = L.soft;
    const sub = text.endSub || '';
    const sl = fitLines(ctx, serifI, sub, SW - M * 2, 2, isDevanagari(sub) ? 20 : 24, 16, 1, 'fest endSub');
    paintLines(ctx, sl, x3 + M, eEnd + 44, { t, start: 0.8 });
    // A share mark: a paper plane in a round badge, bottom right.
    const pk = prog(t, 1, 0.5, easeBack);
    if (pk > 0) {
      ctx.save();
      ctx.translate(x3 + SW - M - 32, 376);
      ctx.scale(pk, pk);
      ctx.fillStyle = L.id === 'republic' ? L.cols[0] : L.id === 'sankranti' ? L.cols[0] : L.frame;
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, TAU);
      ctx.fill();
      ctx.fillStyle = L.id === 'lohri' || L.id === 'festive' ? L.bg : '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(-16, 2);
      ctx.lineTo(16, -12);
      ctx.lineTo(6, 16);
      ctx.lineTo(1, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    grain(ctx, 0.1, SW * 3, SH);
  },
};

/** Per-occasion example copy: English and Hinglish (brief bank [31][32][33][34]); Hindi for the Lohri default. */
const OCCASIONS = [
  {
    accent: 0,
    label: 'Lohri · 13 Jan',
    en: { greet: 'happy lohri', line: 'from us, with gajak and love', kicker: '13 January', mid: 'bonfire, gajak and our people', end: 'send this to the family group', endSub: "they'll forward it anyway" },
    hinglish: { greet: 'lohri di lakh lakh vadhaiyan', line: 'aag, gajak aur apne log', kicker: '13 January', mid: 'aag, gajak aur apne log', end: 'family group mein bhejo', endSub: 'waise bhi forward ho jayega' },
  },
  {
    accent: 1,
    label: 'Sankranti · 14 Jan',
    en: { greet: 'happy sankranti', line: 'may your kite never get cut', kicker: '14 January', mid: 'til-gud, terrace, all day', end: 'send this to the family group', endSub: "they'll forward it anyway" },
    hinglish: { greet: 'happy sankranti', line: 'patang kati, mood nahi', kicker: '14 January', mid: 'til-gud khao, meetha bolo', end: 'family group mein bhejo', endSub: 'waise bhi forward ho jayega' },
  },
  {
    accent: 2,
    label: 'Republic Day · 26 Jan',
    en: { greet: 'happy republic day', line: 'jai hind, and a happy long weekend', kicker: '26 January', mid: 'parade on tv, chai in hand', end: 'send this to the family group', endSub: "they'll forward it anyway" },
    hinglish: { greet: 'happy republic day', line: 'jai hind, long weekend mubarak', kicker: '26 January', mid: 'parade TV pe, chai haath mein', end: 'family group mein bhejo', endSub: 'waise bhi forward ho jayega' },
  },
  {
    accent: 3,
    label: 'Festive look, by copy: Holi · 22 Mar',
    en: { greet: 'happy holi from us', line: 'colour first, questions later', kicker: '22 March', mid: 'gulal, gujiya, no plans', end: 'send this to the family group', endSub: "they'll forward it anyway" },
    hinglish: { greet: 'happy holi', line: 'rang laga, tension bhaga', kicker: '22 March', mid: 'gulal, gujiya aur zero plans', end: 'family group mein bhejo', endSub: 'waise bhi forward ho jayega' },
  },
];

export const festiveCopy = {
  hinglish: OCCASIONS[0].hinglish,
  hindi: {
    greet: 'लोहड़ी की लख-लख बधाइयाँ',
    line: 'आग, गजक और अपने लोग',
    kicker: '13 जनवरी',
    mid: 'आग, गजक और अपने लोग',
    end: 'फ़ैमिली ग्रुप में भेजो',
    endSub: 'वैसे भी फ़ॉरवर्ड होगा',
  },
  /** For the mockup's looks sheet: each occasion in English, then in Hinglish. */
  looks: OCCASIONS.flatMap((o) => [
    { accent: o.accent, label: o.label + ' (EN)', text: { ...o.en } },
    { accent: o.accent, label: o.label + ' (Hinglish)', text: { ...o.hinglish } },
  ]),
};
export const festive3Copy = festiveCopy;
