/** Anything that changes the stored drafts says so here, and every open list reloads. */
export const bus = new EventTarget();
export const draftsChanged = () => bus.dispatchEvent(new Event('change'));
