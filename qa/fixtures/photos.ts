/*
 * Generated test photos of the factory jobs (F3). NOTHING here is committed as a picture: every pixel is drawn at test time from this file.
 *  - chatShot(i, lang): a fake 9:19.5 chat screenshot (no real person's chat). Its top 12% is a pure RED header band and its bottom 8% a pure BLUE input bar, so the
 *    privacy rule (AC-N6) can count them: after the auto-crop, no pixel of the post may be near red or blue. The sender line (first bubble row) is a dark grey bar.
 *  - baPair(i): ONE scene drawn twice (the same camera): a dull, cluttered BEFORE and a clean, bright AFTER. A stand-in for real free-licence pairs.
 *
 * SWAP SLOT for real before/after photos: put `pair<N>-before.jpg` and `pair<N>-after.jpg` (N = 1, 2, 3, …, any size) in qa/fixtures/ba/ and they replace the
 * generated pair N in every test that uses baPair (the glob below picks them up; nothing else changes). The folder is empty on purpose (no jpg/png is committed).
 */
import type { Img } from '../../src/engine/types';

export const RED = [255, 0, 0] as const;
export const BLUE = [0, 0, 255] as const;
export const CHAT = { w: 900, h: 1950, top: 0.12, bottom: 0.08 };

const info = (ow: number, ow2 = ow): Img['info'] => ({ ow, oh: Math.round(ow * 1.25), state: 'done', refine: 'none', kind: 'none', faces: [], focus: { x: 0.5, y: 0.5 } }) as Img['info'] & { ow2?: number };
const wrap = (c: HTMLCanvasElement, ow: number): Img => ({ el: c, w: c.width, h: c.height, info: info(ow) }) as Img;

const LINES: Record<'en' | 'hinglish' | 'hi', [string, string][]> = {
  en: [['Hi! The cake reached on time', 'in'], ['Thank you so much, everyone loved it', 'in'], ['Glad to hear it! Order again soon', 'out'], ['Definitely, the best in Pune', 'in']],
  hinglish: [['Cake bahut tasty tha', 'in'], ['Sab ko pasand aaya, thank you!', 'in'], ['Shukriya! Phir order karna', 'out'], ['Zaroor, next week phir', 'in']],
  hi: [['मेहंदी बहुत सुंदर लगी', 'in'], ['सबको पसंद आई, धन्यवाद!', 'in'], ['शुक्रिया! फिर आइएगा', 'out'], ['ज़रूर, अगले महीने फिर', 'in']],
};

export function chatShot(i: number, lang: 'en' | 'hinglish' | 'hi' = 'en', ow = 2000): Img {
  const { w, h } = CHAT;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ECE5DD';
  g.fillRect(0, 0, w, h);
  const th = Math.round(h * CHAT.top);
  const bh = Math.round(h * CHAT.bottom);
  g.fillStyle = `rgb(${RED.join(',')})`;
  g.fillRect(0, 0, w, th);
  g.fillStyle = `rgb(${BLUE.join(',')})`;
  g.fillRect(0, h - bh, w, bh);
  g.textBaseline = 'middle';
  g.font = '600 44px sans-serif';
  g.fillStyle = '#fff';
  g.fillText('Customer ' + (i + 1), 140, th / 2);
  // the first bubble row: a sender name line, dark grey, right under the header (what "Hide name line" hides)
  g.fillStyle = '#4a4a4a';
  g.fillRect(48, th + 30, 300, 26);
  let y = th + 90;
  const lines = LINES[lang];
  for (const [s, side] of lines.concat(lines)) {
    g.font = '40px sans-serif';
    const tw = Math.min(w - 200, g.measureText(s).width + 70);
    const x = side === 'in' ? 48 : w - 48 - tw;
    g.fillStyle = side === 'in' ? '#fff' : '#DCF8C6';
    g.beginPath();
    g.roundRect(x, y, tw, 104, 24);
    g.fill();
    g.fillStyle = '#222';
    g.textAlign = 'left';
    g.fillText(s, x + 35, y + 52);
    y += 134;
    if (y > h - bh - 130) break;
  }
  return wrap(c, ow);
}

// real pairs, if someone drops them in qa/fixtures/ba/
const REAL = import.meta.glob('./ba/pair*-*.{jpg,jpeg,png}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const realPairUrls = (n: number): { before?: string; after?: string } => {
  const f = (k: string) => Object.entries(REAL).find(([p]) => p.includes(`pair${n}-${k}.`))?.[1];
  return { before: f('before'), after: f('after') };
};

/** One scene, two states. `after` = clean and bright; `before` = the same layout, dull, cluttered, a colour cast. */
export function baPhoto(i: number, after: boolean, ow = 2000): Img {
  const c = document.createElement('canvas');
  c.width = 1200;
  c.height = 1500;
  const g = c.getContext('2d')!;
  const hue = [28, 200, 340][i % 3];
  const grad = g.createLinearGradient(0, 0, 1200, 1500);
  grad.addColorStop(0, after ? `hsl(${hue} 70% 82%)` : `hsl(${hue} 12% 52%)`);
  grad.addColorStop(1, after ? `hsl(${hue} 60% 62%)` : `hsl(${hue} 10% 30%)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 1200, 1500);
  g.fillStyle = after ? '#fff7ea' : '#9a8f84';
  g.beginPath();
  g.ellipse(600, 800, 430, 340, 0, 0, 7);
  g.fill();
  g.fillStyle = after ? `hsl(${hue} 75% 45%)` : `hsl(${hue} 15% 38%)`;
  g.beginPath();
  g.ellipse(600, 800, 220, 170, 0, 0, 7);
  g.fill();
  let s = 7 + i * 13; // deterministic clutter on the before only
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  if (!after) for (let k = 0; k < 40; k++) ((g.fillStyle = `rgba(40,30,20,${0.25 + rnd() * 0.3})`), g.fillRect(rnd() * 1150, rnd() * 1450, 20 + rnd() * 70, 8 + rnd() * 40));
  return wrap(c, ow);
}
export const baPair = (i: number, ow = 2000): [Img, Img] => [baPhoto(i, false, ow), baPhoto(i, true, ow)];
