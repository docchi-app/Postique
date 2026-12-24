/* The page behind arrange-sets.mjs: ten photo sets in every live design, today's order and crop against the arranged ones. */
import { arrange, spotsOf } from '../../src/engine/design/arrange';
import { partsNow } from '../../src/engine/design/compile';
import { roomOf } from '../../src/engine/design/pull';
import { readPhoto, type Reading } from '../../src/engine/design/read';
import { studyRecs } from '../../src/engine/luma';
import { loadFile } from '../../src/engine/photo';
import { SAMPLES } from '../../src/engine/samples';
import { defaultSeq } from '../../src/engine/seq';
import type { Face, Img, Template } from '../../src/engine/types';
import { DESIGNS } from '../../src/templates/designs';
import { LIVE } from '../../src/templates/designs';
import { FACES, allFaces } from './faces';
import { draw } from './show.ts';

/** `known`: boxes counted by eye (faces test photos); null: a sample, nothing to judge by. */
type Shot = { img: Img; r: Reading; known: Face[] | null };
type Change = (g: CanvasRenderingContext2D, w: number, h: number) => void;
async function shot(url: string, known: Face[] | null, change?: Change): Promise<Shot> {
  let blob = await (await fetch(url)).blob();
  if (change) {
    const b = await createImageBitmap(blob);
    const c = Object.assign(document.createElement('canvas'), { width: b.width, height: b.height });
    const g = c.getContext('2d')!;
    g.drawImage(b, 0, 0);
    change(g, c.width, c.height);
    blob = await new Promise((r) => c.toBlob((x) => r(x!), 'image/jpeg', 0.92));
  }
  const img = await loadFile(new File([blob], 'p.jpg', { type: blob.type }));
  return { img, r: await readPhoto(img, 20000), known };
}
const face = (i: number, change?: Change) => shot(`/qa/design-engine/faces/${FACES[i].id}.jpg`, allFaces(i), change);
const dark: Change = (g, w, h) => { g.fillStyle = 'rgba(0,0,0,0.78)'; g.fillRect(0, 0, w, h); };
const screen: Change = (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h * 0.12); g.fillRect(0, h * 0.72, w, h); g.fillStyle = '#222'; for (let y = 0.76; y < 0.95; y += 0.05) g.fillRect(w * 0.08, h * y, w * 0.7, h * 0.015); };
const again = (k: number): Change => (g, w, h) => g.drawImage(g.canvas, w * 0.01 * k, 0, w * 0.97, h * 0.97, 0, 0, w, h);

/** `only`: the sets wanted; the photos of the others are not read. */
export async function setsOf(only?: string[]): Promise<Record<string, Shot[]>> {
  const need = !only ? FACES.length : Math.max(...only.map((s) => (({ 1: 1, 3: 3, 8: 8, dark: 0, screenshots: 0, 'same moment': 8 }) as Record<string, number>)[s] ?? FACES.length));
  const all: Shot[] = [];
  for (let i = 0; i < need; i++) all.push(await face(i));
  const some = async (n: number, change: (i: number) => Change, name: string) => { const o: Shot[] = []; if (!only || only.includes(name)) for (let i = 0; i < n; i++) o.push(await face(i, change(i))); return o; };
  const moment = only && !only.includes('same moment') ? [] : [await face(0), await face(0, again(1)), await face(0, again(2)), ...all.slice(3, 8)];
  return {
    1: all.slice(0, 1), 3: all.slice(0, 3), 8: all.slice(0, 8), 20: all.slice(0, 20), dark: await some(6, () => dark, 'dark'),
    group: all.filter((_, i) => FACES[i].people >= 3), wide: all.filter((s) => s.r.shape > 1), upright: all.filter((s) => s.r.shape < 1),
    screenshots: await some(5, () => screen, 'screenshots'), 'same moment': moment,
  };
}

function faults(photos: Shot[], order: number[], words: { x0: number; y0: number; x1: number; y1: number }[], n: number) {
  const out = { cut: 0, join: 0, word: 0 };
  for (const r of studyRecs()) {
    // A blurred ground or repeat shows no face anyone could see cut: the engine does not count it either (price.ts).
    if (r.soft) continue;
    const known = r.slot < 0 ? null : photos[order[r.slot]].known;
    const tall = Math.max(0, ...(known ?? []).map((f) => f.h));
    for (const f of (known ?? []).filter((q) => q.h >= tall * 0.5)) {
      const [x, y, w, h] = [r.x + f.x * r.w, r.y + f.y * r.h, f.w * r.w, f.h * r.h];
      const [vx, vy, vr, vb] = [Math.max(x, r.bx), Math.max(y, r.by), Math.min(x + w, r.bx + r.bw), Math.min(y + h, r.by + r.bh)];
      const seen = (Math.max(0, vr - vx) * Math.max(0, vb - vy)) / (w * h);
      if (seen < 0.9) out.cut++;
      if (!seen) continue;
      const at = [[vx, vy], [vr, vy], [vx, vb], [vr, vb]].map(([a, b]) => [r.a * a + r.c * b + r.e, r.b * a + r.d * b + r.f]);
      const [x0, x1, y0, y1] = [Math.min(...at.map((p) => p[0])), Math.max(...at.map((p) => p[0])), Math.min(...at.map((p) => p[1])), Math.max(...at.map((p) => p[1]))];
      for (let j = 1; j < n; j++) if (x0 - 10 < j * 360 && x1 + 10 > j * 360) out.join++;
      if (words.some((q) => Math.min(x1, q.x1) - Math.max(x0, q.x0) > 2 && Math.min(y1, q.y1) - Math.max(y0, q.y0) > 2)) out.word++;
    }
  }
  return out;
}

