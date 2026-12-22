/*
 * Superhit: the child's birthday as a hand-painted Hindi cinema release (cover, 1–8 scenes, end; 6 slides to start with).
 * Concept: the cover is the film poster (photo, slanted painted name, "in & as five", a yellow SUPERHIT burst with the
 * age, the release date). The scenes take turns on one grid: A one full still, B a pair of stills, C one large still over
 * two small ones. The end is "The End" with the credits. One strip of film runs along the foot of every slide and across
 * every seam, and its edge printing says what comes next.
 * Look: poster red + cream + marigold, painted sunburst, print grain. Type: Anton; Anek Devanagari 700 for Hindi.
 * Grid: 10-unit margins, 6-unit gutters, stills 10..346, caption 354..418, film 420..450. Nothing sits on a face.
 * With no caption the stills run down to the film.
 */
import { grain, photoIn, prog, easeBack } from '../../engine/draw';
import { defineSeq, hindiCopy } from '../../engine/seq';
import { isDevanagari, paintText } from '../../engine/text';
import type { Field, Img, Slide, SlideArgs } from '../../engine/types';
import { byDate, type DateCopy } from '../datecopy';
import { ANTON, SANS, f } from '../fonts';
import { SH, SW, TAU, contrast, fitLines, paintLines, rise, seeded, shade, type Lines } from '../wave0/kit';

const CREAM = '#FFF0CF';
const YELLOW = '#FFD21F';
const ORANGE = '#FF9D14';
const FILM = '#1C0A08';
/** Top of the strip of film along the foot of the post. */
const FOOT = 420;

type Pal = { field: string; ray: string; block: string };
const PALS: Record<string, Pal> = {
  '#a3161c': { field: '#A3161C', ray: '#B5211D', block: '#33080C' },
  '#0d5a63': { field: '#0D5A63', ray: '#126773', block: '#07282E' },
  '#4a2a7a': { field: '#4A2A7A', ray: '#56348C', block: '#1C0E33' },
};
/** One of the three paints, or any other accent taken dark enough for cream lettering. */
function palOf(accent: string): Pal {
  const hit = PALS[accent.toLowerCase()];
  if (hit) return hit;
  let field = accent;
  for (let k = 1; k <= 9 && contrast(field, CREAM) < 5.5; k++) field = shade(accent, -k * 0.1);
  return { field, ray: shade(field, 0.07), block: shade(field, -0.65) };
}

/** The painted face: Anton, or heavy Anek for Hindi (Anton has no Devanagari). */
const face = (s: string) => (size: number) => (isDevanagari(s) ? f(700, size, SANS) : f(400, size, ANTON));
const caps = (s: string) => (isDevanagari(s) ? s : s.toUpperCase());

/** Sunburst ground over one slide, rays from the middle of the caption. Whatever is clipped, this fills it. */
function burst(ctx: CanvasRenderingContext2D, x: number, p: Pal) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, 0, SW, SH);
  ctx.clip();
  ctx.fillStyle = p.field;
  ctx.fillRect(x, 0, SW, SH);
  ctx.fillStyle = p.ray;
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * TAU;
    ctx.beginPath();
    ctx.moveTo(x + SW / 2, 388);
    ctx.lineTo(x + SW / 2 + Math.cos(a - 0.07) * 700, 388 + Math.sin(a - 0.07) * 700);
    ctx.lineTo(x + SW / 2 + Math.cos(a + 0.07) * 700, 388 + Math.sin(a + 0.07) * 700);
    ctx.fill();
  }
  ctx.restore();
}

/** The painted ground below a slanting dry-brush edge (yl at the left, yr at the right). */
function below(ctx: CanvasRenderingContext2D, x: number, p: Pal, yl: number, yr: number, seed: number) {
  const r = seeded(seed);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, yl);
  for (let i = 1; i <= 36; i++) ctx.lineTo(x + i * 10, yl + ((yr - yl) * i) / 36 + (i % 2 ? -1 : 1) * r() * 5);
  ctx.lineTo(x + SW, SH);
  ctx.lineTo(x, SH);
  ctx.closePath();
  ctx.clip();
  burst(ctx, x, p);
  ctx.restore();
}

