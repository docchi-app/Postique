/*
 * Page side of qa/place-lab.mjs: dragged words (basic-editing spec, Accept 3a). The move check writes down every real `fillText`
 * and `strokeText` (string, font, where on the canvas) with the words at home and with one field moved: the calls that differ must
 * be that field's words and must differ by exactly the asked move.
 */
import { TEMPLATES } from '../src/templates';
import { inputSeconds, renderFrame, STILL_TIME, type RenderInput } from '../src/engine/render';
import { canPlace, isPlaceLocked, PLACE_AREA, placeAt, placedBox, placeStats, readEdit, sameEdit, wordBoxes, withPlace, type Edit } from '../src/engine/placed';
import { textBoxes } from '../src/engine/safezones';
import { DEFAULT_TYPE } from '../src/engine/typestyle';
import { exportImages, exportVideo, probeLadder } from '../src/engine/export';
import { decode, encode, versionOf } from '../src/drafts/codec';
import { snapshot } from '../src/drafts/snap';
import { sameEdits } from '../src/ui/draftEdits';
import { draftInput } from '../src/ui/draftInput';
import type { Draft } from '../src/ui/Editor';
import { setup } from './place-hash';

type Call = { s: string; font: string; x: number; y: number; k: number; a: number };
const W = 360;
const cv = Object.assign(document.createElement('canvas'), { width: W, height: 640 });
const P = CanvasRenderingContext2D.prototype;

/** Every string really drawn on the frame, once each. Photos are skipped for speed. */
function calls(input: RenderInput, at: number): Call[] {
  const out = new Map<string, Call>();
  const real = { fillText: P.fillText, strokeText: P.strokeText, drawImage: P.drawImage };
  const spy = function (this: CanvasRenderingContext2D, s: string, x: number, y: number) {
    const m = this.getTransform();
    const w = this.measureText(s).width;
    const lx = this.textAlign === 'center' ? x - w / 2 : this.textAlign === 'right' ? x - w : x;
    const c = { s, font: this.font, x: m.a * lx + m.c * y + m.e, y: m.b * lx + m.d * y + m.f, k: Math.hypot(m.a, m.b), a: +this.globalAlpha.toFixed(2) };
    if (s.trim()) out.set([s, c.font, c.x.toFixed(1), c.y.toFixed(1)].join('|'), c);
  };
  P.fillText = spy;
  P.strokeText = spy;
  P.drawImage = (() => {}) as typeof P.drawImage;
  try {
    renderFrame(cv, input, at);
  } finally {
    Object.assign(P, real);
  }
  return [...out.values()];
}