type Count = ReturnType<typeof faults>;
const KEYS = ['cut', 'join', 'word'] as const;
/** Drawn by the app's own code and counted from what it drew. `known`: by the faces counted by eye; `found`: by those the app's finder saw. */
async function drawn(t: Template, photos: Shot[], order: number[], imgs: Img[]) {
  const seq = defaultSeq(t.seq!);
  const { c, n } = await draw(t, 'en', 1, seq, imgs);
  const words = Array.from({ length: n }, (_, i) => partsNow(t, seq, imgs, i).flatMap((p) => (p.kind === 'word' && !p.under ? [((q) => ({ ...q, x0: q.x0 + i * 360, x1: q.x1 + i * 360 }))(roomOf(p))] : []))).flat();
  return { c, known: faults(photos, order, words, n), found: faults(photos.map((p) => ({ ...p, known: p.r.faces })), order, words, n) };
}
async function both(id: string, photos: Shot[]) {
  const t = DESIGNS.find((d) => d.id === id)!;
  const seq = defaultSeq(t.seq!);
  const n = spotsOf(t, seq).length;
  const own = Array.from({ length: n }, (_, i) => i % photos.length);
  const t0 = performance.now();
  const a = arrange(t, seq, photos);
  const ms = performance.now() - t0;
  return { a, own, ms, before: await drawn(t, photos, own, own.map((i) => photos[i].img)), after: await drawn(t, photos, a.order, a.imgs) };
}

/** One line per set, and what is behind it. `only`: the names of the sets to do. */
export async function table(only?: string[]) {
  const lines: string[] = [];
  const sets = Object.entries(await setsOf(only)).filter(([name]) => !only || only.includes(name));
  for (const [name, photos] of sets) {
    const sum = Array.from({ length: 4 }, () => ({ cut: 0, join: 0, word: 0 }));
    const left: Record<string, number> = {};
    const notes: string[] = [];
    let [slow, moved] = [0, 0];
    for (const t of DESIGNS) {
      const { a, own, ms, before, after } = await both(t.id, photos);
      const four: Count[] = [before.known, after.known, before.found, after.found];
      four.forEach((f, k) => { for (const key of KEYS) sum[k][key] += f[key]; });
      for (const key of KEYS) {
        if (after.known[key] > before.known[key]) notes.push(`  WORSE ${t.id}: ${key} ${before.known[key]} -> ${after.known[key]} by eye (${before.found[key]} -> ${after.found[key]} by the finder)`);
        if (after.found[key] > before.found[key]) notes.push(`  WORSE ${t.id}: ${key} ${before.found[key]} -> ${after.found[key]} by the finder`);
      }
      // The engine's own count has to be the one read off the picture.
      for (const [f, list] of [[before.found, a.was], [after.found, a.left]] as const)
        for (const key of ['join', 'word', 'cut'] as const) { const e = list.find((q) => q.kind === key)?.slots.length ?? 0; if (e !== f[key]) notes.push(`  COUNT ${t.id}: ${key} engine ${e}, picture ${f[key]}`); }
      for (const f of a.left) left[f.kind] = (left[f.kind] ?? 0) + f.slots.length;
      const m = a.order.filter((p, i) => p !== own[i]).length;
      moved += m;
      slow = Math.max(slow, ms);
    }
    const [k0, k1, f0, f1] = sum.map((s) => `${s.cut}/${s.join}/${s.word}`);
    lines.push(`${name} (${photos.length}): by eye ${k0} -> ${k1} · by the finder ${f0} -> ${f1} · spots changed ${moved} · slowest ${Math.round(slow)} ms · left ${JSON.stringify(left)}`, ...notes);
  }
  return lines;
}
/** Every design with its own samples as a person's files: each spot that changes, and the faults before and after. */
export async function own() {
  const out: string[] = [];
  for (const d of LIVE as { id: string; samples: string[] }[]) {
    const t = DESIGNS.find((q) => q.id === d.id)!;
    const n = spotsOf(t, defaultSeq(t.seq!)).length;
    const photos: Shot[] = [];
    for (const s of d.samples.slice(0, n)) photos.push(await shot(`/samples/full/${SAMPLES[s as keyof typeof SAMPLES].file}.webp`, null));
    const a = arrange(t, defaultSeq(t.seq!), photos);
    const say = (l: typeof a.was) => l.map((f) => `${f.kind} ${f.slots.length}`).join(', ') || 'none';
    const moves = a.order.flatMap((p, i) => (p === i ? [] : [`${i + 1}<-${p + 1}`]));
    if (moves.length || a.left.length) out.push(`${d.id}: ${moves.join(' ') || 'no change'} · ${say(a.was)} -> ${say(a.left)}`);
  }
  return out.join('\n');
}
/** The weak designs of batch 1 with their own samples read as a person's files: before over after. */
export async function sheet(ids: string[]) {
  const rows: HTMLCanvasElement[] = [];
  for (const id of ids) {
    const d = (LIVE as { id: string; samples: string[] }[]).find((q) => q.id === id)!;
    const n = spotsOf(DESIGNS.find((t) => t.id === id)!, defaultSeq(DESIGNS.find((t) => t.id === id)!.seq!)).length;
    const photos: Shot[] = [];
    for (const s of d.samples.slice(0, n)) photos.push(await shot(`/samples/full/${SAMPLES[s as keyof typeof SAMPLES].file}.webp`, null));
    const { before, after } = await both(id, photos);
    rows.push(before.c, after.c);
  }
  const c = Object.assign(document.createElement('canvas'), { width: 1100, height: rows.length * 236 });
  const g = c.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  rows.forEach((r, i) => g.drawImage(r, 0, i * 236, (r.width * 225) / 450, 225));
  return c.toDataURL('image/jpeg', 0.85);
}
