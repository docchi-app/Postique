#!/usr/bin/env node
/*
 * The app's Save sheet with the real Save/Share code, in a desktop browser. The app build (`npm run build:native`) is served and given a
 * fake Android bridge, so Capacitor believes it is in the app and answers Filesystem, GallerySaver and Share in the page. It checks what
 * the emulator cannot show cheaply: the progress bar, the toast, haptic, and that a post which was not saved is kept as a draft.
 *
 *   npm run build:native && npx vite preview --outDir dist-native --port 4175
 *   node qa/nativesave.mjs [outdir for screenshots]      (env URL, default http://localhost:4175)
 *
 * Not covered here (needs a phone or emulator, see android/ci/save.sh): MediaStore, the real share sheet, permissions.
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { anyway } from './anyway.mjs';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const url = process.env.URL || 'http://localhost:4175';
const shots = process.argv[2];
if (shots) fs.mkdirSync(shots, { recursive: true });
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const errors = [];
let bad = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${extra ? ' (' + extra + ')' : ''}`);
  if (!ok) bad++;
};

/** Runs before the app: Capacitor sees `androidBridge`, so it calls `nativePromise`, which is answered here. */
function fakeAndroid() {
  const staged = new Map();
  const concat = (parts) => Uint8Array.from(parts.flatMap((p) => [...p]));
  const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  window.androidBridge = {};
  window.__vibrations = 0;
  navigator.vibrate = () => (window.__vibrations++, true);
  window.__gallery = [];
  window.__deleted = 0;
  window.__writes = [];
  window.__sim = { saveDelay: 0, saveError: null, saveFailOnce: 0, saves: 0, shareError: null, shared: null, rmdirs: 0 };
  const header = (name, ...methods) => ({ name, methods: methods.map((m) => ({ name: m, rtype: 'promise' })) });
  window.Capacitor = {
    PluginHeaders: [
      { name: 'App', methods: [{ name: 'addListener', rtype: 'callback' }, { name: 'removeListener', rtype: 'promise' }, { name: 'minimizeApp', rtype: 'promise' }] },
      header('Filesystem', 'writeFile', 'appendFile', 'getUri', 'rmdir', 'readdir'),
      header('Share', 'share'),
      header('GallerySaver', 'save', 'delete'),
    ],
    nativeCallback: () => 'cb',
    nativePromise: async (plugin, method, o) => {
      const sim = window.__sim;
      if (plugin === 'Filesystem') {
        if (method === 'writeFile') {
          staged.set(o.path, [bytes(o.data)]);
          window.__writes.push(o.data.length);
          return { uri: 'file:///cache/' + o.path };
        }
        if (method === 'appendFile') {
          staged.get(o.path).push(bytes(o.data));
          window.__writes.push(o.data.length);
          return {};
        }
        if (method === 'getUri') return { uri: 'file:///cache/' + o.path };
        if (method === 'rmdir') {
          sim.rmdirs++;
          for (const k of [...staged.keys()]) if (k.startsWith(o.path + '/')) staged.delete(k);
          return {};
        }
        throw Object.assign(new Error('File does not exist'), { code: 'OS-PLUG-FILE-0008' });
      }
      if (plugin === 'GallerySaver') {
        if (method === 'delete') {
          window.__gallery = window.__gallery.filter((g) => g.uri !== o.uri);
          window.__deleted++;
          return {};
        }
        await sleep(sim.saveDelay);
        // saveFailOnce = n: the n-th call fails once (a save that stops halfway), later calls work.
        if (sim.saveFailOnce && ++sim.saves === sim.saveFailOnce) throw Object.assign(new Error('disk full'), { code: 'SAVE_FAILED' });
        if (sim.saveError) throw Object.assign(new Error(sim.saveError.message), { code: sim.saveError.code });
        const key = o.path.replace('file:///cache/', '');
        const all = concat(staged.get(key));
        staged.delete(key);
        const uri = 'content://media/' + (window.__gallery.length + window.__deleted + 1);
        window.__gallery.push({ name: o.name, mime: o.mime, size: all.length, head: [...all.slice(0, 3)], uri });
        return { uri, size: all.length };
      }
      if (plugin === 'Share') {
        sim.shared = o.files.map((f) => f.split('/').pop());
        await sleep(sim.shareDelay || 0);
        if (sim.shareError) throw new Error(sim.shareError);
        return { activityType: '' };
      }
      throw new Error(`unexpected ${plugin}.${method}`);
    },
  };
}

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

