/*
 * The opening (1.66 s): the mark turns into the name, the name folds into the dot on its i, the dot dips, springs up as a 4:5 slide,
 * pulls Home up behind it and opens into the real "Start with your photos" button. Copied from the approved mockup
 * (mockups/brand-kit/index.html on design/brand-kit): shapes, times and curves are its own, do not tune them here.
 *
 * Everything is worked out before a part starts and then played by the browser (transform and opacity only), so a busy page cannot stop it.
 * One animation per property per element in each part, and a hard cut runs on to the end: two on one element, or a 1 ms step, look right
 * when stepped through but not when played.
 *
 * index.html draws the first frame and decides whether there is an opening (`window.__pqOpening`). It never holds the app back:
 * React starts at once, and Home is only waited for, never asked for.
 */
import { BURSTS, FIT, LETTERS, MID, P_PATH, WM, WM_DOT, WM_VIEWBOX, type Letter } from './mark';
import { bus } from '../drafts/bus';
import { readDraftsEarly } from '../drafts/store';

type Boot = { dy: number; go: boolean; onGo?: () => void; taken?: boolean };
declare global {
  interface Window {
    __pqOpening?: Boot;
  }
}
type Frame = Keyframe & { transform?: string };
type Add = (e: Element | null, k: Keyframe[], o: KeyframeAnimationOptions) => void;
type Geo = ReturnType<typeof measure>;

/* when each part starts and how long it takes, ms */
const TM = { dot: [80, 420], name: [100, 400], out: [152, 350], fold: [800, 240], dip: [1090, 110], up: [1200, 350], words: [1550, 100], end: 1660 } as const;
/** Home has this long to appear before the opening gives up and shows whatever is there. */
const GIVE_UP = 8000;
/** The drafts list and its row may take this long, not counting time in which the page was blocked. */
const LIST_WAIT = 1000;

const bez = (x1: number, y1: number, x2: number, y2: number) => (x: number) => {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  let a = 0, b = 1, u = 0;
  for (let i = 0; i < 22; i++) {
    u = (a + b) / 2;
    if (3 * u * (1 - u) * (1 - u) * x1 + 3 * u * u * (1 - u) * x2 + u * u * u < x) a = u;
    else b = u;
  }
  return 3 * u * (1 - u) * (1 - u) * y1 + 3 * u * u * (1 - u) * y2 + u * u * u;
};
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const at = (x: number, y: number, sx = 1, sy = sx): Frame => ({ transform: `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${sx.toFixed(4)},${sy.toFixed(4)})` });
/** The dot is a 16 by 20 box: placed by its middle and size, and turned. */
const turnAt = (x: number, y: number, w: number, h: number, a: number): Frame => ({
  transform: `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${a.toFixed(2)}deg) scale(${(w / 16).toFixed(4)},${(h / 20).toFixed(4)}) translate(-8px,-10px)`,
});
const dotAt = (x: number, y: number, w: number, h: number) => at(x - w / 2, y - h / 2, w / 16, h / 20);
const frames = (ms: number, f: (u: number) => Frame) => Array.from({ length: Math.round(ms / 8) + 1 }, (_, i) => f(i * 8 >= ms ? 1 : (i * 8) / ms));
const GO = bez(0.6, 0, 0.12, 1), IN = bez(0.55, 0, 0.75, 0.35), SINK = bez(0.4, 0, 0.5, 1), TOW = bez(0.3, 0.1, 0.12, 1);

/* the fold keeps the name's own letter gap on both sides of the stem, so no letter ever touches it */
const EL = 2592, ER = 2856, W0E = 754;

/** Widths, and where the finished dot is, from the middle of the launch frame. */
function measure(W: number, H: number, dy: number) {
  const NW = Math.min(268, W * 0.62), K = NW / WM.w, M = (FIT * 288) / 1024, M0 = 135 / 480;
  const x = (v: number) => (v - 2533.1) * K, y = (v: number) => (v + 264) * K;
  return {
    /** The middle, in page px. */
    ox: W / 2, oy: H / 2 + dy, NW, K, M, x, y,
    dot: [x(WM_DOT.x + WM_DOT.w / 2), y(WM_DOT.y + WM_DOT.h / 2)] as const,
    dw: WM_DOT.w * K,
    mx: (512 - MID[0]) * M, my: (534 - MID[1]) * M,
    rays: BURSTS.map((q) => [(q.x - MID[0]) * M, (q.y - MID[1]) * M, q.w * M, q.h * M, q.a] as const),
    cw: 52 * M0, ch: 65 * M0,
  };
}

