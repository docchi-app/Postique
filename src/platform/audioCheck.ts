/**
 * "Audio check" (music R1, W3b task 0): a dev-only card behind the Measurements unlock that answers, on a real phone, what saving a Reel WITH
 * music will need: H.264 / AAC encoders, the WASM AAC chunk, a streaming decode of a picked file, audio latency, the file chooser, the WebView.
 * `runAudioCheck` returns plain text the owner copies into chat. It also exports a 10 s, 128 BPM click-track Reel through the real path and saves it
 * to the gallery, to be played back by ear and eye.
 */
import { isNative } from './index';

type Log = (line: string) => void;
const heapMB = () => {
  const m = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
  return m ? m.usedJSHeapSize / 1048576 : NaN;
};
const f1 = (n: number) => (Number.isFinite(n) ? n.toFixed(1) : 'n/a');
const ms = (t0: number) => `${Math.round(performance.now() - t0)} ms`;

/** A 10 s 44.1 kHz stereo WAV: a quiet tone and a click on every beat of `bpm` (the first beat at 0). */
function clickWav(bpm: number, seconds: number): ArrayBuffer {
  const rate = 44_100;
  const n = Math.round(seconds * rate);
  const buf = new ArrayBuffer(44 + n * 4);
  const dv = new DataView(buf);
  const w = (o: number, s: string) => [...s].forEach((ch, i) => dv.setUint8(o + i, ch.charCodeAt(0)));
  w(0, 'RIFF'), dv.setUint32(4, 36 + n * 4, true), w(8, 'WAVEfmt '), dv.setUint32(16, 16, true), dv.setUint16(20, 1, true), dv.setUint16(22, 2, true);
  dv.setUint32(24, rate, true), dv.setUint32(28, rate * 4, true), dv.setUint16(32, 4, true), dv.setUint16(34, 16, true), w(36, 'data'), dv.setUint32(40, n * 4, true);
  const beat = (60 / bpm) * rate;
  for (let i = 0; i < n; i++) {
    let v = 0.15 * Math.sin((2 * Math.PI * 220 * i) / rate);
    const since = i % beat;
    if (since < 0.003 * rate) v += 0.7 * Math.sin((2 * Math.PI * 2000 * since) / rate) * Math.exp(-since / (0.001 * rate));
    const q = Math.max(-32767, Math.min(32767, Math.round(v * 32767)));
    dv.setInt16(44 + i * 4, q, true);
    dv.setInt16(46 + i * 4, q, true);
  }
  return buf;
}

async function h264Trials(out: Log) {
  const base = { framerate: 30, avc: { format: 'avc' as const } };
  const trials: [string, VideoEncoderConfig][] = [
    ['High L4.0 1080x1920 @12M (the export config)', { codec: 'avc1.640028', width: 1080, height: 1920, bitrate: 12e6, ...base }],
    ['High L4.0, hardware preferred', { codec: 'avc1.640028', width: 1080, height: 1920, bitrate: 12e6, hardwareAcceleration: 'prefer-hardware', ...base }],
    ['High L4.0, software preferred', { codec: 'avc1.640028', width: 1080, height: 1920, bitrate: 12e6, hardwareAcceleration: 'prefer-software', ...base }],
    ['Main L4.0 1080x1920', { codec: 'avc1.4d0028', width: 1080, height: 1920, bitrate: 12e6, ...base }],
    ['Baseline L4.0 1080x1920', { codec: 'avc1.420028', width: 1080, height: 1920, bitrate: 12e6, ...base }],
    ['High L3.1 720x1280', { codec: 'avc1.64001f', width: 720, height: 1280, bitrate: 6e6, ...base }],
    ['VP9 1080x1920', { codec: 'vp09.00.40.08', width: 1080, height: 1920, bitrate: 12e6, framerate: 30 }],
  ];
  if (typeof VideoEncoder === 'undefined') return out('(a) VideoEncoder: missing');
  for (const [label, cfg] of trials) {
    try {
      out(`(a) ${label}: ${(await VideoEncoder.isConfigSupported(cfg)).supported}`);
    } catch (e) {
      out(`(a) ${label}: error ${String(e).slice(0, 60)}`);
    }
  }
}

