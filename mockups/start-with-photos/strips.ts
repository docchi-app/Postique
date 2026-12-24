/* The page behind build.mjs: draws the app's own designs with chosen sample photos (the real renderer, nothing redrawn by hand). */
import { TEMPLATES } from '../../src/templates';
import { fontsReady } from '../../src/engine/fonts';
import { renderFrame } from '../../src/engine/render';
import * as designs from '../../src/templates/designs';
import { compileLive } from '../../src/engine/design/register';
import { defaultSeq, seqOfLength, seqPages, seqText, samplesOf, slotMap } from '../../src/engine/seq';
import { SAMPLES, loadSample, sampleImg } from '../../src/engine/samples';
import { DEFAULT_TYPE } from '../../src/engine/typestyle';

/** Single posts that are not switched on yet exist only in the feat/photo-singles copy build.mjs takes them from. */
const waiting = compileLive((designs as { WAITING?: unknown[] }).WAITING ?? []);
const find = (id: string) => [...TEMPLATES, ...waiting].find((t) => t.id === id)!;
const seqFor = (t: any, bodies?: number) => (bodies == null ? defaultSeq(t.seq) : seqOfLength(t.seq, bodies));
Object.assign(window, {
  api: {
    fonts: fontsReady,
    /** How many photos each length of a design holds. */
    holds: (id: string) => {
      const t = find(id);
      const out: Record<string, string> = {};
      for (let b = 0; b <= 9; b++) try { const s = seqFor(t, b); out[b] = `${seqPages(t.seq!, s)}p/${samplesOf(t, s).length}`; } catch { /* no such length */ }
      return { def: `${seqPages(t.seq!, defaultSeq(t.seq!))}p/${samplesOf(t, defaultSeq(t.seq!)).length}`, ...out };
    },
    samples: () => Object.entries(SAMPLES).map(([k, v]) => [k, (v as any).file]),
    async strip(id: string, bodies: number | undefined, photos: string[] | null, k: number, q = 0.8) {
      const t = find(id);
      const seq = seqFor(t, bodies);
      const ids = (photos ?? samplesOf(t, seq)) as any[];
      await Promise.all(ids.map((s) => loadSample(s, 'full', true)));
      const given = ids.length;
      if (photos) {
        // The picking order, slide by slide; a design with more spots than photos begins again.
        const placed: any[] = [];
        slotMap(t, seq).reading.forEach((slot, v) => (placed[slot] = ids[v % given]));
        ids.splice(0, given, ...placed);
      }
      const n = seqPages(t.seq!, seq);
      const text = seqText(t, seq, 'en');
      const c = document.createElement('canvas');
      [c.width, c.height] = [360 * n * k, 450 * k];
      await t.ready?.(text);
      const input = { template: t, photos: ids.map((s) => sampleImg(s, 'full')), text, accent: t.accents[0], watermark: false, type: DEFAULT_TYPE, seq };
      renderFrame(c, input as never, 9);
      await document.fonts.ready;
      renderFrame(c, input as never, 9);
      return { url: c.toDataURL('image/webp', q), n, holds: samplesOf(t, seq).length, text };
    },
  },
});
