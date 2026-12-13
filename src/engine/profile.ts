import { inputLayout, renderFrame, STILL_TIME, type RenderInput } from './render';
import { TILE_H, TILE_W } from './types';

/*
 * "Profile view": the puzzle shown the way it will look on a phone profile, so people can see
 * the tiles line up. It is a neutral stand-in: a round avatar, grey bars where the name and
 * numbers go, and 3 columns of 3:4 posts with 2 px between them. No logos, no real branding.
 */

const W = 390;
const GAP = 2;
const HEAD = 250;
const ROWS = 3;
const TW = (W - GAP * 2) / 3;
const TH = (TW * TILE_H) / TILE_W;

export const PROFILE_SIZE = { w: W, h: HEAD + ROWS * TH + (ROWS - 1) * GAP };

const BAR = '#2A2A2E';

function bar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color = BAR) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
}

function header(ctx: CanvasRenderingContext2D) {
  // Username bar and menu dots
  bar(ctx, 18, 22, 96, 11, '#3A3A40');
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = BAR;
    ctx.beginPath();
    ctx.arc(W - 74 + i * 22, 28, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Avatar
  ctx.fillStyle = '#242428';
  ctx.beginPath();
  ctx.arc(58, 96, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3A3A40';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#34343A';
  ctx.beginPath();
  ctx.arc(58, 88, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(58, 118, 20, 13, 0, Math.PI, 0);
  ctx.fill();
  // Numbers
  [150, 225, 300].forEach((x) => {
    bar(ctx, x + 6, 80, 30, 10, '#3A3A40');
    bar(ctx, x - 2, 98, 46, 6);
  });
  // Name and bio
  bar(ctx, 20, 146, 110, 10, '#3A3A40');
  bar(ctx, 20, 164, 230, 6);
  bar(ctx, 20, 178, 170, 6);
  // Two buttons
  bar(ctx, 20, 200, 170, 28, '#202024');
  bar(ctx, 200, 200, 170, 28, '#202024');
  // Tab row with the grid tab selected
  ctx.fillStyle = '#26262A';
  ctx.fillRect(0, HEAD - 14, W, 1);
  ctx.fillStyle = '#F5F5F5';
  ctx.fillRect(0, HEAD - 15, W / 3, 2);
  [W / 6, W / 2, (5 * W) / 6].forEach((cx, i) => {
    ctx.strokeStyle = i ? '#3A3A40' : '#F5F5F5';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(cx - 7, HEAD - 38, 14, 14, 3);
    ctx.stroke();
  });
}

/** Draws the puzzle inside a profile mock. `tmp` is a scratch canvas the puzzle is drawn on first. */
export function renderProfile(canvas: HTMLCanvasElement, tmp: HTMLCanvasElement, input: RenderInput) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const rows = inputLayout(input)?.rows ?? 3;
  const s = canvas.width / W;
  const tw = TW * s;
  const th = TH * s;
  // The puzzle itself, drawn at about the size its tiles are shown.
  const tw3 = Math.round(tw * 3);
  const thN = Math.round(th * rows);
  if (tmp.width !== tw3 || tmp.height !== thN) {
    tmp.width = tw3;
    tmp.height = thN;
  }
  renderFrame(tmp, { ...input, guides: false }, STILL_TIME);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#0B0B0C';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(s, 0, 0, s, 0, 0);
  header(ctx);
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < 3; c++) {
      const x = c * (TW + GAP);
      const y = HEAD + r * (TH + GAP);
      if (r < rows) {
        // Slice of the puzzle for this tile. Rounded to whole pixels so tiles stay crisp.
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(tmp, (c * tmp.width) / 3, (r * tmp.height) / rows, tmp.width / 3, tmp.height / rows, Math.round(x * s), Math.round(y * s), Math.round(tw), Math.round(th));
        ctx.setTransform(s, 0, 0, s, 0, 0);
      } else {
        // Older posts: neutral placeholders.
        const g = ctx.createLinearGradient(x, y, x + TW, y + TH);
        g.addColorStop(0, '#1E1E22');
        g.addColorStop(1, '#161619');
        ctx.fillStyle = g;
        ctx.fillRect(x, y, TW, TH);
      }
    }
  }
}
