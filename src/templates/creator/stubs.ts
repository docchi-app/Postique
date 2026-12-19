/*
 * B0 STUBS: one template per (job, format) that draws a labelled box, so A's Home, B's Look panel and D's Share work from day 1.
 * Builder B replaces them job by job (src/templates/creator/<job>.ts); the ids and `format`/`pages` stay.
 * Registered at the END of TEMPLATES (src/templates/index.ts) and listed nowhere: with the flag off the app does not know they exist.
 */
import { drawFrame } from '../../engine/frames-creator';
import { SLIDE_H, SLIDE_W, STORY_H, type DrawArgs, type Template } from '../../engine/types';
import { ALL_VARIANTS, JOBS } from '../../creator/jobs';
import { markAll, type CreatorDraw, type Fmt, type JobId, type Kit, type Look } from '../../creator/contract';
import { themeOf } from '../../creator/oklch';
import { drawText } from '../../creator/marks';
import { liveKit } from '../../creator/live';

const NAMES: Record<JobId, [string, string]> = {
  'cr-newin': ['New in', 'नया आया'],
  'cr-offer': ['Offer', 'ऑफ़र'],
  'cr-restock': ['Restock', 'फिर से आ गया'],
  'cr-prices': ['Price list', 'रेट लिस्ट'],
};
const PAGES: Partial<Record<JobId, number>> = { 'cr-newin': 5 };

/** The creator args a draw gets; a harness or a dry run without them draws the neutral look. */
export function creatorOf(a: DrawArgs, job: JobId, fmt: Fmt): CreatorDraw {
  if (a.creator) return a.creator;
  const kit: Kit = liveKit();
  const look: Look = JOBS[job].defaults(kit);
  return { kit, look, fmt, sharp: a.photos.map(() => false) };
}

function stub(job: JobId, fmt: Fmt, id: string): Template {
  const carousel = fmt === 'feed45';
  const pages = carousel ? (PAGES[job] ?? 2) : undefined;
  const [en, hi] = NAMES[job];
  return {
    id,
    format: carousel ? 'carousel' : 'story',
    pages,
    light: true,
    name: `${en} (${fmt})`,
    nameHi: `${hi} (${fmt})`,
    categories: ['shops'],
    // Not `hidden`: that flag also stops a save counting in recordSave. Home's lists are explicit, so nothing lists these.
    slots: 1,
    duration: fmt === 'reel916' ? 8 : 6,
    fields: [
      { key: 'name', label: 'Name', labelHi: 'नाम', value: '' },
      { key: 'price', label: 'Price', labelHi: 'दाम', value: '' },
    ],
    accents: ['#B5506B'],
    samples: ['mithai'],
    draw(a) {
      const c = creatorOf(a, job, fmt);
      const th = themeOf(c.kit, c.look);
      const { ctx } = a;
      const w = SLIDE_W;
      const h = carousel ? SLIDE_H : STORY_H;
      for (let i = 0; i < (pages ?? 1); i++) {
        const x = i * w;
        ctx.fillStyle = th.bg;
        ctx.fillRect(x, 0, w, h);
        const sq = c.look.frame === 'scallopc' || c.look.frame === 'circle';
        const bh = Math.min(h * 0.44, w - 80);
        const bw = sq ? bh : w - 80;
        const r = drawFrame(ctx, c.look.frame, { x: x + (w - bw) / 2, y: h * 0.14, w: bw, h: bh }, { size: c.look.size, theme: th, photo: a.photos[0], sharp: !!c.sharp[0] });
        markAll(r.marks);
        ctx.fillStyle = th.ink;
        ctx.textAlign = 'center';
        ctx.font = '700 14px system-ui, sans-serif';
        drawText(ctx, id, x + w / 2, h * 0.68, { loud: true });
        ctx.font = '400 12px system-ui, sans-serif';
        drawText(ctx, `${fmt}${pages ? ` ${i + 1}/${pages}` : ''}`, x + w / 2, h * 0.68 + 26);
        drawText(ctx, `${c.look.size} ${c.look.frame}`, x + w / 2, h * 0.68 + 48);
        ctx.textAlign = 'left';
      }
    },
  };
}

export const CREATOR_STUBS: Template[] = ALL_VARIANTS.map((v) => stub(v.job, v.fmt, v.id));
