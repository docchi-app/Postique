/*
 * Page side of qa/creator-proof.mjs: what qa/creator-lab.ts does not prove about moved words in Creator posts, mostly by pixels.
 * sides: a side handle wraps the words, also near the bottom. shade: moved words on a dark, a pale and a busy photo. files: the real
 * Share files and a motion file against the preview. history: undo and redo with the app's own hook. hide: Hide name off and on.
 */
import { createElement, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { TEMPLATES } from '../src/templates';
import { loadCreatorFonts } from '../src/creator/fonts';
import { creatorDraw } from '../src/creator/live';
import { renderDraft } from '../src/creator/share/render';
import { motionPlan, probeLadder } from '../src/engine/export';
import { homePieces, isLockedNow, hasSides, placeAt, placedBox, placeOf, placedPieces, pulled, resized, sameEdit, slidesOfKey, takesPlaces, widthRange, withPlace, withWraps, wordBoxes, type Box, type WordBox } from '../src/engine/placed';
import { renderFrame, slideView, STILL_TIME, type RenderInput } from '../src/engine/render';
import { shadesOf } from '../src/engine/shade';
import { sampleImg } from '../src/engine/samples';
import { seqPages } from '../src/engine/seq';
import type { Img } from '../src/engine/types';
import { DEFAULT_TYPE } from '../src/engine/typestyle';
import { draftInput } from '../src/ui/draftInput';
import { useHistory } from '../src/ui/history';
import type { Draft } from '../src/ui/Editor';
import { boxAt, creatorLab, draftFor, near, strings, type D } from './creator-lab.ts';

const T = (id: string) => TEMPLATES.find((x) => x.id === id)!;
type Kind = 'dark' | 'pale' | 'busy';
const photos = new Map<Kind, Img>();
/** A person's own photo (not a sample), 1800 px wide: dark, pale, or stripes of both. */
function photo(kind: Kind): Img {
  const old = photos.get(kind);
  if (old) return old;
  const c = Object.assign(document.createElement('canvas'), { width: 1800, height: 2400 });
  const g = c.getContext('2d')!;
  g.drawImage(sampleImg('mithai', 'full').el as HTMLCanvasElement, 0, 0, 1800, 2400);
  if (kind === 'busy') for (let i = 0; i < 24; i++) ((g.fillStyle = i % 2 ? 'rgba(12,10,20,.85)' : 'rgba(250,245,235,.85)'), g.fillRect(0, i * 100, 1800, 100));
  else ((g.fillStyle = kind === 'dark' ? 'rgba(20,10,14,.8)' : 'rgba(255,252,246,.8)'), g.fillRect(0, 0, 1800, 2400));
  const im: Img = { el: c, w: 1800, h: 2400 };
  photos.set(kind, im);
  return im;
}
/** The draft as the app has it, and the input the preview draws. */
async function app(id: string, n: number, hindi: boolean, kind: Kind): Promise<D> {
  const { d } = await draftFor(T(id), n, hindi);
  return { ...d, raw: d.raw.map(() => photo(kind)), filter: 'none', strength: 1, type: { ...DEFAULT_TYPE, pack: 'original' }, watermark: false } as unknown as D;
}
const preview = (d: D): RenderInput => ({ ...draftInput(d, true), photos: d.raw as Img[], watermark: false });
const movable = (i: RenderInput, slide: number) => wordBoxes(i, slide).filter((b) => !isLockedNow(i, b.key));
const paint = (i: RenderInput, slide: number, w = 1080) => {
  const v = slideView(i.template, slide);
  const c = Object.assign(document.createElement('canvas'), { width: w, height: Math.round((w * v.h!) / 360) });
  renderFrame(c, i, STILL_TIME, v);
  return c;
};
const put = (d: D, key: string, x: number, y: number, slide: number) => {
  const b = boxAt(preview(d), key, slide)!;
  return { ...d, edit: withPlace(d, key, placeAt(b, x, y, placeOf(d, key))) } as D;
};

/* ---------- side handles ---------- */
async function sides(id: string) {
  const fails: string[] = [];
  const n = { fields: 0, wrapped: 0, up: 0, noSides: 0 };
  for (const hindi of [false, true]) {
    const d = await app(id, Math.max(2, T(id).seq!.min), hindi, 'dark');
    const pages = seqPages(d.tpl.seq!, d.seq!, d.text);
    for (const slide of new Set([0, 1 % pages, pages - 1]))
      for (const b0 of movable(preview(d), slide)) {
        const key = b0.key;
        if (!hasSides(d.tpl, key)) { n.noSides++; continue; }
        n.fields++;
        for (const low of [false, true])
          for (const side of ['left', 'right'] as const) {
            const say = `${id} ${hindi ? 'hi' : 'en'} s${slide} ${key} ${low ? 'low' : 'high'} ${side}: `;
            const e = put(d, key, b0.area.x + 20, low ? 9999 : b0.area.y + 10, slide);
            const was = boxAt(preview(e), key, slide)!;
            const from = placedBox(was, placeOf(e, key));
            const range = widthRange(preview(e), key)!;
            const f = { ...e, edit: withPlace(e, key, pulled(preview(e), key, side, range.min, range)) } as D;
            const b = boxAt(preview(f), key, slide)!;
            const r = placedBox(b, placeOf(f, key));
            const rows = (x: WordBox) => new Set(x.pieces.map((q) => Math.round(q.y))).size;
            const grew = rows(b) > rows(was);
            if (grew) n.wrapped++;
            else if (from.w - range.min > 8) fails.push(say + `not wrapped at ${range.min.toFixed(0)} of ${from.w.toFixed(0)}`);
            const flat = (x: WordBox) => x.pieces.map((q) => q.text).join(' ').replace(/\s+/g, ' ');
            if (flat(b) !== flat(was)) fails.push(say + `words changed: "${flat(b)}" from "${flat(was)}"`);
            const k = r.w / b.w;
            if (!near(b.size * k, was.size * (from.w / was.w), 0.3)) fails.push(say + 'letter size changed');
            const end = b.area.y + b.area.h;
            // More rows grow away from the nearest words or edge (`pulled`): up, down or both, never leaving the area.
            if (r.y > from.y + 0.6 || r.y + r.h < from.y + from.h - 0.6 || r.y < b.area.y - 0.6 || r.y + r.h > end + 0.6) fails.push(say + `top ${from.y.toFixed(1)} to ${r.y.toFixed(1)}, bottom ${(from.y + from.h).toFixed(1)} to ${(r.y + r.h).toFixed(1)} of ${end}`);
            if (r.y < from.y - 0.6) n.up++;
            if (side === 'right' ? !near(r.x, from.x, 1) : !near(r.x + r.w, from.x + from.w, 1)) fails.push(say + 'the other side moved');
            const seen = strings(preview(f)).filter((x) => x.slide === slide);
            for (const [i, q] of placedPieces(b, placeOf(f, key)).entries())
              if (!seen.some((x) => x.text === b.pieces[i].text && near(x.x - slide * 360, q.x, 1) && near(x.y, q.y, 1))) fails.push(say + `row "${b.pieces[i].text}" drawn elsewhere`);
          }
      }
  }
  return { line: JSON.stringify(n), fails };
}

/* ---------- readable words ---------- */
const lin = (v: number) => (v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4);
const px = (c: HTMLCanvasElement) => c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
const light = (p: Uint8ClampedArray, i: number) => 0.2126 * lin(p[i]) + 0.7152 * lin(p[i + 1]) + 0.0722 * lin(p[i + 2]);
/** The words in the middle of the slide, larger, over its photo; where the letters are, against the ground right beside them. */
function contrastOf(d: D, slide: number, key: string) {
  const b = boxAt(preview(d), key, slide)!;
  const box = placedBox(b, placeOf(d, key));
  const on = paint(preview(d), slide, 720);
  // the same letters in ink only: the picture with the field's words taken out, against the drawn one without a shadow
  // (photos never seen before: a held frame keeps the last shadow of photos it knows)
  const off = paint({ ...preview(d), photos: d.raw.map((p) => ({ ...p!, src: {} as never })), edit: { ...d.edit!, live: true } }, slide, 720);
  const bare = paint(preview({ ...d, edit: withPlace(d, key, undefined), creator: { ...d.creator, show: { ...d.creator.show } } } as D), slide, 720);
  const [p, q, u] = [on, off, bare].map(px);
  const k = 2;
  let letters = 0, nl = 0, ground = 0, ng = 0;
  const W = 720;
  const ink = (x: number, y: number) => { const i = (y * W + x) * 4; return Math.abs(q[i] - u[i]) + Math.abs(q[i + 1] - u[i + 1]) + Math.abs(q[i + 2] - u[i + 2]) > 60; };
  for (let y = Math.max(4, Math.floor(box.y * k)); y < Math.min(on.height - 4, (box.y + box.h) * k); y++)
    for (let x = Math.max(4, Math.floor(box.x * k)); x < Math.min(W - 4, (box.x + box.w) * k); x++) {
      const i = (y * W + x) * 4;
      if (ink(x, y) && ink(x - 1, y) && ink(x + 1, y) && ink(x, y - 1) && ink(x, y + 1)) (letters += light(p, i)), nl++;
      else if (!ink(x, y) && (ink(x - 3, y) || ink(x + 3, y) || ink(x, y - 3) || ink(x, y + 3))) (ground += light(p, i)), ng++;
    }
  if (!nl || !ng) return null;
  const [l, g] = [letters / nl, ground / ng];
  return (Math.max(l, g) + 0.05) / (Math.min(l, g) + 0.05);
}
async function shade(id: string) {
  const fails: string[] = [];
  const n = { places: 0, dark: 0, light: 0, none: 0, least: 99 };
  for (const kind of ['dark', 'pale', 'busy'] as const)
    for (const hindi of [false, true]) {
      const d0 = await app(id, Math.max(1, T(id).seq!.min), hindi, kind);
      const pages = seqPages(d0.tpl.seq!, d0.seq!, d0.text);
      for (const slide of new Set([0, 1 % pages]))
        for (const b of movable(preview(d0), slide)) {
          let d = { ...d0, edit: withPlace(d0, b.key, resized(preview(d0), b.key, Math.max(b.size, 26))) } as D;
          d = put(d, b.key, 180 - b.w / 2, b.area.y + b.area.h * 0.4, slide);
          const i = preview(d);
          const s = shadesOf(withWraps(i), homePieces(withWraps(i))!.filter((p) => p.slide === slide))?.get(b.key);
          const c = contrastOf(d, slide, b.key);
          n.places++;
          n[s ?? 'none']++;
          if (c === null) continue;
          n.least = Math.min(n.least, c);
          if (c < 2.6) fails.push(`${id} ${kind} ${hindi ? 'hi' : 'en'} s${slide} ${b.key}: contrast ${c.toFixed(2)}, shadow ${s ?? 'none'}`);
        }
    }
  return { line: JSON.stringify({ ...n, least: +n.least.toFixed(2) }), fails };
}

/* ---------- files against the preview, by pixels ---------- */
/** Mean difference inside `box` (design units) when `b` is shifted by (dx, dy) pixels. */
function apart(a: HTMLCanvasElement, b: HTMLCanvasElement, box: Box, dx = 0, dy = 0) {
  const k = a.width / 360;
  const [p, q] = [px(a), px(b)];
  let sum = 0, n = 0;
  for (let y = Math.max(4, Math.round(box.y * k)); y < Math.min(a.height - 4, (box.y + box.h) * k); y++)
    for (let x = Math.max(4, Math.round(box.x * k)); x < Math.min(a.width - 4, (box.x + box.w) * k); x++) {
      const i = (y * a.width + x) * 4;
      const j = ((y + dy) * a.width + x + dx) * 4;
      sum += Math.abs(p[i] - q[j]) + Math.abs(p[i + 1] - q[j + 1]) + Math.abs(p[i + 2] - q[j + 2]);
      n += 3;
    }
  return sum / n;
}
/** Where the file has the words: the shift (pixels of 1080) with the least difference, and that difference. */
function shiftOf(a: HTMLCanvasElement, b: HTMLCanvasElement, box: Box) {
  let best = { dx: 0, dy: 0, d: Infinity };
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const d = apart(a, b, box, dx, dy); if (d < best.d) best = { dx, dy, d }; }
  return { ...best, here: apart(a, b, box) };
}
const as1080 = (src: CanvasImageSource, h: number) => {
  const c = Object.assign(document.createElement('canvas'), { width: 1080, height: h });
  c.getContext('2d')!.drawImage(src, 0, 0, 1080, h);
  return c;
};
const atFile = (c: HTMLCanvasElement) => (c.width === 1080 ? c : as1080(c, c.height / 2));
/** Words moved, sized, wrapped and lying on the photo, on the first and second slide. */
async function movedDraft(id: string, hindi: boolean) {
  let d = await app(id, Math.max(2, T(id).seq!.min), hindi, 'dark');
  const pages = seqPages(d.tpl.seq!, d.seq!, d.text);
  const spots: { slide: number; key: string }[] = [];
  for (let slide = 0; slide < Math.min(2, pages); slide++)
    for (const [i, b] of movable(preview(d), slide).filter((x) => !spots.some((s) => s.key === x.key)).slice(0, 2).entries()) {
      d = { ...d, edit: withPlace(d, b.key, resized(preview(d), b.key, b.size * 1.25)) } as D;
      d = put(d, b.key, i ? 60 : 30, b.area.y + b.area.h * (i ? 0.62 : 0.25), slide);
      spots.push({ slide, key: b.key });
    }
  return { d, spots, pages };
}
async function files(id: string, motion: boolean) {
  const fails: string[] = [];
  const line: string[] = [];
  const { d, spots, pages } = await movedDraft(id, false);
  const home = { ...d, edit: undefined } as D;
  const check = (what: string, file: HTMLCanvasElement, slide: number, limit: number) => {
    // at the file's own size: letters are set on whole pixels, so another size is up to 1 px different
    const [now, old] = [d, home].map((x) => atFile(paint(preview(x), slide, motion ? 1080 : 2160)));
    for (const s of spots.filter((x) => slidesOfKey(preview(d), x.key).includes(slide))) {
      const b = boxAt(preview(d), s.key, slide);
      if (!b) continue;
      const box = placedBox(b, placeOf(d, s.key));
      const m = shiftOf(now, file, box);
      const h = apart(old, file, box);
      line.push(`${what} s${slide} ${s.key} ${m.here.toFixed(2)}/${h.toFixed(2)}`);
      if (m.dx || m.dy) fails.push(`${id} ${what} s${slide} ${s.key}: words ${m.dx},${m.dy} px off`);
      if (m.here > limit || m.here > h * 0.5) fails.push(`${id} ${what} s${slide} ${s.key}: differs ${m.here.toFixed(2)} from the preview, ${h.toFixed(2)} from the words at home`);
    }
  };
  if (!motion) {
    const out = await renderDraft(d as Draft, d.creator.fmt);
    if (out.length !== pages) fails.push(`${id}: ${out.length} files for ${pages} slides`);
    for (const [i, f] of out.entries()) check('image', as1080(await createImageBitmap(f.blob), paint(preview(d), i).height), i, 4);
    return { line: line.join(', '), fails };
  }
  await probeLadder();
  const plan = motionPlan({ ...preview(d), creator: creatorDraw(d) });
  const out = await renderDraft(d as Draft, d.creator.fmt, { motion: true });
  for (const [k, list] of plan.clips.entries()) {
    const v = document.createElement('video');
    v.muted = true;
    v.src = URL.createObjectURL(out[k].blob);
    await new Promise((r, no) => ((v.onloadeddata = r), (v.onerror = () => no(new Error('the video does not play here')))));
    for (const [j, slide] of list.entries()) {
      // shortly before the frame hands over to the next: everything has come to rest
      const { changes, frames } = plan.sched[k];
      const start = j ? changes[j - 1].land : 0;
      const at = (Math.floor(start + ((changes[j]?.land ?? frames) - start) * 0.7) + 0.5) / 30;
      const seeked = new Promise((r) => (v.onseeked = r));
      v.currentTime = at;
      await seeked;
      check(`motion ${at.toFixed(1)}s`, as1080(v, paint(preview(d), slide).height), slide, 9);
    }
  }
  return { line: line.join(', '), fails };
}

