/*
 * A canvas whose pixels changed (a sample photo arriving on top of its stand-in, samples.ts). Caches made from a canvas's pixels and
 * keyed on the canvas name themselves here, so they can forget it without samples.ts importing them.
 */
const forgetters: ((el: object) => void)[] = [];
export const onRepaint = (forget: (el: object) => void) => void forgetters.push(forget);
export const repainted = (el: object) => forgetters.forEach((forget) => forget(el));
