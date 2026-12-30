let el: HTMLDivElement | null = null;
let timer = 0;

/** For a moment the line's place takes no tap: a second tap on Undo must not open what lies under it. Nothing to see. */
function holdPlace(box: HTMLElement) {
  const r = box.getBoundingClientRect();
  const s = document.createElement('div');
  s.style.cssText = `position:fixed;z-index:1001;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
  document.body.appendChild(s);
  setTimeout(() => s.remove(), 400);
}

/** Takes it away before its time: what it offers no longer fits the screen. */
export function hideUndoToast() {
  clearTimeout(timer);
  el?.classList.remove('show');
}

/**
 * A toast with one action ("Draft deleted · Undo"). Plain DOM like `toast()`, so any screen can call it. Gone after `ms`.
 * Returns what takes away this one: once another message has the toast, it does nothing.
 */
export function undoToast(message: string, label: string, onUndo: () => void, ms = 5000) {
  if (!el) {
    el = document.createElement('div');
    el.className = 'undo-toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    document.body.appendChild(el);
  }
  const box = el;
  box.replaceChildren();
  const text = document.createElement('span');
  text.textContent = message;
  const b = document.createElement('button');
  b.textContent = label;
  b.onclick = (e) => {
    clearTimeout(timer);
    // 0: pressed from the keyboard or by a screen reader, so no finger is there.
    if (e.detail) holdPlace(box);
    box.classList.remove('show');
    onUndo();
  };
  box.append(text, b);
  box.classList.add('show');
  clearTimeout(timer);
  timer = window.setTimeout(() => box.classList.remove('show'), ms);
  return () => {
    if (b.isConnected) hideUndoToast();
  };
}