/* ---------- undo and redo ---------- */
async function history(id: string) {
  const fails: string[] = [];
  let now = await app(id, 2, false, 'dark');
  let go!: ReturnType<typeof useHistory>;
  let set!: (fn: (d: Draft) => Draft) => void;
  const host = document.createElement('div');
  const root = createRoot(host);
  function Box() {
    const [d, s] = useState(now as Draft);
    const [slide, setSlide] = useState(0);
    go = useHistory(d, s, slide, setSlide);
    set = s;
    now = d as D;
    return null;
  }
  flushSync(() => root.render(createElement(Box)));
  const act = (fn: () => void) => flushSync(fn);
  const trail = [now];
  const step = (d: D) => (act(() => set(() => d)), trail.push(now));
  const first = movable(preview(now), 0)[0];
  if (!first) return { line: 'nothing here can move', fails };
  const key = first.key;
  step(put(now, key, 40, 60, 0));
  step(put(now, key, 90, 200, 0));
  step({ ...now, edit: withPlace(now, key, resized(preview(now), key, 40)) } as D);
  const range = hasSides(now.tpl, key) ? widthRange(preview(now), key) : null;
  if (range) step({ ...now, edit: withPlace(now, key, pulled(preview(now), key, 'right', (range.min + range.max) / 2, range)) } as D);
  const last = movable(preview(now), 1 % seqPages(now.tpl.seq!, now.seq!, now.text)).find((b) => b.key !== key);
  if (last) step(put(now, last.key, 60, 300, 1));
  step({ ...now, creator: { ...now.creator, type: { ...now.creator.type, size: 'L' } } } as D);
  step({ ...now, edit: withPlace(now, key, undefined) } as D);
  const pics = trail.map((d) => px(paint(preview(d), 0, 360)));
  const eq = (i: number, what: string) => {
    const p = px(paint(preview(now), 0, 360));
    if (!sameEdit(now.edit, trail[i].edit) || p.some((v, k) => v !== pics[i][k])) fails.push(`${id} ${what} step ${i}: not the same`);
  };
  for (let i = trail.length - 2; i >= 0; i--) (act(() => void go.undo()), eq(i, 'undo'));
  if (go.canUndo) fails.push(`${id}: more steps than changes`);
  for (let i = 1; i < trail.length; i++) (act(() => void go.redo()), eq(i, 'redo'));
  if (go.canRedo) fails.push(`${id}: redo left over`);
  root.unmount();
  return { line: `${trail.length - 1} steps there and back`, fails };
}

