/* <BrandLoader state="gallery|open|export|save"> and <BrandMini>, as in the approved mockup. */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { runCaptions, type WaitState } from './captions';
import { turnFor } from './turn';
import { BONE, BURSTS, burstRect, FIT_TRANSFORM, P_PATH, P_SMALL_PATH, SIG } from './mark';
import './loaders.css';

/** Nothing before this long into a wait. */
export const SHOW_AFTER = 400;
/** Once shown, at least this long. */
export const MIN_SHOWN = 300;
/** The sleeve closing at the end of a save. */
export const SHUT_MS = 430;

/**
 * The timing rule of every wait: `busy` is the real wait, the answer says whether the loader is on screen and when the wait started.
 * A failure passes `failed`: the loader and its caption go at once. `beat` holds a finished save for the sleeve to close.
 */
export function useWait(busy: boolean, failed = false, beat = 0) {
  const [shown, setShown] = useState(false);
  const [closing, setClosing] = useState(false);
  const t0 = useRef(0);
  const at = useRef(0);
  if (busy && !t0.current) t0.current = performance.now();
  useEffect(() => {
    if (busy) {
      setClosing(false);
      if (at.current) return;
      const t = window.setTimeout(() => {
        at.current = performance.now();
        setShown(true);
      }, Math.max(0, t0.current + SHOW_AFTER - performance.now()));
      return () => clearTimeout(t);
    }
    const end = () => {
      at.current = 0;
      t0.current = 0;
      setShown(false);
      setClosing(false);
    };
    if (!at.current || failed) return end();
    let t = window.setTimeout(() => {
      if (!beat || matchMedia('(prefers-reduced-motion: reduce)').matches) return end();
      setClosing(true);
      t = window.setTimeout(end, beat);
    }, Math.max(0, at.current + MIN_SHOWN - performance.now()));
    return () => clearTimeout(t);
  }, [busy, failed, beat]);
  return { shown: shown && !(failed && !busy), closing, since: t0.current };
}

const Edge = () => (
  <span className="bl-edge">
    <i />
  </span>
);

const Blank = () => (
  <span className="bl-blank">
    <svg viewBox="0 0 1024 1024" aria-hidden>
      <path fill={BONE} fillRule="evenodd" d={P_SMALL_PATH} />
    </svg>
  </span>
);

const Mark = () => (
  <svg viewBox="0 0 1024 1024" aria-hidden>
    <g transform={FIT_TRANSFORM}>
      <path fill={BONE} fillRule="evenodd" d={P_PATH} />
      {BURSTS.map((b, i) => (
        <rect key={i} {...burstRect(b)} fill={SIG} />
      ))}
    </g>
  </svg>
);

/** The small version: 16, 24 or 40 wide. */
export function BrandMini({ size, label }: { size: 16 | 24 | 40; label?: string }) {
  return (
    <span className="bl-mini" style={{ '--w': `${size}px` } as CSSProperties} role={label ? 'status' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <Edge />
    </span>
  );
}

export type LoaderProps = {
  state: WaitState;
  /** The plain state name for screen readers, in the app's words. Leave out when something else on screen already says it. */
  label?: string;
  /** performance.now() when the wait started (the captions count from it). Default: 0.4 s before the loader appeared. */
  since?: number;
  /** The small line under the caption: "Slide 3 of 7", or a video's percentage. */
  line2?: ReactNode;
  /** open: the template's real cover (a canvas or img that fills its box). */
  cover?: ReactNode;
  /** open: the cover's width in px (250) and height ÷ width (1.25). */
  width?: number;
  ratio?: number;
  /** open: false while the cover glides (no light yet), then true; `done` fades light and caption out, the cover stays. */
  lit?: boolean;
  done?: boolean;
  /** export and save: the real slides, in order. */
  slides?: ReactNode[];
  /** export: the slide being made, from 0. */
  current?: number;
  /** save: the sleeve closes. */
  shut?: boolean;
};

export function BrandLoader({ state, label, since, line2, cover, width, ratio = 1.25, lit = true, done, slides = [], current = 0, shut }: LoaderProps) {
  const cap = useRef<HTMLDivElement>(null);
  const t0 = useRef(since || performance.now() - SHOW_AFTER);
  useLayoutEffect(() => runCaptions(cap.current!, state, t0.current), [state]);
  const words = (
    <>
      {label && (
        <span className="bl-sr" role="status">
          {label}
        </span>
      )}
    </>
  );
  const under = (
    <div className="bl-under">
      <div className="bl-cap" ref={cap} aria-hidden />
      <div className="bl-line2">{line2}</div>
    </div>
  );
  if (state === 'export' || state === 'save') {
    return (
      <div className="bl-load">
        {words}
        <div className={`bl-sk ${state}${shut ? ' shut' : ''}`} style={ratio === 1.25 ? undefined : { '--ratio': ratio } as CSSProperties} aria-hidden>
          {state === 'export' ? (
            <Deck slides={slides} current={current} />
          ) : (
            <>
              {[0, 1, 2].map((i) => (
                <i key={i} className="bl-tk" style={{ animationDelay: `${-i * 1.1 - 0.5}s` }}>
                  <span className="bl-post">{slides[i % (slides.length || 1)]}</span>
                </i>
              ))}
              <b className="bl-pk">
                <Mark />
                <b className="bl-fe" />
              </b>
            </>
          )}
        </div>
        {under}
      </div>
    );
  }
  const style = { ...(width ? { '--w': `${width}px` } : null), ...(ratio !== 1.25 ? { '--ratio': ratio, ...turnFor(ratio) } : null) } as CSSProperties;
  return (
    <div className={`bl-load ${state}`} style={style}>
      {words}
      <div className={'bl-st' + (done ? ' off' : lit ? ' on' : '')} aria-hidden>
        <Edge />
        <span className="bl-fc">{state === 'gallery' ? <Blank /> : cover}</span>
      </div>
      {under}
    </div>
  );
}

/** Finished slides land on the stack at the right, the one being made stands in the middle, the rest wait at the left. */
function Deck({ slides, current }: { slides: ReactNode[]; current: number }) {
  return (
    <>
      {slides.map((s, i) => {
        const d = i - current;
        const a = Math.abs(d);
        const style: CSSProperties = {
          transform: d ? `translate(${d < 0 ? 96 + Math.min(a, 4) * 7 : -96 - Math.min(a, 4) * 7}px,${d < 0 ? -Math.min(i + 1, 5) * 2 + 8 : 0}px) rotate(${d < 0 ? (((i + 1) * 37) % 9) - 4 : 0}deg) scale(.58)` : 'none',
          zIndex: d < 0 ? i + 1 : d ? -d : 20,
          opacity: d > 3 ? 0 : 1,
        };
        return (
          <i key={i} className={'bl-ex' + (d ? '' : ' now')} style={style}>
            <span className="bl-post">{s}</span>
            <b className="bl-fe" />
          </i>
        );
      })}
    </>
  );
}
