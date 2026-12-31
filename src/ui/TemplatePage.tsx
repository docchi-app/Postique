/*
 * A template's own page (docs/team/features/template-page.md): the template big, a plain description, "More like this", and
 * one button. It is a normal scrolling page; App owns history and the page's scroll, this file only draws it.
 *
 * The big picture of a carousel is the browser's own sideways scroller with one canvas per slide. Only the shown slide and
 * one on each side have pixels (at most 2x). A story plays and the puzzle shows as on Home.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { loadSample, loadSamples, onSamples, releaseSamples, sampleImg, sampleImgs, samplesLoaded } from '../engine/samples';
import { fontsLoaded, fontsReady } from '../engine/fonts';
import { defaultGrid } from '../engine/layout';
import { frameSize, inputPages, type RenderInput } from '../engine/render';
import { renderSlide } from '../engine/design/slide';
import { isCarousel, isPuzzle, type Template } from '../engine/types';
import { STRINGS, type Lang } from '../i18n';
import { flags } from '../platform/flags';
import { useUnseen } from '../notify/api';
import { trendingNow } from '../usage/trending';
import { newDraft, sampleTiers } from './Editor';
import { LiveCanvas } from './LiveCanvas';
import { cardLine, cardOf, SPLIT, type HomeCard, type Side } from './homeSplit';
import { Card, REVEAL_FROM, useSamplesIn } from './TemplateCard';
import { ABOUT } from './templateAbout';
import { moreLike, type Like } from './moreLike';
import { reducedMotion } from './motion';
import { isScrolling, noteSwipe, onScrollEnd } from './scrolling';
import './template-page.css';

/** The tapped card's picture and where it was on the screen: the page's picture grows out of it. Null when coming back. */
export type PageFrom = { canvas: HTMLCanvasElement; rect: { left: number; top: number; width: number; height: number } } | null;

type Props = {
  id: string;
  /** The side "More like this" picks from. */
  side: Side;
  /** How many pages are open, this one included: handed back with onOpen. */
  depth: number;
  from: PageFrom;
  /** Where this page was left, 0 for one that opens new. */
  y: number;
  /** "Use this template"; `el` is the picture's canvas (the shown slide, with `data-off` when it is not the first). */
  onUse: (el: HTMLCanvasElement) => void;
  /** A card under "More like this" was tapped. */
  onOpen: (id: string, depth: number, card: HTMLElement) => void;
  onBack: () => void;
  onAll: () => void;
};

/** As many columns as Home's grid has at this width (styles.css `.grid`). */
const gridColumns = () => (matchMedia('(min-width: 1100px)').matches ? 4 : matchMedia('(min-width: 720px)').matches ? 3 : 2);
const onResize = (f: () => void) => {
  window.addEventListener('resize', f);
  return () => window.removeEventListener('resize', f);
};

/** Taps in a page's first moment are ignored: the second tap of a double tap on a low card would land on the button. */
const SETTLE_MS = 350;
const PRELOAD_MS = 300;
/** The slides two away are painted by then, though the full photos are not all in. */
const SPARE_MS = 3000;
/** How far ahead of a moving strip a slide is painted, in slide widths. */
const AHEAD = 0.6;
const GUTTER = 16;
/** At the least this much of the next slide shows. */
const MIN_PEEK = 32;
const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';

export function TemplatePage(p: Props) {
  const c = SPLIT[p.side].find((x) => x.t.id === p.id) ?? cardOf(p.id);
  // A page opened from a page starts from nothing: its own slide, its own movement.
  return c ? <Page key={p.depth + ':' + p.id} {...p} c={c} /> : null;
}

// Reels (off; dev switch only) have no words of their own: never suggested, and their own page suggests by look and form.
const NO_WORDS = { themes: ['me', 'any'], look: 'dark', form: 'full' } as const;
const likeOf = (c: HomeCard): Like => ({ id: c.t.id, ...(ABOUT[c.t.id] ?? (NO_WORDS as unknown as Like)), slides: isCarousel(c.t) && inputPages({ template: c.t, grid: defaultGrid(c.t) }) > 1 });

