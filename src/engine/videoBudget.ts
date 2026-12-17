/**
 * The size budget of an exported video (D-045). WhatsApp refuses media over about 16 MB, so every video stays at or under 15 MB (decimal:
 * 15,000,000 bytes, a margin under the limit). Kept free of imports so the QA unit check (qa/bitrate.mjs) can load it on its own.
 */

/** The most bytes a video file may have. */
export const MAX_VIDEO_BYTES = 15_000_000;
/** The usual target bitrate: 1080x1920 at 12 Mbps looks clean and is what short clips keep. */
export const VIDEO_BITRATE = 12_000_000;
/** An encoder's file lands a little over or under its target; 8% headroom keeps it under the cap on the first try. */
export const BITRATE_HEADROOM = 0.92;
/** When the file still comes out over the cap, it is encoded once more at this share of the first bitrate. */
export const RETRY_SHARE = 0.8;

/**
 * Target bitrate (bits per second) for a clip of `seconds`: 12 Mbps, or lower when 12 Mbps would pass 15 MB.
 * `audioBps` is a soundtrack's share of the same file (0 for a silent video; 128 kbps for AAC music): it comes off the budget.
 */
export function videoBitrate(seconds: number, audioBps = 0): number {
  const fit = Math.floor(((MAX_VIDEO_BYTES * 8) / Math.max(seconds, 0.001) - audioBps) * BITRATE_HEADROOM);
  // Never below 400 kbps: an encoder refuses 0, and a clip so long that audio takes the whole budget is not something the app makes.
  return Math.max(400_000, Math.min(VIDEO_BITRATE, fit));
}

/** The AAC track of a Reel with music: 128 kbps stereo at 48 kHz (spike S2). Its bytes count against the same 15 MB. */
export const AUDIO_BITRATE = 128_000;

/** Bitrate of the one re-encode, for a file that came out over the cap. */
export const retryBitrate = (bitrate: number) => Math.floor(bitrate * RETRY_SHARE);

/** The 720p rung of the H.264 ladder (B-042a) never goes below this: a 720p picture under 3 Mbps blocks up on photo motion. */
const SMALL_RUNG_FLOOR = 3_000_000;
const FULL_PIXELS = 1920 * 1080;

/**
 * A clip's bitrate on a rung with `pixels` per frame: the 1080p budget scaled by the pixel ratio (720×1280 gets 44%), never below SMALL_RUNG_FLOOR
 * and never above the budget itself (a long clip's budget can already be under the floor). 1080p rungs pass through unchanged.
 */
export function rungBitrate(bitrate: number, pixels: number): number {
  if (pixels >= FULL_PIXELS) return bitrate;
  return Math.min(bitrate, Math.max(SMALL_RUNG_FLOOR, Math.floor((bitrate * pixels) / FULL_PIXELS)));
}
