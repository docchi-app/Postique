#!/usr/bin/env node
/*
 * Unit check of the video size rule (D-045, src/engine/videoBudget.ts): every export stays at or under 15 MB, because WhatsApp refuses
 * media over about 16 MB. The bitrate is min(12 Mbps, floor(15 MB x 8 / seconds x 0.92)); a file that still comes out too big is
 * encoded once more at 80% of that. Checks 4 s and 8 s stories (12 Mbps is kept) and the longest export, a 15 s swipe video
 * (the cap SWIPE_MAX in export.ts; qa/video.mjs checks the app's real longest, from the harness, is that long and encodes under 15 MB).
 *
 *   node qa/bitrate.mjs      (no browser, no dev server; needs Node 22.18 or newer to load the .ts file)
 */
import assert from 'node:assert/strict';
import { AUDIO_BITRATE, MAX_VIDEO_BYTES, VIDEO_BITRATE, videoBitrate, retryBitrate } from '../src/engine/videoBudget.ts';

const LONGEST = 15;
const rule = (s) => Math.min(12_000_000, Math.floor(((15_000_000 * 8) / s) * 0.92));
const cases = [
  [4, 12_000_000],
  [8, 12_000_000],
  [LONGEST, 7_360_000],
];
assert.equal(MAX_VIDEO_BYTES, 15_000_000);
assert.equal(VIDEO_BITRATE, 12_000_000);
for (const [s, want] of cases) {
  const got = videoBitrate(s);
  const mb = (got * s) / 8 / 1e6;
  console.log(`${String(s).padStart(4)} s: ${got} bps (${(got / 1e6).toFixed(2)} Mbps), expected size ${mb.toFixed(2)} MB, retry at ${retryBitrate(got)} bps`);
  assert.equal(got, rule(s), `${s} s: rule`);
  assert.equal(got, want, `${s} s: want ${want}`);
  assert.ok((got * s) / 8 <= MAX_VIDEO_BYTES * 0.92 + 1, `${s} s: expected size is over the cap`);
}
// 12 Mbps is only lowered once it would pass the cap with headroom: 9.2 s and longer.
assert.equal(videoBitrate(9.2), 12_000_000);
assert.ok(videoBitrate(9.3) < 12_000_000);
// For any clip length, the planned size is within the cap, and the bitrate never rises above 12 Mbps or reaches zero.
for (let s = 0.5; s <= 60; s += 0.25) {
  const b = videoBitrate(s);
  assert.ok(b > 0 && b <= 12_000_000, `${s} s: ${b}`);
  assert.ok((b * s) / 8 <= MAX_VIDEO_BYTES, `${s} s: ${(b * s) / 8} bytes planned`);
}
// A Reel with music (spike S2): the AAC track's 128 kbps comes off the budget first, so video + audio together stay under the cap.
assert.equal(AUDIO_BITRATE, 128_000);
assert.equal(videoBitrate(8, AUDIO_BITRATE), 12_000_000, '8 s with music: 12 Mbps still fits');
assert.equal(videoBitrate(10, AUDIO_BITRATE), Math.floor((12_000_000 - AUDIO_BITRATE) * 0.92), '10 s with music: the audio is taken off first');
for (const s of [8, 10, 15, 20]) {
  const v = videoBitrate(s, AUDIO_BITRATE);
  const total = ((v + AUDIO_BITRATE) * s) / 8;
  console.log(`${String(s).padStart(4)} s with music: video ${(v / 1e6).toFixed(2)} Mbps + audio 0.128 = ${(total / 1e6).toFixed(2)} MB planned`);
  assert.ok(total <= MAX_VIDEO_BYTES, `${s} s with music: ${total} bytes planned`);
  assert.ok(v <= videoBitrate(s), `${s} s: music never raises the video bitrate`);
}
assert.equal(videoBitrate(20, 0), videoBitrate(20), 'no audio = unchanged');
assert.equal(retryBitrate(7_360_000), 5_888_000);
assert.equal(retryBitrate(12_000_000), 9_600_000);
console.log('bitrate rule ok');
