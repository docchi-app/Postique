/* Page side of latin.mjs: the faces of src/engine/design/latin.ts on the canvas and in saved files. */
import { compileDesign } from '../../src/engine/design/compile';
import { validateDesign } from '../../src/engine/design/validate';
import type { Design } from '../../src/engine/design/types';
import { exportImages } from '../../src/engine/export';
import { fontsReady } from '../../src/engine/fonts';
import { renderFrame, STILL_TIME } from '../../src/engine/render';
import { draw } from './show.ts'; // with .ts: './show' is show.mjs, which brings Vite into the page

const hash = async (b: ArrayBuffer) => [...new Uint8Array(await crypto.subtle.digest('SHA-1', b))].slice(0, 6).map((x) => x.toString(16)).join('');
const pics = new Map<string, Awaited<ReturnType<typeof draw>>['input']>();
const px = (id: string) => {
  const c = Object.assign(document.createElement('canvas'), { width: 1080, height: 450 });
  renderFrame(c, pics.get(id)!, STILL_TIME);
  return c;
};
Object.assign(window, { latin: {
  fonts: fontsReady,
  problems: (d: Design) => validateDesign(d),
  /** Everything but the faces is in memory after this. */
  async open(d: Design) {
    const t = compileDesign(d);
    const { input } = await draw({ ...t, ready: undefined }, 'en', 1);
    pics.set(d.id, { ...input, template: t });
  },
  screen: async (id: string) => hash(px(id).getContext('2d')!.getImageData(0, 0, 1080, 450).data.buffer as ArrayBuffer),
  shot: (id: string) => px(id).toDataURL('image/jpeg', 0.85),
  /** The first saved picture, to look at. */
  async file(id: string) {
    const r = new FileReader();
    r.readAsDataURL((await exportImages(pics.get(id)!))[0].blob);
    await new Promise((done) => (r.onload = done));
    return r.result as string;
  },
  async save(id: string) {
    try {
      const out = await exportImages(pics.get(id)!);
      return (await Promise.all(out.map(async (o) => hash(await o.blob.arrayBuffer())))).join(' ');
    } catch (e) {
      return 'stopped: ' + (e as Error).message;
    }
  },
} });
