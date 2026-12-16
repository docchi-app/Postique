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
// W2: reels run 8 to 20 s. 20 s is about 5.5 Mbps; music's share (AAC, 128 kbps) comes off the budget first.
for (const s of [8, 9.6, 10, 15, 17.6, 20]) {
  for (const audio of [0, 128_000]) {
    const b = videoBitrate(s, audio);
    assert.ok(b > 0 && b <= 12_000_000, `${s} s +${audio}: ${b}`);
    assert.ok(((b + audio) * s) / 8 <= MAX_VIDEO_BYTES, `${s} s +${audio}: ${((b + audio) * s) / 8} bytes planned`);
  }
}
assert.equal(videoBitrate(20), Math.floor(((15_000_000 * 8) / 20) * 0.92));
assert.ok(videoBitrate(20) > 5_400_000 && videoBitrate(20) < 5_600_000, '20 s is about 5.5 Mbps');
assert.equal(videoBitrate(20, 128_000), Math.floor(((15_000_000 * 8) / 20 - 128_000) * 0.92));
assert.equal(videoBitrate(9, 0), videoBitrate(9));
// W3b: the AAC track is 128 kbps; with it the planned file (video + audio) of 8, 10, 15 and 20 s stays at or under 13.83 MB (15 MB x 0.92).
assert.equal(AUDIO_BITRATE, 128_000);
for (const s of [8, 10, 15, 20]) {
  const planned = ((videoBitrate(s, AUDIO_BITRATE) + AUDIO_BITRATE) * s) / 8 / 1e6;
  console.log(`${String(s).padStart(4)} s with music: ${(videoBitrate(s, AUDIO_BITRATE) / 1e6).toFixed(2)} Mbps video + 0.128 audio = ${planned.toFixed(2)} MB planned`);
  assert.ok(planned <= 13.83 + 1e-9, `${s} s with music plans ${planned.toFixed(2)} MB`);
}
assert.equal(retryBitrate(7_360_000), 5_888_000);
assert.equal(retryBitrate(12_000_000), 9_600_000);
console.log('bitrate rule ok');
