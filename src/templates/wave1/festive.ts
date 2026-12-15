/*
 * Festive card: one card, 1 or 3 slides, four occasions (wave 1, Personal + Creator).
 * Concept: a greeting card for the calendar. One photo in a jharokha (Mughal arch) window, a short greeting in bold
 * type, one line underneath. The occasion is a look chip in the editor (the template's layouts), not the colour:
 * each occasion has its own ground, motif and palette. Lohri (bonfire sparks, haldi + fire), Sankranti (kites on a sky
 * ground), Republic Day (saffron, white and green bunting on cream; no flag, no emblem, no chakra) and General (marigold
 * toran on rani) that Holi, Eid, Diwali and others reach by copy alone. The colour swatch is free: it paints the arch
 * frame and the share badge. The default occasion is the next upcoming one by date (see `defaultOccasion`).
 * 3-slide look: the card as the cover, a body slide with two more photos and a line, and an end slide whose job
 * is a share: "send this to the family group".
 * Look: Desi pop. Type: Unbounded 900 (greeting, kicker) + Instrument Serif italic (lines): two faces.
 * Scale: 10 kicker · 20–22 lines · 28 end statement · 36–40 greeting.
 * The @handle starts empty and is hidden when blank. No text on photos.
 */
import { easeBack, grain, photoIn, prog, rrect } from '../../engine/draw';
import { photoShape } from '../../engine/luma';
import type { Layout } from '../../engine/layout';
import { hprog, isDevanagari } from '../../engine/text';
import type { Field, Img, Template } from '../../engine/types';
import { cellsFrom } from '../seam';
import { nowMs } from '../datecopy';
import { DISPLAY, SERIF, f } from '../fonts';
import { M, SH, SW, TAU, counter, fitLines, ground, header, onColour, onScreen, paintLines, rise, seeded, softShadow } from '../wave0/kit';

const disp = (s: number) => f(900, s, DISPLAY);
const serifI = (s: number) => f(400, s, SERIF, true);
const kickFont = f(900, 10, DISPLAY);

type Look = {
  id: 'lohri' | 'sankranti' | 'republic' | 'general';
  bg: string;
  /** A light ground (dark ink): the watermark and the swipe video's backdrop follow it. */
  light: boolean;
  /** Greeting colour. */
  ink: string;
  /** Kicker, line and small marks. */
  soft: string;
  /** Motif colours. */
  cols: string[];
};

const LOOKS: Record<Look['id'], Look> = {
  lohri: { id: 'lohri', bg: '#2A0B0B', light: false, ink: '#FFE9C7', soft: 'rgba(255,233,199,0.78)', cols: ['#FF7A1A', '#F7B500', '#FFD27A'] },
  sankranti: { id: 'sankranti', bg: '#D6F0FF', light: true, ink: '#0B2A4A', soft: 'rgba(11,42,74,0.72)', cols: ['#E91E63', '#F7B500', '#12A150', '#3D5AFE'] },
  republic: { id: 'republic', bg: '#FFF6E6', light: true, ink: '#0A1F5C', soft: 'rgba(10,31,92,0.72)', cols: ['#FF8F1F', '#FFFFFF', '#138808'] },
  general: { id: 'general', bg: '#A3104A', light: false, ink: '#FFF3D6', soft: 'rgba(255,243,214,0.8)', cols: ['#FF9F1C', '#FFC21A', '#2E7D32'] },
};
/** Colour swatches: free. They paint the arch frame and the share badge, on any occasion. */
const SWATCHES = ['#F7B500', '#FFFFFF', '#FF7A1A', '#E91E63', '#3D5AFE'];

type Copy = { greet: string; line: string; kicker: string; mid: string; end: string; endSub: string };
type Occasion = {
  look: Look;
  /** The swatch the occasion starts on (the person can pick any other and it stays when they change the occasion). */
  accent: string;
  /** Chip name [English, Hindi] and the date it falls on (for the chip's small print in the mockup sheets). */
  name: [string, string];
  label: string;
  en: Copy;
  hinglish: Copy;
};

