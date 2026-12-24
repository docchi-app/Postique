/* Which photo goes in which spot of a design, and what its crop has to keep. Pure: same readings, same answer. Nothing in the live app calls this yet. */
import { slideList } from '../seq';
import type { Face, Img, SeqSlide, Template } from '../types';
import { partsNow } from './compile';
import { pictureOf } from './parts';
import { alike, type Reading } from './read';
import type { PhotoPart } from './types';

/** A photo spot: its slide, its share of the slide, and the shape of its picture. */
export type Spot = { slide: number; share: number; shape: number };

/** One per photo slot, by slot number. A photo shown twice counts by its biggest sharp print. */
export function spotsOf(tpl: Template, seq: SeqSlide[]): Spot[] {
  const out: Spot[] = [];
  slideList(tpl, seq).forEach(({ slide, slots }, i) => {
    const shots = partsNow(tpl, seq, [], i).filter((p): p is PhotoPart => p.kind === 'photo');
    slide.spots?.forEach((s, k) => {
      const [p, at] = [shots[k], slots[s.photo]];
      if (!p || p.blur) return;
      const q = pictureOf(p);
      const share = Math.min(1, (p.w * p.h) / (360 * 450));
      if (!out[at] || share > out[at].share) out[at] = { slide: i, share, shape: q.w / q.h };
    });
  });
  return out;
}

/** The share of a photo its spot cuts away. */
export const loss = (photo: number, spot: number) => 1 - Math.min(photo / spot, spot / photo);

function cost(spots: Spot[], ph: Reading[], order: number[], same: boolean[][]) {
  const top = Math.max(...spots.map((s) => s.share));
  let sum = 0;
  spots.forEach((s, i) => {
    const p = ph[order[i]];
    const poor = (p.soft ? 1 : 0) + (p.light === 'fine' ? 0 : 0.6);
    sum += loss(p.shape, s.shape) * (0.4 + s.share) + poor * s.share * 1.5;
    if (p.soft && s.share > top - 0.01) sum += 20;
    if (s.slide === 0) sum += poor * 4 - (p.faces?.length ? 0.3 : 0) - Math.min(1, Math.max(0, p.sharp) / 1000) * 0.2;
    for (let j = 0; j < i; j++) {
      const far = Math.abs(s.slide - spots[j].slide);
      if (far < 2 && same[order[i]][order[j]]) sum += far ? 0.8 : 1.5;
    }
  });
  return sum;
}

/** `order[slot]`: the photo in that slot (repeated only when there are fewer photos than spots). `unused`: for the tray. */
export function arrange(spots: Spot[], photos: Reading[]): { order: number[]; unused: number[] } {
  if (!photos.length) return { order: [], unused: [] };
  const same = photos.map((a) => photos.map((b) => a === b || alike(a, b)));
  // Photos past the last spot wait in the tray until a swap brings them in.
  const all = Array.from({ length: Math.max(spots.length, photos.length) }, (_, i) => i % photos.length);
  let best = cost(spots, photos, all, same);
  for (let again = true, round = 0; again && round < 20; round++) {
    again = false;
    for (let i = 0; i < spots.length; i++)
      for (let j = i + 1; j < all.length; j++) {
        [all[i], all[j]] = [all[j], all[i]];
        const c = cost(spots, photos, all, same);
        if (c < best - 1e-9) [best, again] = [c, true];
        else [all[i], all[j]] = [all[j], all[i]];
      }
  }
  return { order: all.slice(0, spots.length), unused: all.slice(spots.length) };
}

/** Where a head most likely is in an upright photo with no face found (people seen from behind). */
export const HEAD: Face = { x: 0.34, y: 0.16, w: 0.32, h: 0.2 };

/**
 * A copy of the photo for the live crop code (crop.ts, place.ts). Upright with no face: a head is taken to be at `HEAD`.
 * Wide with no face: shown from its middle, not its top, so a room is not mostly ceiling. The photo's own `info` is not changed.
 */
export function forCrop(img: Img, r: Reading): Img {
  if (!img.info || img.pan || img.bias || r.faces?.length) return img;
  if (r.shape < 1) return { ...img, info: { ...img.info, state: 'done', kind: 'face', faces: [HEAD], maybe: [], focus: { x: 0.5, y: 0.26 }, ease: undefined } };
  return { ...img, bias: 'centre' };
}