/** A still from the film: the photo with a warm printed tint. */
function still(ctx: CanvasRenderingContext2D, img: Img | undefined, x: number, y: number, w: number, h: number) {
  photoIn(ctx, img, () => (ctx.beginPath(), ctx.rect(x, y, w, h)), x, y, w, h);
  if (!img || img.ph) return;
  ctx.save();
  ctx.globalCompositeOperation = 'soft-light';
  ctx.globalAlpha *= 0.28;
  ctx.fillStyle = '#FFB14A';
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

/** A still on the grid: a cream keyline round it. */
function framed(a: SlideArgs, img: Img | undefined, x: number, y: number, w: number, h: number, start: number) {
  const { ctx, t } = a;
  const k = prog(t, start, 0.5);
  if (k <= 0) return;
  ctx.save();
  ctx.globalAlpha *= k;
  ctx.translate(0, (1 - k) * 14);
  ctx.fillStyle = CREAM;
  ctx.fillRect(a.x + x, y, w, h);
  still(ctx, img, a.x + x + 2.5, y + 2.5, w - 5, h - 5);
  ctx.restore();
}

/**
 * The strip of film at the foot: sprocket holes every 18 units, so it joins up across every seam, and on the film's
 * edge a few words that lead to the next slide.
 */
function film(ctx: CanvasRenderingContext2D, x: number, words: string) {
  ctx.fillStyle = FILM;
  ctx.fillRect(x, FOOT, SW, SH - FOOT);
  ctx.fillStyle = CREAM;
  for (let i = 0; i < SW; i += 18) {
    ctx.fillRect(x + i + 5, FOOT + 3, 8, 4.5);
    ctx.fillRect(x + i + 5, SH - 7.5, 8, 4.5);
  }
  if (!words) return;
  const s = caps(words);
  const l = fitLines(ctx, face(s), s, 250, 1, 11, 9, 1, 'superhit film');
  ctx.fillStyle = YELLOW;
  ctx.textAlign = 'center';
  paintText(ctx, l.lines[0] ?? '', x + SW / 2, FOOT + 19);
  ctx.textAlign = 'left';
}

/** What the film's edge says: the slide that comes next. */
function next(a: SlideArgs) {
  const hi = isDevanagari((a.all.name ?? '') + (a.all.tagline ?? ''));
  if (a.i === a.n - 1) return '';
  if (a.i === 0) return hi ? 'पूरी फ़िल्म देखने के लिए स्वाइप करें  ▸' : 'swipe to watch the film  ▸';
  if (a.i === a.n - 2) return hi ? 'आगे: आख़िरी सीन  ▸' : 'next: the ending  ▸';
  return hi ? `आगे: सीन ${a.k + 2}  ▸` : `next: scene ${a.k + 2}  ▸`;
}

/** Painted lettering: block shadow, cream keyline, yellow over orange. Centred on (cx, y). */
function painted(ctx: CanvasRenderingContext2D, l: Lines, str: string, cx: number, y: number, p: Pal) {
  ctx.save();
  ctx.font = face(str)(l.size);
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  l.lines.forEach((s, i) => {
    const b = y + i * l.lead;
    const d = l.size * 0.09;
    ctx.strokeStyle = ctx.fillStyle = p.block;
    ctx.lineWidth = l.size * 0.11;
    for (let j = d; j > 0; j -= 1) ctx.strokeText(s, cx + j * 0.4, b + j);
    ctx.strokeStyle = CREAM;
    ctx.lineWidth = l.size * 0.07;
    ctx.strokeText(s, cx, b);
    ctx.fillStyle = YELLOW;
    paintText(ctx, s, cx, b, { keep: true });
    ctx.save();
    ctx.beginPath();
    ctx.rect(cx - SW, b - l.size * 0.34, SW * 2, l.size);
    ctx.clip();
    ctx.fillStyle = ORANGE;
    paintText(ctx, s, cx, b, { keep: true });
    ctx.restore();
  });
  ctx.restore();
}

/** One or two centred lines of billing type, shrunk to fit. Returns the last baseline. */
function billing(ctx: CanvasRenderingContext2D, str: string, cx: number, y: number, maxW: number, size: number, min: number, col: string, maxLines = 1, tag = 'superhit') {
  if (!str) return y;
  const s = caps(str);
  const l = fitLines(ctx, face(s), s, maxW, maxLines, size, min, 1.22, tag);
  ctx.textAlign = 'center';
  ctx.fillStyle = col;
  const end = paintLines(ctx, l, cx, y);
  ctx.textAlign = 'left';
  return end;
}

/** A slanted paint strap with words on it, centred on (cx, cy). */
function strap(ctx: CanvasRenderingContext2D, str: string, cx: number, cy: number, maxW: number, size: number, bg: string, ink: string) {
  if (!str) return;
  const s = caps(str);
  const l = fitLines(ctx, face(s), s, maxW, 1, size, 10, 1.2, 'superhit strap');
  const w = ctx.measureText(l.lines[0] ?? '').width + 22;
  const h = l.size * (isDevanagari(s) ? 1.7 : 1.6);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.03);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(-w / 2 - 5, -h / 2);
  ctx.lineTo(w / 2 + 2, -h / 2 - 1.5);
  ctx.lineTo(w / 2 + 5, h / 2);
  ctx.lineTo(-w / 2 - 2, h / 2 + 1.5);
  ctx.fill();
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  paintText(ctx, l.lines[0] ?? '', 0, l.size * 0.36);
  ctx.textAlign = 'left';
  ctx.restore();
}

