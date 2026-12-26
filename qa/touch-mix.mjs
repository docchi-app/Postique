/*
 * The gate for "no touch can leave the editor dead" (features/touch-text-fixes.md A1 to A3). Real touch through CDP, English.
 * Parts: the owner's own steps; each gesture with its end lost, cancelled or cut by the app going away; capture refused; a seeded
 * random mix. After every step the "alive" test: a swipe turns the slide, a tap selects the words, the handle turns them.
 * URL=<server> node qa/touch-mix.mjs. W=360|412 one width (CI: a job each), STEPS=100 mix steps a width (300 by hand), SEED=1 first seed,
 * PARTS=owner,ends,cap,draft,hands,mix (short: one piece of ends)
 */
import { launch, openCard, addPhotos, URL_ } from './drafts-lib.mjs';

const STEPS = +(process.env.STEPS || 100);
const SEED = +(process.env.SEED || 1);
const LANES = 4;
const PARTS = (process.env.PARTS || 'owner,ends,cap,draft,hands,mix').split(',');
const SIZES = [[360, 640], [412, 915]].filter(([w]) => !process.env.W || +process.env.W === w);
let fails = 0;
let checks = 0;
const report = (name, bad) => {
  checks++;
  if (bad.length) fails++;
  console.log(`${bad.length ? 'FAIL' : 'ok  '} ${name}${bad.length ? ': ' + bad.join('; ') : ''}`);
};

