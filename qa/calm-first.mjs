#!/usr/bin/env node
/*
 * One photo opens the calm design (D-132, features/save-and-first.md B): Home, "Start with your photos", one photo.
 * URL=<dev server> node qa/calm-first.mjs    W=360|412 (both without it); SHOTS=1 writes three pictures to qa/shots/calm-first/ instead.
 */
import fs from 'node:fs';
import path from 'node:path';
import { launch, makeChecker, photoDir, readDb, URL_ } from './drafts-lib.mjs';
import { finderFiles } from './design-engine/page.mjs';

const ORDER = ['d-right-here', 'd-look-again', 'd-round-again', 'd-round-again-b'];
const sample = (name) => path.join(photoDir, fs.readdirSync(photoDir).find((f) => f.startsWith(`${name}.`) && f.endsWith('.jpg')));
const { st, check } = makeChecker();

/** A fresh browser with one photo started from Home, up to the editor. */
async function start(photo, w, h, dpr) {
  const run = await launch({ w, h, dpr });
  await finderFiles(run.page);
  await run.page.goto(URL_);
  await run.page.waitForSelector('.grid .card');
  await run.page.setInputFiles('input[data-start-photos]', [photo]);
  await run.page.waitForSelector('.editor.v2 .a-sheet');
  return run;
}
/** The design of the only draft. */
const design = async (page) => (await readDb(page)).drafts?.[0]?.tplId;

if (process.env.SHOTS) {
  fs.mkdirSync('qa/shots/calm-first', { recursive: true });
  for (const name of ['call-her-laugh', 'saree-walk', 'selfie-best']) {
    const { page, errors, close } = await start(sample(name), 390, 844, 2);
    await page.waitForTimeout(4000);
    await page.screenshot({ path: `qa/shots/calm-first/${name}.jpg`, type: 'jpeg', quality: 82 });
    check(`${name}: picture of ${await design(page)}`, (await design(page)) === ORDER[0] && !errors.length, errors.join(' | '));
    await close();
  }
} else {
  for (const [w, h] of [[360, 640], [412, 915]].filter(([w]) => !process.env.W || +process.env.W === w)) {
    const { page, errors, close } = await start(sample('call-her-laugh'), w, h, 2);
    const t = (name, ok, extra) => check(`${w}: ${name}`, ok, extra);
    // Every design the draft has from the moment the editor is up until the face finder's 3 seconds are long past.
    const seen = [];
    for (const t0 = Date.now(); Date.now() - t0 < 6000; ) {
      const id = await design(page);
      if (id && id !== seen.at(-1)) seen.push(id);
      await page.waitForTimeout(150);
    }
    t('the first design is Right here', seen[0] === ORDER[0], seen[0]);
    t('it does not switch after opening', seen.length === 1, seen.join(' > '));
    const got = [];
    for (let k = 1; k <= ORDER.length; k++) {
      const was = await design(page);
      await page.getByRole('button', { name: /Another design/ }).first().click();
      for (const t0 = Date.now(); Date.now() - t0 < 8000 && (await design(page)) === was; ) await page.waitForTimeout(150);
      await page.waitForTimeout(600);
      got.push(await design(page));
    }
    t('"Another design" gives the other three in order, then Right here again', got.join() === [...ORDER.slice(1), ORDER[0]].join(), got.join(' > '));
    t('no errors', !errors.length, errors.join(' | '));
    await close();
  }
}
console.log(`${st.n - st.bad} of ${st.n}`);
process.exitCode = st.bad ? 1 : 0;