const word = (g: Geo, ls: string) =>
  `<svg class="op-wd" viewBox="${WM_VIEWBOX}" style="left:${g.x(WM.x)}px;top:${g.y(WM.y)}px;width:${g.NW}px;height:${WM.h * g.K}px"><path d="${[...ls].map((l) => LETTERS[l as Letter]).join('')}"/></svg>`;
/* a box that hides everything past one edge; what is inside slides, the box does not */
const slot = (g: Geo, cls: string, l: number, t: number, w: number, h: number, ls: string) =>
  `<div class="op-bx ${cls}" style="left:${l}px;top:${t}px;width:${w}px;height:${h}px"><div style="position:absolute;left:${-l}px;top:${-t}px"><div class="op-in">${word(g, ls)}</div></div></div>`;

function stageHTML(g: Geo) {
  const { x, y, M } = g, T = y(-690), B = y(200) - T, w0 = x(W0E);
  const ray = (i: number, cls: string) => `<i class="op-fd ${cls}" style="transform:${turnAt(...g.rays[i]).transform}"></i>`;
  return `<div class="op-ink"></div><div class="op-c0" style="left:${g.ox}px;top:${g.oy}px"><div class="op-one">${slot(g, 'op-out', w0, T, x(5010) - w0, B, 'ostique')}<div class="op-pl">${word(g, 'p')}</div>
<svg class="op-mk" viewBox="352 294 320 480" style="left:${g.mx - 160 * M}px;top:${g.my - 240 * M}px;width:${320 * M}px;height:${480 * M}px"><path fill-rule="evenodd" d="${P_PATH}"/></svg>${ray(0, 'op-ry')}${ray(2, 'op-ry')}</div>
<div class="op-two">${slot(g, 'op-le', x(60), T, x(EL) - x(60), B, 'post')}${slot(g, 'op-ri', x(ER), T, x(5010) - x(ER), B, 'que')}${slot(g, 'op-st', x(2600), y(-706), x(2850) - x(2600), y(10) - y(-706), 'i')}</div>
<div class="op-tile"></div>${ray(1, 'op-m')}<i class="op-fd op-tw"></i></div>`;
}

/* a hard show or hide that runs on to the end of the opening: a 1 ms one is over before the browser draws it */
const cutter = (add: Add) => (e: Element | null, v: number, t: number) => {
  const d = TM.end - t;
  add(e, [{ opacity: 1 - v, easing: 'step-end' }, { opacity: v, offset: 1 / d }, { opacity: v }], { duration: d, delay: t });
};

/* part one: the mark turns into the name. Needs nothing from Home. */
function partOne(s: HTMLElement, g: Geo, add: Add) {
  const q1 = (c: string) => s.querySelector(c), cut = cutter(add);
  const { x, y, M, K } = g, [t0, d] = TM.name, [to, od] = TM.out, [tq, qd] = TM.dot;
  const w0 = x(W0E), pw = 627.8 * K, ph = 728 * K, px = x(382.5), py = y(-175), far = x(5010) - w0, gap = w0 - px - pw / 2;
  /* the mark is drawn to the same bones as the p, so squeezed to its size it is the p */
  add(q1('.op-mk'), frames(d, (u) => {
    const k = GO(u);
    return at(mix(0, px - g.mx, k), mix(0, py - g.my, k), mix(1, pw / (320 * M), k), mix(1, ph / (480 * M), k));
  }), { duration: d, delay: t0 });
  /* the letter p travels inside the mark's outline and takes over at the fastest moment, first on top, then alone, so there is never a grey double shape */
  cut(q1('.op-pl'), 1, t0 + 150);
  cut(q1('.op-mk'), 0, t0 + 162);
  add(q1('.op-pl'), frames(d, (u) => {
    const k = GO(u), a = mix((320 * M) / pw, 1, k), b = mix((480 * M) / ph, 1, k);
    return at(mix(g.mx, px, k) - px * a, mix(g.my, py, k) - py * b, a, b);
  }), { duration: d, delay: t0 });
  /* the letters come out from behind the mark: their box follows the mark's right edge, one letter gap away */
  add(q1('.op-out'), frames(d, (u) => {
    const k = GO(u);
    return at(mix(g.mx, px, k) + 160 * M * mix(1, pw / (320 * M), k) + gap - w0, 0);
  }), { duration: d, delay: t0 });
  add(q1('.op-out .op-in'), frames(od, (u) => at(mix(-far - 4, 0, GO(u)), 0)), { duration: od, delay: to });
  /* the flash goes off: the two outer bursts fly out and are gone, the middle one flies over the letters, turns upright and lands as the dot */
  s.querySelectorAll('.op-ry').forEach((e, i) => {
    const [rx, ry, w, h, a] = g.rays[i * 2], t = ((a - 90) * Math.PI) / 180;
    add(e, frames(200, (u) => {
      const v = 1 - (1 - u) ** 3, l = h * (1 - v), m = 26 * v + (h - l) / 2;
      return turnAt(rx + m * Math.cos(t), ry + m * Math.sin(t), w * (1 - v * v), l, a);
    }), { duration: 200, delay: tq });
  });
  const a = g.rays[1], z = g.dot, b = [a[0] + 44, a[1] - 44], e = [z[0] + 40, z[1] - 58], q = bez(0.3, 0, 0.3, 1);
  add(q1('.op-m'), frames(qd, (uu) => {
    const v = q(uu), w = 1 - v, f = (n: 0 | 1) => w * w * w * a[n] + 3 * w * w * v * b[n] + 3 * w * v * v * e[n] + v * v * v * z[n];
    return turnAt(f(0), f(1), mix(a[2], g.dw, v), mix(a[3], g.dw * 1.25, v), a[4] * w);
  }), { duration: qd, delay: tq });
}