/** One phone: a page, its fingers and what they can see. */
async function phone(w, h) {
  const { page, errors, close } = await launch({ w, h });
  const cdp = await page.context().newCDPSession(page);
  const pause = (ms) => page.waitForTimeout(ms);
  const fingers = new Map();
  const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [...fingers].map(([id, [x, y]]) => ({ id, x, y })) });
  const put = async (id, x, y) => (fingers.set(id, [x, y]), send('touchStart'));
  const mv = async (id, x, y) => (fingers.set(id, [x, y]), send('touchMove'));
  const lift = async (id) => (fingers.delete(id), send(fingers.size ? 'touchMove' : 'touchEnd'));
  const all = async () => {
    for (const id of [...fingers.keys()]) await lift(id);
  };
  const cancel = async () => (fingers.clear(), send('touchCancel'));
  const glide = async (id, dx, dy, n = 4) => {
    const [x, y] = fingers.get(id);
    for (let i = 1; i <= n; i++) {
      await mv(id, x + (dx * i) / n, y + (dy * i) / n);
      await pause(16);
    }
  };
  const tapAt = async (x, y) => {
    await put(0, x, y);
    await pause(30);
    await lift(0);
  };
  const st = () =>
    page.evaluate(() => {
      const c = (e) => {
        const r = e?.getBoundingClientRect();
        return r && r.width ? { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height, t: r.y } : null;
      };
      const ring = document.querySelector('.v2-outline.words');
      const chips = [...document.querySelectorAll('.pchip[aria-pressed]:not(.tog)')];
      return {
        ring: c(ring),
        r: Number(/rotate\(([-\d.]+)/.exec(ring?.style.transform)?.[1] ?? 0),
        turn: c(document.querySelector('.w-grip.turn')),
        size: c(document.querySelector('.w-grip.size')),
        moving: !!document.querySelector('.v2-outline.moving'),
        pv: c(document.querySelector('.preview')),
        slide: chips.findIndex((b) => b.classList.contains('on')),
        n: chips.length,
        tool: [...document.querySelectorAll('.v2-bar .v2-tool')].findIndex((e) => e.classList.contains('on')) + 1,
      };
    });
  /** Waits for what is expected, no longer than needed. */
  const until = async (ok, ms = 1500) => {
    const end = Date.now() + ms;
    for (;;) {
      const s = await st();
      if (ok(s) || Date.now() > end) return s;
      await pause(30);
    }
  };
  /** The picture has stopped moving: the camera after a swipe, the sheet after a tool change. */
  const still = async () => {
    let last = '';
    for (let i = 0; i < 25; i++) {
      const now = await page.evaluate(() => {
        const c = document.querySelector('.preview canvas');
        const r = c.getBoundingClientRect();
        const t = document.createElement('canvas');
        t.width = 24;
        t.height = 24;
        const x = t.getContext('2d');
        x.drawImage(c, 0, 0, 24, 24);
        return [r.x, r.y, r.width, r.height].map(Math.round).join() + t.toDataURL();
      });
      if (now === last) return;
      last = now;
      await pause(70);
    }
  };
  const press = (selector) => page.evaluate((q) => document.querySelector(q)?.click(), selector);
  const tool = async (n) => {
    if ((await st()).tool === n) return;
    await press(`.v2-bar .v2-tool:nth-child(${n})`);
    // (the picture keeps its box while the sheet's contents change; a tap that comes too early is tried again by `pick`)
    await until((s) => s.tool === n);
    // the picture holds its drawing for 450 ms after a tool change: a strip on its way only moves on after that
    await pause(470);
    await still();
  };
  const goTo = async (i) => {
    const s = await st();
    if (!s.n || s.slide === i) return;
    await page.evaluate((n) => document.querySelectorAll('.pchip[aria-pressed]:not(.tog)')[n].click(), i);
    await until((x) => x.slide === i);
    await still();
  };
  const blur = () => page.evaluate(() => document.activeElement?.blur());

  let home = null; // where the words were last seen, for a tap when no ring says so
  const fresh = async ({ single = false, own = false } = {}) => {
    await all();
    await page.goto('about:blank');
    // no saved draft from the job before: words left big at the edge of the frame cannot be dragged further
    await cdp.send('Storage.clearDataForOrigin', { origin: new URL(URL_).origin, storageTypes: 'local_storage,indexeddb' });
    await page.goto(URL_);
    await page.evaluate(() => localStorage.setItem('postique.dev.hooks', '1'));
    await page.waitForSelector('.grid .card');
    await openCard(page, single ? /^Birthday wish$/ : /^Album pages$/);
    if (own) await addPhotos(page, 4);
    await still();
    home = null;
  };
  /**
   * Where the first words are now. Opening Words selects nothing, so their box is used to learn it, and the words are let go of again:
   * the selecting itself is always done by a tap on the picture.
   */
  const find = async () => {
    await tool(2); // (a tap at an old place may have picked a photo)
    await page.evaluate(() => document.querySelector('.v2 [data-key]')?.focus());
    const s = await until((x) => x.ring, 1000);
    await blur();
    await tapAt(4, s.pv.y);
    await until((x) => !x.ring, 1000);
    await still();
    // the picture may be smaller while a box has the keyboard: the place is kept as a share of it
    const now = await st();
    return s.ring && { x: now.pv.x + ((s.ring.x - s.pv.x) * now.pv.w) / s.pv.w, y: now.pv.y + ((s.ring.y - s.pv.y) * now.pv.h) / s.pv.h };
  };
  /** Words selected with their handles, whichever way the first tap behaves (keyboard or not). */
  const pick = async () => {
    await tool(2);
    let s = await until((x) => x.ring || home, 800);
    for (let i = 0; i < 4 && !s.turn; i++) {
      // (a place from before may be old: the words can have been moved and let go of since)
      const at = s.ring ?? (i || !home ? await find() : home);
      if (!at) break;
      await tapAt(at.x, at.y);
      s = await until((x) => x.turn, 300);
      await blur();
    }
    await blur();
    await still();
    s = await st();
    if (s.ring) home = s.ring;
    return s;
  };
  /**
   * Drags the turn handle round by `by` radians. Gives the words' angle with the finger down and not yet moved: a drag whose end was
   * lost still shows until then, and its being undone must not count as a turn.
   */
  const turnBy = async (s, by) => {
    const R = Math.hypot(s.turn.x - s.ring.x, s.turn.y - s.ring.y);
    const a0 = Math.atan2(s.turn.y - s.ring.y, s.turn.x - s.ring.x);
    await put(0, s.turn.x, s.turn.y);
    await pause(60);
    const from = (await st()).r;
    for (let i = 1; i <= 4; i++) {
      const q = a0 + (by * i) / 4;
      await mv(0, s.ring.x + R * Math.cos(q), s.ring.y + R * Math.sin(q));
      await pause(16);
    }
    await lift(0);
    return from;
  };
  const turns = async (bad) => {
    const s = await pick();
    if (!s.turn) return void bad.push('tap: no handles');
    // back towards upright, so it never sticks there
    const from = await turnBy(s, s.r > 0 ? -0.45 : 0.45);
    const b = await until((x) => Math.abs(x.r - from) > 12);
    if (Math.abs(b.r - from) <= 12) bad.push(`turn ${from}->${b.r}`);
    if (b.moving) bad.push('ring stays moving');
  };
  const swipes = async (bad) => {
    // Words open: a picked photo is let go of, and a swipe above the words is the strip's, selected or not.
    await tool(2);
    // a swipe that starts while the sheet or the strip is still moving lands elsewhere
    await still();
    const s = await st();
    if (s.n < 2) return;
    const d = s.slide >= s.n - 1 ? 1 : -1; // the way the finger goes
    await put(0, s.pv.x - 70 * d, s.pv.t + s.pv.h * 0.3);
    await glide(0, 140 * d, 0);
    await lift(0);
    const b = await until((x) => x.slide === s.slide - d);
    if (b.slide !== s.slide - d) bad.push(`swipe ${s.slide}->${b.slide}` + (process.env.SHOT ? JSON.stringify([s, b, await page.evaluate(() => [document.querySelector('.preview .live')?.style.touchAction, document.querySelector('.preview .live')?.className, document.querySelector('.sheet, [class*="sheet"]')?.className])]) : ''));
    await still();
  };
  const alive = async () => {
    const bad = [];
    try {
      await swipes(bad);
      await goTo(0);
      await turns(bad);
    } catch (e) {
      bad.push('ERR ' + String(e).split('\n')[0]);
    }
    return bad;
  };

  /* ---- ends that go wrong ---- */
  const lose = async () => {
    // The finger lifts and the app never hears of it, whatever the reason would be.
    await page.evaluate(() => {
      window.__lost = ['pointerup', 'pointercancel', 'lostpointercapture'].map((type) => {
        const f = (e) => e.stopImmediatePropagation();
        addEventListener(type, f, true);
        return [type, f];
      });
    });
    await all();
    await page.evaluate(() => window.__lost.forEach(([type, f]) => removeEventListener(type, f, true)));
  };
  const hidden = () =>
    page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
      delete document.visibilityState;
    });
  const gestures = {
    swipe: async () => {
      await tool(2);
      await goTo(1);
      const s = await st();
      await put(0, s.pv.x + 60, s.pv.t + s.pv.h * 0.3);
      await glide(0, -70, 0);
    },
    turn: async () => {
      const s = await pick();
      if (!s.turn) return;
      await put(0, s.turn.x, s.turn.y);
      await glide(0, 30, -20);
    },
    size: async () => {
      const s = await pick();
      if (!s.size) return;
      await put(0, s.size.x, s.size.y);
      await glide(0, 20, 20);
    },
    word: async () => {
      const s = await pick();
      if (!s.ring) return;
      await put(0, s.ring.x, s.ring.y);
      await glide(0, 20, 30);
    },
    pinch: async () => {
      const s = await pick();
      if (!s.ring) return;
      await put(0, s.ring.x - 20, s.ring.y);
      await put(1, s.ring.x + 20, s.ring.y);
      await glide(1, 40, 10);
    },
    hold: async () => {
      await tool(2);
      const s = await st();
      await put(0, s.pv.x, s.pv.t + s.pv.h * 0.3);
      await pause(230);
    },
    photo: async () => {
      // pick the photo under the finger, then drag it
      await tool(1);
      const s = await st();
      await tapAt(s.pv.x, s.pv.t + s.pv.h * 0.35);
      await pause(150);
      await put(0, s.pv.x, s.pv.t + s.pv.h * 0.35);
      await glide(0, 25, 20);
    },
  };
  const spare = async (s) => [s.pv.x - 40, s.pv.t + s.pv.h * 0.8];
  const ends = {
    up: all,
    cancel,
    lost: lose,
    // the finger is still down when the app goes away, and its `up` never comes
    hidden: async () => (await hidden(), lose()),
    blur: async () => (await page.evaluate(() => window.dispatchEvent(new Event('blur'))), lose()),
    second: async () => {
      await put(2, ...(await spare(await st())));
      await glide(2, 10, 5);
      await lift(0);
      await glide(2, 10, 5);
      await all();
    },
    second2: async () => {
      await put(2, ...(await spare(await st())));
      await glide(2, 10, 5);
      await lift(2);
      await all();
    },
    back: async () => {
      await page.evaluate(() => history.back());
      await pause(250);
      await all();
    },
    toolgo: async () => {
      await press('.v2-bar .v2-tool:nth-child(3)');
      await pause(150);
      await all();
    },
    sheet: async () => {
      await press('.v2-bar .v2-tool.on');
      await pause(150);
      await lose();
    },
  };
  /** Sheet drag, Back and undo: steps of their own. */
  const others = {
    sheetDrag: async () => {
      const g = await page.evaluate(() => {
        const r = document.querySelector('.grab, [class*="grab"]')?.getBoundingClientRect();
        return r && r.height ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null;
      });
      if (!g) return;
      await put(0, g.x, g.y);
      await glide(0, 0, 120);
      await lift(0);
      await pause(300);
    },
    sheetToggle: async () => {
      await press('.v2-bar .v2-tool.on');
      await pause(250);
    },
    back: async () => {
      // only with something open: from the editor itself Back leaves it
      await tool(1);
      await tool(2);
      await page.evaluate(() => history.back());
      await pause(250);
    },
    undo: async () => {
      await press('.v2-top button[aria-label="Undo"]');
      await pause(100);
    },
  };
  /** Back can close the last sheet and go on to leave: then open the post again. */
  const inEditor = () => page.evaluate(() => !!document.querySelector('.v2-bar .v2-tool'));

  return { page, errors, close, pause, fingers, put, mv, lift, all, glide, st, until, still, tool, goTo, fresh, pick, turns, swipes, alive, gestures, ends, others, lose, tapAt, turnBy, blur, inEditor };
}

