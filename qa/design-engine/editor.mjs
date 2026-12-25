#!/usr/bin/env node
/*
 * The examples in the real editor. Registered for this test only: the dev server puts each in place of the Home card w5-album,
 * so nothing is added to the app's own list. node qa/design-engine/editor.mjs [shots folder]
 */
import '../shell-on.mjs';
import { readdirSync, readFileSync, mkdirSync } from 'node:fs';
import { basename } from 'node:path';
import { FILES } from './files.mjs';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');

const root = fileURLToPath(new URL('../../', import.meta.url));
const shots = process.argv[2] ?? tmpdir() + '/design-editor';
mkdirSync(shots, { recursive: true });
const photo = (n) => root + 'public/samples/full/' + readdirSync(root + 'public/samples/full').filter((f) => /\.(jpe?g|webp)$/.test(f))[n];
let bad = 0;
const browser = await chromium.launch();

async function run(path) {
  const file = basename(path);
  const design = JSON.parse(readFileSync(path, 'utf8'));
  const single = design.slides.length === 1;
  const check = (what, ok, extra = '') => (ok || bad++, console.log(`${ok ? 'ok  ' : 'FAIL'} ${file}: ${what}${extra ? ' (' + extra + ')' : ''}`));
  const inject = `\nimport { compileLive } from '../engine/design/register';\nTEMPLATES[TEMPLATES.findIndex((t) => t.id === 'w5-album')] = compileLive([null, { id: 'broken', schema: 1, slides: [{}] }, ${JSON.stringify({ ...design, id: 'w5-album' })}])[0];\n`;
  const server = await createServer({ root, base: '/', logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, plugins: [{ name: 'test-design', enforce: 'pre', transform: (code, id) => (id.endsWith('/src/templates/index.ts') ? code + inject : null) }] });
  await server.listen();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  try {
    const page = await ctx.newPage();
    page.on('pageerror', (e) => check('no page error', false, e.message));
    await page.goto(server.resolvedUrls.local[0]);
    const card = () => page.locator('.grid .card', { has: page.locator('.card-name', { hasText: new RegExp('^' + design.name + '$') }) }).first();
    await card().click({ timeout: 90000 });
    const canvas = page.locator('.v2 .preview-canvas canvas').first();
    await canvas.waitFor();
    // Once it stands still: the last of twelve small prints is still landing after 1.8 s.
    const pic = async () => {
      await page.waitForTimeout(1800);
      let [last, still] = [await canvas.evaluate((c) => c.toDataURL()), 0];
      for (let i = 0; i < 20 && still < 3; i++) {
        await page.waitForTimeout(200);
        const next = await canvas.evaluate((c) => c.toDataURL());
        still = next === last ? still + 1 : 0;
        last = next;
      }
      return last;
    };
    const start = await pic();
    check('the app starts beside two broken designs, and the design opens', true);
    await page.screenshot({ path: `${shots}/${file}-open.png` });

    // An upright photo first: a 3:2 one fills the 3:2 cover of Six yards exactly, so no drag could move it.
    const many = page.locator('input[type=file][multiple]').first();
    await many.setInputFiles([2, 0, 1, 3, 4, 5].map(photo));
    const filled = await pic();
    check('photos go in', filled !== start);

    const count = () => page.locator('.v2 [aria-label^="Go to slide 1 of "]').first().getAttribute('aria-label').then((l) => Number(l.split(' of ')[1]));
    const n0 = await count();
    const add = page.locator('.a-row .pchip.add:not(.rm)');
    const rm = page.locator('.a-row .pchip.add.rm');
    if (!single) {
      await add.click();
      await page.waitForTimeout(600);
      const n1 = await count();
      await rm.click();
      await page.waitForTimeout(600);
      check('add and remove a slide', n1 === n0 + 1 && (await count()) === n0, `${n0} → ${n1} → ${await count()}`);
      const undo = page.getByRole('button', { name: /^Undo/ }).first();
      const before = await pic();
      const step = async (chip, what, n) => {
        await chip.click();
        await page.waitForTimeout(600);
        const changed = await count();
        await undo.click({ timeout: 4000 });
        const back = await pic();
        check(`undo after ${what}`, changed === n && (await count()) === n0 && back === before, `${n0} → ${changed} → ${await count()}`);
      };
      await step(add, 'an add', n0 + 1).catch((e) => check('undo after an add', false, e.message.split('\n')[0]));
      await step(rm, 'a remove', n0 - 1).catch((e) => check('undo after a remove', false, e.message.split('\n')[0]));
      const both = async () => {
        await add.click();
        await page.waitForTimeout(600);
        const more = await pic();
        await rm.click();
        await page.waitForTimeout(600);
        await undo.click({ timeout: 4000 });
        const one = (await pic()) === more && (await count()) === n0 + 1;
        await undo.click({ timeout: 4000 });
        check('add, remove, undo both', one && (await pic()) === before && (await count()) === n0, one ? '' : 'the first undo');
      };
      await both().catch((e) => check('add, remove, undo both', false, e.message.split('\n')[0]));
    } else check('a single post cannot add or remove', (await add.getAttribute('aria-disabled')) === 'true');

    // Drag the photo under a point of the live slide; does the picture change?
    // A cover held at its top (`fy: 0`) has room upwards only.
    const way = design.slides[0].parts.find((p) => p.kind === 'photo')?.fy === 0 ? -7 : 7;
    const drag = async (slide, fx, fy) => {
      await page.locator(`.v2 [aria-label="Go to slide ${slide} of ${await count()}"]`).first().click();
      const before = await pic();
      const b = await canvas.boundingBox();
      // Where no photo lies under that point, the middle of the first one drawn on the slide.
      const [px, py] = await page.evaluate(async ([fx, fy]) => {
        const { hitSlot, hit, studyRecs } = await import('/src/engine/luma.ts');
        const c = document.querySelector('.v2 .preview-canvas canvas');
        const [px, py] = [c.width * fx, c.height * fy];
        hitSlot(px, py);
        const r = hit.slot < 0 && studyRecs().find((r) => r.movable && r.e > 0 && r.e < c.width * 0.85);
        return r ? [r.e / c.width, r.f / c.height] : [fx, fy];
      }, [fx, fy]);
      const [x, y] = [b.x + b.width * px, b.y + b.height * py];
      const cdp = await ctx.newCDPSession(page);
      const touch = (type, dx = 0, dy = 0) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: x + dx, y: y + dy }] });
      // A tap picks the photo, then it is dragged.
      await touch('touchStart');
      await touch('touchEnd');
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${shots}/${file}-tap${slide}.png` });
      await touch('touchStart');
      await page.waitForTimeout(500);
      for (let i = 1; i <= 8; i++) await touch('touchMove', i * way, i * way);
      await touch('touchEnd');
      const after = await pic();
      await page.screenshot({ path: `${shots}/${file}-drag${slide}.png` });
      return before !== after;
    };
    // A touch on a word opens the words instead: where the title lies there, take a point low on the cover's photo.
    const onWord = design.slides[0].parts.some((p) => p.kind === 'word' && p.x <= 108 && p.x + p.w >= 108 && Math.abs(p.y - 135) < p.size * 2);
    check('drag a photo', await (onWord ? drag(1, 0.6, 0.65) : drag(1, 0.3, 0.3)));
    // Only where slide 3 has a blurred ground under that point.
    if (!single && design.slides[2].parts.some((p) => p.kind === 'photo' && p.frame === 'full' && (p.blur || p.same !== undefined))) check('drag on a blurred photo', await drag(3, 0.17, 0.3));

    if (!design.slides.some((x) => x.parts.some((p) => p.kind === 'word'))) {
      const tools = await page.locator('.v2-bar .v2-tool').allInnerTexts();
      check('no word in it: no Words and no Type tool', tools.length >= 2 && !tools.some((t) => /Words|Type/.test(t)), tools.join(', '));
    } else {
      await page.getByRole('button', { name: /^Words$/ }).or(page.getByRole('tab', { name: /^Words$/ })).first().click();
      await page.waitForTimeout(500);
      const input = page.locator('input:not([type=file]):not([type=range]), textarea').first();
      const word0 = await pic();
      await input.fill('एक नई शाम');
      await input.blur();
      const typed = await pic();
      await input.fill('चाँदनी रात में छत पर बैठे हम सब दोस्त पुराने गीत गाते रहे और सुबह तक बातें चलती रहीं');
      await input.blur();
      check('long Hindi is drawn', (await pic()) !== typed);
      await page.screenshot({ path: `${shots}/${file}-hindi.png` });
      await input.fill('एक नई शाम');
      await input.blur();
      await page.waitForTimeout(300);
      check('words edit', typed !== word0);
      const lang = await page.evaluate(async ([single]) => {
        const { setOf } = await import('/src/ui/seqEdit.ts');
        const field = { key: 'title' };
        const tpl = { seq: { head: single ? [] : [{ fields: [field] }], body: [{ fields: [field] }] } };
        return setOf({ tpl, seq: [{ id: 'b1', v: 0 }], text: { [single ? 'b1.title' : 'title']: 'शाम' } }, false);
      }, [single]);
      check('Hindi is noticed', lang === 'hindi', lang);
    }

    // Leave, come back after a reload, open the saved draft.
    await page.locator(`.v2 [aria-label="Go to slide 1 of ${await count()}"]`).first().click();
    const kept = await pic();
    await page.screenshot({ path: `${shots}/${file}-kept.png` });
    await page.getByRole('button', { name: 'Back', exact: true }).first().click();
    await page.waitForTimeout(1200);
    const save = page.getByRole('button', { name: /save/i }).first();
    if (await save.isVisible().catch(() => false)) await save.click();
    await page.waitForTimeout(1500);
    await page.reload();
    await card().waitFor({ state: 'attached', timeout: 90000 });
    await page.getByText('Just now').first().click();
    await canvas.waitFor();
    await page.waitForTimeout(1500);
    const again = await pic();
    // A draft keeps its own copy of each photo, so compare what is seen, not the bytes: the mean difference of small copies.
    const off = await page.evaluate(async ([a, b]) => {
      const px = async (u) => {
        const i = new Image();
        i.src = u;
        await i.decode();
        const g = Object.assign(document.createElement('canvas'), { width: 195, height: 210 }).getContext('2d');
        g.drawImage(i, 0, 0, 195, 210);
        return g.getImageData(0, 0, 195, 210).data;
      };
      const [x, y] = [await px(a), await px(b)];
      return x.reduce((s, v, i) => s + Math.abs(v - y[i]), 0) / x.length;
    }, [kept, again]);
    check('a draft saves and reopens the same', off < 2, off.toFixed(2));
    await page.screenshot({ path: `${shots}/${file}-reopened.png` });
  } finally {
    await ctx.close();
    await server.close();
  }
}
for (const f of FILES.filter((f) => f.includes(process.env.ONLY ?? ''))) await run(f).catch((e) => (bad++, console.log('FAIL', f, e.message.split('\n')[0])));
await browser.close();
process.exit(bad ? 1 : 0);
