/** Stands in for `@capacitor/core` in the website build (see vite.config.ts), so the site does not ship the Capacitor runtime. */
export const Capacitor = { isNativePlatform: () => false };
/** Only the app's own plugins use this (platform/nativeSave.ts), which the website build never reaches. */
export const registerPlugin = <T>(_name: string): T => ({}) as T;