/** The H.264 ladder (B-042a): the answer for every config the export would try, in order, and the rung it takes. */
async function ladderTrial(out: Log) {
  const { probeLadder } = await import('../engine/export');
  const { S } = await import('./measure');
  await probeLadder();
  const l = S.ladder;
  if (!l) return out('(a1) H.264 ladder: no result');
  out(`(a1) H.264 ladder: ${l.taken ? `took rung ${l.taken}` : 'no rung works (Reels save without music)'} · probe ${l.ms.toFixed(0)} ms`);
  for (const t of l.tried) out(`(a1)   ${t}`);
  for (const t of l.skipped ?? []) out(`(a1)   skipped (failed while encoding before): ${t}`);
  for (const t of l.fails ?? []) out(`(a1)   ${t}`);
}

/** The slow path (B-042b, the app only): whether rung B works when no H.264 rung does, the plugin and the phone's own encoders. */
async function slowTrial(out: Log) {
  const { probeWebCodecs } = await import('../engine/export');
  const { S } = await import('./measure');
  const music = await probeWebCodecs();
  const t = S.transcode;
  if (!t) return out(`(a1b) slow path (rung B): not needed here (an H.264 rung works, or this is the website) · Reels with music: ${music}`);
  out(`(a1b) slow path (rung B): plugin ${t.plugin}, VP8 ${t.vp8} · Reels with music: ${music}`);
  for (const e of t.encoders) out(`(a1b)   ${e.type === 'video/avc' ? 'H.264' : 'AAC'} encoder ${e.name} (${e.hardware ? 'hardware' : 'software'})${e.type === 'video/avc' ? `, up to ${e.maxWidth}x${e.maxHeight}, 1080x1920 ${e.portrait1080x1920 ? 'ok' : 'NOT supported'}` : ''}`);
}

/** Really encodes 30 frames at the ladder's rung (1080x1920 when the first rung works): whether the encoder works and how fast (the fps decides how long a save takes). */
async function h264Speed(out: Log) {
  try {
    const { probeLadder } = await import('../engine/export');
    const rung = await probeLadder();
    if (typeof VideoEncoder === 'undefined' || !rung) return out('(a2) trial encode: skipped (no rung works)');
    const { rungBitrate, VIDEO_BITRATE } = await import('../engine/videoBudget');
    const { codec, width: w, height: h } = rung;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d')!;
    let done = 0;
    let err = '';
    const enc = new VideoEncoder({ output: () => done++, error: (e) => (err = String(e)) });
    enc.configure({ codec, width: w, height: h, bitrate: rungBitrate(VIDEO_BITRATE, w * h), framerate: 30, latencyMode: 'quality', avc: { format: 'avc' } });
    const t0 = performance.now();
    for (let i = 0; i < 30; i++) {
      g.fillStyle = `hsl(${i * 12},70%,50%)`;
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#fff';
      g.fillRect((i * 30) % (w - 180), h / 5, w / 7, h / 2);
      const f = new VideoFrame(c, { timestamp: i * 33333 });
      while (enc.encodeQueueSize > 4) await new Promise((r) => setTimeout(r, 5));
      enc.encode(f, { keyFrame: i % 60 === 0 });
      f.close();
    }
    await enc.flush();
    const s = (performance.now() - t0) / 1000;
    enc.close();
    out(`(a2) trial encode 30 frames ${w}x${h} (rung ${rung.rung}): ${err ? 'FAILED ' + err : `${done} packets in ${s.toFixed(2)} s = ${(30 / s).toFixed(1)} fps (a 20 s Reel = ${(600 / (30 / s)).toFixed(0)} s)`}`);
  } catch (e) {
    out(`(a2) trial encode: error ${String(e).slice(0, 80)}`);
  }
}

/** The text of the last run: the general "Copy report" of the Measurements sheet adds it, so one copy holds both. */
let lastReport = '';
export const lastAudioReport = () => lastReport;

