/* The page behind drag.mjs: every photo of a design is dragged, one at a time; its print and its place in it must then stay, whatever comes later. */
import { readPan, withCrop } from '../../src/engine/crop';
import { compileDesign, partsNow } from '../../src/engine/design/compile';
import { areaOf, lap } from '../../src/engine/design/pull';
import type { FreePart } from '../../src/engine/design/types';
import type { Design } from '../../src/engine/design/types';
import { studyRecs } from '../../src/engine/luma';
import { defaultSeq, slideList, slotMap } from '../../src/engine/seq';
import type { CropPick, Img, SeqSlide } from '../../src/engine/types';
import type { Draft } from '../../src/creator/draft';
import { addSlide, removeSlide, countedSpots } from '../../src/ui/seqEdit';
import { draw } from './show.ts';

type Rec = ReturnType<typeof studyRecs>[number];
/** Where the picture and its box sit, in the slide's own units. */
const spotOf = (r: Rec) => [r.e, r.f, r.x, r.y, r.w, r.h, r.bx, r.by, r.bw, r.bh];
/** The same spot, on whichever slide it is now. */
const same = (a: Rec, b: Rec) => {
  const [p, q] = [spotOf(a), spotOf(b)];
  const by = q[0] - p[0];
  return Math.abs(by - Math.round(by / 360) * 360) < 0.6 && p.every((v, i) => !i || Math.abs(v - q[i]) < 0.6);
};

/** The paper edge of a small print stops getting thinner at 5 (`rim` in parts.ts), so its photo is a little smaller than the print's own percent. */
const EDGE = 5;
/**
 * A print wider than its slide, with words on both sides: `pullBack` makes the whole print smaller. The person's place in it must be the same,
 * the print inside its own slide, and the box of an untouched print (`p` before, `q` after) made smaller by as much and in the same place.
 */
const shrunk = (was: Rec, now: Rec, p: Rec, q: Rec) => {
  const k = now.bw / was.bw;
  const mid = ((now.e % 360) + 360) % 360;
  const near = (a: number, b: number) => Math.abs(a - b) < 0.6;
  const turned = (Math.abs(now.a) * now.bw + Math.abs(now.b) * now.bh) / 2;
  // The same middle of the picture in the box, the same zoom over the least that fills the box, the picture not stretched.
  const zoom = (r: Rec) => r.w / Math.max(r.bw, (r.bh * r.w) / r.h);
  const samePicture = near(((was.bx + was.bw / 2 - was.x) / was.w) * now.w, now.bx + now.bw / 2 - now.x) && near(((was.by + was.bh / 2 - was.y) / was.h) * now.h, now.by + now.bh / 2 - now.y)
    && Math.abs(zoom(now) / zoom(was) - 1) < 0.005 && near((was.w / was.h) * now.h, now.w);
  // Both sides made smaller by the same print size: exactly, or by up to twice what the edge did not get thinner.
  const uneven = Math.abs(now.bh - was.bh * k);
  return k < 0.99 && samePicture && uneven < 0.6 + 2 * EDGE * (1 - k) * Math.abs(1 - was.bh / was.bw) && near(now.a, was.a) && near(now.b, was.b)
    && mid - turned > -1 && mid + turned < 361
    && near(q.bw / p.bw * was.bw, now.bw) && near(q.bw, now.bw) && near(q.bh, now.bh) && near(q.f, now.f) && near((((q.e - now.e) % 360) + 540) % 360, 180);
};

/**
 * A straight print with no size clear of the words: `pullBack` cuts it at the edge of its slide. It must keep its height and turn, end at that edge,
 * have the box of an untouched print (`p` before, `q` after), and still show the middle of the person's place, or as near to it as the picture goes.
 */
const cut = (was: Rec, now: Rec, p: Rec, q: Rec) => {
  const near = (a: number, b: number) => Math.abs(a - b) < 0.6;
  const mid = ((now.e % 360) + 360) % 360;
  const [left, right] = [mid - now.bw / 2, mid + now.bw / 2];
  // The person's middle, and where the picture's own sides stop it.
  const side = (at: number, size: number, box: number) => Math.max(box / 2 / size, Math.min(1 - box / 2 / size, at));
  const [u, v] = [(now.bx + now.bw / 2 - now.x) / now.w, (now.by + now.bh / 2 - now.y) / now.h];
  const [u0, v0] = [(was.bx + was.bw / 2 - was.x) / was.w, (was.by + was.bh / 2 - was.y) / was.h];
  return now.bw < was.bw - 1 && now.bw > 47 && near(now.bh, was.bh) && near(now.f, was.f) && near(now.a, was.a) && Math.abs(now.b) < 0.001
    && left > -1 && right < 361 && (near(left, 0) || near(right, 360))
    && near(p.bw, was.bw) && near(q.bw, now.bw) && near(q.bh, now.bh) && near((((q.e - now.e) % 360) + 540) % 360, 180)
    && near((was.w / was.h) * now.h, now.w) && near(u * now.w, side(u0, now.w, now.bw) * now.w) && near(v * now.h, side(v0, now.h, now.bh) * now.h);
};

