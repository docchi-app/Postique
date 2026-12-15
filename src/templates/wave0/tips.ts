/*
 * Tips carousel: a cover, 1–8 numbered tips, a last slide (3 to 10 slides; 5 to start with; wave 0, Creator).
 * Concept: a statement cover, numbered tips on sticky notes, and a last slide whose job is "save + follow".
 * Look: statement type with a handmade touch (sticky notes, tape, a highlighter swipe) on Pantone 2027 Aqua Splash,
 * or the creator's brand colour. Type: Unbounded 900 (statements, numerals) + Inter Tight (body): two faces.
 * Type scale: 11 / 16–18 sans · 32–40 Unbounded · 96 Unbounded numerals.
 * Photo-light: one photo, the creator's avatar, on the cover and the last slide. No text on photos.
 */
import { easeBack, grain, prog, rrect, tape } from '../../engine/draw';
import { defineSeq, hindiCopy } from '../../engine/seq';
import { hprog, isDevanagari } from '../../engine/text';
import type { Img, Slide, SlideArgs } from '../../engine/types';
import { DISPLAY, SANS, f } from '../fonts';
import { M, SH, SW, TAU, ascent, circlePhoto, counter, fitLines, onColour, paintLines, rise, shade, soften, softShadow } from './kit';

/** "@name" from what was typed: trimmed, a missing "@" added, nothing at all when blank. */
const tidyHandle = (v?: string) => {
  const h = (v ?? '').trim();
  return h === '' || h === '@' ? '' : h.startsWith('@') ? h : '@' + h;
};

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

/** Example copy: Hinglish (Latin script, the Text tab's "Hinglish" switch) and Hindi (Devanagari; kept for the QA sheets, the UI's Hindi mode is separate). English is the template's own field values. Tips come from the bank below. */
const copy = {
  hinglish: { handle: '', sub: 'maine sab ki hain, tumhe nahi karni', cta: 'save kar lo, baad mein kaam aayega', follow: 'har hafte ek tip, follow karo' },
  hindi: { handle: '', sub: 'मैंने सब की हैं, आपको नहीं करनी', cta: 'सेव कर लो, बाद में काम आएगा', follow: 'हर हफ़्ते एक टिप, फ़ॉलो करो' },
};

/** Words for a new tip, one entry per tip number (the first three are the template's own). The bank has an entry for every tip the post can hold. */
const bank = {
  en: [
    { h: 'no hook on slide 1', b: 'say the payoff first. nobody swipes for a mystery.' },
    { h: 'too much on one slide', b: 'one idea per slide. if it needs two, make it two.' },
    { h: 'ending with nothing', b: 'the last slide needs a job: a save, a share or a comment.' },
    { h: 'text too small', b: 'if you have to squint on a phone, it is too small.' },
    { h: 'no reason to swipe', b: 'end every slide on something that makes the next one worth it.' },
    { h: 'a busy background', b: 'busy photo, plain words. text on a photo never wins.' },
    { h: 'posting at random', b: 'pick one time and stick to it. people learn when you show up.' },
    { h: 'never asking', b: 'tell people what to do next: save, share or comment.' },
  ],
  hinglish: [
    { h: 'pehli slide pe hook nahi', b: 'point pehle bolo. mystery ke liye koi swipe nahi karta.' },
    { h: 'ek slide pe sab kuch', b: 'ek slide, ek idea. do hain toh do slides.' },
    { h: 'end pe kuch nahi', b: 'last slide ka kaam hai: save, share ya comment.' },
    { h: 'text bahut chhota', b: 'phone pe squint karna pade toh text chhota hai.' },
    { h: 'swipe ki wajah nahi', b: 'har slide aisi jagah khatam karo ki agli dekhni pade.' },
    { h: 'bhaari background', b: 'photo busy ho toh text simple rakho.' },
    { h: 'jab man kiya tab post', b: 'ek time pakdo. log seekh jaate hain tum kab aate ho.' },
    { h: 'kabhi kuch maangna nahi', b: 'batao aage kya karein: save, share ya comment.' },
  ],
  hindi: [
    { h: 'पहली स्लाइड पर हुक नहीं', b: 'बात पहले कहो। रहस्य के लिए कोई स्वाइप नहीं करता।' },
    { h: 'एक स्लाइड पर सब कुछ', b: 'एक स्लाइड, एक बात। दो हैं तो दो स्लाइड।' },
    { h: 'आख़िर में कुछ नहीं', b: 'आख़िरी स्लाइड का काम: सेव, शेयर या कमेंट।' },
    { h: 'टेक्स्ट बहुत छोटा', b: 'फ़ोन पर आँखें सिकोड़नी पड़ें तो टेक्स्ट छोटा है।' },
    { h: 'स्वाइप की कोई वजह नहीं', b: 'हर स्लाइड ऐसी जगह ख़त्म करो कि अगली देखनी पड़े।' },
    { h: 'भारी बैकग्राउंड', b: 'फ़ोटो भरी हो तो शब्द सीधे रखो।' },
    { h: 'जब मन किया तब पोस्ट', b: 'एक समय पकड़ो। लोग सीख जाते हैं कि आप कब आते हो।' },
    { h: 'कभी कुछ माँगा नहीं', b: 'बताओ आगे क्या करें: सेव, शेयर या कमेंट।' },
  ],
};

