/*
 * The Creator frame family (AC-C1): C ports `_renderer/frames.js` here as Path2D generators (bleed, scallop, scallopc, circle, cameo, deckle,
 * print, stack, ticket, stamp), px-true edges at S/M/L, shadows and the blurred echo baked once per (photo, size, frame).
 *
 * B0: the contract with a STUB body (a plain rect) so builders A, B and D can code against it from day 1.
 *
 * Units: `box`, the returned `clip` and `inner` are in the CALLER's units (design units: 360 wide, as a template draws). Edges are generated
 * in px of the 1080-wide post (`PX` per design unit) so a scallop keeps its size at S, M and L. `marks` are in 1080-wide px (Mark's units).
 * The frame draws its photo (cover-fit, grade, shadow, mat, decoration) and returns where a template may put things: `inner` is the
 * photo window (text must not sit on it without a pill), `clip` is the exact photo shape. The caller logs `marks` with `markAll()` (contract.ts).
 */
import { PX, type Box, type FrameId, type FrameOpts, type FrameResult, type Mark } from '../creator/contract';
import { cover } from './draw';

export function drawFrame(ctx: CanvasRenderingContext2D, id: FrameId, box: Box, o: FrameOpts): FrameResult {
  void id;
  const clip = new Path2D();
  clip.rect(box.x, box.y, box.w, box.h);
  ctx.save();
  ctx.fillStyle = o.theme.mat;
  ctx.fillRect(box.x, box.y, box.w, box.h);
  ctx.clip(clip);
  cover(ctx, o.photo ?? undefined, box.x, box.y, box.w, box.h);
  ctx.restore();
  const m: Mark = { kind: 'photo', x: box.x * PX, y: box.y * PX, w: box.w * PX, h: box.h * PX, tag: 'frame:' + id };
  return { clip, inner: box, marks: [m] };
}
