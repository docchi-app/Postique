/*
 * B-042b: a desktop stand-in for the phone's transcoder, so the page's whole slow path (VP8 WebM, WAV, staging, progress, size retry, cancel, faults,
 * cleanup) can be run and checked in Playwright. The real one is android/.../VideoTranscodePlugin.java (Media3 Transformer), proved on the CI emulator
 * (android/ci/transcode.sh). Here ffmpeg plays that part: it turns the WebM (+ WAV) the page staged into an H.264 + AAC MP4.
 *
 *   const log = await installTranscodeStub(page)       before page.goto(...); the page then has window.__pqTranscode (dev/test builds read it)
 *   page.evaluate(() => (window.__pqStubMode = { ... }))  knobs: see MODE below
 *   log                                                  [{ ev: 'open' | 'stage' | 'run' | 'cancel' | 'close', ... }] in order
 */
import './shell-on.mjs';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/** window.__pqStubMode: { delayMs: how long each run takes (default 0; progress ticks every 100 ms), failAudio: first run with audio rejects with this code,
 *  failAll: every run rejects with this code, failOnce: the first run rejects with this code (not the song's fault), oversize: the first run encodes at this many times the bitrate (to trip the 15 MB guard) } */

export const stubSource = () => {
  const b64 = async (blob) => {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const err = (code, message, audio) => Object.assign(new Error(message ?? code), { code, ...(audio ? { audio: true } : {}) });
  window.__pqTranscode = {
    info: { version: 1, encoders: [{ name: 'ffmpeg-stand-in', type: 'video/avc', hardware: false, maxWidth: 4096, maxHeight: 4096, portrait1080x1920: true }] },
    open() {
      let webm = null;
      let wav = null;
      let cancelled = false;
      let runs = 0;
      const ev = (e) => window.__pqStubLog(e);
      ev({ ev: 'open' });
      return {
        async stage(w, a, onProgress) {
          if (window.__pqStubMode?.failStage) throw err(window.__pqStubMode.failStage);
          webm = w;
          wav = a;
          ev({ ev: 'stage', webmBytes: w.size, wavBytes: a?.size ?? 0 });
          onProgress(1);
        },
        async run({ bitrate, audio, onProgress }) {
          const mode = window.__pqStubMode ?? {};
          runs++;
          ev({ ev: 'run', n: runs, bitrate, audio });
          if (mode.failAll) throw err(mode.failAll);
          if (mode.failOnce && runs === 1) throw err(mode.failOnce);
          if (audio && mode.failAudio) throw err(mode.failAudio, undefined, true);
          const steps = Math.max(1, Math.round((mode.delayMs ?? 0) / 100));
          for (let i = 1; i <= steps; i++) {
            if (cancelled) throw err('cancelled', 'Cancelled');
            if (mode.delayMs) await new Promise((r) => setTimeout(r, 100));
            onProgress((i / steps) * 0.9);
          }
          if (cancelled) throw err('cancelled', 'Cancelled');
          const t0 = performance.now();
          const r = await window.__pqFfmpeg({ webm: await b64(webm), wav: audio && wav ? await b64(wav) : null, bitrate: runs === 1 && mode.oversize ? bitrate * mode.oversize : bitrate });
          onProgress(1);
          const bytes = Uint8Array.from(atob(r.mp4), (c) => c.charCodeAt(0));
          return { blob: new Blob([bytes], { type: 'video/mp4' }), width: r.width ?? 1080, height: r.height ?? 1920, rotation: 0, encoderName: 'ffmpeg libx264', audioEncoderName: audio ? 'ffmpeg aac' : '', frames: r.frames, size: bytes.length, ms: Math.round(performance.now() - t0), fallbacks: '' };
        },
        cancel() {
          cancelled = true;
          ev({ ev: 'cancel' });
        },
        async close() {
          ev({ ev: 'close' });
        },
      };
    },
  };
};

/** The page-side bindings the stand-in calls (ffmpeg and a log): for pages that are already open or whose init script is set by someone else (qa/drafts-lib.mjs launch({ init: stubSource })). */
export async function exposeTranscodeStub(page) {
  const log = [];
  await page.exposeFunction('__pqStubLog', (e) => log.push(e));
  await page.exposeFunction('__pqFfmpeg', ({ webm, wav, bitrate }) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pq-stub-'));
    try {
      const inW = path.join(dir, 'in.webm');
      const inA = path.join(dir, 'in.wav');
      const out = path.join(dir, 'out.mp4');
      fs.writeFileSync(inW, Buffer.from(webm, 'base64'));
      if (wav) fs.writeFileSync(inA, Buffer.from(wav, 'base64'));
      const args = ['-v', 'error', '-y', '-i', inW, ...(wav ? ['-i', inA] : []), '-c:v', 'libx264', '-preset', 'veryfast', '-b:v', String(Math.round(bitrate)), '-pix_fmt', 'yuv420p', '-fps_mode', 'passthrough'];
      args.push(...(wav ? ['-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-ac', '2'] : ['-an']), '-movflags', '+faststart', out);
      const r = spawnSync('ffmpeg', args, { maxBuffer: 1 << 28 });
      if (r.status !== 0) throw new Error('ffmpeg stand-in failed: ' + r.stderr?.toString().slice(-300));
      const frames = +spawnSync('ffprobe', ['-v', 'error', '-count_packets', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', out]).stdout.toString().trim();
      // the picture size the stand-in really wrote (a 4:5 clip is 1080x1350: the phone's transcoder keeps the input's size, so must this)
      const [width, height] = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', out]).stdout.toString().trim().split(',').map(Number);
      return { mp4: fs.readFileSync(out).toString('base64'), frames, width, height };
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
  return log;
}

export async function installTranscodeStub(page) {
  const log = await exposeTranscodeStub(page);
  await page.addInitScript(stubSource);
  return log;
}