/** One editor session: a template with a photo, exported as an image, on the "ready" screen. */
async function session(lang, sim, run, tap = '.pv-actions .primary', photos = 1, width = 390, height = 800) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_|net::/.test(m.text()) && errors.push(m.text()));
  await page.addInitScript(fakeAndroid);
  await page.addInitScript((l) => localStorage.setItem('postique.lang', l), lang);
  await page.goto(url);
  await page.evaluate((s) => Object.assign(window.__sim, s), sim);
  await page.waitForSelector('.grid .card');
  await page.locator('.grid .card').nth(2).click();
  // The template page comes first (D-133); taps just after it appears are ignored.
  const use = page.locator('.tp-use');
  await use.or(page.locator('.editor.v2')).first().waitFor();
  if (await use.isVisible()) {
    await page.waitForTimeout(450);
    await use.click();
  }
  await page.waitForSelector('.editor.v2 .a-sheet');
  await page.waitForTimeout(500);
  await page.locator('input[type=file][multiple]').first().setInputFiles(Array.from({ length: photos }, (_, i) => ({ name: `a${i}.png`, mimeType: 'image/png', buffer: png })));
  await page.waitForTimeout(1200);
  // Editor v2: no Save button in the editor. Preview (header pill) > "Save to phone" opens the Save sheet, which makes the files and
  // saves them by itself; "Share" there makes them and opens the share list without saving.
  await page.locator('.v2-top .v2-preview').click();
  await page.waitForTimeout(600);
  await page.locator(tap).click();
  await anyway(page);
  await page.waitForSelector('.result', { timeout: 90000 });
  const ui = {
    // The editor now has other role=status nodes (save signal, sheet title), so pick the one the toast sets opacity on.
    toast: () => page.evaluate(() => [...document.querySelectorAll('[role=status]')].find((e) => e.style.opacity === '1')?.textContent ?? ''),
    title: () => page.locator('.sheet-head h2').innerText(),
    announced: async () => (await page.locator('.sheet-head h2').getAttribute('aria-live')) === 'polite',
    // The words the sheet itself shows (and reads out) after a save that did not work.
    warning: () => page.evaluate(() => document.querySelector('.sheet .warn[role=alert]')?.textContent ?? ''),
    // The buttons of the sheet that a toast on screen lies over.
    covered: () =>
      page.evaluate(() => {
        const t = [...document.querySelectorAll('[role=status]')].find((e) => e.style.opacity === '1');
        const buttons = [...document.querySelectorAll('.sheet button')].filter((b) => b.checkVisibility());
        const a = t?.getBoundingClientRect();
        const hits = (r) => !!a && r.left < a.right && a.left < r.right && r.top < a.bottom && a.top < r.bottom;
        return { toast: t?.textContent ?? '', buttons: buttons.length, over: buttons.filter((b) => hits(b.getBoundingClientRect())).map((b) => b.textContent.trim()) };
      }),
    discardUp: async () => (await page.locator('.note').count()) > 0,
    // A post left without being saved to the phone is kept as a draft on Home, so nothing asks to discard it.
    kept: async () => {
      // The editor was opened from the template page, so its back arrow leads there first.
      if (await page.locator('.tp').count()) await page.goBack();
      await page.locator('.dc-open').first().waitFor({ timeout: 5000 }).catch(() => undefined);
      return (await page.locator('.note').count()) === 0 && (await page.locator('.dc-open').count()) === 1;
    },
    // Close the Save sheet, then Preview (it sits over the editor), then the editor's own back arrow: that is what asks to discard.
    leave: async () => {
      await page.locator('.sheet-head .ghost').click();
      await page.waitForTimeout(600);
      await page.locator('.pv-top .v2-back').click();
      await page.waitForTimeout(500);
      await page.locator('.v2-top .v2-back').click();
      await page.waitForTimeout(600);
    },
    shot: async (name) => shots && (await page.screenshot({ path: `${shots}/${name}.png` })),
  };
  try {
    await run(page, ui);
  } finally {
    await ctx.close();
  }
}

const button = (page, n) => page.locator('.sheet .row button').nth(n); // 0 = Share, 1 = Try again (the row is there after a save that did not work)
const SHARE = '.pv-actions button:has-text("Share")';