/** The colours every slide shares: brand colour ground, the ink that reads on it, the soft grey (firmed up if it would fade). */
function look(accent: string) {
  const bg = accent;
  const ink = onColour(bg, INK, CREAM);
  const soft = ink === INK ? soften(INK, bg, 0.62) : soften(CREAM, bg, 0.72);
  return { bg, ink, soft };
}

/** Small header labels follow the language of the cover statement: Devanagari there gives Hindi labels, anything else English. */
const small = (a: SlideArgs, label: string, i: number, soft: string) => {
  const { ctx, x } = a;
  ctx.fillStyle = soft;
  ctx.font = f(700, 11, SANS);
  ctx.textAlign = 'left';
  if (label) ctx.fillText(label, x + M, 40);
  ctx.textAlign = 'right';
  ctx.fillText(counter(i, a.n), x + SW - M, 40);
  ctx.textAlign = 'left';
};

/** ── 1. Cover: who, the statement (with a highlighter swipe on its first line), a swipe button. */
const cover: Slide = {
  fixed: [0],
  prints: 0,
  fields: [
    // The handle starts empty (a made-up "@yourname" on a saved post is worse than none). When blank, nothing is drawn for it.
    { key: 'handle', label: 'Your handle', labelHi: 'आपका हैंडल', value: '', placeholder: '@yourname', group: ['Cover', 'कवर'] },
    { key: 'title', label: 'Cover statement', labelHi: 'कवर की बात', value: '3 carousel mistakes to stop making' },
    { key: 'sub', label: 'Cover small line', labelHi: 'कवर की छोटी लाइन', value: "i made all of them, so you don't have to" },
  ],
  draw(a) {
    const { ctx, t, photos, text } = a;
    const { bg, ink, soft } = look(a.accent);
    const handle = tidyHandle(text.handle);
    avatar(ctx, photos[0], M + 16, 40, 16, ink);
    if (handle) {
      ctx.fillStyle = ink;
      ctx.font = f(800, 14, SANS);
      ctx.fillText(handle, M + 40, 45);
    }
    small(a, '', 1, soft);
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
  },
};

