import { renderFrame, STILL_TIME, type RenderInput } from './render';

export const OUT_W = 1080;
export const OUT_H = 1920;

export type Exported = { blob: Blob; name: string; type: string };

function slug(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'postique';
}

export async function exportImage(input: RenderInput): Promise<Exported> {
  const c = document.createElement('canvas');
  c.width = OUT_W;
  c.height = OUT_H;
  renderFrame(c, input, STILL_TIME);
  const blob = await new Promise<Blob>((res, rej) =>
    c.toBlob((b) => (b ? res(b) : rej(new Error('Could not make the image'))), 'image/jpeg', 0.92),
  );
  return { blob, name: `postique-${slug(input.template.name)}.jpg`, type: 'image/jpeg' };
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
  const rec = new MediaRecorder(stream, { mimeType: fmt.mime, videoBitsPerSecond: 8_000_000 });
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
export async function shareOrDownload(out: Exported): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([out.blob], out.name, { type: out.type });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file] });
      return 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled';
    }
  }
  download(out);
  return 'downloaded';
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
