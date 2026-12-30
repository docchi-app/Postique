/* The page behind faces-same.mjs: one pixel hash per carousel and kind of photo. */
import { TEMPLATES } from '../../src/templates';
import { fontsReady } from '../../src/engine/fonts';
import { renderFrame } from '../../src/engine/render';
import { defaultSeq, seqOfLength, seqPages, seqText, samplesOf } from '../../src/engine/seq';
import { loadSample, sampleImg } from '../../src/engine/samples';
import { DEFAULT_TYPE } from '../../src/engine/typestyle';
import type { Img } from '../../src/engine/types';
import { facePhotos } from './faces';

/** `samples`: the app's own sample photos (no faces known). `faces`: the face photos, from a turn of the list. `moved`: the same, every photo dragged and zoomed by hand. */
const KINDS = ['samples', 'samples-hindi', 'faces 0', 'faces 9', 'faces 18', 'faces 27', 'no-finder 0', 'moved 0', 'moved 13'];

const api = {
  fonts: fontsReady,
  kinds: () => KINDS,
  async hash(id: string, long: boolean, kind: string) {
    const t = TEMPLATES.find((x) => x.id === id)!;
    const seq = long ? seqOfLength(t.seq!, Math.min(8, t.seq!.max)) : defaultSeq(t.seq!);
    const samples = samplesOf(t, seq);
    const c = document.createElement('canvas');
    [c.width, c.height] = [360 * seqPages(t.seq!, seq), 450];
    const [what, from] = kind.split(' ');
    const text = { ...seqText(t, seq, 'en'), ...(kind.endsWith('hindi') ? seqText(t, seq, 'hindi') : {}) };
    await t.ready?.({});
    await t.ready?.(text);
    const input = (photos: Img[]) => ({ template: t, photos, text, accent: t.accents[0], watermark: false, type: DEFAULT_TYPE, seq }) as never;
    let photos: Img[];
    if (what.startsWith('samples')) {
      await Promise.all(samples.map((s) => loadSample(s, 'full', true)));
      photos = samples.map((s) => sampleImg(s, 'full'));
    } else {
      (window as { facesMode?: string }).facesMode = what === 'no-finder' ? 'off' : undefined;
      photos = await facePhotos(samples.length, input, Number(from));
      if (what === 'moved') photos = photos.map((p, i) => ({ ...p, pan: { z: 1.3 + (i % 3) * 0.4, u: 0.2 + (i % 4) * 0.2, v: 0.3 + (i % 2) * 0.35 } }));
    }
    renderFrame(c, input(photos), 9);
    const px = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    const sum = await crypto.subtle.digest('SHA-256', px);
    return [...new Uint8Array(sum)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
  },
};
Object.assign(window, { api });