const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = '. . twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const inWords = (a: number) => (a < 20 ? ONES[a] : TENS[Math.floor(a / 10)] + (a % 10 ? '-' + ONES[a % 10] : ''));
const HI_NTH = ['', 'पहला', 'दूसरा', 'तीसरा', 'चौथा', 'पाँचवाँ', 'छठा', 'सातवाँ', 'आठवाँ', 'नौवाँ', 'दसवाँ'];
const ageOf = (v: string | undefined) => {
  const s = (v ?? '').replace(/[०-९]/g, (c) => String('०१२३४५६७८९'.indexOf(c)));
  return Number(s.match(/\d{1,2}/)?.[0] ?? 0);
};

/** The yellow SUPERHIT burst with the age. */
function seal(ctx: CanvasRenderingContext2D, cx: number, cy: number, age: number, hi: boolean, p: Pal, k: number) {
  if (!age || k <= 0) return;
  const R = 39;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(0.14);
  ctx.scale(k, k);
  for (const [col, off] of [
    [p.block, 3],
    [YELLOW, 0],
  ] as const) {
    ctx.fillStyle = col;
    ctx.beginPath();
    for (let i = 0; i < 36; i++) {
      const q = i % 2 ? R * 0.87 : R;
      const a = (i / 36) * TAU;
      ctx.lineTo(off + Math.cos(a) * q, off + Math.sin(a) * q);
    }
    ctx.fill();
  }
  billing(ctx, hi ? 'सुपरहिट' : 'SUPERHIT', 0, -14, 52, 12, 9, p.block);
  billing(ctx, String(age), 0, 15, 46, 32, 20, p.block);
  billing(ctx, hi ? 'साल' : age === 1 ? 'YEAR' : 'YEARS', 0, 27, 44, 11, 9, p.block);
  ctx.restore();
}

/* ── Words ──────────────────────────────────────────────────────────────────────────────────────────────────────── */

const titleCase = (m: string) => m.charAt(0) + m.slice(1).toLowerCase();
const release = (c: DateCopy) => ({
  en: `Releasing ${c.day} ${titleCase(c.monthName)}`,
  hinglish: `${c.day} ${titleCase(c.monthName)} se, ghar ghar mein`,
  hindi: `${c.day} ${c.monthHi} से, घर-घर में`,
});

