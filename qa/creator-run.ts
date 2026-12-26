/*
 * Page side of qa/creator-check.mjs: draws EVERY option combination of every Creator job (frame × size × colour [tint, mid, deep, Bold] × 3 fake kits × format),
 * plus the long names, with markLog on, and runs the rules (creator-rules.ts) over what the templates logged. Nothing is saved or screenshotted.
 */
import { TEMPLATES } from '../src/templates';
import { JOBS } from '../src/creator/jobs';
import { JOB_IDS, markLog, type CreatorState, type Fmt, type JobId, type Look, type Swatch } from '../src/creator/contract';
import { kitStore } from '../src/creator/kitStore';
import { creatorDraw } from '../src/creator/live';
import { loadCreatorFonts } from '../src/creator/fonts';
import { renderFrame, inputPages, STILL_TIME, type RenderInput } from '../src/engine/render';
import { designSize } from '../src/engine/types';
import { defaultSeq, seqPages } from '../src/engine/seq';
import type { Img, Template } from '../src/engine/types';
import { FAKE_KITS, LONG_NAME } from './creator-kits';
import { checkMarks, type Verdict } from './creator-rules';

type Kit = (typeof FAKE_KITS)['k1'];
const SWATCHES: (Swatch | 'bold')[] = ['tint', 'mid', 'deep', 'bold'];

/** A synthetic photo: a plain, lit scene (layout checks do not need real pixels). `ow` is the size of the "original" (≥ 1600 = sharp). */
function photo(i: number, ow: number): Img {
  const c = document.createElement('canvas');
  c.width = 1200;
  c.height = 1500;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 1200, 1500);
  grad.addColorStop(0, ['#d9b48a', '#b98a64', '#c9a58a'][i % 3]);
  grad.addColorStop(1, '#6b4a33');
  g.fillStyle = grad;
  g.fillRect(0, 0, 1200, 1500);
  g.fillStyle = '#f1e4cf';
  g.beginPath();
  g.ellipse(600, 800, 420, 330, 0, 0, 7);
  g.fill();
  return { el: c, w: c.width, h: c.height, info: { ow, oh: Math.round(ow * 1.25), state: 'done', refine: 'none', kind: 'none', faces: [], focus: { x: 0.5, y: 0.55 } } };
}

const made = new Map<string, Img>();
/** The same photo is made once: the app keeps its shrunk copies with the photo, and shrinking the same picture again for every post was nearly all of this check's time. */
const keptPhoto = (i: number, ow: number): Img => {
  const k = `${i}|${ow}`;
  if (!made.has(k)) made.set(k, photo(i, ow));
  return made.get(k)!;
};

const canvas = document.createElement('canvas');

function check(tpl: Template, job: JobId, fmt: Fmt, kit: Kit, look: Look, name?: string, label?: string): Verdict {
  const state: CreatorState = { job, fmt, look };
  const raw = Array.from({ length: Math.max(1, tpl.slots) }, (_, i) => keptPhoto(i, kit.photoOw));
  const text = { ...Object.fromEntries(tpl.fields.map((f) => [f.key, f.value])), ...JOBS[job].sample(kit) };
  if (name) for (const k of JOBS[job].nameKeys) text[k] = name;
  if (label) text.label = label;
  const pages = tpl.seq ? seqPages(tpl.seq, defaultSeq(tpl.seq)) : tpl.format === 'carousel' ? inputPages({ template: tpl }) : 1; // a doc template is a seq: its own page count (S2)
  const { w, h } = designSize(tpl, undefined, tpl.seq ? pages : undefined);
  canvas.width = Math.round(w * 0.3);
  canvas.height = Math.round(h * 0.3);
  const input: RenderInput = { template: tpl, photos: raw, text, accent: tpl.accents[0], watermark: true, creator: creatorDraw({ creator: state, raw }) };
  markLog.marks.length = 0;
  markLog.on = true;
  try {
    renderFrame(canvas, input, STILL_TIME);
  } finally {
    markLog.on = false;
  }
  return checkMarks(markLog.marks.slice(), fmt, pages);
}

