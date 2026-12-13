import { clamp, cover, easeBack, easeInOut, fitFont, grain, prog, rand } from '../engine/draw';
import { fontPx, hprog, paintText, reachDown, reachUp } from '../engine/text';
import { SAFE_BOTTOM, type Template } from '../engine/types';
import { ANTON, SERIF, f } from './fonts';

const STEP = 0.7;
const REVEAL = STEP * 3;

export const countdownTpl: Template = {
  id: 'countdown',
  name: 'Countdown',
  nameHi: 'काउंटडाउन',
  categories: ['flashy', 'birthday', 'shops'],
  slots: 1,
  duration: 6,
  accents: ['#D7FF3D', '#FF5A36', '#B69CFF', '#00E5FF'],
  samples: ['portrait'],
  fields: [
    { key: 'title', label: 'Big reveal', labelHi: 'बड़ा खुलासा', value: 'WE’RE LIVE' },
    { key: 'sub', label: 'Line', labelHi: 'लाइन', value: 'the wait is over' },
  ],
  draw({ ctx, t, photos, text, accent }) {
    ctx.fillStyle = '#0B0B0C';
    ctx.fillRect(0, 0, 360, 640);

    if (t < REVEAL + 0.6) {
      const n = Math.max(1, 3 - Math.floor(t / STEP));
      const local = clamp((t % STEP) / STEP);
      const pulse = ctx.createRadialGradient(180, 320, 0, 180, 320, 300);
      pulse.addColorStop(0, `rgba(255,255,255,${0.12 * (1 - local)})`);
      pulse.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = pulse;
      ctx.fillRect(0, 0, 360, 640);
      if (t < REVEAL) {
        // Ring sweeps round once per number.
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(180, 320, 120, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = accent;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(180, 320, 120, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * easeInOut(local));
        ctx.stroke();
        ctx.lineCap = 'butt';
        const s = 1.3 - 0.3 * easeBack(clamp(local / 0.35));
        ctx.save();
        ctx.translate(180, 320);
        ctx.scale(s, s);
        ctx.globalAlpha = local > 0.85 ? 1 - (local - 0.85) / 0.15 : 1;
        ctx.fillStyle = '#fff';
        ctx.font = f(400, 190, ANTON);
        ctx.textAlign = 'center';
        ctx.fillText(String(n), 0, 72);
        ctx.restore();
        ctx.textAlign = 'left';
      }
    }

    if (t >= REVEAL) {
      // Circle wipe opens on the photo.
      const r = easeInOut((t - REVEAL) / 0.6) * 760;
      ctx.save();
      ctx.beginPath();
      ctx.arc(180, 320, r, 0, Math.PI * 2);
      ctx.clip();
      cover(ctx, photos[0], 0, 0, 360, 640, 1.16 - 0.1 * prog(t, REVEAL, 2.5), 0.4);
      const shade = ctx.createLinearGradient(0, 320, 0, 640);
      shade.addColorStop(0, 'rgba(0,0,0,0)');
      shade.addColorStop(1, 'rgba(0,0,0,0.7)');
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, 360, 640);
      ctx.restore();

      const tp = prog(t, REVEAL + 0.35, 0.6, easeBack);
      const th = hprog(tp);
      // The two lines are stacked up from just above the app's reply bar, so they fit however tall either is.
      const title = (text.title || '').toUpperCase();
      const sub = text.sub || '';
      ctx.font = f(400, 26, SERIF, true);
      const ss = fitFont(ctx, (s) => f(400, s, SERIF, true), sub, 300, 26, 12);
      const ssPx = fontPx(ctx.font);
      const ts = fitFont(ctx, (s) => f(400, s, ANTON), title, 320, 74, 24);
      const tsPx = fontPx(ctx.font);
      const subBase = SAFE_BOTTOM - 14 - (sub ? reachDown(ssPx, sub) : 0);
      const titleBase = sub ? subBase - reachUp(ssPx, sub) - 6 - reachDown(tsPx, title) : SAFE_BOTTOM - 14 - reachDown(tsPx, title);
      ctx.save();
      ctx.translate(180, titleBase + (1 - th) * 40);
      ctx.globalAlpha = clamp(th);
      ctx.fillStyle = '#fff';
      ctx.font = f(400, ts, ANTON);
      ctx.textAlign = 'center';
      paintText(ctx, title, 0, 0, { t, start: REVEAL + 0.35, photo: true, shade: 0.4 });
      ctx.fillStyle = accent;
      ctx.font = f(400, ss, SERIF, true);
      paintText(ctx, sub, 0, subBase - titleBase, { t, start: REVEAL + 0.5, photo: true, shade: 0.5 });
      ctx.restore();
      ctx.textAlign = 'left';

      // Confetti
      const colors = [accent, '#FFFFFF', '#FF5A36', '#8FD3FF', '#FFB35C'];
      const dt = t - (REVEAL + 0.25);
      if (dt > 0) {
        for (let i = 0; i < 80; i++) {
          const a = rand(i) * Math.PI * 2;
          const v = 120 + rand(i + 99) * 260;
          const x = 180 + Math.cos(a) * v * dt;
          const y = 320 + Math.sin(a) * v * dt + 220 * dt * dt;
          if (y > 680 || x < -20 || x > 380) continue;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(dt * (4 + rand(i + 7) * 8));
          ctx.fillStyle = colors[i % colors.length];
          ctx.globalAlpha = Math.max(0, 1 - dt / 3.2);
          ctx.fillRect(-4, -2, 8, 4);
          ctx.restore();
        }
      }
    }
    grain(ctx, 0.1);
  },
};