const coverFields = byDate((c): Field[] => [
  { key: 'name', label: 'Name', labelHi: 'नाम', value: 'Aarav', group: ['Poster', 'पोस्टर'] },
  { key: 'age', label: 'Age (can be empty)', labelHi: 'उम्र (खाली भी चलेगी)', value: '5' },
  { key: 'tagline', label: 'Top line', labelHi: 'ऊपर की लाइन', value: 'A full family entertainer' },
  { key: 'credits', label: 'Credits', labelHi: 'क्रेडिट', value: 'Snacks: Nani · Stunts: the sofa · Sound: all day long', multiline: true },
  { key: 'date', label: 'Date line', labelHi: 'तारीख़ वाली लाइन', value: release(c).en },
]);

const copy = byDate((c) => ({
  hinglish: {
    name: 'Aarav',
    tagline: 'Poore parivaar ka manoranjan',
    credits: 'Nashta: Nani · Stunts: sofa · Shor: subah se raat tak',
    date: release(c).hinglish,
    theEnd: 'The End',
    story: 'Kahani aur shararat',
    producedBy: 'Nirmata',
    producers: 'Mummy aur Papa',
    sequel: 'Part 2 agle saal',
  },
  hindi: {
    name: 'आरव',
    tagline: 'पूरे परिवार का मनोरंजन',
    credits: 'नाश्ता: नानी · स्टंट: सोफ़ा · शोर: सुबह से रात तक',
    date: release(c).hindi,
    theEnd: 'समाप्त',
    story: 'कहानी और शरारत',
    producedBy: 'निर्माता',
    producers: 'मम्मी और पापा',
    sequel: 'अगला भाग अगले साल',
  },
}));

const bank = {
  en: [
    { line: 'the cake did not stand a chance' },
    { line: 'two takes, zero cooperation' },
    { line: 'the hero refuses to share' },
    { line: 'interval: one snack, then another' },
    { line: 'before the sugar, and after' },
    { line: 'special appearance by the grandparents' },
    { line: 'the dance nobody asked for' },
    { line: 'the big fight with the gift wrap' },
  ],
  hinglish: [
    { line: 'cake ke bachne ka koi chance nahi' },
    { line: 'do take, zero sahyog' },
    { line: 'hero kuch share nahi karega' },
    { line: 'interval: ek snack, phir ek aur' },
    { line: 'meethe se pehle, aur baad mein' },
    { line: 'dada-dadi ki khaas entry' },
    { line: 'wo dance jo kisi ne nahi maanga' },
    { line: 'gift wrap se zabardast ladai' },
  ],
  hindi: [
    { line: 'केक के बचने की कोई गुंजाइश नहीं' },
    { line: 'दो टेक, सहयोग बिलकुल नहीं' },
    { line: 'हीरो कुछ भी शेयर नहीं करेगा' },
    { line: 'इंटरवल: एक नाश्ता, फिर एक और' },
    { line: 'मीठे से पहले, और बाद में' },
    { line: 'दादा-दादी की ख़ास एंट्री' },
    { line: 'वो डांस जो किसी ने नहीं माँगा' },
    { line: 'गिफ़्ट के काग़ज़ से ज़बरदस्त लड़ाई' },
  ],
};

/* ── Slides ─────────────────────────────────────────────────────────────────────────────────────────────────────── */