export async function run() {
  await loadCreatorFonts();
  await document.fonts.ready;
  const t0 = performance.now();
  const res: Record<string, { combos: number; pass: number; minPx: number; long: number; longPass: number; texts: number }> = {};
  const fails: { where: string; fails: string[] }[] = [];
  for (const job of JOB_IDS) {
    const J = JOBS[job];
    const r = (res[job] = { combos: 0, pass: 0, minPx: 999, long: 0, longPass: 0, texts: 0 });
    for (const [kid, kit] of Object.entries(FAKE_KITS)) {
      await kitStore.put(kit);
      for (const fmt of J.formats) {
        const tpl = TEMPLATES.find((t) => t.id === J.templateOf[fmt])!;
        for (const frame of J.options.frames)
          for (const size of J.options.sizes)
            for (const sw of SWATCHES) {
              const look: Look = { style: sw === 'bold' ? 'bold' : 'elegant', size, frame, swatch: sw === 'bold' ? 'tint' : sw };
              const v = check(tpl, job, fmt, kit, look);
              r.combos++;
              r.texts += v.texts;
              r.minPx = Math.min(r.minPx, v.minPx || 999);
              if (v.pass) r.pass++;
              else fails.push({ where: `${job} ${fmt} ${kid} ${frame} ${size} ${sw}`, fails: v.fails });
            }
        // Long names in every name slot, at the kit's default Look and at size L.
        for (const size of ['M', 'L'] as const) {
          const look: Look = { ...J.defaults(kit), size };
          const v = check(tpl, job, fmt, kit, look, kit.lang === 'hi' ? LONG_NAME.hi : LONG_NAME.en);
          r.long++;
          if (v.pass) r.longPass++;
          else fails.push({ where: `LONG NAME ${job} ${fmt} ${kid} ${size}`, fails: v.fails });
        }
      }
    }
  }
  // A long SHOP name (35 EN / 41 HI) in the wordmark, next to the signature mark and the right-hand label ("NEW IN · DECEMBER"): nothing runs over anything (Design DA m3).
  for (const [kid, kit] of Object.entries(FAKE_KITS)) {
    const long = { ...kit, name: kit.lang === 'hi' ? LONG_NAME.hi : LONG_NAME.en };
    await kitStore.put(long);
    for (const job of JOB_IDS) {
      const J = JOBS[job];
      const r = res[job];
      for (const fmt of J.formats) {
        const tpl = TEMPLATES.find((t) => t.id === J.templateOf[fmt])!;
        for (const size of ['M', 'L'] as const) {
          const v = check(tpl, job, fmt, long, { ...J.defaults(long), size });
          r.long++;
          if (v.pass) r.longPass++;
          else fails.push({ where: `LONG SHOP NAME ${job} ${fmt} ${kid} ${size}`, fails: v.fails });
        }
      }
    }
  }
  // B1: a long KIT name plus a typed label in the New-in header (cr-newin), at feed45 and status916, at every size.
  for (const [kid, kit] of Object.entries(FAKE_KITS)) {
    const long = { ...kit, name: kit.lang === 'hi' ? LONG_NAME.hi : LONG_NAME.en };
    const label = kit.lang === 'hi' ? 'नया स्टॉक · दिसंबर आ गया' : 'JUST LANDED · DECEMBER DROP';
    await kitStore.put(long);
    const J = JOBS['cr-newin'];
    const r = res['cr-newin'];
    for (const fmt of J.formats.filter((f) => f === 'feed45' || f === 'status916')) {
      const tpl = TEMPLATES.find((t) => t.id === J.templateOf[fmt])!;
      for (const size of ['M', 'L'] as const) {
        const v = check(tpl, 'cr-newin', fmt, long, { ...J.defaults(long), size }, undefined, label);
        r.long++;
        if (v.pass) r.longPass++;
        else fails.push({ where: `LONG KIT NAME + LABEL cr-newin ${fmt} ${kid} ${size}`, fails: v.fails });
      }
    }
  }
  await kitStore.del();
  return { res, fails, ms: Math.round(performance.now() - t0) };
}

(window as unknown as { creatorCheck: typeof run }).creatorCheck = run;

