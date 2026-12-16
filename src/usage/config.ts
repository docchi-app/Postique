import counter from './counter.json';
import { isNative } from '../platform';

/*
 * The one place the automatic-trending addresses live (docs/team/features/trending.md).
 *  - COUNTER_URL is the Cloudflare Worker that takes the anonymous save counts (src/usage/counter.json, also read by scripts/trending.mjs).
 *    Empty = not set up yet: nothing is queued, nothing is sent. Set it to the Worker's address once worker.yml has deployed it.
 *  - TRENDING_URL is the daily ranking file on Pages. The website reads its own copy; the app reads the live site's.
 * The only hosts the app talks to for this are Pages and the counter (the OTA and AC9 host check).
 */
export const COUNTER_URL: string = counter.url.replace(/\/+$/, '');
export const TRENDING_URL = isNative ? 'https://docchi-app.github.io/Postique/trending/v1.json' : new URL('trending/v1.json', document.baseURI).href;
/** The privacy page (public/privacy.html), at the live site's address so the app and the Play listing point at the same page. */
export const PRIVACY_URL = 'https://docchi-app.github.io/Postique/privacy.html';
