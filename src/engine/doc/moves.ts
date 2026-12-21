/*
 * Motion move registry (transitions-core S3, factory ask I-3). A move is DATA registered by id: its default duration, whether it is a signature
 * move (plays in after the clear; `soft` is the quiet rise every other layer gets), and its pose over u = 0..1 at amplitude `am`.
 * motion.ts looks moves up here, so a new template can add a move (`registerMove`) without editing motion.ts. The poses below are the owner-approved
 * v2 composer's, moved verbatim from motion.ts: today's moves stay pixel-equal. The named ids pop / drop / sweep / rise are the template-facing names
 * of soft (rise); drop / pop / sweep / type / draw are the factory's own poses (F5).
 */
export type Pose = { a: number; dy: number; sc: number; rot: number; vis: number };
export const SETTLED: Pose = { a: 1, dy: 0, sc: 1, rot: 0, vis: 1 };

export type MoveDef = {
  /** Seconds at speed 1 (a part's own `dur` overrides). */
  dur: number;
  /** false = the quiet rise: not a signature move (it never clears or re-enters, see poseOf). */
  sig: boolean;
  /** true = a screen shake follows its impact (only Lively / Bold). `hit` is where in u the impact is. */
  shake?: { hit: number };
  /** true = the part's visible area is wiped open (`vis`), which pads the clip wider. */
  wipe?: boolean;
  pose: (u: number, am: number) => Pose;
};

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const eo3 = (u: number) => 1 - Math.pow(1 - u, 3);
export const eo5 = (u: number) => 1 - Math.pow(1 - u, 5);
export const eio = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

const soft: MoveDef = {
  dur: 0.7,
  sig: false,
  pose: (u, am) => {
    const eu = eo3(u);
    return { ...SETTLED, a: eu, dy: u < 1 ? (1 - eu) * 16 * Math.min(1, Math.max(0.6, am)) : 0 };
  },
};
const slam: MoveDef = {
  dur: 0.5,
  sig: true,
  shake: { hit: 0.6 },
  pose: (u, am) => {
    const s0 = 1 + 1.15 * am;
    const imp = 0.6;
    const sc = u < imp ? lerp(s0, 0.93, eo3(u / imp)) : lerp(0.93, 1, eio((u - imp) / (1 - imp)));
    return { a: clamp(u * 7), dy: 0, sc: u < 1 ? sc : 1, rot: u < 1 ? lerp(-12 * am - 4, 0, eo3(clamp(u / imp))) : 0, vis: 1 };
  },
};
const spin: MoveDef = {
  dur: 0.95,
  sig: true,
  pose: (u, am) => {
    const deg = 330 * am + 30;
    const sc = lerp(0.2, 1, eo5(u)) + 0.1 * am * Math.sin(Math.PI * u) * (1 - u);
    return { a: clamp(u * 6), dy: 0, sc: u < 1 ? sc : 1, rot: -(1 - eo3(u)) * deg, vis: 1 };
  },
};
const rows: MoveDef = {
  dur: 0.6,
  sig: true,
  pose: (u, am) => ({ a: clamp(u * 3), dy: u < 1 ? (1 - eo3(u)) * 14 * Math.max(0.6, am) : 0, sc: 1, rot: 0, vis: u < 1 ? eio(u) : 1 }),
};
const wipe: MoveDef = {
  dur: 1.0,
  sig: true,
  wipe: true,
  pose: (u, am) => ({ a: u > 0 ? 1 : 0, dy: 0, sc: u < 1 ? lerp(1 + 0.04 * am, 1, eo3(u)) : 1, rot: 0, vis: eio(u) }),
};

/*
 * The factory's signature moves (F5, D-079). Each has its own pose (they used to alias slam / spin / wipe). Only the new docs name them, so every old
 * doc (soft / slam / spin / rows / wipe) stays pixel-equal. A pose is pure: u 0..1 → pose, and u >= 1 is exactly SETTLED (the still is the settle pose).
 */
/** A damped spring from 0 up to 1 with a small overshoot (u 0..1). */
const spring = (u: number) => 1 - Math.exp(-7 * u) * Math.cos(11 * u);
/** type: the words come in left to right in four steps, each rising a little (a word at a time, not letter by letter). */
const type: MoveDef = {
  dur: 0.8,
  sig: true,
  pose: (u, am) => ({ a: clamp(u * 4), dy: u < 1 ? (1 - eo3(u)) * 10 * Math.max(0.6, am) : 0, sc: 1, rot: 0, vis: u < 1 ? Math.min(1, (Math.floor(u * 4) + 1) / 4) : 1 }),
};
/** draw: a line or motif draws itself open, left to right, at a steady pace (no scale, unlike the hero wipe). */
const draw: MoveDef = {
  dur: 1.2,
  sig: true,
  wipe: true,
  pose: (u) => ({ a: u > 0 ? 1 : 0, dy: 0, sc: 1, rot: 0, vis: u < 1 ? clamp(u * 1.04) * (2 - clamp(u * 1.04)) : 1 }),
};
/** sweep: the before/after reveal runs across the picture, left to right, an even ease (the reveal is the template's own change: `own`). */
const sweep: MoveDef = {
  dur: 1.4,
  sig: true,
  wipe: true,
  pose: (u) => ({ a: u > 0 ? 1 : 0, dy: 0, sc: 1, rot: 0, vis: eio(u) }),
};
/** drop: a card falls in from above and settles on a spring with a small tilt (no screen shake, unlike slam). */
const drop: MoveDef = {
  dur: 0.85,
  sig: true,
  pose: (u, am) => {
    const s = spring(u);
    return { a: clamp(u * 6), dy: u < 1 ? -(1 - s) * 150 * Math.max(0.6, am) : 0, sc: 1, rot: u < 1 ? -(1 - s) * 3 * Math.max(0.6, am) : 0, vis: 1 };
  },
};
/** pop: a price or a mark springs up to 1.15x and settles at 1. */
const pop: MoveDef = {
  dur: 0.6,
  sig: true,
  pose: (u, am) => {
    const top = 1 + 0.15 * Math.max(0.6, am);
    const sc = u < 0.55 ? lerp(0.4, top, eo3(u / 0.55)) : lerp(top, 1, eio((u - 0.55) / 0.45));
    return { a: clamp(u * 8), dy: 0, sc: u < 1 ? sc : 1, rot: 0, vis: 1 };
  },
};

export const MOVES: Record<string, MoveDef> = { soft, slam, spin, rows, wipe, type, draw, sweep, drop, pop };
// `rise` is the quiet rise under a template-facing name (same def as soft).
MOVES.rise = soft;

/** Add a move (or replace one) by id: a new template's own move needs no edit of motion.ts. */
export function registerMove(id: string, def: MoveDef) {
  MOVES[id] = def;
}
/** The def of a move id; an unknown id falls back to the quiet rise (never a crash on an old or new doc). */
export const moveOf = (id: string): MoveDef => MOVES[id] ?? soft;
export const MOVE_IDS = (): string[] => Object.keys(MOVES);