/**
 * What the slide opens into: the real button while any of it is on screen above the tab bar. When none of it is (a tall drafts row on a short
 * screen, Creator setup), the first thing under the top bar, in a box of the button's kind: the dot still opens into Home.
 */
type Spot = { b: HTMLElement; left: number; top: number; width: number; height: number };
function spotNow(): Spot | null {
  const home = document.querySelector('.home:not([hidden])');
  if (!home) return null;
  const low = document.querySelector('.tabs')?.getBoundingClientRect().top ?? innerHeight;
  const shown = (e: Element) => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.top < low && r.bottom > 0;
  };
  const button = home.querySelector<HTMLElement>('.starts .st-photos');
  if (button && shown(button)) {
    const { left, top, width, height } = button.getBoundingClientRect();
    return { b: button, left, top, width, height };
  }
  const b = Array.from(home.children).find((e) => !e.matches('.top') && shown(e)) as HTMLElement | undefined;
  if (!b) return null;
  const r = b.getBoundingClientRect(), left = Math.max(16, r.left), top = Math.max(0, r.top);
  return { b, left, top, width: Math.min(innerWidth - 16, r.right) - left, height: Math.max(48, Math.min(120, Math.min(low, r.bottom) - top)) };
}
const moved = (a: Spot, z: Spot) => a.b !== z.b || (['left', 'top', 'width', 'height'] as const).some((k) => Math.abs(a[k] - z[k]) > 1);