/** Per-occasion example copy: English and Hinglish (brief bank [31][32][33][34]). English is what the fields start with. */
const OCCASIONS: Occasion[] = [
  {
    look: LOOKS.lohri,
    accent: '#F7B500',
    name: ['Lohri', 'लोहड़ी'],
    label: 'Lohri · 13 Jan',
    en: {
      greet: 'happy lohri',
      line: 'from us, with gajak and love',
      kicker: '13 January',
      mid: 'bonfire, gajak and our people',
      end: 'send this to the family group',
      endSub: "they'll forward it anyway",
    },
    hinglish: {
      greet: 'lohri di lakh lakh vadhaiyan',
      line: 'aag, gajak aur apne log',
      kicker: '13 January',
      mid: 'aag, gajak aur apne log',
      end: 'family group mein bhejo',
      endSub: 'waise bhi forward ho jayega',
    },
  },
  {
    look: LOOKS.sankranti,
    accent: '#FFFFFF',
    name: ['Sankranti', 'संक्रांति'],
    label: 'Sankranti · 14 Jan',
    en: {
      greet: 'happy sankranti',
      line: 'may your kite never get cut',
      kicker: 'Makar Sankranti',
      mid: 'til-gud, terrace, all day',
      end: 'send this to the family group',
      endSub: "they'll forward it anyway",
    },
    hinglish: {
      greet: 'happy sankranti',
      line: 'patang kati, mood nahi',
      kicker: 'Makar Sankranti',
      mid: 'til-gud khao, meetha bolo',
      end: 'family group mein bhejo',
      endSub: 'waise bhi forward ho jayega',
    },
  },
  {
    look: LOOKS.republic,
    accent: '#FFFFFF',
    name: ['Republic Day', 'गणतंत्र दिवस'],
    label: 'Republic Day · 26 Jan',
    en: {
      greet: 'happy republic day',
      line: 'jai hind, from our family to yours',
      kicker: '26 January',
      mid: 'parade on tv, chai in hand',
      end: 'send this to the family group',
      endSub: "they'll forward it anyway",
    },
    hinglish: {
      greet: 'happy republic day',
      line: 'jai hind, apno ke saath',
      kicker: '26 January',
      mid: 'parade TV pe, chai haath mein',
      end: 'family group mein bhejo',
      endSub: 'waise bhi forward ho jayega',
    },
  },
  {
    look: LOOKS.general,
    accent: '#F7B500',
    name: ['General', 'आम'],
    label: 'General: Holi · 22 Mar, Eid, Diwali, by copy',
    en: {
      greet: 'happy holi from us',
      line: 'colour first, questions later',
      kicker: '22 March',
      mid: 'gulal, gujiya, no plans',
      end: 'send this to the family group',
      endSub: "they'll forward it anyway",
    },
    hinglish: {
      greet: 'happy holi',
      line: 'rang laga, tension bhaga',
      kicker: '22 March',
      mid: 'gulal, gujiya aur zero plans',
      end: 'family group mein bhejo',
      endSub: 'waise bhi forward ho jayega',
    },
  },
];

/** Month and day (as 113 for 13 Jan) in India, where the festivals are, whatever the phone's own time zone. */
function istMonthDay(now: Date) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', month: 'numeric', day: 'numeric' }).formatToParts(now);
    const n = (t: string) => Number(parts.find((p) => p.type === t)?.value);
    return n('month') * 100 + n('day');
  } catch {
    return (now.getMonth() + 1) * 100 + now.getDate();
  }
}

/**
 * The occasion a new card starts on: the next upcoming one by date (in IST). Lohri from 1 Dec until 13 Jan, Sankranti 14 and 15 Jan
 * (Makar Sankranti is Fri 15 Jan in 2027), Republic Day from 16 until 26 Jan, then General (Holi, Eid, Diwali… by copy) for the rest of the year.
 */
export function defaultOccasion(now = new Date()): number {
  const md = istMonthDay(now);
  if (md >= 1201 || md <= 113) return 0;
  if (md <= 115) return 1;
  if (md <= 126) return 2;
  return 3;
}