/** Jobs shared out over a few phones of one size. */
async function lanes(w, h, jobs) {
  await Promise.all(
    Array.from({ length: Math.min(LANES, jobs.length) }, async () => {
      const p = await phone(w, h);
      for (let job; (job = jobs.shift()); ) {
        const before = p.errors.length;
        try {
          await job(p);
        } catch (e) {
          report(`${w} crashed`, [String(e).split('\n')[0]]);
        }
        if (p.errors.length > before) report(`${w} page errors`, p.errors.slice(before, before + 3));
      }
      await p.close();
    }),
  );
}

/** A small seeded generator, so a failing run can be run again. */
const random = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** The owner: turn the words, tap outside, turn again. Four rounds, on a single post and a carousel, the ends heard and lost. */
const owner = (w, single, lost) => async (p) => {
  await p.fresh({ single });
  const bad = [];
  for (let round = 1; round <= 4; round++) {
    const s = await p.pick();
    if (!s.turn) {
      bad.push(`round ${round}: no handles`);
      break;
    }
    const by = s.r > 0 ? -0.45 : 0.45;
    if (lost && round === 1) {
      await p.put(0, s.turn.x, s.turn.y);
      await p.glide(0, 30, 10);
      await p.lose();
    } else {
      const from = await p.turnBy(s, by);
      const b = await p.until((x) => Math.abs(x.r - from) > 12);
      if (Math.abs(b.r - from) <= 12) bad.push(`round ${round}: turn ${from}->${b.r}`);
    }
    // outside: the dark area beside the picture
    await p.tapAt(4, s.pv.y);
    await p.pause(200);
  }
  report(`${w} owner's steps, ${single ? 'single post' : 'carousel'}${lost ? ', first end lost' : ''}`, bad);
};

