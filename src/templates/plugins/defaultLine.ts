/*
 * Plugin `defaultLine` (S2a): a post-wide line that is the shop's own words when typed, else a TRUE neutral line from the job's copy (X2: nothing invented).
 * args: { job, field, key, t, x, y, col?: 'ink'|'paper', pill?: boolean, loud?: boolean, tag? }
 *   field = shared field to read · key = fitspecs key of the box · t = COPY_B key of the fallback ('restockSub', 'newThisWeek', 'howToOrder')
 * `loudIfEmpty`: the kicker is the frame's one loud thing until the first item has a name (a day-1 post still has exactly one).
 * `skipOnPrint`: not drawn on the print frame once the first item has a name (its caption says it); with 2+ items there is no caption, so the kicker stays (N5).
 * `t: 'newInMonth'` is the kicker "New in · December" (right-aligned label at x, y). The fit boxes are the ones the Words meter reads (fitspecs.ts).
 */
import type { JobId } from '../../creator/contract';
import { SEP } from '../../creator/strings-b';
import type { Rt } from '../../engine/doc/draw';
import type { PBox } from '../../engine/doc/types';
import { fitSpec, fitWord } from '../creator/fitspecs';
import { PAPER } from '../creator/paint';
import { ink2, monthName, txt } from '../creator/kitdraw';
import { autoFrameDoc } from '../../engine/doc/frames';
import { fontOf } from '../../engine/doc/typeopts';
import { isDevanagari } from '../../engine/text';
import { registerPlugin } from './index';

/** A kicker keeps at most 2 of its segments and drops from the end until it stays ≥ 24 px clear of the brand (mark + name) on the left. */
function kickerFit(rt: Rt, s: string, right: number): string {
  const ctx = rt.cx.ctx;
  const segs = s.split(/\s*[·•|]\s*/).filter(Boolean);
  const name = rt.kit.name.trim();
  ctx.font = fontOf(rt.opt.pair, 'display', 36, isDevanagari(name));
  const brandR = 72 + Math.min(520, (name ? ctx.measureText(name).width : 0) + 36 + 18);
  const avail = right - brandR - 24;
  const hi = isDevanagari(s);
  ctx.font = fontOf(rt.opt.pair, 'label', 26, hi);
  let n = Math.min(2, segs.length);
  const width = (k: number) => ctx.measureText(segs.slice(0, k).join(SEP).toUpperCase()).width + 26 * 0.12 * segs.slice(0, k).join(SEP).length;
  while (n > 1 && width(n) > avail) n--;
  return segs.slice(0, n).join(SEP);
}

function defaultLine(rt: Rt, _box: PBox, a: Record<string, string | number | boolean>) {
  const { cx, th, look } = rt;
  const field = String(a.field);
  if (rt.show[field] === false) return;
  const T = cx.T as unknown as Record<string, string>;
  const typed = (rt.page.shared[field] ?? '').trim();
  const kicker = a.t === 'newInMonth';
  // On the print frame the foot caption carries this line (D-A4); the kicker stays only as the day-1 loud thing, until the first item has a name
  if (a.skipOnPrint === true && rt.page.items.length === 1 && (rt.page.items[0]?.name ?? '').trim() && autoFrameDoc(rt.doc, rt.look.frame, !!rt.page.items[0]?.sharp, rt.kit).frame === 'print') return;
  const s0 = typed || (kicker ? `${cx.T.newIn}${SEP}${monthName(rt.hi)}` : (T[String(a.t)] ?? ''));
  if (!s0) return;
  const s = kicker ? kickerFit(rt, s0, Number(a.x)) : s0;
  const fmt = rt.H > 1500 ? 'status916' : 'feed45';
  const spec = fitSpec(a.job as JobId, String(a.key), { fmt, look, hi: rt.hi, text: s, kitName: rt.kit.name })!;
  const f = fitWord(cx.ctx, s, spec);
  const col = a.col === 'paper' ? PAPER : kicker ? ink2(th) : th.ink;
  if (kicker) txt(cx, f.text, Number(a.x), Number(a.y), { role: 'lab', size: f.res.size, col, align: 'right', upper: true, track: 0.12, tag: 'label', loud: a.loudIfEmpty === true && !(rt.page.items[0]?.name ?? '').trim() });
  else txt(cx, '', Number(a.x), Number(a.y), { role: 'disp', size: f.res.size, lines: f.res.lines, col, pill: a.pill === true, loud: a.loud === true, tag: String(a.tag ?? field) });
}

registerPlugin('defaultLine', defaultLine);
