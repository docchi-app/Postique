/*
 * Page side of qa/place-lab.mjs, part `same-moved`: a hash of every template and layout with words moved, sized, wrapped and lined up
 * but never turned, as drafts made before turning came keep them. The same file runs on the older build.
 */
import { TEMPLATES } from '../src/templates';
import { renderFrame, slideView, STILL_TIME, type RenderInput } from '../src/engine/render';
import { canPlace, hasSides, isPlaceLocked, linedUp, placeAt, pulled, resized, takesPlaces, withPlace, wordBoxes, type Edit } from '../src/engine/placed';
import { slidesOf } from '../src/engine/seq';
import { setup } from './place-hash';

function hashes({ shard, of }: { shard: number; of: number }) {
  const out: Record<string, number> = {};
  const cv = document.createElement('canvas');
  let n = 0;
  for (const t of TEMPLATES.filter((x) => canPlace(x) || takesPlaces(x)))
    for (const l of t.layouts?.map((x) => x.id) ?? [undefined])
      for (const hindi of [false, true]) {
        if (n++ % of !== shard) continue;
        const { input } = setup(t, l, hindi);
        const pages = t.seq ? slidesOf(t, input.seq!, input.text).length : 1;
        for (const slide of t.seq ? [...new Set([0, pages - 1])] : [undefined]) {
          const view = slide === undefined ? undefined : slideView(t, slide);
          const boxes = wordBoxes(input, slide).filter((b) => !isPlaceLocked(t.id, b.key));
          for (const kind of ['moved', 'sized']) {
            let e: RenderInput = input;
            const put = (key: string, p: Parameters<typeof withPlace>[2]) => (e = { ...e, edit: withPlace(e, key, p) as Edit });
            boxes.forEach((b, i) => {
              put(b.key, placeAt(b, b.x + (i % 2 ? -37 : 41), b.y + (i % 3 ? 53 : -61)));
              if (kind === 'moved') return;
              put(b.key, resized(e, b.key, b.size * (i % 2 ? 0.8 : 1.3)));
              if (!hasSides(t, b.key)) return;
              put(b.key, pulled(e, b.key, i % 2 ? 'left' : 'right', b.w * 0.6));
              const now = wordBoxes(e, slide).find((x) => x.key === b.key);
              if (now) put(b.key, linedUp(now, e.edit!.place[l ?? ''][b.key], (['left', 'center', 'right'] as const)[i % 3]));
            });
            cv.width = 360;
            cv.height = view?.h ?? 640;
            for (const at of [0.45, STILL_TIME]) {
              renderFrame(cv, e, at, view);
              const px = new Uint32Array(cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data.buffer);
              let h = 7;
              for (let i = 0; i < px.length; i++) h = (Math.imul(h, 31) + px[i]) | 0;
              out[`${t.id}/${l ?? ''}/${hindi ? 'hi' : 'en'}/${slide ?? ''}/${kind}/${at.toFixed(2)}`] = h;
              if (at === STILL_TIME) out[`${t.id}/${l ?? ''}/${hindi ? 'hi' : 'en'}/${slide ?? ''}/${kind}/places`] = JSON.stringify(e.edit ?? null).split('').reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) | 0, 7);
            }
          }
        }
      }
  return out;
}
(window as unknown as { placeMovedHash: typeof hashes }).placeMovedHash = hashes;