const matrix = (w, g, e, opts) => async (p) => {
  await p.fresh(opts);
  await p.gestures[g]();
  await p.ends[e]();
  await p.pause(150);
  const bad = [];
  // the very next touch, nothing in between that could tidy up
  const s = await p.st();
  if (s.turn && s.ring) {
    const from = await p.turnBy(s, s.r > 0 ? -0.45 : 0.45);
    const b = await p.until((x) => Math.abs(x.r - from) > 12);
    if (Math.abs(b.r - from) <= 12) bad.push(`next turn ${from}->${b.r}`);
    if (b.moving) bad.push('ring stays moving');
  }
  if (!(await p.inEditor())) await p.fresh(opts);
  bad.push(...(await p.alive()));
  report(`${w} ${g} then ${e}${opts.single ? ' (single post)' : opts.own ? ' (own photos)' : ''}`, bad);
};

/** A swipe whose end is lost adds nothing to the next one: a short slow swipe after it, under half a slide, stays on the slide. */
const carried = (w) => async (p) => {
  await p.fresh();
  await p.tool(2);
  await p.goTo(1);
  const s = await p.st();
  const y = s.pv.t + s.pv.h * 0.3;
  await p.put(0, s.pv.x + 60, y);
  await p.glide(0, -100, 0);
  await p.lose();
  await p.still();
  await p.put(0, s.pv.x + 60, y);
  // Between a third and a half of the slide (which is about 0.77 of the preview's width at 360 and at 412).
  const short = Math.round(s.pv.w * 0.33);
  await p.glide(0, -short, 0);
  // held still before the lift (a finger never rests quite still), so it is no flick
  for (let i = 0; i < 8; i++) {
    await p.mv(0, s.pv.x + 60 - short - (i % 2), y);
    await p.pause(50);
  }
  await p.lift(0);
  const b = await p.until((x) => x.slide !== 1, 700);
  report(`${w} lost swipe then a short swipe`, b.slide === 1 ? [] : [`slide 1->${b.slide}`]);
};

