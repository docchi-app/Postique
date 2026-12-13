import { useEffect, useLayoutEffect, useRef, type CSSProperties } from 'react';
import { fontsLoaded, fontsReady } from '../engine/fonts';
import { frameSize, renderFrame, type RenderInput, type View } from '../engine/render';
import { isCarousel, SLIDE_W } from '../engine/types';

type Props = {
  input: RenderInput;
  /** Change to play the animation from the start again. */
  replayKey?: unknown;
  /** Change to crossfade from the current picture to the new one. */
  fadeKey?: unknown;
  /** Carousel: which slide to show. Moves there with an ease. */
  slide?: number;
  /** Carousel: glide through the slides on its own (home screen). */
  autoPan?: boolean;
  /** Seconds to hold the last frame before looping. */
  hold?: number;
  maxDpr?: number;
  className?: string;
  /** Name for the shared-element screen transition. */
  vtName?: string;
};

const PAN_EVERY = 2.4;

/** Plays a template on a loop, only while on screen, after fonts have loaded. */
export function LiveCanvas({ input, replayKey, fadeKey, slide = 0, autoPan, hold = 1.5, maxDpr = 3, className, vtName }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const ghost = useRef<HTMLCanvasElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const inputRef = useRef(input);
  inputRef.current = input;
  const slideRef = useRef(slide);
  slideRef.current = slide;
  const start = useRef(performance.now());

  useEffect(() => {
    start.current = performance.now();
  }, [replayKey]);

  // Crossfade: copy what is on screen into a top layer and fade it away.
  const firstFade = useRef(true);
  useLayoutEffect(() => {
    if (firstFade.current) {
      firstFade.current = false;
      return;
    }
    const c = ref.current;
    const g = ghost.current;
    if (!c || !g || !c.width) return;
    g.width = c.width;
    g.height = c.height;
    g.getContext('2d')?.drawImage(c, 0, 0);
    g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 340, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
  }, [fadeKey]);

  // Layout effect: when fonts are already in, the first frame is drawn before the
  // browser paints, so screen transitions capture a finished picture.
  useLayoutEffect(() => {
    const c = ref.current;
    if (!c) return;
    let raf = 0;
    let visible = true;
    let alive = true;
    let started = false;
    let x = slideRef.current * SLIDE_W;
    let last = performance.now();

    // Size the bitmap to the screen's real pixels, so nothing is stretched or blurred.
    // offsetWidth ignores transforms, so entrance animations don't shrink the bitmap.
    const size = () => {
      const fs = frameSize(inputRef.current.template);
      const dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
      const cssW = c.offsetWidth || c.getBoundingClientRect().width;
      const w = Math.max(90, Math.round(cssW * dpr));
      const h = Math.round((w * fs.h) / fs.w);
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
      }
    };
    const ro = new ResizeObserver(() => size());
    ro.observe(c);
    // Moving a window to a sharper screen changes the pixel ratio.
    const mq = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    mq.addEventListener?.('change', size);
    size();

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && started && !raf) raf = requestAnimationFrame(loop);
    });
    io.observe(c);

    function loop(now: number) {
      raf = 0;
      if (!visible || !alive || !c) return;
      const inp = inputRef.current;
      const dur = inp.template.duration;
      const secs = (now - start.current) / 1000;
      // Stories loop. Carousels are still images, so they play once and stay.
      const t = isCarousel(inp.template) ? Math.min(secs, dur) : Math.min(secs % (dur + hold), dur);
      let view: View | undefined;
      if (isCarousel(inp.template)) {
        const pages = inp.template.pages ?? 3;
        const target = (autoPan ? Math.floor(secs / PAN_EVERY) % pages : Math.min(slideRef.current, pages - 1)) * SLIDE_W;
        const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
        x += (target - x) * (1 - Math.exp(-dt * 8));
        if (Math.abs(target - x) < 0.05) x = target;
        view = { x, w: SLIDE_W };
      }
      last = now;
      renderFrame(c, inp, t, view);
      raf = requestAnimationFrame(loop);
    }

    const begin = (instant: boolean) => {
      if (!alive) return;
      started = true;
      start.current = performance.now();
      last = start.current;
      loop(start.current);
      wrap.current?.classList.add('ready');
      if (instant) wrap.current?.classList.add('instant');
    };
    if (fontsLoaded) begin(true);
    else fontsReady().then(() => begin(false));
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mq.removeEventListener?.('change', size);
    };
  }, [hold, maxDpr, autoPan]);

  const fs = frameSize(input.template);
  const style: CSSProperties = { aspectRatio: `${fs.w} / ${fs.h}`, viewTransitionName: vtName } as CSSProperties;
  return (
    <div ref={wrap} className={'live' + (className ? ' ' + className : '')} style={style}>
      <canvas ref={ref} />
      <canvas ref={ghost} className="ghost" aria-hidden />
    </div>
  );
}
