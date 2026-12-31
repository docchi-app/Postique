// Job 2b. Pictures, photos and fonts that are late or never come. URL=<built site> node qa/smooth-review/photos.mjs [filter]
import { phone, cardsState, say } from './lib.mjs';
const only = process.argv[2] || '', OUT = process.env.OUT;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const late = (glob, ms) => (p) => p.route(glob, async (r) => { await wait(ms); r.continue().catch(() => {}); });
const never = (glob) => (p) => p.route(glob, (r) => r.abort());
const T = '**/samples/thumb/**', P = /\/assets\/.*\.webp$/, F = /fonts\.(googleapis|gstatic)\.com|\/fonts\//;
const one = (glob) => { let id; return (p) => p.route(glob, (r) => { const u = r.request().url(); id ??= u; return u === id ? r.abort() : r.continue(); }); };
const CASES = {
  'pictures never': [never(P)],
  'pictures 6 s late': [late(P, 6000)],
  'pictures hang': [(p) => p.route(P, () => {})],
  'photos 6 s late': [late(T, 6000)],
  'photos never': [never(T)],
  'ONE photo never': [one(T)],
  'photos never, then back online': [async (p, ctx) => { let off = true; await p.route(T, (r) => (off ? r.abort() : r.continue())); setTimeout(async () => { off = false; await p.evaluate(() => dispatchEvent(new Event('online'))).catch(() => {}); }, 7000); }],
  'fonts 6 s late': [late(F, 6000)],
  'fonts never': [never(F)],
  'pictures and photos never': [async (p) => { await never(P)(p); await never(T)(p); }],
};
const run = async (name) => {
  const { b, p, errs } = await phone({ url: process.env.URL, route: CASES[name][0] });
  const blank = () => p.evaluate(() => [...document.querySelectorAll('.card')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.top < innerHeight - 40 && r.bottom > 40; }).filter((e) => { const i = e.querySelector('img.poster'), c = e.querySelector('canvas:not(.ghost)'); return !(i && i.complete && i.naturalWidth) && !(e.querySelector('.live.ready') && !c.hasAttribute('data-blank')); }).length);
  const t = []; for (let i = 0; i < 9; i++) { t.push(await blank()); await p.waitForTimeout(1000); }
  const s = await cardsState(p, 5000);
  if (OUT) await p.screenshot({ path: `${OUT}/photos-${name.replace(/\W+/g, '-')}.png` });
  console.log(name, '| empty cards each second', t.join(' '), '|', say(s), errs[0] || ''); await b.close();
};
const names = Object.keys(CASES).filter((n) => n.includes(only));
const PAR = +process.env.PAR || 2;
for (let i = 0; i < names.length; i += PAR) await Promise.all(names.slice(i, i + PAR).map(run));
