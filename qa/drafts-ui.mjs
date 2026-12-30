/*
 * Editor / Home / Settings drivers for qa/drafts.mjs (kept apart from drafts-lib.mjs, which is the shared storage helper).
 */
import { launch, photos } from './drafts-lib.mjs';

export const pause = (page, ms = 350) => page.waitForTimeout(ms);
export const TOOL = { photos: 1, words: 2, look: 3, colour: 4, type: 5 };

/** A tool already open is left alone (tapping it again would close the sheet). */
export async function useTool(page, n) {
  if (typeof n === 'string') n = TOOL[n];
  if (!(await page.locator(`.v2-bar .v2-tool:nth-child(${n}).on`).count())) {
    await page.locator(`.v2-bar .v2-tool:nth-child(${n})`).click();
    await pause(page, 450);
  }
}
export const toolOn = (page) => page.evaluate(() => [...document.querySelectorAll('.v2-bar .v2-tool')].findIndex((e) => e.classList.contains('on')) + 1);
export const detent = (page) => page.evaluate(() => (document.querySelector('.a-sheet')?.className.match(/\b(half|full)\b/) ?? [])[1] ?? 'closed');

/** Home with the grid showing (Personal side). */
export async function goHome(page, url) {
  await page.goto(url);
  await page.waitForSelector('.grid .card');
  await pause(page, 700);
}

/** Where these cards stand on Home, read off the English one: titles are translated, the order is not, and new templates go in at the front. */
export async function places(url, names) {
  const { page, close } = await launch({});
  await goHome(page, url);
  const at = await page.locator('.grid .card').evaluateAll((els, names) => names.map((n) => els.findIndex((e) => e.innerText.split('\n').includes(n))), names);
  await close();
  if (at.includes(-1)) throw new Error(`not on Home: ${names[at.indexOf(-1)]}`);
  return at;
}

/** The photo-count text, slide chips, words, filter, tool, detent: a structural summary of the editor. */
export async function summary(page) {
  const out = await page.evaluate(() => {
    const t = (s) => document.querySelector(s)?.textContent?.trim() ?? null;
    return {
      title: t('.title-name'),
      count: t('.v2-sub b'),
      chips: [...document.querySelectorAll('.a-row .nums .pchip')].map((e) => (e.textContent || '').trim() + (e.classList.contains('on') ? '*' : '')),
      tool: [...document.querySelectorAll('.v2-bar .v2-tool')].findIndex((e) => e.classList.contains('on')) + 1,
      sheet: (document.querySelector('.a-sheet')?.className.match(/\b(half|full)\b/) ?? [])[1] ?? 'closed',
    };
  });
  return out;
}
/** Words in the Words tool (every input), by key. Opens the Words tool (state is restored by the caller via useTool). */
export const words = (page) => page.locator('.fields .field input, .fields .field textarea').evaluateAll((els) => els.map((e) => e.dataset.key + '=' + e.value));
/** The filter that is on and the layout that is on, read from the Look tool (both of its tabs when it has two). */
export async function lookState(page) {
  const read = () =>
    page.evaluate(() => ({
      filter: document.querySelector('.a-sheet .filter.on span')?.textContent ?? undefined,
      layout: document.querySelector('.a-sheet .layout.on .layout-name')?.textContent ?? undefined,
    }));
  const tabs = page.locator('.a-sheet [role=tab]:visible');
  if (!(await tabs.count())) return { filter: (await read()).filter ?? null, layout: null };
  await tabs.nth(0).click();
  await pause(page, 300);
  const layout = (await read()).layout ?? null;
  await tabs.nth(1).click();
  await pause(page, 300);
  return { filter: (await read()).filter ?? null, layout };
}
/** Spare photos ("Not in your post") shown in the Photos tool. */
export async function spareState(page) {
  return page.evaluate(() => ({
    badge: [...document.querySelectorAll('.a-sheet .spare-badge')].map((e) => e.textContent.trim()).join('|'),
    thumbs: document.querySelectorAll('.a-sheet .h-thumb.spare, .a-sheet .pg-tile.spare').length,
  }));
}

/**
 * Everything that should survive a cold start, read without changing what is on screen at the end:
 * visits Photos (spares), Words, Look, then returns to the tool/detent that was open.
 */
