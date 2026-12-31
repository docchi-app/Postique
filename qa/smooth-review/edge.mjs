// Cards whose top edge touches the bottom of the screen exactly when the line reaches them. URL=<built site> node qa/smooth-review/edge.mjs
import { phone, cardsState, say } from './lib.mjs';
const { b, p } = await phone({ url: process.env.URL, h: 900 });
await p.waitForTimeout(3000);
// A place where a card's top is a whole pixel is needed for "touching": scan the cards further down.
const r = await p.evaluate(async () => {
  const out = [];
  for (const e of [...document.querySelectorAll('.grid .card')].slice(10, 26)) {
    const c = e.querySelector('canvas'); if (!c.hasAttribute('data-blank')) continue;
    scrollTo(0, scrollY + c.getBoundingClientRect().top - innerHeight); await new Promise((r) => setTimeout(r, 1500));
    const top = c.getBoundingClientRect().top - innerHeight;
    scrollBy(0, 400); await new Promise((r) => setTimeout(r, 2500));
    out.push([e.dataset.tid, +top.toFixed(3), c.hasAttribute('data-blank') ? 'STUCK' : 'taken']);
  }
  return out;
});
console.log(r.map((x) => x.join(' ')).join('\n')); await b.close();