/* part two: the name folds into the dot; the dot dips, springs up as a 4:5 slide, pulls Home up behind it and opens into the button */
function partTwo(s: HTMLElement, g: Geo, r: Spot, add: Add) {
  const { b } = r;
  const q1 = (c: string) => s.querySelector(c), cut = cutter(add);
  const [tf, df] = TM.fold, [td, dd] = TM.dip, [tu, du] = TM.up, [cx, cy] = g.dot, { x, y } = g;
  cut(q1('.op-one'), 0, tf);
  cut(q1('.op-two'), 1, tf);
  const wl = x(EL) - x(60) + 4, wr = x(5010) - x(ER) + 4;
  add(q1('.op-le .op-in'), frames(df - 40, (u) => at(wl * IN(u), 0)), { duration: df - 40, delay: tf });
  add(q1('.op-ri .op-in'), frames(df - 40, (u) => at(-wr * IN(u), 0)), { duration: df - 40, delay: tf });
  add(q1('.op-st .op-in'), frames(100, (u) => at(0, -(y(0) - y(-706) + 4) * IN(u))), { duration: 100, delay: tf + df - 100 });
  /* the dot takes the name in and is a little bigger for it */
  const k0 = g.dw / g.cw, DIP = 15;
  /* the slide: two round ends and a middle, so its corners stay true at every size */
  const w = r.width, H = r.height, X = r.left + w / 2 - g.ox, Y = r.top + H / 2 - g.oy, R = parseFloat(getComputedStyle(b).borderTopLeftRadius) || 20;
  const c = R + 8, lap = 6, mw = w - 2 * (c - lap), t = q1('.op-tile')!;
  t.innerHTML = ([[c, `${R}px 0 0 ${R}px`], [mw, '0'], [c, `0 ${R}px ${R}px 0`]] as const).map(([v, rr]) => `<i style="width:${v}px;height:${H}px;border-radius:${rr}"></i>`).join('');
  const up = bez(0.34, 0, 0.3, 1.1), grow = bez(0.4, 0, 0.3, 1), open = bez(0.5, 0, 0.16, 1), H0 = g.ch, W0 = g.cw, total = dd + du;
  const shape = (ms: number): [number, number, number, number] => {
    if (ms <= dd) {
      const k = SINK(ms / dd);
      return [cx, cy + DIP * k, W0 * (1 + 0.1 * k), H0 * (1 - 0.1 * k)];
    }
    const u = (ms - dd) / du, j = grow(Math.min(1, u / 0.72)), hh = mix(H0 * 0.9, H, j), n = open(Math.max(0, (u - 0.36) / 0.64));
    return [mix(cx, X, n), mix(cy + DIP, Y, up(u)), mix(mix(W0 * 1.1, hh * 0.8, Math.min(1, u * 4)), w, n), hh];
  };
  [0, 1, 2].forEach((i) => add(t.children[i], frames(total, (u) => {
    const [mx, my, W, hh] = shape(u * total), k = hh / H, l = mx - W / 2, T = my - hh / 2;
    return i === 0 ? at(l, T, k) : i === 1 ? at(l + (c - lap) * k, T, (W - 2 * (c - lap) * k) / mw, k) : at(l + W - c * k, T, k);
  }), { duration: total, delay: td }));
  /* one animation for the slide's whole life: with two, the browser holds the second one's start and the slide stays hidden when played live */
  const life = TM.words[0] + TM.words[1] - td;
  add(t, [{ opacity: 0, easing: 'step-end' }, { opacity: 1, offset: 1 / life }, { opacity: 1, offset: (TM.words[0] - td) / life }, { opacity: 0 }], { duration: life, delay: td });
  /* a twin of the dot takes over: two movements on one dot make a busy phone hold both */
  add(q1('.op-tw'), frames(td + dd - tf, (u) => {
    const ms = tf + u * (td + dd - tf);
    if (ms >= td) return dotAt(...shape(ms - td));
    const k = mix(k0, 1, IN(Math.min(1, (ms - tf) / df)));
    return dotAt(cx, cy, g.cw * k, g.ch * k);
  }), { duration: td + dd - tf, delay: tf, fill: 'forwards' });
  const D2 = td + dd - 10 - tf;
  add(q1('.op-tw'), [{ opacity: 0, easing: 'step-end' }, { opacity: 1, offset: 1 / D2 }, { opacity: 1, offset: (td + 10 - tf) / D2 }, { opacity: 0 }], { duration: D2, delay: tf });
  cut(q1('.op-m'), 0, tf);
  cut(b, 1, tu + du - 1);
  /* the ground turns into Home's own while Home is still below the screen, so nothing on Home is ever dimmed */
  add(q1('.op-ink'), [{ opacity: 1 }, { opacity: 0 }], { duration: dd, delay: td });

  /* Home: what is on screen rises from below it, the right column from 90 px further; what sits above the button fades in */
  const home = b.closest('.home')!, bar = document.querySelector<HTMLElement>('.tabs');
  const low = bar ? bar.getBoundingClientRect().top : innerHeight, D = low - r.top + 4;
  const seen = (e: Element) => e.getBoundingClientRect().top < innerHeight;
  /* Set down below the screen only as the ground starts to change (the hold is part of the one movement), not before: a card that is off screen is not drawn. */
  const go = (e: Element | null, dy: number, dl: number, ms: number) => {
    const hold = tu + dl - td, all = hold + ms;
    const k = frames(ms, (u) => ({ transform: `translateY(${(dy * (1 - TOW(u))).toFixed(2)}px)` }));
    add(e, [{ ...k[0], offset: 0 }, ...k.map((f, i) => ({ ...f, offset: (hold + (ms * i) / (k.length - 1)) / all }))], { duration: all, delay: td, fill: 'forwards' });
  };
  if (bar) go(bar, bar.offsetHeight + 2, -60, 200);
  /* Home's own child that holds what the slide opens into */
  let own = b;
  while (own.parentElement !== home) own = own.parentElement!;
  let below = false, late = 56;
  for (const e of Array.from(home.children)) {
    if (e === own) {
      below = true;
      if (own !== b) for (const o of Array.from(own.children)) if (o !== b) go(o, D, 48, 380);
    } else if (!below) {
      add(e, [{ opacity: 0 }, { opacity: 1 }], { duration: 140, delay: tu + 190 });
      add(e, frames(200, (u) => ({ transform: `translateY(${(-10 * (1 - TOW(u))).toFixed(2)}px)` })), { duration: 200, delay: tu + 190 });
    } else if (seen(e)) {
      const cards = Array.from(e.querySelectorAll('.card')).filter(seen);
      if (cards.length && e.matches('.grid')) {
        const left = cards[0].getBoundingClientRect().left;
        cards.forEach((k) => {
          const far = k.getBoundingClientRect().left > left + 1;
          go(k, D + (far ? 90 : 0), far ? 78 : 68, 380);
        });
      } else {
        go(e, D, late, 380);
        late = Math.min(late + 6, 68);
      }
    }
  }
}

