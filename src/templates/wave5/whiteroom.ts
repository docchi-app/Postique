/*
 * White room: white-bordered prints hung in a white gallery along one centre line, from the size of a stamp to nearly the whole wall,
 * black and white among the colour. Several hang across a join. Tiny labels sit beside them, the way a gallery labels a picture; the empty wall is part of the picture.
 */
import { defineSeq, hindiCopy } from '../../engine/seq';
import type { SlideArgs } from '../../engine/types';
import { lum, soften } from '../wave0/kit';
import { BADGE, UNIT, captions, endField, inkOn, mono, note, plain, serif, slide, subField, titleField, type Pic, type Words } from './strip-a';

/** The line every picture is centred on. */
const MID = 204;
const hang = (p: number, x: number, w: number, h: number, more: Partial<Pic> = {}): Pic => ({ p, x, y: MID - h / 2, w, h, edge: 8, sh: 1, ...more });
const ink = (a: SlideArgs) => inkOn(a.accent);
const quiet = (a: SlideArgs) => soften(inkOn(a.accent), a.accent, 0.72);
const label = (x: number, y: number, w: number): Words => ({ k: 'note', x, y, w, font: mono, size: 12, min: 11, lines: 3, lead: 1.3, col: quiet });
/** A strip from a photo booth: three frames on one piece of paper. */
const booth = (x: number, w: number): Pic[] => [0, 1, 2].map((p) => ({ p, x, y: MID + (p - 1.5) * (w * 1.12 + 5), w, h: w * 1.12, edge: 6, sh: 1, bw: true }));

const coverSlide = slide({
  fixed: [0, 1],
  pics: [hang(0, 36, 238, 318, { edge: 11 }), hang(1, 320, 196, 262, { bw: true })],
  fields: [titleField('Good days, kept'), subField('Room one')],
  words: [
    { k: 'title', x: 26, y: 412, w: 260, font: serif, size: 21, min: 15, lines: 1, col: ink, start: 0.3, hi: 0.8 },
    { k: 'sub', x: 26, y: 430, w: 260, font: mono, size: 11, min: 11, lines: 1, col: quiet },
  ],
});
const a = slide({ pics: [hang(0, 208, 74, 98, { edge: 6 }), hang(1, 316, 276, 190)], fields: [note], words: [label(202, 284, 106)] });
const b = slide({ pics: booth(258, 78), fields: [note], words: [label(252, 368, 94)] });
const c = slide({ pics: [hang(0, 34, 288, 378, { edge: 12, y: MID - 189 + 8 })] });
const d = slide({ pics: [hang(0, 30, 92, 122, { edge: 6, bw: true }), hang(1, 172, 256, 330, { edge: 10 })], fields: [note], words: [label(24, 296, 130)] });
const endSlide = slide({
  open: {
    pics: [hang(0, 72, 184, 244, { bw: true })],
    words: [{ k: 'end', x: 64, y: 366, w: 230, font: serif, size: 17, min: 13, lines: 2, col: ink, hi: 0.8 }],
  },
  fixed: [2],
  pics: [hang(0, 186, 128, 170, { bw: true })],
  fields: [endField('Thank you for looking')],
  words: [{ k: 'end', x: 322, y: 338, w: 200, font: serif, size: 17, min: 13, lines: 2, col: ink, align: 'right', hi: 0.8 }],
});

/** The wall: the paper colour with light falling from above and a softer floor of shade. */
function wall(ctx: CanvasRenderingContext2D, w: number, h: number, accent: string) {
  plain(ctx, w, h, accent);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, `rgba(255,255,255,${(0.04 + 0.3 * lum(accent)).toFixed(3)})`);
  g.addColorStop(0.5, 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.07)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

export const whiteRoomTpl = defineSeq({
  id: 'w5-white-room',
  name: 'White room',
  nameHi: 'सफ़ेद दीवार',
  categories: ['carousel', 'friends', 'recap'],
  light: (accent) => lum(accent) > 0.35,
  duration: 4,
  accents: ['#EDEBE7', '#E3DED4', '#DADFDE', '#1F2224'],
  seq: {
    own: true,
    head: [coverSlide],
    body: [a, b, c, d],
    tail: [endSlide],
    min: 1,
    max: 8,
    def: 4,
    fixed: 3,
    fixedSamples: ['silhouette-window', 'dupatta-turned', 'hands-linked'],
    samplePool: ['bangles-hands', 'friends-beach-backs', 'sand-feet', 'friends-roadtrip', 'road-trip-feet', 'mehendi-hands', 'vintage-then', 'friends-sunset-backs', 'friends-dhaba', 'monsoon-rain'],
    unit: UNIT,
    badge: BADGE(1, 8),
    bank: captions(8),
    before: wall,
    copy: {
      hinglish: { title: 'Yaadon ki deewar', sub: 'Kuch chuni hui tasveerein', end: 'Dekhne ke liye shukriya' },
      hindi: { title: 'यादों की दीवार', sub: 'कुछ चुनी हुई तस्वीरें', end: 'देखने के लिए शुक्रिया' },
    },
  },
});
export const whiteRoomCopy = { hinglish: whiteRoomTpl.copy!.hinglish!, hindi: hindiCopy(whiteRoomTpl) };
