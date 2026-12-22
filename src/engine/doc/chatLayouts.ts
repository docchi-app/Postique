/*
 * Chat layouts (factory F3, Customer love): where the screenshot cards of a page go (`items` layer with `chat: true`). One table like pairLayouts.ts.
 * Each card is a `photo` layer with the privacy crop (top 12% = the chat header, bottom 8% = the input bar) and `blur: 'top-line'` (the per-post "Hide name line"
 * switch, `show.hideName`): the crop and the mosaic run on the device before any frame sees the pixels (D-004, D-093). The look's frame is the card style.
 * Returns plain layers (cards, and each card's one-line caption + first name): the engine draws them like any layers.
 */
import type { FrameId } from '../../creator/contract';
import type { Layer, PBox, PhotoCrop } from './types';

export type ChatOpt = { id: string; name: string; nameHi: string };
const NM: Record<string, [string, string]> = {
  card: ['Card', 'कार्ड'],
  side: ['Card and words', 'कार्ड और शब्द'],
  tall: ['Full height', 'पूरी ऊँचाई'],
  overlap: ['Overlapped', 'एक के ऊपर एक'],
  sbs: ['Side by side', 'साथ-साथ'],
  stacked: ['Stacked', 'ऊपर-नीचे'],
};
const IDS: Record<number, string[]> = { 1: ['card', 'side', 'tall'], 2: ['overlap', 'sbs', 'stacked'] };
export const chatLayoutsFor = (n: number): ChatOpt[] => (IDS[n] ?? []).map((id) => ({ id, name: NM[id][0], nameHi: NM[id][1] }));
export const isChatLayout = (id: string, n: number) => (IDS[n] ?? []).includes(id);
export const defaultChatLayout = (n: number) => (n === 2 ? 'overlap' : 'card');
export const pickChatLayout = (sel: Record<number, string> | undefined, n: number) => (sel?.[n] && isChatLayout(sel[n], n) ? sel[n] : defaultChatLayout(n));

/** What every screenshot loses before it is drawn: the header band and the input bar (fractions of the picture's height). */
export const CHAT_CROP: PhotoCrop = { top: 0.12, bottom: 0.08 };
const G = 24;
type Card = { box: PBox; tilt?: number; cap: PBox; side?: boolean };

function plan(id: string, n: number, A: PBox): Card[] {
  if (n === 2) {
    const CAP = 120;
    const ph = A.h - CAP;
    const cw = 600;
    if (id === 'sbs') {
      const w = (A.w - G) / 2;
      return [0, 1].map((i) => ({ box: { x: A.x + i * (w + G), y: A.y, w, h: ph }, cap: { x: A.x + i * (w + G), y: A.y + ph + 10, w, h: CAP - 10 } }));
    }
    if (id === 'stacked') {
      const h = (ph - G) / 2;
      const w = 700;
      return [0, 1].map((i) => ({ box: { x: i ? A.x + A.w - w : A.x, y: A.y + i * (h + G), w, h: h + (i ? 0 : 0) }, tilt: i ? 1 : -1, cap: { x: i ? A.x : A.x + w + G, y: A.y + i * (h + G) + h / 2 - 40, w: A.w - w - G, h: 110 } }));
    }
    const h = ph - 56;
    return [
      { box: { x: A.x, y: A.y + 12, w: cw, h }, tilt: -2, cap: { x: A.x, y: A.y + ph + 10, w: A.w / 2 - 8, h: CAP - 10 } },
      { box: { x: A.x + A.w - cw, y: A.y + 56, w: cw, h }, tilt: 1.5, cap: { x: A.x + A.w / 2 + 8, y: A.y + ph + 10, w: A.w / 2 - 8, h: CAP - 10 } },
    ];
  }
  const CAP = 160;
  if (id === 'side') {
    const w = 520;
    return [{ box: { x: A.x, y: A.y, w, h: A.h }, tilt: -2, cap: { x: A.x + w + 48, y: A.y + 80, w: A.w - w - 48, h: A.h - 160 }, side: true }];
  }
  if (id === 'tall') return [{ box: { x: A.x, y: A.y, w: A.w, h: A.h - CAP }, cap: { x: A.x, y: A.y + A.h - CAP + 14, w: A.w, h: CAP - 14 } }];
  const w = 700;
  return [{ box: { x: A.x + (A.w - w) / 2, y: A.y, w, h: A.h - CAP }, tilt: -2, cap: { x: A.x, y: A.y + A.h - CAP + 14, w: A.w, h: CAP - 14 } }];
}

/** The layers of chat layout `id` for `n` cards: each screenshot cropped (and its name line hidden when the switch is on), then its caption and first name. */
export function chatLayersOf(id: string, n: number, A: PBox, flat?: FrameId): Layer[] {
  const cards = plan(isChatLayout(id, n) ? id : defaultChatLayout(n), n, A);
  const out: Layer[] = [];
  cards.forEach((c, i) => out.push({ k: 'photo', box: c.box, of: 'item', index: i, zoom: 1, crop: CHAT_CROP, blur: 'top-line', ...(flat ? { frames: [flat] } : {}), ...(c.tilt ? { tilt: c.tilt } : {}) }));
  cards.forEach((c) => out.push({ k: 'plugin', name: 'chatFade', box: c.box, args: { tilt: c.tilt ?? 0 } }));
  cards.forEach((c, i) => {
    if (c.side) {
      out.push({ k: 'text', field: 'line', of: 'item', item: i, role: 'display', box: { ...c.cap, h: c.cap.h - 70 }, fit: { max: 56, min: 30, lines: 5 }, hideEmpty: true });
      out.push({ k: 'text', field: 'who', of: 'item', item: i, role: 'label', box: { x: c.cap.x, y: c.cap.y + c.cap.h - 56, w: c.cap.w, h: 50 }, fit: { max: 30, min: 26, lines: 1 }, hideEmpty: true });
      return;
    }
    const two = n === 2;
    out.push({ k: 'text', field: 'line', of: 'item', item: i, role: 'body', box: { x: c.cap.x, y: c.cap.y, w: c.cap.w, h: two ? 56 : 84 }, fit: { max: two ? 34 : 40, min: 26, lines: two ? 1 : 2 }, weight: 600, hideEmpty: true });
    out.push({ k: 'text', field: 'who', of: 'item', item: i, role: 'label', box: { x: c.cap.x, y: c.cap.y + (two ? 58 : 88), w: c.cap.w, h: 46 }, fit: { max: 30, min: 26, lines: 1 }, hideEmpty: true });
  });
  return out;
}
