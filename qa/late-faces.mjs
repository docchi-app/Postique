#!/usr/bin/env node
/*
 * A face finder that answers late, held back by this script: what a save gives when the answer lands in the middle of it, and whether a draft closed
 * before the answer is looked at again. Against a built site:  URL=http://localhost:4173 node qa/late-faces.mjs [case,case] [template name]
 *   mid    the answers land after slide AFTER (1) of a save: every slide of that save must equal the next save (what the editor shows at the end)
 *   video  the same, while the swipe video is being drawn (its slides were made first, in the same save)
 *   soon   the answers land just after Save was pressed: the save must use them
 *   never  no answer: the save still ends, soon;   error: the finder cannot be loaded: the same
 *   closed the draft is closed before the answer: asked once more when it is opened;  gone: the same after a finder that failed
 *   noface answered "no face" after the draft was last written, then closed: not asked again;  faces: the same, and the faces are kept
 *   pan    a photo the person has placed stays where it is when the answer comes after reopening
 */
import { launch, readDb } from './drafts-lib.mjs';
import { anyway } from './anyway.mjs';
const app = process.env.URL || 'http://localhost:4173';
const want = (process.argv[2] || 'mid,video,soon,never,error,closed,gone,noface,faces,pan').split(',');
const name = process.argv[3] || 'Long view';
const dir = new URL('./design-engine/faces/', import.meta.url).pathname;
const files = ['couple-standing', 'tailor', 'saree-garden', 'young-man', 'thumbs-up', 'friend-road', 'bride-groom', 'at-the-tub'].map((f) => dir + f + '.jpg');
let bad = 0;
const line = (ok, s) => (ok || bad++, console.log(`${ok ? 'ok  ' : 'FAIL'} ${s}`));

/** The finder, answered by `late.give(faces)`; and a small picture of every big canvas that is turned into a file. */
const held = () => {
  const Real = window.Worker;
  const late = (window.late = { asked: 0, wait: [], shots: [], after: null, frames: 0 });
  late.give = (faces, error) => late.wait.splice(0).forEach((f) => f(faces, error));
  window.Worker = function (url, o) {
    if (!String(url).includes('face-worker')) return new Real(url, o);
    const w = {
      postMessage(m) {
        late.asked++;
        const answer = (faces, error) => setTimeout(() => w.onmessage({ data: { id: m.id, faces, error } }));
        if (late.now) answer(...late.now);
        else late.wait.push(answer);
      },
    };
    if (late.broken) setTimeout(() => w.onerror({ message: 'blocked' }), 50);
    return w;
  };
  const real = HTMLCanvasElement.prototype.toBlob;
  HTMLCanvasElement.prototype.toBlob = function (...a) {
    if (this.width >= 2160) {
      const c = new OffscreenCanvas(72, 90).getContext('2d');
      c.imageSmoothingQuality = 'high';
      c.drawImage(this, 0, 0, 72, 90);
      late.shots.push([...c.getImageData(0, 0, 72, 90).data]);
      if (late.shots.length === late.after) late.give(late.faces);
    }
    return real.apply(this, a);
  };
  const enc = window.VideoEncoder?.prototype;
  if (enc) {
    const encode = enc.encode;
    enc.encode = function (...a) {
      if (++late.frames === late.frame) late.give(late.faces);
      return encode.apply(this, a);
    };
  }
};
/** Near the top edge and to one side: moves the crop of an upright photo a lot. */
const FACE = [{ x: 0.02, y: 0.01, w: 0.24, h: 0.16, score: 0.95 }];
const diff = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / a.length;
const unlike = (a, b) => (a.length !== b.length ? ['count'] : a.flatMap((x, i) => (diff(x, b[i]) > 1.5 ? [i + 1] : [])));

