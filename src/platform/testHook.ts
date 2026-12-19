/**
 * CI only (android/ci/save.sh drives it over the WebView's DevTools socket). Imported from main.tsx only when `__PQ_TEST__` is true,
 * which only `PQ_TEST=1 vite build --mode native` sets, so no other build contains this file or the `__pqTest` name.
 * It saves and shares generated files through the same code the Save sheet uses, and reports what it sent (size, sha256).
 */
import { saveToGallery, shareFiles } from './nativeSave';
import type { Exported } from '../engine/export';
import { audioProbe, audioSync, type SyncArgs } from '../engine/audioTest';

const MB = 1024 * 1024;

/** A file of random-looking but repeatable bytes (a byte-for-byte check needs content that is not all zeros). */
function bytes(size: number, seed: number): Uint8Array<ArrayBuffer> {
  const a = new Uint8Array(size);
  let x = seed >>> 0 || 1;
  for (let i = 0; i < size; i++) {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    a[i] = x & 255;
  }
  return a;
}

/** Looks like an MP4 at the start (ftyp, then the rest is filler): MediaStore stores it as a video. */
function fakeMp4(size: number): Blob {
  const head = new Uint8Array([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d, 0, 0, 2, 0, 0x69, 0x73, 0x6f, 0x6d, 0x6d, 0x70, 0x34, 0x31]);
  return new Blob([head, bytes(size - head.length, 7)], { type: 'video/mp4' });
}

async function jpeg(w: number, h: number, hue: number): Promise<Blob> {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  const gr = g.createLinearGradient(0, 0, w, h);
  gr.addColorStop(0, `hsl(${hue} 80% 55%)`);
  gr.addColorStop(1, `hsl(${(hue + 90) % 360} 80% 30%)`);
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('jpeg'))), 'image/jpeg', 0.92));
}

async function sha256(blob: Blob): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

