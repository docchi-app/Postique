/** The bridge to the Notify plugin (android/.../NotifyPlugin.java). Loaded only in the app build (the website build swaps the whole notify folder for web.ts). */
import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { isNative } from '../platform';

export type NativeItem = {
  id: string;
  kind: 'draft' | 'new';
  at: number;
  title: string;
  body: string;
  publicTitle: string;
  publicBody: string;
  draftId?: string;
  ids?: string[];
};
export type TapEvent = { v: number; id: string; kind: string; draftId?: string; ids?: string[] };

type NotifyPlugin = {
  getInfo(): Promise<{ nativeApi: number; sdk: number }>;
  areEnabled(): Promise<{ enabled: boolean; canPrompt: boolean }>;
  requestPermission(): Promise<{ granted: boolean; prompted: boolean }>;
  openAppSettings(): Promise<void>;
  schedule(o: { items: NativeItem[] }): Promise<{ scheduled: number }>;
  cancel(o: { ids: string[] }): Promise<void>;
  cancelForDrafts(o: { draftIds: string[] }): Promise<void>;
  cancelAll(o?: { showing?: boolean }): Promise<void>;
  getPending(): Promise<{ pending: { id: string; at: number }[]; delivered: { id: string; at: number; posted: boolean }[] }>;
  ackDelivered(o: { ids: string[] }): Promise<void>;
  addListener(event: 'tap', fn: (e: TapEvent) => void): Promise<PluginListenerHandle>;
};

export const Notify = registerPlugin<NotifyPlugin>('Notify');

let gate: Promise<boolean> | undefined;
/** Notifications exist only when this APK has the plugin AND is native API 2 or newer (an older APK with this bundle shows nothing and asks for nothing). */
export function available(): Promise<boolean> {
  gate ??= (async () => {
    if (!isNative || !Capacitor.isPluginAvailable('Notify')) return false;
    try {
      return (await Notify.getInfo()).nativeApi >= 2;
    } catch {
      return false;
    }
  })();
  return gate;
}