export async function fullSummary(page) {
  const base = await summary(page);
  const startTool = base.tool;
  const o = { ...base };
  await useTool(page, 'photos');
  o.spare = await spareState(page);
  await useTool(page, 'words');
  o.words = await words(page);
  await useTool(page, 'look');
  o.look = await lookState(page);
  if (startTool) await useTool(page, startTool);
  else {
    await page.locator('.v2-tool.on').click();
    await pause(page, 450);
  }
  return o;
}

const canvasB64 = (page) => page.evaluate(() => document.querySelector('.v2-prev .preview-canvas > canvas:not(.ghost)').toDataURL('image/png').split(',')[1]);
/**
 * The preview keeps animating for a few seconds after an open or an edit (even with reduced motion), so "settled" = two bitmaps of the
 * canvas 600 ms apart are equal. Returns the milliseconds it took.
 */
export async function settle(page, max = 15000) {
  const t0 = Date.now();
  let prev = await canvasB64(page);
  while (Date.now() - t0 < max) {
    await pause(page, 600);
    const cur = await canvasB64(page);
    if (cur === prev) return Date.now() - t0;
    prev = cur;
  }
  return -1;
}
/**
 * The settled preview. `canvas` = the bitmap of the post's own canvas (no DOM on top); `frame` = a screenshot of the whole
 * `.v2-prev .preview` after the tool sheet is closed. The edit hints drawn over the card (the outline of the word being edited and the
 * first-open dashed pulse) are not part of the post or of the saved draft, so they are hidden for the screenshot. Focus is dropped first.
 * `reopen` = the tool to open again afterwards (the draft keeps the sheet as it was left), `full` = at the full detent.
 */
export async function previewShots(page, reopen, full) {
  await page.evaluate(() => document.activeElement?.blur?.());
  const ms1 = await settle(page);
  const canvas = Buffer.from(await canvasB64(page), 'base64');
  if (await page.locator('.v2-bar .v2-tool.on').count()) await page.locator('.v2-bar .v2-tool.on').click();
  await pause(page, 500);
  const ms2 = await settle(page);
  await page.addStyleTag({ content: '.v2-outline,.v2-intro{display:none!important}' }).then((h) => h.evaluate((e) => e.setAttribute('data-qa', 'hide')));
  await pause(page, 150);
  const frame = await page.locator('.v2-prev .preview').screenshot();
  await page.evaluate(() => document.querySelectorAll('style[data-qa=hide]').forEach((e) => e.remove()));
  if (reopen) await useTool(page, reopen); // leave the sheet the way it was: that is what the draft keeps
  if (reopen && full) {
    await page.locator('.a-sheet .a-exp[aria-label="More room"]').click();
    await pause(page, 600);
  }
  return { canvas, frame, settleMs: Math.max(ms1, ms2) };
}

/** Differing pixels between two PNG buffers (and their bounding box), computed in the browser. */
export async function diffPng(page, a, b) {
  return page.evaluate(
    async ([x, y]) => {
      const load = (b64) =>
        new Promise((res, rej) => {
          const i = new Image();
          i.onload = () => res(i);
          i.onerror = rej;
          i.src = 'data:image/png;base64,' + b64;
        });
      const [ia, ib] = await Promise.all([load(x), load(y)]);
      if (ia.width !== ib.width || ia.height !== ib.height) return { size: [ia.width, ia.height, ib.width, ib.height] };
      const g = (im) => {
        const c = document.createElement('canvas');
        c.width = im.width;
        c.height = im.height;
        const k = c.getContext('2d');
        k.drawImage(im, 0, 0);
        return k.getImageData(0, 0, im.width, im.height).data;
      };
      const da = g(ia);
      const db = g(ib);
      let n = 0;
      let big = 0;
      let max = 0;
      let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
      for (let p = 0; p < da.length; p += 4) {
        const d = Math.max(Math.abs(da[p] - db[p]), Math.abs(da[p + 1] - db[p + 1]), Math.abs(da[p + 2] - db[p + 2]));
        if (d > 0) {
          n++;
          max = Math.max(max, d);
          if (d > 24) big++;
          const px = (p / 4) % ia.width;
          const py = Math.floor(p / 4 / ia.width);
          x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py);
        }
      }
      return { w: ia.width, h: ia.height, differing: n, big, max, box: n ? [x0, y0, x1, y1] : null };
    },
    [a.toString('base64'), b.toString('base64')],
  );
}