/** Proves each rule fires (and stays quiet when it should): a rule that never fails is not a rule. Returns the list of wrong answers (empty = all good). */
export function selftest(): string[] {
  const bad: string[] = [];
  const T = (x: number, y: number, w: number, h: number, o: Partial<import('../src/creator/contract').Mark> = {}) => ({ kind: 'text' as const, text: 'Hello', px: 40, x, y, w, h, ...o });
  const L = { kind: 'text' as const, text: 'L', px: 40, x: 100, y: 100, w: 100, h: 40, loud: true };
  const LOGO = { kind: 'logo' as const, x: 100, y: 1000, w: 50, h: 50 };
  const exp = (name: string, marks: import('../src/creator/contract').Mark[], fmt: Fmt, pass: boolean, rule?: string, slides = 1, logo = true) => {
    const v = checkMarks(logo ? [...marks, LOGO] : marks, fmt, slides);
    if (v.pass !== pass || (rule && !v.fails.some((f) => f.includes(rule)))) bad.push(`${name}: pass=${v.pass} ${v.fails.join(' | ')}`);
  };
  exp('clean', [L], 'feed45', true);
  exp('nothing logged', [], 'feed45', false, 'nothing logged', 1, false);
  exp('signature missing', [L], 'feed45', false, 'signature missing', 1, false);
  exp('signature on a text', [L, { kind: 'logo', x: 110, y: 100, w: 40, h: 40 }], 'feed45', false, 'text on text');
  exp('signature on a photo', [L, { kind: 'photo', x: 300, y: 400, w: 300, h: 300 }, { kind: 'logo', x: 400, y: 500, w: 40, h: 40 }], 'feed45', false, 'on photo');
  exp('signature on a photo with a pill', [L, { kind: 'photo', x: 300, y: 400, w: 300, h: 300 }, { kind: 'logo', x: 400, y: 500, w: 40, h: 40, pill: true }], 'feed45', true);
  exp('signature outside the safe zone', [L, { kind: 'logo', x: 5, y: 700, w: 40, h: 40 }], 'feed45', false, 'unsafe signature');
  exp('floor', [L, T(300, 300, 100, 20, { px: 20, text: 'tiny' })], 'feed45', false, 'floor');
  exp('safe: left', [L, T(10, 300, 100, 40, { text: 'edge' })], 'feed45', false, 'unsafe');
  exp('safe: status top band', [L, T(300, 100, 100, 40, { text: 'top' })], 'status916', false, 'unsafe');
  exp('safe: reel right below 730', [{ ...L, y: 500 }, T(920, 900, 80, 40, { text: 'right' })], 'reel916', false, 'unsafe');
  exp('text on text', [L, T(300, 300, 200, 50, { text: 'A' }), T(400, 320, 200, 50, { text: 'B' })], 'feed45', false, 'text on text');
  exp('text touching (≤3 px) is fine', [L, T(300, 300, 100, 50, { text: 'A' }), T(402, 300, 100, 50, { text: 'B' })], 'feed45', true);
  const ph = { kind: 'photo' as const, x: 200, y: 400, w: 400, h: 400 };
  exp('text on photo', [L, ph, T(300, 500, 100, 40, { text: 'on photo' })], 'feed45', false, 'on photo');
  exp('text on photo with a pill', [L, ph, T(300, 500, 100, 40, { text: 'pilled', pill: true })], 'feed45', true);
  const circle = new Path2D();
  circle.ellipse(400, 600, 200, 200, 0, 0, 7);
  exp('corner outside a round photo is fine', [L, { ...ph, shape: circle }, T(205, 405, 60, 40, { text: 'corner' })], 'feed45', true);
  exp('text covered by a later pill', [L, T(300, 300, 100, 40, { text: 'hidden' }), { kind: 'opaque', x: 280, y: 290, w: 200, h: 80 }], 'feed45', false, 'covered');
  exp('text on its own pill (pill first)', [L, { kind: 'opaque', x: 280, y: 290, w: 200, h: 80 }, T(300, 300, 100, 40, { text: 'shown' })], 'feed45', true);
  exp('no loud thing', [T(300, 300, 100, 40, { text: 'quiet' })], 'feed45', false, 'loud');
  exp('two loud things', [L, { ...L, x: 300, y: 300 }], 'feed45', false, 'loud');
  exp('one loud per slide', [L, { ...L, x: 1180 }], 'feed45', true, undefined, 2);
  exp('slide 2 without a loud thing', [L], 'feed45', false, 'slide 2', 2);
  const LS = { ...L, y: 600 };
  exp('label: small cap height', [LS, { kind: 'label', x: 72, y: 262, w: 600, h: 84, px: 30 }], 'status916', false, 'label cap');
  exp('label: too close to a photo', [LS, { kind: 'label', x: 72, y: 262, w: 600, h: 84, px: 41 }, { kind: 'photo', x: 72, y: 360, w: 500, h: 500 }], 'status916', false, 'label gap');
  exp('label: fine', [LS, { kind: 'label', x: 72, y: 262, w: 600, h: 84, px: 41 }, { kind: 'photo', x: 600, y: 400, w: 400, h: 500 }], 'status916', true);
  exp('text did not fit', [L, { kind: 'fit', x: 0, y: 0, w: 0, h: 0, tag: 'name' }], 'feed45', false, 'does not fit');
  return bad;
}
(window as unknown as { creatorSelftest: typeof selftest }).creatorSelftest = selftest;

import './creator-docs-run';