console.log('== Save to gallery ==');
await session('en', { saveDelay: 700 }, async (page, ui) => {
  const files = await page.locator('.result img, .result video').count();
  await page.waitForTimeout(500);
  const text = await page.locator('.sheet .making').innerText();
  // The approved save loader has no percentage: progress is the slides going into the sleeve, so it must be on screen and moving.
  const pose = () => page.evaluate(() => [...document.querySelectorAll('.sheet .bl-sk.save .bl-tk')].map((e) => getComputedStyle(e).transform + ' ' + getComputedStyle(e).opacity).join('|'));
  const visible = await page.locator('.sheet .bl-sk.save').isVisible();
  // The three slides can all be resting for about 0.3 s, so look over half a second.
  const poses = [await pose()];
  for (let i = 0; i < 4; i++) {
    await page.waitForTimeout(130);
    poses.push(await pose());
  }
  check('progress shown while saving ("Saving…" and the save loader, moving)', /Saving…/.test(text) && visible && !poses.includes('') && new Set(poses).size > 1, text.replace(/\s+/g, ' '));
  check('the buttons give way to the bar', (await page.locator('.sheet .done, .sheet .primary.wide').count()) === 0);
  await ui.shot('saving-en');
  await page.waitForSelector('.sheet .done', { timeout: 30000 });
  check('...and the save loader is gone after the save', (await page.locator('.sheet .bl-sk.save').count()) === 0);
  const g = await page.evaluate(() => window.__gallery);
  const type = (x) => (/\.jpg$/.test(x.name) ? 'image/jpeg' : /\.mp4$/.test(x.name) ? 'video/mp4' : '?');
  check(`all ${files} file(s) reached the gallery, each with the right type`, g.length === files && g.every((x) => x.mime === type(x)), g.map((x) => `${x.name} ${x.mime}`).join(', '));
  check('...every JPEG is a real one (FF D8 FF), every file is large', g.every((x) => (type(x) !== 'image/jpeg' || x.head.join() === '255,216,255') && x.size > 20000), g.map((x) => x.size).join(' '));
  const w = await page.evaluate(() => window.__writes);
  check('chunks are at most ~1.4 MB of base64 each', Math.max(...w) <= 1.4 * 1024 * 1024, `${w.length} write(s), largest ${Math.max(...w)}`);
  check('the title says "Saved to your gallery", and is announced', (await ui.title()) === 'Saved to your gallery' && (await ui.announced()), await ui.title());
  check('haptic fired', (await page.evaluate(() => window.__vibrations)) >= 2);
  check('the staging folder was removed', (await page.evaluate(() => window.__sim.rmdirs)) >= 1);
  await ui.shot('saved-en');
  await ui.leave();
  check('AC5: no discard prompt after a successful save', !(await ui.discardUp()) && (await page.locator('.grid .card').count()) > 0);
});

console.log('== Download stops halfway: nothing is left behind, a retry is clean ==');
await session('en', { saveFailOnce: 3 }, async (page, ui) => {
  const files = await page.locator('.result img, .result video').count();
  await page.waitForSelector('.sheet .row', { timeout: 30000 });
  check(`the 3rd of ${files} files rejects: no rows remain in the gallery`, files >= 3 && (await page.evaluate(() => window.__gallery.length)) === 0, `${await page.evaluate(() => window.__deleted)} removed again`);
  check('...2 files had been saved and were removed again', (await page.evaluate(() => window.__deleted)) === 2);
  check('...the sheet says it could not save', (await ui.warning()) === "Couldn't save — try Share", await ui.warning());
  check('...with "Try again"', (await button(page, 1).innerText()).trim() === 'Try again');
  await ui.shot('failed-halfway-en');
  await button(page, 1).click();
  await page.waitForSelector('.sheet .done', { timeout: 30000 });
  const all = await page.evaluate(() => window.__gallery.map((g) => g.name));
  check(`retry: all ${files} files are there once each`, all.length === files && new Set(all).size === files, all.join(' '));
  check('retry: the title says "Saved to your gallery"', (await ui.title()) === 'Saved to your gallery', await ui.title());
  await ui.leave();
  check('retry: no discard prompt afterwards', !(await ui.discardUp()));
}, undefined, 8); // 8 photos: with one, pages with no photo are left out and only 2 files are made