let skipNow: (() => boolean) | null = null;
/** Straight to Home (120 ms): a tap, a reminder, a shared photo, Android's Back. False when no opening is running or it was cut short already. */
export const skipOpening = () => !!skipNow?.();
/** Is there an opening on this start? Home then has no entrance of its own. */
export const openingOn = () => !!window.__pqOpening;

/*
 * "There were no drafts": then no row will come in above the button, and the slide can set off before the list is read. On a slow phone that
 * answer is stuck behind the drawing of Home's cards and would hold Home back by more than a second. Any change to the drafts sets the note to 0;
 * after a wrong note the row comes in late, and the slide is aimed again at where the button has gone.
 */
const NO_DRAFTS = 'pq.nodrafts.v1';
const noDrafts = (v?: boolean) => {
  try {
    if (v === undefined) return localStorage.getItem(NO_DRAFTS) === '1';
    if (v) localStorage.setItem(NO_DRAFTS, '1');
    else localStorage.setItem(NO_DRAFTS, '0');
  } catch {
    // Storage blocked: the list is waited for.
  }
  return false;
};
bus.addEventListener('change', () => noDrafts(false));

/**
 * Resolves when `ok()`, or after `ms` of time in which the page could work. Home's first draw can block it for over a second; a plain timer is then
 * overdue the moment the page is free and beats the answer that came in meanwhile. Here a blocked stretch counts for 50 ms at most.
 */
const until = (ok: () => boolean, ms: number) =>
  new Promise<void>((done) => {
    let last = performance.now(), left = ms;
    const step = () => {
      const now = performance.now();
      left -= Math.min(50, now - last);
      last = now;
      if (ok() || left <= 0) done();
      else setTimeout(step, 16);
    };
    step();
  });

let waiting: (() => void)[] = [];
/** Runs `f` once the opening is gone (at once when there is none). Until then nobody has seen what is under it. */
export const afterOpening = (f: () => void) => void (document.getElementById('opening') ? waiting.push(f) : f());

let aimed: Promise<unknown> = Promise.resolve();
/**
 * Home's cards wait for this: drawing them is one long task, and a drafts list that is answered while it runs is only heard after it. The slide would then
 * set off that much later. At once when there are no drafts, no opening, or it was skipped.
 */
export const openingAimed = () => aimed;

