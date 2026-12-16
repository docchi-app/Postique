/**
 * Stands in for src/notify/{api,boot,cancel} in the website build (see vite.config.ts): notifications exist only in the Android app, and the website
 * must ship none of their code. Same names, no behaviour. Keep in step with api.ts, boot.ts and cancel.ts (the types below say how).
 */
import type * as Api from './api';
import type * as Boot from './boot';
import type * as Cancel from './cancel';

export type TapRoute = Api.TapRoute;
const noop = () => undefined;
const none: ReadonlySet<string> = new Set();

export const onNotifyTap: typeof Api.onNotifyTap = () => noop;
export const noteDraftSaved: typeof Api.noteDraftSaved = noop;
export const useSoftAsk: typeof Api.useSoftAsk = () => ({ open: false, accept: noop, later: noop });
export const useNotifySettings: typeof Api.useNotifySettings = () => ({ available: false, blocked: false, prefs: { draft: false, newDesigns: false, resetAt: 0 }, set: async () => undefined, openAndroidSettings: noop });
export const useUnseen: typeof Api.useUnseen = () => none;
export const observeSeen: typeof Api.observeSeen = () => noop;
export const markSeen: typeof Api.markSeen = noop;
export const unseenIds: typeof Api.unseenIds = () => [];
export const startNotify: typeof Boot.startNotify = async () => undefined;
export const cancelDrafts: typeof Cancel.cancelDrafts = noop;
