/*
 * Page side of qa/place-lab.mjs, part `b9` (basic-editing spec, Accept 4.4): ten slides, a word of the last body slide moved (beyond the default count: the spec's b9), saved and
 * reopened: the same picture. It imports nothing newer than slice 3a, so the same file runs on an older build, where it must fail.
 */
import { TEMPLATES } from '../src/templates';
import { renderFrame, STILL_TIME, type RenderInput } from '../src/engine/render';
import { sameEdit } from '../src/engine/placed';
import { seqFields, seqOfLength, seqSlots, seqText, slidesOf, samplesOf } from '../src/engine/seq';
import { sampleImg } from '../src/engine/samples';
import { DEFAULT_TYPE } from '../src/engine/typestyle';
import { decode, encode, versionOf } from '../src/drafts/codec';
import { draftInput } from '../src/ui/draftInput';
import type { Draft } from '../src/ui/Editor';

async function b9() {
  const fails: string[] = [];
  for (const t of TEMPLATES) {
    if (!t.seq) continue;
    const seq = seqOfLength(t.seq, t.seq.max);
    const text = seqText(t, seq, 'en');
    const pages = slidesOf(t, seq, text);
    const last = 'b' + t.seq.max;
    if (pages.length !== 10) continue;
    const slide = pages.findIndex((page) => page.some((p) => p.id === last));
    const key = seqFields(t, seq).find((f) => f.key.startsWith(last + '.') && text[f.key]?.trim() && !(t.id === 'w0-dump' && f.key.endsWith('.note')))?.key;
    if (slide < 0 || !key) continue;
    const smp = samplesOf(t, seq);
    const photos = Array.from({ length: Math.max(1, seqSlots(t, seq)) }, (_, i) => sampleImg(smp[i % smp.length] ?? 'portrait', 'full'));
    const d = { tpl: t, raw: photos.map(() => null), filter: 'original', strength: 70, text, accent: t.accents[0], watermark: false, seq, type: { ...DEFAULT_TYPE, pack: t.typeDefault ?? 'original' }, crop: photos.map(() => 'auto'), edit: { v: 1, place: { '': { [key]: { x: 180, y: 60 } } } } } as unknown as Draft;
    const paint = (draft: Draft) => {
      const view = { x: slide * 360, w: 360, y: 0, h: t.seq!.slideH ?? 450 };
      const c = Object.assign(document.createElement('canvas'), { width: 360, height: view.h });
      renderFrame(c, { ...draftInput(draft), photos, watermark: false } as RenderInput, STILL_TIME, view);
      return c.toDataURL();
    };
    const back = await decode(encode(d, () => ''), versionOf(d), new Map());
    const name = `${t.id}.${key} (${pages.length} slides, slide ${slide + 1})`;
    if (!sameEdit(back.edit, d.edit)) fails.push(`${name}: the place is not in the reopened draft`);
    if (paint(d) === paint({ ...d, edit: undefined })) fails.push(`${name}: the moved word is not drawn moved`);
    if (paint(back) !== paint(d)) fails.push(`${name}: the reopened draft differs`);
    return { name, fails };
  }
  return { name: 'no template has ten slides', fails: ['no template has ten slides'] };
}
Object.assign(window, { placeB9: b9 });
