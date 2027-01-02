/* The page behind big-sets.mjs. */
import { fontsReady } from '../../src/engine/fonts';
import { studyRecs } from '../../src/engine/luma';
import { samplesOf, defaultSeq, seqPages, seqText } from '../../src/engine/seq';
import { DEFAULT_TYPE } from '../../src/engine/typestyle';
import { renderFrame } from '../../src/engine/render';
import { areaOf, type Area } from '../../src/engine/design/pull';
import { compileLive } from '../../src/engine/design/register';
import { pageSets } from '../../src/engine/design/pages';
import { pickOrder, viewOf } from '../../src/engine/design/arrange';
import { loadSample, sampleImg } from '../../src/engine/samples';
import { WAITING } from '../../src/templates/designs';
import type { Img, Template, SeqSlide } from '../../src/engine/types';
import { FACES, facePhotos } from './faces';

const WAIT = compileLive(WAITING);

/** The strip with these photos, and where each photo's frame landed (strip places), by photo number. */
async function strip(t: Template, seq: SeqSlide[], make: (input: (p: Img[]) => never) => Promise<Img[]>) {
  const text = seqText(t, seq, 'en');
  await t.ready?.({});
  await t.ready?.(text);
  const input = (photos: Img[]) => ({ template: t, photos, text, accent: t.accents[0], watermark: false, type: DEFAULT_TYPE, seq }) as never;
  const photos = await make(input);
  const c = document.createElement('canvas');
  [c.width, c.height] = [360 * seqPages(t.seq!, seq), 450];
  renderFrame(c, input(photos), 9);
  const boxes = new Map<number, Area>();
  for (const r of studyRecs().filter((q) => q.slot >= 0)) {
    const at = [[r.bx, r.by], [r.bx + r.bw, r.by], [r.bx, r.by + r.bh], [r.bx + r.bw, r.by + r.bh]].map(([x, y]) => [r.a * x + r.c * y + r.e, r.b * x + r.d * y + r.f]);
    boxes.set(r.slot, { x0: Math.min(...at.map((p) => p[0])), x1: Math.max(...at.map((p) => p[0])), y0: Math.min(...at.map((p) => p[1])), y1: Math.max(...at.map((p) => p[1])) });
  }
  return { c, boxes };
}

/** The parts of the slides in `seq`, in strip places, as drawn by the designer: photos in their order, and words. */
function drawn(t: Template, seq: SeqSlide[]) {
  const photos: Area[] = [];
  const words: Area[] = [];
  // The two designs have only photos and words, so the JSON needs no opening of shortcuts. A cover, then slide v + 1 of the file for each of `seq`, then the end.
  const d = (WAITING as { id: string; slides: { parts: Parameters<typeof areaOf>[0][] }[] }[]).find((x) => x.id === t.id)!;
  const at = [0, ...seq.map((b) => b.v + 1), d.slides.length - 1];
  // The app numbers photos from the cover, then the end, then the slides between.
  [0, at.length - 1, ...at.slice(1, -1).map((_, i) => i + 1)].forEach((i) => {
    for (const p of d.slides[at[i]].parts) {
      if (p.kind !== 'photo' && p.kind !== 'word') continue;
      const a = areaOf(p);
      (p.kind === 'photo' ? photos : words).push({ ...a, x0: a.x0 + i * 360, x1: a.x1 + i * 360 });
    }
  });
  return { photos, words };
}

/** Over every turn of the test faces: for each photo across a join and each photo or word beside it, the least room, and the moves made. */
async function gaps(ids: string[]) {
  const out: string[] = [];
  for (const t of WAIT.filter((d) => !ids.length || ids.includes(d.id))) {
    const seq = defaultSeq(t.seq!);
    const { photos: was, words } = drawn(t, seq);
    const worst = new Map<string, { least: number; most: number; turn: number; drawn: number }>();
    const moves = new Map<number, Set<number>>();
    for (let from = 0; from < FACES.length; from++) {
      const { boxes } = await strip(t, seq, (input) => facePhotos(samplesOf(t, seq).length, input, from));
      for (const [k, a] of boxes) {
        const join = [...Array(seq.length + 1)].some((_, j) => was[k].x0 < (j + 1) * 360 - 2 && was[k].x1 > (j + 1) * 360 + 2);
        if (!join) continue;
        if (!moves.has(k)) moves.set(k, new Set());
        moves.get(k)!.add(Math.round(a.x0 - was[k].x0));
        const others = [...[...boxes].filter(([j]) => j !== k).map(([j, b]) => [`photo ${j + 1}`, b, was[j]] as const), ...words.map((w, j) => [`words ${j + 1}`, w, w] as const)];
        for (const [name, b, bWas] of others) {
          if (b.y0 >= a.y1 || b.y1 <= a.y0) continue;
          const room = Math.max(b.x0 - a.x1, a.x0 - b.x1);
          if (room > 60) continue;
          const key = `${k + 1} / ${name}`;
          const old = worst.get(key);
          if (!old || room < old.least) worst.set(key, { least: room, most: 0, turn: from, drawn: Math.max(bWas.x0 - was[k].x1, was[k].x0 - bWas.x1) });
        }
      }
    }
    for (const [k, m] of moves) out.push(`${t.id} photo ${k + 1} (slide ${Math.floor(was[k].x0 / 360) + 1}): moves ${[...m].sort((a, b) => a - b).join(' ')}`);
    for (const [key, w] of worst) out.push(`${t.id} photo ${key}: drawn ${Math.round(w.drawn)}, least ${Math.round(w.least)} (turn ${w.turn})`);
  }
  return out;
}