const occasionOf = (layout?: string) => OCCASIONS.find((o) => layout?.startsWith(o.look.id + '-')) ?? OCCASIONS[current().def];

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
function archPhoto(ctx: CanvasRenderingContext2D, img: Img | undefined, x: number, y: number, w: number, h: number, L: Look, frame: string, k: number) {
  if (k <= 0) return;
  ctx.save();
  ctx.translate(0, (1 - k) * 20);
  ctx.globalAlpha *= Math.min(1, k * 1.5);
  softShadow(ctx, jharokha, x, y, w, h, 0, 20, 8, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = frame;
  jharokha(ctx, x, y, w, h);
  ctx.fill();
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
  // Taps: the photo is the arch, not its box (the curve starts 0.42 of the width down, as jharokha() draws it).
  photoShape({ arch: (0.42 * (w - 16)) / (h - 20) });
  photoIn(ctx, img, () => jharokha(ctx, x + 8, y + 12, w - 16, h - 20), x + 8, y + 12, w - 16, h - 20);
  photoShape('rect');
  ctx.restore();
}

/** The occasion's motif, across the top of a slide (sparks also rise over the ground). */
function motif(ctx: CanvasRenderingContext2D, x: number, t: number, L: Look, seed: number, slide = 0, n = 1) {
  const r = seeded(seed);
  if (L.id === 'lohri') {
    // A warm glow from below and sparks rising.
    const g = ctx.createRadialGradient(x + SW / 2, SH + 40, 20, x + SW / 2, SH + 40, 360);
    g.addColorStop(0, 'rgba(255,122,26,0.55)');
    g.addColorStop(1, 'rgba(255,122,26,0)');
    ctx.fillStyle = g;
    // The glow is fully clear above y = 130 (radius 360 from SH + 40), so only the part that shows is filled.
    ctx.fillRect(x, 130, SW, SH - 130);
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
    // A post with several slides has the "01 / 03" counter at the top right (and text further down on the later slides):
    // the kites keep clear of both. The cover of a 1-slide card is the approved layout.
    const kites: [number, number, number, number][] =
      slide > 0
        ? slide === 1
          ? [
              [44, 40, 14, -0.3],
              [324, 404, 18, 0.4],
            ]
          : [
              [236, 112, 24, 0.25],
              [312, 176, 14, 0.4],
              [160, 76, 12, -0.25],
            ]
        : n > 1
          ? [
              [56, 64, 22, -0.3],
              [304, 100, 26, 0.25],
              [320, 204, 16, 0.4],
              [40, 236, 14, -0.2],
            ]
          : [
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
    const pennants = 11;
    // On a multi-slide card the "01 / 03" counter sits at the top right: the last three are left out so the green one clears it.
    for (let i = 0; i < (n > 1 ? 8 : pennants); i++) {
      const u = (i + 0.5) / pennants;
      const px = x - 8 + u * (SW + 16);
      const py = at(u);
      const k = prog(t, 0.1 + i * 0.05, 0.4, easeBack);
      if (k <= 0) continue;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(Math.cos(u * Math.PI) * -0.25 + Math.sin(t * 2 + i) * 0.04);
      ctx.scale(1, k);
      ctx.fillStyle = L.cols[i % 3];
      ctx.beginPath();
      ctx.moveTo(-11, 0);
      ctx.lineTo(11, 0);
      ctx.lineTo(0, 26);
      ctx.closePath();
      ctx.fill();
      // A thin navy edge, so the white pennants stand out on the cream.
      ctx.strokeStyle = 'rgba(10,31,92,0.3)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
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
      const drop = 16 + (i % 3 === 1 ? 12 : 0);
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

/** The "01 / 03" counter of a multi-slide card, on a small patch of the ground so bunting, toran and kites never run through it. */
function counterPatch(ctx: CanvasRenderingContext2D, x: number, L: Look, i: number, n: number) {
  ctx.font = kickFont;
  const w = ctx.measureText(counter(i, n)).width;
  ctx.fillStyle = L.bg;
  rrect(ctx, x + SW - M - w - 6, 26, w + 12, 20, 10);
  ctx.fill();
  header(ctx, x, '', i, n, L.soft, kickFont);
}

/** The card: motif, arch photo, kicker (+ handle), greeting and line. Slide 1 of both looks. */
function card(ctx: CanvasRenderingContext2D, x: number, t: number, img: Img | undefined, text: Txt, L: Look, frame: string, i: number, n: number) {
  ground(ctx, x, L.bg);
  motif(ctx, x, t, L, 3 + i, 0, n);
  if (n > 1) counterPatch(ctx, x, L, i, n);
  archPhoto(ctx, img, x + 88, 56, 184, 240, L, frame, prog(t, 0.1, 0.7, easeBack));
  // Kicker: the date, and the handle when there is one.
  const kick = [text.kicker || '', text.handle || ''].filter(Boolean).join(' · ');
  ctx.fillStyle = L.soft;
  ctx.textAlign = 'center';
  const kl = fitLines(ctx, disp, isDevanagari(kick) ? kick : kick.toUpperCase(), SW - M * 2, 1, 10, 9, 1, 'fest kicker');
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

/**
 * The looks: every occasion in 1 slide and in 3 slides (8 chips). The date's upcoming occasion comes first in each group,
 * so a new card opens on it in 1 slide. Cells are only for the look chips' thumbnails.
 */
const PHOTO_CELLS_1: number[][] = [[88, 56, 184, 240]];
const PHOTO_CELLS_3: number[][] = [
  [88, 56, 184, 240],
  [SW + M, 72, 148, 216],
  [SW + SW - M - 148, 104, 148, 216],
];
/** A little picture of each occasion's motif for its chip, as outlined (not photo) cells round the first arch: sparks, kites, bunting, toran. */
const MOTIF_CELLS: Record<Look['id'], number[][]> = {
  lohri: [[40, 340, 8, 8], [300, 300, 8, 8], [52, 150, 6, 6], [310, 90, 6, 6], [286, 380, 10, 10]],
  sankranti: [[28, 60, 36, 36, 45], [296, 40, 44, 44, 45], [300, 190, 28, 28, 45]],
  republic: [[16, 12, 24, 30], [64, 12, 24, 30], [112, 12, 24, 30], [160, 12, 24, 30], [208, 12, 24, 30], [256, 12, 24, 30], [304, 12, 24, 30]],
  general: [[8, 8, 344, 8], [24, 24, 14, 14], [88, 24, 14, 14], [152, 24, 14, 14], [216, 24, 14, 14], [280, 24, 14, 14]],
};
const cellsOfLook = (id: Look['id'], slides: 1 | 3) => [
  ...cellsFrom(slides === 1 ? SW : SW * 3, slides === 1 ? PHOTO_CELLS_1 : PHOTO_CELLS_3),
  ...cellsFrom(slides === 1 ? SW : SW * 3, MOTIF_CELLS[id]).map((c) => ({ ...c, text: true })),
];
const layoutId = (o: Occasion, slides: 1 | 3) => `${o.look.id}-${slides}`;
const layoutsFor = (def: number): Layout[] =>
  ([1, 3] as const).flatMap((slides) =>
  OCCASIONS.map((_, i) => (i + def) % OCCASIONS.length).map((k): Layout => {
    const o = OCCASIONS[k];
    // The 1-slide look is just the occasion; the 3-slide one says so (non-breaking inside "· 3 slides", so a chip breaks after the name).
    const three = slides === 3;
    return {
      id: layoutId(o, slides),
      name: three ? `${o.name[0]} ·\u00A03\u00A0slides` : o.name[0],
      nameHi: three ? `${o.name[1]} ·\u00A03\u00A0स्लाइड` : o.name[1],
      pages: slides,
      cells: cellsOfLook(o.look.id, slides),
      // The editor swaps these in when the look is chosen, while the colour and words are still the previous look's.
      accent: o.accent,
      text: o.en,
      hinglish: o.hinglish,
    };
  }),
);

const fieldsFor = (o: Occasion): Field[] => [
  { key: 'greet', label: 'Greeting', labelHi: 'बधाई', value: o.en.greet, group: ['The card', 'कार्ड'] },
  { key: 'line', label: 'Line', labelHi: 'लाइन', value: o.en.line },
  { key: 'kicker', label: 'Date', labelHi: 'तारीख़', value: o.en.kicker },
  { key: 'handle', label: 'Your @handle (optional)', labelHi: 'आपका @हैंडल (चाहें तो)', value: '', placeholder: '@yourname' },
  { key: 'mid', label: 'Slide 2 line', labelHi: 'स्लाइड 2 की लाइन', value: o.en.mid, group: ['Slides 2 and 3 (3-slide looks)', 'स्लाइड 2 और 3 (3 स्लाइड)'] },
  { key: 'end', label: 'Last slide', labelHi: 'आख़िरी स्लाइड', value: o.en.end },
  { key: 'endSub', label: 'Last slide, small', labelHi: 'आख़िरी स्लाइड, छोटा', value: o.en.endSub },
];

/**
 * What depends on today's date: the chips in order (the upcoming occasion first, so a new card opens on it), the fields' starting
 * words, the swatches (that occasion's own first) and the Hinglish set. Built when a card is opened or Home draws it, and again only
 * when the date in India moves the default (checked at most every 30 s), so the template never goes stale in a tab left open.
 */
let built: { def: number; layouts: Layout[]; fields: Field[]; accents: string[]; copy: { hinglish: Record<string, string> } } | undefined;
let checkedAt = 0;
function current() {
  const now = nowMs();
  if (!built || Math.abs(now - checkedAt) > 30_000) {
    checkedAt = now;
    const def = defaultOccasion(new Date(now));
    if (built?.def !== def) {
      const o = OCCASIONS[def];
      built = { def, layouts: layoutsFor(def), fields: fieldsFor(o), accents: [o.accent, ...SWATCHES.filter((c) => c !== o.accent)], copy: { hinglish: o.hinglish } };
    }
  }
  return built!;
}

export const festiveTpl: Template = {
  id: 'w1-festive',
  name: 'Festive card',
  nameHi: 'त्योहार कार्ड',
  format: 'carousel',
  pages: 1,
  categories: ['carousel', 'friends', 'shops'],
  light: (_a, g) => occasionOf(g?.layout).look.light,
  slots: 3,
  duration: 4,
  samples: ['diya-diwali', 'mithai', 'flowers-window'],
  noAuto: true,
  gridOptions: { spacing: false, corners: false, bg: false },
  // Date-dependent (see current()): the swatches (the default occasion's own first), the chips, the fields' words and the Hinglish set.
  get accents() {
    return current().accents;
  },
  get layouts() {
    return current().layouts;
  },
  get fields() {
    return current().fields;
  },
  get copy() {
    return current().copy;
  },
  draw({ ctx, t, photos, text, accent, grid }) {
    const L = occasionOf(grid?.layout.id).look;
    const N = grid?.layout.pages ?? 1;
    // The swatch is free: it is the arch frame and the share badge, on any occasion.

    if (onScreen(ctx, 0)) card(ctx, 0, t, photos[0], text, L, accent, 1, N);
    if (N === 1) {
      grain(ctx, 0.1, SW, SH);
      return;
    }

    // ── 2. Body: two more arches and a line.
    const x2 = SW;
    if (onScreen(ctx, 1)) {
      ground(ctx, x2, L.bg);
      motif(ctx, x2, t, L, 9, 1, 3);
      counterPatch(ctx, x2, L, 2, 3);
      archPhoto(ctx, photos[1], x2 + M, 72, 148, 216, L, accent, prog(t, 0.1, 0.7, easeBack));
      archPhoto(ctx, photos[2], x2 + SW - M - 148, 104, 148, 216, L, accent, prog(t, 0.3, 0.7, easeBack));
      ctx.fillStyle = L.ink;
      const mid = text.mid || '';
      const ml = fitLines(ctx, serifI, mid, SW - M * 2, 2, isDevanagari(mid) ? 26 : 32, 22, 0.95, 'fest mid');
      rise(ctx, hprog(prog(t, 0.6, 0.6)), 6, () => paintLines(ctx, ml, x2 + M, 376, { t, start: 0.6 }));
    }

    // ── 3. End: the share.
    const x3 = SW * 2;
    if (onScreen(ctx, 2)) {
      ground(ctx, x3, L.bg);
      motif(ctx, x3, t, L, 13, 2, 3);
      counterPatch(ctx, x3, L, 3, 3);
      // A small copy of the card's arch: the thing being sent.
      archPhoto(ctx, photos[0], x3 + M, 64, 88, 120, L, accent, prog(t, 0.1, 0.6, easeBack));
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
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(0, 0, 32, 0, TAU);
        ctx.fill();
        ctx.fillStyle = onColour(accent, '#14100C', '#FFFFFF');
        ctx.beginPath();
        ctx.moveTo(-16, 2);
        ctx.lineTo(16, -12);
        ctx.lineTo(6, 16);
        ctx.lineTo(1, 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
    grain(ctx, 0.1, SW * 3, SH);
  },
};

/** Hindi example copy (Lohri), kept for the QA sheets; the UI's Hindi mode is separate. */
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
  /** For the looks sheet: each occasion in English, then in Hinglish (layout = its 1-slide chip). */
  looks: OCCASIONS.flatMap((o) => [
    { layout: layoutId(o, 1), label: o.label + ' (EN)', text: o.en },
    { layout: layoutId(o, 1), label: o.label + ' (Hinglish)', text: o.hinglish },
  ]),
};
