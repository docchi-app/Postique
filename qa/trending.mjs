#!/usr/bin/env node
/*
 * Automatic trending, app side (docs/team/features/trending.md): AC1, AC2, AC6, AC7, AC8.
 * Against a built site whose src/usage/counter.json url is https://counter.test (a QA-only build; the requests are answered by this script):
 *   npm run build && npx vite preview --port 4173 &  then  node qa/trending.mjs [OUT_DIR for shots]
 * Chips: the ranking file is answered by page.route (good, broken, stale, missing). Sender: a real save from the editor.
 */
import fs from 'node:fs';
import path from 'node:path';
import { addPhotos, home, launch, makeChecker, openCard } from './drafts-lib.mjs';
import { anyway } from './anyway.mjs';

const OUT = process.argv[2];
const { st, check } = makeChecker();
const COUNTER = 'https://counter.test';
const day = (k = 0) => new Date(Date.now() - k * 86_400_000).toISOString().slice(0, 10);
const file = (items, d = day()) => ({ v: 1, day: d, items: items.map((id, i) => ({ id, rank: i + 1 })) });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function chips(trendingBody, { lang = 'en', status = 200, shot } = {}) {
  const b = await launch({ lang });
  const seen = [];
  await b.ctx.route('**/trending/v1.json', (r) => (status === 200 ? r.fulfill({ status, contentType: 'application/json', body: typeof trendingBody === 'string' ? trendingBody : JSON.stringify(trendingBody) }) : r.fulfill({ status })));
  await b.ctx.route(COUNTER + '/**', (r) => {
    seen.push(r.request().url());
    return r.fulfill({ status: 204 });
  });
  await home(b.page);
  await b.page.waitForTimeout(900);
  const out = {
    names: await b.page.locator('.card:has(.card-trend) .card-name').allInnerTexts(),
    all: await b.page.locator('.card-trend').count(),
    news: await b.page.locator('.card-new:not(.card-trend)').count(),
    text: await b.page.locator('.card-trend').first().innerText().catch(() => ''),
    errors: b.errors.length,
    counterCalls: seen.length,
    hosts: [...b.hosts],
  };
  if (shot && OUT) {
    fs.mkdirSync(OUT, { recursive: true });
    await b.page.screenshot({ path: path.join(OUT, shot) });
  }
  await b.close();
  return out;
}

// ---- Dormant: a build whose counter.json url is empty (the shipped state) queues nothing and sends nothing.
//   Build WITHOUT the QA url (npm run build), then:  DORMANT=1 node qa/trending.mjs
if (process.env.DORMANT) {
  const b = await launch({});
  const reqs = [];
  await b.ctx.route('**/trending/v1.json', (r) => r.fulfill({ status: 404 }));
  b.page.on('request', (r) => r.method() === 'POST' && reqs.push(r.url()));
  await home(b.page);
  await openCard(b.page, 'Solo cover');
  await addPhotos(b.page, 1);
  await b.page.locator('.v2-top .v2-preview').click();
  await b.page.waitForTimeout(800);
  await b.page.locator('.pv-actions .primary').click();
  await anyway(b.page);
  await b.page.waitForTimeout(800);
  await b.page.locator('.sheet-body .primary.wide').click();
  await b.page.waitForSelector('.sheet-body .result', { timeout: 120000 });
  await b.page.locator('.sheet-body .secondary.wide').click(); // Save
  await sleep(800);
  await b.page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await sleep(500);
  check('dormant: a save queues nothing (no pq.usage.v1 key)', (await b.page.evaluate(() => localStorage.getItem('pq.usage.v1'))) === null);
  check('dormant: no POST at all', reqs.length === 0, reqs.join());
  check('dormant: 0 console errors', b.errors.length === 0, b.errors.join(' | '));
  await b.close();
  console.log(st.bad ? `\n${st.bad} of ${st.n} FAILED` : `\nall ${st.n} passed`);
  process.exit(st.bad ? 1 : 0);
}

