let el: HTMLDivElement | null = null;
let timer = 0;

/** A small message at the bottom of the screen. Plain DOM, so it works from engine code as well as from React. */
export function toast(message: string, ms = 4000) {
  if (!el) {
    el = document.createElement('div');
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.style.cssText =
      'position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:1000;' +
      'max-width:min(90vw,420px);padding:12px 16px;border-radius:14px;background:#26262a;color:#f4f4f5;' +
      'font:500 14px/1.35 system-ui,sans-serif;text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.45);' +
      'transition:opacity .2s ease;pointer-events:none';
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.style.opacity = '1';
  clearTimeout(timer);
  timer = window.setTimeout(() => el && (el.style.opacity = '0'), ms);
}