const same = (a: Call, b: Call, dx = 0, dy = 0) => a.s === b.s && a.font === b.font && Math.abs(a.k - b.k) < 0.01 && Math.abs(a.a - b.a) < 0.02 && Math.abs(b.x - a.x - dx) < 0.6 && Math.abs(b.y - a.y - dy) < 0.6;
const norm = (s: string) => s.replace(/[“”"✦…\s]+/g, '').toLowerCase();

const EFFECTS = ['outline', 'shadow', 'glow', 'label'];
const MOTIONS = ['typewriter', 'rise', 'pop', 'fade', 'slide'];
type Variant = { name: string; hindi?: boolean; breaks?: boolean; type?: Record<string, string> };
export const VARIANTS: Variant[] = [
  { name: 'plain' }, { name: 'breaks', breaks: true }, { name: 'hindi', hindi: true }, { name: 'hindi breaks', hindi: true, breaks: true },
  ...EFFECTS.map((effect) => ({ name: effect, type: { effect } })), ...MOTIONS.map((motion) => ({ name: motion, type: { motion } })),
];

const cases = () => TEMPLATES.filter(canPlace).flatMap((t) => (t.layouts?.map((l) => l.id) ?? [undefined]).map((l) => ({ t, l })));
const id = (c: { t: { id: string }; l?: string }) => `${c.t.id}${c.l ? '/' + c.l : ''}`;

function inputFor(c: ReturnType<typeof cases>[number], v: Variant) {
  const s = setup(c.t, c.l, v.hindi);
  if (v.breaks) for (const f of s.fields) if (/\S \S/.test(s.text[f.key] ?? '')) s.text[f.key] = s.text[f.key].replace(' ', '\n');
  s.input.type = { ...DEFAULT_TYPE, ...s.input.type, ...v.type } as RenderInput['type'];
  return s.input;
}

/** A target for a box: about (48, 70) units away, towards the middle of the frame. */
const target = (b: { x: number; y: number; w: number; h: number }) => ({ x: b.x + (b.x + b.w / 2 > 180 ? -48 : 48), y: b.y + (b.y + b.h / 2 > 320 ? -70 : 70) });
const moved = (input: RenderInput, edit?: Edit): RenderInput => ({ ...input, edit });

function moves({ shard, of }: { shard: number; of: number }) {
  const fails: string[] = [];
  const seen = { pairs: 0, checks: 0, locked: 0 };
  const list = cases().flatMap((c) => VARIANTS.map((v) => ({ c, v })));
  list.forEach(({ c, v }, n) => {
    if (n % of !== shard) return;
    const input = inputFor(c, v);
    const total = inputSeconds(input);
    const at = [STILL_TIME, ...[0.08, 0.2, 0.45, 0.7, 0.95].map((k) => k * total)];
    calls(input, STILL_TIME); // chrome.title draws its words once and keeps the picture
    const home = at.map((a) => calls(input, a));
    const boxes = wordBoxes(input);
    for (const f of c.t.fields) {
      const name = `${id(c)}.${f.key} [${v.name}]`;
      if (!input.text[f.key]?.trim()) continue;
      const b = boxes.find((x) => x.key === f.key);
      const locked = isPlaceLocked(c.t.id, f.key);
      if (!b) {
        if (!locked) fails.push(`${name}: not found`);
        continue;
      }
      const to = target(b);
      const p = placeAt(b, to.x, to.y);
      const r = placedBox(b, p);
      const [dx, dy] = locked ? [0, 0] : [r.x - b.x, r.y - b.y];
      const edited = moved(input, withPlace(input, f.key, p));
      seen[locked ? 'locked' : 'pairs']++;
      at.forEach((a, i) => {
        const now = calls(edited, a);
        const gone = home[i].filter((x) => !now.some((y) => same(x, y)));
        const come = now.filter((x) => !home[i].some((y) => same(y, x)));
        const say = (s: string) => fails.push(`${name} at ${a.toFixed(2)}: ${s}`);
        seen.checks++;
        if (locked) {
          if (gone.length || come.length) say('a locked field moved');
          return;
        }
        if (!i && !gone.length) say('did not move');
        const wrong = gone.filter((x) => !come.some((y) => same(x, y, dx, dy)));
        const extra = come.filter((x) => !gone.some((y) => same(y, x, dx, dy)));
        if (wrong.length || extra.length) say(`off by the asked move: ${wrong.length} home ${extra.length} new ${JSON.stringify((wrong[0] ?? extra[0]).s)}`);
        const own = norm(input.text[f.key]);
        const other = gone.find((x) => !own.includes(norm(x.s)) && !norm(x.s).includes(own));
        if (other) say(`other words moved: ${JSON.stringify(other.s)}`);
        // words of this field that stayed: a string longer than a letter that only this field has
        const rest = c.t.fields.filter((g) => g !== f).map((g) => norm(input.text[g.key] ?? '')).join('|');
        const left = now.find((x) => norm(x.s).length > 3 && own.includes(norm(x.s)) && !rest.includes(norm(x.s)) && !gone.some((g) => same(g, x, dx, dy)));
        if (left && !(c.t.id === 'recap' && f.key === 'year')) say(`left behind: ${JSON.stringify(left.s)}`);
      });
    }
  });
  return { ...seen, fails };
}

/** Accept 5 (reading), 6, 7, 8, 12 and the logged boxes of moved words. */
function rules() {
  const fails: string[] = [];
  let n = 0;
  for (const c of cases()) {
    const input = inputFor(c, { name: 'plain' });
    const free = wordBoxes(input).filter((b) => !isPlaceLocked(c.t.id, b.key));
    for (const b of free) {
      const name = `${id(c)}.${b.key}`;
      const before = placeStats.finds;
      for (const [cx, cy] of [[-500, -500], [900, -500], [-500, 1500], [900, 1500]]) {
        n++;
        const e = moved(input, withPlace(input, b.key, { x: cx, y: cy }));
        const r = placedBox(b, e.edit!.place[c.l ?? ''][b.key]);
        const inside = (lo: number, size: number, from: number, room: number) => (size > room ? Math.abs(lo + size / 2 - from - room / 2) < 0.6 : lo >= from - 0.6 && lo + size <= from + room + 0.6);
        if (!inside(r.x, r.w, PLACE_AREA.x, PLACE_AREA.w) || !inside(r.y, r.h, PLACE_AREA.y, PLACE_AREA.h)) fails.push(`${name}: box outside the limits`);
        // where the frame says the words are now (what a tap and the safe-zone check use)
        const boxes = textBoxes(e);
        for (const q of b.pieces) {
          const want = { x: q.x + r.x - b.x, y: q.y + r.y - b.y };
          if (!boxes.some((x) => x.text === q.text && Math.abs(x.x - want.x) < 15 && Math.abs(x.y - want.y) < 2.1)) fails.push(`${name}: ${JSON.stringify(q.text)} not logged at its new place`);
        }
      }
      if (placeStats.finds !== before) fails.push(`${name}: a drag looked for the words again`);
      // layouts keep their own places
      const other = c.t.layouts?.find((l) => l.id !== c.l)?.id;
      if (other) {
        const e = withPlace(input, b.key, { x: 200, y: 300 });
        const there = { ...input, grid: { ...input.grid!, layout: other } };
        if (JSON.stringify(calls(there, STILL_TIME)) !== JSON.stringify(calls(moved(there, e), STILL_TIME))) fails.push(`${name}: moved in layout ${other} too`);
        if (JSON.stringify(calls(moved(input, e), STILL_TIME)) === JSON.stringify(calls(input, STILL_TIME))) fails.push(`${name}: place lost`);
      }
    }
    // two fields with the same words
    for (const b of free)
      for (const o of free) {
        if (b === o) continue;
        const text = { ...input.text, [b.key]: 'SAME', [o.key]: 'SAME' };
        const twin = { ...input, text };
        const [tb, to] = [b, o].map((q) => wordBoxes(twin).find((x) => x.key === q.key));
        if (!tb || !to) { fails.push(`${id(c)}.${b.key}+${o.key}: same words, not found`); continue; }
        const go = target(tb);
        const p = placeAt(tb, go.x, go.y);
        const e = moved(twin, withPlace(twin, b.key, p));
        for (const at of [STILL_TIME, 0.45, inputSeconds(input) * 0.7]) {
          n++;
          const [h, m] = [calls(twin, at), calls(e, at)];
          const gone = h.filter((x) => !m.some((y) => same(x, y)));
          const near = (x: Call, q: typeof tb) => Math.hypot(x.x - q.x, x.y - q.y - q.h * 0.7);
          const wrong = gone.filter((x) => near(x, to) < near(x, tb));
          if ((at === STILL_TIME && !gone.length) || wrong.length) fails.push(`${id(c)}.${b.key}+${o.key} at ${at.toFixed(2)}: same words, ${gone.length ? 'the other one moved' : 'none moved'}`);
        }
      }
  }
  const t = TEMPLATES.find((x) => canPlace(x) && x.layouts && x.fields.length > 1)!;
  const [k1, k2] = t.fields.map((f) => f.key);
  const l = t.layouts![0].id;
  const good: Edit = { v: 1, place: { [l]: { [k1]: { x: 1, y: 2 }, [k2]: { x: 3, y: 4 } } } };
  const bad: [string, unknown, Edit | undefined][] = [
    ['null', null, undefined], ['text', 'x', undefined], ['v2', { ...good, v: 2 }, undefined], ['list', { v: 1, place: [1] }, undefined],
    ['unknown layout', { v: 1, place: { nope: good.place[l] } }, undefined], ['unknown field', { v: 1, place: { [l]: { nope: { x: 1, y: 1 } } } }, undefined],
    ['non-number', { v: 1, place: { [l]: { [k1]: { x: '1', y: 2 }, [k2]: { x: 3, y: 4, s: 'big', w: null, al: 'up' } } } }, { v: 1, place: { [l]: { [k2]: { x: 3, y: 4 } } } }], ['good', good, good],
  ];
  for (const [what, raw, want] of bad) if (JSON.stringify(readEdit(raw, t)) !== JSON.stringify(want)) fails.push(`reading: ${what}`);
  if (!sameEdit(good, { v: 1, place: { [l]: { [k2]: { x: 3, y: 4 }, [k1]: { x: 1, y: 2 } } } })) fails.push('sameEdit: key order');
  if (sameEdit(good, undefined) || sameEdit(good, { v: 1, place: { [l]: { [k1]: { x: 1, y: 3 } } } })) fails.push('sameEdit: a move not seen');
  return { checks: n, fails };
}

/* ---------- Files, Home card and drafts ---------- */

const paint = (input: RenderInput, at: number, w = 360) => {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: Math.round((w * 640) / 360) });
  renderFrame(c, input, at);
  return c;
};
const px = (s: CanvasImageSource) => {
  const g = Object.assign(document.createElement('canvas'), { width: 180, height: 320 }).getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(s, 0, 0, 180, 320);
  return g.getImageData(0, 0, 180, 320).data;
};
/** Mean difference per colour channel at 180 x 320; with `where`, only at the spots where `b` and `where` clearly differ (the words). */
function apart(a: CanvasImageSource, b: CanvasImageSource, where?: [CanvasImageSource, CanvasImageSource]) {
  const [x, y] = [px(a), px(b)];
  const [p, q] = where ? where.map(px) : [];
  let sum = 0;
  let n = 0;
  for (let i = 0; i < x.length; i++) {
    if (p && Math.abs(p[i] - q[i]) < 40) continue;
    n++;
    sum += Math.abs(x[i] - y[i]);
  }
  return n ? sum / n : 0;
}
function draftOf(tplId: string, key: string, hindi: boolean): { d: Draft; input: RenderInput } {
  const { input } = setup(TEMPLATES.find((t) => t.id === tplId)!, undefined, hindi);
  const b = wordBoxes(input).find((x) => x.key === key)!;
  const to = target(b);
  const raw = input.photos.map((p) => ({ ...p, sample: undefined }));
  const d = { tpl: input.template, raw, filter: 'original', strength: 70, text: input.text, accent: input.accent, watermark: false, grid: input.grid && { ...input.grid, auto: false }, type: input.type, crop: raw.map(() => 'auto'), edit: withPlace(input, key, placeAt(b, to.x, to.y)) } as unknown as Draft;
  return { d, input: { ...draftInput(d), photos: raw, watermark: false } };
}