/** Photo picks / slide edits / words / filter / crop used by the scenarios. */
export const addBtn = (page) => page.locator('.a-row .pchip.add:not(.rm)');
export const rmBtn = (page) => page.locator('.a-row .pchip.add.rm');
export const goChip = async (page, i) => (await page.locator('.a-row .nums .pchip').nth(i - 1).click(), pause(page, 500));
export async function setWord(page, key, value) {
  await useTool(page, 'words');
  const inp = page.locator(`.fields input[data-key="${key}"], .fields textarea[data-key="${key}"]`).first();
  await inp.fill(value);
  await pause(page, 250);
}
export async function firstWordKey(page) {
  await useTool(page, 'words');
  return page.locator('.fields input[data-key], .fields textarea[data-key]').first().getAttribute('data-key');
}
/** Look tool > Filter, by name (English) or index. Templates with a Layout|Filter switch: Filter is the second chip. */
export async function pickFilter(page, name) {
  await useTool(page, 'look');
  if (!(await page.locator('.a-sheet .filters .filter:visible').first().isVisible().catch(() => false))) {
    await page.locator('.a-sheet [role=tab]:visible').nth(1).click();
    await pause(page, 350);
  }
  const l = typeof name === 'number' ? page.locator('.a-sheet .filters .filter:visible').nth(name) : page.locator('.a-sheet .filters .filter:visible', { hasText: name }).first();
  await l.click();
  await pause(page, 300);
}
/** Look tool > Layout (first chip of the switch), i-th layout. */
export async function pickLayout(page, i) {
  await useTool(page, 'look');
  if (!(await page.locator('.a-sheet .layouts .layout:visible').first().isVisible().catch(() => false))) {
    await page.locator('.a-sheet [role=tab]:visible').nth(0).click();
    await pause(page, 350);
  }
  await page.locator('.a-sheet .layouts .layout:visible').nth(i).click();
  await pause(page, 400);
}
/** Selects the n-th placed photo in the Photos tool and sets its crop preset. */
export async function setCrop(page, n, label) {
  await useTool(page, 'photos');
  await page.locator('.a-sheet .h-thumb:not(.spare):visible, .a-sheet .pg-btn:visible').nth(n).click();
  await pause(page, 350);
  await page.locator('.a-sheet .crop-seg button', { hasText: new RegExp('^' + label + '$') }).first().click();
  await pause(page, 350);
}

/** n photos starting at `from`, wrapping round the 52 sample jpgs. */
export const pick = (n, from = 0) => Array.from({ length: n }, (_, i) => photos[(from + i) % photos.length]);
export async function addPhotosFrom(page, n, from = 0) {
  await page.locator('input[type=file][multiple]').first().setInputFiles(pick(n, from));
  await page.waitForFunction(() => !document.querySelector('.h-thumb.loading, .pg-btn.loading'), null, { timeout: 20000 }).catch(() => undefined);
  await pause(page, 700 + n * 150);
}

/** Back arrow; waits for Home. */
export async function backToHome(page) {
  await page.locator('.v2-top .v2-back').click();
  await page.waitForSelector('.grid .card', { timeout: 8000 });
  await pause(page, 500);
}
/** Visible toasts (plain toast and undo toast). */
export const toasts = (page) =>
  page.evaluate(() => [...document.querySelectorAll('div[role=status]')].filter((e) => (e.classList.contains('undo-toast') ? e.classList.contains('show') : e.style.position === 'fixed' && e.style.opacity === '1')).map((e) => e.textContent.trim()));
export async function waitToast(page, re, ms = 4000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if ((await toasts(page)).some((x) => re.test(x))) return true;
    await pause(page, 100);
  }
  return false;
}
export const cards = (page) => page.locator('.dr .dc').count();
/** Opens the n-th draft card from Home's row and waits for the editor. */
export async function openDraftCard(page, n = 0) {
  await (typeof n === 'string' ? draftOpenBtn(page, n) : page.locator('.dr .dc:not(.broken) .dc-open').nth(n)).click();
  await page.waitForSelector('.editor.v2 .v2-prev', { timeout: 20000 });
  await pause(page, 1500);
}
export const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const draftOpenBtn = (page, name) => page.locator('.dr .dc:not(.broken)', { has: page.locator('.n', { hasText: new RegExp('^' + esc(name) + '$') }) }).locator('.dc-open').first();

/** Film grain is drawn from Math.random once per page load, so two page loads never match byte for byte. A fixed seed makes them comparable. */
export const seedRandom = () => {
  let a = 0x9e3779b9;
  Math.random = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
