/* The plain photos themselves, next to the samples they were cut from: node sources.mjs out.jpg design-id,... (top: sample, below: what the plain recipe leaves). */
import { writeFileSync } from 'node:fs';
const { openShow } = await import(new URL('../../../../qa/design-engine/page.mjs', import.meta.url).href);
const { page, close } = await openShow();
const u = await page.evaluate(async (ids) => {
  const SA = await import('/src/engine/samples.ts'), S = await import('/src/engine/seq.ts'), { TEMPLATES } = await import('/src/templates/index.ts');
  const c = document.createElement('canvas'), g = c.getContext('2d'); [c.width, c.height] = [1560, ids.length * 330]; g.fillStyle = '#888'; g.fillRect(0, 0, c.width, c.height);
  for (const [r, id] of ids.entries()) {
    const t = TEMPLATES.find((x) => x.id === id), list = S.samplesOf(t, S.defaultSeq(t.seq)).slice(0, 9); let x = 4;
    for (const [i, s] of list.entries()) {
      await SA.loadSample(s, 'full', true); const src = SA.sampleImg(s, 'full'), f = SA.SAMPLES[s].focus;
      const [w, h] = i % 2 ? [1200, 900] : [900, 1200], k = Math.max(w / src.w, h / src.h) * 1.04;
      const at = (room, q) => Math.max(0, Math.min(room, room * q + ((i % 3) - 1) * 40)), X = at(src.w * k - w, f.x) / k, Y = at(src.h * k - h, f.y) / k;
      g.drawImage(src.el, x, r * 330 + 14, (160 * src.w) / src.h, 160); g.drawImage(src.el, X, Y, w / k, h / k, x, r * 330 + 180, (140 * w) / h, 140);
      g.fillStyle = '#ff0'; g.fillText(`${i} ${s} ${src.w}x${src.h}`.slice(0, 32), x, r * 330 + 10); x += Math.max((160 * src.w) / src.h, (140 * w) / h) + 5;
    }
  }
  return c.toDataURL('image/jpeg', 0.88);
}, process.argv[3].split(','));
writeFileSync(process.argv[2], Buffer.from(u.split(',')[1], 'base64')); await close(); process.exit(0);
