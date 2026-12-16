#!/usr/bin/env node
// Download the CC0 Freesound previews named in sources.mjs into samples/.raw/ (git-ignored), verifying CC0 on each page,
// then cut the slices into samples/cc0/*.flac and write samples/cc0/sources.json (id, title, author, page, licence, slice).
// Usage: node music-gen/samples/fetch.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SOUNDS, SLICES } from './sources.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), RAW = path.join(HERE, '.raw'), DST = path.join(HERE, 'cc0');
fs.mkdirSync(RAW, { recursive: true }); fs.mkdirSync(DST, { recursive: true });
const CC0 = /creativecommons\.org\/publicdomain\/zero\/1\.0/;
const meta = {};
for (const id of Object.keys(SOUNDS)) {
  const r = await fetch(`https://freesound.org/s/${id}/`), h = await r.text();
  const licence = (h.match(/href="(https?:\/\/creativecommons\.org\/[^"]+)"/) || [])[1] || '';
  if (!CC0.test(licence)) throw new Error(`sound ${id} is not CC0 (${licence})`);
  const title = (h.match(/<title>Freesound - (.*) by [^<]*<\/title>/) || [])[1];
  const author = decodeURIComponent((r.url.match(/\/people\/([^/]+)\//) || [])[1] || '');
  const preview = (h.match(/https:\/\/cdn\.freesound\.org\/previews\/[^"]+-hq\.mp3/) || [])[0];
  const file = path.join(RAW, id + '.mp3');
  if (!fs.existsSync(file)) fs.writeFileSync(file, Buffer.from(await (await fetch(preview)).arrayBuffer()));
  meta[id] = { id: +id, title, author, page: r.url, licence, preview };
  console.log('ok', id, author, title);
}
const decode = (f, ss, t) => {
  const b = execFileSync('ffmpeg', ['-loglevel', 'error', '-ss', String(ss), '-t', String(t + 0.05), '-i', f, '-f', 'f32le', '-ac', '1', '-ar', '44100', '-'], { maxBuffer: 1 << 28 });
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
};
const out = {};
for (const [name, [id, ss, len, extra = {}]] of Object.entries(SLICES)) {
  let x = decode(path.join(RAW, id + '.mp3'), ss, len);
  // trim to the onset (first sample within 30 dB of the peak, minus 2 ms)
  let pk = 0; for (const v of x) pk = Math.max(pk, Math.abs(v));
  const th = pk * 0.03; let s0 = 0; while (s0 < x.length && Math.abs(x[s0]) < th) s0++;
  s0 = extra.midi ? 0 : Math.max(0, s0 - 88);
  x = x.slice(s0, s0 + Math.round(len * 44100));
  // normalise to -1 dBFS, 3 ms fade-in for sustained slices, fade-out over the last 25%
  const g = 0.89 / pk, n = x.length, fo = Math.round(n * 0.25), fi = extra.midi ? 132 : 0;
  for (let i = 0; i < n; i++) { let e = g; if (i < fi) e *= i / fi; if (i > n - fo) e *= ((n - i) / fo) ** 2; x[i] *= e; }
  const tmp = path.join(RAW, name + '.f32');
  fs.writeFileSync(tmp, Buffer.from(x.buffer));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', '44100', '-ac', '1', '-i', tmp, '-c:a', 'flac', '-sample_fmt', 's16', path.join(DST, name + '.flac')]);
  out[name] = { ...meta[id], slice: { start: ss, length: len }, ...extra };
}
fs.writeFileSync(path.join(DST, 'sources.json'), JSON.stringify(out, null, 1) + '\n');
console.log(Object.keys(out).length, 'slices ->', DST);