console.log('== Download fails ==');
await session('en', { saveError: { message: 'boom', code: 'SAVE_FAILED' } }, async (page, ui) => {
  await page.waitForTimeout(800);
  check('the sheet says "Couldn\'t save — try Share"', (await ui.warning()) === "Couldn't save — try Share", await ui.warning());
  check('the buttons are back', (await page.locator('.sheet .row button').count()) === 2);
  await ui.leave();
  check('AC5: after a failed save the post is a draft on Home', await ui.kept());
});

console.log('== Download, permission refused (Android 9 and older) ==');
await session('en', { saveError: { message: 'Storage permission denied', code: 'PERMISSION_DENIED' } }, async (page, ui) => {
  await page.waitForTimeout(800);
  check('the sheet says "Allow storage to save, or use Share"', (await ui.warning()) === 'Allow storage to save, or use Share', await ui.warning());
  await ui.leave();
  check('after a refused permission the post is a draft on Home', await ui.kept());
});

console.log('== Share ==');
await session('en', {}, async (page, ui) => {
  await page.waitForTimeout(1000);
  const files = await page.locator('.result img, .result video').count();
  const shared = await page.evaluate(() => window.__sim.shared);
  check(`the share sheet got all ${files} file(s)`, shared?.length === files, JSON.stringify(shared));
  check('files stay in the cache after sharing (the other app reads them later)', (await page.evaluate(() => window.__sim.rmdirs)) === 0);
  await ui.leave();
  check('AC5: no discard prompt after a completed share', !(await ui.discardUp()));
}, SHARE);
await session('en', { shareError: 'Share canceled' }, async (page, ui) => {
  await page.waitForTimeout(1000);
  check('no toast when the share sheet is dismissed', (await ui.toast()) === '', await ui.toast());
  await ui.leave();
  check('AC5: after a cancelled share the post is a draft on Home', await ui.kept());
}, SHARE);
await session('en', { shareError: 'Something broke' }, async (page, ui) => {
  await page.waitForTimeout(1000);
  check('the sheet says "Couldn\'t share — try again"', (await ui.warning()) === "Couldn't share — try again", await ui.warning());
  check('...and no toast says it too', (await ui.toast()) === '', await ui.toast());
  check('...and Share is there to try again with', (await page.locator('.sheet').getByRole('button', { name: 'Share', exact: true }).count()) === 1);
  await ui.leave();
  check('after a failed share the post is a draft on Home', await ui.kept());
}, SHARE);

console.log('== Hindi ==');
await session('hi', { saveDelay: 700 }, async (page, ui) => {
  await page.waitForTimeout(500);
  await ui.shot('saving-hi');
  const text = await page.locator('.sheet .making').innerText();
  check('Hindi progress label', /सेव हो रहा है…/.test(text), text.replace(/\s+/g, ' '));
  await page.waitForSelector('.sheet .done', { timeout: 30000 });
  check('Hindi title says saved', (await ui.title()) === 'गैलरी में सेव हो गया', await ui.title());
  await ui.shot('saved-hi');
});
await session('hi', { saveError: { message: 'x', code: 'PERMISSION_DENIED' } }, async (page, ui) => {
  await page.waitForTimeout(800);
  check('Hindi denied words', (await ui.warning()) === 'सेव करने के लिए स्टोरेज की अनुमति दें, या शेयर करें', await ui.warning());
  await ui.shot('denied-hi');
});

console.log('== No toast lies over a button of the sheet ==');
const clear = async (name, ui) => {
  const c = await ui.covered();
  check(`${name}: no toast over a button`, c.buttons > 0 && c.over.length === 0, `${c.buttons} buttons, toast "${c.toast}" over [${c.over.join(', ')}]`);
  return c;
};
for (const width of [360, 390]) {
  await session('en', {}, async (page, ui) => {
    await page.waitForSelector('.sheet .done', { timeout: 30000 });
    await page.waitForTimeout(500);
    await clear(`${width}, good save`, ui);
    await ui.shot(`clear-saved-${width}`);
  }, undefined, 1, width);
  await session('en', { saveError: { message: 'boom', code: 'SAVE_FAILED' } }, async (page, ui) => {
    await page.waitForTimeout(800);
    await clear(`${width}, failed save`, ui);
    const inView = (sel) =>
      page.locator(sel).evaluate((e) => {
        const r = e.getBoundingClientRect();
        return r.bottom <= innerHeight && e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
      }).catch(() => false);
    check(`${width}, failed save on a short phone: the words and "Try again" are in view`, (await inView('.sheet .warn[role=alert]')) && (await inView('.sheet .row button >> nth=1')));
    await ui.shot(`clear-failed-${width}`);
  }, undefined, 1, width, 640);
  await session('en', { saveDelay: 700 }, async (page, ui) => {
    await page.waitForFunction(() => window.__gallery.length >= 1, null, { timeout: 30000 });
    await page.locator('.sheet').getByRole('button', { name: 'Cancel' }).click();
    await page.waitForSelector('.sheet .done', { timeout: 30000 });
    await page.waitForTimeout(500);
    const c = await clear(`${width}, cancelled save`, ui);
    check(`${width}, cancelled save: it says how many were saved`, /already saved/.test(c.toast), c.toast);
    await ui.shot(`clear-cancelled-${width}`);
  }, undefined, 8, width);
}

