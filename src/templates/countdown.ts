import { clamp, cover, easeBack, easeInOut, fitFont, grain, prog, rand } from '../engine/draw';
import { hprog, paintText } from '../engine/text';
import type { Template } from '../engine/types';
import { REELS_BOTTOM, REELS_CX, REELS_W } from '../engine/beat/safe';
import { ANTON, SERIF, f } from './fonts';

export const countdownTpl: Template = {
  id: 'countdown',
  name: 'Countdown reveal',
  nameHi: 'काउंटडाउन रिवील',
  categories: ['flashy', 'birthday', 'shops'],
  slots: 1,
  // The Short plan with no music (3 bars of 3.2 s). The video's real length comes from `beat` (engine/beat).
  duration: 9.6,
  // The 3 · 2 · 1 land on beats 0, 1, 2 (beat 3 holds the breath); the reveal is the end card, on the next downbeat. No photo cuts: the one transition is the reveal.
  beat: { cutEvery: { short: 1, long: 1 }, outroAt: 4, noCuts: true, accents: 'beat', autoPref: 'zoom', stillBeat: 5,
    // Change points: 3 -> 2 -> 1 -> breath on beats 1 to 3, the reveal on its downbeat (the end card). All full-frame.
    changes: (t) => [...[1, 2, 3].map((i) => ({ land: t.beatFrames[i], kind: 'step' as const, keep: 'must' as const })), ...(t.outroFrame < t.frames ? [{ land: t.outroFrame, kind: 'end' as const, keep: 'must' as const }] : [])] },
  accents: ['#D7FF3D', '#FF5A36', '#B69CFF', '#00E5FF'],
  samples: ['concert-crowd'],
  fields: [
    { key: 'title', label: 'Big reveal', labelHi: 'बड़ा खुलासा', value: 'WE’RE LIVE' },
    { key: 'sub', label: 'Line', labelHi: 'लाइन', value: 'the wait is over' },
  ],
  draw({ ctx, photos, text, accent, beat }) {
    ctx.fillStyle = '#0B0B0C';
    ctx.fillRect(0, 0, 360, 640);
    if (!beat) return;
    const tm = beat.timing;

    if (!beat.outro) {
      // Beats 0, 1, 2 are the numbers 3, 2, 1; beat 3 is the breath before the reveal.
      const bi = Math.min(beat.beatIdx, 3);
      const n = Math.max(1, 3 - bi);
      const span = Math.max(1, tm.beatFrames[bi + 1] - tm.beatFrames[bi]) / 30;
      const local = clamp(beat.sinceBeat / span);
      const breath = bi >= 3;
      const pulse = ctx.createRadialGradient(180, 320, 0, 180, 320, 300);
      pulse.addColorStop(0, `rgba(255,255,255,${(breath ? 0.2 : 0.12) * (1 - local)})`);
      pulse.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = pulse;
      ctx.fillRect(0, 0, 360, 640);
      // Ring sweeps round once per beat.
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(180, 320, 120, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = accent;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(180, 320, 120, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (breath ? 1 : easeInOut(local)));
      ctx.stroke();
      ctx.lineCap = 'butt';
      if (!breath) {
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
    } else {
      const rt = beat.outroT;
      // Circle wipe opens on the photo. A bar's first beat gives the photo a small zoom pulse (this is what holds a Long reveal alive).
      const r = easeInOut(rt / 0.6) * 760;
      const bar = beat.down ? 0.035 * Math.max(0, 1 - beat.sinceBeat / 0.3) : 0;
      ctx.save();
      ctx.beginPath();
      ctx.arc(180, 320, r, 0, Math.PI * 2);
      ctx.clip();
      cover(ctx, photos[0], 0, 0, 360, 640, 1.16 - 0.1 * prog(rt, 0, 2.5) + bar, 0.4);
      const shade = ctx.createLinearGradient(0, 320, 0, 640);
      shade.addColorStop(0, 'rgba(0,0,0,0)');
      shade.addColorStop(1, 'rgba(0,0,0,0.7)');
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, 360, 640);
      ctx.restore();

      const tp = prog(rt, 0.35, 0.6, easeBack);
      const th = hprog(tp);
      ctx.save();
      // A little higher than before, so the line under the title ends above the bottom buttons. It pops in (a scale, from the spot it settles on),
      // so it is inside the Reels safe zone on every frame of its entrance, not only once it has landed.
      ctx.translate(REELS_CX, REELS_BOTTOM - 48);
      ctx.scale(0.8 + 0.2 * th, 0.8 + 0.2 * th);
      ctx.globalAlpha = clamp(th);
      ctx.fillStyle = '#fff';
      fitFont(ctx, (s) => f(400, s, ANTON), (text.title || '').toUpperCase(), REELS_W, 74, 18);
      ctx.textAlign = 'center';
      paintText(ctx, (text.title || '').toUpperCase(), 0, 0, { t: rt, start: 0.35, photo: true, shade: 0.4 });
      ctx.fillStyle = accent;
      fitFont(ctx, (s) => f(400, s, SERIF, true), text.sub || '', REELS_W + 20, 26, 10);
      paintText(ctx, text.sub || '', 0, 30, { t: rt, start: 0.5, photo: true, shade: 0.5 });
      ctx.restore();
      ctx.textAlign = 'left';

      // Confetti
      const colors = [accent, '#FFFFFF', '#FF5A36', '#8FD3FF', '#FFB35C'];
      const dt = rt - 0.25;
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
