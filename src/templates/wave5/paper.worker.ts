/** Paints a paper or surface tile away from the page. In: its key. Out: { k, bitmap }, or { k } when this browser cannot. One at a time, in the order asked. */
import { paintTile, type TileKey } from './papertile';

self.onmessage = ({ data: k }: MessageEvent<TileKey>) => {
  try {
    const c = new OffscreenCanvas(1, 1);
    // Painted by the processor, not the graphics chip: that one is busy with the page.
    c.getContext('2d', { willReadFrequently: true });
    for (const _ of paintTile(c, k));
    const bitmap = c.transferToImageBitmap();
    (self as unknown as Worker).postMessage({ k, bitmap }, [bitmap]);
  } catch {
    self.postMessage({ k });
  }
};
