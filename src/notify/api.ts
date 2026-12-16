/** What the rest of the app uses from the notification code. The website build swaps this (and boot, cancel) for web.ts, so it ships none of it. */
export { onNotifyTap, type TapRoute } from './tap';
export { noteDraftSaved, useSoftAsk, useNotifySettings } from './ask';
export { useUnseen, observeSeen, markSeen, unseenIds } from './seen';
