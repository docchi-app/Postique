let el: HTMLDivElement | null = null;
let timer = 0;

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
  b.onclick = () => {
    clearTimeout(timer);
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
