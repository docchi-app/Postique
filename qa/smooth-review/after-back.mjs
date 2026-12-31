// After the template page and Back every self-sliding card must move again at once. node qa/smooth-review/after-back.mjs <port> <template id> <ms the page stays open>
import { phone, cardsState } from './lib.mjs';
const [,, port, id, open] = process.argv;
const { b, p, errs } = await phone({ url: `http://localhost:${port}/` });
await p.waitForTimeout(3000);
const st=async(l,ms=6000)=>console.log(port,open,l,(await cardsState(p,ms)).map(x=>`${x.id}:${x.taken?'':'NT '}${x.frames}`).join(' '));
await st('before',5000);
const c = p.locator(`[data-tid="${id}"]`).first();
await c.tap(); await p.waitForTimeout(+open); await p.goBack(); await p.waitForTimeout(500);
await st('0-6 s'); await st('6-12 s'); await st('12-18 s'); await st('18-24 s'); 
await p.evaluate(()=>scrollTo(0,60)); await st('after a small scroll');
await p.evaluate(()=>scrollTo(0,2500)); await p.waitForTimeout(1500); await p.evaluate(()=>scrollTo(0,0)); await st('away and back');
console.log(errs[0]||'');
await b.close();
