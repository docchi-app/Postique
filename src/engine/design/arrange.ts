/*
 * Which photo goes in which spot of a design. The person's own order is the answer unless a photo has to move to put a real fault
 * right. Pure: same photos, same answer. Nothing in the live app calls this yet.
 */
import { repeats, slideList } from '../seq';
import { HARD } from '../quality';
import { SLIDE_W, type Img, type SeqSlide, type Template } from '../types';
import { partsNow } from './compile';
import { isWhite, pictureOf } from './parts';
import { priceSlide, type Priced } from './price';
import { alike, type Reading } from './read';
import type { PhotoPart } from './types';

/** A photo spot: its slide, its share of the slide, the shape of its picture, and whether it shows its photo large. */
export type Spot = { slide: number; share: number; shape: number; large: boolean; /** See PhotoPart. */ group?: string };
export type Shot = { img: Img; r: Reading };

/** One per photo slot, by slot number. A photo shown twice counts by its biggest sharp print; one only ever shown as a blur has no share. */
export function spotsOf(tpl: Template, seq: SeqSlide[]): Spot[] {
  const out: Spot[] = [];
  slideList(tpl, seq).forEach(({ slide, slots }, i) => {
    const shots = partsNow(tpl, seq, [], i).filter((p): p is PhotoPart => p.kind === 'photo');
    slide.spots?.forEach((s, k) => {
      const [p, at] = [shots[k], slots[s.photo]];
      const q = pictureOf(p);
      const share = p.blur ? 0 : Math.min(1, (p.w * p.h) / (360 * 450));
      if (!out[at] || share > out[at].share) out[at] = { slide: i, share, shape: q.w / q.h, large: !s.small && !p.blur, group: p.group };
    });
  });
  return out;
}

/**
 * What can be wrong, worst first, and how much one counts. `cut`: a face the print's edge cuts. `hid`: one covered or cut by its shape.
 * `join`: one on the line between two slides. `word`: one in the room of words. `cover`, `large`: a soft or dark photo on the cover, or
 * in the largest spot; a dark one (hardly anything seen) in any large spot. `twice`: the same photo in one more large spot. `blur`: that spot shows it as a blur, having no white paper to turn
 * grey on. `next`: a photo shown large beside itself, on one slide or on two side by side. `twins`: look-alikes, or small prints of one photo, there.
 */
export const WORTH = { cut: 3, hid: 3, twice: 3, blur: 2, join: 2, next: 1.5, cover: 2, large: 2, word: 1, twins: 1 };
export type Kind = keyof typeof WORTH;
const KINDS = Object.keys(WORTH) as Kind[];
/** `slots`: one entry for each fault of the kind. */
export type Fault = { kind: Kind; slots: number[] };
/** `doubt`: the cut, joined and worded boxes that may be no face; `away`: how much of the photos the spots cut off. Neither is worth a move, but no move may add to them: the finder misses faces. */
type Count = Record<Kind, number[]> & { doubt: [number, number, number]; away: number };

const total = (c: Count) => KINDS.reduce((s, k) => s + c[k].length * WORTH[k], 0);
const noWorse = (a: Count, b: Count) => KINDS.every((k) => k === 'next' || k === 'twins' || a[k].length <= b[k].length) && a.next.length + a.twins.length <= b.next.length + b.twins.length && a.doubt.every((v, i) => v <= b.doubt[i]) && a.away <= b.away + 0.02 && a.blur.every((i) => b.blur.includes(i));
const listOf = (c: Count): Fault[] => KINDS.flatMap((kind) => (c[kind].length ? [{ kind, slots: c[kind] }] : []));

/** The slots as the post is read, slide by slide: `[v]` is the slot at view place v. Slots themselves are numbered cover, end, then the middle slides. */
export const viewOf = (tpl: Template, seq: SeqSlide[]): number[] => [...new Set(slideList(tpl, seq).flatMap((s) => s.slots))];