/**
 * Swipes as a hand makes them: one after the other while the strip still moves (each must count), while the app is busy, slowly, and
 * there and back.
 */
const hands = (w) => async (p) => {
  const bad = [];
  const go = async (name, from, to, act) => {
    await p.fresh();
    await p.tool(2);
    await p.goTo(from);
    await p.still();
    const s = await p.st();
    const y = s.pv.t + s.pv.h * 0.3;
    await act(s, y);
    await p.until((x) => x.slide === to, 900);
    // (it stays there)
    await p.pause(500);
    const b = await p.st();
    if (b.slide !== to) bad.push(`${name}: slide ${from}->${b.slide}, not ${to}`);
  };
  const flick = async (s, y, dx, n = 3) => {
    await p.put(0, s.pv.x - dx / 2, y);
    await p.glide(0, dx, 0, n);
    await p.lift(0);
  };
  // the app is drawing while the finger flicks: it hears of the whole flick at once, late
  const busy = (ms) => p.page.evaluate((t) => void setTimeout(() => { for (const e = performance.now() + t; performance.now() < e; ); }, 0), ms);
  // (nor does the finger wait for the app to answer)
  const unheard = async (s, y, dx) => {
    const x = s.pv.x - dx / 2;
    const sent = [p.put(0, x, y)];
    for (let i = 1; i <= 4; i++) await new Promise((r) => setTimeout(r, 25)), sent.push(p.mv(0, x + (dx * i) / 4, y));
    sent.push(p.lift(0));
    await Promise.all(sent);
  };
  for (const d of [-1, 1]) await go(`flick ${d < 0 ? 'on' : 'back'} while the app is busy`, 1, 1 - d, async (s, y) => (await busy(260), await unheard(s, y, 80 * d)));
  await go('two quick swipes', 0, 2, async (s, y) => (await flick(s, y, -120), await flick(s, y, -120)));
  await go('three quick swipes', 0, 3, async (s, y) => (await flick(s, y, -120), await flick(s, y, -120), await flick(s, y, -120)));
  const drag = (part, back = 0) => async (s, y) => {
    await p.put(0, s.pv.x + 60, y);
    for (let i = 1; i <= 8; i++) await p.mv(0, s.pv.x + 60 - (s.pv.w * part * i) / 8, y), await p.pause(50);
    for (let i = 1; i <= 8 && back; i++) await p.mv(0, s.pv.x + 60 - s.pv.w * (part - (back * i) / 8), y), await p.pause(50);
    // held still before the lift, so it is no flick
    for (let i = 0; i < 5; i++) await p.mv(0, s.pv.x + 60 - s.pv.w * (part - back) - (i % 2), y), await p.pause(50);
    await p.lift(0);
  };
  await go('a slow drag of two fifths', 1, 2, drag(0.4));
  await go('a slow drag of a fifth', 1, 1, drag(0.2));
  await go('there and back again', 1, 1, drag(0.45, 0.4));
  // a slanted stroke: it starts as a swipe, then the browser takes it for its own up-down scroll and cancels it with the place 0, 0
  for (const d of [1, -1]) {
    const path = [[10, 2], [11, 30], [11, 80]];
    await go(`a stroke ${d > 0 ? 'down' : 'up'}, a little slanted`, 2, 2, async (s, y) => {
      const x = s.pv.x + s.pv.w * 0.35;
      await p.put(0, x, y);
      for (const [dx, dy] of path) await p.mv(0, x + dx * d, y + dy * d), await p.pause(30);
      await p.lift(0);
    });
  }
  report(`${w} swipes of a hand`, bad);
};

/** Capture refused (the finger is gone already): nothing may stay half open. */
const refused = (w, g) => async (p) => {
  await p.fresh();
  await p.page.evaluate(() => {
    window.__capture = Element.prototype.setPointerCapture;
    Element.prototype.setPointerCapture = () => {
      throw new DOMException('gone', 'NotFoundError');
    };
  });
  await p.gestures[g]();
  await p.all();
  await p.pause(150);
  await p.page.evaluate(() => (Element.prototype.setPointerCapture = window.__capture));
  report(`${w} ${g} with capture refused`, await p.alive());
};

