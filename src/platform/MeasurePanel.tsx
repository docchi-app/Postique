import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useBack } from './back';
import { jankEnabled, loadReport } from './jank';
import { markHomeReady } from './measure';

const Panel = lazy(() => import('./MeasureSheet'));

/**
 * The build number on Home, app only. Tapping it five times opens the measurement panel (P0).
 * On the website it renders nothing, unless the address has ?perf.
 */
export function VersionLabel() {
  return jankEnabled ? <Label /> : null;
}

function Label() {
  const [open, setOpen] = useState(false);
  useBack(open, () => setOpen(false));
  const taps = useRef<number[]>([]);
  useEffect(markHomeReady, []);
  // The website's ?perf build lets a script read the report.
  useEffect(() => {
    (window as unknown as { __postiqueReport?: () => Promise<string> }).__postiqueReport = () => loadReport().then((report) => report());
  }, []);
  return (
    <>
      <button
        className="ver"
        style={{ background: 'none', border: 0, color: 'inherit', opacity: 0.4, font: 'inherit', fontSize: 11, padding: '12px 8px' }}
        onClick={() => {
          const now = Date.now();
          taps.current = [...taps.current.filter((t) => now - t < 2000), now];
          if (taps.current.length >= 5) {
            taps.current = [];
            setOpen(true);
          }
        }}
      >
        {__APP_BUILD__}
      </button>
      {open && (
        <Suspense fallback={null}>
          <Panel onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
}