/* ---------- Hide name ---------- */
async function hide(id: string) {
  const fails: string[] = [];
  let n = 0;
  let gone = 0;
  for (const hindi of [false, true]) {
    const d0 = await app(id, 2, hindi, 'dark');
    const pages = seqPages(d0.tpl.seq!, d0.seq!, d0.text);
    let d = d0;
    const own: { key: string; slide: number }[] = [];
    for (let s = 0; s < pages; s++) for (const b of movable(preview(d0), s)) if (!own.some((o) => o.key === b.key)) (own.push({ key: b.key, slide: s }), (d = put(d, b.key, 70, b.area.y + b.area.h * 0.5, s)));
    const pic = (x: D, s: number) => px(paint(preview(x), s, 360));
    const same = (a: Uint8ClampedArray, b: Uint8ClampedArray) => a.every((v, i) => v === b[i]);
    for (const f of new Set(own.map((o) => o.key.replace(/^b\d+\./, '').replace(/@.*/, '')))) {
      const off = { ...d, creator: { ...d.creator, show: { ...d.creator.show, [f]: false } } } as D;
      const back = { ...off, creator: { ...off.creator, show: { ...off.creator.show, [f]: true } } } as D;
      // hidden with no places at all must give the same picture as hidden with a place only for this field
      const only = own.filter((o) => o.key.replace(/^b\d+\./, '').replace(/@.*/, '') === f);
      for (const { key, slide } of only) {
        const lone = { ...off, edit: withPlace({ ...off, edit: undefined }, key, placeOf(d, key)) } as D;
        const say = `${id} ${hindi ? 'hi' : 'en'} ${key}: `;
        n++;
        if (!same(pic(back, slide), pic(d, slide))) fails.push(say + 'shown again, not where it was');
        if (wordBoxes(preview(off), slide).some((b) => b.key === key)) continue; // this switch does not hide it here
        gone++;
        if (!same(pic(lone, slide), pic({ ...off, edit: undefined } as D, slide))) fails.push(say + 'hidden, but the picture still changes');
      }
    }
  }
  return { line: `${n} words, ${gone} of them hidden by their switch`, fails };
}

