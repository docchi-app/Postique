/*
 * Year wrapped: 5 slides (wave 0 draft).
 * Concept: the year as an album you hold. A printed CD on the cover, then "most played", the tracklist, the vibe and
 * an outro that asks for a comment. Look: analog "hard copy" (CD, chrome) in Pinterest 2027 Royalberry (berry + violet)
 * with a Cyber Grime chrome slide for rhythm. Type: Anton (display) + Space Mono (labels, numbers): two faces.
 * Type scale: 10 / 14 mono · 32 Anton · 112–168 Anton display.
 * Text never sits on a photo, so dark, busy or odd-shaped photos cannot hide it.
 */
import { photoIn, prog, rrect, grain } from '../../engine/draw';
import { hprog, paintText } from '../../engine/text';
import type { Template } from '../../engine/types';
import { ANTON, MONO, f } from '../fonts';
import { M, SH, SW, TAU, ascent, counter, fit, fitLines, paintLines, rise, seeded } from './kit';

const N = 5;
const W = SW * N;
const BERRY = '#4A0A2A';
const VIOLET = '#1E0B36';
const CREAM = '#FFF1F4';
const INK = '#16070F';

/** A printed CD: the photo on the disc, a duochrome sheen, grooves, the clear hub and the hole. */
function disc(ctx: CanvasRenderingContext2D, img: Parameters<typeof photoIn>[1], cx: number, cy: number, r: number, spin: number, hole: string) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 12;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fillStyle = '#C9CCD3';
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(spin);
  photoIn(ctx, img, () => (ctx.beginPath(), ctx.arc(0, 0, r - 1.5, 0, TAU)), -r, -r, r * 2, r * 2);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 1.5, 0, TAU);
  ctx.clip();
  // Duochrome sheen (Pinterest "Pixiedusted"): a slow conic sweep of pink and cyan, screened over the print.
  if (typeof ctx.createConicGradient === 'function') {
    const g = ctx.createConicGradient(spin * 0.35 - 0.6, cx, cy);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.12, 'rgba(255,140,210,0.34)');
    g.addColorStop(0.22, 'rgba(255,255,255,0.05)');
    g.addColorStop(0.5, 'rgba(255,255,255,0)');
    g.addColorStop(0.62, 'rgba(120,235,255,0.30)');
    g.addColorStop(0.72, 'rgba(255,255,255,0.04)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = g;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.globalCompositeOperation = 'source-over';
  }
  // Grooves
  ctx.strokeStyle = 'rgba(255,255,255,0.07)';
  ctx.lineWidth = 0.6;
  for (let k = 0.42; k < 0.98; k += 0.06) {
    ctx.beginPath();
    ctx.arc(cx, cy, r * k, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();

  // Clear hub, inner ring, hole.
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.3, 0, TAU);
  ctx.fillStyle = 'rgba(236,238,243,0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.2, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.085, 0, TAU);
  ctx.fillStyle = hole;
  ctx.fill();
  // Rim
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 0.6, 0, TAU);
  ctx.stroke();
}

/** The flat ground of a slide with a soft glow, so big colour fields don't look dead. */
function ground(ctx: CanvasRenderingContext2D, x: number, col: string, glow: string, gx: number, gy: number) {
  ctx.fillStyle = col;
  ctx.fillRect(x, 0, SW, SH);
  const g = ctx.createRadialGradient(x + gx, gy, 0, x + gx, gy, 300);
  g.addColorStop(0, glow);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x, 0, SW, SH);
}

/** Header row on every slide: a label left, the counter right. Mono 10, at the 40 baseline. */
function header(ctx: CanvasRenderingContext2D, x: number, label: string, i: number, col: string) {
  ctx.fillStyle = col;
  ctx.font = f(700, 10, MONO);
  ctx.textAlign = 'left';
  ctx.fillText(label, x + M, 40);
  ctx.textAlign = 'right';
  ctx.fillText(counter(i, N), x + SW - M, 40);
  ctx.textAlign = 'left';
}

