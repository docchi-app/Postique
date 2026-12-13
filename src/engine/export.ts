import { inputLayout, renderFrame, STILL_TIME, type RenderInput } from './render';
import { isCarousel, isPuzzle, SLIDE_W, TILE_H, TILE_W } from './types';

/** Video size. Phones record 1080p reliably; Instagram and WhatsApp show 1080p. */
export const OUT_W = 1080;
export const OUT_H = 1920;
/** Images are saved at twice that: 4K for stories, 2160×2700 for carousel slides. */
const IMG_SCALE = 2;

export type Exported = { blob: Blob; name: string; type: string };

function slug(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'postique';
}

function toJpeg(c: HTMLCanvasElement) {
  return new Promise<Blob>((res, rej) =>
    c.toBlob((b) => (b ? res(b) : rej(new Error('Could not make the image'))), 'image/jpeg', 0.97),
  );
}

/** Profile tile size: 1080×1440 is Instagram's 3:4 post, saved at twice that. */
export const TILE_OUT_W = 1080 * IMG_SCALE;
export const TILE_OUT_H = 1440 * IMG_SCALE;

/**
 * A story becomes one 4K image. A carousel becomes one 2160×2700 image per slide. A puzzle becomes
 * one 2160×2880 image per tile, listed in posting order: post 1 is the bottom-right tile, because
 * the last post lands top-left on a profile.
 */
export async function exportImages(input: RenderInput, onProgress: (p: number) => void = () => {}): Promise<Exported[]> {
  const base = `postique-${slug(input.template.name)}`;
  if (isPuzzle(input.template)) {
    const cols = input.template.puzzle?.cols ?? 3;
    const rows = inputLayout(input)?.rows ?? 3;
    const total = cols * rows;
    const out: Exported[] = [];
    for (let post = 1; post <= total; post++) {
      // Position on the profile, counted from the top-left, where the newest post sits.
      const pos = total - post;
      const c = document.createElement('canvas');
      c.width = TILE_OUT_W;
      c.height = TILE_OUT_H;
      renderFrame(c, input, STILL_TIME, { x: (pos % cols) * TILE_W, y: Math.floor(pos / cols) * TILE_H, w: TILE_W, h: TILE_H });
      out.push({ blob: await toJpeg(c), name: `${base}-post-${post}-of-${total}.jpg`, type: 'image/jpeg' });
      c.width = 0;
      onProgress(post / total);
      await new Promise((r) => setTimeout(r, 0));
    }
    return out;
  }
  if (!isCarousel(input.template)) {
    const c = document.createElement('canvas');
    c.width = OUT_W * IMG_SCALE;
    c.height = OUT_H * IMG_SCALE;
    renderFrame(c, input, STILL_TIME);
    const blob = await toJpeg(c);
    onProgress(1);
    return [{ blob, name: `${base}.jpg`, type: 'image/jpeg' }];
  }
  const pages = input.template.pages ?? 3;
  const out: Exported[] = [];
  for (let i = 0; i < pages; i++) {
    const c = document.createElement('canvas');
    c.width = 1080 * IMG_SCALE;
    c.height = 1350 * IMG_SCALE;
    renderFrame(c, input, STILL_TIME, { x: i * SLIDE_W, w: SLIDE_W });
    out.push({ blob: await toJpeg(c), name: `${base}-${i + 1}.jpg`, type: 'image/jpeg' });
    onProgress((i + 1) / pages);
    // Let the page breathe between slides, so the progress bar keeps moving.
    await new Promise((r) => setTimeout(r, 0));
  }
  return out;
}

/** Best format this browser can record. MP4 first: WhatsApp and Instagram do not take WebM. */
export function videoFormat(): { mime: string; ext: 'mp4' | 'webm' } | null {
  if (typeof MediaRecorder === 'undefined') return null;
  const options: [string, 'mp4' | 'webm'][] = [
    ['video/mp4;codecs=avc1.640028', 'mp4'],
    ['video/mp4;codecs=avc1.42E01F', 'mp4'],
    ['video/mp4;codecs=avc1', 'mp4'],
    ['video/mp4', 'mp4'],
    ['video/webm;codecs=vp9', 'webm'],
    ['video/webm;codecs=vp8', 'webm'],
    ['video/webm', 'webm'],
  ];
  for (const [mime, ext] of options) if (MediaRecorder.isTypeSupported(mime)) return { mime, ext };
  return null;
}

/**
 * Records the template playing in real time. A hidden canvas is drawn every frame
 * and captured as a video stream. Takes as long as the video itself.
 */
export async function exportVideo(input: RenderInput, onProgress: (p: number) => void): Promise<Exported> {
  const fmt = videoFormat();
  if (!fmt) throw new Error('This browser cannot record video. Try Chrome or Safari.');
  const c = document.createElement('canvas');
  c.width = OUT_W;
  c.height = OUT_H;
  // Some browsers only capture canvases that are in the page.
  c.style.cssText = 'position:fixed;left:-9999px;top:0;width:10px;height:18px;opacity:0;pointer-events:none';
  document.body.appendChild(c);
  renderFrame(c, input, 0);

  const stream = c.captureStream(30);
  const rec = new MediaRecorder(stream, { mimeType: fmt.mime, videoBitsPerSecond: 14_000_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise<void>((res) => (rec.onstop = () => res()));

  const dur = input.template.duration;
  rec.start(250);
  const start = performance.now();
  await new Promise<void>((resolve) => {
    const tick = () => {
      const t = (performance.now() - start) / 1000;
      renderFrame(c, input, Math.min(t, dur));
      onProgress(Math.min(1, t / dur));
      if (t >= dur + 0.15) resolve();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  rec.stop();
  await done;
  stream.getTracks().forEach((tr) => tr.stop());
  c.remove();
  const type = fmt.mime.split(';')[0];
  return { blob: new Blob(chunks, { type }), name: `postique-${slug(input.template.name)}.${fmt.ext}`, type };
}

/** Opens the phone's share sheet when it can take files, otherwise downloads. */
export async function shareOrDownload(outs: Exported[]): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const files = outs.map((o) => new File([o.blob], o.name, { type: o.type }));
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files })) {
    try {
      await nav.share({ files });
      return 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled';
    }
  }
  await downloadAll(outs);
  return 'downloaded';
}

/** Browsers block many downloads at once, so they go one after another. */
export async function downloadAll(outs: Exported[]) {
  for (const [i, o] of outs.entries()) {
    if (i) await new Promise((r) => setTimeout(r, 350));
    download(o);
  }
}

export function download(out: Exported) {
  const url = URL.createObjectURL(out.blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = out.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function canShareFiles() {
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  try {
    return !!nav.share && !!nav.canShare?.({ files: [new File([''], 'x.jpg', { type: 'image/jpeg' })] });
  } catch {
    return false;
  }
}
