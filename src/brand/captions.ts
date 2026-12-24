/* The words under the loaders, word for word from the approved mockup. English in Hindi mode too (default, flagged to the owner). */
export const CAPTIONS = {
  gallery: ['Your next banger is in here.', 'Fresh templates, coming in hot.', "The feed has no idea what's coming.", 'Scroll-stoppers, lining up.', 'Good taste, loading.', 'Pick one. Make it yours.'],
  open: ['Great pick.', 'You have an eye for this.', "This one's going to hit.", 'Setting the stage for you.', 'Canvas warming up.', "Good choice. Let's build."],
  export: ['You nailed this one.', 'Raising the temperature.', 'This is going to stop thumbs.', 'Packaging your banger.', "The algorithm isn't ready.", 'Clean work. Almost out.'],
  save: ['Too good to lose.', 'Locking in the good stuff.', 'Progress banked.', 'Keeping this one. Smart.'],
  longWait: ['Big one. Worth the wait.', 'Still cooking. Nearly there.'],
};
export type WaitState = 'gallery' | 'open' | 'export' | 'save';

let last = '';
const pick = (k: keyof typeof CAPTIONS) => {
  const l = CAPTIONS[k].filter((x) => x !== last);
  return (last = l[(Math.random() * l.length) | 0]);
};

/**
 * Runs the captions of one wait inside `el`: the first when the loader appears, a new one at 3 s, then long-wait ones from 6 s every 2.5 s
 * (so nothing at 5.5 s). `t0` is when the WAIT started (performance.now()), not when the loader showed. Returns the stop, which empties `el` at once.
 */
export function runCaptions(el: HTMLElement, state: WaitState, t0: number) {
  const ts: number[] = [];
  const show = (k: keyof typeof CAPTIONS) => {
    const old = el.lastElementChild;
    const n = document.createElement('span');
    n.textContent = pick(k);
    el.append(n);
    // Element.animate is missing on the oldest WebViews: the words then change without a fade.
    if (!n.animate) return old?.remove();
    n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, delay: old ? 200 : 0, fill: 'backwards', easing: 'ease-out' });
    if (old) old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'both' }).onfinish = () => old.remove();
  };
  const at = (ms: number, f: () => void) => ts.push(window.setTimeout(f, Math.max(0, t0 + ms - performance.now())));
  ts.push(window.setTimeout(() => show(state), 120));
  at(3000, () => show(state));
  for (let i = 0; i < 40; i++) at(6000 + i * 2500, () => show('longWait'));
  return () => {
    ts.forEach(clearTimeout);
    el.textContent = '';
  };
}