const cover: Slide = {
  fixed: [0],
  get fields() {
    return coverFields();
  },
  draw(a) {
    const { ctx, t, photos, text, accent, x } = a;
    const p = palOf(accent);
    const name = (text.name ?? '').trim();
    const date = (text.date ?? '').trim();
    const credits = (text.credits ?? '').trim();
    const age = ageOf(text.age);
    const hi = isDevanagari(name + (text.tagline ?? ''));
    const cx = x + SW / 2;
    // With no date or credits the words settle lower and the still gets the room.
    const off = (date ? 0 : 18) + (credits ? 0 : 26);
    still(ctx, photos[0], x, 0, SW, 326 + off);
    below(ctx, x, p, 310 + off, 272 + off, 11);
    strap(ctx, text.tagline ?? '', cx, 25, 270, 15, p.field, CREAM);
    seal(ctx, x + 313, 244 + off, age, hi, p, prog(t, 0.7, 0.5, easeBack));

    rise(ctx, prog(t, 0.15, 0.55), 16, () => {
      ctx.save();
      ctx.translate(cx, 332 + off);
      ctx.rotate(-0.055);
      const deva = isDevanagari(name);
      let l = fitLines(ctx, face(name), name, 306, 1, deva ? 62 : 76, 42, 1, 'superhit name');
      // A long name takes two smaller lines, ending on the same foot.
      if (l.lines[0] !== name) l = fitLines(ctx, face(name), name, 290, 2, deva ? 34 : 42, 22, 1.08, 'superhit name 2');
      painted(ctx, l, name, 0, -(l.lines.length - 1) * l.lead, p);
      ctx.restore();
    });
    const sub = age ? (hi ? `का ${HI_NTH[age] ?? age + 'वाँ'} जन्मदिन` : `in & as “${inWords(age)}”`) : hi ? 'का जन्मदिन' : 'the birthday picture';
    rise(ctx, prog(t, 0.45, 0.5), 10, () => {
      ctx.save();
      ctx.translate(cx, 366 + off);
      ctx.rotate(-0.03);
      const l = fitLines(ctx, face(sub), sub, 300, 1, 23, 14, 1, 'superhit sub');
      ctx.fillStyle = CREAM;
      ctx.textAlign = 'center';
      paintText(ctx, l.lines[0] ?? '', 0, 0);
      ctx.restore();
    });
    rise(ctx, prog(t, 0.7, 0.5), 6, () => {
      billing(ctx, credits, cx, 385 + (date ? 0 : 18), 316, 11, 9, CREAM, 2, 'superhit credits');
      billing(ctx, date, cx, 413, 316, 16, 11, YELLOW, 1, 'superhit date');
    });
    film(ctx, x, next(a));
  },
};

/** Where a scene's stills end: above the caption, or down to the film when there is none. */
const stillFoot = (a: SlideArgs) => ((a.text.line ?? '').trim() ? 346 : 404);

/** The foot of a scene: its number on a yellow strap over the stills, the caption on the paint, the film. */
function foot(a: SlideArgs, p: Pal) {
  const { ctx, t, x } = a;
  const s = (a.text.line ?? '').trim();
  const no = isDevanagari(s || a.all.name || '') ? `सीन ${a.k + 1}` : `SCENE ${a.k + 1}`;
  strap(ctx, no, x + 58, stillFoot(a) - 1, 90, 14, YELLOW, p.block);
  if (s) {
    const txt = caps(s);
    const deva = isDevanagari(txt);
    const l = fitLines(ctx, face(txt), txt, 328, 2, deva ? 21 : 25, 12, deva ? 1.1 : 1.22, 'superhit caption');
    rise(ctx, prog(t, 0.45, 0.5), 8, () => {
      ctx.fillStyle = CREAM;
      ctx.textAlign = 'center';
      paintLines(ctx, l, x + SW / 2, 388 - ((l.lines.length - 1) * l.lead) / 2 + l.size * 0.36);
      ctx.textAlign = 'left';
    });
  }
  film(ctx, x, next(a));
}

const lineField: Field = { key: 'line', label: 'Caption', labelHi: 'कैप्शन', value: '' };

/** A · one full still. */
const sceneA: Slide = {
  slots: 1,
  fields: [lineField],
  draw(a) {
    const p = palOf(a.accent);
    burst(a.ctx, a.x, p);
    framed(a, a.photos[0], 10, 10, 340, stillFoot(a) - 10, 0.1);
    foot(a, p);
  },
};

/** B · a pair of stills, side by side. */
const sceneB: Slide = {
  slots: 2,
  fields: [lineField],
  draw(a) {
    const p = palOf(a.accent);
    burst(a.ctx, a.x, p);
    framed(a, a.photos[0], 10, 10, 167, stillFoot(a) - 10, 0.1);
    framed(a, a.photos[1], 183, 10, 167, stillFoot(a) - 10, 0.25);
    foot(a, p);
  },
};

/** C · one large still over two small ones. */
const sceneC: Slide = {
  slots: 3,
  fields: [lineField],
  draw(a) {
    const p = palOf(a.accent);
    burst(a.ctx, a.x, p);
    const h = stillFoot(a) - 346;
    framed(a, a.photos[0], 10, 10, 340, 216 + h / 2, 0.1);
    framed(a, a.photos[1], 10, 232 + h / 2, 167, 114 + h / 2, 0.25);
    framed(a, a.photos[2], 183, 232 + h / 2, 167, 114 + h / 2, 0.4);
    foot(a, p);
  },
};

