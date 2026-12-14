/** Stands in for `@capacitor/core` in the website build (see vite.config.ts), so the site does not ship the Capacitor runtime. */
export const Capacitor = { isNativePlatform: () => false };