/* Full-size sample photos go when the last page holding them closes. The editor, when it is what closed the page, releases them itself. */
const held = new Map<string, number>();
function hold(ids: readonly string[]) {
  for (const id of ids) held.set(id, (held.get(id) ?? 0) + 1);
  return () => {
    for (const id of ids) held.set(id, held.get(id)! - 1);
    window.setTimeout(() => {
      if (document.querySelector('.editor')) return;
      const free = ids.filter((id) => !held.get(id));
      if (free.length) releaseSamples('full', free);
    }, 300);
  };
}

/*
 * The slides in view, the most visible first; with `way` (1 or -1: moving), then those about to come into view that way, the nearest first.
 * The strip's slides are `w` wide, with no gap, after a padding of GUTTER. Less than a slide is looked ahead, so that a swipe of one slide
 * finds nothing that was not painted at rest.
 */
function inView(x: number, view: number, w: number, pages: number, way: number) {
  const ahead = way ? w * AHEAD : 0;
  const found: [number, number][] = [];
  for (let i = 0; i < pages; i++) {
    const a = GUTTER + i * w;
    const seen = Math.min(a + w, x + view) - Math.max(a, x);
    // How far beyond the leading edge it is.
    const off = way > 0 ? a - (x + view) : x - (a + w);
    if (seen > 0.5) found.push([i, seen]);
    else if (way && off >= -0.5 && off < ahead) found.push([i, -off]);
  }
  return found.sort((p, q) => q[1] - p[1]).map((p) => p[0]);
}

/* The slide shown, kept outside the page's state: the number changes in the middle of a swipe, and only what shows it renders again. */
function slideStore() {
  let at = 0;
  const fns = new Set<() => void>();
  return {
    get: () => at,
    set(i: number) {
      if (i === at) return;
      at = i;
      for (const fn of [...fns]) fn();
    },
    subscribe(fn: () => void) {
      fns.add(fn);
      return () => void fns.delete(fn);
    },
  };
}

function SlideCount({ slide, pages }: { slide: ReturnType<typeof slideStore>; pages: number }) {
  const at = useSyncExternalStore(slide.subscribe, slide.get);
  return (
    <p className="tp-count tp-rise" aria-hidden>
      {at + 1} / {pages}
    </p>
  );
}

