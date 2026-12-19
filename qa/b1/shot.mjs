// node qa/b1/shot.mjs <outdir> '<json job>' ...   renders each job (see render.ts) to PNG(s)
import fs from 'node:fs';
import { launch, url } from './open.mjs';
const [, , out, ...jobs] = process.argv;
fs.mkdirSync(out, { recursive: true });
const b = await launch();
const p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log(m.type(), m.text().slice(0, 200)); });
await p.goto(url + '/qa/b1/render.html');
await p.waitForFunction(() => window.crReady);
for (const js of jobs) {
  const j = JSON.parse(js);
  const name = j.name || `${j.tpl}-${j.kit}`;
  const imgs = await p.evaluate((j) => window.crRender(j), j);
  imgs.forEach((d, i) => fs.writeFileSync(`${out}/${name}${imgs.length > 1 ? '-s' + (i + 1) : ''}.png`, Buffer.from(d.split(',')[1], 'base64')));
  console.log('ok', name, imgs.length);
}
await b.close();
