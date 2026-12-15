/*
 * Tips carousel: 5 slides (wave 0 draft, Creator).
 * Concept: a statement cover, three numbered tips on sticky notes, and a last slide whose job is "save + follow".
 * Look: statement type with a handmade touch (sticky notes, tape, a highlighter swipe) on Pantone 2027 Aqua Splash,
 * or the creator's brand colour. Type: Unbounded 900 (statements, numerals) + Inter Tight (body): two faces.
 * Type scale: 11 / 16–18 sans · 32–40 Unbounded · 96 Unbounded numerals.
 * Photo-light: one photo, the creator's avatar, on the cover and the last slide. No text on photos.
 */
import { easeBack, grain, prog, rrect, tape } from '../../engine/draw';
import { hprog, isDevanagari } from '../../engine/text';
import type { Img, Template } from '../../engine/types';
import { DISPLAY, SANS, f } from '../fonts';
import { M, SH, SW, TAU, ascent, circlePhoto, counter, fitLines, onColour, onScreen, paintLines, rise, shade, soften, softShadow } from './kit';

/** "@name" from what was typed: trimmed, a missing "@" added, nothing at all when blank. */
const tidyHandle = (v?: string) => {
  const h = (v ?? '').trim();
  return h === '' || h === '@' ? '' : h.startsWith('@') ? h : '@' + h;
};

const N = 5;
const W = SW * N;
const NOTE = '#FFF3B8';
const INK = '#0B1A1A';
const CREAM = '#FFFBEF';

function avatar(ctx: CanvasRenderingContext2D, img: Img | undefined, cx: number, cy: number, r: number, ring: string) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r + 2, 0, TAU);
  ctx.fillStyle = ring;
  ctx.fill();
  circlePhoto(ctx, img, cx, cy, r);
  ctx.restore();
}

/** A sticky note with a soft lifted shadow and a strip of clear tape, rotated about its centre. */
function note(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, rot: number, inner: () => void) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(rot);
  ctx.translate(-w / 2, -h / 2);
  softShadow(ctx, 'rect', 0, 0, w, h, 0, 18, 8, 'rgba(0,30,30,0.28)');
  ctx.fillStyle = NOTE;
  ctx.fillRect(0, 0, w, h);
  // The bottom edge curls a little: a darker band fading up.
  const g = ctx.createLinearGradient(0, h - 24, 0, h);
  g.addColorStop(0, 'rgba(120,90,0,0)');
  g.addColorStop(1, 'rgba(120,90,0,0.10)');
  ctx.fillStyle = g;
  ctx.fillRect(0, h - 24, w, 24);
  inner();
  tape(ctx, w / 2, 0, 72, -0.04, 'rgba(255,255,255,0.55)');
  ctx.restore();
}

/** Example copy: Hinglish (Latin script, the Text tab's "Hinglish" switch) and Hindi (Devanagari; kept for the QA sheets, the UI's Hindi mode is separate). English is the template's own field values. */
export const tipsCopy = {
  hinglish: {
    handle: '',
    title: 'yeh 3 carousel galtiyan mat karna',
    sub: 'maine sab ki hain, tumhe nahi karni',
    h1: 'pehli slide pe hook nahi',
    b1: 'point pehle bolo. mystery ke liye koi swipe nahi karta.',
    h2: 'ek slide pe sab kuch',
    b2: 'ek slide, ek idea. do hain toh do slides.',
    h3: 'end pe kuch nahi',
    b3: 'last slide ka kaam hai: save, share ya comment.',
    cta: 'save kar lo, baad mein kaam aayega',
    follow: 'har hafte ek tip, follow karo',
  },
  hindi: {
    handle: '',
    title: 'कैरोसेल की 3 गलतियाँ जो मत करना',
    sub: 'मैंने सब की हैं, आपको नहीं करनी',
    h1: 'पहली स्लाइड पर हुक नहीं',
    b1: 'बात पहले कहो। रहस्य के लिए कोई स्वाइप नहीं करता।',
    h2: 'एक स्लाइड पर सब कुछ',
    b2: 'एक स्लाइड, एक बात। दो हैं तो दो स्लाइड।',
    h3: 'आख़िर में कुछ नहीं',
    b3: 'आख़िरी स्लाइड का काम: सेव, शेयर या कमेंट।',
    cta: 'सेव कर लो, बाद में काम आएगा',
    follow: 'हर हफ़्ते एक टिप, फ़ॉलो करो',
  },
};

