/*
 * Creator Offer (cr-offer): 9:16 Status, the beat Reel and the 4:5 post (AC-B1). A big serif number touches the shop's frame ring, never the photo.
 * Drawn from the live kit (name, colour, WhatsApp number) with the Look the draft carries (style, size, frame, swatch).
 * The Reel is a W2 beat template: no cuts of its own (`noCuts`), the template paints the drop on bar 2 and the end card on the last bar; the audio is
 * the music/v1 default track for the kit's kind (offerMusic.ts), set by createCreatorDraft.
 */
import type { DrawArgs, Template } from '../../engine/types';
import { grain } from '../../engine/draw';
import { PX, type FrameId } from '../../creator/contract';
import { JOBS } from '../../creator/jobs';
import { themeOf } from '../../creator/oklch';
import { W } from '../../creator/strings-b2';
import { creatorOf } from './stubs';
import { themeX } from './b2theme';
import type { Photo } from './b2glue';
import { drawOffer, type OfferReel } from './offerDraw';
import { offerCopyOf, isHindi } from './offerCopy';
import { DROP_BEAT, OFFER_FRAMES, type OfferFmt } from './offerLayout';
import { FPS } from '../../engine/beat/types';
import type { BeatPlanSpec } from '../../engine/beat/types';

/** The Reel plan: no photo cuts (the template paints its own changes), one bar of end card; accents on the bar; Short only (an offer is a few seconds long). */
export const OFFER_BEAT: BeatPlanSpec = { cutEvery: { short: 2, long: 2 }, outroBeats: { short: 4, long: 4 }, accents: 'bar', autoPref: 'flash', noCuts: true, lengths: ['short'], stillBeat: 1 };

const fields = [
  { key: 'big', label: W.en.big, labelHi: W.hi.big, value: '', placeholder: W.en.bigHint },
  { key: 'title', label: W.en.title, labelHi: W.hi.title, value: '', placeholder: W.en.titleHint },
  { key: 'ends', label: W.en.ends, labelHi: W.hi.ends, value: '', placeholder: W.en.endsHint },
  { key: 'kicker', label: W.en.kicker, labelHi: W.hi.kicker, value: '', placeholder: W.en.kickerHint },
];

/** The frame a post draws: the Look's, if an Offer offers it, else the kit's own signature turned into an Offer frame. */
function frameOf(a: { look: { frame: FrameId }; kit: Parameters<(typeof JOBS)['cr-offer']['defaults']>[0] }): FrameId {
  return (OFFER_FRAMES as FrameId[]).includes(a.look.frame) ? a.look.frame : JOBS['cr-offer'].defaults(a.kit).frame;
}

/** What the Reel clock says, in seconds, from the compiled plan (drop = beat 4, the end card = the plan's outro). */
function reelOf(a: DrawArgs): OfferReel | undefined {
  const b = a.beat;
  if (!b) return undefined;
  const tm = b.timing;
  const f = (i: number) => tm.beatFrames[Math.min(i, tm.beatFrames.length - 1)] / FPS;
  return { drop: f(DROP_BEAT), beat: (f(DROP_BEAT) - f(0)) / DROP_BEAT, bar: (4 * (f(DROP_BEAT) - f(0))) / DROP_BEAT, endAt: tm.outroFrame / FPS, endLen: (tm.frames - tm.outroFrame) / FPS };
}

function make(id: string, fmt: OfferFmt): Template {
  const post = fmt === 'feed45';
  const reel = fmt === 'reel916';
  return {
    id,
    format: post ? 'carousel' : 'story',
    ...(post ? { pages: 1 } : {}),
    light: true,
    name: reel ? 'Offer Reel' : post ? 'Offer post' : 'Offer',
    nameHi: reel ? 'ऑफ़र रील' : post ? 'ऑफ़र पोस्ट' : 'ऑफ़र',
    categories: ['shops'],
    slots: 3,
    // The Short plan with no music: 5 bars of 1.6 s (cutEvery 2 → a 0.4 s beat).
    duration: reel ? 8 : 6,
    ...(reel ? { beat: OFFER_BEAT } : {}),
    fields,
    accents: ['#B5506B'],
    samples: ['mithai', 'cake-candles', 'thali'],
    draw(a) {
      const cd = creatorOf(a, 'cr-offer', fmt);
      const th = themeX(themeOf(cd.kit, cd.look), cd.look);
      const frame = frameOf(cd);
      const photos: Photo[] = a.photos.map((img, i) => ({ img, sharp: !!cd.sharp[i] }));
      const { ctx } = a;
      ctx.save();
      // design units (360 wide) → the mockup's px at 1080
      ctx.scale(1 / PX, 1 / PX);
      drawOffer(ctx, { fmt, size: cd.look.size, frame, theme: th, hi: isHindi(cd.kit), copy: offerCopyOf(cd.kit, a.text), photos, preview: !!cd.preview, t: a.beat ? a.beat.f / FPS : 99, reel: reelOf(a) });
      ctx.restore();
      grain(ctx, th.dark ? 0.08 : 0.055, 360, post ? 450 : 640);
    },
  };
}

/**
 * Job.copy for the checker (qa/creator-check.mjs fills a post with `fields + copy(kit)`): a FILLED Offer, so the layout is tested with a number, a line and a date.
 * It is NOT what a new post starts with: a new Offer starts empty ("Add your offer", X2). Nothing else reads `copy` today; if a screen ever fills a new draft
 * from it, switch this to an empty object and give the checker its own sample.
 * `nameKeys`: the Offer's product / service name slot is the headline.
 */
JOBS['cr-offer'].nameKeys = ['title'];
JOBS['cr-offer'].copy = (k) => (isHindi(k) ? { big: '20', title: 'पूरे दुल्हन पैकेज पर', ends: 'रविवार, 21 दिसंबर तक' } : { big: '20', title: 'on every order above ₹1,500', ends: 'Till Sunday, 21 Dec' });

export const crOffer = make('cr-offer', 'status916');
export const crOfferReel = make('cr-offer-reel916', 'reel916');
export const crOfferFeed = make('cr-offer-feed45', 'feed45');
export const OFFER_TEMPLATES: Template[] = [crOffer, crOfferReel, crOfferFeed];
