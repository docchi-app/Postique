/* The page behind fit-shots.mjs: every neutral design that holds 3 or 4 photos of people, as the app would make it. */
import { readPhoto } from '../../src/engine/design/read';
import { forAny, rankOne, type Ranked } from '../../src/engine/design/rank';
import { loadFile } from '../../src/engine/photo';
import { compileLive } from '../../src/engine/design/register';
import { OFFERED, WAITING } from '../../src/templates/designs';
const WAIT = compileLive(WAITING);
const DESIGNS = [...WAIT, ...OFFERED];
import { draw } from './show.ts';

const SETS: Record<string, string[]> = {
  people: ['/public/samples/full/selfie-best.c1355e.jpg', '/public/samples/full/call-them-wave.c6bf03.jpg', '/public/samples/full/selfie-thumb.b9dcfc.jpg', '/public/samples/full/selfie-pout.f897b7.jpg', '/public/samples/full/move-in-keys.b93b42.jpg', '/public/samples/full/shore-hug.51cbec.jpg', '/public/samples/full/walk-go.c21a73.jpg', '/public/samples/full/sunset-tall.bc6274.jpg'],
  day: ['/public/samples/full/shore-hug.51cbec.jpg', '/public/samples/full/move-in-kiss.64243d.jpg', '/public/samples/full/walk-go.c21a73.jpg', '/public/samples/full/shore-blanket.78a3e5.jpg', '/public/samples/full/sunset-tall.bc6274.jpg'],
};
const HINDI = ['d-sea-line', 'd-window-seat', 'd-one-long-sentence'];

async function shot(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  const img = await loadFile(new File([await res.blob()], 'p.jpg', { type: 'image/jpeg' }));
  return { img, r: await readPhoto(img, 20000) };
}

/** One picture for `m` photos: per design a plain name, then its slides in one row, 1080 wide. */
export async function sheet(m: number, set: string, only = '') {
  const shots = await Promise.all(SETS[set].slice(0, m).map(shot));
  const notes = [`${set} ${m}: faces found per photo ${shots.map((s) => s.r.faces.length).join(',')}`];
  const rows: { name: string; c: HTMLCanvasElement }[] = [];
  for (const t of forAny(DESIGNS)) {
    if (only && !t.id.includes(only)) continue;
    const made: Ranked | null = rankOne(t, shots);
    if (!made) continue;
    const name = DESIGNS.find((d) => d.id === t.id)!.name + (WAIT.some((d) => d.id === t.id) ? ', new' : '');
    notes.push(`${m} ${t.id}: pages ${made.seq.map((b) => b.v + 1).join('')} left ${made.made.left.map((f) => `${f.kind}:${f.slots.join('.')}`).join(' ') || '-'}`);
    for (const set of HINDI.includes(t.id) ? (['en'] as const) : (['en'] as const))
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