async function editor(page) {
  await page.goto(app);
  await page.locator('.grid .card', { has: page.getByText(name, { exact: true }) }).first().click();
  await page.locator('.v2 .preview-canvas canvas').first().waitFor();
  await page.locator('input[type=file][multiple]').first().setInputFiles(files);
}
const asked = (page) => page.evaluate(() => window.late.asked);
/** Until the finder has been given photos and no more are coming. */
async function quiet(page, least = 1) {
  await page.waitForFunction((k) => window.late.asked >= k, least, { timeout: 15000 }).catch(() => undefined);
  for (let n = -1; n !== (n = await asked(page)); ) await page.waitForTimeout(1700);
  return asked(page);
}
/** Preview, Save, make; gives the slides and how long it took from the tap. */
async function save(page, video = false, tapped = () => {}) {
  await page.evaluate(() => (window.late.shots = []));
  await page.locator('.v2-top .v2-preview').click();
  await page.locator('.pv-actions .primary').click();
  await anyway(page);
  // The sheet makes the pictures by itself; the swipe video is "Make a video too" on the result.
  const t = Date.now();
  await tapped();
  await page.waitForSelector('.sheet-body .result', { timeout: 100000 });
  await page.locator('.sheet .done').waitFor({ timeout: 100000 });
  if (video && (await page.locator('.sheet .video-too').count())) {
    await page.locator('.sheet .video-too').click();
    await page.waitForSelector('.sheet-body .result video', { timeout: 100000 });
    await page.locator('.sheet .done').waitFor({ timeout: 100000 });
  }
  const ms = Date.now() - t;
  const shots = await page.evaluate(() => window.late.shots);
  for (const x of ['.sheet > * .ghost', '.pv .v2-back']) {
    const b = page.locator(x).first();
    if (await b.isVisible()) await b.click();
    await b.waitFor({ state: 'hidden' });
  }
  return { shots, ms };
}
const back = async (page) => {
  await page.locator('.v2-top .v2-back').first().click();
  await page.waitForSelector('.dr .dc .dc-open');
  await page.waitForTimeout(600);
};
const reopen = async (page) => {
  await page.locator('.dr .dc .dc-open').first().click();
  await page.locator('.v2 .preview-canvas canvas').first().waitFor();
};
const infos = async (page) => {
  const db = await readDb(page);
  return JSON.parse(db.drafts[0].json).raw.filter(Boolean).map((r) => r.info ?? {});
};
const states = (list) => [...new Set(list.map((i) => `${i.refine}/${i.kind}`))].join(' ');