/** The slides of `z` put in the order `first`, each slide's photos going with it. 
 *  A slide of words that "+" did not give back (it gives another layout) is put back itself, in the place of the one added. */
const inOrder = (z: Draft, first: SeqSlide[]): Draft => {
  const seq = z.seq as SeqSlide[];
  const to = first.map((f) => seq.find((q) => q.id === f.id) ?? f);
  const bodies = slotMap(z.tpl, seq).bodies;
  const span = bodies.map((b) => [b.start, b.start + b.count]);
  const move = <T,>(l: T[]) => (span.length ? [
    ...l.slice(0, span[0][0]),
    ...to.flatMap((q) => bodies.filter((b) => b.id === q.id).flatMap((b) => l.slice(b.start, b.start + b.count))),
    ...l.slice(span.at(-1)![1]),
  ] : l);
  return { ...z, seq: to, raw: move(z.raw), crop: move(z.crop) };
};

type Print = { a: ReturnType<typeof areaOf>; round: boolean };
/** As `printsOf` in pull.ts, and which are circles: the corners of a circle's box hide nothing. */
const printsOf = (parts: FreePart[]): Print[] => parts.flatMap((p) => (p.kind === 'photo' && p.frame !== 'full' && !p.blur ? [{ a: areaOf(p), round: p.frame === 'circle' && Math.abs(p.w - p.h) < 0.1 }] : []));
/** The share of the smaller print that is covered, the right one `dx` further right. Two circles: their real overlap. */
const lost = (l: Print, r: Print, dx: number) => {
  const b = { ...r.a, x0: r.a.x0 + dx, x1: r.a.x1 + dx };
  if (!l.round || !r.round) return lap(l.a, b);
  const [p, q] = [(l.a.x1 - l.a.x0) / 2, (b.x1 - b.x0) / 2];
  const d = Math.hypot((l.a.x0 + l.a.x1 - b.x0 - b.x1) / 2, (l.a.y0 + l.a.y1 - b.y0 - b.y1) / 2);
  if (d >= p + q) return 0;
  if (d <= Math.abs(p - q)) return 1;
  const part = (m: number, n: number) => m * m * Math.acos((d * d + m * m - n * n) / (2 * d * m));
  return (part(p, q) + part(q, p) - Math.sqrt((p + q - d) * (d + p - q) * (d - p + q) * (d + p + q)) / 2) / (Math.PI * Math.min(p, q) ** 2);
};

