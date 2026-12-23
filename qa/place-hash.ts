/*
 * Page side of qa/place-lab.mjs, part `same`: a hash of every template, layout and Creator post at three moments, in English and
 * Hindi. It imports nothing of slice 3a, so the same file runs on an older build.
 */
import { TEMPLATES } from '../src/templates';
import { designSize, type Field, type Template } from '../src/engine/types';
import { inputSeconds, renderFrame, STILL_TIME, type RenderInput } from '../src/engine/render';
import { sampleImg } from '../src/engine/samples';
import { layoutOf } from '../src/engine/layout';
import { DEFAULT_TYPE } from '../src/engine/typestyle';
import { defaultSeq, samplesOf, seqFields, seqSlots, seqText } from '../src/engine/seq';
import { JOBS } from '../src/creator/jobs';
import { JOB_IDS, type CreatorState, type Fmt, type JobId } from '../src/creator/contract';
import { creatorDraw } from '../src/creator/live';
import { FAKE_KITS } from './creator-kits';

export const HI = ['रविवार की चाय', 'दोस्तों के साथ', 'क्षमा और श्रद्धा', 'समुद्र किनारे', 'घर की शादी', 'नई शुरुआत'];

export function setup(t: Template, layout?: string, hindi = false) {
  const seq = t.seq ? defaultSeq(t.seq) : undefined;
  const look = layoutOf(t, layout);
  const fields: Field[] = seq ? seqFields(t, seq) : t.fields;
  const text: Record<string, string> = seq ? seqText(t, seq, 'en') : Object.fromEntries(t.fields.map((f) => [f.key, look?.text?.[f.key] ?? f.value]));
  const smp = seq ? samplesOf(t, seq) : t.samples;
  const photos = Array.from({ length: Math.max(1, seq ? seqSlots(t, seq) : t.slots) }, (_, i) => sampleImg(smp[i % smp.length] ?? 'portrait', 'full'));
  const grid = t.layouts ? { spacing: 'thin' as const, corners: 'round' as const, bg: 'paper' as const, ...t.gridDefault, layout: layout ?? t.layouts[0].id } : undefined;
  const input: RenderInput = { template: t, photos, text, accent: look?.accent ?? t.accents[0], watermark: false, grid, type: { ...DEFAULT_TYPE, pack: t.typeDefault ?? 'original' }, seq };
  const cr = /^cr-(.+)-(feed45|status916|reel916)$/.exec(t.id);
  if (cr && (JOB_IDS as readonly string[]).includes(cr[1])) {
    const kit = Object.values(FAKE_KITS)[0];
    const job = cr[1] as JobId;
    const state: CreatorState = { job, fmt: cr[2] as Fmt, look: JOBS[job].defaults(kit), show: Object.fromEntries(t.fields.map((f) => [f.key, true])) };
    input.creator = creatorDraw({ creator: state, raw: [] });
    Object.assign(text, JOBS[job].sample(kit));
  }
  if (hindi) fields.forEach((f, i) => text[f.key] && !/^\d+$/.test(text[f.key]) && (text[f.key] = HI[i % HI.length]));
  return { input, fields, text };
}

export function hashes({ shard, of }: { shard: number; of: number }) {
  const out: Record<string, number> = {};
  const cv = document.createElement('canvas');
  let n = 0;
  for (const t of TEMPLATES)
    for (const l of t.layouts?.map((x) => x.id) ?? [undefined]) {
      if (n++ % of !== shard) continue;
      for (const hindi of [false, true]) {
        const { input } = setup(t, l, hindi);
        const d = designSize(t, layoutOf(t, l));
        cv.width = Math.min(1440, d.w);
        cv.height = Math.round((cv.width * d.h) / d.w);
        const total = inputSeconds(input);
        for (const at of [0.45, STILL_TIME, total * 0.8]) {
          renderFrame(cv, input, at);
          const px = new Uint32Array(cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data.buffer);
          let h = 7;
          for (let i = 0; i < px.length; i++) h = (Math.imul(h, 31) + px[i]) | 0;
          out[`${t.id}/${l ?? ''}/${hindi ? 'hi' : 'en'}/${at.toFixed(2)}`] = h;
        }
      }
    }
  return out;
}
(window as unknown as { placeHash: typeof hashes }).placeHash = hashes;
