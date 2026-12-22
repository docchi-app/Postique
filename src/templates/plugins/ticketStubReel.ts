/*
 * ticketStubReel (S2b): the Offer Reel's choreography on the W2 beat engine (music/v1 unchanged). The post has no cuts of its own (`noCuts`): the plugin paints the
 * sheen before the drop, a sharp photo breaking out of its frame on bar 2 (a soft one punches on the beat), photo changes on the beat, and the end card on the last bar.
 * With no `rt.beat` (a still, the editor) every value is the settled pose, so frame 0 / the still / the checker see the plain Offer.
 */
import { FPS } from '../../engine/beat/types';
import type { Rt } from '../../engine/doc/draw';
import { addMark, pill as kPill, onAcc } from '../creator/kitdraw';
import { fontOf } from '../../engine/doc/typeopts';
import { DROP_BEAT, REEL_CAPTION_Y } from './ticketStubGeo';
import { say } from './ticketStubText';

export type RtB = Rt;
const k01 = (t: number) => Math.max(0, Math.min(1, t));
const ease = (t: number) => 1 - Math.pow(1 - k01(t), 3);
const eio = (x: number) => (x < 0.5 ? 4 * k01(x) ** 3 : 1 - Math.pow(-2 * k01(x) + 2, 3) / 2);

export type Clock = { t: number; drop: number; beat: number; endAt: number; endLen: number };
/** What the Reel clock says in seconds (drop = beat 4, the end card = the plan's outro), or null off the beat engine. */
export function clockOf(rt: RtB): Clock | null {
  const b = rt.beat;
  if (!b) return null;
  const f = (i: number) => b.timing.beatFrames[Math.min(i, b.timing.beatFrames.length - 1)] / FPS;
  return { t: b.f / FPS, drop: f(DROP_BEAT), beat: (f(DROP_BEAT) - f(0)) / DROP_BEAT, endAt: b.timing.outroFrame / FPS, endLen: (b.timing.frames - b.timing.outroFrame) / FPS };
}

export type Pose = { brk: number; pi: number; zin: number; punch: number; pulse: number; card: number; under: number; cardText: number; ctaS: number };
export function poseOf(c: Clock | null, sharp: boolean, nPh: number, story: boolean): Pose {
  if (!c) return { brk: 0, pi: 0, zin: 1, punch: 1, pulse: 1, card: 0, under: 1, cardText: 0, ctaS: 1 };
  const since = c.t >= c.drop ? c.t - c.drop : -1;
  const seg = c.beat * 2;
  const brk = !sharp || since < 0 ? 0 : c.t < c.endAt ? ease(since / 0.35) : 1 - eio((c.t - c.endAt) / 0.4);
  const card = story ? k01(ease((c.t - c.endAt) / 0.35) - eio((c.t - (c.endAt + c.endLen - c.beat * 1.1)) / (c.beat * 0.9))) : 0;
  const hit = since >= 0 && c.t < c.endAt ? Math.max(0, 1 - (since % seg) / 0.3) : 0;
  return {
    brk,
    pi: since < 0 || c.t >= c.endAt + 0.4 ? 0 : Math.floor(since / seg) % Math.max(1, nPh),
    zin: since < 0 ? 1 : 1.08 - 0.08 * ease((since % seg) / 0.45),
    punch: !sharp && hit ? 1 + 0.035 * hit : 1,
    pulse: (1 + 0.035 * hit) * (c.t < 0.5 ? 1.04 - 0.04 * ease(c.t / 0.5) : 1),
    card,
    under: 1 - k01(card / 0.3),
    cardText: k01((card - 0.85) / 0.15),
    ctaS: c.t >= c.endAt + 0.2 && c.t < c.endAt + 1.2 ? 1 + 0.06 * Math.sin(Math.PI * k01((c.t - c.endAt - 0.2) / 1.0)) : 1,
  };
}