/** The end: the last still, "The End" and the credits. */
const end: Slide = {
  fixed: [1],
  fields: [
    { key: 'theEnd', label: 'Last slide title', labelHi: 'आख़िरी स्लाइड का टाइटल', value: 'The End', group: ['Last slide', 'आख़िरी स्लाइड'] },
    { key: 'story', label: 'Credit for the star', labelHi: 'सितारे का क्रेडिट', value: 'Story and mischief' },
    { key: 'producedBy', label: 'Credit for the parents', labelHi: 'घरवालों का क्रेडिट', value: 'Produced by' },
    { key: 'producers', label: 'Producers', labelHi: 'निर्माता कौन', value: 'Mum and Dad' },
    { key: 'sequel', label: 'Last line', labelHi: 'आख़िरी लाइन', value: 'Sequel next year' },
  ],
  draw(a) {
    const { ctx, t, photos, text, accent, x, all } = a;
    const p = palOf(accent);
    const cx = x + SW / 2;
    const join = (k: string, v: string) => (k && v ? `${k}: ${v}` : v);
    const star = join((text.story ?? '').trim(), (all.name ?? '').trim());
    const made = join((text.producedBy ?? '').trim(), (text.producers ?? '').trim());
    still(ctx, photos[0], x, 0, SW, 318);
    below(ctx, x, p, 302, 270, 31);
    const title = caps((text.theEnd ?? '').trim());
    if (title)
      rise(ctx, prog(t, 0.2, 0.55), 16, () => {
        ctx.save();
        ctx.translate(cx, 327);
        ctx.rotate(-0.055);
        const l = fitLines(ctx, face(title), title, 290, 1, isDevanagari(title) ? 56 : 68, 26, 1, 'superhit end');
        painted(ctx, l, title, 0, 0, p);
        ctx.restore();
      });
    rise(ctx, prog(t, 0.6, 0.5), 8, () => {
      billing(ctx, star, cx, 360, 328, 16, 10, CREAM, 1, 'superhit star');
      billing(ctx, made, cx, 383, 328, 16, 10, CREAM, 1, 'superhit made');
      billing(ctx, (text.sequel ?? '').trim(), cx, 409, 300, 19, 11, YELLOW, 1, 'superhit sequel');
    });
    film(ctx, x, '');
  },
};

export const superhitTpl = defineSeq({
  id: 'w4-superhit',
  name: 'Superhit',
  nameHi: 'सुपरहिट',
  categories: ['carousel', 'birthday'],
  light: false,
  duration: 4,
  accents: ['#A3161C', '#0D5A63', '#4A2A7A'],
  seq: {
    head: [cover],
    body: [sceneA, sceneB, sceneC],
    tail: [end],
    min: 1,
    max: 8,
    def: 4,
    fixed: 2,
    fixedSamples: ['cake-candles', 'friends-sunset-backs'],
    samplePool: [
      'party-balloons', 'friends-two-now', 'cake-after', 'vintage-then', 'friends-beach-backs', 'holi-colour', 'cake-candles',
      'friends-roadtrip', 'bangles-hands', 'cake-before', 'friends-two-now', 'party-balloons', 'vintage-then',
    ],
    unit: { en: ['Scene', 'Scenes'], hi: ['सीन', 'सीन'] },
    badge: { en: '3–10 slides', hi: '3–10 स्लाइड' },
    bank,
    copy: {
      get hinglish() {
        return copy().hinglish;
      },
      get hindi() {
        return copy().hindi;
      },
    },
    after: (ctx, w, h) => grain(ctx, 0.2, w, h),
  },
});

/** Example copy of the default post: Hinglish and Hindi (QA sheets; the editor's Hinglish switch reads `superhitTpl.copy`). */
export const superhitCopy = { hinglish: superhitTpl.copy!.hinglish!, hindi: hindiCopy(superhitTpl) };
