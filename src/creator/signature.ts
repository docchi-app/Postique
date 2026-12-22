/*
 * The shop's signature mark (Design DA M5): the small logo the mockups set beside the wordmark (tpl.js `logo(k, size, col)`), one per kit signature:
 * scallop → gulmohar flower (✿), print / stack → block-print stamp (▣), cameo → keri (swirl). Drawn as vector paths, so any size and colour.
 * R1 has no logo upload: this mark IS the day-1 logo. Coordinates are post px (1080 wide), like the templates' own drawing.
 */
import type { Kit, Mark } from './contract';

export type SignatureKind = 'flower' | 'stamp' | 'keri';
export const signatureOf = (k: Pick<Kit, 'signature'>): SignatureKind => (k.signature === 'scallop' ? 'flower' : k.signature === 'cameo' ? 'keri' : 'stamp');

/** The gap between the mark and the name beside it, as the mockup's wordmark sets it (.32 of the mark's size). */
export const signatureGap = (size: number) => Math.round(size * 0.32);

/** Draws the mark in a `size` × `size` box with its top-left at (x, y), in colour `col`. Returns the box (for logging with `signatureMark`). */
export function drawSignature(ctx: CanvasRenderingContext2D, kit: Pick<Kit, 'signature'>, x: number, y: number, size: number, col: string) {
  const kind = signatureOf(kit);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 100, size / 100);
  ctx.fillStyle = col;
  ctx.strokeStyle = col;
  ctx.lineCap = 'round';
  if (kind === 'flower') {
    // five petals, the first one only outlined (the "streak"), a dot in the middle
    ctx.lineWidth = 4;
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.translate(50, 50);
      ctx.rotate(((i * 72 - 90 + 90) * Math.PI) / 180);
      ctx.translate(-50, -50);
      ctx.beginPath();
      ctx.ellipse(50, 27, 14, 21, 0, 0, Math.PI * 2);
      if (i) ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(50, 50, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'stamp') {
    // a dotted square with a buta
    for (let i = 0; i < 9; i++) {
      const v = 12 + i * 9.5;
      for (const [cx, cy] of [[v, 8], [v, 92], [8, v], [92, v]]) {
        ctx.beginPath();
        ctx.arc(cx, cy, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.lineWidth = 3.5;
    ctx.strokeRect(18, 18, 64, 64);
    ctx.fill(new Path2D('M50 30 C62 40 64 54 50 70 C36 54 38 40 50 30 Z'));
    ctx.lineWidth = 3;
    ctx.stroke(new Path2D('M50 70 L50 76'));
  } else {
    // keri (paisley) with a dot trail
    ctx.lineWidth = 5;
    ctx.stroke(new Path2D('M60 16 C86 22 90 58 70 76 C52 92 24 84 22 62 C20 44 40 38 52 46 C60 52 56 62 48 60'));
    for (const [cx, cy, r] of [[60, 16, 5], [76, 10, 3], [86, 8, 2]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  return { x, y, w: size, h: size };
}

/** The checker's mark for a drawn signature (post px). `pill`: it sits on its own opaque pill, so it may overlap a photo. */
export const signatureMark = (b: { x: number; y: number; w: number; h: number }, pill = false): Mark => ({ kind: 'logo', ...b, ...(pill ? { pill: true } : {}), tag: 'signature' });