export const tipsTpl: Template = {
  id: 'w0-tips',
  name: 'Tips carousel: 5 slides',
  nameHi: 'टिप्स कैरोसेल: 5 स्लाइड',
  format: 'carousel',
  pages: N,
  categories: ['carousel', 'shops'],
  // A light ground (any default colour) gets the dark watermark; a dark brand colour gets the white one.
  light: (accent) => onColour(accent, INK, CREAM) === INK,
  slots: 1,
  duration: 4,
  accents: ['#5CCFC6', '#FF9EC4', '#C6F432', '#D9DCE1'],
  samples: ['silhouette-window'],
  fields: [
    // The handle starts empty (a made-up "@yourname" on a saved post is worse than none). When blank, nothing is drawn for it.
    { key: 'handle', label: 'Your handle', labelHi: 'आपका हैंडल', value: '', placeholder: '@yourname', group: ['Cover', 'कवर'] },
    { key: 'title', label: 'Cover statement', labelHi: 'कवर की बात', value: '3 carousel mistakes to stop making' },
    { key: 'sub', label: 'Cover small line', labelHi: 'कवर की छोटी लाइन', value: "i made all of them, so you don't have to" },
    { key: 'h1', label: 'Tip 1', labelHi: 'टिप 1', value: 'no hook on slide 1', group: ['Tip 1', 'टिप 1'] },
    { key: 'b1', label: 'Tip 1 detail', labelHi: 'टिप 1 डिटेल', value: 'say the payoff first. nobody swipes for a mystery.', multiline: true },
    { key: 'h2', label: 'Tip 2', labelHi: 'टिप 2', value: 'too much on one slide', group: ['Tip 2', 'टिप 2'] },
    { key: 'b2', label: 'Tip 2 detail', labelHi: 'टिप 2 डिटेल', value: 'one idea per slide. if it needs two, make it two.', multiline: true },
    { key: 'h3', label: 'Tip 3', labelHi: 'टिप 3', value: 'ending with nothing', group: ['Tip 3', 'टिप 3'] },
    { key: 'b3', label: 'Tip 3 detail', labelHi: 'टिप 3 डिटेल', value: 'the last slide needs a job: a save, a share or a comment.', multiline: true },
    { key: 'cta', label: 'Last slide', labelHi: 'आख़िरी स्लाइड', value: 'save this for your next carousel', group: ['Last slide', 'आख़िरी स्लाइड'] },
    { key: 'follow', label: 'Follow line', labelHi: 'फ़ॉलो लाइन', value: 'follow for a tip every week' },
  ],
  copy: { hinglish: tipsCopy.hinglish },
  draw({ ctx, t, photos, text, accent }) {
    // Brand colour ground; the ink is whichever of dark and cream reads better on it, and the soft grey is firmed up if it would fade.
    const bg = accent;
    const ink = onColour(bg, INK, CREAM);
    const soft = ink === INK ? soften(INK, bg, 0.62) : soften(CREAM, bg, 0.72);
    const handle = tidyHandle(text.handle);
    // Small labels follow the language of the cover statement: Devanagari there gives Hindi labels, anything else English.
    const hi = isDevanagari(text.title || '');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, SH);
    // A faint diagonal light, so the colour field has depth.
    const lg = ctx.createLinearGradient(0, 0, W, SH);
    lg.addColorStop(0, 'rgba(255,255,255,0.16)');
    lg.addColorStop(0.5, 'rgba(255,255,255,0)');
    lg.addColorStop(1, 'rgba(0,0,0,0.08)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, W, SH);

    const head = (x: number, label: string, i: number) => {
      ctx.fillStyle = soft;
      ctx.font = f(700, 11, SANS);
      ctx.textAlign = 'left';
      if (label) ctx.fillText(label, x + M, 40);
      ctx.textAlign = 'right';
      ctx.fillText(counter(i, N), x + SW - M, 40);
      ctx.textAlign = 'left';
    };

    // ── 1. Cover: who, the statement (with a highlighter swipe on its first line), a swipe button.
    if (onScreen(ctx, 0)) {
      avatar(ctx, photos[0], M + 16, 40, 16, ink);
      if (handle) {
        ctx.fillStyle = ink;
        ctx.font = f(800, 14, SANS);
        ctx.fillText(handle, M + 40, 45);
      }
      head(0, '', 1);
      const tl = fitLines(ctx, (s) => f(900, s, DISPLAY), text.title || '', SW - M * 2, 5, 40, 28, 1.12, 'tips title');
      const tBase = 112 + ascent(ctx, tl.lines[0] ?? '');
      const hp = hprog(prog(t, 0.1, 0.6));
      // Highlighter swipe behind the first line.
      const swipe = prog(t, 0.5, 0.5);
      if (swipe > 0 && tl.lines[0]) {
        const lw = ctx.measureText(tl.lines[0]).width;
        ctx.save();
        ctx.fillStyle = NOTE;
        ctx.globalAlpha = 0.95;
        ctx.beginPath();
        // Latin: a bar over the x-height. Devanagari hangs its marks above the line and sits lower, so the bar is sized from the
        // glyphs actually drawn (top of the tallest mark to just under the baseline) and covers the whole word, matras and all.
        const dv = isDevanagari(tl.lines[0]);
        const top = dv ? tBase - ascent(ctx, tl.lines[0]) - tl.size * 0.08 : tBase - tl.size * 0.42 - tl.size * 0.2;
        const bot = dv ? tBase + tl.size * 0.14 : tBase - tl.size * 0.42 + tl.size * 0.5;
        ctx.moveTo(M - 6, top);
        ctx.lineTo(M - 6 + (lw + 14) * swipe, top - tl.size * 0.06);
        ctx.lineTo(M - 6 + (lw + 14) * swipe, bot);
        ctx.lineTo(M - 6, bot + tl.size * 0.06);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      // The first line sits on the highlighter, so it is always dark ink; the rest sit on the colour.
      ctx.font = f(900, tl.size, DISPLAY);
      rise(ctx, hp, 8, () => {
        ctx.fillStyle = INK;
        paintLines(ctx, { ...tl, lines: tl.lines.slice(0, 1) }, M, tBase, { t, start: 0.1, keep: true });
        ctx.fillStyle = ink;
        paintLines(ctx, { ...tl, lines: tl.lines.slice(1) }, M, tBase + tl.lead, { t, start: 0.1, keep: true });
      });
      const tEnd = tBase + (tl.lines.length - 1) * tl.lead;
      ctx.fillStyle = soft;
      const sl = fitLines(ctx, (s) => f(500, s, SANS), text.sub || '', SW - M * 2 - 64, 2, 16, 13, 1.4, 'tips sub');
      rise(ctx, prog(t, 0.6, 0.5), 6, () => paintLines(ctx, sl, M, tEnd + 40, { t, start: 0.6 }));
      // Swipe button
      const bp = prog(t, 0.9, 0.5, easeBack);
      if (bp > 0) {
        ctx.save();
        ctx.translate(SW - M - 24, SH - M - 24);
        ctx.scale(bp, bp);
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = bg;
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(-9, 0);
        ctx.lineTo(9, 0);
        ctx.moveTo(2, -7);
        ctx.lineTo(9, 0);
        ctx.lineTo(2, 7);
        ctx.stroke();
        ctx.restore();
      }

    }

    // ── 2–4. One tip per slide: a big numeral, then the tip on a sticky note.
    const ROT = [-0.026, 0.018, -0.014];
    for (let k = 0; k < 3; k++) {
      if (!onScreen(ctx, k + 1)) continue;
      const x = SW * (k + 1);
      head(x, hi ? `टिप ${k + 1} / 3` : `TIP ${k + 1} OF 3`, k + 2);
      ctx.fillStyle = ink;
      ctx.font = f(900, 96, DISPLAY);
      rise(ctx, prog(t, 0.1, 0.5), 10, () => ctx.fillText(String(k + 1), x + M - 4, 152));
      const np = prog(t, 0.25, 0.6, easeBack);
      rise(ctx, np, 16, () =>
        note(ctx, x + M, 176, SW - M * 2, 248, ROT[k], () => {
          ctx.fillStyle = INK;
          const hl = fitLines(ctx, (s) => f(900, s, DISPLAY), text['h' + (k + 1)] || '', SW - M * 4, 3, 32, 20, 1.12, `tips h${k + 1}`);
          const hAsc = ascent(ctx, hl.lines[0] ?? '');
          const bl = fitLines(ctx, (s) => f(500, s, SANS), text['b' + (k + 1)] || '', SW - M * 4, 4, 18, 13, 1.4, `tips b${k + 1}`);
          // Headline + detail sit a little above the middle of the note, so short tips don't leave an empty bottom.
          const block = hAsc + (hl.lines.length - 1) * hl.lead + 40 + (bl.lines.length - 1) * bl.lead + bl.size * 0.3;
          const hb = Math.max(32, Math.round((248 - block) * 0.42)) + hAsc;
          ctx.font = f(900, hl.size, DISPLAY);
          paintLines(ctx, hl, M, hb, { keep: true });
          const he = hb + (hl.lines.length - 1) * hl.lead;
          ctx.fillStyle = 'rgba(11,26,26,0.78)';
          ctx.font = f(500, bl.size, SANS);
          paintLines(ctx, bl, M, he + 40, { keep: true });
        }),
      );
    }

    // ── 5. The job: save this, follow me.
    if (onScreen(ctx, 4)) {
      const x5 = SW * 4;
      head(x5, '', 5);
      // Bookmark icon (the save button people know), in note yellow with an ink line.
      const ip = prog(t, 0.1, 0.6, easeBack);
      if (ip > 0) {
        ctx.save();
        ctx.translate(x5 + M + 28, 112);
        ctx.scale(ip, ip);
        ctx.rotate(-0.08);
        ctx.beginPath();
        ctx.moveTo(-24, -36);
        ctx.lineTo(24, -36);
        ctx.lineTo(24, 36);
        ctx.lineTo(0, 18);
        ctx.lineTo(-24, 36);
        ctx.closePath();
        ctx.fillStyle = NOTE;
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = ink;
      const cl = fitLines(ctx, (s) => f(900, s, DISPLAY), text.cta || '', SW - M * 2, 3, 36, 24, 1.12, 'tips cta');
      const cBase = 184 + ascent(ctx, cl.lines[0] ?? '');
      rise(ctx, hprog(prog(t, 0.3, 0.6)), 8, () => paintLines(ctx, cl, x5 + M, cBase, { t, start: 0.3, keep: true }));
      // Follow card
      const fp = prog(t, 0.6, 0.6);
      rise(ctx, fp, 10, () => {
        const cy = SH - M - 80;
        softShadow(ctx, 'rrect', x5 + M, cy, SW - M * 2, 80, 16, 12, 4, 'rgba(0,30,30,0.18)');
        ctx.fillStyle = CREAM;
        rrect(ctx, x5 + M, cy, SW - M * 2, 80, 16);
        ctx.fill();
        avatar(ctx, photos[0], x5 + M + 40, cy + 40, 24, shade(bg, -0.2));
        if (handle) {
          ctx.fillStyle = INK;
          const hw = fitLines(ctx, (s) => f(800, s, SANS), handle, SW - M * 2 - 96, 1, 16, 12, 1, 'tips handle');
          paintLines(ctx, hw, x5 + M + 80, cy + 36, { keep: true });
          ctx.fillStyle = 'rgba(11,26,26,0.7)';
          const fw = fitLines(ctx, (s) => f(500, s, SANS), text.follow || '', SW - M * 2 - 96, 1, 14, 11, 1, 'tips follow');
          paintLines(ctx, fw, x5 + M + 80, cy + 56, { keep: true });
        } else {
          // No handle: the follow line stands alone, a step bolder, centred on the avatar.
          ctx.fillStyle = INK;
          const fw = fitLines(ctx, (s) => f(700, s, SANS), text.follow || '', SW - M * 2 - 96, 1, 16, 12, 1, 'tips follow');
          paintLines(ctx, fw, x5 + M + 80, cy + 40 + ascent(ctx, fw.lines[0] ?? '') / 2, { keep: true });
        }
      });
    }

    grain(ctx, 0.06, W, SH);
  },
};
