/*
 * Music, Reels and Hindi are hidden by default (D-122, D-124). A script that tests one of them imports this file: every browser it opens starts
 * with the three dev overrides on (ui/shellFlags.ts), i.e. the whole app. A script's own '0' or '1' wins.
 */
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const type = playwright()?.chromium;

/** Playwright, or undefined for a script that drives a phone's WebView (CDP=...): it opens no browser, and the phone CI jobs have no Playwright. */
function playwright() {
  try {
    return require('playwright');
  } catch {
    if (process.env.CDP) return undefined;
    return require(process.env.PW || '/opt/node22/lib/node_modules/playwright');
  }
}

const ON = () => {
  try {
    for (const k of ['music', 'reels', 'hindi']) if (localStorage.getItem('postique.dev.' + k) === null) localStorage.setItem('postique.dev.' + k, '1');
  } catch {
    /* about:blank */
  }
};

const armed = async (made) => {
  await made.addInitScript(ON);
  return made;
};
if (type) {
  const launch = type.launch.bind(type);
  const persistent = type.launchPersistentContext.bind(type);
  type.launchPersistentContext = async (...a) => armed(await persistent(...a));
  type.launch = async (...a) => {
    const browser = await launch(...a);
    const newContext = browser.newContext.bind(browser);
    const newPage = browser.newPage.bind(browser);
    browser.newContext = async (...o) => armed(await newContext(...o));
    browser.newPage = async (...o) => armed(await newPage(...o));
    return browser;
  };
}

// Scripts that bundle src/ for node read the same flags.
globalThis.localStorage ??= { getItem: (k) => (/^postique\.dev\.(music|reels|hindi)$/.test(k) ? '1' : null) };