function Page({ c, side, depth, from, y, onUse, onOpen, onBack, onAll }: Props & { c: HomeCard }) {
  const t = c.t;
  const lang: Lang = document.documentElement.lang === 'hi' ? 'hi' : 'en';
  const s = STRINGS[lang];
  const hi = lang === 'hi';
  const name = c.name[hi ? 1 : 0];
  const about = ABOUT[t.id]?.text;
  const carousel = isCarousel(t);
  const story = !carousel && !isPuzzle(t);

  const input = useMemo<RenderInput>(
    () => ({ template: t, photos: sampleImgs(t.samples, 'thumb'), text: Object.fromEntries(t.fields.map((f) => [f.key, f.value])), accent: t.accents[0], watermark: false, grid: defaultGrid(t) }),
    [t],
  );
  const pages = carousel ? inputPages(input) : 1;
  const strip = pages > 1;
  const shape = useMemo(() => frameSize(t, input.grid?.layout), [t, input]);

  const facts = useMemo(() => {
    const line = cardLine(c, s);
    // Photos first, then slides, "Story" or posts.
    const parts = line.sub.split(' · ');
    const photos = parts.pop()!;
    return [photos, ...parts, ...(line.badge ? [line.badge] : []), ...(t.fields.length === 0 ? ['No words'] : [])];
  }, [c, s, t]);

  /* ---------------------------------------------------------------- size */
  const root = useRef<HTMLDivElement>(null);
  const probe = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const measure = () => {
      const max = probe.current!.offsetHeight;
      const column = root.current!.clientWidth;
      // Hidden (under the editor): keep what was measured.
      if (!max || !column) return;
      const dpr = window.devicePixelRatio || 1;
      const ratio = shape.w / shape.h;
      // In whole device pixels, so no line shows where one slide joins the next.
      const w = Math.round(Math.min(max * ratio, column - GUTTER - (strip ? MIN_PEEK : GUTTER)) * dpr) / dpr;
      const h = Math.round((w / ratio) * dpr) / dpr;
      setSize((v) => (v && v.w === w && v.h === h ? v : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(probe.current!);
    ro.observe(root.current!);
    return () => ro.disconnect();
  }, [shape, strip]);

  /* ---------------------------------------------------------------- photos */
  useEffect(() => hold(t.samples), [t]);
  useEffect(() => void loadSamples(t.samples, 'thumb', true), [t]);
  // The editor's photos, ahead of the tap (D5): "Use this template" opens sooner than a card did.
  useEffect(() => {
    if (t.beat) return; // a new Reel draft takes the pending song with it
    const timer = window.setTimeout(() => {
      const d = newDraft(t);
      const tiers = sampleTiers(d);
      d.tpl.samples.forEach((id, i) => void loadSample(id, tiers[i], true));
    }, PRELOAD_MS);
    return () => clearTimeout(timer);
  }, [t]);
  const thumbsIn = useSamplesIn(t, true);
  const [fonts, setFonts] = useState(fontsLoaded);
  useEffect(() => {
    let live = true;
    if (!fonts) void fontsReady().then(() => live && setFonts(true));
    return () => void (live = false);
  }, [fonts]);
  const [loaded, setLoaded] = useState('');
  useEffect(() => {
    // Full photos arrive one by one, and each would redraw the shown slide and its neighbours: they redraw once, a moment after the last one.
    let full = samplesLoaded(t.samples, 'full');
    let drawnFull = full;
    let timer = 0;
    const show = () => setLoaded(samplesLoaded(t.samples, 'thumb') + '.' + drawnFull);
    show();
    const off = onSamples(() => {
      const n = samplesLoaded(t.samples, 'full');
      if (n !== full) {
        full = n;
        clearTimeout(timer);
        timer = window.setTimeout(() => ((drawnFull = full), show()), 150);
      }
      show();
    });
    return () => {
      off();
      clearTimeout(timer);
    };
  }, [t]);

  /* ---------------------------------------------------------------- slides */
  const scroller = useRef<HTMLDivElement>(null);
  const canvases = useRef<(HTMLCanvasElement | null)[]>([]);
  const drawn = useRef(new WeakMap<HTMLCanvasElement, string>());
  const [slide] = useState(slideStore);
  const [painted, setPainted] = useState(false);

  const draw = useCallback(
    (i: number, sig: string) => {
      const canvas = canvases.current[i];
      if (!canvas || !size || drawn.current.get(canvas) === sig) return false;
      const dpr = Math.min(window.devicePixelRatio || 1, flags.feedLowDpr ? 1.5 : 2);
      const w = Math.round(size.w * dpr);
      const h = Math.round(size.h * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      renderSlide(canvas, { ...input, photos: t.samples.map((id) => sampleImg(id, samplesLoaded([id], 'full') ? 'full' : 'thumb')) }, i);
      drawn.current.set(canvas, sig);
      return true;
    },
    [size, input, t],
  );
  const sig = size ? `${size.w}x${size.h}:${loaded}` : '';
  const ready = carousel && thumbsIn && fonts && !!size;

  /* ---------------------------------------------------------------- opening */
  const [start] = useState(() => ({ from: from && from.canvas.width > 0 && from.rect.width > 0 ? from : null, reduced: reducedMotion(), at: performance.now() }));
  const moving = !!start.from && !start.reduced;
  const [grown, setGrown] = useState(!moving);

  /* ---------------------------------------------------------------- painting */
  // A slide takes long enough to paint that it drops frames of a swipe: the spare ones, two either side of the shown one, are painted only at
  // rest, ready for the next swipe. A slide with no pixels that is in view, or about to come into view, is painted at once all the same (moving,
  // finger down, page still opening): an empty tile is worse than a dropped frame. Until then it shows its tile's own tone.
  const fullIn = loaded.endsWith('.' + t.samples.length);
  const [late, setLate] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setLate(true), SPARE_MS);
    return () => clearTimeout(timer);
  }, []);
  const spare = grown && (fullIn || late);
  const swiping = useRef(false);
  const opened = useRef(false);
  /** The strip's last position and the way it is moving. */
  const lastX = useRef(0);
  const way = useRef(1);
  const pump = useRef(() => {});
  const urgent = useRef(() => {});
  useEffect(
    () =>
      onScrollEnd(() => {
        swiping.current = false;
        pump.current();
      }),
    [],
  );
  useEffect(() => {
    if (!ready) return;
    let timer = 0;
    let wait = 0;
    const later = () => {
      clearTimeout(timer);
      timer = window.setTimeout(next, 0);
    };
    const next = () => {
      clearTimeout(timer);
      // One slide a frame, so a slow phone keeps drawing frames between them.
      const el = scroller.current;
      if (wait || !el) return;
      const at = slide.get();
      // The first picture does not wait for the page's own scroll (coming back puts it in place).
      const moving = swiping.current || (opened.current && isScrolling());
      const near = strip ? inView(el.scrollLeft, el.clientWidth, size!.w, pages, moving ? way.current : 0) : [0];
      // Two either side; more when the slides are so small that more than one after the shown one are in view.
      const keep = strip ? Math.max(2, Math.floor(el.clientWidth / size!.w) + 1) : 2;
      // Slides further away let go of their pixels; while moving, with one to spare, so a turn back finds them.
      canvases.current.forEach((canvas, i) => {
        if (!canvas || !canvas.width || Math.abs(i - at) <= keep + (moving ? 1 : 0) || near.includes(i)) return;
        canvas.width = 0;
        canvas.height = 0;
        drawn.current.delete(canvas);
      });
      let list = near;
      if (!moving) {
        // Those in view first, then the spare ones, the way of the last swipe before the other. As the page opens, those beyond the
        // neighbours wait for the full photos, so as not to be painted twice.
        list = [...near, at];
        for (let j = 1; j <= (spare || at > 0 ? keep : 1); j++) list.push(at + j * way.current, at - j * way.current);
      }
      for (const i of list) {
        const canvas = canvases.current[i];
        // Moving: only a slide with nothing on it. One with older photos is repainted at rest.
        if (!canvas || (moving && drawn.current.has(canvas))) continue;
        const worked = draw(i, sig);
        if (i === at && !opened.current) {
          opened.current = true;
          setPainted(true);
        }
        if (!worked) continue;
        wait = requestAnimationFrame(() => {
          wait = 0;
          later();
        });
        return;
      }
    };
    pump.current = later;
    urgent.current = next;
    later();
    const off = slide.subscribe(later);
    return () => {
      off();
      clearTimeout(timer);
      cancelAnimationFrame(wait);
      pump.current = urgent.current = () => {};
    };
  }, [ready, pages, strip, size, sig, draw, spare, slide]);

  const frame = useRef(0);
  const onScroll = () => {
    // At once, not a frame later: the cards under the slides hold from the first frame of a swipe.
    swiping.current = true;
    noteSwipe();
    const x = scroller.current!.scrollLeft;
    if (x !== lastX.current) way.current = x > lastX.current ? 1 : -1;
    lastX.current = x;
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const el = scroller.current;
      if (!el || !size) return;
      const max = el.scrollWidth - el.clientWidth;
      // Where each slide comes to rest; the last ones stop at the end of the scroller.
      let best = 0;
      for (let i = 1; i < pages; i++) if (Math.abs(Math.min(i * size.w, max) - el.scrollLeft) <= Math.abs(Math.min(best * size.w, max) - el.scrollLeft)) best = i;
      slide.set(best);
      // Only while the copy is up: asking again would render the page in the middle of the swipe.
      if (el.scrollLeft > 2 && copyRef.current) setCopy(false);
      // In this same frame: what has just come into view, or is about to.
      urgent.current();
    });
  };
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  // A new size (the phone turned): stay on the same slide.
  useLayoutEffect(() => {
    if (scroller.current && size) scroller.current.scrollLeft = slide.get() * size.w;
  }, [size]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------------------------------------------------------------- the card's copy */
  const [copy, setCopy] = useState(!!start.from);
  const copyRef = useRef<HTMLCanvasElement | null>(null);
  const setCopyCanvas = useCallback(
    (el: HTMLCanvasElement | null) => {
      copyRef.current = el;
      if (!el || !start.from) return;
      el.width = start.from.canvas.width;
      el.height = start.from.canvas.height;
      el.getContext('2d')?.drawImage(start.from.canvas, 0, 0);
    },
    [start],
  );
  const sized = !!size;
  // The kept scroll is put in place again once the picture has its height, still before the first paint. App's own scroll comes while the picture
  // is 0 high: the browser then pushes the page down by the picture's height, or cuts a position near the end.
  const [keptY] = useState(y);
  useLayoutEffect(() => {
    if (sized) window.scrollTo(0, keptY);
  }, [sized, keptY]);
  useLayoutEffect(() => {
    // Coming back, or no card to grow from: the page only fades in.
    if (!moving) root.current!.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: start.from ? 180 : 120, easing: 'ease-out' });
  }, [moving, start]);
  useLayoutEffect(() => {
    const box = copyRef.current?.parentElement;
    if (!moving || !sized || !box) return;
    // A frame later: App has put the page's scroll in place by then, and nothing has been painted yet.
    let anim: Animation | undefined;
    const raf = requestAnimationFrame(() => {
      const to = box.getBoundingClientRect();
      const r = start.from!.rect;
      anim = box.animate?.([{ transform: `translate(${r.left - to.left}px, ${r.top - to.top}px) scale(${r.width / to.width}, ${r.height / to.height})` }, { transform: 'none' }], { duration: 320, easing: EASE_OUT, fill: 'backwards' });
      if (anim) anim.onfinish = () => setGrown(true);
      else setGrown(true);
    });
    return () => {
      cancelAnimationFrame(raf);
      anim?.cancel();
    };
  }, [moving, sized, start]);
  // Sharp: the shown picture has its pixels and the movement is over. It fades in over the card's copy, which then goes.
  const sharp = grown && (carousel ? painted : thumbsIn && !!size);
  useEffect(() => {
    if (!sharp || !copy) return;
    // A playing picture draws its first frame a moment after it is up.
    const timer = window.setTimeout(() => setCopy(false), carousel ? 160 : 420);
    return () => clearTimeout(timer);
  }, [sharp, copy, carousel]);
  // The cards under the fold wait for the movement to end; coming back they are there at once, for the scroll to be restored.
  const [more, setMore] = useState(!moving);
  useEffect(() => {
    if (more) return;
    const timer = window.setTimeout(() => setMore(true), SETTLE_MS);
    return () => clearTimeout(timer);
  }, [more]);

  // preventScroll: the page is where opening or coming back put it.
  useEffect(() => title.current!.focus({ preventScroll: true }), []);

  /* ---------------------------------------------------------------- bar */
  const title = useRef<HTMLHeadingElement>(null);
  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    const on = () => bar.current?.classList.toggle('scrolled', window.scrollY > 2);
    on();
    window.addEventListener('scroll', on, { passive: true });
    const io = new IntersectionObserver(([e]) => bar.current?.classList.toggle('titled', !e.isIntersecting && e.boundingClientRect.top < bar.current.offsetHeight), {
      rootMargin: `-${bar.current!.offsetHeight}px 0px 0px 0px`,
    });
    io.observe(title.current!);
    return () => {
      window.removeEventListener('scroll', on);
      io.disconnect();
    };
  }, []);

  /* ---------------------------------------------------------------- more like this */
  const six = useMemo(() => {
    const list = SPLIT[side].filter((x) => ABOUT[x.t.id]);
    const byId = new Map(list.map((x) => [x.t.id, x]));
    return moreLike(likeOf(c), list.map(likeOf), side === 'personal').map((id) => byId.get(id)!);
  }, [c, side]);
  const unseen = useUnseen();
  const columns = useSyncExternalStore(onResize, gridColumns);
  const [trending] = useState<ReadonlySet<string>>(() => new Set(trendingNow()));
  const openRef = useRef(onOpen);
  openRef.current = onOpen;
  const open = useCallback((tpl: Template, el: HTMLElement) => openRef.current(tpl.id, depth, el), [depth]);

  // The strip's name for a screen reader says which slide is shown: set on the element, so that a swipe renders nothing but the number.
  const label = (at: number) => (strip ? `${name}, ${s.slideOf(at + 1, pages)}` : name);
  useEffect(() => slide.subscribe(() => scroller.current?.setAttribute('aria-label', label(slide.get()))));

  const use = () => {
    let el: HTMLCanvasElement | null;
    if (carousel) {
      const at = slide.get();
      draw(at, sig);
      el = canvases.current[at];
      el?.toggleAttribute('data-off', at > 0);
    } else el = root.current!.querySelector<HTMLCanvasElement>('.tp-live canvas');
    if (el) onUse(el);
  };

  return (
    <div
      className={'tp' + (moving ? ' enter' : '') + (start.from ? ' carded' : '') + (grown ? '' : ' growing') + (sharp ? ' sharp' : '')}
      ref={root}
      onClickCapture={(e) => {
        if (performance.now() - start.at >= SETTLE_MS) return;
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <div className="tp-probe" ref={probe} aria-hidden />
      <header className="tp-bar" ref={bar}>
        <button className="tp-back" onClick={onBack} aria-label={s.back}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M19 12H5M11 18l-6-6 6-6" />
          </svg>
        </button>
        <span className="tp-bar-name" aria-hidden>
          {name}
        </span>
      </header>
      <div className="tp-pic">
        {size &&
          (carousel ? (
            <div className={'tp-strip' + (strip ? '' : ' one')} ref={scroller} onScroll={strip ? onScroll : undefined} role="img" aria-label={label(slide.get())}>
              {Array.from({ length: pages }, (_, i) => (
                <div className="tp-slide" key={i} style={{ width: size.w, height: size.h }}>
                  <canvas
                    ref={(el) => {
                      canvases.current[i] = el;
                    }}
                    width={0}
                    height={0}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="tp-live-box" style={{ width: size.w, height: size.h }} role="img" aria-label={name}>
              <LiveCanvas
                className="tp-live"
                pauseOnScroll
                maxDpr={flags.feedLowDpr ? 1.5 : 2}
                maxFps={flags.feedLowDpr ? 30 : undefined}
                replayKey={thumbsIn ? 1 : 0}
                // Starts filled, as the card was a moment ago: from 0 the copy would fade onto a story still building itself up. The loop replays it.
                replayFrom={story && thumbsIn ? REVEAL_FROM : 0}
                input={input}
              />
            </div>
          ))}
        {size && copy && (
          <div className="tp-copy" style={{ width: size.w, height: size.h, left: strip ? GUTTER : `calc(50% - ${size.w / 2}px)` }} aria-hidden>
            <canvas ref={setCopyCanvas} />
          </div>
        )}
      </div>
      {strip && <SlideCount slide={slide} pages={pages} />}
      <div className="tp-words tp-rise">
        {/* Focused as the page opens, so a screen reader is told of the new screen. */}
        <h1 ref={title} tabIndex={-1}>
          {name}
        </h1>
        {!hi && <p className="tp-best">{c.best}</p>}
        {about && <p className="tp-about">{about}</p>}
        <ul className="tp-facts">
          {facts.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      </div>
      <section className="tp-more tp-rise">
        <div className="sechead">
          <h2>More like this</h2>
        </div>
        <div className="grid">
          {/* Dealt left to right, so the second best match is beside the first: CSS columns would put it underneath. */}
          {more &&
            Array.from({ length: columns }, (_, n) => (
              <div className="tp-col" key={n}>
                {six.map((x, j) => j % columns === n && <Card key={x.t.id} c={x} i={0} s={s} hi={hi} trending={trending.has(x.t.id)} fresh={unseen.has(x.t.id)} onPick={open} row />)}
              </div>
            ))}
        </div>
      </section>
      {/* With the cards, not before them: it would jump down as they come in. */}
      {more && (
        <button className="tp-all" onClick={onAll}>
          See all templates
        </button>
      )}
      <div className="tp-cta">
        <button className="primary tp-use" onClick={use}>
          Use this template
        </button>
      </div>
    </div>
  );
}
