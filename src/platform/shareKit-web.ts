/**
 * Stands in for src/platform/shareKit.ts in the website build (see vite.config.ts): ShareKit exists only in the Android app, and the website must ship none
 * of it. Same names, no behaviour: nothing is ever shared in, nothing is installed, and `shareTo` refuses (callers fall back to what the website does today).
 * Keep in step with shareKit.ts (the `typeof` lines below make tsc say so).
 */
import type * as Real from './shareKit';

export type { SharedFile, SharedBatch, Installed, SendVia, ShareToOptions } from './shareKit';

export const PKG: typeof Real.PKG = { wa: 'com.whatsapp', wab: 'com.whatsapp.w4b', ig: 'com.instagram.android' };
export const SHAREKIT_API: typeof Real.SHAREKIT_API = 4;

export const shareKitAvailable: typeof Real.shareKitAvailable = async () => false;
export const syncShareIn: typeof Real.syncShareIn = async () => undefined;
export const getPending: typeof Real.getPending = async () => [];
export const readShared: typeof Real.readShared = async () => {
  throw new Error('Shared photos exist only in the app');
};
export const ack: typeof Real.ack = async () => undefined;
export const onShared: typeof Real.onShared = () => () => undefined;
export const installed: typeof Real.installed = async () => ({ wa: false, wab: false, ig: false });
export const shareTo: typeof Real.shareTo = async () => {
  throw new Error('ShareKit is not available');
};
export const sharedNotice: typeof Real.sharedNotice = () => null;
