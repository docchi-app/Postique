/*
 * Motion move registry (transitions-core S3, factory ask I-3). A move is DATA registered by id: its default duration, whether it is a signature
 * move (plays in after the clear; `soft` is the quiet rise every other layer gets), and its pose over u = 0..1 at amplitude `am`.
 * motion.ts looks moves up here, so a new template can add a move (`registerMove`) without editing motion.ts. The poses below are the owner-approved
 * v2 composer's, moved verbatim from motion.ts: today's moves stay pixel-equal. The named ids pop / drop / sweep / rise are the template-facing names
 * of spin / slam / wipe / soft (same move, same pixels).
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

export const MOVES: Record<string, MoveDef> = { soft, slam, spin, rows, wipe };
// The named moves a template author writes (same defs: no second copy of any pose).
MOVES.rise = soft;
MOVES.drop = slam;
MOVES.pop = spin;
MOVES.sweep = wipe;

/** Add a move (or replace one) by id: a new template's own move needs no edit of motion.ts. */
export function registerMove(id: string, def: MoveDef) {
  MOVES[id] = def;
}
/** The def of a move id; an unknown id falls back to the quiet rise (never a crash on an old or new doc). */
export const moveOf = (id: string): MoveDef => MOVES[id] ?? soft;
export const MOVE_IDS = (): string[] => Object.keys(MOVES);
