import { launch, url } from './open.mjs';
const b = await launch();
const p = await b.newPage();
await p.goto(url + '/qa/b1/render.html');
await p.waitForFunction(() => window.crReady);
await p.evaluate(() => window.crRender({ tpl: 'cr-newin', kit: 'k1', fmt: 'feed45', photo: '/_b1/photos/k1-cake2.jpg' }));
const r = await p.evaluate(async () => {
  const fs = await import('/src/templates/creator/fitspecs.ts');
  const c = document.createElement('canvas').getContext('2d');
  const spec = fs.fitSpec('cr-newin', 'name', { fmt: 'feed45', look: {}, hi: false, text: 'Dark Chocolate Truffle Cake' });
  const f = fs.fitWord(c, 'Dark Chocolate Truffle Cake', spec);
  c.font = spec.opts.font(128);
  return { size: f.res.size, state: f.res.state, lines: f.res.lines, w: c.measureText('Dark Chocolate').width, font: c.font };
});
console.log(r);
await b.close();
