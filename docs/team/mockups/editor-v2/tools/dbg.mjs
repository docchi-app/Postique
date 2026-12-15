import { launch } from './lib.mjs';
const { browser, page } = await launch({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
page.on('console', (m) => console.log('C', m.type(), m.text().slice(0, 200)));
await page.goto('http://127.0.0.1:4173/#mock=1&dir=a&tpl=dump');
await page.waitForTimeout(3000);
console.log(await page.evaluate(() => document.body.innerText.slice(0, 200)));
await page.screenshot({ path: '/tmp/claude-0/s/932875319922/scratchpad/shots/dbg.png' });
await browser.close();