/** Accept 4 and 5: every way out shows the moved words where the preview does, and a saved draft opens to the same picture. */
async function outputs() {
  const fails: string[] = [];
  const line: string[] = [];
  for (const [id, key, hindi, video] of [['classic', 'title', false, true], ['mosaic', 'title', true, false]] as const) {
    const { d, input } = draftOf(id, key, hindi);
    const home = { ...input, edit: undefined };
    const check = (what: string, pic: CanvasImageSource, at: number) => {
      const both: [HTMLCanvasElement, HTMLCanvasElement] = [paint(input, at), paint(home, at)];
      const [m, h] = both.map((c) => apart(pic, c, both));
      line.push(`${id} ${what} ${m.toFixed(2)}/${h.toFixed(2)}`);
      if (!(m < h * 0.35)) fails.push(`${id} ${what}: ${m.toFixed(2)} from the preview, ${h.toFixed(2)} from the words at home`);
    };
    check('image', await createImageBitmap((await exportImages(input))[0].blob), STILL_TIME);
    check('card', await createImageBitmap((await snapshot(d))!), STILL_TIME);
    if (video) {
      await probeLadder();
      const v = document.createElement('video');
      v.muted = true;
      v.src = URL.createObjectURL((await exportVideo(input, () => {})).blob);
      await new Promise((r, no) => ((v.onloadeddata = r), (v.onerror = () => no(new Error('the video does not play here')))));
      for (const f of [45, 96, 150]) {
        const seeked = new Promise((r) => (v.onseeked = r));
        v.currentTime = (f + 0.5) / 30;
        await seeked;
        check(`video ${f}`, v, f / 30);
      }
    }
    // saved and opened again
    const json = encode({ ...d, raw: d.raw.map(() => null) }, () => '');
    const back = await decode(json, versionOf(d), new Map());
    if (!sameEdit(back.edit, d.edit)) fails.push(`${id}: the places are not in the reopened draft`);
    const again = { ...draftInput(back), photos: input.photos, watermark: false };
    if (apart(paint(again, STILL_TIME), paint(input, STILL_TIME)) !== 0) fails.push(`${id}: the reopened draft differs`);
    const raw = JSON.parse(json);
    const open = async (edit: unknown) => decode(JSON.stringify({ ...raw, edit }), versionOf(d), new Map());
    for (const edit of [undefined, 7, { v: 9, place: {} }, { v: 1, place: { '': { [key]: { x: 'a', y: null } } } }]) {
      const o = await open(edit);
      if (o.edit || apart(paint({ ...draftInput(o), photos: input.photos, watermark: false }, STILL_TIME), paint(home, STILL_TIME)) !== 0) fails.push(`${id}: a draft with ${JSON.stringify(edit)} does not open as before`);
    }
    if (/"edit"/.test(encode({ ...d, raw: d.raw.map(() => null), edit: undefined }, () => ''))) fails.push(`${id}: an unmoved draft writes edit`);
    if (sameEdits(d, { ...d, edit: undefined }) || !sameEdits(d, { ...d, edit: structuredClone(d.edit) })) fails.push(`${id}: sameEdits`);
  }
  return { line: `difference from moved/home where they differ: ${line.join(', ')}`, fails };
}

/** Pictures to look at: words at home, then moved. */
function sheet() {
  const show = [['strips', 'date', false], ['strips', 'title', false], ['mosaic', 'title', true], ['classic', 'title', false], ['recap', 'year', false]] as const;
  const c = Object.assign(document.createElement('canvas'), { width: show.length * 280, height: 1000 });
  const g = c.getContext('2d')!;
  show.forEach(([id, key, hindi], i) => {
    const t = TEMPLATES.find((x) => x.id === id)!;
    const k = t.fields.some((f) => f.key === key) ? key : t.fields[0].key;
    const { input } = draftOf(id, k, hindi);
    [{ ...input, edit: undefined }, input].forEach((x, r) => g.drawImage(paint(x, STILL_TIME, 720), i * 280 + 5, r * 500 + 5, 270, 480));
  });
  return c.toDataURL('image/jpeg', 0.85).split(',')[1];
}
Object.assign(window, { placeLab: { moves, rules, outputs, sheet } });
