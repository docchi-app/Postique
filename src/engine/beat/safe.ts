/**
 * Where text of a Reel may sit so no app button covers it: the Reels bands (12% top, 22% bottom, and the strip of buttons down the right
 * edge, 16% wide from 38% of the height). Design units of a 360×640 story. The big words of a beat template pop to about 1.15× on the beat,
 * so their fitted width leaves that room inside the strip. qa/safezones.mjs (PRESETS=reels STRICT=1) checks every accent frame.
 */
/** Centre line of Reels text: left of the middle, so a word that pops stays clear of the right strip (it starts at x = 302). */
export const REELS_CX = 165;
/** Widest a pop-able word or line is fitted to. */
export const REELS_W = 230;
/** Lowest a line of text may end (the bottom band starts at y = 499). */
export const REELS_BOTTOM = 494;
