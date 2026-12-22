/*
 * 2026 in twelve frames (season 1, D-061): the year as a printed photobook. 8 slides, 13 photo slots (0-11 = January-December,
 * 12 = the cover). Look: "Almanac Light" (see almanac.ts): bone paper, every photo in a bevelled mat window, a folio numeral
 * and the month in English + Devanagari beside it. Design source: scout/2026-12 wrapped-carousel.html (slides 1-4 and 8);
 * slides 5-7 follow the same language (68-76% photo).
 *   1 cover (plate + big year)      2 winter diptych 01 02        3-4 panorama across the seam (05)
 *   5 quarter grid 03 04 06 07      6 diptych 08 09               7 three plates 10 11 12      8 index, all twelve
 * Text never sits on a photo (the frame-number chips are opaque bone) and never on a seam. Units: a slide is 360 x 450, the
 * mockup's px / 3 (`px()`); side margin 20 (the mockup's 60) clears the 3:4 profile-grid crop.
 * Type scale (units): 9.3 mono labels, 10-15 italic captions, 12-14 chip numerals, 42.7 / 50 / 77 numerals.
 */
import { ellipsize, grain } from '../../engine/draw';
import { isDevanagari, paintText } from '../../engine/text';
import type { Template } from '../../engine/types';
import { MONO, SERIF, f } from '../fonts';
import { accentOn, ascent, fitLines, onScreen, fitRuns, paintLines, shrinkLog } from '../wave0/kit';
import {
  BONE,
  CAPTION,
  GREY,
  INK,
  MONTH_EN,
  MONTH_HI,
  SINDOOR,
  caps,
  chip,
  frame,
  insetShade,
  labels,
  lastWord,
  mat,
  oneLine,
  paper,
  pad2,
  panoCover,
  px,
  runs,
  tail2,
} from './almanac';

const N = 8;
const SW = 360;
const SH = 450;
const W = SW * N;
const MX = px(60); // side margin (20)
const PT = px(100); // plate top on a diptych slide (33.3)
const DEFAULT_YEAR = '2026';
const COVER_SLOT = 12;
const PANO_SLOT = 4; // May

const mono = (bold = false) => f(bold ? 700 : 400, px(28), MONO);
const serif = (size: number, italic = false) => f(400, size, SERIF, italic);
const SP = px(3.4); // .12em of the 28 px mono label

/** "I · Winter": the roman numeral grey, the name bold ink. No separator: all ink. */
function sectionLabel(s: string): [string, string] {
  const i = s.indexOf(' · ');
  return i < 0 ? ['', s] : [s.slice(0, i + 3), s.slice(i + 3)];
}

/** Example copy: Hinglish (the Text tab's switch) and Hindi (kept for the QA sheets). English is the template's own field values. */
export const wrapped12Copy = {
  hinglish: {
    year: '2026',
    kicker: 'Saal bhar ka hisaab',
    title: 'Saal bhar ka hisaab, bas 12 photos mein.',
    sub: 'barah tasveerein, ek saal',
    l2: 'I · Sardi',
    c1: 'Dheere shuru hua. Garam raha.',
    c2: 'Teen shaadiyan, ek dupatta.',
    l3: 'II · Garmi',
    pTag: 'yeh mahina kuch alag tha',
    pLine: 'Paanch sau kilometre door,\naur kisi ne phone nahi dekha.',
    l5: 'III · Basant, phir barsaat',
    l6: 'IV · Barsaat ke baad',
    c8: 'Khidki neeche, koi jaldi nahi.',
    c9: 'Ek chai, lambi dopahar.',
    l7: 'V · Tyohaar',
    c7: 'Diwali: sab ghar aaye.',
    done: '2026, ho gaya.',
    ask: 'Tera mahina kaun sa tha?',
    ask2: 'Comment karo.',
    bye: 'अलविदा, 2026',
  },
  hindi: {
    year: '2026',
    kicker: 'बारह तस्वीरों में साल',
    title: 'बारह तस्वीरें, एक साल।',
    sub: '2026 की यादें',
    l2: 'I · सर्दी',
    c1: 'धीरे शुरू हुआ, गर्म रहा।',
    c2: 'तीन शादियाँ, एक दुपट्टा।',
    l3: 'II · गर्मी',
    pTag: 'वह महीना जो ख़ास था',
    pLine: 'पाँच सौ किलोमीटर दूर,\nऔर किसी ने फ़ोन नहीं देखा।',
    l5: 'III · बसंत और बारिश',
    l6: 'IV · बारिश के बाद',
    c8: 'खिड़कियाँ खुली, कोई जल्दी नहीं।',
    c9: 'एक चाय, लंबी दोपहर।',
    l7: 'V · त्योहार',
    c7: 'दिवाली: सब घर आए।',
    done: '2026, दर्ज।',
    ask: 'आपका महीना कौन सा था?',
    ask2: 'नीचे बताइए।',
    bye: 'अलविदा, 2026',
  },
};

