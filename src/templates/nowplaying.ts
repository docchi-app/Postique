import { fillLines, typedLines } from '../engine/lines';
import { clamp, cover, easeBack, fitFont, grain, photoIn, prog, rrect, soft } from '../engine/draw';
import { motionOverride } from '../engine/typestyle';
import { fontPx, graphemes, paintText, reachUp } from '../engine/text';
import { SAFE_TOP, type Template } from '../engine/types';
import { MONO, SANS, SERIF, f } from './fonts';

function heart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.3);
  ctx.bezierCurveTo(x, y, x - s * 0.5, y - s * 0.1, x - s * 0.5, y + s * 0.25);
  ctx.bezierCurveTo(x - s * 0.5, y + s * 0.55, x, y + s * 0.75, x, y + s * 0.9);
  ctx.bezierCurveTo(x, y + s * 0.75, x + s * 0.5, y + s * 0.55, x + s * 0.5, y + s * 0.25);
  ctx.bezierCurveTo(x + s * 0.5, y - s * 0.1, x, y, x, y + s * 0.3);
  ctx.closePath();
}

const fmt = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

export const nowPlayingTpl: Template = {
  id: 'nowplaying',
  name: 'Now playing',
  nameHi: 'नाउ प्लेइंग',
  hidden: true, // retired (audit 1B, D-029): copies a music app's player UI
  categories: ['trending', 'friends'],
  slots: 1,
  duration: 7,
  accents: ['#1ED760', '#FF4F8B', '#D7FF3D', '#FFFFFF'],
  samples: ['friends-sunset-backs'],
  fields: [
    { key: 'song', label: 'Song', labelHi: 'गाना', value: 'Main Character' },
    { key: 'artist', label: 'Artist', labelHi: 'कलाकार', value: 'Riya & the gang' },
    { key: 'lyric', label: 'Lyric line', labelHi: 'गाने की लाइन', value: 'this is our favourite part' },
  ],
  draw({ ctx, t, photos, text, accent }) {
    // Blurred photo as the background, like a music app.
    cover(ctx, soft(photos[0]), 0, 0, 360, 640, 1.2);
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(0, 0, 360, 640);

    // Lyric types itself out.
    const lyric = text.lyric || '';
    const lp = prog(t, 0.8, 1.8, (x) => x);
    ctx.fillStyle = '#fff';
    const full = '“' + lyric + '”';
    fitFont(ctx, (s) => f(400, s, SERIF, true), full, 310, 26, 12);
    const lyricPx = fontPx(ctx.font);
    ctx.textAlign = 'center';
    // Types by whole letter clusters, so Hindi joins are never cut in half. A chosen text
    // animation shows the whole line and plays on it instead.
    const gs = graphemes(lyric);
    const quote = motionOverride()
      ? '“' + lyric + '”'
      : '“' + gs.slice(0, Math.round(gs.length * lp)).join('') + (lp >= 1 ? '”' : '');
    paintText(ctx, quote, 180, SAFE_TOP + reachUp(lyricPx, full), { t, start: 0.8, photo: true, shade: 0.38 });
    ctx.textAlign = 'left';

    // Glass card
    const cp = prog(t, 0, 0.9);
    ctx.save();
    ctx.translate(0, (1 - cp) * 60);
    ctx.globalAlpha = cp;
    rrect(ctx, 28, 122, 304, 430, 28);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1;
    ctx.stroke();

    const ap = prog(t, 0.3, 0.8, easeBack);
    ctx.save();
    ctx.translate(180, 274);
    ctx.scale(0.9 + 0.1 * ap, 0.9 + 0.1 * ap);
    ctx.shadowColor = 'rgba(0,0,0,0.4)';
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 12;
    rrect(ctx, -132, -132, 264, 264, 16);
    ctx.fillStyle = '#000';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    photoIn(ctx, photos[0], () => rrect(ctx, -132, -132, 264, 264, 16), -132, -132, 264, 264, 1.05);
    ctx.restore();

    ctx.fillStyle = '#fff';
    fitFont(ctx, (s) => f(800, s, SANS), text.song || '', 220, 22, 12);
    // a second artist line goes above the first (the progress bar is just below), and the song makes way
    const more = (typedLines(text.artist || '') - 1) * 15;
    paintText(ctx, text.song || '', 48, 444 - more, { t, start: 0.5, photo: true, shade: 0.38 });
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    fitFont(ctx, (s) => f(500, s, SANS), text.artist || '', 220, 14, 9);
    fillLines(ctx, text.artist || '', 48, 466, { up: true });

    // The heart fills in with a little pop.
    const hp = prog(t, 1.6, 0.5, easeBack);
    ctx.save();
    ctx.translate(304, 440);
    ctx.scale(1 + 0.25 * Math.sin(clamp(hp) * Math.PI), 1 + 0.25 * Math.sin(clamp(hp) * Math.PI));
    heart(ctx, 0, -12, 20);
    if (hp > 0.05) {
      ctx.fillStyle = accent;
      ctx.fill();
    } else {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.restore();

    // Progress bar keeps playing.
    const total = 214;
    const pos = 42 + t * 1.6;
    const frac = pos / total;
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    rrect(ctx, 48, 484, 264, 4, 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    rrect(ctx, 48, 484, 264 * frac, 4, 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(48 + 264 * frac, 486, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = f(400, 9, MONO);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText(fmt(pos), 48, 504);
    ctx.textAlign = 'right';
    ctx.fillText('-' + fmt(total - pos), 312, 504);
    ctx.textAlign = 'left';

    // Controls
    ctx.fillStyle = '#fff';
    const tri = (x: number, dir: 1 | -1) => {
      ctx.beginPath();
      ctx.moveTo(x, 520);
      ctx.lineTo(x + 12 * dir, 528);
      ctx.lineTo(x, 536);
      ctx.closePath();
      ctx.fill();
    };
    tri(118, -1);
    tri(106, -1);
    tri(242, 1);
    tri(254, 1);
    ctx.beginPath();
    ctx.arc(180, 528, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.fillRect(173, 520, 5, 16);
    ctx.fillRect(182, 520, 5, 16);
    ctx.restore();

    // Little equaliser
    ctx.fillStyle = accent;
    for (let i = 0; i < 4; i++) {
      const hgt = 6 + 10 * Math.abs(Math.sin(t * (5 + i * 1.7) + i));
      ctx.fillRect(152 + i * 6, 600 - hgt, 4, hgt);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = f(700, 9, MONO);
    ctx.fillText('LISTENING NOW', 182, 598);
    grain(ctx, 0.08);
  },
};