export const wrappedTpl: Template = {
  id: 'w0-wrapped',
  name: 'Year wrapped: 5 slides',
  nameHi: 'साल का रैप: 5 स्लाइड',
  format: 'carousel',
  pages: N,
  categories: ['carousel', 'recap'],
  slots: 4,
  duration: 4,
  accents: ['#FF5FA2', '#D7FF3D', '#7FE7E0', '#FFB547'],
  samples: ['friends-sunset-backs', 'kulhad-chai', 'goa-beach-wide', 'himachal-road'],
  fields: [
    { key: 'year', label: 'Year', labelHi: 'साल', value: '2026' },
    { key: 'title', label: 'Cover line', labelHi: 'कवर लाइन', value: 'my year, wrapped' },
    { key: 'stat', label: 'Big number', labelHi: 'बड़ा नंबर', value: '1,284' },
    { key: 'statLabel', label: 'What it counts', labelHi: 'किसकी गिनती', value: 'photos taken' },
    { key: 't1', label: 'Top 1', labelHi: 'टॉप 1', value: 'goa with the gang' },
    { key: 'm1', label: 'Top 1 month', labelHi: 'टॉप 1 महीना', value: 'MAR' },
    { key: 't2', label: 'Top 2', labelHi: 'टॉप 2', value: 'chai at 2am' },
    { key: 'm2', label: 'Top 2 month', labelHi: 'टॉप 2 महीना', value: 'JUN' },
    { key: 't3', label: 'Top 3', labelHi: 'टॉप 3', value: 'learnt to drive' },
    { key: 'm3', label: 'Top 3 month', labelHi: 'टॉप 3 महीना', value: 'OCT' },
    { key: 'word', label: 'Word of the year', labelHi: 'साल का शब्द', value: 'growth' },
    { key: 'vibe', label: 'Vibe line', labelHi: 'वाइब लाइन', value: 'a little cooked, mostly blessed' },
    { key: 'outro', label: 'Last slide', labelHi: 'आख़िरी स्लाइड', value: 'see you in 2027' },
    { key: 'ask', label: 'Ask', labelHi: 'सवाल', value: 'your 2026 in one word?' },
  ],
  draw({ ctx, t, photos, text, accent }) {
    // The disc turns slowly in a video and is upright in the still (STILL_TIME 3.2), so faces on it read.
    const spin = (t - 3.2) * 0.35;

    // ── 1. Cover: cover line, the disc, the year. Works alone in the feed.
    ground(ctx, 0, BERRY, 'rgba(255,95,162,0.22)', 180, 230);
    header(ctx, 0, 'YEAR RECAP', 1, 'rgba(255,241,244,0.7)');
    const hp = hprog(prog(t, 0, 0.6));
    ctx.fillStyle = CREAM;
    const tl = fitLines(ctx, (s) => f(400, s, ANTON), text.title || '', SW - M * 2, 2, 32, 24, 1.1, 'wrapped title');
    const tTop = 64;
    const tBase = tTop + ascent(ctx, tl.lines[0] ?? '');
    rise(ctx, hp, 8, () => paintLines(ctx, tl, M, tBase, { t, start: 0 }));
    const titleBottom = tBase + (tl.lines.length - 1) * tl.lead + 8;
    // The disc fills what the title leaves, and overlaps the year a little.
    const discBottom = 320;
    const r = Math.max(80, Math.min(112, (discBottom - titleBottom - 16) / 2));
    const dp = prog(t, 0.15, 0.9);
    rise(ctx, dp, 16, () => disc(ctx, photos[0], SW / 2, discBottom - r, r, spin, BERRY));
    ctx.fillStyle = accent;
    fit(ctx, (s) => f(400, s, ANTON), text.year || '', SW - M * 2, 152, 96, 'wrapped year');
    ctx.textAlign = 'center';
    rise(ctx, hprog(prog(t, 0.35, 0.7)), 12, () => paintText(ctx, text.year || '', SW / 2, SH - M, { t, start: 0.35 }));
    ctx.textAlign = 'left';

    // ── 2. Most played: the big number, what it counts, one photo.
    const x2 = SW;
    ground(ctx, x2, VIOLET, 'rgba(127,231,224,0.14)', 300, 80);
    header(ctx, x2, 'MOST PLAYED', 2, 'rgba(255,241,244,0.7)');
    ctx.fillStyle = accent;
    fit(ctx, (s) => f(400, s, ANTON), text.stat || '', SW - M * 2, 120, 64, 'wrapped stat');
    rise(ctx, hprog(prog(t, 0.2, 0.7)), 10, () => paintText(ctx, text.stat || '', x2 + M, 168, { t, start: 0.2 }));
    ctx.fillStyle = CREAM;
    fit(ctx, (s) => f(400, s, ANTON), text.statLabel || '', SW - M * 2, 32, 22, 'wrapped statLabel');
    paintText(ctx, text.statLabel || '', x2 + M, 208, { t, start: 0.4 });
    const pp = prog(t, 0.3, 0.8);
    rise(ctx, pp, 12, () => photoIn(ctx, photos[1], () => rrect(ctx, x2 + M, 240, SW - M * 2, 184, 8), x2 + M, 240, SW - M * 2, 184, 1.02));

    // ── 3. Tracklist: the top 3 moments with their month. Chrome slide for rhythm.
    const x3 = SW * 2;
    const cg = ctx.createLinearGradient(x3, 0, x3 + SW, SH);
    cg.addColorStop(0, '#F1F2F5');
    cg.addColorStop(0.45, '#C9CCD3');
    cg.addColorStop(0.55, '#E4E6EA');
    cg.addColorStop(1, '#A9ADB6');
    ctx.fillStyle = cg;
    ctx.fillRect(x3, 0, SW, SH);
    header(ctx, x3, 'TRACKLIST', 3, 'rgba(22,7,15,0.7)');
    for (let k = 0; k < 3; k++) {
      const y = 104 + k * 56;
      const p = prog(t, 0.2 + k * 0.15, 0.6);
      rise(ctx, p, 8, () => {
        if (k === 0) {
          ctx.fillStyle = accent;
          rrect(ctx, x3 + M - 8, y - 32, SW - M * 2 + 16, 48, 8);
          ctx.fill();
        }
        ctx.fillStyle = INK;
        ctx.font = f(700, 14, MONO);
        ctx.fillText(String(k + 1).padStart(2, '0'), x3 + M, y);
        fit(ctx, (s) => f(400, s, ANTON), text['t' + (k + 1)] || '', 216, 28, 20, `wrapped t${k + 1}`);
        paintText(ctx, text['t' + (k + 1)] || '', x3 + 64, y, { t, start: 0.2 + k * 0.15, keep: k === 0 });
        ctx.font = f(700, 10, MONO);
        ctx.textAlign = 'right';
        ctx.fillText(text['m' + (k + 1)] || '', x3 + SW - M, y);
        ctx.textAlign = 'left';
        if (k > 0) {
          ctx.fillStyle = 'rgba(22,7,15,0.18)';
          ctx.fillRect(x3 + M, y + 16, SW - M * 2, 1);
        }
      });
    }
    rise(ctx, prog(t, 0.6, 0.8), 12, () => photoIn(ctx, photos[2], () => rrect(ctx, x3 + M, 256, SW - M * 2, 168, 8), x3 + M, 256, SW - M * 2, 168, 1.02));

    // ── 4. The vibe: one photo, then the word of the year.
    const x4 = SW * 3;
    ground(ctx, x4, BERRY, 'rgba(255,181,71,0.16)', 60, 420);
    header(ctx, x4, 'THE VIBE', 4, 'rgba(255,241,244,0.7)');
    rise(ctx, prog(t, 0.1, 0.8), 12, () => photoIn(ctx, photos[3], () => rrect(ctx, x4 + M, 64, SW - M * 2, 200, 8), x4 + M, 64, SW - M * 2, 200, 1.02));
    ctx.fillStyle = accent;
    fit(ctx, (s) => f(400, s, ANTON), text.word || '', SW - M * 2, 104, 56, 'wrapped word');
    // Hindi matras hang below the baseline: lift the word so its lowest mark clears the line under it.
    const wDesc = ctx.measureText(text.word || 'x').actualBoundingBoxDescent || 0;
    const wBase = Math.min(368, 384 - wDesc);
    rise(ctx, hprog(prog(t, 0.4, 0.7)), 10, () => paintText(ctx, text.word || '', x4 + M, wBase, { t, start: 0.4 }));
    ctx.fillStyle = CREAM;
    const vl = fitLines(ctx, (s) => f(700, s, MONO), text.vibe || '', SW - M * 2, 2, 14, 11, 1.45, 'wrapped vibe');
    paintLines(ctx, vl, x4 + M, 408, { t, start: 0.6 });

    // ── 5. Outro: sign-off, the disc again, and a job (a comment).
    const x5 = SW * 4;
    ground(ctx, x5, VIOLET, 'rgba(255,95,162,0.18)', 280, 300);
    header(ctx, x5, 'OUTRO', 5, 'rgba(255,241,244,0.7)');
    ctx.fillStyle = CREAM;
    const ol = fitLines(ctx, (s) => f(400, s, ANTON), text.outro || '', SW - M * 2, 3, 64, 40, 1.0, 'wrapped outro');
    const oBase = 72 + ascent(ctx, ol.lines[0] ?? '');
    rise(ctx, hprog(prog(t, 0.1, 0.7)), 10, () => paintLines(ctx, ol, x5 + M, oBase, { t, start: 0.1 }));
    ctx.font = f(400, ol.size, ANTON);
    const oLast = ol.lines[ol.lines.length - 1] ?? '';
    const oBottom = oBase + (ol.lines.length - 1) * ol.lead + (ctx.measureText(oLast).actualBoundingBoxDescent || 0);
    // The ask, in an accent pill: what the last slide is for.
    const ask = text.ask || '';
    const al = fitLines(ctx, (s) => f(700, s, MONO), ask, SW - M * 2 - 32, 2, 14, 11, 1.4, 'wrapped ask');
    const aw = Math.max(...al.lines.map((l) => ctx.measureText(l).width)) + 32;
    const ah = 24 + al.lead * al.lines.length;
    // The disc takes the room between the sign-off and the pill (smaller when the sign-off runs to 3 lines).
    const dr = Math.max(40, Math.min(72, (SH - M - ah - 16 - (oBottom + 16)) / 2));
    rise(ctx, prog(t, 0.3, 0.9), 12, () => disc(ctx, photos[0], x5 + SW - M - dr, oBottom + 16 + dr, dr, spin * 1.3, VIOLET));
    rise(ctx, prog(t, 0.5, 0.6), 8, () => {
      ctx.fillStyle = accent;
      rrect(ctx, x5 + M, SH - M - ah, aw, ah, ah / 2 > 24 ? 16 : ah / 2);
      ctx.fill();
      ctx.fillStyle = INK;
      paintLines(ctx, al, x5 + M + 16, SH - M - ah + 12 + al.lead * 0.78, { keep: true });
    });

    grain(ctx, 0.08, W, SH);
    // Paper-white specks, like a print under a lamp.
    const rnd = seeded(26);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (let k = 0; k < 120; k++) ctx.fillRect(rnd() * W, rnd() * SH, 1, 1);
  },
};