const seen = {};
const cases = {
  async mid(page) {
    await editor(page);
    const n = await quiet(page);
    await page.evaluate((f) => Object.assign(window.late, { after: f[1], faces: f[0] }), [FACE, Number(process.env.AFTER || 1)]);
    const one = await save(page);
    await page.waitForTimeout(800);
    const two = await save(page);
    seen.without = one.shots;
    const u = unlike(one.shots, two.shots);
    line(one.shots.length > 1 && !u.length, `mid: ${n} photos asked about, ${one.shots.length} slides, ${one.ms} ms; slides unlike what the editor shows at the end: ${u.join(' ') || 'none'}`);
  },
  async video(page) {
    await editor(page);
    await quiet(page);
    await page.evaluate((f) => Object.assign(window.late, { frame: 20, faces: f }), FACE);
    const one = await save(page, true);
    const f = await page.evaluate(() => window.late.frames);
    await page.waitForTimeout(800);
    const two = await save(page);
    const u = unlike(one.shots, two.shots);
    line(f > 20 && !u.length, `video: ${f} frames, ${one.ms} ms; slides unlike what the editor shows at the end: ${u.join(' ') || 'none'}`);
  },
  async soon(page) {
    await editor(page);
    await quiet(page);
    const one = await save(page, false, () => page.evaluate((f) => void setTimeout(() => window.late.give(f), 600), FACE));
    await page.waitForTimeout(800);
    const two = await save(page);
    const u = unlike(one.shots, two.shots);
    seen.with = one.shots;
    line(!u.length, `soon: ${one.ms} ms; slides unlike what the editor shows at the end: ${u.join(' ') || 'none'}`);
  },
  async never(page) {
    await editor(page);
    await quiet(page);
    const one = await save(page);
    const two = await save(page);
    line(one.shots.length > 1, `never: first save ${one.ms} ms, second ${two.ms} ms`);
  },
  async error(page) {
    await page.addInitScript(() => (window.late.broken = true));
    await editor(page);
    const one = await save(page);
    line(one.shots.length > 1, `error: save ${one.ms} ms`);
  },
  async closed(page) {
    await editor(page);
    const n = await quiet(page);
    await back(page);
    const kept = states(await infos(page));
    await reopen(page);
    const again = (await quiet(page, n + 1)) - n;
    line(again === n, `closed: asked about ${n}, kept as ${kept}, asked again after reopening: ${again}`);
    await page.evaluate(() => window.late.give([]));
    await page.waitForTimeout(1500);
    await back(page);
    const now = await asked(page);
    await reopen(page);
    line((await quiet(page, now + 1)) === now, `closed: then "no face", opened a third time: ${(await asked(page)) - now} asked`);
  },
  async gone(page) {
    await editor(page);
    const n = await quiet(page);
    await page.evaluate(() => window.late.give(undefined, 'failed'));
    await page.waitForTimeout(500);
    line((await quiet(page, n + 1)) === n, 'gone: a failed photo is not asked about again while the editor is open');
    await back(page);
    await reopen(page);
    const again = (await quiet(page, n + 1)) - n;
    line(again === n, `gone: asked about ${n}, all failed, asked again after reopening: ${again}`);
  },
  async noface(page) {
    await editor(page);
    const n = await quiet(page);
    await page.waitForTimeout(1500);
    await page.evaluate(() => window.late.give([]));
    await page.waitForTimeout(1200);
    await back(page);
    const kept = states(await infos(page));
    await reopen(page);
    const again = (await quiet(page, n + 1)) - n;
    line(!again && !/queued/.test(kept), `noface: kept as ${kept}, asked again after reopening: ${again}`);
  },
  async faces(page) {
    await editor(page);
    const n = await quiet(page);
    await page.waitForTimeout(1500);
    await page.evaluate((f) => window.late.give(f), FACE);
    await page.waitForTimeout(1200);
    const one = await save(page);
    await back(page);
    const kept = states(await infos(page));
    await reopen(page);
    const again = (await quiet(page, n + 1)) - n;
    const two = await save(page);
    const u = unlike(one.shots, two.shots);
    line(!again && !u.length, `faces: kept as ${kept}, asked again ${again}, slides changed by closing and reopening: ${u.join(' ') || 'none'}`);
  },
  async pan(page) {
    await editor(page);
    const n = await quiet(page);
    await back(page);
    // The person's own place for every photo, written into the draft as a drag would leave it.
    await page.evaluate(() => new Promise((res, rej) => {
      const o = indexedDB.open('postique-drafts');
      o.onsuccess = () => {
        const t = o.result.transaction('drafts', 'readwrite'), s = t.objectStore('drafts'), q = s.getAll();
        q.onsuccess = () => { const r = q.result[0], j = JSON.parse(r.json); j.pan = j.raw.map((x) => x && { z: 1.3, u: 0.55, v: 0.6 }); s.put({ ...r, json: JSON.stringify(j) }); };
        t.oncomplete = () => (o.result.close(), res());
        t.onerror = rej;
      };
    }));
    await reopen(page);
    await quiet(page, n + 1);
    // `never` answered so far; the first save is made without faces, the second with them if they were taken.
    const shot = () => page.evaluate(() => { const c = document.querySelector('.v2 .preview-canvas canvas'), g = new OffscreenCanvas(72, 90).getContext('2d'); g.drawImage(c, 0, 0, 72, 90); return [...g.getImageData(0, 0, 72, 90).data]; });
    const a = await shot();
    await page.evaluate((f) => window.late.give(f), FACE);
    await page.waitForTimeout(1500);
    const d = diff(a, await shot());
    line(d < 0.5, `pan: asked again ${(await asked(page)) - n}, the picture moved by ${d.toFixed(2)} of 255 when the faces came`);
  },
};
// Three at a time: a save is timed, so more would blur the numbers.
const queue = want.slice();
await Promise.all([1, 2, 3].map(async () => {
  for (let c = queue.shift(); c; c = queue.shift()) {
    const l = await launch({ init: held });
    try {
      await cases[c](l.page);
      line(!l.errors.filter((e) => !/Transition was skipped/.test(e)).length, `${c}: no page errors ${l.errors.slice(0, 2).join(' | ').slice(0, 200)}`);
    } catch (e) {
      line(false, `${c} did not finish: ${String(e).split('\n').slice(0, 2).join(' ').slice(0, 200)}`);
    }
    await l.close();
  }
}));
if (seen.with && seen.without) line(unlike(seen.with, seen.without).length > 0, `the faces make a difference: slides ${unlike(seen.with, seen.without).join(' ')}`);
console.log(bad ? `${bad} failed` : 'all passed');
process.exit(bad ? 1 : 0);
