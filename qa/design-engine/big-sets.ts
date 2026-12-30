/* The page behind big-sets.mjs. */
import { fontsReady } from '../../src/engine/fonts';
import { studyRecs } from '../../src/engine/luma';
import { samplesOf, defaultSeq, seqPages, seqText } from '../../src/engine/seq';
import { DEFAULT_TYPE } from '../../src/engine/typestyle';
import { renderFrame } from '../../src/engine/render';
import { areaOf, type Area } from '../../src/engine/design/pull';
import { compileLive } from '../../src/engine/design/register';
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

Object.assign(window, { api: { fonts: fontsReady, gaps, turn } });