let faultSeq = 0; // a call that outlives its caller (a CDP timeout) must not clear the NEXT call's fault
const tag = () => Date.now().toString(36);
const heap = () => (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? 0;
const log = (what: string, o: unknown) => console.log(`[pqTest] ${what} ${JSON.stringify(o)}`);

async function describe(outs: Exported[]) {
  return Promise.all(outs.map(async (o) => ({ name: o.name, type: o.type, size: o.blob.size, sha256: await sha256(o.blob) })));
}

async function measured(outs: Exported[]) {
  let peakHeap = heap();
  const sampler = setInterval(() => (peakHeap = Math.max(peakHeap, heap())), 100);
  const t0 = performance.now();
  const result = await saveToGallery(outs);
  clearInterval(sampler);
  return { result, ms: Math.round(performance.now() - t0), peakJsHeap: peakHeap };
}

const hook = {
  /** B-042a: forces an H.264 ladder rung ('1'..'5' or 'none'; null = the real probe) and returns what the probe then picks, with every answer it got. */
  async forceRung(v: string | null) {
    const { forceRung, probeLadder } = await import('../engine/export');
    const { S } = await import('./measure');
    forceRung(v);
    const rung = await probeLadder();
    const r = { rung, note: S.ladder };
    log('forceRung', r);
    return r;
  },
  /**
   * B-042b: what the Save sheet would decide on this phone, without touching the sheet: the natural H.264 probe (before any forcing), whether the slow path
   * (rung B) works, whether the sheet would promise music, and the file type it would name.
   */
  async slowState() {
    const { currentRung, probeLadder, probeWebCodecs, videoFormat } = await import('../engine/export');
    const { S } = await import('./measure');
    const rung = await probeLadder();
    const music = await probeWebCodecs();
    const r = { h264Rung: rung?.rung ?? 'none', saveWithMusic: music, format: videoFormat(), current: currentRung()?.rung ?? 'none', transcode: S.transcode, note: S.ladder };
    log('slowState', r);
    return r;
  },
  /** B9b: with `false` the page behaves as on an APK without the transcode plugin; `true` puts the real one back. Starts the probes over. */
  async plugin(on: boolean) {
    const w = window as { __pqTranscode?: unknown };
    if (on) delete w.__pqTranscode;
    else w.__pqTranscode = null;
    const { forceRung } = await import('../engine/export');
    forceRung(null);
    log('plugin', { on });
    return on;
  },
  /** The music QA's click-track export (qa/audio-sync.mjs, CDP mode). `save`: also put the file in the gallery; `fault`: a plugin fault for this call (B7). */
  async audioSync(a: SyncArgs & { save?: boolean; fault?: string }) {
    const mine = ++faultSeq;
    (window as { __pqFault?: string }).__pqFault = a.fault;
    try {
      const r = await audioSync(a, a.save
        ? async (blob) => {
            const outs: Exported[] = [{ blob, name: `pqslow-${tag()}.mp4`, type: 'video/mp4' }];
            return { files: await describe(outs), ...(await measured(outs)) };
          }
        : undefined);
      log('audioSync', { ...r, b64: undefined });
      return r;
    } finally {
      if (faultSeq === mine) (window as { __pqFault?: string }).__pqFault = undefined;
    }
  },
  audioProbe,
  /**
   * ShareKit loop (android/ci/sharein.sh): stages `n` small JPEGs and sends them with ShareKit.shareTo. With the app's own package as `pkg` this is a real
   * ACTION_SEND(_MULTIPLE) with ClipData and FileProvider grants arriving at the share-in alias; a package that is not installed ends in the system chooser.
   */
  async shareKitSend(pkg: string, n: number) {
    const { shareTo } = await import('./shareKit');
    const t = tag();
    const outs: Exported[] = [];
    for (let i = 0; i < n; i++) outs.push({ blob: await jpeg(600, 800, (i * 40) % 360), name: `pqkit-${t}-${i + 1}.jpg`, type: 'image/jpeg' });
    const r = { n, via: await shareTo({ files: outs, pkg: pkg || undefined, text: 'caption test' }) };
    log('shareKitSend', r);
    return r;
  },
  /** Saves one fake MP4 of `mb` MB (default 20). Resolves with its name, size and sha256, and how the save went. */
  async saveVideo(mb = 20) {
    const name = `pqtest-${tag()}.mp4`;
    const outs: Exported[] = [{ blob: fakeMp4(mb * MB), name, type: 'video/mp4' }];
    const files = await describe(outs);
    const r = { files, ...(await measured(outs)) };
    log('saveVideo', r);
    return r;
  },
  /** Saves two JPEGs. */
  async saveImages() {
    const t = tag();
    const outs: Exported[] = [
      { blob: await jpeg(1080, 1920, 20), name: `pqtest-${t}-1.jpg`, type: 'image/jpeg' },
      { blob: await jpeg(1080, 1350, 200), name: `pqtest-${t}-2.jpg`, type: 'image/jpeg' },
    ];
    const files = await describe(outs);
    const r = { files, ...(await measured(outs)) };
    log('saveImages', r);
    return r;
  },
  /** Two good JPEGs, then a file the plugin refuses (unsupported type): the save must fail and leave no row for the first two. */
  async saveRollback() {
    const t = tag();
    const outs: Exported[] = [
      { blob: await jpeg(600, 800, 40), name: `pqroll-${t}-1.jpg`, type: 'image/jpeg' },
      { blob: await jpeg(600, 800, 160), name: `pqroll-${t}-2.jpg`, type: 'image/jpeg' },
      { blob: new Blob(['x']), name: `pqroll-${t}-3.txt`, type: 'text/plain' },
    ];
    const r = { names: outs.map((o) => o.name), ...(await measured(outs)) };
    log('saveRollback', r);
    return r;
  },
  /** Opens the share sheet with 2 images and a video (mixed types). The promise stays pending until the sheet is closed. */
  async share3() {
    const t = tag();
    const outs: Exported[] = [
      { blob: await jpeg(1080, 1920, 120), name: `pqshare-${t}-1.jpg`, type: 'image/jpeg' },
      { blob: await jpeg(1080, 1350, 300), name: `pqshare-${t}-2.jpg`, type: 'image/jpeg' },
      { blob: fakeMp4(2 * MB), name: `pqshare-${t}.mp4`, type: 'video/mp4' },
    ];
    log('share3 start', await describe(outs));
    const r = await shareFiles(outs);
    log('share3 end', { result: r });
    return r;
  },
};

(window as unknown as { __pqTest: typeof hook }).__pqTest = hook;
console.log('[pqTest] ready');
