/*
 * Scrapbook page: 1 slide, and its 3-slide variant (wave 1 draft, Personal).
 * Concept: one memory as a journal page. A hero print, two small prints, a ticket stub that holds the place and the
 * date, washi tape and one handwritten line. The page is the post: it works alone in the feed.
 * Look: kraft graph paper, aqua washi, a tomato accent (Journal pack). Different from the photo dump (dotted moss
 * paper, numbered prints): this is one moment, kept, not a camera roll.
 * Type: Caveat (hand) + Inter Tight (labels): two faces. Scale: 11 / 14 sans · 22–28 hand notes · 44–52 hand title.
 * 3-slide variant: the page as the cover, a body page (A: three prints + a note; B: two prints + a stub) that will
 * repeat once variable slides ship, and an end page whose job is a share: "send this to who was there".
 * Text sits on paper or on the stub, never on a photo.
 */
import { doodleArrow, easeBack, grain, heart, prog, rrect, scribble, star, tape } from '../../engine/draw';
import type { Layout } from '../../engine/layout';
import { hprog } from '../../engine/text';
import type { Field, Img, Template } from '../../engine/types';
import { cellsFrom } from '../seam';
import { byDate, type DateCopy } from '../datecopy';
import { HAND, SANS, f } from '../fonts';
import { M, SH, SW, TAU, accentOn, fitLines, ground, handSize, header, onScreen, paintLines, printAt, rise, seeded, shade, softShadow, widest } from '../wave0/kit';

const KRAFT = '#E8DBC2';
const INK = '#2B2118';
const STUB = '#FBF6EA';
const AQUA_TAPE = 'rgba(120,205,205,0.72)';
const SAND_TAPE = 'rgba(244,226,180,0.85)';
const hand = (s: number) => f(700, s, HAND);
const label = f(700, 11, SANS);

/** Graph paper: a fine 8-unit grid with a stronger line every 32, and a few fibres. */
function paper(ctx: CanvasRenderingContext2D, x: number, seed: number) {
  ground(ctx, x, KRAFT);
  ctx.lineWidth = 0.5;
  for (let g = 8; g < SW; g += 8) {
    ctx.strokeStyle = g % 32 ? 'rgba(80,110,120,0.10)' : 'rgba(80,110,120,0.20)';
    ctx.beginPath();
    ctx.moveTo(x + g, 0);
    ctx.lineTo(x + g, SH);
    ctx.stroke();
  }
  for (let g = 8; g < SH; g += 8) {
    ctx.strokeStyle = g % 32 ? 'rgba(80,110,120,0.10)' : 'rgba(80,110,120,0.20)';
    ctx.beginPath();
    ctx.moveTo(x, g);
    ctx.lineTo(x + SW, g);
    ctx.stroke();
  }
  const r = seeded(seed);
  ctx.strokeStyle = 'rgba(90,60,20,0.08)';
  for (let k = 0; k < 50; k++) {
    const px = x + r() * SW;
    const py = r() * SH;
    const a = r() * TAU;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + Math.cos(a) * 7, py + Math.sin(a) * 7);
    ctx.stroke();
  }
}