// ---- AC6: chips
const six = ['dump', 'w1-birthday', 'bestie', 'booth', 'cover', 'ticket']; // w1-birthday is "New"
let r = await chips(file(six), { shot: 'home-trending-en.png' });
check('AC6 a good file: at most 5 chips on Home', r.all > 0 && r.all <= 5, `${r.all} chips: ${r.names.join(', ')}`);
check('AC6 chip text is "🔥 Trending"', r.text.includes('Trending'), r.text);
check('AC6 New wins over Trending (a New card has one chip)', r.news > 0 && !r.names.includes('Birthday'), r.names.join(', '));
check('AC6/AC7 0 console errors', r.errors === 0, r.errors);
r = await chips(file(six), { lang: 'hi', shot: 'home-trending-hi.png' });
check('AC8 Hindi chip', r.text.includes('ट्रेंडिंग'), r.text);
for (const [name, body, opt] of [
  ['broken JSON', '{nope', {}],
  ['wrong version', { v: 2, day: day(), items: [] }, {}],
  ['older than 7 days', file(six, day(9)), {}],
  ['unknown ids only', file(['nope', 'gridrun']), {}],
  ['missing (404)', '', { status: 404 }],
]) {
  r = await chips(body, opt);
  check(`AC6 ${name}: no chips, no error`, r.all === 0 && r.errors === 0, `${r.all} chips, ${r.errors} errors`);
}

