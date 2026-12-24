/*
 * The 2 px lime line at the top, for screen changes (not for opening a template). Shows only if the change takes more than 150 ms,
 * runs to 80%, then 100% and fades in 200 ms. Use: const end = routeBar(); ...; end(true). end(false) drops it at once.
 */
import './routeBar.css';

export function routeBar() {
  let line: HTMLDivElement | null = null;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const t = window.setTimeout(() => {
    line = document.createElement('div');
    line.className = 'bl-route';
    line.setAttribute('aria-hidden', 'true');
    document.body.append(line);
    if (still || !line.animate) line.style.transform = 'scaleX(.8)';
    else line.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(.8)' }], { duration: 2400, easing: 'cubic-bezier(.1,.7,.2,1)', fill: 'forwards' });
  }, 150);
  return (ok = true) => {
    clearTimeout(t);
    const el = line;
    line = null;
    if (!el) return;
    if (!ok || !el.animate) return el.remove();
    const from = getComputedStyle(el).transform;
    el.getAnimations().forEach((a) => a.cancel());
    el.style.opacity = '0';
    // 360 ms: to 100% in the first 160, then the 200 ms fade.
    el.animate([{ transform: still ? 'scaleX(1)' : from, opacity: 1 }, { transform: 'scaleX(1)', opacity: 1, offset: 0.45 }, { transform: 'scaleX(1)', opacity: 0 }], { duration: 360 }).onfinish = () => el.remove();
  };
}
