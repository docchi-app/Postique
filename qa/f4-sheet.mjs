#!/usr/bin/env node
/* Looks at the factory F4 docs: renders each to PNGs in OUT (default ./f4-out, local only, never committed). `node qa/f4-sheet.mjs` */
import fs from 'node:fs';
import path from 'node:path';
import { openPage, serve } from './creator-lib.mjs';
const OUT = path.resolve(process.env.OUT || 'f4-out');
fs.mkdirSync(OUT, { recursive: true });
const srv = await serve(5198);
const { browser, page, errors } = await openPage();
await page.goto(srv.url + '/qa/f4-sheet.html');
await page.waitForFunction(() => window.shots, null, { timeout: 60000 });
const reel = { name: 'Eggless Chocolate Cake', price: '₹850', w1: 'Eggless', w2: 'Fresh daily', w3: 'Made to order' };
const hiReel = { name: 'बिना अंडे का चॉकलेट केक', price: '₹850', w1: 'बिना अंडे', w2: 'रोज़ ताज़ा', w3: 'हाथ से बना' };
const fest = { greet: 'Happy Diwali', date: 'Sunday' };
const hiFest = { greet: 'दिवाली की शुभकामनाएँ', date: 'रविवार' };
const several = { 'b1.name': 'Truffle Cake', 'b1.price': '₹850', 'b2.name': 'Brownie Box', 'b2.price': '₹380', 'b3.name': 'Cookie Jar', 'b3.price': '₹450', 'b4.name': 'Kunafa', 'b4.price': '₹520' };
const S = JSON.parse(process.env.ONLY || 'null');
const jobs = [
  ['reel-r-k1', { job: 'cr-reel', fmt: 'reel916', kit: 'k1', n: 4, words: reel, times: [0.4, 1.2, 2.0, 5.5] }],
  ['reel-r-k3hi', { job: 'cr-reel', fmt: 'reel916', kit: 'k3', n: 3, words: hiReel, times: [0.4, 1.2] }],
  ['reel-r-several', { job: 'cr-reel', fmt: 'reel916', kit: 'k1', n: 4, words: { ...reel, ...several }, show: { several: true }, times: [0.4, 1.2, 2.0] }],
  ['reel-s-k2', { job: 'cr-reel', fmt: 'status916', kit: 'k2', n: 3, words: reel }],
  ['reel-s-several', { job: 'cr-reel', fmt: 'status916', kit: 'k1', n: 3, words: { ...reel, ...several }, show: { several: true } }],
  ['fest-f-k1', { job: 'cr-fest', fmt: 'feed45', kit: 'k1', n: 1, words: fest }],
  ['fest-f-k3hi', { job: 'cr-fest', fmt: 'feed45', kit: 'k3', n: 1, words: hiFest }],
  ['fest-f-3', { job: 'cr-fest', fmt: 'feed45', kit: 'k2', n: 3, words: { ...fest, 'b1.name': 'Kurta', 'b1.price': '₹1,200', 'b2.name': 'Stole', 'b2.price': '₹900', 'b3.name': 'Dupatta', 'b3.price': '₹750' }, perFrame: 3 }],
  ['fest-f-nodate', { job: 'cr-fest', fmt: 'feed45', kit: 'k1', n: 1, words: { greet: 'Eid Mubarak' } }],
  ['fest-s-k2', { job: 'cr-fest', fmt: 'status916', kit: 'k2', n: 1, words: { ...fest, greet: 'Happy Navratri' } }],
  ['day1-reel', { job: 'cr-reel', fmt: 'reel916', kit: 'k1', n: 1, words: {} }],
  ['day1-fest', { job: 'cr-fest', fmt: 'feed45', kit: 'k1', n: 1, words: {} }],
].filter(([k]) => !S || S.includes(k));
for (const [name, req] of jobs) {
  const urls = await page.evaluate((r) => window.shots(r), req);
  urls.forEach((u, i) => fs.writeFileSync(path.join(OUT, `${name}-${i}.png`), Buffer.from(u.split(',')[1], 'base64')));
  console.log(name, urls.length, 'tiles');
}
if (errors.length) console.log('PAGE ERRORS', errors.slice(0, 5));
await browser.close();
await srv.close();