// ---- AC1 / AC2 / AC7: sender
{
  const b = await launch({});
  const posts = [];
  let answer = 204;
  await b.ctx.route('**/trending/v1.json', (r) => r.fulfill({ status: 404 }));
  await b.ctx.route(COUNTER + '/**', (r) => {
    const q = r.request();
    posts.push({ url: q.url(), method: q.method(), type: q.headers()['content-type'], body: q.postData(), cookie: q.headers()['cookie'], ref: q.headers()['referer'] });
    return r.fulfill({ status: answer });
  });
  await home(b.page);
  await sleep(3500);
  check('AC7 no request with an empty queue', posts.length === 0, posts.length);
  const queue = () => b.page.evaluate(() => JSON.parse(localStorage.getItem('pq.usage.v1') || 'null'));

  // A real save (Solo cover, one photo, website download).
  async function saveOnce() {
    await b.page.goto(process.env.URL || 'http://localhost:4173');
    await b.page.waitForSelector('.grid .card');
    await openCard(b.page, 'Solo cover');
    await addPhotos(b.page, 1);
    await b.page.locator('.v2-top .v2-preview').click();
    await b.page.waitForTimeout(800);
    await b.page.locator('.pv-actions .primary').click();
    await anyway(b.page);
    await b.page.waitForTimeout(800);
    await b.page.locator('.sheet-body .primary.wide').click();
    await b.page.waitForSelector('.sheet-body .result', { timeout: 120000 });
    return b.page;
  }
  answer = 503; // server down: counts must stay queued
  await saveOnce();
  let q0 = await queue();
  check('AC1 nothing queued before the save button', !q0 || q0.q.length === 0, JSON.stringify(q0));
  await b.page.locator('.sheet-body .secondary.wide').click(); // Save
  await sleep(800);
  let q = await queue();
  check('AC1 a save queues exactly one {t,d}', q?.q.length === 1 && q.q[0].t === 'cover' && q.q[0].d === day(), JSON.stringify(q?.q));
  check('AC1 queued record has only t and d', q && Object.keys(q.q[0]).sort().join() === 'd,t');
  // second save of the same template today: still one
  await b.page.locator('.sheet-body button.link.center').click().catch(() => undefined);
  await sleep(300);
  await b.page.locator('.sheet-body .primary.wide').click().catch(() => undefined);
  await b.page.waitForSelector('.sheet-body .result', { timeout: 120000 });
  await b.page.locator('.sheet-body .secondary.wide').click();
  await sleep(800);
  q = await queue();
  check('AC1 saving the same template again the same day adds nothing', q?.q.length === 1, q?.q.length);
  // hide the page: flush while the server is down (503) keeps the queue (AC2 offline/5xx)
  await b.page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await sleep(800);
  q = await queue();
  check('AC2 a 5xx answer keeps the queue', posts.length >= 1 && q?.q.length === 1, `${posts.length} posts, queue ${q?.q.length}`);
  const p0 = posts.at(-1);
  check('AC1/AC7 request: POST text/plain to the counter /c, body {v:1,items:[{t,d}]}, no cookie, no referrer', p0.method === 'POST' && p0.url === COUNTER + '/c' && p0.type === 'text/plain' && !p0.cookie && !p0.ref && JSON.stringify(JSON.parse(p0.body)) === JSON.stringify({ v: 1, items: [{ t: 'cover', d: day() }] }), p0.body);
  // back online: the queue goes and the request is removed
  answer = 204;
  await b.page.evaluate(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await sleep(800);
  q = await queue();
  check('AC2 a 2xx answer empties the queue', q?.q.length === 0, q?.q.length);
  const n = posts.length;
  await b.page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await sleep(500);
  check('AC7 no request with an empty queue (after a flush)', posts.length === n);

  // AC2: caps and the 14-day drop, through the page's own code path (localStorage state is what the sender reads)
  await b.page.evaluate(() => {
    const old = new Date(Date.now() - 20 * 864e5).toISOString().slice(0, 10);
    const q = Array.from({ length: 60 }, (_, i) => ({ t: 'booth', d: i < 5 ? old : new Date(Date.now() - (i % 10) * 864e5).toISOString().slice(0, 10) }));
    localStorage.setItem('pq.usage.v1', JSON.stringify({ v: 1, q, s: { d: '', t: [] } }));
  });
  answer = 503;
  await b.page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await sleep(700);
  const body = JSON.parse(posts.at(-1).body);
  check('AC2 a flush sends at most 20 records and none older than 14 days', body.items.length <= 20 && body.items.every((i) => i.d >= new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10)), `${body.items.length} items`);
  q = await queue();
  check('AC2 queue is capped at 50 and old records are gone', q.q.length <= 50 && q.q.every((i) => i.d >= new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10)), q.q.length);
  check('AC7 hosts = this site + the counter only (+ Google Fonts, already used before this feature)', [...b.hosts].every((h) => /^localhost(:\d+)?$/.test(h) || h === 'counter.test' || /^fonts\.g(oogleapis|static)\.com$/.test(h)), [...b.hosts].join());
  check('AC1/AC7 0 console errors', b.errors.length === 0, b.errors.join(' | '));
  await b.close();
}

// ---- AC8: About text
for (const [lang, needle] of [['en', 'Saving a post sends one anonymous count (template and date) for Trending.'], ['hi', 'पोस्ट सेव करने पर ट्रेंडिंग के लिए एक बेनाम गिनती (टेम्पलेट और तारीख) जाती है।']]) {
  const b = await launch({ lang });
  await b.ctx.route('**/trending/v1.json', (x) => x.fulfill({ status: 404 }));
  await home(b.page);
  await b.page.locator('.gb').click();
  await b.page.waitForSelector('.about');
  const t = await b.page.locator('.about').innerText();
  check(`AC8 About (${lang}) has the Trending count sentence and a privacy link`, t.includes(needle) && (await b.page.locator('.about a').count()) === 1, t.slice(0, 80));
  if (OUT) await b.page.screenshot({ path: path.join(OUT, `about-${lang}.png`) });
  await b.close();
}

console.log(st.bad ? `\n${st.bad} of ${st.n} FAILED` : `\nall ${st.n} passed`);
process.exit(st.bad ? 1 : 0);
