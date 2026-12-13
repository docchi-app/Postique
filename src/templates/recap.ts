import { fitFont, grain, photoIn, prog, rrect } from '../engine/draw';
import { fontPx, hprog, isDevanagari, paintText, reachUp } from '../engine/text';
import { packActive } from '../engine/typestyle';
import { SAFE_TOP, type Template } from '../engine/types';
import { ANTON, MONO, SANS, SERIF, f } from './fonts';

/** Counts a number up, keeping commas and words as they are ("1,284" or "Goa"). */
function countUp(v: string, p: number) {
  const n = Number(v.replace(/,/g, ''));
  if (!v || Number.isNaN(n)) return v;
  return Math.round(n * p).toLocaleString('en-IN');
}

export const recapTpl: Template = {
  id: 'recap',
  name: 'Year recap',
  nameHi: 'साल की झलक',
  categories: ['recap', 'trending'],
  slots: 3,
  duration: 8,
  accents: ['#D7FF3D', '#FF5A36', '#B69CFF', '#8FD3FF'],
  samples: ['mountain', 'beach', 'cafe'],
  fields: [
    { key: 'year', label: 'Year', labelHi: 'साल', value: '2026' },
    { key: 'sub', label: 'Subtitle', labelHi: 'सबटाइटल', value: 'in photos' },
    { key: 's1', label: 'Stat 1', labelHi: 'आँकड़ा 1', value: '1,284' },
    { key: 'l1', label: 'Stat 1 label', labelHi: 'आँकड़ा 1 नाम', value: 'photos taken' },
    { key: 's2', label: 'Stat 2', labelHi: 'आँकड़ा 2', value: 'Goa' },
    { key: 'l2', label: 'Stat 2 label', labelHi: 'आँकड़ा 2 नाम', value: 'favourite trip' },
    { key: 's3', label: 'Stat 3', labelHi: 'आँकड़ा 3', value: '38' },
    { key: 'l3', label: 'Stat 3 label', labelHi: 'आँकड़ा 3 नाम', value: 'cups of chai' },
  ],
  draw({ ctx, t, photos, text, accent }) {
    ctx.fillStyle = '#0B0B0C';
    ctx.fillRect(0, 0, 360, 640);
    const G = 8;
    const L = 16;

    // Header
    const hp = hprog(prog(t, 0, 0.7));
    ctx.globalAlpha = hp;
    ctx.fillStyle = '#F5F5F5';
    // With a type style on, the small line on the right is sized first, so a long year in a wide style never runs into it.
    const year = text.year || '';
    fitFont(ctx, (s) => f(400, s, SERIF, true), text.sub || '', 140, 36, 16);
    const subSizePx = fontPx(ctx.font);
    const subW = text.sub ? ctx.measureText(text.sub).width : 0;
    // Under the app's top buttons, so the year is a little smaller than full-bleed.
    fitFont(ctx, (s) => f(400, s, ANTON), year, packActive() ? Math.min(220, 360 - L * 2 - subW - 10) : 220, isDevanagari(year) ? 64 : 84, packActive() ? 16 : 40);
    const yearSizePx = fontPx(ctx.font);
    const base = SAFE_TOP + Math.max(reachUp(yearSizePx, year), reachUp(subSizePx, text.sub || ''));
    paintText(ctx, year, L, base + (1 - hp) * 20, { t, start: 0 });
    ctx.fillStyle = accent;
    fitFont(ctx, (s) => f(400, s, SERIF, true), text.sub || '', 140, 36, 16);
    ctx.textAlign = 'right';
    paintText(ctx, text.sub || '', 360 - L, base, { t, start: 0.15 });
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;

    type Tile = { x: number; y: number; w: number; h: number; kind: 'photo' | 'stat'; i: number };
    const cw = (360 - L * 2 - G) / 2;
    const tiles: Tile[] = [
      // Below the year; the stats end above the app's reply bar and the last photos run on under it.
      { x: L, y: 192, w: cw, h: 188, kind: 'photo', i: 0 },
      { x: L + cw + G, y: 192, w: cw, h: 90, kind: 'stat', i: 1 },
      { x: L + cw + G, y: 290, w: cw, h: 90, kind: 'stat', i: 2 },
      { x: L, y: 388, w: cw, h: 104, kind: 'stat', i: 3 },
      { x: L + cw + G, y: 388, w: cw, h: 200, kind: 'photo', i: 1 },
      { x: L, y: 500, w: cw, h: 88, kind: 'photo', i: 2 },
    ];
    tiles.forEach((tl, k) => {
      const p = prog(t, 0.5 + k * 0.15, 0.6);
      if (p <= 0) return;
      ctx.save();
      ctx.globalAlpha = p;
      ctx.translate(0, (1 - p) * 18);
      if (tl.kind === 'photo') {
        const z = 1.05 + 0.05 * Math.sin(t * 0.5 + k);
        photoIn(ctx, photos[tl.i], () => rrect(ctx, tl.x, tl.y, tl.w, tl.h, 14), tl.x, tl.y, tl.w, tl.h, z);
      } else {
        const val = text['s' + tl.i] || '';
        const lab = text['l' + tl.i] || '';
        const hi = tl.i === 1;
        ctx.fillStyle = hi ? accent : '#1C1C1F';
        rrect(ctx, tl.x, tl.y, tl.w, tl.h, 14);
        ctx.fill();
        ctx.fillStyle = hi ? '#0B0B0C' : '#F5F5F5';
        const cp = prog(t, 0.7 + k * 0.15, 1.2);
        const shown = countUp(val, cp);
        fitFont(ctx, (s) => f(800, s, SANS), val, tl.w - 28, 38, 14);
        ctx.fillText(shown, tl.x + 14, tl.y + tl.h - 32);
        ctx.font = f(400, 9, MONO);
        ctx.fillStyle = hi ? 'rgba(11,11,12,0.7)' : '#A1A1A6';
        ctx.fillText(lab.toUpperCase(), tl.x + 14, tl.y + tl.h - 14);
      }
      ctx.restore();
    });

    // Footer
    const fp = prog(t, 1.6, 0.6);
    ctx.globalAlpha = fp;
    ctx.fillStyle = '#A1A1A6';
    ctx.font = f(400, 9, MONO);
    ctx.fillText('THANK YOU', L, 608);
    ctx.textAlign = 'right';
    ctx.fillText('→ NEXT', 360 - L, 608);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
    // A thin progress line, like a story bar.
    ctx.fillStyle = '#2A2A2E';
    ctx.fillRect(L, 618, 360 - L * 2, 2);
    ctx.fillStyle = accent;
    ctx.fillRect(L, 618, (360 - L * 2) * Math.min(1, t / 8), 2);
    grain(ctx, 0.08);
  },
};