console.log('== A failed share is a line on the sheet, and Share works again ==');
const inSight = (page, sel) =>
  page.locator(sel).evaluate((e) => {
    const r = e.getBoundingClientRect();
    // Under 1px over the edge is rounding: the sheet scrolls in whole pixels.
    return r.top >= 0 && r.bottom < innerHeight + 1 && e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
  }, undefined, { timeout: 2000 }).catch(() => false);
const shareIn = (page) => page.locator('.sheet').getByRole('button', { name: 'Share', exact: true });
const failedShare = async (name, page, ui) => {
  await page.locator('.sheet .warn[role=alert]').waitFor({ timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(400);
  check(`${name}: the line is on the sheet`, (await ui.warning()) === "Couldn't share — try again", await ui.warning());
  await clear(name, ui);
  check(`${name}: the line and Share are in view`, (await inSight(page, '.sheet .warn[role=alert]')) && (await inSight(page, '.sheet button.primary.wide')));
};
const secondPress = async (name, page, ui) => {
  await page.evaluate(() => Object.assign(window.__sim, { shareError: null, shared: null }));
  await shareIn(page).click();
  await page.waitForFunction(() => !!window.__sim.shared && !!document.querySelector('.sheet .done'), null, { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(400);
  const got = await page.evaluate(() => window.__sim.shared);
  check(`${name}: Share pressed again opens the share list and the line goes`, !!got && (await ui.warning()) === '' && (await ui.toast()) === '', `${JSON.stringify(got)} "${await ui.warning()}"`);
};
for (const [width, height] of [[360, 640], [412, 915]]) {
  for (const delay of [0, 900]) {
    const name = `${width}x${height}, share from the preview${delay ? ', slow' : ''}`;
    await session('en', { shareError: 'Something broke', shareDelay: delay }, async (page, ui) => {
      await failedShare(name, page, ui);
      await ui.shot(`share-failed-${width}-${delay}`);
      await secondPress(name, page, ui);
    }, SHARE, 1, width, height);
  }
  await session('en', {}, async (page, ui) => {
    const name = `${width}x${height}, share after a good save`;
    await page.waitForSelector('.sheet .done', { timeout: 30000 });
    await page.evaluate(() => (window.__sim.shareError = 'Something broke'));
    await shareIn(page).click();
    await failedShare(name, page, ui);
    check(`${name}: the title still says saved`, (await ui.title()) === 'Saved to your gallery', await ui.title());
    await ui.shot(`share-after-save-${width}`);
    await secondPress(name, page, ui);
  }, undefined, 1, width, height);
  await session('en', { saveError: { message: 'boom', code: 'SAVE_FAILED' } }, async (page, ui) => {
    const name = `${width}x${height}, share after a failed save`;
    await page.locator('.sheet .warn[role=alert]').waitFor({ timeout: 30000 });
    await page.evaluate(() => (window.__sim.shareError = 'Something broke'));
    await shareIn(page).click();
    await page.waitForTimeout(600);
    await failedShare(name, page, ui);
    const other = (await page.locator('.sheet .row button').nth(1).innerText()).trim();
    check(`${name}: the button beside Share still saves, and is not called "Try again"`, other === 'Download', other);
  }, undefined, 1, width, height);
}

check('no console or page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
console.log(bad ? `\n${bad} check(s) FAILED` : '\nall checks passed');
process.exit(bad ? 1 : 0);
