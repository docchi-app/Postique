/*
 * One Creator feed card: a still of a template drawn with the shop's kit and photos, as a small JPEG (cached by thumbs.ts).
 * Job templates get the kit's Look and `creator` args; the older Creator templates (tips, drop ...) get the kit's photos in place of their samples.
 */
import { keepCovers } from '../engine/luma';
import { frameSize, renderFrame, STILL_TIME, type RenderInput } from '../engine/render';
import { defaultGrid } from '../engine/layout';
import { isCarousel, SLIDE_W, type Img, type Template } from '../engine/types';
import type { Fmt, Kit, Look } from './contract';
import { SHARP_PX } from './live';
import { ALL_VARIANTS, JOBS } from './jobs';
import { loadCreatorFonts } from './fonts';
import { openingGreet } from './festivalDays';

const W = 440;

/** Which job and format a template id is; undefined for every other template. */
export function jobOfTemplate(id: string) {
  const v = ALL_VARIANTS.find((x) => x.id === id);
  return v ? { job: JOBS[v.job], fmt: v.fmt } : undefined;
}

/** Photos for the slots: the kit's, cycled; none leaves the slots to their placeholders. */
const slotPhotos = (t: Template, photos: Img[]): Img[] => (photos.length ? Array.from({ length: Math.max(1, t.slots) }, (_, i) => photos[i % photos.length]) : []);

let fontsLate = false;

export async function cardThumb(t: Template, kit: Kit, photos: Img[], look?: Look): Promise<Blob | null> {
  // Tiro / Mukta / Kalam are drawn on these cards (lazy: Personal never loads them). Give them a moment so most stills are right the first time; with no network
  // (or slow files) draw with the fallback face anyway: CreatorFeed puts "fonts arrived" in the cache key, so the cards are drawn again once they are in.
  if (fontsLate) void loadCreatorFonts().then((ok) => ok && (fontsLate = false));
  else {
    const late = Symbol();
    const r = await Promise.race([loadCreatorFonts().catch(() => false), new Promise<symbol>((res) => setTimeout(() => res(late), 800))]);
    // Waited once and they were not in: the next stills do not wait again (one wait per start, not per card).
    if (r === late) fontsLate = true;
  }
  const job = jobOfTemplate(t.id);
  const slots = slotPhotos(t, photos);
  const input: RenderInput = {
    template: t,
    photos: slots,
    // the Festival card opens on the same greeting as its post
    text: { ...Object.fromEntries(t.fields.map((f) => [f.key, f.value])), ...(job?.job.id === 'cr-fest' ? { greet: openingGreet(kit.lang === 'hi') } : {}) },
    accent: t.accents[0],
    watermark: false,
    grid: defaultGrid(t),
    creator: job
      ? { kit, look: look ?? job.job.defaults(kit), fmt: job.fmt as Fmt, sharp: slots.map((i) => (i.info?.ow ?? 0) >= SHARP_PX), preview: true }
      : undefined,
  };
  const f = frameSize(t, input.grid?.layout);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = Math.round((W * f.h) / f.w);
  keepCovers(() => renderFrame(c, input, STILL_TIME, isCarousel(t) ? { x: 0, w: SLIDE_W } : undefined));
  return new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.84));
}