/** A3: a gesture that was cut off leaves the words as they were; a finished one is one undo step. */
const draft = (w, g, e) => async (p) => {
  await p.fresh();
  const s = await p.pick();
  await p.still();
  const was = await p.st();
  await p.gestures[g]();
  await p.ends[e]();
  await p.pause(150);
  // the next first finger, off the words: an end that was lost is noticed now
  await p.tapAt(4, was.pv.y);
  await p.pause(150);
  const now = await p.pick();
  const moved = (a, b) => Math.abs(a.r - b.r) > 2 || Math.hypot(a.ring.x - b.ring.x, a.ring.y - b.ring.y) > 3 || Math.abs(a.ring.w - b.ring.w) > 3;
  const bad = [];
  if (!s.ring || !now.ring) bad.push('no ring');
  else if (e === 'up') {
    if (!moved(was, now)) bad.push('a finished gesture changed nothing');
    await p.others.undo();
    await p.pause(200);
    const back = await p.pick();
    if (moved(was, back)) bad.push('one undo does not bring the words back');
  } else if (moved(was, now)) bad.push(`draft changed: turn ${was.r}->${now.r}`);
  report(`${w} ${g} then ${e}: draft`, bad);
};

const mix = (w, seed, steps, opts) => async (p) => {
  const rnd = random(seed);
  const one = (list) => list[Math.floor(rnd() * list.length)];
  await p.fresh(opts);
  const done = [];
  let bad = [];
  let i = 0;
  for (; i < steps && !bad.length; i++) {
    if (rnd() < 0.2) {
      const o = one(Object.keys(p.others));
      done.push(o);
      await p.others[o]();
    } else {
      const g = one(Object.keys(p.gestures).filter((k) => !(opts.single && k === 'swipe')));
      const e = one(Object.keys(p.ends));
      done.push(`${g}/${e}`);
      await p.gestures[g]();
      await p.ends[e]();
      await p.pause(60);
    }
    if (!(await p.inEditor())) await p.fresh(opts);
    bad = await p.alive();
  }
  if (bad.length && process.env.SHOT) await p.page.screenshot({ path: `${process.env.SHOT}/mix-${w}-${seed}.png` });
  report(`${w} mix seed ${seed}, ${i} steps${opts.single ? ', single post' : opts.own ? ', own photos' : ''}`, bad.length ? [...bad, 'last steps: ' + done.slice(-6).join(' ')] : []);
};

const t0 = Date.now();
for (const [w, h] of SIZES) {
  const jobs = [];
  if (PARTS.includes('owner')) for (const single of [true, false]) for (const lost of [false, true]) jobs.push(owner(w, single, lost));
  if (PARTS.includes('ends')) {
    // every way of ending on the gestures that change words; the ways an end goes missing on all of them
    for (const g of ['turn', 'word', 'pinch']) for (const e of ['up', 'cancel', 'lost', 'hidden', 'blur', 'second', 'second2', 'back', 'toolgo', 'sheet']) jobs.push(matrix(w, g, e, {}));
    for (const g of ['swipe', 'size', 'hold']) for (const e of ['cancel', 'lost', 'hidden', 'second']) jobs.push(matrix(w, g, e, {}));
    for (const e of ['lost', 'hidden', 'second']) jobs.push(matrix(w, 'photo', e, { own: true }));
    for (const g of ['turn', 'word', 'pinch']) jobs.push(matrix(w, g, 'lost', { single: true }));
  }
  if (PARTS.includes('ends') || PARTS.includes('short')) jobs.push(carried(w));
  if (PARTS.includes('hands')) jobs.push(hands(w));
  if (PARTS.includes('cap')) for (const g of ['pinch', 'word', 'turn', 'swipe']) jobs.push(refused(w, g));
  if (PARTS.includes('draft')) for (const g of ['turn', 'word', 'pinch']) for (const e of ['up', 'cancel', 'lost', 'hidden']) jobs.push(draft(w, g, e));
  if (PARTS.includes('mix')) {
    const kinds = [{}, {}, { own: true }, { single: true }];
    kinds.forEach((o, i) => jobs.push(mix(w, SEED + i, Math.ceil(STEPS / kinds.length), o)));
  }
  await lanes(w, h, jobs);
  console.log(`-- ${w}x${h} done at ${Math.round((Date.now() - t0) / 1000)} s`);
}
console.log(`${fails ? 'FAILED' : 'passed'}: ${checks - fails}/${checks}`);
process.exit(fails ? 1 : 0);
