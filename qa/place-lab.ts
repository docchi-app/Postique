/*
 * Page side of qa/place-lab.mjs: dragged words (basic-editing spec, Accept 3a). The move check writes down every real `fillText`
 * and `strokeText` (string, font, where on the canvas) with the words at home and with one field moved: the calls that differ must
 * be that field's words and must differ by exactly the asked move.
 */
import { TEMPLATES } from '../src/templates';
import { inputSeconds, renderFrame, STILL_TIME, type RenderInput } from '../src/engine/render';
import { canPlace, isPlaceLocked, PLACE_AREA, placeAt, placedBox, placeStats, readEdit, hasRows, hasSides, linedUp, placedPieces, placeArea, takesPlaces, pulled, resized, rowsOf, boundsOf, turnBy, turned, sizeNow, sizeRange, widthRange, sameEdit, wordBoxes, withPlace, type Edit, type Placed } from '../src/engine/placed';
import { shadeStats, shadesOf } from '../src/engine/shade';
import { homePieces, withWraps } from '../src/engine/placed';
import { slideView, type View } from '../src/engine/render';
import { samplesOf, seqFields, seqOfLength, seqSlots, seqText, slidesOf } from '../src/engine/seq';
import { sampleImg } from '../src/engine/samples';
import { addSlide, removeSlide } from '../src/ui/seqEdit';
import { textBoxes } from '../src/engine/safezones';
import { DEFAULT_TYPE } from '../src/engine/typestyle';
import { exportImages, exportVideo, probeLadder } from '../src/engine/export';
import { decode, encode, versionOf } from '../src/drafts/codec';
import { snapshot } from '../src/drafts/snap';
import { sameEdits } from '../src/ui/draftEdits';
import { draftInput } from '../src/ui/draftInput';
import type { Img } from '../src/engine/types';
import type { Draft } from '../src/ui/Editor';
import { HI, setup } from './place-hash';

type Call = { s: string; font: string; x: number; y: number; k: number; a: number };
const W = 360;
const cv = Object.assign(document.createElement('canvas'), { width: W, height: 640 });
const P = CanvasRenderingContext2D.prototype;

