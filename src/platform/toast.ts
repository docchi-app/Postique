let el: HTMLDivElement | null = null;
let timer = 0;
let holds = 0;
/** Where a toast goes when the usual place would cover something needed. */
type At = { top: string } | { bottom: string };
type Toast = { message: string; ms: number; at?: At };
let queue: Toast[] = [];
let shown: Toast | null = null;
const BOTTOM = 'var(--toast-bottom,calc(24px + env(safe-area-inset-bottom)))';

function show({ message, ms, at }: Toast) {
  if (!el) {
    el = document.createElement('div');
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.style.cssText =
      'position:fixed;left:50%;transform:translateX(-50%);z-index:1000;' +
      'max-width:min(90vw,420px);padding:12px 16px;border-radius:14px;background:var(--raised);color:var(--text);border:1px solid var(--line);' +
      'font:500 14px/1.35 var(--font);text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.45);' +
      'transition:opacity .2s ease;pointer-events:none';
    document.body.appendChild(el);
  }
  shown = { message, ms, at };
  el.style.top = at && 'top' in at ? at.top : 'auto';
  el.style.bottom = !at ? BOTTOM : 'bottom' in at ? at.bottom : 'auto';
  el.textContent = message;
  el.style.opacity = '1';
  clearTimeout(timer);
  timer = window.setTimeout(done, ms);
}

/** The visible toast ran out: fade it, then the next queued one (if no sheet is open) follows. */
function done() {
  shown = null;
  if (el) el.style.opacity = '0';
  if (!holds && queue.length) timer = window.setTimeout(next, 250);
}

function next() {
  const q = queue.shift();
  if (q && !holds) show(q);
}

/**
 * A small message at the bottom of the screen. Plain DOM, so it works from engine code as well as from React.
 * While a sheet or dialog holds the toasts (`holdToasts`), the message waits in a queue and shows after it closes: a toast never covers a sheet's buttons.
 */
export function toast(message: string, ms = 4000, at?: At) {
  if (holds) {
    queue.push({ message, ms, at });
    return;
  }
  show({ message, ms, at });
}

/** A sheet or dialog opens: a toast on screen goes back to the queue and new ones wait. Call the returned function when it closes. */
export function holdToasts(): () => void {
  if (!holds++ && shown) {
    queue.unshift(shown);
    shown = null;
    clearTimeout(timer);
    if (el) el.style.opacity = '0';
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--holds === 0 && queue.length) {
      clearTimeout(timer);
      timer = window.setTimeout(next, 300);
    }
  };
}
