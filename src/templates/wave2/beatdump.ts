/*
 * Photo dump, a cut on every beat (wave 2, a beat template, OQ2 of music R1).
 * Concept: the photo dump as a Reel. One full-frame photo per cut, each a little closer than the one before, a lime "photo dump" title
 * that pops on the beat and a k / N counter. With no music a cut is 0.8 s; with a song it is its beat. It is also where the transitions
 * (Flash, Zoom, Slide, Whip, Glitch, Fade) show best, because every cut is full frame.
 * Look: black, photos edge to edge, one lime accent, Anton title (like the other Reels).
 * Scale: title 46 · counter 14 mono · title, counter and small print sit above the Reels bottom band (engine/beat/safe.ts).
 */
import { isDevanagari } from '../../engine/text';
import { fillLines, typedLines } from '../../engine/lines';
import { fontPx } from '../../engine/textlog';
import { clamp, cover, easeOut, fitFont, grain } from '../../engine/draw';
import { hprog, paintText } from '../../engine/text';
import { REELS_BOTTOM, REELS_W } from '../../engine/beat/safe';
import type { Template } from '../../engine/types';
import { ANTON, MONO, f } from '../fonts';

const GRAPHEMES = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

export const beatDumpTpl: Template = {
  id: 'w2-beatdump',
  name: 'Photo dump reel',
  nameHi: 'फ़ोटो डंप रील',
  categories: ['trending', 'friends', 'travel'],
  slots: 8,
  // The Short plan with no music: one photo a beat, 3 bars of 3.2 s.
  duration: 9.6,
  beat: { cutEvery: { short: 1, long: 1 }, accents: 'beat', autoPref: 'whip', split: 'full', stillBeat: 3 },
  accents: ['#D7FF3D', '#FF5A36', '#00E5FF', '#FFFFFF'],
  samples: ['friends-citylights', 'chai-hand', 'goa-beach-wide', 'market-spice', 'road-trip-feet', 'party-balloons', 'sunset-tall', 'friends-beach-backs'],
  fields: [
    { key: 'title', label: 'Title', labelHi: 'शीर्षक', value: 'photo dump' },
    { key: 'sub', label: 'Small print', labelHi: 'छोटा टेक्स्ट', value: 'this month' },
  ],
  copy: { hinglish: { title: 'photo dump', sub: 'is mahine' } },
  draw({ ctx, photos, text, accent, beat, part }) {
    if (part !== 'words') {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, 360, 640);
    }
    if (!beat) return;
    // the words are the same on every photo: they come in once, then stay still while the photos change
    const wordT = beat.seg > 0 || beat.pass > 0 ? 9 : beat.segT;
    const n = photos.length;
    const flip = beat.pass % 2 ? -1 : 1;
    // A slow push in each photo, drifting a little to the side, the other way on the next pass.
    const u = clamp(beat.segT / Math.max(0.3, beat.segLen));
    // the words read their colour from the photo under them, so the words pass places it too, unseen
    ctx.globalAlpha = part === 'words' ? 0 : 1;
    cover(ctx, photos[beat.photo], 0, 0, 360, 640, 1.04 + 0.07 * u, 0.45 + flip * (beat.photo % 2 ? -1 : 1) * 0.04 * u);
    ctx.globalAlpha = 1;
    if (part === 'photo') return;
    const shade = ctx.createLinearGradient(0, 640 * 0.58, 0, 640);
    shade.addColorStop(0, 'rgba(0,0,0,0)');
    shade.addColorStop(1, 'rgba(0,0,0,0.72)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 360, 640);

    // The title pops on every cut.
    const title = text.title || '';
    if (title) {
      const pop = 1 + 0.14 * Math.max(0, 1 - wordT / 0.16);
      ctx.save();
      ctx.translate(24, REELS_BOTTOM - 40);
      ctx.scale(pop, pop);
      ctx.fillStyle = accent;
      fitFont(ctx, (s) => f(400, s, ANTON), title.toUpperCase(), REELS_W, 46, 18);
      ctx.textAlign = 'left';
      // a title typed on more lines grows up, away from the counter under it
      const up = (typedLines(title) - 1) * fontPx(ctx.font) * (isDevanagari(title) ? 1.45 : 1.14) + (typedLines(text.sub || '') - 1) * 16;
      paintText(ctx, title.toUpperCase(), 0, -up, { t: wordT, start: 0, photo: true, shade: 0.3 });
      ctx.restore();
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = f(700, 14, MONO);
    ctx.fillText(`${beat.photo + 1} / ${n}`, 26, REELS_BOTTOM - 8);
    const sub = (text.sub || '').toUpperCase();
    if (sub) {
      // The small print takes the room right of the counter: it shrinks to fit it, and a line that still does not fit is cut at a whole letter.
      ctx.textAlign = 'right';
      ctx.globalAlpha = hprog(easeOut(clamp(wordT / 0.3)));
      const room = 296 - 26 - 64;
      let fs = 14;
      ctx.font = f(700, fs, MONO);
      while (fs > 9 && ctx.measureText(sub).width > room) ctx.font = f(700, (fs -= 1), MONO);
      let line = sub;
      if (ctx.measureText(line).width > room) {
        const letters = Array.from(GRAPHEMES.segment(sub), (s) => s.segment);
        while (letters.length > 1 && ctx.measureText(letters.join('') + '…').width > room) letters.pop();
        line = letters.join('') + '…';
      }
      fillLines(ctx, line, 296, REELS_BOTTOM - 8, { up: true });
      ctx.globalAlpha = 1;
      ctx.textAlign = 'left';
    }
    grain(ctx, 0.08);
  },
};
