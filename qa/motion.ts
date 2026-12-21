/* Page side of qa/motion.mjs (M1): every ported doc job × format × level: settle = still, loop seam, motion moves, 24 s cap, frame lists for the clip render. */
import { JOBS } from '../src/creator/jobs';
import { kitStore } from '../src/creator/kitStore';
import { loadCreatorFonts } from '../src/creator/fonts';
import { renderFrame, STILL_TIME, type RenderInput } from '../src/engine/render';
import { designSize, type Img, type Template } from '../src/engine/types';
import { seqOfLength, seqPages } from '../src/engine/seq';
import { exportMotion, motionPainter, motionPlan } from '../src/engine/export';
import { clipSeconds, frameSeconds, type MotionLevel } from '../src/engine/doc/motion';
import { TEMPLATES } from '../src/templates';
import type { Fmt, FrameId, JobId, Look } from '../src/creator/contract';
import { FAKE_KITS } from './creator-kits';
import { withPerFrame } from '../src/engine/doc/compile';

let noisy = false;
function photo(i: number): Img {
  const c = document.createElement('canvas');
  c.width = 1200;
  c.height = 1500;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 1200, 1500);
  grad.addColorStop(0, ['#d9b48a', '#b98a64', '#c9a58a'][i % 3]);
  grad.addColorStop(1, '#6b4a33');
  g.fillStyle = grad;
  g.fillRect(0, 0, 1200, 1500);
  g.fillStyle = '#f1e4cf';
  g.beginPath();
  g.ellipse(600, 700 + i * 40, 420, 330, 0, 0, 7);
  g.fill();
  if (noisy) {
    // worst case for the encoder: fine random texture over the whole photo (a real photo of fabric / foliage is the nearest)
    const d = g.getImageData(0, 0, 1200, 1500);
    for (let k = 0; k < d.data.length; k += 4) {
      const n = (Math.random() - 0.5) * 120;
      d.data[k] += n;
      d.data[k + 1] += n;
      d.data[k + 2] += n;
    }
    g.putImageData(d, 0, 0);
  }
  return { el: c, w: c.width, h: c.height, info: { ow: 2000, oh: 2500, state: 'done', refine: 'none', kind: 'none', faces: [], focus: { x: 0.5, y: 0.55 } } };
}
const hash = (c: HTMLCanvasElement) => {
  const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
  let h = 2166136261;
  for (let i = 0; i < d.length; i += 4) h = Math.imul(h ^ (d[i] | (d[i + 1] << 8) | (d[i + 2] << 16)), 16777619);
  return (h >>> 0).toString(16);
};

export type Job = { job: JobId; fmt: Fmt; tpl: string; n: number; level: MotionLevel; kit: 'k1' | 'k2' | 'k3'; frame?: FrameId; /** R1 fix-3: items per frame (default 1) and the layout id picked for it. */ per?: number; layout?: string };
function build(j: Job): { input: RenderInput; tpl: Template } {
  const kit = FAKE_KITS[j.kit];
  const tpl = withPerFrame(TEMPLATES.find((t) => t.id === j.tpl)!, j.per ?? 1);
  const look: Look = { ...JOBS[j.job].defaults(kit), motion: j.level, ...(j.frame ? { frame: j.frame } : {}) };
  // a Reel has no seq: one page with every item (b1..bN)
  const seq = tpl.seq ? seqOfLength(tpl.seq, j.n) : undefined;
  const ids = seq ? seq.map((s) => s.id) : Array.from({ length: j.n }, (_, i) => `b${i + 1}`);
  const fixed = tpl.seq?.fixed ?? 0;
  const photos = [...Array.from({ length: fixed }, (_, i) => photo(i)), ...ids.map((_, i) => photo(i))];
  const text: Record<string, string> = { ...JOBS[j.job].sample(kit) };
  if (!seq) ids.forEach((id, i) => Object.assign(text, { [`${id}.name`]: ['Fudge brownies', 'Brown butter cookies', 'Plum cake', 'Kaju katli'][i % 4], [`${id}.price`]: String(380 + i * 40) }));
  if (j.job === 'cr-prices') ids.forEach((id, i) => Object.assign(text, { [`${id}.name`]: ['Fudge brownies', 'Brown butter cookies', 'Plum cake'][i % 3], [`${id}.price`]: String(380 + i * 40) }));
  const input: RenderInput = { template: tpl, photos, text, accent: tpl.accents[0], watermark: false, ...(seq ? { seq } : {}), creator: { kit, look, fmt: j.fmt, sharp: photos.map(() => true), perFrame: j.per ?? 1, ...(j.layout ? { layout: { [j.per ?? 1]: j.layout } } : {}) } };
  return { input, tpl };
}

