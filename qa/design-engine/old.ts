/* The page behind old.mjs: every old variable-slide carousel, drawn settled, as a pixel hash. */
import { TEMPLATES } from '../../src/templates';
import { fontsReady } from '../../src/engine/fonts';
import { renderFrame } from '../../src/engine/render';
import { defaultSeq, seqOfLength, seqPages, seqText, samplesOf } from '../../src/engine/seq';
import { loadSample, sampleImg } from '../../src/engine/samples';
import { DEFAULT_TYPE } from '../../src/engine/typestyle';

const api = {
  fonts: fontsReady,
  ids: () => TEMPLATES.filter((t) => t.seq).map((t) => t.id),
  async hash(id: string, long: boolean, hindi: boolean) {
    const t = TEMPLATES.find((x) => x.id === id)!;
    const seq = long ? seqOfLength(t.seq!, t.seq!.max) : defaultSeq(t.seq!);
    const ids = samplesOf(t, seq);
    await Promise.all(ids.map((s) => loadSample(s, 'full', true)));
    const c = document.createElement('canvas');
    [c.width, c.height] = [360 * seqPages(t.seq!, seq), 450];
    const text = { ...seqText(t, seq, 'en'), ...(hindi ? seqText(t, seq, 'hindi') : {}) };
    renderFrame(c, { template: t, photos: ids.map((s) => sampleImg(s, 'full')), text, accent: t.accents[0], watermark: false, type: DEFAULT_TYPE, seq } as never, 9);
    const px = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    const sum = await crypto.subtle.digest('SHA-256', px);
    return [...new Uint8Array(sum)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
  },
};
Object.assign(window, { api });