/** Starts the opening on the first frame index.html has drawn. Returns at once. */
export function startOpening() {
  const boot = window.__pqOpening, s = document.getElementById('opening');
  if (!boot || !s) return;
  boot.taken = true;
  // Nothing at all is stored yet: the first start, so no drafts either.
  try {
    if (!localStorage.length) noDrafts(true);
  } catch {
    // Storage blocked.
  }
  const all: Animation[] = [];
  let over = false, skipped = false, home = false;
  const end = () => {
    if (over) return;
    over = true;
    skipNow = null;
    s.remove();
    all.forEach((a) => a.cancel());
    removeEventListener('resize', onResize);
    removeEventListener('keydown', skip);
    waiting.forEach((f) => f());
    waiting = [];
  };
  const fade = (ms: number) => {
    if (over) return;
    s.style.pointerEvents = 'none';
    s.style.transition = `opacity ${ms}ms linear`;
    s.style.opacity = '0';
    setTimeout(end, ms + 20);
  };
  const width = innerWidth;
  // The phone was turned: every place worked out is wrong now.
  const onResize = () => innerWidth !== width && skip();
  let undoTwo = () => {};
  let letCards = () => {};
  aimed = new Promise<void>((r) => (letCards = r));
  const skip = () => {
    if (skipped) return false;
    skipped = true;
    letCards();
    // Home is late: remembered, and done when it is there.
    if (home) {
      undoTwo();
      fade(120);
    }
    return true;
  };
  skipNow = skip;
  s.addEventListener('click', skip);
  addEventListener('keydown', skip);
  addEventListener('resize', onResize);
  setTimeout(end, GIVE_UP);

  // Read now, before React and the drawing of the cards: the row is then in Home's first picture, and the button is where it stays.
  let drafts = -1;
  readDraftsEarly().then((n) => noDrafts(!(drafts = n)), () => (drafts = 0));
  // The row sits above the button and moves it: settled when there are no drafts, or when it is on the page.
  const settled = () => (drafts < 0 ? noDrafts() && !!document.querySelector('.home .starts .st-photos') : !drafts || !!document.querySelector('.home [data-draft]'));

  // Home is there when it is mounted and its drafts row has settled.
  const homeUp = new Promise<void>((r) => {
    const there = () => !!document.querySelector('.home') && (r(), true);
    if (there()) return;
    const mo = new MutationObserver(() => there() && mo.disconnect());
    mo.observe(document.getElementById('root')!, { childList: true });
  })
    .then(() => until(settled, LIST_WAIT))
    .catch(() => undefined)
    .then(() => {
      home = true;
      letCards();
      if (skipped) fade(120);
    });

  const run = async () => {
    if (!boot.go) await new Promise<void>((r) => (boot.onGo = r));
    if (over || skipped) return;
    const g = measure(s.clientWidth, s.clientHeight, boot.dy);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    s.innerHTML = stageHTML(g);
    // A WebView without a shared animation clock gets the still name too.
    if (reduced || !document.timeline || !('ready' in Animation.prototype)) {
      s.classList.add('op-still');
      s.querySelector<HTMLElement>('.op-m')!.style.transform = String(dotAt(...g.dot, g.dw, g.dw * 1.25).transform);
      await Promise.all([homeUp, new Promise((r) => setTimeout(r, 700))]);
      if (!skipped) fade(150);
      return;
    }
    const adder = (list: Animation[], t0?: number): Add => (e, k, o) => {
      if (!e) return;
      const a = e.animate(k, { fill: 'both', ...o });
      if (t0 !== undefined) a.startTime = t0;
      list.push(a);
      all.push(a);
    };
    s.classList.add('op-began');
    const one: Animation[] = [];
    // No start time given: the browser starts them together on the frame it first draws, so a busy page delays the start and never eats it.
    partOne(s, g, adder(one));
    await one[0].ready;
    const t0 = Number(one[0].startTime);
    await homeUp;
    if (over || skipped) return;
    const now = () => Number(document.timeline.currentTime);
    let spot = spotNow();
    if (!spot) {
      // Home is not what is on screen: hold the name, then a plain fade.
      setTimeout(() => !skipped && fade(150), Math.max(0, t0 + TM.fold[0] - now()));
      return;
    }
    const from = Math.max(t0, now() - TM.fold[0]);
    let two: Animation[] = [];
    // Home goes to its place at once. What the opening itself shows stays as it is and fades: put back to the start, the name would come up again.
    undoTwo = () => {
      const folded = now() - from >= TM.fold[0];
      two.forEach((a) => (folded && s.contains((a.effect as KeyframeEffect).target) ? a.pause() : a.cancel()));
    };
    const aim = () => {
      two = [];
      partTwo(s, g, spot!, adder(two, from));
      two.reduce((a, b) => (Number(b.effect!.getComputedTiming().endTime) > Number(a.effect!.getComputedTiming().endTime) ? b : a)).onfinish = end;
    };
    aim();
    // The button can still move (the drafts row, a font, the system bars): then the second part is made again for where it is now, on the same clock.
    const follow = () => {
      if (over || skipped) return;
      const next = spotNow();
      if (next && moved(spot!, next)) {
        // Taken away first: Home is measured where it rests.
        two.forEach((a) => a.cancel());
        spot = next;
        aim();
      }
      requestAnimationFrame(follow);
    };
    requestAnimationFrame(follow);
  };
  run().catch(end);
}