/** Example copy for the owner's review (not wired into the editor yet). */
export const wrappedCopy = {
  hinglish: {
    year: '2026',
    title: '2026: thoda cooked, thoda blessed',
    stat: '1,284',
    statLabel: 'photos li, post 12',
    t1: 'goa wala trip',
    m1: 'MAR',
    t2: 'raat 2 baje chai',
    m2: 'JUN',
    t3: 'finally gaadi seekhi',
    m3: 'OCT',
    word: 'sukoon',
    vibe: 'is saal ka wrap, bina filter ke',
    outro: 'next year: same energy, better plans',
    ask: '2026 ek word mein? comment karo',
  },
  hindi: {
    year: '2026',
    title: 'मेरा साल, एक नज़र में',
    stat: '1,284',
    statLabel: 'फ़ोटो खींचीं',
    t1: 'दोस्तों के साथ गोवा',
    m1: 'मार्च',
    t2: 'रात 2 बजे की चाय',
    m2: 'जून',
    t3: 'गाड़ी चलाना सीखा',
    m3: 'अक्टूबर',
    word: 'सुकून',
    vibe: 'थोड़ा थका, बहुत ख़ुश',
    outro: '2027 में मिलते हैं',
    ask: 'अपना 2026 एक शब्द में बताओ',
  },
};
