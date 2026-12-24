/* The "faces" test photos (faces/, see CREDITS.md there), handed to a design the way the app hands over a person's own photos. */
import LIST from './faces/faces.json';
import { analyse, refineFaces, wantsFaces } from '../../src/engine/focus';
import { probeSlots } from '../../src/engine/softphotos';
import type { Face, Img, PhotoInfo, Template } from '../../src/engine/types';

type B = [number, number, number, number];
/** `people`: faces counted by eye. `found`: boxes of the app's finder. `missed`: boxes set by hand for faces the finder did not see. */
type Entry = { id: string; w: number; h: number; people: number; found?: B[]; missed?: B[]; /** Boxes in `found`, by number, that are not a face. */ wrong?: number[]; /** Boxes the finder is less sure of, with the score last. Some are no face. */ maybe?: [...B, number][] };
export const FACES = LIST as unknown as Entry[];
const box = ([x, y, w, h]: B): Face => ({ x, y, w, h });
export const allFaces = (i: number) => [...(FACES[i].found ?? []).filter((_, k) => !FACES[i].wrong?.includes(k)), ...(FACES[i].missed ?? [])].map(box);

async function load(e: Entry): Promise<Img> {
  const el = new Image();
  el.src = `/qa/design-engine/faces/${e.id}.jpg`;
  await el.decode();
  const c = document.createElement('canvas');
  [c.width, c.height] = [e.w, e.h];
  c.getContext('2d')!.drawImage(el, 0, 0);
  const info = { ow: e.w, oh: e.h, state: 'pending', refine: 'idle', kind: 'none', faces: [], focus: null } as PhotoInfo;
  const img = { el: c, w: e.w, h: e.h, info } as Img;
  await analyse(info, img);
  return img;
}

/** Three boxes at made-up places, as sure as a box may be without counting. The same for the same `seed`. */
function falseFaces(seed: number): Face[] {
  let v = seed;
  const rnd = () => ((v = (v * 1103515245 + 12345) % 2147483648) / 2147483648);
  return [0, 1, 2].map(() => ({ x: rnd() * 0.75, y: rnd() * 0.75, w: 0.1 + rnd() * 0.15, h: 0.12 + rnd() * 0.15, score: 0.69 }));
}

/** `n` photos in list order; `input` gets them, and a photo the app would send to its face finder gets the finder's answer. */
export async function facePhotos(n: number, input: (photos: Img[]) => never, from = 0): Promise<Img[]> {
  const photos = await Promise.all(Array.from({ length: n }, (_, i) => load(FACES[(i + from) % FACES.length])));
  const first = input(photos) as { template: Template };
  const { vcrop } = probeSlots(first as never);
  const { template } = first;
  photos.forEach((p, i) => {
    const mode = (window as { facesMode?: string }).facesMode;
    const found = mode === 'known' ? allFaces((i + from) % FACES.length).sort((a, b) => b.w * b.h - a.w * a.h) : (FACES[(i + from) % FACES.length].found ?? []).map(box);
    const lies = Number(/^false(\d+)/.exec(mode ?? '')?.[1] ?? 0);
    const maybe = lies ? falseFaces(i * 31 + lies * 7919) : mode === 'known' || mode === 'sure' ? [] : (FACES[(i + from) % FACES.length].maybe ?? []).map(([x, y, w, h, score]) => ({ x, y, w, h, score }));
    if (!(found.length || maybe.length) || mode === 'off' || (mode !== 'known' && !wantsFaces(template, p.info!, vcrop[i] ?? 0))) return;
    Object.assign(p.info!, { maybe, refine: 'done' });
    if (!found.length) return void Object.assign(p.info!, { faces: [], kind: 'none', focus: null });
    const area = found.reduce((a, f) => a + f.w * f.h, 0);
    const mid = (k: (f: Face) => number) => found.reduce((a, f) => a + k(f) * f.w * f.h, 0) / area;
    Object.assign(p.info!, { faces: found, kind: 'face', refine: 'done', focus: { x: mid((f) => f.x + f.w / 2), y: mid((f) => f.y + f.h / 2) } });
  });
  return photos;
}

/** Runs the app's face finder on every test photo. */
export async function findAll() {
  const out: Entry[] = [];
  for (const e of FACES) {
    const img = await load(e);
    refineFaces(img.info!, img);
    while (img.info!.refine !== 'done') await new Promise((r) => setTimeout(r, 50));
    const maybe = (img.info!.maybe ?? []).map((f) => [f.x, f.y, f.w, f.h, f.score!].map((v) => Math.round(v * 1000) / 1000) as [...B, number]);
    out.push({ ...e, maybe: maybe.length ? maybe : undefined, found: img.info!.kind === 'face' ? img.info!.faces.map((f) => [f.x, f.y, f.w, f.h].map((v) => Math.round(v * 1000) / 1000) as B) : [] });
  }
  return out;
}