/** The photos as picked, slide by slide, by slot number: photo v mod m at view place v. */
export function pickOrder(view: number[], m: number): number[] {
  const out: number[] = [];
  view.forEach((s, v) => (out[s] = v % m));
  return out;
}

/**
 * `order[slot]`: the photo in that slot. `imgs[slot]`: the same photo as it should be cropped there. `unused`: for the tray, as picked.
 * `was`: the faults of the order it began with. `left`: those no order found puts right, for choosing between designs.
 * `doubt`: in the order given, the cut, joined and worded boxes that may be no face. `moved`: photos shown whose first view place is not the one they began with.
 * `clearer`: every spot that had a soft or dark photo is a big one and now holds a better one, so that the line may say so.
 */
export type Arranged = { order: number[]; unused: number[]; imgs: Img[]; was: Fault[]; left: Fault[]; doubt: [number, number, number]; moved: number; clearer: boolean };

/** Pixels of one slide in the saved file. */
const SAVED = 2160 * 2700;

/** How many of the likeliest moves are worked out in full each time. */
const LOOK = 6;
/** How many slides may be worked out in full after the first look: nearly all the time goes there. A number, not a clock, so the answer is the same on every phone. */
const MOST = 30;

/**
 * `stay`: only judge the order it begins with, many times faster. `begin[slot]`: the photo each slot begins with; left out: the photos as picked.
 * `held`: slots that keep their photo; it is moved nowhere else either.
 */
