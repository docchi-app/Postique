import { Capacitor } from '@capacitor/core';

/** True inside the Android/iOS app (Capacitor), false on the website. Native-only code sits behind this. */
export const isNative = Capacitor.isNativePlatform();