/** (c) MediaRecorder: which types it records, and a real 1.5 s take of the canvas (type, size, how long until the first data): the data for a video-only recording remuxed with exact AAC. */
async function recorderTrial(out: Log) {
  if (typeof MediaRecorder === 'undefined') return out('(c2) MediaRecorder: missing');
  const types = ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  out(`(c2) MediaRecorder types: ${types.map((m) => `${m.replace('video/', '')}=${MediaRecorder.isTypeSupported(m)}`).join(' · ')}`);
  const mime = types.find((m) => MediaRecorder.isTypeSupported(m));
  if (!mime) return;
  try {
    const c = document.createElement('canvas');
    c.width = 540;
    c.height = 960;
    const g = c.getContext('2d')!;
    const stream = c.captureStream(30);
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4e6 });
    const chunks: Blob[] = [];
    let first = -1;
    const t0 = performance.now();
    rec.ondataavailable = (e) => {
      if (e.data.size) {
        if (first < 0) first = performance.now() - t0;
        chunks.push(e.data);
      }
    };
    const done = new Promise<void>((r) => (rec.onstop = () => r()));
    rec.start(250);
    for (let i = 0; i < 45; i++) {
      g.fillStyle = `hsl(${i * 8},70%,50%)`;
      g.fillRect(0, 0, 540, 960);
      await new Promise((r) => requestAnimationFrame(r));
    }
    rec.stop();
    await done;
    const size = chunks.reduce((s, b) => s + b.size, 0);
    out(`(c2) MediaRecorder take of 1.5 s as ${mime}: ${(size / 1e3).toFixed(0)} KB, first data after ${Math.round(first)} ms (${(performance.now() - t0).toFixed(0)} ms in all)`);
  } catch (e) {
    out(`(c2) MediaRecorder take failed: ${String(e).slice(0, 80)}`);
  }
}