(window as unknown as { qa: unknown }).qa = {
  async init() {
    await loadCreatorFonts();
    await kitStore.ready?.();
  },
  /** The real export (WebCodecs H.264, or MediaRecorder WebM when VideoEncoder is hidden): sizes of every clip. `noise` = the worst-case texture. */
  async encode(j: Job, noise = false, keepFirst = false) {
    noisy = noise;
    const { input } = build(j);
    noisy = false;
    const t0 = performance.now();
    const clips = await exportMotion(input, () => {});
    let first = '';
    if (keepFirst) {
      const b = new Uint8Array(await clips[0].blob.arrayBuffer());
      for (let i = 0; i < b.length; i += 0x8000) first += String.fromCharCode(...b.subarray(i, i + 0x8000));
      first = btoa(first);
    }
    return { first, ms: Math.round(performance.now() - t0), clips: clips.map((c) => ({ bytes: c.blob.size, seconds: c.seconds, webm: c.webm, type: c.type, encoder: c.encoder, name: c.name })), enc: typeof VideoEncoder !== 'undefined' };
  },
  list: () => TEMPLATES.filter((t) => t.seq && /^(cr-|offer|prices)/.test(t.id)).map((t) => ({ id: t.id, fmt: t.id.includes('feed') || t.slideH === undefined ? 'feed45' : 'status916' })),
  /** Every 1/30 s of the clip: lowest content (pixel std-dev vs the settle frame; a cut that dissolves into a bare background reads ~0) and canvas edges that went black (screen shake). */
  scan(j: Job) {
    const { input } = build(j);
    const plan = motionPlan(input);
    const list = plan.clips[0];
    const c = document.createElement('canvas');
    c.width = 1080;
    c.height = plan.H;
    const painter = motionPainter(input, c, list);
    const g = c.getContext('2d', { willReadFrequently: true })!;
    const sd = () => {
      const d = g.getImageData(0, 0, c.width, c.height).data;
      let s1 = 0, s2 = 0, n = 0;
      for (let i = 0; i < d.length; i += 64) {
        const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
        s1 += l;
        s2 += l * l;
        n++;
      }
      return Math.sqrt(Math.max(0, s2 / n - (s1 / n) ** 2));
    };
    const black = () => {
      let b = 0;
      for (const [x, y, w, h] of [[0, 0, 4, c.height], [c.width - 4, 0, 4, c.height], [0, 0, c.width, 4], [0, c.height - 4, c.width, 4]]) {
        const d = g.getImageData(x, y, w, h).data;
        for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] < 12) b++;
      }
      return b;
    };
    painter.draw(0);
    const base = sd();
    const secs = plan.seconds[0];
    const T = frameSeconds(list.length);
    let minRatio = 9, minAt = 0, blackMax = 0, blackBase = 0;
    painter.draw(0);
    blackBase = black();
    for (let t = 0; t <= secs + 1e-9; t += 1 / 30) {
      painter.draw(t);
      // only the cut windows (frame joins) and the shake window count for "empty"; frame 0's own opening clears its signature part by design
      const near = list.length > 1 && [...Array(list.length - 1)].some((_, i) => t > (i + 1) * T - 0.3 && t < (i + 1) * T + 0.3);
      if (near) {
        const r = sd() / base;
        if (r < minRatio) (minRatio = r), (minAt = t);
      }
      blackMax = Math.max(blackMax, black());
    }
    painter.free();
    return { cuts: list.length - 1, minRatio: minRatio === 9 ? null : minRatio, minAt, blackMax, blackBase };
  },
  /** The gate for one job: returns the numbers; the .mjs asserts them. */
  check(j: Job, times: number[]) {
    const { input, tpl } = build(j);
    const plan = motionPlan(input);
    const list = plan.clips[0];
    const c = document.createElement('canvas');
    c.width = 1080;
    c.height = plan.H;
    const still = document.createElement('canvas');
    still.width = 1080;
    still.height = plan.H;
    const { w, h } = designSize(tpl, undefined, seqPages(tpl.seq!, input.seq!));
    void w;
    void h;
    const painter = motionPainter(input, c, list);
    renderFrame(still, input, STILL_TIME, { x: list[0] * 360, w: 360 });
    const stillH = hash(still);
    painter.draw(0);
    const h0 = hash(c);
    const secs = plan.seconds[0];
    painter.draw(secs);
    const hEnd = hash(c);
    const mids = times.map((t) => {
      painter.draw(t);
      return hash(c);
    });
    const shots = times.map((t) => {
      painter.draw(t);
      return c.toDataURL('image/jpeg', 0.7);
    });
    painter.free();
    return { H: plan.H, clips: plan.clips.length, frames: list.length, secs, secsOk: Math.abs(secs - clipSeconds(list.length)) < 1e-9 && secs <= 24, T: frameSeconds(list.length), stillH, h0, hEnd, mids, shots };
  },
};
