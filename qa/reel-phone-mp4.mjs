// The real Save of Product reel (5 products): the MP4's length against the preview's, with a song and with Motion none. OUT=dir keeps files and frames.
import './shell-on.mjs';
import { execFileSync } from 'node:child_process';
import { chromium, open, wait, openProductReel, look, addSong, tool, SCRATCH } from './reel-phone-lib.mjs';
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
let bad = 0;
for (const [tag, motion, song] of (process.env.ONLY === 'x' ? [['nosong', null, false], ['none-song', 3, true]] : [['song', null, true], ['none', 3, true]])) {
  const { page } = await open(b, {});
  await openProductReel(page);
  if (song) await addSong(page);
  if (motion !== null) await look(page, 4, motion);
  await wait(page, 1500);
  const secs = Number(await page.locator('[data-secs]').first().getAttribute('data-secs'));
  await page.locator('.v2-preview').click();
  await wait(page, 2000);
  if (await page.locator('.shd-later').count()) await page.locator('.shd-later').click();
  await wait(page, 600);
  const dl = page.waitForEvent('download', { timeout: 40000 });
  await page.locator('button:visible', { hasText: 'To phone' }).first().click();
  const file = `${SCRATCH}/reel-${tag}.mp4`;
  await (await dl.catch(async (e) => { console.log('screen:', (await page.evaluate(() => [...document.querySelectorAll('[role=dialog], .shd')].map((x) => x.innerText).join(' '))).replace(/\n/g, ' ').slice(0, 250)); throw e; })).saveAs(file);
  const dur = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString());
  const cuts = execFileSync('sh', ['-c', `ffmpeg -i "$0" -vf "select='gt(scene,0.08)',showinfo" -an -f null - 2>&1 | grep -o 'pts_time:[0-9.]*' | cut -d: -f2 | tr '\\n' ' '`, file]).toString();
  [0.08, 0.27, 0.46, 0.65, 0.92].forEach((f, i) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(dur * f), '-i', file, '-frames:v', '1', '-vf', 'scale=270:-1', `${SCRATCH}/mp4-${tag}-${i}.png`]));
  const ok = Math.abs(dur - secs) < 0.15;
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${tag}: preview ${secs.toFixed(2)} s, file ${dur.toFixed(2)} s; picture changes at ${cuts}`);
}
await b.close();
process.exit(bad);