export async function runAudioCheck(file: File | null, out: Log): Promise<string> {
  const lines: string[] = [];
  const log: Log = (l) => (lines.push(l), out(l));
  const ua = navigator.userAgent;
  log(`(h) WebView: ${/Chrome\/([\d.]+)/.exec(ua)?.[0] ?? ua}${isNative ? ' · app' : ' · browser'}`);
  log(`    UA: ${ua}`);

  await h264Trials(log);
  await ladderTrial(log);
  await slowTrial(log);
  await h264Speed(log);
  await recorderTrial(log);

  // (b) native AAC, (c) the WASM encoder
  const { nativeAac, loadWasmAac, AUDIO_BITRATE } = await import('../engine/audioExport');
  const native = await nativeAac();
  log(`(b) native AudioEncoder AAC-LC 48 kHz stereo 128k: ${native}`);
  try {
    log(`(b) AudioEncoder: ${typeof AudioEncoder}, AudioDecoder: ${typeof AudioDecoder}, AAC decoder: ${typeof AudioDecoder !== 'undefined' ? (await AudioDecoder.isConfigSupported({ codec: 'mp4a.40.2', sampleRate: 44100, numberOfChannels: 2 })).supported : 'n/a'}, MP3 decoder: ${typeof AudioDecoder !== 'undefined' ? (await AudioDecoder.isConfigSupported({ codec: 'mp3', sampleRate: 44100, numberOfChannels: 2 })).supported : 'n/a'}`);
  } catch (e) {
    log(`(b) decoder probe error ${String(e).slice(0, 60)}`);
  }
  try {
    let t0 = performance.now();
    await loadWasmAac();
    log(`(c) WASM AAC chunk load + register: ${ms(t0)}`);
    const { Output, Mp4OutputFormat, BufferTarget, AudioBufferSource } = await import('mediabunny');
    const n = 48_000 * 20;
    const buf = new AudioBuffer({ length: n, sampleRate: 48_000, numberOfChannels: 2 });
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < n; i++) d[i] = 0.3 * Math.sin((2 * Math.PI * (220 + 110 * c) * i) / 48_000) * (0.6 + 0.4 * Math.sin(i / 9000));
    }
    const target = new BufferTarget();
    const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target });
    const src = new AudioBufferSource({ codec: 'aac', bitrate: AUDIO_BITRATE });
    output.addAudioTrack(src);
    await output.start();
    t0 = performance.now();
    await src.add(buf);
    src.close();
    await output.finalize();
    log(`(c) WASM AAC encode of 20 s: ${ms(t0)} → ${((target.buffer?.byteLength ?? 0) / 1e6).toFixed(2)} MB`);
  } catch (e) {
    log(`(c) WASM AAC FAILED: ${String(e).slice(0, 100)}`);
  }

  // (f) audio latency
  try {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new C();
    log(`(f) AudioContext: sampleRate ${ctx.sampleRate}, baseLatency ${f1(ctx.baseLatency * 1000)} ms, outputLatency ${f1((ctx.outputLatency ?? NaN) * 1000)} ms (speaker; plug in Bluetooth and run again to see the second value)`);
    void ctx.close();
  } catch (e) {
    log(`(f) AudioContext error ${String(e).slice(0, 60)}`);
  }

  // (g) + (e) the picked file
  if (file) {
    log(`(g) chooser returned: "${file.name}", ${(file.size / 1e6).toFixed(2)} MB, type "${file.type || '(none)'}"`);
    try {
      const w = new Worker(new URL('../music/beat.worker.ts', import.meta.url), { type: 'module' });
      const h0 = heapMB();
      let peak = h0;
      const timer = setInterval(() => (peak = Math.max(peak, heapMB())), 100);
      const t0 = performance.now();
      const r = await new Promise<{ bpm?: number; length?: number; error?: string; why?: string }>((resolve) => {
        w.onmessage = (e) => (e.data.result ? resolve({ bpm: e.data.result.bpm, length: e.data.result.length }) : e.data.error ? resolve({ error: e.data.error, why: e.data.why }) : undefined);
        w.onerror = (e) => resolve({ error: 'worker', why: e.message });
        w.postMessage({ id: 1, blob: file });
      });
      clearInterval(timer);
      w.terminate();
      log(`(e) streaming beat finding (Worker): ${r.error ? `${r.error} (${r.why})` : `${r.bpm!.toFixed(1)} BPM, ${r.length!.toFixed(1)} s song`} in ${ms(t0)}; main-thread JS heap ${f1(h0)} → peak ${f1(peak)} MB (the Worker's own heap is not visible here)`);
      const { decodeRange } = await import('../music/section');
      const t1 = performance.now();
      const d = await decodeRange(file, 30, 20);
      log(`(e) section decode (20 s at 0:30): ${d.buffer.duration.toFixed(1)} s from ${d.from.toFixed(2)} in ${ms(t1)}`);
    } catch (e) {
      log(`(e) FAILED: ${String(e).slice(0, 100)}`);
    }
  } else log('(g)/(e) no file picked: pick a song with the button, then Run again');

  // (d) a 10 s click-track Reel through the real export, saved to the gallery
  try {
    const { flashClip } = await import('../engine/audioTest');
    const { recordClip, probeLadder } = await import('../engine/export');
    const clip = flashClip(128, 10);
    const t0 = performance.now();
    const r = await recordClip(clip.c, 10, clip.draw, () => {}, { src: clickWav(128, 12), start: 0, vol: 1 });
    clip.done();
    log(`(d) 10 s 128 BPM click-track Reel: ${((performance.now() - t0) / 1000).toFixed(1)} s to export, ${(r.blob.size / 1e6).toFixed(2)} MB, video ${r.encoder}, audio ${r.audio ?? 'none'}${r.audioWhy ? ' (' + r.audioWhy + ')' : ''}, WebCodecs H.264 rung ${(await probeLadder())?.rung ?? 'none'}`);
    if (isNative) {
      const { saveToGallery } = await import('./nativeSave');
      const res = await saveToGallery([{ blob: r.blob, name: `postique-audio-check-${Date.now()}.${r.ext}`, type: r.type }]);
      log(`(d) saved to the gallery: ${res}. Play it: does every white flash land with a click?`);
    } else log('(d) not the app: not saved to a gallery');
  } catch (e) {
    log(`(d) FAILED: ${String(e).slice(0, 120)}`);
  }
  lastReport = lines.join('\n');
  return lastReport;
}