export async function drags(d: Design) {
  const t = compileDesign(d);
  const seq = defaultSeq(t.seq!);
  const first = await draw(t, 'faces', 1, seq);
  const raw = first.input.photos as Img[];
  const base = { tpl: t, seq, raw, crop: raw.map(() => 'auto' as CropPick), text: {}, spare: [] } as unknown as Draft;
  const recsOf = async (x: Draft) => {
    await draw(t, 'faces', 1, x.seq as SeqSlide[], x.raw.map((im, i) => withCrop(im ?? raw[i % raw.length], x.crop[i])));
    return studyRecs();
  };
  /** The print of photo `i` when no face is known and nothing was dragged. */
  const plain = async (y: Draft, i: number) => {
    const faces = raw.map((r) => r.info!.faces);
    raw.forEach((r) => (r.info!.faces = []));
    const r = (await recsOf({ ...y, crop: y.crop.map(() => 'auto' as CropPick) })).filter((q) => q.slot === i && q.movable).at(-1);
    raw.forEach((q, k) => (q.info!.faces = faces[k]));
    return r;
  };
  /** With the faces known: no print may lie over a neighbour's more than drawn (a move for a face may take 15 % more, `covers` in clear.ts), and "+" gives a photo spot. */
  const laps: string[] = [];
  const drawn = slideList(t, seq).map((p) => p.slide);
  const lapsOf = (what: string, y: Draft) => {
    const s = y.seq as SeqSlide[];
    const photos = y.raw.map((im, i) => withCrop(im ?? raw[i % raw.length], y.crop[i]));
    const list = slideList(t, s);
    const parts = list.map((_, i) => partsNow(t, s, photos, i));
    const most = (l: typeof parts[0], r: typeof parts[0]) => Math.max(0, ...printsOf(l).flatMap((a) => printsOf(r).map((b) => lost(a, b, 360))));
    list.slice(1).forEach((q, i) => {
      const [a, b] = [drawn.indexOf(list[i].slide), drawn.indexOf(q.slide)];
      const was = a + 1 === b ? most(partsNow(t, seq, raw, a), partsNow(t, seq, raw, b)) : 0.1;
      const now = most(parts[i], parts[i + 1]);
      if (now > was + 0.16) laps.push(`${what}: ${Math.round(now * 100)}% of a print lost where slide ${a + 1} meets slide ${b + 1}`);
    });
  };
  const plus = (what: string, y: Draft) => {
    const z = addSlide(y, 'en' as never);
    if (z !== y && z.raw.length === y.raw.length) laps.push(`${what}, one added: no photo spot on it`);
    lapsOf(`${what}, one added`, z);
  };
  lapsOf('as drawn', base);
  plus('as drawn', base);
  for (const b of seq) {
    const y = removeSlide(base, b.id);
    if (y === base) continue;
    lapsOf(`slide ${b.id} removed`, y);
    plus(`slide ${b.id} removed`, y);
  }
  const moved = new Set<string>();
  const bad: string[] = [...laps];
  const cases: string[] = [];
  let back = 0;
  let [checks, pulled, smaller, trimmed, dragged] = [0, 0, 0, 0, 0];
  const start = await recsOf(base);
  // Not the photo behind the whole post: it is as wide as the post, so its size follows the number of slides (ground-editor.mjs drags it).
  for (let slot = 0; slot < countedSpots(base); slot++) {
    const was = start.filter((r) => r.slot === slot && r.movable).at(-1);
    if (!was) continue;
    dragged++;
    if (was.at) moved.add(Object.keys(was.at).join());
    const at = start.reduce((all, r) => (r.slot === slot && r.at ? { ...all, ...r.at } : all), {});
    // As LiveCanvas starts a drag, then a draft kept and read back.
    const pan = readPan(JSON.parse(JSON.stringify({ z: (raw[slot].pan?.z ?? 1) * was.joinZ, u: (was.bx + was.bw / 2 - was.x) / was.w, v: (was.by + was.bh / 2 - was.y) / was.h, at: (window as { forget?: boolean }).forget ? {} : at })))!;
    const x: Draft = { ...base, crop: base.crop.map((c, i) => (i === slot ? pan : c)) };
    /** A shrunk print has its full size and place again when the draft is what it was: after undo, or with the slides back in order. */
    const again = async (how: string, y: Draft) => {
      const i = y.crop.indexOf(pan);
      const now = i < 0 ? undefined : (await recsOf(y)).filter((r) => r.slot === i && r.movable).at(-1);
      back++;
      if (!now || !same(was, now)) bad.push(`photo ${slot + 1}, ${how}: ${now ? `${Math.round((now.bw / was.bw) * 100)}% of its size` : 'gone'}`);
    };
    const look = async (what: string, y: Draft, order?: Draft) => {
      const i = y.crop.indexOf(pan);
      if (i < 0) return;
      checks++;
      const now = (await recsOf(y)).filter((r) => r.slot === i && r.movable).at(-1);
      if (now && same(was, now)) return;
      // A new neighbour's words come first: `pullBack` moves the print of an untouched photo there too, by as much.
      const [p, q] = [await plain(x, slot), await plain(y, i)];
      const gap = (a: Rec, b: Rec) => (((b.e - a.e) % 360) + 360) % 360;
      const shape = now && spotOf(was).every((v, k) => !k || Math.abs(v - spotOf(now)[k]) < 0.6);
      if (shape && !now.at && p && q && gap(p, q) > 0.6 && Math.abs(gap(p, now) - gap(p, q)) < 0.6) pulled++;
      else if (now && !now.at && p && q && (shrunk(was, now, p, q) || cut(was, now, p, q))) {
        if (cut(was, now, p, q)) trimmed++;
        else smaller++;
        cases.push(`photo ${slot + 1} on slide ${Math.floor(now.e / 360) + 1}, ${what}: ${Math.round((now.bw / was.bw) * 100)}% of its ${cut(was, now, p, q) ? 'width, cut at the join' : 'size'}`);
        await again(`${what}, then undo`, x);
        if (order) {
          await recsOf(y);
          await again(`${what}, slides back in their first order`, order);
        }
      }
      else bad.push(`photo ${slot + 1}, ${what}: ${now ? spotOf(was).map((v, k) => (spotOf(now)[k] - v).toFixed(1)).join(' ') : 'gone'}`);
    };
    await look('dragged', x);
    await look('a slide added', addSlide(x, 'en' as never));
    for (const b of seq) {
      const y = removeSlide(x, b.id);
      const z = addSlide(y, 'en' as never);
      const order = y === x ? undefined : inOrder(z, seq);
      await look(`slide ${b.id} removed`, y, order);
      await look(`slide ${b.id} removed, one added`, z, order);
    }
    // The finder answers late, or not at all.
    const info = raw.map((r) => r.info!.faces);
    raw.forEach((r) => (r.info!.faces = []));
    await look('no faces known', x);
    raw.forEach((r, i) => (r.info!.faces = info[i]));
  }
  return { dragged, moved: moved.size, checks, pulled, smaller, trimmed, back, cases, bad };
}