export const wrapped12Tpl: Template = {
  id: 'w3-wrapped12',
  name: '2026 in twelve frames',
  nameHi: 'बारह तस्वीरें, एक साल',
  format: 'carousel',
  pages: N,
  categories: ['carousel', 'recap'],
  slots: 13,
  duration: 4,
  light: true,
  accents: [SINDOOR, '#2F5D50', '#2B4A7A', '#A4551D'],
  // Slot order: 0-11 = January-December, 12 = the cover (same order in the Reel).
  samples: [
    'kulhad-chai',
    'dupatta-turned',
    'holi-colour',
    'golden-field',
    'sunrise-road',
    'monsoon-rain',
    'kerala-backwater',
    'friends-roadtrip',
    'cafe-window',
    'jaipur-gate',
    'diya-diwali',
    'friends-sunset-backs',
    'sunset-tall',
  ],
  fields: [
    { key: 'year', label: 'Year', labelHi: 'साल', value: '2026', group: ['Cover', 'कवर'] },
    { key: 'kicker', label: 'Top line', labelHi: 'ऊपर की लाइन', value: 'A year in twelve frames' },
    { key: 'title', label: 'Cover line', labelHi: 'कवर लाइन', value: 'The year, in twelve frames.' },
    { key: 'sub', label: 'Second line', labelHi: 'दूसरी लाइन', value: 'बारह तस्वीरें, एक साल' },
    { key: 'l2', label: 'Winter heading', labelHi: 'सर्दी का शीर्षक', value: 'I · Winter', group: ['Jan and Feb', 'जनवरी और फ़रवरी'] },
    { key: 'c1', label: 'January caption', labelHi: 'जनवरी कैप्शन', value: 'Started slow. Stayed warm.' },
    { key: 'c2', label: 'February caption', labelHi: 'फ़रवरी कैप्शन', value: 'Three weddings, one dupatta.' },
    // The panorama month is May. The heading names the slot hint: the photo runs across two slides, so a wide one fits best.
    { key: 'l3', label: 'Summer heading', labelHi: 'गर्मी का शीर्षक', value: 'II · Summer', group: ['May: panorama (a wide photo works best)', 'मई: पैनोरमा (चौड़ी फ़ोटो सबसे अच्छी)'] },
    { key: 'pTag', label: 'Month note', labelHi: 'महीने की बात', value: 'the month that mattered' },
    { key: 'pLine', label: 'Panorama line', labelHi: 'पैनोरमा लाइन', value: 'Five hundred kilometres north,\nand nobody checked their phone.', multiline: true },
    { key: 'l5', label: 'Heading', labelHi: 'शीर्षक', value: 'III · Spring, then rain', group: ['Mar, Apr, Jun, Jul', 'मार्च, अप्रैल, जून, जुलाई'] },
    { key: 'l6', label: 'Heading', labelHi: 'शीर्षक', value: 'IV · Late monsoon', group: ['Aug and Sep', 'अगस्त और सितंबर'] },
    { key: 'c8', label: 'August caption', labelHi: 'अगस्त कैप्शन', value: 'Windows down, nowhere to be.' },
    { key: 'c9', label: 'September caption', labelHi: 'सितंबर कैप्शन', value: 'One quiet cup, a long afternoon.' },
    { key: 'l7', label: 'Heading', labelHi: 'शीर्षक', value: 'V · Festive', group: ['Oct, Nov, Dec', 'अक्टूबर, नवंबर, दिसंबर'] },
    { key: 'c7', label: 'Caption', labelHi: 'कैप्शन', value: 'Diwali: everyone came home.' },
    { key: 'done', label: 'Index title', labelHi: 'सूची का शीर्षक', value: '2026, filed.', group: ['Index', 'सूची'] },
    { key: 'ask', label: 'Question', labelHi: 'सवाल', value: 'Which month was yours?' },
    { key: 'ask2', label: 'Question, second part', labelHi: 'सवाल, दूसरा हिस्सा', value: 'Tell me below.' },
    { key: 'bye', label: 'Sign-off', labelHi: 'आख़िरी लाइन', value: 'अलविदा, 2026' },
  ],
  copy: { hinglish: wrapped12Copy.hinglish },
  draw({ ctx, photos, text, accent }) {
    // Small labels follow the language of the cover line: Devanagari there gives Hindi labels, anything else English.
    const hi = isDevanagari(text.title || '');
    const lb = labels(hi);
    // The accent marks numerals and the month that matters. Any pick stays readable on the bone paper.
    const red = accentOn(accent, BONE, 3);

    /**
     * Words that carry the default year ("2026, filed.", "अलविदा, 2026") follow the Year field while they are still one of the
     * example sets' words; words the person typed are theirs and stay as typed.
     */
    const followYear = (key: string) => {
      const v = text[key] || '';
      const year = (text.year || '').trim();
      const stock = [wrapped12Tpl.fields.find((f) => f.key === key)?.value, wrapped12Copy.hinglish[key as keyof typeof wrapped12Copy.hinglish], wrapped12Copy.hindi[key as keyof typeof wrapped12Copy.hindi]];
      return year && year !== DEFAULT_YEAR && stock.includes(v) ? v.split(DEFAULT_YEAR).join(year) : v;
    };

    /** Month name for a chip / label in the labels' language. */
    const monthName = (m: number) => (hi ? MONTH_HI[m] : MONTH_EN[m]);
    const chipFont = (s: number, italic = false) => serif(s, italic);
    const label = (s: string) => caps(s);

    /** One line of text through the type style: font, colour, alignment set here. */
    const say = (s: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'left') => {
      ctx.font = font;
      ctx.fillStyle = col;
      ctx.textAlign = align;
      paintText(ctx, s, x, y);
      ctx.textAlign = 'left';
    };

    /** The counter right ("01—02 / 12": the first number in the accent) and the section label left ("I · WINTER": roman grey, name ink) on the header baseline; the label ends before the counter starts. */
    const head = (x: number, left: string, first?: string, rest = '') => {
      let rw = 0;
      if (first)
        rw = runs(
          ctx,
          [
            { t: first, col: red, font: mono(true) },
            { t: rest, col: GREY, font: mono() },
          ],
          x + SW - MX,
          px(67),
          'right',
          SP,
        );
      const [a, b] = sectionLabel(left);
      const list = [];
      if (a) list.push({ t: label(a), col: GREY, font: mono() });
      list.push({ t: label(b), col: INK, font: mono(true) });
      runs(ctx, list, x + MX, px(67), 'left', SP, SW - 2 * MX - (rw ? rw + px(12) : 0));
    };
    /** One line that fits: shrinks toward `min`, then an ellipsis; logged so default copy is known to fit at its designed size. */
    const one = (make: (s: number) => string, s: string, maxW: number, size: number, min: number, tag: string) =>
      (fitRuns.n++, oneLine(ctx, make, s, maxW, size, min, (from, to) => shrinkLog.push(`${tag}: ${from.toFixed(1)}→${to.toFixed(1)}`)));

    /** A month's catalogue entry under a plate: numeral, English name, Devanagari name, one caption line. */
    const entry = (x: number, m: number, num: string, first: boolean, caption: string) => {
      const colW = px(465);
      // a caption typed on two lines lifts its whole entry, so the second line stays on the page
      const dy = caption.includes('\n') ? px(30) : 0;
      ctx.font = serif(px(128));
      const nw = ctx.measureText(num).width;
      say(num, x, px(1262) - dy, serif(px(128)), first ? red : INK);
      const nx = x + nw + px(18);
      say(MONTH_EN[m], nx, px(1215) - dy, serif(px(40), true), INK);
      say(MONTH_HI[m], nx, px(1255) - dy, serif(px(30)), GREY);
      const cl = fitLines(ctx, (s) => serif(s, true), caption, colW, 1, px(30), px(21), 1.15, 'wrapped12 caption');
      ctx.fillStyle = CAPTION;
      paintLines(ctx, cl, x, px(1318) - dy);
    };

    // Paper under everything.
    for (let i = 0; i < N; i++) if (onScreen(ctx, i)) paper(ctx, i * SW, SW, SH);

    // ── 1. Cover: one plate, the year, the line.
    if (onScreen(ctx, 0)) {
      const rw = runs(
        ctx,
        [
          { t: `${label(lb.vol)} ${text.year || ''} · `, col: GREY, font: mono() },
          { t: '00', col: red, font: mono(true) },
          { t: '/12', col: GREY, font: mono() },
        ],
        SW - MX,
        px(67),
        'right',
        SP,
        px(420),
      );
      const kt = tail2(text.kicker || '');
      const kl = [];
      if (kt[0]) kl.push({ t: label(kt[0]), col: GREY, font: mono() });
      kl.push({ t: label(kt[1]), col: INK, font: mono(true) });
      runs(ctx, kl, MX, px(67), 'left', SP, SW - 2 * MX - rw - px(12));
      mat(ctx, photos[COVER_SLOT], MX, PT, px(960), px(1010));
      // The year, huge and light; the line sits right of it and shrinks before it can touch.
      const year = one((s) => serif(s), text.year || '', px(560), px(232), px(110), 'wrapped12 year');
      const yw = ctx.measureText(year).width;
      const ySize = parseFloat(/([\d.]+)px/.exec(ctx.font)?.[1] ?? '77');
      say(year, px(52), px(1318), serif(ySize), INK);
      const room = Math.max(px(300), SW - MX - (px(52) + yw + px(24)));
      const tl = fitLines(ctx, (s) => serif(s, true), text.title || '', room, 2, px(46), px(30), 1.05, 'wrapped12 title');
      ctx.fillStyle = INK;
      ctx.textAlign = 'right';
      const sub = followYear('sub');
      const lastBase = sub ? px(1212) : px(1250);
      tl.lines.forEach((l, k) => paintText(ctx, l, SW - MX, lastBase - (tl.lines.length - 1 - k) * tl.lead));
      if (sub) {
        const make = (s: number) => (isDevanagari(sub) ? serif(s) : serif(s, true));
        const line = one(make, sub, room, px(31), px(22), 'wrapped12 sub');
        ctx.fillStyle = GREY;
        paintText(ctx, line, SW - MX, px(1258));
      }
      ctx.textAlign = 'left';
    }

    // ── 2. Winter diptych: January, February.
    if (onScreen(ctx, 1)) {
      const x = SW;
      head(x, text.l2 || '', pad2(1), `—${pad2(2)} ${lb.of}`);
      mat(ctx, photos[0], x + MX, PT, px(465), px(1030));
      mat(ctx, photos[1], x + px(555), PT, px(465), px(1030));
      entry(x + MX, 0, '01', true, text.c1 || '');
      entry(x + px(555), 1, '02', false, text.c2 || '');
    }

    // ── 3-4. Panorama: May, one photo across the seam. The window is one box over both slides; the crop keeps faces off the seam.
    const panoLeft = 2 * SW + MX;
    const panoW = 2 * SW - 2 * MX; // 680: the window ends one margin before the right edge of slide 4
    const panoY = px(250);
    const panoH = px(1040);
    if (onScreen(ctx, 2) || onScreen(ctx, 3)) {
      frame(ctx, panoLeft, panoY, panoW, panoH);
      panoCover(ctx, photos[PANO_SLOT], panoLeft, panoY, panoW, panoH);
      insetShade(ctx, panoLeft, panoY, panoW, panoH);
    }
    if (onScreen(ctx, 2)) {
      const x = 2 * SW;
      head(x, text.l3 || '');
      ctx.font = serif(px(150));
      const nw = ctx.measureText('05').width;
      say('05', x + MX, px(204), serif(px(150)), red);
      const nx = x + MX + nw + px(22);
      ctx.font = serif(px(46), true);
      const mw = ctx.measureText(MONTH_EN[4]).width;
      say(MONTH_EN[4], nx, px(152), serif(px(46), true), INK);
      say(MONTH_HI[4], nx + mw + px(8), px(152), serif(px(30)), GREY);
      const tl = fitLines(ctx, (s) => serif(s, true), text.pTag || '', x + SW - MX - nx, 1, px(36), px(24), 1.1, 'wrapped12 pTag');
      ctx.fillStyle = CAPTION;
      paintLines(ctx, tl, nx, px(192));
    }
    if (onScreen(ctx, 3)) {
      const x = 3 * SW;
      head(x, '', pad2(5), ` ${lb.of} · ${label(lb.panorama)}`);
      const pl = fitLines(ctx, (s) => serif(s, true), text.pLine || '', px(840), 2, px(44), px(28), 1.12, 'wrapped12 pLine');
      ctx.fillStyle = INK;
      ctx.textAlign = 'right';
      pl.lines.forEach((l, k) => paintText(ctx, l, x + SW - MX, px(96) + ascent(ctx, pl.lines[0] ?? '') + k * pl.lead));
      ctx.textAlign = 'left';
    }

    // ── 5. Quarter grid: March, April / June, July. Opaque number chips on the corners.
    if (onScreen(ctx, 4)) {
      const x = 4 * SW;
      head(x, text.l5 || '', '03·04·06·07', ` ${lb.of}`);
      const gap = px(15);
      const cw = (SW - 2 * MX - gap) / 2;
      const ch = px(584);
      const cell = [
        [2, MX, PT],
        [3, MX + cw + gap, PT],
        [5, MX, PT + ch + gap],
        [6, MX + cw + gap, PT + ch + gap],
      ];
      for (const [m, cx, cy] of cell) {
        mat(ctx, photos[m], x + cx, cy, cw, ch);
        chip(ctx, x + cx, cy, m + 1, { size: px(42), col: INK, font: chipFont, name: monthName(m), nameHi: hi });
      }
    }

    // ── 6. Diptych: August, September.
    if (onScreen(ctx, 5)) {
      const x = 5 * SW;
      head(x, text.l6 || '', pad2(8), `—${pad2(9)} ${lb.of}`);
      mat(ctx, photos[7], x + MX, PT, px(465), px(1030));
      mat(ctx, photos[8], x + px(555), PT, px(465), px(1030));
      entry(x + MX, 7, '08', true, text.c8 || '');
      entry(x + px(555), 8, '09', false, text.c9 || '');
    }

    // ── 7. Three plates: October, November (the big one: Diwali), December.
    if (onScreen(ctx, 6)) {
      const x = 6 * SW;
      head(x, text.l7 || '', pad2(10), `—${pad2(12)} ${lb.of}`);
      const gap = px(15);
      const cw = (SW - 2 * MX - gap) / 2;
      const h1 = px(600);
      const h2 = px(539);
      mat(ctx, photos[10], x + MX, PT, SW - 2 * MX, h1);
      chip(ctx, x + MX, PT, 11, { size: px(42), col: INK, font: chipFont, name: monthName(10), nameHi: hi });
      mat(ctx, photos[9], x + MX, PT + h1 + gap, cw, h2);
      chip(ctx, x + MX, PT + h1 + gap, 10, { size: px(42), col: INK, font: chipFont, name: monthName(9), nameHi: hi });
      mat(ctx, photos[11], x + MX + cw + gap, PT + h1 + gap, cw, h2);
      chip(ctx, x + MX + cw + gap, PT + h1 + gap, 12, { size: px(42), col: INK, font: chipFont, name: monthName(11), nameHi: hi });
      const cl = fitLines(ctx, (s) => serif(s, true), text.c7 || '', SW - 2 * MX, 1, px(34), px(22), 1.15, 'wrapped12 c7');
      ctx.fillStyle = CAPTION;
      paintLines(ctx, cl, x + MX, px(1318));
    }

    // ── 8. Index: all twelve as a contact sheet, then the question.
    if (onScreen(ctx, 7)) {
      const x = 7 * SW;
      const rw = runs(
        ctx,
        [
          { t: `${label(lb.index)} · `, col: GREY, font: mono() },
          { t: '12', col: INK, font: mono(true) },
          { t: '/12', col: GREY, font: mono() },
        ],
        x + SW - MX,
        px(86),
        'right',
        SP,
      );
      // "2026, filed.": the last word in italic accent. A title too long for the line is shrunk, then cut, all in the accent.
      const done = followYear('done');
      const room = SW - 2 * MX - rw - px(30);
      let [d0, d1] = lastWord(done);
      ctx.font = serif(px(60));
      const w0 = ctx.measureText(d0).width;
      ctx.font = serif(px(60), true);
      const full = w0 + ctx.measureText(d1).width;
      let dSize = px(60);
      if (full > room) {
        const cut = one((s) => serif(s), done, room, px(60), px(40), 'wrapped12 done');
        dSize = parseFloat(/([\d.]+)px/.exec(ctx.font)?.[1] ?? '20');
        ctx.font = serif(dSize, true);
        const again = ctx.measureText(d1).width;
        ctx.font = serif(dSize);
        if (ctx.measureText(d0).width + again > room) [d0, d1] = ['', cut];
      }
      let cx = x + MX;
      for (const [t, it, col] of [[d0, false, INK], [d1, true, red]] as const) {
        if (!t) continue;
        ctx.font = serif(dSize, it);
        ctx.fillStyle = col;
        ctx.textAlign = 'left';
        paintText(ctx, t, cx, px(86));
        cx += ctx.measureText(t).width;
      }
      const gap = px(4);
      const cw = (SW - 2 * MX - 2 * gap) / 3;
      const ch = px(278);
      for (let m = 0; m < 12; m++) {
        const cx2 = x + MX + (m % 3) * (cw + gap);
        const cy2 = px(120) + Math.floor(m / 3) * (ch + gap);
        mat(ctx, photos[m], cx2, cy2, cw, ch, { bevel: px(1.2) });
        chip(ctx, cx2, cy2, m + 1, { size: px(36), col: m === PANO_SLOT ? red : INK, font: chipFont });
      }
      // The question left, the sign-off right, on one baseline.
      const by = px(1288);
      let bye = followYear('bye');
      ctx.font = serif(px(30));
      if (ctx.measureText(bye).width > px(330)) bye = ellipsize(ctx, bye, px(330));
      const bw = bye ? ctx.measureText(bye).width : 0;
      const askRoom = SW - 2 * MX - (bye ? bw + px(24) : 0);
      let ask = text.ask || '';
      let ask2 = text.ask2 || '';
      const both = ask + (ask2 ? ' ' + ask2 : '');
      const cut = one((s) => serif(s, true), both, askRoom, px(40), px(26), 'wrapped12 ask');
      if (cut !== both) [ask, ask2] = [cut, ''];
      const aw = ctx.measureText(ask + (ask2 ? ' ' : '')).width;
      ctx.fillStyle = INK;
      ctx.textAlign = 'left';
      paintText(ctx, ask, x + MX, by);
      if (ask2) {
        ctx.fillStyle = GREY;
        paintText(ctx, ask2, x + MX + aw, by);
      }
      if (bye) say(bye, x + SW - MX, by, serif(px(30)), GREY, 'right');
    }

    // Paper grain over the whole strip (a seeded harness gives the same bytes on every run).
    grain(ctx, 0.07, W, SH);
  },
};
