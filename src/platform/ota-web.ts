/** Stands in for `./ota` in the website build (see vite.config.ts): web updates over the air exist only in the app, and the site must not ship the updater. */
import type { OtaState } from './ota';

export const startOta = async (): Promise<void> => {};
export const otaState = async (): Promise<OtaState> => ({ running: '', plugin: '', nativeApi: 0, pending: '', updated: '', log: [], resetByHand: false });
export const resetToBuiltin = async (): Promise<void> => {};
