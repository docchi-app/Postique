/** Anything that changes the stored drafts says so here, and every open list reloads. */
export const bus = new EventTarget();
/** `force`: reload even if no list is showing (Home is about to appear and should already have the row). */
export const draftsChanged = (force = false) => bus.dispatchEvent(new CustomEvent('change', { detail: force }));