export type How = { stay?: boolean; begin?: number[]; held?: number[] };
export function arrange(tpl: Template, seq: SeqSlide[], shots: Shot[], { stay = false, begin, held = [] }: How = {}): Arranged {
  if (!shots.length) return { order: [], unused: [], imgs: [], was: [], left: [], doubt: [0, 0, 0], moved: 0, clearer: false };
  const spots = spotsOf(tpl, seq);
  const list = slideList(tpl, seq);
  const [n, m] = [spots.length, shots.length];
  const same = shots.map((a) => shots.map((b) => a === b || alike(a.r, b.r)));
  const poor = shots.map(({ r }) => r.soft || r.light === 'dark');
  /** Hardly anything of it is seen: not to be shown big anywhere. */
  const dim = shots.map(({ r }) => r.light === 'dark');
  const top = Math.max(...spots.map((s) => s.share));
  /** The slot behind each photo of each slide that would turn into a blur as a repeat. */
  const bare = list.map(({ slide, slots }, i) => partsNow(tpl, seq, [], i).filter((p): p is PhotoPart => p.kind === 'photo').map((p, k) => (p.blur || isWhite(p) ? -1 : slots[slide.spots![k].photo])));
  const blurs = (blur: ReturnType<typeof repeats>) => bare.flatMap((b, i) => b.filter((s, k) => s >= 0 && blur[i]?.[k]));
  /** Those the design itself shows as a blur, whatever the photos. */
  const meant = new Set(blurs(repeats(list, spots.map(() => ({ el: {} }) as Img))));
  /** Each slide with the photos it holds is worked out once; `quick` once for each photo in each spot. */
  const known = new Map<string, Priced>();
  let full = 0;
  const keep = (key: string, make: () => Priced) => {
    let hit = known.get(key);
    if (!hit) known.set(key, (hit = make()));
    return hit;
  };
  const count = (order: number[], quick = false): Count => {
    const imgs = order.map((p) => shots[p].img);
    const blur = new Set(order).size < n ? repeats(list, imgs) : [];
    const slides = list.flatMap(({ slots }, i) => quick
      ? [...new Set(slots)].map((s) => keep(`${i}/${s}/${order[s]}`, () => { const one: Img[] = []; one[s] = imgs[s]; return priceSlide(tpl, seq, one, i, true); }))
      : [keep([i, ...slots.map((s) => order[s]), blur[i]?.map(Number).join('')].join(), () => { full++; return priceSlide(tpl, seq, imgs, i); })]);
    const out = { ...Object.fromEntries(KINDS.map((k) => [k, []])), doubt: [0, 0, 0], away: 0 } as unknown as Count;
    out.blur = [...new Set(blurs(blur))].filter((s) => !meant.has(s));
    const words = slides.flatMap((s) => s.words);
    for (const f of slides.flatMap((s) => s.faces)) {
      const add = (kind: 'cut' | 'hid' | 'join' | 'word') => { if (f.sure) out[kind].push(f.slot); else out.doubt[kind === 'join' ? 1 : kind === 'word' ? 2 : 0]++; };
      if (f.cut) add('cut');
      else if (f.hid) add('hid');
      if (f.gone) continue;
      for (let j = 1; j < list.length; j++) if (f.x0 - 10 < j * SLIDE_W && f.x1 + 10 > j * SLIDE_W) add('join');
      if (words.some((w) => Math.min(f.x1, w.x1) - Math.max(f.x0, w.x0) > 2 && Math.min(f.y1, w.y1) - Math.max(f.y0, w.y0) > 2)) add('word');
    }
    spots.forEach((s, i) => {
      if (!s.share) return;
      out.away += (1 - Math.min(shots[order[i]].r.shape / s.shape, s.shape / shots[order[i]].r.shape)) * s.share;
      // A single post is all cover: there only the largest spot counts.
      if (poor[order[i]] && s.slide === 0 && list.length > 1) out.cover.push(i);
      if ((poor[order[i]] && s.share > top - 0.01) || (dim[order[i]] && s.large)) out.large.push(i);
      for (let j = 0; j < i; j++) if (spots[j].share && Math.abs(s.slide - spots[j].slide) < 2 && same[order[i]][order[j]]) out[order[i] === order[j] && (s.large || spots[j].large) ? 'next' : 'twins'].push(i);
      if (s.large && spots.some((q, j) => j < i && q.large && order[j] === order[i])) out.twice.push(i);
    });
    return out;
  };

  const view = viewOf(tpl, seq);
  const first = begin ?? pickOrder(view, m);
  // Photos in no spot wait in the tray, at the end of `own`.
  const own = [...first, ...shots.flatMap((_, p) => (first.includes(p) ? [] : [p]))];
  /** The view place of each slot; the tray comes after the last. */
  const place = own.map((_, i) => (i < n ? view.indexOf(i) : i));
  /** The first view place of each photo; none: not shown. */
  const firstAt = (all: number[]) => { const at: number[] = []; all.forEach((p, i) => (at[p] = Math.min(at[p] ?? Infinity, place[i]))); return at; };
  const home = firstAt(own);
  /** A photo the person has dragged or put in its spot was placed for it, so it stays there. */
  const fixed = shots.map(({ img }, p) => !!img.pan || held.some((s) => own[s] === p));
  /** The others keep to their group. The tray belongs to the unmarked spots. */
  const homes = shots.map((_, p) => new Set(own.flatMap((q, i) => (q === p ? [spots[i]?.group] : []))));
  const may = (i: number, p: number) => fixed[p] ? false : i >= n ? homes[p].has(undefined) : homes[p].has(spots[i].group);
  const used = (all: number[]) => all.slice(0, n);
  /*
   * A soft or dark photo never goes from a small print, or from the tray, to a large one. The one print on a cover does not count as small:
   * a poor photo has to leave it. (The count of faults does not see this: it knows the largest spot only, and a soft photo may sit in others.)
   */
  const alone = spots.filter((s) => s.slide === 0).length === 1;
  const small = spots.map((s) => !s.large && !(alone && s.slide === 0));
  const little = shots.map((_, p) => poor[p] && !used(own).some((q, i) => q === p && !small[i]));
  const grown = (all: number[]) => used(all).some((p, i) => little[p] && spots[i].large);
  const start = count(used(own));
  const most = stay ? 0 : full + MOST;
  const moved = (all: number[]) => all.reduce((s, p, i) => s + (i < n && p !== own[i] ? 1 : 0), 0);
  /** How far photos have come from their own places: between equals, near is better. */
  const far = (all: number[]) => all.reduce((s, p, i) => s + (i < n && m >= n ? Math.abs(home[p] - place[i]) : 0), 0);
  let [best, now] = [own, start];
  for (let round = 0; round < 2 * n && total(now) && full < most; round++) {
    const bad = new Set(KINDS.flatMap((k) => now[k]));
    // A look-alike or a repeat can be put right from either end.
    for (const i of [...now.twins, ...now.next, ...now.twice, ...now.blur]) spots.forEach((_, j) => j < i && same[best[i]][best[j]] && bad.add(j));
    let pick: { all: number[]; c: Count; rank: number[] } | null = null;
    const tries: { all: number[]; rank: number[] }[] = [];
    const look = (all: number[]) => tries.push({ all, rank: [total(count(used(all), true)), moved(all), far(all)] });
    const check = (all: number[]) => {
      const c = count(used(all));
      if (!noWorse(c, start) || total(c) >= total(now) || grown(all)) return;
      const rank = [total(c), moved(all), far(all)];
      const d = pick ? rank.map((v, k) => v - pick!.rank[k]).find((v) => v) : -1;
      if (d !== undefined && d < 0) pick = { all, c, rank };
    };
    for (const i of [...bad].sort((a, b) => a - b)) {
      if (fixed[best[i]]) continue;
      for (let j = 0; j < best.length; j++) {
        if (best[i] === best[j] || (bad.has(j) && j < i) || !may(i, best[j]) || !may(j, best[i])) continue;
        const all = [...best];
        [all[i], all[j]] = [all[j], all[i]];
        look(all);
      }
      // Too few photos: any may show again, as long as each still shows once.
      if (m < n && best.filter((p) => p === best[i]).length > 1) for (let p = 0; p < m; p++) if (p !== best[i] && may(i, p)) look(best.map((q, j) => (j === i ? p : q)));
    }
    tries.sort((a, b) => a.rank.map((v, k) => v - b.rank[k]).find((v) => v) ?? 0);
    for (let i = 0; i < tries.length && full < most && (i < LOOK || (!pick && i < LOOK * 3)); i++) {
      // The quick look is nearly right: when it says the rest are no better, they are left.
      if (pick && tries[i].rank[0] >= (pick as { rank: number[] }).rank[0]) break;
      check(tries[i].all);
    }
    if (!pick) break;
    ({ all: best, c: now } = pick as { all: number[]; c: Count });
  }
  // A later move can make an earlier one needless: whatever can go home for nothing goes home.
  for (let i = 0; i < n; i++) {
    if (best[i] === own[i]) continue;
    const j = best.findIndex((p, k) => p === own[i] && p !== own[k] && may(k, best[i]));
    if (j < 0) continue;
    const all = [...best];
    [all[i], all[j]] = [all[j], all[i]];
    const c = count(used(all));
    if (moved(all) < moved(best) && noWorse(c, start) && total(c) <= total(now) && !grown(all)) [best, now] = [all, c];
  }
  const order = used(best);
  const ends = firstAt(order);
  /** Too few pixels for the spot: it gets the "may look soft" hint, so it is not the clearer one. */
  const tiny = (p: number, s: Spot) => {
    const { img, r } = shots[p];
    const pixels = (img.info?.ow ?? img.w) * (img.info?.oh ?? img.h) * Math.min(r.shape / s.shape, s.shape / r.shape);
    return Math.sqrt((s.share * SAVED) / pixels) > HARD;
  };
  const clearer = [...start.cover, ...start.large].every((i) => spots[i].large && !poor[order[i]] && !tiny(order[i], spots[i]) && order.every((p, j) => p !== own[i] || spots[j].share <= spots[i].share + 0.01));
  return {
    order, unused: shots.flatMap((_, p) => (order.includes(p) ? [] : [p])), imgs: order.map((p) => shots[p].img),
    was: listOf(start), left: listOf(now), doubt: now.doubt, moved: ends.filter((v, p) => v !== home[p]).length, clearer,
  };
}