/** The strip of one turn of the test faces, small. */
async function turn(id: string, from: number) {
  const t = WAIT.find((d) => d.id === id)!;
  const seq = defaultSeq(t.seq!);
  const { c } = await strip(t, seq, (input) => facePhotos(samplesOf(t, seq).length, input, from));
  const small = Object.assign(document.createElement('canvas'), { width: c.width * 0.75, height: c.height * 0.75 });
  small.getContext('2d')!.drawImage(c, 0, 0, small.width, small.height);
  return small.toDataURL('image/jpeg', 0.85);
}

/** The strip of the design's own samples (m = 0), or of the first `m` test faces in the app's first page set for m photos, in the order picked. */
async function row(t: Template, m: number) {
  const seq = m ? pageSets(t, m)[0] : defaultSeq(t.seq!);
  if (!seq) return null;
  const ids = samplesOf(t, seq);
  const { c, boxes } = await strip(t, seq, async (input) => {
    if (!m) return Promise.all(ids.map(async (id) => (await loadSample(id, 'full', true), sampleImg(id, 'full') as Img)));
    const order = pickOrder(viewOf(t, seq), m);
    const own = await facePhotos(Math.min(m, ids.length), input);
    return Array.from({ length: ids.length }, (_, s) => own[order[s] ?? s % own.length]);
  });
  return { c, boxes, ids, pages: c.width / 360 };
}

/** Where each photo landed, with its sample: slide, x and y on that slide, size. */
async function spots(id: string) {
  const r = (await row(WAIT.find((d) => d.id === id)!, 0))!;
  return [...r.boxes].sort((a, b) => a[0] - b[0]).map(([k, b]) => {
    const page = Math.floor((b.x0 + b.x1) / 720);
    return `photo ${k + 1}: slide ${page + 1}, x ${Math.round(b.x0 - page * 360)} y ${Math.round(b.y0)}, ${Math.round(b.x1 - b.x0)}x${Math.round(b.y1 - b.y0)}, ${r.ids[k]}`;
  });
}

/** The first page set for 1 to 18 photos: the slides of the file between cover and end, by number. */
async function sets(id: string) {
  const t = WAIT.find((d) => d.id === id)!;
  return Array.from({ length: 18 }, (_, i) => `${i + 1} photos: ${pageSets(t, i + 1)[0]?.map((b) => b.v + 2).join(' ') ?? 'cannot hold them'}`);
}

/** Strips one under another: 0 is the design's samples, a number that many test faces. A dark line marks each join. */
async function picture(id: string, counts: number[], width = 2400) {
  const t = WAIT.find((d) => d.id === id)!;
  const rows = [];
  for (const m of counts) rows.push(await row(t, m));
  const scale = width / Math.max(...rows.map((r) => r?.c.width ?? 360));
  const c = Object.assign(document.createElement('canvas'), { width, height: Math.ceil(rows.length * (450 * scale + 36)) });
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  rows.forEach((r, i) => {
    const y = i * (450 * scale + 36);
    g.fillStyle = '#000';
    g.font = '20px sans-serif';
    g.fillText(`${counts[i] ? `${counts[i]} test photos` : 'samples'}, ${r ? `${r.pages} slides` : 'cannot hold them'}`, 6, y + 25);
    if (!r) return;
    g.drawImage(r.c, 0, y + 36, r.c.width * scale, 450 * scale);
    for (let p = 1; p < r.pages; p++) g.fillRect(p * 360 * scale - 1, y + 20, 2, 16);
  });
  return c.toDataURL('image/jpeg', 0.82);
}

Object.assign(window, { api: { fonts: fontsReady, gaps, turn, spots, sets, picture } });