/** A sheen runs round the inset rule once, in the beat before the drop. */
export function sheen(rt: Rt, c: Clock | null, ins: number) {
  if (!c) return;
  const s = k01((c.t - 2 * c.beat) / (1.8 * c.beat));
  if (s <= 0 || s >= 1) return;
  const { ctx } = rt.cx;
  const W = rt.W;
  ctx.save();
  ctx.beginPath();
  ctx.rect(ins - 3, ins - 3, W - 2 * ins + 6, rt.H - 2 * ins + 6);
  ctx.rect(ins + 3, ins + 3, W - 2 * ins - 6, rt.H - 2 * ins - 6);
  ctx.clip('evenodd');
  const g = ctx.createLinearGradient(0, 0, W, rt.H);
  const p = s * 1.4;
  g.addColorStop(k01(p - 0.3), 'rgba(255,255,255,0)');
  g.addColorStop(k01(p - 0.15), 'rgba(255,255,255,.95)');
  g.addColorStop(k01(p), 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, rt.H);
  ctx.restore();
}

/** The end card: an accent panel rising over the lower 70 %; its words end above the Reels caption line (y 1482) and stay left of x 906. */
export function endCard(rt: Rt, p: Pose, ins: number, words: { ends: string; cta: string; wa: string; waWord: string; name: string }) {
  if (p.card <= 0.005) return;
  const { ctx } = rt.cx;
  const { th, H, W, hi } = rt;
  const y = H - (H - 576) * p.card; // the card reaches ~70 % of the frame (its top 30 % stays ground)
  const bx = ins + 2;
  const bw = W - 2 * ins - 4;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.18)';
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = -20;
  ctx.fillStyle = th.acc;
  ctx.beginPath();
  ctx.moveTo(bx, H - ins - 2);
  ctx.lineTo(bx, y + 40);
  ctx.arcTo(bx, y, bx + 40, y, 40);
  ctx.lineTo(bx + bw - 40, y);
  ctx.arcTo(bx + bw, y, bx + bw, y + 40, 40);
  ctx.lineTo(bx + bw, H - ins - 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  addMark(rt.cx, { kind: 'opaque', x: bx, y, w: bw, h: H - ins - 2 - y, tag: 'end-card' });
  if (p.cardText <= 0.05) return;
  ctx.save();
  ctx.globalAlpha = p.cardText;
  const col = onAcc(th);
  const o = { x: 495, w: 700, col, pill: true };
  // the stack is centred in the part of the card the viewer sees (above the Reels caption line), never pinned to the top
  const ctaH = words.wa ? (hi ? 84 * 1.22 : 96 * 0.95) + 36 : 0;
  const stackH = (hi ? 32 : 28) * 1.2 + 18 + ctaH + 92 + 44 + 48;
  let yy = y + Math.max(64, (REEL_CAPTION_Y - y - stackH) / 2);
  if (words.ends) say(rt, words.ends, { ...o, top: yy, size: hi ? 32 : 28, role: 'label', upper: true, track: hi ? 0 : 0.12, tag: 'card-ends', fixedSize: true });
  yy += (hi ? 32 : 28) * 1.2 + 18;
  if (words.wa) {
    say(rt, words.cta, { ...o, top: yy, size: hi ? 84 : 96, min: 48, role: 'display', tag: 'card-cta' });
    yy += (hi ? 84 * 1.22 : 96 * 0.95) + 36;
    kPill(rt.cx, [{ s: `${words.waWord}\u00A0\u00A0${words.wa}`, font: fontOf(rt.opt.pair, 'num', 46, false), gap: 0 }], { x: 495, y: yy, h: 92, bg: col, col: th.dark ? th.acc : '#1B1714', anchor: 'center', tag: 'card-wa' });
  }
  yy += 92 + 44;
  if (words.name) say(rt, words.name, { ...o, top: yy, size: 40 * (hi ? 1.05 : 1.15), min: 30, role: 'display', tag: 'card-name' });
  ctx.restore();
}
