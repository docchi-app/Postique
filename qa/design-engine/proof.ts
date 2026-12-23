import { renderFrame } from '../../src/engine/render';
import { defaultSeq } from '../../src/engine/seq';
import { DEFAULT_TYPE } from '../../src/engine/typestyle';
import { SAMPLES, loadSample, sampleImg } from '../../src/engine/samples';
import type { Img, Template } from '../../src/engine/types';
import { WAVE5 } from '../../src/templates/wave5';
import { assign, compose, joinScore, type Photo } from './compose';
import { compileDesign, type Design } from './compile';
import { judge } from './judge';
import { PATTERNS, type Pattern } from './patterns';
const PEOPLE = ['friends-sunset-backs', 'friends-dhaba', 'dupatta-turned', 'friends-beach-backs', 'friends-roadtrip', 'silhouette-window', 'hands-linked', 'friends-two-now', 'vintage-then', 'sand-feet', 'friends-citylights', 'concert-crowd', 'bangles-hands', 'mehendi-hands', 'holi-colour', 'monsoon-rain', 'sunset-tall', 'delhi-lane'];
const photos: Photo[] = PEOPLE.map((id) => { const d = SAMPLES[id]; return { id, ar: d.w / d.h, fx: d.focus.x, fy: d.focus.y }; });
export function design(id: string, mood: string, n: number, seed: number, look: Partial<Design>, only?: string[]): Design {
  const seq = only ? only.map((i) => PATTERNS.find((p) => p.id === i)!) : compose({ mood, n, seed, tries: 2000 }).seq;
  const pick = assign(seq, photos, seed);
  // words on a photo go to the side its subject is not on
  let at = 0;
  const slides = seq.map((p) => { const own = p.photos.map((q) => (q.same === undefined ? at++ : -1)); if (p.id !== 'land-full') return p; const f = photos[pick[own[0]]]; return { ...p, words: p.words.map((w) => ({ ...w, y: f.fy >= 0.5 ? 66 : 404 })) }; });
  return { id, paper: '#EDEBE6', ink: '#2A2825', slides, samples: pick.map((k) => photos[k].id) as Design['samples'], title: 'slow december', date: 'dec 2026', close: 'more soon', sign: 'thank you for being here', notes: ['that evening', 'we stayed late', 'no plans', 'long way home', 'still smiling', 'just us', 'one more', 'almost home'], ...look };
}
async function draw(t: Template, k: number, tier: 'thumb' | 'full') {
  await Promise.all(t.samples.map((s) => loadSample(s, tier, true)));
  const n = t.pages!;
  const c = document.createElement('canvas'); c.width = 360 * n * k; c.height = 450 * k;
  const ph = t.samples.map((s) => sampleImg(s, tier)) as Img[];
  const text = Object.fromEntries(t.fields.map((f) => [f.key, f.value]));
  const input = { template: t, photos: ph, text, accent: t.accents[0], watermark: false, type: DEFAULT_TYPE, seq: defaultSeq(t.seq!) };
  const t0 = performance.now();
  renderFrame(c, input as never, 9);
  return { c, n, ms: Math.round(performance.now() - t0) };
}
const api = {
  strip: async (d: Design, k = 1) => { const r = await draw(compileDesign(d), k, 'full'); return { url: r.c.toDataURL('image/jpeg', 0.88), j: judge(r.c, r.n, k), ms: r.ms }; },
  w5: async () => { const out: Record<string, unknown> = {}; for (const t of WAVE5) { const r = await draw(t, 0.5, 'thumb'); out[t.id] = judge(r.c, r.n, 0.5); } return out; },
  pages: async (d: Design) => { // a slide drawn alone must equal the same slide in the strip
    const t = compileDesign(d), all = await draw(t, 1, 'full'), n = t.pages!; const bad: number[] = [];
    const one = document.createElement('canvas'); one.width = 360; one.height = 450;
    const input = { template: t, photos: t.samples.map((s) => sampleImg(s, 'full')), text: Object.fromEntries(t.fields.map((f) => [f.key, f.value])), accent: t.accents[0], watermark: false, type: DEFAULT_TYPE, seq: defaultSeq(t.seq!) };
    for (let i = 0; i < n; i++) { renderFrame(one, input as never, 9, { x: i * 360, w: 360 }); const A = one.getContext('2d')!.getImageData(0, 0, 360, 450).data, B = all.c.getContext('2d')!.getImageData(i * 360, 0, 360, 450).data; let m = 0; for (let q = 0; q < A.length; q++) if (Math.abs(A[q] - B[q]) > 12) m++; bad.push(m); }
    return bad;
  },
  time: (tries: number) => { const t0 = performance.now(); const r = compose({ mood: 'ab'.charAt(0), n: 8, seed: 3, tries }); const t1 = performance.now(); assign(r.seq, photos, 3); return { compose: Math.round(t1 - t0), assign: Math.round(performance.now() - t1), ok: r.ok, score: Math.round(r.score * 100) / 100 }; },
  pairs: () => { const B = PATTERNS.filter((p) => p.role === 'body'); let ok = 0; for (const a of B) for (const b of B) if (a !== b && joinScore(a, b) >= 0) ok++; return [ok, B.length * (B.length - 1)]; },
  design,
  bad: (kind: string): Design => {
    if (kind === 'same') { const q = PATTERNS.find((p) => p.id === 'quiet-one')!; const b: Pattern = { ...q, photos: [{ x: 60, y: 60, w: 240, h: 300, frame: 'print' }] }; const d = design(kind, 'a', 6, 1, {}); return { ...d, slides: d.slides.map((s) => ({ ...b, role: s.role })) }; }
    if (kind === 'loud') return design(kind, 'a', 6, 4, { paper: '#FF5A1F' });
    const d = design(kind, 'b', 7, 5, {}); const r = [9, 71, 33, 88, 14, 57, 42, 96, 23, 65]; let i = 0;
    return { ...d, slides: d.slides.map((s) => ({ ...s, photos: s.photos.map((p) => ({ ...p, same: undefined, frame: 'print' as const, x: (r[i++ % 10] * 2.6) | 0, y: (r[i++ % 10] * 3) | 0, w: 90, h: 120 })) })) };
  },
};
(window as never as { api: typeof api }).api = api;
