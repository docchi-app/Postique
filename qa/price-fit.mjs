import { openPage } from './creator-lib.mjs';
/* Two columns: an extreme price must not run over the page number. Needs a vite dev server (URL). */
const { browser, page } = await openPage();
await page.goto(process.env.URL || 'http://127.0.0.1:5173'); await page.waitForSelector('.grid .card');
const px = (price) => page.evaluate(async (price) => {
  const { buildCreatorDraft } = await import('/src/creator/draft.ts');
  const { renderDraft } = await import('/src/creator/share/render.ts');
  const c = document.createElement('canvas'); c.width = 900; c.height = 1200; const g = c.getContext('2d'); g.fillStyle = '#789'; g.fillRect(0, 0, 900, 1200);
  const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg'));
  let d = await buildCreatorDraft({ job: 'cr-ba', fmt: 'feed45', photos: [0, 1, 2, 3].map(() => ({ blob, ow: 900, oh: 1200 })) });
  const { setPerFrame } = await import('/src/creator/panels/model.ts'); d = setPerFrame(d, 2);
  d.creator.layout = { 2: 'columns' };
  d.text = { ...d.text, 'b1.name': 'Living room', 'b1.price': price, 'b2.name': 'Kitchen', 'b2.price': price };
  const out = await renderDraft(d, 'feed45');
  const s = document.createElement('canvas'); s.width = 130; s.height = 50;
  const x = s.getContext('2d');
  x.drawImage(await createImageBitmap(out[0].blob), 1760, 2470, 260, 100, 0, 0, 130, 50); // the page number, in the 4K file
  return s.toDataURL();
}, price);
const ok = (await px('₹99')) === (await px('₹12,34,56,789 onwards'));
await browser.close();
console.log((ok ? 'ok  ' : 'FAIL') + ' page number untouched by a long price');
process.exit(ok ? 0 : 1);
