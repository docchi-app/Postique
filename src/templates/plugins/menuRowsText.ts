/** Helpers of the menuRows plugin: fitted single runs, the rows of a page, the logged signature mark. */
import { fitText } from '../../creator/fit';
import { markFit } from '../../creator/marks';
import { drawSignature, signatureMark } from '../../creator/signature';
import { isDevanagari } from '../../engine/text';
import { fontOf, leadOf, trackOf, type DocRole } from '../../engine/doc/typeopts';
import type { PageItem, Rt } from '../../engine/doc/draw';
import { addMark } from '../creator/kitdraw';

export type Row = { name: string; price: string; sub: string };

/** A fitted single run: the size that fits `w` (never below `min`), and whether it still overflowed at the floor. */
export function fit1(rt: Rt, s: string, w: number, size: number, min: number, role: DocRole, tag?: string) {
  const hi = isDevanagari(s);
  const font = (px: number) => fontOf(rt.opt.pair, role, px, hi);
  const r = fitText(rt.cx.ctx, s, { w, h: 400 }, { lines: 1, size, min, lh: leadOf(rt.opt.pair, role, hi), font, spacing: trackOf(rt.opt.pair, role, hi) || undefined });
  if (tag) markFit(r, tag, s);
  return { ...r, hi, font: font(r.size) };
}

/** The rows of a page, with the section headings (a name with no price). */
export const rowsOf = (items: PageItem[]): Row[] => items.filter((i) => i.name.trim() || i.price.trim()).map((i) => ({ name: i.name.trim(), price: i.price.trim(), sub: i.note.trim() }));

/** The shop's signature mark, drawn and logged for the checker. */
export const logo = (rt: Rt, x: number, y: number, size: number, col: string) => addMark(rt.cx, signatureMark(drawSignature(rt.cx.ctx, rt.kit, x, y, size, col)));

