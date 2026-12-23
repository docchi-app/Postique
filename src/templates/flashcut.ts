import { typedLines } from '../engine/lines';
import { clamp, cover, easeBack, easeOut, fitFont, grain, prog, rrect, spaced } from '../engine/draw';
import { currentStyle, motionOverride } from '../engine/typestyle';
import { hprog, isDevanagari, paintText } from '../engine/text';
import type { Template } from '../engine/types';
import { REELS_CX, REELS_W } from '../engine/beat/safe';
import { ANTON, MONO, f } from './fonts';

export const flashcutTpl: Template = {
  id: 'flashcut',
  name: 'Flash-cut reel',
  nameHi: 'फ़्लैश कट रील',
  categories: ['flashy', 'trending', 'friends'],
  slots: 5,
  // The Short plan with no music (6 bars of 1.6 s). The video's real length comes from `beat` (engine/beat).
  duration: 9.6,
  beat: { cutEvery: { short: 2, long: 2 }, outroBeats: { short: 4, long: 4 }, accents: 'beat', autoPref: 'flash', stillBeat: 6 },
  accents: ['#D7FF3D', '#FF2E63', '#00E5FF', '#FFFFFF'],
  samples: ['road-trip-feet', 'goa-beach-wide', 'friends-beach-backs', 'party-balloons', 'sunset-tall'],
  fields: [
    { key: 'words', label: 'Beat words (5)', labelHi: 'बीट शब्द (5)', value: 'THIS WEEKEND WAS A MOVIE' },
    { key: 'title', label: 'Ending', labelHi: 'आख़िर में', value: 'THE WEEKEND' },
    { key: 'sub', label: 'Small print', labelHi: 'छोटा टेक्स्ट', value: 'WATCH TILL THE END' },
  ],
  copy: { hinglish: { words: 'YEH WEEKEND EKDUM FILMY THA', title: 'WEEKEND KA MOOD', sub: 'END TAK DEKHNA' } },
  draw({ ctx, photos, text, accent, beat }) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, 360, 640);
    if (!beat) return;
    const words = (text.words || '').split(/\s+/).filter(Boolean);
    // Every cut is a beat of the plan (2 beats), the end card holds the last bar. The photos cycle in Long; each pass flips the zoom and the tilt.
    const local = beat.segT;
    const flip = beat.pass % 2 ? -1 : 1;

    if (!beat.outro) {
      const idx = beat.photo;
      // Hard cut with a zoom punch on every cut: in on the first pass, out on the next.
      const u = easeOut(local / Math.max(0.3, beat.segLen));
      const z = flip > 0 ? 1.3 - 0.22 * u : 1.08 + 0.22 * u;
      cover(ctx, photos[idx], 0, 0, 360, 640, z, 0.45);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(0, 0, 360, 640);
      const word = (words[idx % Math.max(1, words.length)] || '').toUpperCase();
      if (word) {
        const sp = easeBack(clamp(local / 0.22));
        ctx.save();
        ctx.translate(REELS_CX, 340);
        ctx.rotate((idx % 2 ? 1 : -1) * flip * 0.05);
        const hs = hprog(sp);
        // A small pulse on every beat that is not a cut.
        const pulse = 1 + 0.05 * Math.max(0, 1 - beat.accent / 0.16);
        // Pops in from smaller (not bigger) so the word is inside the Reels safe zone on the accent frame itself.
        ctx.scale((0.78 + 0.22 * hs) * pulse, (0.78 + 0.22 * hs) * pulse);
        const size = fitFont(ctx, (s) => f(400, s, ANTON), word, REELS_W, 150, 28);
        ctx.textAlign = 'center';
        // The accent drop-shadow outline is part of the original look: a chosen effect or animation replaces it.
        if (!motionOverride() && currentStyle().effect === 'none') {
          ctx.lineWidth = 3;
          ctx.strokeStyle = accent;
          ctx.strokeText(word, 6, size * 0.36 + 6);
        }
        ctx.fillStyle = '#fff';
        paintText(ctx, word, 0, size * 0.36, { t: local, start: 0, photo: true, shade: 0.28 });
        ctx.restore();
      }
    } else {
      cover(ctx, photos[0], 0, 0, 360, 640, 1.12 - 0.08 * clamp(local / 2), 0.45);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(0, 0, 360, 640);
      const tp = hprog(prog(local, 0.05, 0.5, easeBack));
      ctx.save();
      ctx.translate(REELS_CX, 330);
      ctx.scale(tp, tp);
      const title = (text.title || '').toUpperCase();
      const size = fitFont(ctx, (s) => f(400, s, ANTON), title, REELS_W - 32, 76, 18);
      const tw = Math.max(...title.split('\n').map((l) => ctx.measureText(l).width));
      // typed lines grow upwards, away from the small print
      const span = (typedLines(title) - 1) * size * (isDevanagari(title) ? 1.45 : 1.14);
      ctx.fillStyle = accent;
      // Hindi marks stand taller than the letters, so its chip is a little taller.
      const up = isDevanagari(title) ? 0.8 : 0.55;
      const dn = isDevanagari(title) ? 0.65 : 0.55;
      rrect(ctx, -tw / 2 - 16, -size * up - span, tw + 32, size * (up + dn) + span, 8);
      ctx.fill();
      ctx.fillStyle = '#0B0B0C';
      ctx.textAlign = 'center';
      paintText(ctx, title, 0, size * 0.36 - span, { t: local, start: 0.05, keep: true });
      ctx.restore();
      ctx.globalAlpha = prog(local, 0.4, 0.5);
      ctx.fillStyle = '#fff';
      // The small print shrinks (and tightens) until it fits the Reels safe width, however long the person's line is.
      const sub = (text.sub || '').toUpperCase();
      let fs = 10;
      let sp = 2;
      const measure = () => ((ctx.font = f(700, fs, MONO)), ctx.measureText(sub).width + sp * Math.max(0, sub.length - 1));
      while (measure() > REELS_W + 30 && fs > 6) fs -= 0.5;
      if (measure() > REELS_W + 30) sp = 0.5;
      spaced(ctx, sub, REELS_CX, 400, sp, 'center');
      ctx.globalAlpha = 1;
    }

    // Frame that pulses with the beat (the white flash on a cut is the Flash transition's now).
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.5 + 0.5 * Math.max(0, 1 - beat.accent / 0.35);
    ctx.lineWidth = 3;
    rrect(ctx, 12, 12, 336, 616, 18);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff';
    ctx.font = f(700, 9, MONO);
    spaced(ctx, `${String(beat.outro ? photos.length : beat.photo + 1).padStart(2, '0')} / ${String(photos.length).padStart(2, '0')}`, 28, 40, 1.5);
    grain(ctx, 0.1);
  },
};
