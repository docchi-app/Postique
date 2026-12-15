// Mock mode (design prototype only): the editor runs inside the Artifact page, so there is no photo library, no phone keyboard and no export.
// `#mock=1&dir=a&tpl=dump&lang=hi` in the page address switches it on.
import { SAMPLES } from '../engine/samples';

const h = new URLSearchParams(location.hash.replace(/^#/, ''));
const q = new URLSearchParams(location.search);
const get = (k: string) => h.get(k) ?? q.get(k);
export const mock = { on: get('mock') === '1', dir: get('dir'), tpl: get('tpl'), lang: get('lang') };

/** Photos the mock "photo picker" hands out, in turn. */
export const MOCK_POOL = ['friends-sunset-backs', 'mehendi-hands', 'biryani', 'goa-beach-wide', 'holi-colour', 'chai-hand', 'diya-diwali', 'cafe-window', 'sand-feet', 'autorickshaw', 'mithai', 'spiti-valley'];
let turn = 0;
export async function mockFiles(n: number): Promise<File[]> {
  const out: File[] = [];
  for (let i = 0; i < n; i++) {
    const id = MOCK_POOL[turn++ % MOCK_POOL.length];
    const def = SAMPLES[id];
    if (!def) continue;
    const res = await fetch(new URL(`samples/full/${def.file}.webp`, document.baseURI).href);
    out.push(new File([await res.blob()], id + '.webp', { type: 'image/webp' }));
  }
  return out;
}