/** Contact sheet: wide enough to judge. Rows of `ids`, each: first slides with moved words on a photo of its own. */
async function sheet(ids: string[], kind: Kind, hindi: boolean) {
  const W = 540;
  const cells: HTMLCanvasElement[] = [];
  for (const id of ids) {
    let d = await app(id, Math.max(1, T(id).seq!.min), hindi, kind);
    const slide = seqPages(d.tpl.seq!, d.seq!, d.text) > 1 ? 1 : 0;
    for (const [i, b] of movable(preview(d), slide).slice(0, 2).entries()) {
      d = { ...d, edit: withPlace(d, b.key, resized(preview(d), b.key, Math.max(b.size * 1.2, 26))) } as D;
      d = put(d, b.key, 180 - b.w / 2, b.area.y + b.area.h * (i ? 0.55 : 0.3), slide);
    }
    cells.push(paint(preview(d), slide, W));
  }
  const h = Math.max(...cells.map((c) => c.height));
  const out = Object.assign(document.createElement('canvas'), { width: (W + 12) * cells.length, height: h });
  cells.forEach((c, i) => out.getContext('2d')!.drawImage(c, i * (W + 12), 0));
  return out.toDataURL('image/jpeg', 0.85).split(',')[1];
}

const parts = { sides, shade, images: (id: string) => files(id, false), motion: (id: string) => files(id, true), history, hide };
const creatorProof = {
  ready: async () => { await loadCreatorFonts(); await document.fonts.ready; },
  list: () => creatorLab.list().filter((id) => takesPlaces(T(id))),
  run: (part: keyof typeof parts, id: string) => parts[part](id),
  sheet,
};
Object.assign(window, { creatorProof });