/** ── 2…. One tip per slide: a big numeral, then the tip on a sticky note. */
const ROT = [-0.026, 0.018, -0.014];
const tip: Slide = {
  slots: 0,
  prints: 0,
  fields: [
    { key: 'h', label: 'Tip', labelHi: 'टिप', value: '' },
    { key: 'b', label: 'Tip detail', labelHi: 'टिप डिटेल', value: '', multiline: true },
  ],
  draw(a) {
    const { ctx, t, text, x, k } = a;
    const { ink, soft } = look(a.accent);
    const hi = isDevanagari(a.all.title || '');
    small(a, hi ? `टिप ${k + 1} / ${a.bodies}` : `TIP ${k + 1} OF ${a.bodies}`, a.i + 1, soft);
    ctx.fillStyle = ink;
    ctx.font = f(900, 96, DISPLAY);
    rise(ctx, prog(t, 0.1, 0.5), 10, () => ctx.fillText(String(k + 1), x + M - 4, 152));
    const np = prog(t, 0.25, 0.6, easeBack);
    rise(ctx, np, 16, () =>
      note(ctx, x + M, 176, SW - M * 2, 248, ROT[k % ROT.length], () => {
        ctx.fillStyle = INK;
        const hl = fitLines(ctx, (s) => f(900, s, DISPLAY), text.h || '', SW - M * 4, 3, 32, 20, 1.12, `tips h${k + 1}`);
        const hAsc = ascent(ctx, hl.lines[0] ?? '');
        const bl = fitLines(ctx, (s) => f(500, s, SANS), text.b || '', SW - M * 4, 4, 18, 13, 1.4, `tips b${k + 1}`);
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
  },
};

/** ── Last slide: the job. Save this, follow me. */
const end: Slide = {
  fixed: [0],
  prints: 0,
  fields: [
    { key: 'cta', label: 'Last slide', labelHi: 'आख़िरी स्लाइड', value: 'save this for your next carousel', group: ['Last slide', 'आख़िरी स्लाइड'] },
    { key: 'follow', label: 'Follow line', labelHi: 'फ़ॉलो लाइन', value: 'follow for a tip every week' },
  ],
  draw(a) {
    const { ctx, t, photos, text, x: x5 } = a;
    const { bg, ink, soft } = look(a.accent);
    const handle = tidyHandle(a.all.handle);
    small(a, '', a.i + 1, soft);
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
  },
};

export const tipsTpl = defineSeq({
  id: 'w0-tips',
  name: 'Tips carousel',
  nameHi: 'टिप्स कैरोसेल',
  categories: ['carousel', 'shops'],
  // A light ground (any default colour) gets the dark watermark; a dark brand colour gets the white one.
  light: (accent) => onColour(accent, INK, CREAM) === INK,
  duration: 4,
  accents: ['#5CCFC6', '#FF9EC4', '#C6F432', '#D9DCE1'],
  seq: {
    head: [cover],
    body: [tip],
    tail: [end],
    min: 1,
    max: 8,
    def: 3,
    fixed: 1,
    fixedSamples: ['silhouette-window'],
    samplePool: [],
    unit: { en: ['Tip', 'Tips'], hi: ['टिप', 'टिप्स'] },
    badge: { en: '3–10 slides', hi: '3–10 स्लाइड' },
    counted: {
      title: { en: '{n} carousel {n|mistake|mistakes} to stop making', hinglish: 'yeh {n} carousel {n|galti|galtiyan} mat karna', hindi: 'कैरोसेल की {n} {n|गलती|गलतियाँ} जो मत करना' },
    },
    bank,
    copy,
    // The ground is one wash of colour across the whole strip, with a faint diagonal light so the colour field has depth.
    before(ctx, w, h, accent) {
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, w, h);
      const lg = ctx.createLinearGradient(0, 0, w, h);
      lg.addColorStop(0, 'rgba(255,255,255,0.16)');
      lg.addColorStop(0.5, 'rgba(255,255,255,0)');
      lg.addColorStop(1, 'rgba(0,0,0,0.08)');
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, w, h);
    },
    after: (ctx, w, h) => grain(ctx, 0.06, w, h),
  },
});

/** Example copy of the default post: Hinglish and Hindi (QA sheets; the editor's Hinglish switch reads `tipsTpl.copy`). */
export const tipsCopy = { hinglish: tipsTpl.copy!.hinglish!, hindi: hindiCopy(tipsTpl) };
