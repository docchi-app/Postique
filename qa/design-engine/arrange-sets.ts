/* The page behind arrange-sets.mjs: ten photo sets in every live design, the photos as picked, slide by slide, against the arranged ones. */
import { arrange, pickOrder, spotsOf, viewOf } from '../../src/engine/design/arrange';
import { partsNow } from '../../src/engine/design/compile';
import { roomOf } from '../../src/engine/design/pull';
import { readPhoto, type Reading } from '../../src/engine/design/read';
import { studyRecs } from '../../src/engine/luma';
import { loadFile } from '../../src/engine/photo';
import { defaultSeq } from '../../src/engine/seq';
import type { Face, Img, SeqSlide, Template } from '../../src/engine/types';
import { DESIGNS } from '../../src/templates/designs';
import { faultRows, forAny, inOrder, rankOne, rankSteps, type Ranked } from '../../src/engine/design/rank';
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
  const own = pickOrder(viewOf(t, seq), photos.length);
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

/** Behind best.mjs: which design comes first when only the best `k` are arranged, for every k, against all arranged. `draws`: seeds of random sets of 3 to 20 photos. */
export async function firsts(only: string[], draws: number[]) {
  const sets = Object.entries(only.length ? await setsOf(only) : {}).filter(([name]) => only.includes(name));
  const all = draws.length ? (await setsOf(['20']))[20] : [];
  for (const seed of draws) {
    let x = seed * 7919 + 1;
    const next = () => (x = (x * 48271) % 2147483647) / 2147483647;
    const mixed = all.map((p) => ({ p, at: next() })).sort((a, b) => a.at - b.at).map((q) => q.p);
    sets.push([`draw ${seed}`, mixed.slice(0, 3 + Math.floor(next() * 18))]);
  }
  return sets.map(([name, photos]) => {
    let early: Ranked | undefined;
    let steps = 0;
    const t0 = performance.now();
    let ms = 0;
    const run = rankSteps(DESIGNS, photos, undefined, (r) => { early = r; ms = performance.now() - t0; });
    while (!early && !run.next().done) steps++;
    const judged = inOrder(DESIGNS.map((t) => rankOne(t, photos, true)));
    const made = new Map(judged.map((r) => [r.tpl.id, rankOne(r.tpl, photos)!]));
    const full = inOrder(DESIGNS.map((t) => made.get(t.id) ?? null));
    const of = (r?: Ranked) => (r ? { id: r.tpl.id, score: r.score.map((v) => +v.toFixed(3)) } : null);
    return { name, photos: photos.length, early: of(early), steps, ms: Math.round(ms), full: of(full[0]), by: judged.map((_, k) => of(inOrder(judged.map((r, i) => (i <= k ? made.get(r.tpl.id)! : r)))[0])) };
  });
}
/** The rule before pages.ts: middle slides go, the last first. */
function lastFirst(t: Template, m: number): SeqSlide[] | null {
  let seq = defaultSeq(t.seq!);
  for (;;) {
    const s = spotsOf(t, seq);
    if (s.length * 2 < m) return null;
    if (s.length <= m * 2 && s.filter((q) => q.large).length <= m) return seq;
    const at = Math.max(-1, ...seq.flatMap((b, i) => (t.seq!.body[b.v].slots ? [i] : [])));
    if (seq.length <= t.seq!.min || at < 0) return null;
    seq = seq.filter((_, i) => i !== at);
  }
}
export async function shots() {
  const sets = await setsOf(['3', '20']);
  const out: { name: string; note: string; url: string }[] = [];
  for (const m of [3, 4]) for (const t of forAny(DESIGNS)) {
    const photos = m === 3 ? sets['3'] : sets['20'].slice(0, 4);
    const now = rankOne(t, photos);
    if (!now) continue;
    const was = lastFirst(t, m);
    const old = was && arrange(t, was, photos);
    const a = old && (await draw(t, 'en', 1, was!, old.imgs)).c;
    const b = (await draw(t, 'en', 1, now.seq, now.made.imgs)).c;
    const c = document.createElement('canvas');
    c.width = Math.max(a?.width ?? 0, b.width); c.height = b.height * 2 + 20;
    const g = c.getContext('2d')!; g.fillStyle = '#888'; g.fillRect(0, 0, c.width, c.height);
    if (a) g.drawImage(a, 0, 0);
    g.drawImage(b, 0, b.height + 20);
    const nums = (s: SeqSlide[] | null) => (s ? s.map((q) => q.v + 1).join('') : 'none');
    out.push({ name: `${m}-${t.id}`, note: `${nums(was)} -> ${nums(now.seq)} faults ${old ? faultRows(old.left) : '-'} -> ${faultRows(now.made.left)}`, url: c.toDataURL('image/jpeg', 0.85) });
  }
  return out;
}