/** Every string really drawn on the frame, once each. Photos are skipped for speed. */
function calls(input: RenderInput, at: number, view?: View): Call[] {
  cv.height = view?.h ?? 640;
  const out = new Map<string, Call>();
  const real = { fillText: P.fillText, strokeText: P.strokeText, drawImage: P.drawImage };
  const spy = function (this: CanvasRenderingContext2D, s: string, x: number, y: number) {
    const m = this.getTransform();
    const w = this.measureText(s).width;
    const lx = this.textAlign === 'center' ? x - w / 2 : this.textAlign === 'right' ? x - w : x;
    const c = { s, font: this.font, x: m.a * lx + m.c * y + m.e, y: m.b * lx + m.d * y + m.f, k: Math.hypot(m.a, m.b), a: +this.globalAlpha.toFixed(2) };
    // a shadow is cast by letters drawn two canvas widths to the left (moved.ts): not words
    // and the small frame that chooses the shadow (shade.ts) is not this frame
    if (s.trim() && c.x > -W && this.canvas.width !== 270) out.set([s, c.font, c.x.toFixed(1), c.y.toFixed(1)].join('|'), c);
  };
  P.fillText = spy;
  P.strokeText = spy;
  P.drawImage = (() => {}) as typeof P.drawImage;
  try {
    renderFrame(cv, input, at, view);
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

type Case = { t: (typeof TEMPLATES)[number]; l?: string; n?: number; slide?: number };
/** 'single': the story and post templates; 'car': the variable-slide carousels, first, middle and last slide of the fewest and the most. */
let group = 'single';
const pagesAt = (t: Case['t'], n: number) => slidesOf(t, seqOfLength(t.seq!, n), seqText(t, seqOfLength(t.seq!, n), 'en'));
const cases = (): Case[] =>
  group === 'single'
    ? TEMPLATES.filter((t) => canPlace(t) && !t.seq).flatMap((t) => (t.layouts?.map((l) => l.id) ?? [undefined]).map((l) => ({ t, l })))
    : TEMPLATES.filter((t) => t.seq && takesPlaces(t) && !t.id.startsWith('cr-')).flatMap((t) =>
        [...new Set([t.seq!.min, t.seq!.max])].flatMap((n) => {
          const len = pagesAt(t, n).length;
          return [...new Set([0, Math.floor(len / 2), len - 1])].map((slide) => ({ t, n, slide }));
        }),
      );
const id = (c: Case) => `${c.t.id}${c.l ? '/' + c.l : ''}${c.n === undefined ? '' : `#${c.n}s${c.slide}`}`;
const viewOf = (c: Case) => (c.slide === undefined ? undefined : slideView(c.t, c.slide));
const boxesOf = (input: RenderInput, c: Case) => wordBoxes(input, c.slide);
/** What the frame logs, in the slide's own units. */
const logged = (input: RenderInput, c: Case) => textBoxes(input).map((b) => ({ ...b, x: b.x - (c.slide ?? 0) * 360 }));
/** The fields whose words this case shows. */
const fieldsOn = (input: RenderInput, c: Case) =>
  c.slide === undefined ? c.t.fields : (slidesOf(c.t, input.seq!, input.text)[c.slide] ?? []).flatMap((p) => p.slide.fields.map((f) => ({ ...f, key: p.id ? `${p.id}.${f.key}` : f.key })));

function seqInput(t: Case['t'], n: number, hindi?: boolean): RenderInput {
  const seq = seqOfLength(t.seq!, n);
  const text: Record<string, string> = seqText(t, seq, 'en');
  if (hindi) seqFields(t, seq).forEach((f, i) => text[f.key] && !/^\d+$/.test(text[f.key]) && (text[f.key] = HI[i % HI.length]));
  const smp = samplesOf(t, seq);
  const photos = Array.from({ length: Math.max(1, seqSlots(t, seq)) }, (_, i) => sampleImg(smp[i % smp.length] ?? 'portrait', 'full'));
  return { template: t, photos, text, accent: t.accents[0], watermark: false, type: { ...DEFAULT_TYPE, pack: t.typeDefault ?? 'original' }, seq };
}

function inputFor(c: Case, v: Variant): RenderInput {
  const input = c.n === undefined ? setup(c.t, c.l, v.hindi).input : seqInput(c.t, c.n, v.hindi);
  if (v.breaks) for (const key of Object.keys(input.text)) if (/\S \S/.test(input.text[key] ?? '')) input.text[key] = input.text[key].replace(' ', '\n');
  input.type = { ...DEFAULT_TYPE, ...input.type, ...v.type } as RenderInput['type'];
  return input;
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
    calls(input, STILL_TIME, viewOf(c)); // chrome.title draws its words once and keeps the picture
    const home = at.map((a) => calls(input, a, viewOf(c)));
    const boxes = boxesOf(input, c);
    const fields = fieldsOn(input, c);
    for (const f of fields) {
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
        const now = calls(edited, a, viewOf(c));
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
        const rest = fields.filter((g) => g !== f).map((g) => norm(input.text[g.key] ?? '')).join('|');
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
    const free = boxesOf(input, c).filter((b) => !isPlaceLocked(c.t.id, b.key));
    for (const b of free) {
      const name = `${id(c)}.${b.key}`;
      const before = placeStats.finds;
      for (const [cx, cy] of [[-500, -500], [900, -500], [-500, 1500], [900, 1500]]) {
        n++;
        const e = moved(input, withPlace(input, b.key, { x: cx, y: cy }));
        const r = placedBox(b, e.edit!.place[c.l ?? ''][b.key]);
        const inside = (lo: number, size: number, from: number, room: number) => (size > room ? Math.abs(lo + size / 2 - from - room / 2) < 0.6 : lo >= from - 0.6 && lo + size <= from + room + 0.6);
        const area = placeArea(c.t);
        if (!inside(r.x, r.w, area.x, area.w) || !inside(r.y, r.h, area.y, area.h)) fails.push(`${name}: box outside the limits`);
        // where the frame says the words are now (what a tap and the safe-zone check use)
        const boxes = logged(e, c);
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
        const [tb, to] = [b, o].map((q) => boxesOf(twin, c).find((x) => x.key === q.key));
        if (!tb || !to) { fails.push(`${id(c)}.${b.key}+${o.key}: same words, not found`); continue; }
        const go = target(tb);
        const p = placeAt(tb, go.x, go.y);
        const e = moved(twin, withPlace(twin, b.key, p));
        for (const at of [STILL_TIME, 0.45, inputSeconds(input) * 0.7]) {
          n++;
          const [h, m] = [calls(twin, at, viewOf(c)), calls(e, at, viewOf(c))];
          const gone = h.filter((x) => !m.some((y) => same(x, y)));
          const near = (x: Call, q: typeof tb) => Math.hypot(x.x - q.x, x.y - q.y - q.h * 0.7);
          const wrong = gone.filter((x) => near(x, to) < near(x, tb));
          if ((at === STILL_TIME && !gone.length) || wrong.length) fails.push(`${id(c)}.${b.key}+${o.key} at ${at.toFixed(2)}: same words, ${gone.length ? 'the other one moved' : 'none moved'}`);
        }
      }
  }
  if (group !== 'single') return { checks: n, fails };
  const t = TEMPLATES.find((x) => canPlace(x) && !x.seq && x.layouts && x.fields.length > 1)!;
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

/* ---------- Size, side wrap, line up (Accept 3b 2 to 5, 10) ---------- */

const LONG = ['the slowest sunday we had all year', 'रविवार की धीमी सुबह और क्षमा भरी श्रद्धा'];
function sizes({ shard, of }: { shard: number; of: number }) {
  const fails: string[] = [];
  const seen = { fields: 0, sides: 0, checks: 0, shrunk: 0 };
  cases().forEach((c, n) => {
    if (n % of !== shard) return;
    for (const long of [undefined, ...LONG]) {
      const plain = inputFor(c, { name: 'plain', hindi: long === LONG[1] });
      for (const f of fieldsOn(plain, c)) {
        if (isPlaceLocked(c.t.id, f.key) || !plain.text[f.key]?.trim() || (long && !hasSides(c.t, f.key))) continue;
        const input = long ? { ...plain, text: { ...plain.text, [f.key]: long } } : plain;
        const name = `${id(c)}.${f.key}${long ? (long === LONG[1] ? ' [hindi]' : ' [long]') : ''}`;
        const say = (m: string) => fails.push(`${name}: ${m}`);
        const others = boxesOf(input, c).filter((b) => b.key !== f.key && !isPlaceLocked(c.t.id, b.key));
        const words = (v: string) => v.toLowerCase().split(/\s+/).map(norm).filter(Boolean).sort().join(' ');
        seen.fields++;
        /** Common checks of one place; returns the box as placed. */
        const near = c.t.id === 'glitch' ? 15 : 0.6; // its title shakes, as in `rules`
        const look = (what: string, p: Placed, inp = input) => {
          seen.checks++;
          const e = { ...inp, edit: withPlace(inp, f.key, p) };
          const b = boxesOf(e, c).find((x) => x.key === f.key);
          if (!b) return void say(`${what}: not found`);
          const r = placedBox(b, p);
          const A = placeArea(c.t);
          if (r.x < A.x - 0.6 || r.x + r.w > A.x + A.w + 0.6 || r.y < A.y - 0.6 || r.y + r.h > A.y + A.h + 0.6) say(`${what}: outside the limits ${JSON.stringify([r.x, r.y, r.w, r.h].map(Math.round))}`);
          const drawn = logged(e, c);
          const at = placedPieces(b, p);
          const sizes: number[] = []; // of the strings at the field's own spots: another field may hold the same word
          b.pieces.forEach((q, i) => {
            const d = drawn.find((x) => x.text === q.text && Math.abs(x.x - at[i].x) < near && Math.abs(x.y - at[i].y) < 0.6);
            if (!d) return say(`${what}: ${JSON.stringify(q.text)} not drawn where its box is`);
            sizes.push(d.size!);
            if (/small|times|large/.test(what) && d.size! * 3 < 26 - 0.01) say(`${what}: letters of ${(d.size! * 3).toFixed(1)} px`);
          });
          const top = Math.max(...sizes);
          // more typed than fits at this size where no line can break: as large as the area allows, and the size asked for is kept
          const full = r.w > A.w - 0.1 || r.h > A.h - 0.1;
          if (p.s && inp !== input && !hasSides(c.t, f.key) && full && top < p.s * 0.99) {
            seen.shrunk++;
            if (Math.abs(top / sizeNow(b, p) - 1) > 0.01) say(`${what}: letters of ${top.toFixed(1)}, sizeNow says ${sizeNow(b, p).toFixed(1)}`);
            if (what !== 'back') look('back', p); // the added words deleted: the asked size again
          } else if (p.s && Math.abs(top / p.s - 1) > 0.01) say(`${what}: letters of ${top.toFixed(1)}, asked ${p.s.toFixed(1)}`);
          if (inp === input) for (const o of others) for (const q of o.pieces) if (!drawn.some((x) => x.text === q.text && Math.abs(x.x - q.x) < near && Math.abs(x.y - q.y) < 0.6)) return void say(`${what}: ${o.key} moved too`);
          return { b, r, e };
        };
        const range = sizeRange(input, f.key)!;
        const home = boxesOf(input, c).find((x) => x.key === f.key)!;
        if (!home) { say('not found'); continue; }
        for (const [what, s] of [['smallest', 0], ['1.5 times', home.size * 1.5], ['largest', 9999]] as const) {
          const p = resized(input, f.key, s, range)!;
          const got = look(what, p);
          if (!got || long) continue;
          // more words, another type style: the same letters
          look(`${what}, more words`, p, { ...input, text: { ...input.text, [f.key]: `${input.text[f.key]} ok` } });
        }
        const mid = resized(input, f.key, Math.min(home.size * 1.2, range.max), range)!;
        look('other type', mid, { ...input, type: { ...input.type, pack: 'rounded' } as RenderInput['type'] });
        if (!hasSides(c.t, f.key)) continue;
        if (long) seen.sides++;
        const wr = widthRange(input, f.key)!;
        for (const [what, w] of [['narrowest', 0], ['middle', (wr.min + Math.min(wr.max, home.w)) / 2], ['widest', 9999]] as const) {
          const p = pulled(input, f.key, 'right', w)!;
          const got = look(`wrap ${what}`, p);
          if (!got) continue;
          const drawn = rowsOf(got.b).map((row) => row[0].text);
          if (drawn.some((v) => v.includes('…') && !input.text[f.key].includes('…')) || words(drawn.join(' ')) !== words(input.text[f.key])) say(`wrap ${what}: words ${JSON.stringify(drawn)}`);
          if (got.r.w > p.w! + (near > 1 ? 4 : 1.1)) say(`wrap ${what}: ${got.r.w.toFixed(1)} wide, asked ${p.w!.toFixed(1)}`);
          if (!hasRows(got.b)) continue;
          for (const al of ['left', 'center', 'right'] as const) {
            const q = linedUp(got.b, p, al);
            const it = look(`${al} ${what}`, q);
            if (!it) continue;
            if (Math.hypot(it.r.x - got.r.x, it.r.y - got.r.y, it.r.w - got.r.w, it.r.h - got.r.h) > 0.05) say(`${al}: the box moved`);
            const pcs = placedPieces(it.b, q);
            const rows = rowsOf(it.b).map((row) => row.map((x) => pcs[it.b.pieces.indexOf(x)]));
            const edge = rows.map((row) => { const lo = Math.min(...row.map((x) => x.x)); const hi = Math.max(...row.map((x) => x.x + x.w)); return al === 'left' ? lo : al === 'right' ? hi : (lo + hi) / 2; });
            if (Math.max(...edge) - Math.min(...edge) > 0.6) say(`${al}: edges ${edge.map((x) => x.toFixed(1))}`);
          }
        }
      }
    }
  });
  return { ...seen, fails };
}

/* ---------- Turned words ---------- */

/** Degrees by which `outputs` and `carousels` also turn the words they moved (env TURN). */
let spin = 0;
const spun = (input: RenderInput, key: string, slide?: number): Edit => {
  const b = wordBoxes(input, slide).find((x) => x.key === key)!;
  const p = input.edit!.place[input.grid?.layout ?? ''][key];
  return spin ? withPlace(input, key, turned(b, p, spin))! : input.edit!;
};
/** Every field at many angles: the letters lie at that angle, as far from each other as before, where their box says, inside the limits; no other word moves. */
function turns({ shard, of }: { shard: number; of: number }) {
  const fails: string[] = [];
  const seen = { fields: 0, checks: 0 };
  const list = cases().flatMap((c) => [{ c, v: VARIANTS[0] }, { c, v: VARIANTS[3] }, ...(c.l || c.slide ? [] : [{ c, v: VARIANTS[4] }, { c, v: VARIANTS[8] }])]);
  list.forEach(({ c, v }, n) => {
    if (n % of !== shard) return;
    const input = inputFor(c, v);
    calls(input, STILL_TIME, viewOf(c));
    // a sample drawn at its first use (the bottle, with words on it) is not this frame's words
    for (const b of boxesOf(input, c)) if (!isPlaceLocked(c.t.id, b.key)) calls(moved(input, withPlace(input, b.key, turned(b, undefined, 30)!)), STILL_TIME, viewOf(c));
    const at = [STILL_TIME, 0.3 * inputSeconds(input)];
    for (const b of boxesOf(input, c)) {
      if (isPlaceLocked(c.t.id, b.key)) continue;
      seen.fields++;
      const A = placeArea(c.t);
      const mid = placeAt(b, A.x + A.w / 2 - b.w / 2, A.y + A.h / 2 - b.h / 2);
      for (const [r, from] of [[30, mid], [-75, mid], [90, undefined], [180, mid], [-135, { x: -999, y: 9999 }], [12, { x: 9999, y: -999 }]] as [number, Placed | undefined][]) {
        const p = turned(b, from, r)!;
        const say = (m: string) => fails.push(`${id(c)}.${b.key} [${v.name}] ${r}: ${m}`);
        const box = placedBox(b, p);
        const o = boundsOf(box, r);
        seen.checks++;
        if (o.x < A.x - 0.6 || o.y < A.y - 0.6 || o.x + o.w > A.x + A.w + 0.6 || o.y + o.h > A.y + A.h + 0.6) say(`outside the limits ${JSON.stringify([o.x, o.y, o.w, o.h].map(Math.round))}`);
        if (JSON.stringify(placedBox(b, turned(b, p, r))) !== JSON.stringify(box) && Object.entries(placedBox(b, turned(b, p, r))).some(([k, x]) => Math.abs(x - box[k as 'x']) > 0.01)) say('turning to the same angle moves it');
        const k = box.w / b.w;
        const [cx, cy] = [box.x + box.w / 2, box.y + box.h / 2];
        // where a string that is drawn at (x, y) with the words at home must lie now
        const go = (x: number, y: number) => {
          const q = turnBy(box.x + k * (x - b.x) - cx, box.y + k * (y - b.y) - cy, r);
          return { x: cx + q.x, y: cy + q.y };
        };
        for (const a of at) {
          const home = calls(input, a, viewOf(c));
          const now = calls(moved(input, withPlace(input, b.key, p)), a, viewOf(c));
          const gone = home.filter((x) => !now.some((y) => same(x, y)));
          const come = now.filter((x) => !home.some((y) => same(y, x)));
          if (a === STILL_TIME && !gone.length) say('did not move');
          const fits = (x: Call, y: Call) => {
            const q = go(x.x, x.y);
            return x.s === y.s && Math.abs(y.k - x.k * k) < 0.02 && Math.hypot(q.x - y.x, q.y - y.y) < 1;
          };
          const lost = gone.find((x) => !come.some((y) => fits(x, y)));
          const extra = come.find((y) => !gone.some((x) => fits(x, y)));
          if (lost || extra) say(`at ${a.toFixed(2)}: ${JSON.stringify((lost ?? extra)!.s)} not where the box says`);
          const own = norm(input.text[b.key]);
          const other = gone.find((x) => !own.includes(norm(x.s)) && !norm(x.s).includes(own));
          if (other) say(`other words moved: ${JSON.stringify(other.s)}`);
        }
      }
    }
  });
  return { ...seen, fails };
}

/* ---------- Files, Home card and drafts ---------- */

const paint = (input: RenderInput, at: number, w = 360, view?: View) => {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: Math.round((w * (view?.h ?? 640)) / 360) });
  renderFrame(c, input, at, view);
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
/** A plain photo with a little texture: `light` 0 to 255. */
export function flat(light: number, w = 900): Img {
  const el = Object.assign(document.createElement('canvas'), { width: w, height: Math.round((w * 16) / 9) });
  const g = el.getContext('2d')!;
  g.fillStyle = `rgb(${light},${light},${Math.max(0, light - 8)})`;
  g.fillRect(0, 0, w, el.height);
  g.fillStyle = light > 127 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 40; i++) g.fillRect(((i * 37) % 90) * w * 0.011, i * el.height * 0.025, w * 0.2, el.height * 0.012);
  return { el, w, h: el.height };
}
/** `own`: also sized, wrapped to two rows or more and lined up right, on a pale photo so its shadow shows. */
function draftOf(tplId: string, key: string, hindi: boolean, own = false): { d: Draft; input: RenderInput } {
  const { input } = setup(TEMPLATES.find((t) => t.id === tplId)!, undefined, hindi);
  if (own) {
    input.photos = input.photos.map(() => flat(236));
    input.text = { ...input.text, [key]: LONG[hindi ? 1 : 0] };
    input.type = { ...input.type, colour: 'white' } as RenderInput['type'];
    const base = wordBoxes(input).find((x) => x.key === key)!;
    let e = withPlace(input, key, placeAt(base, target(base).x, target(base).y));
    e = withPlace(input, key, resized({ ...input, edit: e }, key, 30));
    e = withPlace(input, key, pulled({ ...input, edit: e }, key, 'right', 190));
    const b = wordBoxes({ ...input, edit: e }).find((x) => x.key === key)!;
    input.edit = withPlace(input, key, linedUp(b, e!.place[input.grid?.layout ?? ''][key], 'right'));
  }
  const b = wordBoxes(input).find((x) => x.key === key)!;
  const to = target(b);
  const raw = input.photos.map((p) => ({ ...p, sample: undefined }));
  const d = { tpl: input.template, raw, filter: 'original', strength: 70, text: input.text, accent: input.accent, watermark: false, grid: input.grid && { ...input.grid, auto: false }, type: input.type, crop: raw.map(() => 'auto'), edit: own ? input.edit : withPlace(input, key, placeAt(b, to.x, to.y)) } as unknown as Draft;
  d.edit = spun({ ...input, edit: d.edit }, key);
  input.edit = own ? d.edit : input.edit;
  return { d, input: { ...draftInput(d), photos: raw, watermark: false } };
}

/** Accept 4 and 5: every way out shows the moved words where the preview does, and a saved draft opens to the same picture. */
async function outputs() {
  const fails: string[] = [];
  const line: string[] = [];
  for (const [id, key, hindi, video, own] of [['classic', 'title', false, true, false], ['mosaic', 'title', true, false, false], ['classic', 'title', false, true, true], ['classic', 'title', true, false, true]] as const) {
    const { d, input } = draftOf(id, key, hindi, own);
    const home = { ...input, edit: undefined };
    // the first frame of a drag has no choice to keep yet, so this is the picture without the shadow
    const bare = new Map(own ? [45, 96, 150].map((f) => [f / 30, paint({ ...input, edit: { ...input.edit!, live: true } }, f / 30)] as const) : []);
    if (own) {
      const p = input.edit!.place[input.grid?.layout ?? ''][key];
      if (!p.s || !p.w || !p.al || shadesOf(withWraps(input), homePieces(input)!)?.get(key) !== 'dark') fails.push(`${id}: the sample lacks a size, width, rows or shadow`);
    }
    const check = (what: string, pic: CanvasImageSource, at: number) => {
      const both: [HTMLCanvasElement, HTMLCanvasElement] = [paint(input, at), paint(home, at)];
      const [m, h] = both.map((c) => apart(pic, c, both));
      line.push(`${id} ${what} ${m.toFixed(2)}/${h.toFixed(2)}`);
      const dark = bare.get(at === STILL_TIME ? 96 / 30 : at);
      if (dark) {
        const [w, n] = [both[0], dark].map((c) => apart(pic, c, [both[0], dark]));
        line.push(`shadow ${w.toFixed(2)}/${n.toFixed(2)}`);
        if (!(w < n * 0.35)) fails.push(`${id} ${what}: the shadow differs from the preview`);
      }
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

/** Readable words: who gets a shadow, decided once, the same at every size and moment, never during a drag. */
function shade() {
  const fails: string[] = [];
  const seen = { checks: 0, dark: 0, light: 0, none: 0 };
  const of = (e: RenderInput) => { const w = withWraps(e); const p = homePieces(w); return p && shadesOf(w, p); };
  for (const c of cases()) {
    // not 240: nowplaying's own automatic letter colour is undecided there, and changes with the photo size
    for (const light of [12, 250]) {
      const plain = inputFor(c, { name: 'plain' });
      const input = { ...plain, photos: plain.photos.map(() => ({ ...flat(light, 300), info: { ow: 3000, oh: 5333, state: 'done', refine: 'none', kind: 'none', faces: [], focus: null } as unknown as Img['info'] })) };
      for (const b of boxesOf(input, c)) {
        if (isPlaceLocked(c.t.id, b.key)) continue;
        const name = `${id(c)}.${b.key} on ${light}`;
        const e = { ...input, edit: withPlace(input, b.key, placeAt(b, target(b).x, target(b).y)) };
        const n0 = shadeStats.looks;
        const got = of(e)!;
        const kind = got.get(b.key);
        seen[kind ?? 'none']++;
        seen.checks++;
        if ([...got.keys()].some((k) => k !== b.key)) fails.push(`${name}: a shadow behind words that were not moved`);
        for (const [w, at] of [[180, STILL_TIME], [540, 0.7]]) paint(e, at, w, viewOf(c));
        if (shadeStats.looks !== n0 + 1) fails.push(`${name}: looked ${shadeStats.looks - n0} times`);
        // the same draft with its photos read at another size, as a saved file does
        const big = { ...e, photos: e.photos.map((p) => ({ ...p, ...flat(light, 700), info: p.info })) };
        if (of(big)!.get(b.key) !== kind) fails.push(`${name}: another choice with larger photos`);
        const n1 = shadeStats.looks;
        const p = e.edit!.place[c.l ?? ''][b.key];
        for (let i = 1; i < 6; i++) if (of({ ...e, edit: { ...withPlace(input, b.key, { ...p, x: p.x + i * 3 })!, live: true } })?.get(b.key) !== kind) fails.push(`${name}: the shadow changed during a drag`);
        if (shadeStats.looks !== n1) fails.push(`${name}: a drag looked again`);
      }
    }
  }
  // the plain cases by name: letters on a full photo
  if (group !== 'single') return { ...seen, fails };
  for (const [colour, light, want] of [['white', 240, 'dark'], ['white', 12, undefined], ['black', 12, 'light'], ['black', 240, undefined]] as const) {
    const { input } = setup(TEMPLATES.find((t) => t.id === 'classic')!);
    const e = { ...input, photos: input.photos.map(() => flat(light)), type: { ...input.type, colour } as RenderInput['type'] };
    const b = wordBoxes(e).find((x) => x.key === 'title')!;
    const got = of({ ...e, edit: withPlace(e, 'title', placeAt(b, 60, 280)) })?.get('title');
    seen.checks++;
    if (got !== want) fails.push(`${colour} letters on ${light}: ${got}, wanted ${want}`);
  }
  return { ...seen, fails };
}
/** One resize step (the place, then the frame), as the screen does it: ms, middle and worst of 60. */
function speed() {
  const out: string[] = [];
  const c = Object.assign(document.createElement('canvas'), { width: 1080, height: 1920 });
  const g = c.getContext('2d')!;
  const stat = (f: (i: number) => void) => { const ms = Array.from({ length: 60 }, (_, i) => { const t = performance.now(); f(i); g.getImageData(0, 0, 1, 1); return performance.now() - t; }).sort((a, b) => a - b); return `${ms[30].toFixed(1)}/${ms[58].toFixed(1)}`; };
  for (const hindi of [false, true]) {
    const { input } = draftOf('classic', 'title', hindi, true);
    renderFrame(c, input, STILL_TIME);
    const [range, sides] = [sizeRange(input, 'title')!, widthRange(input, 'title')!];
    const show = (p?: Placed) => renderFrame(c, { ...input, edit: { ...withPlace(input, 'title', p)!, live: true } }, STILL_TIME);
    out.push(`${hindi ? 'Hindi' : 'English'}: size step ${stat((i) => show(resized(input, 'title', 20 + i * 0.37, range)))}, side step ${stat((i) => show(pulled(input, 'title', 'right', 120 + i * 2.3, sides)))}, still frame ${stat(() => show(input.edit!.place[input.grid?.layout ?? '']['title']))}, frame that chooses the shadow ${stat((i) => renderFrame(c, { ...input, edit: withPlace(input, 'title', { ...input.edit!.place[input.grid?.layout ?? '']['title'], y: 200 + i }) }, STILL_TIME))}`);
  }
  return out;
}
/** Size, wrap and line up in English and Hindi, then the same words without and with the shadow. */
function sheet3b() {
  const c = Object.assign(document.createElement('canvas'), { width: 5 * 180, height: 640 });
  const g = c.getContext('2d')!;
  [false, true].forEach((hindi, r) => {
    const { input } = draftOf('classic', 'title', hindi, true);
    const p = input.edit!.place[input.grid?.layout ?? ''].title;
    const wide = { ...input, edit: withPlace(input, 'title', { ...p, al: 'left', w: 300 }) };
    const show = [{ ...wide, edit: withPlace(wide, 'title', resized(wide, 'title', 16)) }, { ...wide, edit: withPlace(wide, 'title', resized(wide, 'title', 60)) }, { ...input, edit: withPlace(input, 'title', { ...p, al: 'center' }) }];
    const bare = { ...input, photos: input.photos.map(() => flat(236)), edit: { ...input.edit!, live: true as const } };
    [...show, bare, input].forEach((x, i) => g.drawImage(paint(x, STILL_TIME, 720), i * 180 + 2, r * 320 + 2, 176, 316));
  });
  return c.toDataURL('image/jpeg', 0.85).split(',')[1];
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
const use = (g: string, deg = 0) => void ((group = g), (spin = deg));
/** Carousels (Accept 4.3, 4.5, 4.6): a slide taken out and added again, no ink on another slide, and every way out agrees. */
async function carousels({ shard, of }: { shard: number; of: number } = { shard: 0, of: 1 }) {
  const fails: string[] = [];
  const done = { templates: 0, inks: 0, silent: 0, worst: { strip: 0, image: 0, card: 0 } };
  // Creator posts have their own word boxes: creator-lab.mjs and creator-proof.mjs
  for (const t of TEMPLATES.filter((x) => x.seq && takesPlaces(x) && !x.id.startsWith('cr-')).filter((_, n) => n % of === shard)) {
    done.templates++;
    console.log(`lab ${t.id}`);
    const base = seqInput(t, t.seq!.max);
    const raw = base.photos.map((p) => ({ ...p, sample: undefined }));
    const draft = (edit?: Edit, text = base.text) => ({ tpl: t, raw, filter: 'original', strength: 70, text, accent: base.accent, watermark: false, type: base.type, seq: base.seq, crop: raw.map(() => 'auto'), spare: [], edit }) as unknown as Draft;
    const input = (d: Draft): RenderInput => {
      const smp = samplesOf(t, d.seq!);
      return { ...draftInput(d), photos: Array.from({ length: Math.max(1, seqSlots(t, d.seq!)) }, (_, i) => sampleImg(smp[i % smp.length] ?? 'portrait', 'full')), watermark: false };
    };
    const pages = slidesOf(t, base.seq!, base.text).length;
    const slideOf = (d: Draft, sid: string) => slidesOf(t, d.seq!, d.text).findIndex((page) => page.some((p) => p.id === sid));
    const free = (inp: RenderInput, i: number) => wordBoxes(inp, i).filter((b) => !isPlaceLocked(t.id, b.key));
    // a slide out and one in again
    const home3 = input(draft());
    // b3, or the next body slide where the sample has words (several designs: only b1)
    const sid = ['b3', 'b4', 'b2', 'b5', 'b6', 'b1'].find((s) => free(home3, slideOf(draft(), s)).some((b) => b.key.startsWith(s + '.')));
    const b3 = sid ? free(home3, slideOf(draft(), sid)).find((b) => b.key.startsWith(sid + '.')) : undefined;
    if (!sid || !b3) {
      // some designs have words on the first and last slide only; a body slide with words that may move and no box is a fault
      const lost = seqFields(t, base.seq!).filter((f) => /^b\d+\./.test(f.key) && base.text[f.key]?.trim() && !isPlaceLocked(t.id, f.key));
      if (lost.length) fails.push(`${t.id}: no body word to move (${lost.map((f) => f.key).join(' ')})`);
      else done.silent++;
    } else if (t.seq!.max > t.seq!.min) {
      // (a single post has one slide, and it cannot be taken out)
      const k = b3.key;
      const edit = withPlace(home3, k, placeAt(b3, target(b3).x, target(b3).y))!;
      const at = (d: Draft) => {
        const b = wordBoxes(input(d), slideOf(d, sid)).find((x) => x.key === k);
        const q = d.edit?.place['']?.[k];
        return b && { q, r: Object.values(placedBox(b, q)) };
      };
      const was = at(draft(edit))!;
      const other = sid === 'b1' ? 'b2' : 'b1';
      const one = addSlide(removeSlide(draft(edit), other), 'en');
      const now = at(one);
      if (one.seq!.length !== base.seq!.length || !now || JSON.stringify(now.q) !== JSON.stringify(was.q) || now.r.some((v, j) => Math.abs(v - was.r[j]) > 1.5)) fails.push(`${t.id}.${k}: ${other} out and in, the words are not where they were ${JSON.stringify([was, now])}`);
      const gone = removeSlide(draft(edit), sid);
      if (gone.edit?.place['']?.[k]) fails.push(`${t.id}.${k}: the place of a sample slide stayed`);
      const clean = addSlide(gone, 'en');
      if (slideOf(clean, sid) < 0 || clean.edit?.place['']?.[k]) fails.push(`${t.id}.${k}: the slide did not come back clean`);
      const own = { ...base.text, [k]: 'my own words' };
      const mine = draft(edit, own);
      const back = addSlide(removeSlide(mine, sid), 'en');
      if (back.text[k] !== 'my own words' || !back.edit?.place['']?.[k] || JSON.stringify(back.edit.place[''][k]) !== JSON.stringify(edit.place[''][k])) fails.push(`${t.id}.${k}: written words came back without their place`);
    }
    // ink and the ways out: a large word pushed into a corner of the first, middle and last slide
    const plain = draft();
    const home = input(plain);
    const files = await exportImages(home);
    const pics = async (list: typeof files) => Promise.all(list.map((f) => createImageBitmap(f.blob)));
    const exact = (s: ImageBitmap) => {
      const g = Object.assign(document.createElement('canvas'), { width: s.width, height: s.height }).getContext('2d', { willReadFrequently: true })!;
      g.drawImage(s, 0, 0);
      return new Uint32Array(g.getImageData(0, 0, s.width, s.height).data.buffer);
    };
    const alike = (a: Uint32Array, b: Uint32Array) => a.length === b.length && a.every((v, q) => v === b[q]);
    const homePics = (await pics(files)).map((p) => {
      const px = exact(p);
      p.close();
      return px;
    });
    const whole = (inp: RenderInput) => {
      const h = slideView(t, 0).h!;
      const c = Object.assign(document.createElement('canvas'), { width: pages * 360, height: h });
      renderFrame(c, inp, STILL_TIME);
      return c;
    };
    const stripHome = whole(home);
    const worded = Array.from({ length: pages }, (_, i) => i).filter((i) => free(home, i).length);
    for (const [n, i] of [worded[0], worded[Math.floor(worded.length / 2)], worded[worded.length - 1]].entries()) {
      const boxes = free(home, i).sort((a, b) => b.size - a.size);
      const b = boxes[0];
      if (!b) { fails.push(`${t.id} s${i}: no word to move`); continue; }
      let e = withPlace(home, b.key, placeAt(b, n === 1 ? 999 : -999, n === 1 ? -999 : 999));
      e = withPlace(home, b.key, resized({ ...home, edit: e }, b.key, b.size * 1.5));
      e = spun({ ...home, edit: e }, b.key, i);
      const edited = input({ ...plain, edit: e });
      const name = `${t.id}.${b.key} s${i}`;
      const out = await pics(await exportImages(edited));
      done.inks++;
      out.forEach((pic, j) => {
        if (alike(exact(pic), homePics[j]) === (j === i)) fails.push(`${name}: saved slide ${j} ${j === i ? 'does not show the move' : 'changed'}`);
      });
      const strip = whole(edited);
      const [sa, sb] = [strip, stripHome].map((c) => c.getContext('2d')!);
      for (let j = 0; j < pages; j++) {
        if (j === i) continue;
        const [x, y] = [sa, sb].map((g) => g.getImageData(j * 360, 0, 360, strip.height).data);
        let off = 0;
        for (let q = 0; q < x.length; q += 4) if (Math.abs(x[q] - y[q]) > 2 || Math.abs(x[q + 1] - y[q + 1]) > 2 || Math.abs(x[q + 2] - y[q + 2]) > 2) off++;
        if (off) fails.push(`${name}: ${off} pixels changed on slide ${j} of the strip`);
      }
      const alone = paint(edited, STILL_TIME, 360, slideView(t, i));
      const bare = paint(home, STILL_TIME, 360, slideView(t, i));
      const crop = Object.assign(document.createElement('canvas'), { width: 360, height: strip.height });
      crop.getContext('2d')!.drawImage(strip, -i * 360, 0);
      const ways: [keyof typeof done.worst, CanvasImageSource][] = [['strip', crop], ['image', out[i]]];
      if (!i) ways.push(['card', await createImageBitmap((await snapshot({ ...plain, edit: e }))!)]);
      for (const [what, pic] of ways) {
        const m = apart(pic, alone, [alone, bare]);
        const h = apart(pic, bare, [alone, bare]);
        done.worst[what] = Math.max(done.worst[what], m / (h || 1));
        if (!(m < h * 0.35)) fails.push(`${name} ${what}: ${m.toFixed(2)} from the slide alone, ${h.toFixed(2)} from the words at home`);
      }
      out.forEach((p) => p.close());
    }
  }
  return { line: `${done.templates} templates (${done.silent} without body words), ${done.inks} moved slides; worst difference from the slide alone as a share of the difference from home: ${Object.entries(done.worst).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(', ')}`, fails };
}

/** One slide's lookup of its words, never cached (each run has its own words), for every slide of the longest post: ms. */
function lookup() {
  const out: { id: string; ms: number; slide: number; fields: number }[] = [];
  let salt = 0;
  for (const t of TEMPLATES.filter((x) => x.seq && takesPlaces(x))) {
    let worst = { id: t.id, ms: 0, slide: 0, fields: 0 };
    for (const hindi of [false, true]) {
      const base = seqInput(t, t.seq!.max, hindi);
      const pages = slidesOf(t, base.seq!, base.text).length;
      wordBoxes(base, 0); // fonts and pictures of the first draw
      for (let i = 0; i < pages; i++) {
        const ms: number[] = [];
        let n = 0;
        for (let k = 0; k < 3; k++) {
          const input = { ...base, text: { ...base.text, unused: String(++salt) } }; // words never seen before, the same picture
          const before = placeStats.finds;
          const t0 = performance.now();
          n = wordBoxes(input, i).length;
          ms.push(performance.now() - t0);
          if (placeStats.finds === before) n = -1;
        }
        const mid = ms.sort((a, b) => a - b)[1];
        if (mid > worst.ms) worst = { id: t.id, ms: mid, slide: i, fields: n };
      }
    }
    out.push(worst);
  }
  return out.sort((a, b) => b.ms - a.ms).map((w) => `${w.id} ${w.ms.toFixed(1)} (slide ${w.slide + 1}, ${w.fields} fields)`);
}

Object.assign(window, { placeLab: { turns, lookup, carousels, use, moves, rules, sizes, outputs, sheet, sheet3b, shade, speed } });
