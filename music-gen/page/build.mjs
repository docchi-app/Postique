#!/usr/bin/env node
// Builds the owner listening page (index.html + tracks/*.m4a) into music-gen/.tmp/page/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..'), OUT = path.join(ROOT, 'out'), DST = path.join(ROOT, '.tmp', 'page');
fs.mkdirSync(path.join(DST, 'tracks'), { recursive: true });
const report = JSON.parse(fs.readFileSync(path.join(OUT, 'report.json'), 'utf8'));
const files = fs.readdirSync(path.join(ROOT, 'tracks')).filter((f) => f.endsWith('.mjs')).sort();
const tracks = [];
for (const f of files) {
  const def = (await import(path.join(ROOT, 'tracks', f))).default;
  const map = JSON.parse(fs.readFileSync(path.join(OUT, def.id + '.json'), 'utf8'));
  const info = report.find((r) => r.id === def.id);
  // the artifact host serves .mp4, not .m4a: remux (stream copy, same AAC bitstream) into an audio-only MP4
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(OUT, def.id + '.m4a'), '-c', 'copy', '-movflags', '+faststart', '-f', 'mp4', path.join(DST, 'tracks', def.id + '.mp4')]);
  tracks.push({ id: def.id, title: def.title, vibe: def.vibe, bpm: def.bpm, key: def.key, length: map.length, beats: map.beats, downbeats: map.downbeats,
    sections: map.sections.map((s) => ({ name: s.name, kind: s.kind, start: s.start, end: s.end })), note: def.notes, changes: def.changes || 'Unchanged in round 2 (the owner liked it; kept as the quality and energy reference).', drop: (map.sections.find((x) => x.kind === 'drop') || {}).start ?? null, kB: Math.round(info.m4a.bytes / 1024), kbps: info.m4a.kbps, lufs: info.m4a.lufs, peak: info.m4a.samplePeak });
}
const src = JSON.parse(fs.readFileSync(path.join(ROOT, 'samples', 'cc0', 'sources.json'), 'utf8'));
const credits = Object.values(Object.fromEntries(Object.values(src).map((v) => [v.id, { id: v.id, title: v.title, author: v.author, page: v.page, licence: v.licence }])));
const html = fs.readFileSync(path.join(HERE, 'template.html'), 'utf8').replace('/*TRACKS*/[]', JSON.stringify(tracks)).replace('/*CREDITS*/[]', JSON.stringify(credits));
fs.writeFileSync(path.join(DST, 'index.html'), html);
console.log('page ->', DST, tracks.length, 'tracks');