/** A ticket stub (perforated left edge) holding the place and the date: the page's "where and when". */
function stub(ctx: CanvasRenderingContext2D, cx: number, cy: number, rot: number, place: string, date: string, accent: string, k: number) {
  if (k <= 0) return;
  const w = 112;
  const h = 64;
  ctx.save();
  ctx.translate(cx, cy - (1 - k) * 16);
  ctx.rotate(rot);
  ctx.globalAlpha *= Math.min(1, k * 1.6);
  softShadow(ctx, 'rrect', -w / 2, -h / 2, w, h, 3, 8, 3, 'rgba(40,30,10,0.22)');
  ctx.fillStyle = STUB;
  rrect(ctx, -w / 2, -h / 2, w, h, 3);
  ctx.fill();
  // Perforation and the accent band.
  ctx.fillStyle = accent;
  ctx.fillRect(-w / 2, -h / 2, 8, h);
  ctx.fillStyle = KRAFT;
  for (let y = -h / 2 + 4; y < h / 2; y += 8) {
    ctx.beginPath();
    ctx.arc(-w / 2, y, 2, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = INK;
  const pl = fitLines(ctx, (s) => f(800, s, SANS), place.toUpperCase(), w - 32, 1, 14, 10, 1, 'scrap stub place');
  paintLines(ctx, pl, -w / 2 + 20, -4, { keep: true, plain: true });
  ctx.fillStyle = 'rgba(43,33,24,0.62)';
  const dl = fitLines(ctx, (s) => f(700, s, SANS), date.toUpperCase(), w - 32, 1, 11, 9, 1, 'scrap stub date');
  paintLines(ctx, dl, -w / 2 + 20, 16, { keep: true, plain: true });
  ctx.restore();
}

type Txt = Record<string, string>;

/** The page: hero print, two small prints, the stub and the title. Shared by the 1-slide post and the variant's cover. */
function page(ctx: CanvasRenderingContext2D, x: number, t: number, photos: Img[], text: Txt, accent: string, i: number, n: number, titleW = SW - M * 2) {
  const washi = accent + '99';
  paper(ctx, x, 11 + i);
  header(ctx, x, n > 1 ? 'PAGE ' + String(i).padStart(2, '0') : '', i, n, 'rgba(43,33,24,0.55)', label);
  const ease = (s: number) => prog(t, s, 0.6, easeBack);
  // A one-slide page has no header row, so the prints move up a step and leave the bottom-right corner free.
  const up = n > 1 ? 0 : 16;
  // Hero: the focal point, a big print with tape across two corners.
  printAt(ctx, photos[0], { cx: x + 128, cy: 192 - up, w: 208, h: 256, rot: -0.04 }, ease(0.1), (w, h) => {
    tape(ctx, -w / 2 + 8, -h / 2 + 8, 56, -0.7, AQUA_TAPE);
    tape(ctx, w / 2 - 8, h / 2 - 8, 56, -0.7, AQUA_TAPE);
  });
  printAt(ctx, photos[1], { cx: x + 280, cy: 120 - up, w: 112, h: 136, rot: 0.07, bottom: 24 }, ease(0.3), (_w, h) => tape(ctx, 0, -h / 2, 48, -0.05, washi));
  printAt(ctx, photos[2], { cx: x + 272, cy: 288 - up, w: 120, h: 112, rot: -0.06 }, ease(0.5), (w) => tape(ctx, w / 2 - 6, 0, 40, 1.4, SAND_TAPE));
  stub(ctx, x + 268, 200 - up, 0.06, text.place || '', text.date || '', accent, ease(0.7));
  // A doodled heart and a star in the accent, off the hero's corner.
  const dp = prog(t, 0.9, 0.5, easeBack);
  if (dp > 0) {
    ctx.save();
    ctx.translate(x + 40, 72 - up);
    ctx.rotate(-0.25);
    ctx.scale(dp, dp);
    ctx.fillStyle = accentOn(accent, KRAFT);
    heart(ctx, 0, -12, 26);
    ctx.fill();
    ctx.restore();
  }
  // Title: one handwritten line under the prints, at the bottom of the page.
  ctx.fillStyle = INK;
  const title = text.title || '';
  const tl = fitLines(ctx, hand, title, titleW, 2, handSize(title, 48), handSize(title, 32), 0.92, 'scrap title');
  const tBase = 408 - (tl.lines.length - 1) * tl.lead;
  rise(ctx, hprog(prog(t, 0.4, 0.6)), 8, () => paintLines(ctx, tl, x + M, tBase, { t, start: 0.4 }));
}

/** Example copy (both looks in one set): Hinglish from the brief's bank [28][29], Hindi in Devanagari. English is the template's own. */
const copy = byDate((c) => ({
  hinglish: {
    title: 'dil ki diary ka ek page',
    place: 'Gokarna',
    date: stamp(c),
    note: 'jo saath the, tag karo',
    n1: 'raat ke 2 baje maggi, best decision',
    end: 'jo saath the, unko bhejo',
    endSub: 'aur vol. 2 plan karo',
  },
  hindi: {
    title: 'दिल की डायरी का एक पन्ना',
    place: 'गोकर्ण',
    date: `${c.day} ${c.monthHi}`,
    note: 'जो साथ थे, उन्हें टैग करो',
    n1: 'रात के दो बजे की मैगी',
    end: 'जो साथ थे, उन्हें भेजो',
    endSub: 'और अगला पन्ना प्लान करो',
  },
}));

/** '15 Dec \'26': the page's date is today's (see datecopy.ts). */
function stamp(c: DateCopy) {
  return `${c.day} ${c.monthShort[0]}${c.monthShort.slice(1).toLowerCase()} '${c.yy}`;
}

export const scrapbookCopy = {
  get hinglish() {
    return copy().hinglish;
  },
  get hindi() {
    return copy().hindi;
  },
};

/** The two looks: the 1-slide page (default) and the 3-slide book. Cells are only for the look chips' thumbnails. */
const ONE: Layout = {
  id: 'sb-1',
  name: '1 slide',
  nameHi: '1 स्लाइड',
  kind: 'scatter',
  pages: 1,
  cells: cellsFrom(SW, [
    [24, 48, 208, 256, -2.3],
    [224, 36, 112, 136, 4],
    [212, 216, 120, 112, -3.4],
  ]),
};
const THREE: Layout = {
  id: 'sb-3',
  name: '3 slides',
  nameHi: '3 स्लाइड',
  kind: 'scatter',
  pages: 3,
  cells: cellsFrom(SW * 3, [
    [24, 64, 208, 256, -2.3],
    [224, 52, 112, 136, 4],
    [212, 232, 120, 112, -3.4],
    [SW + 32, 60, 288, 168, 1.4],
    [SW + 204, 240, 128, 160, 3.4],
    [SW + 32, 320, 144, 96, -2.9],
    [SW * 2 + 64, 68, 232, 200, -1.7],
  ]),
};

const fields = byDate((c): Field[] => [
  { key: 'title', label: 'Title', labelHi: 'टाइटल', value: 'lore of my life, vol. 1', group: ['The page', 'पेज'] },
  { key: 'place', label: 'Place', labelHi: 'जगह', value: 'Gokarna' },
  { key: 'date', label: 'Date', labelHi: 'तारीख़', value: stamp(c) },
  { key: 'note', label: 'Small note (1 slide)', labelHi: 'छोटा नोट (1 स्लाइड)', value: 'tag who was there' },
  { key: 'n1', label: 'Note on slide 2', labelHi: 'स्लाइड 2 का नोट', value: 'maggi at 2 am hits different', group: ['Slides 2 and 3 (3-slide look)', 'स्लाइड 2 और 3 (3 स्लाइड)'] },
  { key: 'end', label: 'Last slide', labelHi: 'आख़िरी स्लाइड', value: 'send this to who was there' },
  { key: 'endSub', label: 'Last slide, small', labelHi: 'आख़िरी स्लाइड, छोटा', value: 'and plan vol. 2' },
]);

export const scrapbookTpl: Template = {
  id: 'w1-scrapbook',
  name: 'Scrapbook page',
  nameHi: 'स्क्रैपबुक पेज',
  format: 'carousel',
  pages: 1,
  categories: ['carousel', 'friends', 'travel'],
  light: true,
  slots: 7,
  duration: 4,
  accents: ['#E4572E', '#2FA4A9', '#C2185B', '#2F5BFF'],
  samples: ['gokarna-coast', 'kulhad-chai', 'sand-feet', 'friends-beach-backs', 'maggi-hills', 'sunset-silhouette', 'road-trip-feet'],
  layouts: [ONE, THREE],
  noAuto: true,
  gridOptions: { spacing: false, corners: false, bg: false },
  // The date is today's (see datecopy.ts), so the words are getters.
  get fields() {
    return fields();
  },
  get copy() {
    return copy();
  },
  draw({ ctx, t, photos, text, accent, grid }) {
    const three = grid?.layout.id === THREE.id;
    const N = three ? 3 : 1;
    const ease = (s: number) => prog(t, s, 0.6, easeBack);
    // Doodles and the note sit on the paper: the accent, nudged only if it would fade into it.
    const ink = accentOn(accent, KRAFT);

    // ── 1. The page. A 1-slide post keeps the title to the left column, so its small job (tag who was there) has the corner.
    if (onScreen(ctx, 0)) {
      page(ctx, 0, t, photos, text, accent, 1, N, three || !text.note ? SW - M * 2 : 192);
      if (!three && text.note) {
        ctx.fillStyle = ink;
        const nl = fitLines(ctx, hand, text.note, 112, 3, handSize(text.note, 26), handSize(text.note, 18), 0.92, 'scrap note');
        const nBase = 408 - (nl.lines.length - 1) * nl.lead;
        rise(ctx, hprog(prog(t, 1, 0.5)), 6, () => paintLines(ctx, nl, 224, nBase, { t, start: 1 }));
      }
    }
    if (!three) {
      grain(ctx, 0.1, SW, SH);
      return;
    }
    // Tape over the seam: a hint to swipe, and the pages feel stuck into one book.
    tape(ctx, SW, 96, 48, 0.12, SAND_TAPE);

    // ── 2. Body page (variant A): three prints and a handwritten note with an arrow.
    const x2 = SW;
    if (onScreen(ctx, 1)) {
      paper(ctx, x2, 21);
      header(ctx, x2, 'PAGE 02', 2, N, 'rgba(43,33,24,0.55)', label);
      tape(ctx, SW, 96, 48, 0.12, SAND_TAPE);
      printAt(ctx, photos[3], { cx: x2 + 176, cy: 144, w: 288, h: 168, rot: 0.025 }, ease(0.1), (w, h) => tape(ctx, -w / 2 + 24, -h / 2, 56, -0.1, AQUA_TAPE));
      printAt(ctx, photos[4], { cx: x2 + 268, cy: 320, w: 128, h: 160, rot: 0.06 }, ease(0.3), (_w, h) => tape(ctx, 0, -h / 2, 48, 0.06, accent + '99'));
      printAt(ctx, photos[5], { cx: x2 + 104, cy: 368, w: 144, h: 96, rot: -0.05 }, ease(0.5), (w) => tape(ctx, -w / 2 + 4, -16, 36, 1.3, SAND_TAPE));
      // The note sits on the paper between the prints, with an arrow to the print it is about.
      ctx.fillStyle = INK;
      const n1t = text.n1 || '';
      const n1 = fitLines(ctx, hand, n1t, 168, 2, handSize(n1t, 28), handSize(n1t, 20), 0.95, 'scrap n1');
      rise(ctx, hprog(prog(t, 0.8, 0.5)), 6, () => paintLines(ctx, n1, x2 + M, 264, { t, start: 0.8 }));
      doodleArrow(ctx, x2 + M + Math.min(widest(ctx, n1, hand), 168) + 4, 256, x2 + 216, 280, ink, prog(t, 1, 0.5));
    }

    // ── 3. End page: one print, and the job: a share to the people who were there.
    const x3 = SW * 2;
    if (onScreen(ctx, 2)) {
      paper(ctx, x3, 31);
      header(ctx, x3, 'PAGE 03', 3, N, 'rgba(43,33,24,0.55)', label);
      printAt(ctx, photos[6], { cx: x3 + 180, cy: 168, w: 232, h: 200, rot: -0.03, bottom: 32 }, ease(0.1), (_w, h) => {
        tape(ctx, -40, -h / 2, 48, -0.12, AQUA_TAPE);
        tape(ctx, 40, -h / 2, 48, 0.1, AQUA_TAPE);
      });
      ctx.fillStyle = INK;
      const et = text.end || '';
      const el = fitLines(ctx, hand, et, SW - M * 2, 2, handSize(et, 44), handSize(et, 30), 0.92, 'scrap end');
      const eBase = 336;
      rise(ctx, hprog(prog(t, 0.5, 0.6)), 8, () => paintLines(ctx, el, x3 + M, eBase, { t, start: 0.5 }));
      const eEnd = eBase + (el.lines.length - 1) * el.lead;
      scribble(ctx, x3 + M, eEnd + 10, Math.min(widest(ctx, el, hand), 200), ink, prog(t, 0.9, 0.5));
      ctx.fillStyle = 'rgba(43,33,24,0.7)';
      const sl = fitLines(ctx, (s) => f(600, s, SANS), text.endSub || '', SW - M * 2 - 48, 1, 14, 12, 1.35, 'scrap endSub');
      paintLines(ctx, sl, x3 + M, Math.max(eEnd + 40, 400), { t, start: 0.8 });
      // A paper-plane share mark at the end of the small line.
      const sp = prog(t, 1, 0.5, easeBack);
      if (sp > 0) {
        ctx.save();
        ctx.translate(x3 + SW - M - 16, Math.max(eEnd + 40, 400) - 6);
        ctx.scale(sp, sp);
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.moveTo(-14, 0);
        ctx.lineTo(16, -12);
        ctx.lineTo(6, 14);
        ctx.lineTo(2, 3);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        ctx.save();
        ctx.translate(x3 + 312, 64);
        ctx.rotate(0.2);
        ctx.scale(sp, sp);
        ctx.fillStyle = shade(ink, 0.1);
        star(ctx, 0, 0, 16);
        ctx.fill();
        ctx.restore();
      }
    }
    grain(ctx, 0.1, SW * N, SH);
  },
};
