/* The page behind fit-shots.mjs: every neutral design that holds 3 or 4 photos of people, as the app would make it. */
import { readPhoto } from '../../src/engine/design/read';
import { forAny, rankOne, type Ranked } from '../../src/engine/design/rank';
import { loadFile } from '../../src/engine/photo';
import { DESIGNS } from '../../src/templates/designs';
import { draw } from './show.ts';

const PEOPLE = {
  group: '/public/samples/full/selfie-best.c1355e.jpg',
  couple: '/public/samples/full/call-them-wave.c6bf03.jpg',
  close: '/qa/design-engine/review-people/close.jpg',
  side: '/qa/design-engine/review-people/side.jpg',
};
const HINDI = ['d-sea-line', 'd-window-seat', 'd-one-long-sentence'];

async function shot(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  const img = await loadFile(new File([await res.blob()], 'p.jpg', { type: 'image/jpeg' }));
  return { img, r: await readPhoto(img, 20000) };
}

/** One picture for `m` photos: per design a plain name, then its slides in one row, 1080 wide. */
export async function sheet(m: 3 | 4) {
  const shots = await Promise.all(Object.values(PEOPLE).slice(0, m).map(shot));
  const notes = [`${m}: faces found per photo ${shots.map((s) => s.r.faces.length).join(',')}`];
  const rows: { name: string; c: HTMLCanvasElement }[] = [];
  for (const t of forAny(DESIGNS)) {
    const made: Ranked | null = rankOne(t, shots);
    if (!made) continue;
    const name = DESIGNS.find((d) => d.id === t.id)!.name;
    notes.push(`${m} ${t.id}: pages ${made.seq.map((b) => b.v + 1).join('')} left ${made.made.left.map((f) => `${f.kind}:${f.slots.join('.')}`).join(' ') || '-'}`);
    for (const set of HINDI.includes(t.id) ? (['en', 'hindi'] as const) : (['en'] as const))
      rows.push({ name: set === 'en' ? name : `${name}, in Hindi`, c: (await draw(t, set, 1, made.seq, made.made.imgs)).c });
  }
  const HEAD = 56, GAP = 28, W = 1080;
  const tall = (c: HTMLCanvasElement) => Math.round((c.height * W) / c.width);
  const out = Object.assign(document.createElement('canvas'), { width: W, height: rows.reduce((n, r) => n + HEAD + tall(r.c) + GAP, 0) });
  const g = out.getContext('2d')!;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, W, out.height);
  g.imageSmoothingQuality = 'high';
  let y = 0;
  for (const r of rows) {
    g.fillStyle = '#111';
    g.font = '600 32px system-ui, sans-serif';
    g.textBaseline = 'middle';
    g.fillText(r.name, 16, y + HEAD / 2 + 4);
    g.drawImage(r.c, 0, y + HEAD, W, tall(r.c));
    y += HEAD + tall(r.c) + GAP;
  }
  return { url: out.toDataURL('image/jpeg', 0.9), notes };
}
