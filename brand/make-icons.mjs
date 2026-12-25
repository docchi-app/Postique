// Draws every icon file from the shapes in src/brand/mark.ts (copied from the approved mockup). Dev only, not part of the app build.
//   node brand/make-icons.mjs          needs Playwright with Chromium (preinstalled in the build sessions) and Node 22.18+
// Writes: Android launcher PNGs and vectors, notification icon, launch mark, web icons, favicon.svg, the Play Store PNG.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { BONE, BURSTS, FIT, FIT_TRANSFORM, INK0, MID, P_PATH, P_SMALL_PATH, SIG, burstRect } from '../src/brand/mark.ts';

const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const RES = 'android/app/src/main/res';
const out = (file, data) => {
  mkdirSync(ROOT + file.slice(0, file.lastIndexOf('/')), { recursive: true });
  writeFileSync(ROOT + file, data);
};

const flash = (fill) =>
  BURSTS.map((q) => {
    const r = burstRect(q);
    return `<rect x="${r.x}" y="${r.y}" width="${r.width}" height="${r.height}" transform="${r.transform}" fill="${fill}"/>`;
  }).join('');
const full = `<g transform="${FIT_TRANSFORM}"><path fill="${BONE}" fill-rule="evenodd" d="${P_PATH}"/>${flash(SIG)}</g>`;
const small = `<path fill="${BONE}" fill-rule="evenodd" d="${P_SMALL_PATH}"/>`;
const ink = `<rect width="1024" height="1024" fill="${INK0}"/>`;
const svg = (body, size) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="${size}" height="${size}">${body}</svg>`;

// ---- Android vector drawables. A burst is a turned rectangle: its four corners are worked out here, so no <group rotation> is needed.
const f = (n) => String(Math.round(n * 100) / 100);
const burstPath = (q) => {
  const t = (q.a * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
  const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => {
    const x = (i * q.w) / 2, y = (j * q.h) / 2;
    return `${f(q.x + x * c - y * s)},${f(q.y + x * s + y * c)}`;
  });
  return `M${pts.join(' L')} Z`;
};
const vPath = (d, color, evenOdd) =>
  `        <path android:fillColor="${color}"${evenOdd ? ' android:fillType="evenOdd"' : ''}\n            android:pathData="${d}" />\n`;
/** The full mark as a vector: `view` units wide, the P's own point MID in the middle, scaled by `scale`. */
const vector = (note, dp, view, scale, bone, lime) =>
  `<?xml version="1.0" encoding="utf-8"?>\n<!-- ${note}\n     Made by brand/make-icons.mjs: do not edit by hand. -->\n` +
  `<vector xmlns:android="http://schemas.android.com/apk/res/android"\n    android:width="${dp}dp"\n    android:height="${dp}dp"\n` +
  `    android:viewportWidth="${view}"\n    android:viewportHeight="${view}">\n` +
  `    <group android:scaleX="${scale}" android:scaleY="${scale}" android:translateX="${f(view / 2 - MID[0] * scale)}" android:translateY="${f(view / 2 - MID[1] * scale)}">\n` +
  vPath(P_PATH, bone, true) +
  vPath(BURSTS.map(burstPath).join(' '), lime) +
  `    </group>\n</vector>\n`;

out(`${RES}/drawable/ic_launch_mark.xml`, vector('Launch frame: the mark at 288 dp, so 135 dp tall on screen and inside the 192 dp circle of Android 12.', 288, 1024, FIT, BONE, SIG));
out(`${RES}/drawable/ic_launcher_monochrome.xml`, vector('Themed icon (Android 13+): the mark in one colour.', 108, 1024, FIT, '#FFFFFFFF', '#FFFFFFFF'));
// The mockup draws the notification icon unfitted, in a 620 box around the middle.
out(`${RES}/drawable/ic_stat_postique.xml`, vector('Status-bar icon of the notifications: the mark in one colour. Android tints it with the lime set in NotifyCore.', 24, 620, 1, '#FFFFFFFF', '#FFFFFFFF'));

out('public/favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">${ink}${small}</svg>\n`);

const browser = await chromium.launch();
const page = await browser.newPage();
/** One PNG: `body` on the 1024 box, cut to `shape` (transparent outside it). */
async function png(file, size, body, shape = 'full') {
  const cut = shape === 'round' ? '<circle cx="512" cy="512" r="512"/>' : '<rect width="1024" height="1024" rx="163.84"/>';
  const inner = shape === 'full' ? body : `<clipPath id="c">${cut}</clipPath><g clip-path="url(#c)">${body}</g>`;
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block}</style>${svg(inner, size)}`);
  out(file, await page.screenshot({ omitBackground: true }));
}
for (const [density, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) {
  const dir = `${RES}/mipmap-${density}`;
  // Before Android 8 the launcher shows these as they are: the mockup's rounded square and circle.
  await png(`${dir}/ic_launcher.png`, 48 * k, ink + full, 'square');
  await png(`${dir}/ic_launcher_round.png`, 48 * k, ink + full, 'round');
  // The adaptive foreground: the whole 1024 box is 108 dp, so the mark stays inside the 66 dp circle without rescaling.
  await png(`${dir}/ic_launcher_foreground.png`, 108 * k, full);
}
await png('public/icons/icon-32.png', 32, ink + small);
await png('public/icons/apple-touch-icon.png', 180, ink + full);
await png('public/icons/icon-192.png', 192, ink + full);
await png('public/icons/icon-512.png', 512, ink + full);
// The mark's far corner is 288 of 1024 from the middle; a maskable icon's safe circle is 410: the same picture serves.
await png('public/icons/icon-maskable-512.png', 512, ink + full);
await png('brand/play-store-512.png', 512, ink + full);
await browser.close();
console.log('icons written');
