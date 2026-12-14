import { Capacitor } from '@capacitor/core';

/**
 * True inside the Android/iOS app, false on the website. Native-only code sits behind this.
 * `__NATIVE_BUILD__` is set by `vite build --mode native`, so the website build drops this check (and Capacitor) entirely.
 */
export const isNative = __NATIVE_BUILD__ && Capacitor.isNativePlatform();
