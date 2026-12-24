#!/usr/bin/env node
/* Every add and remove of a middle slide, on every design: after pulling back, does a print still cover a neighbour's words or main photo,
   or lie over its prints more than the design as drawn does? Also: does "+" always give a slide with a photo spot while there is one to give? */
import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { FILES } from './files.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const server = await createServer({ root, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, watch: null } });
let bad = 0;
try {
  const { expand } = await server.ssrLoadModule('/src/engine/design/parts.ts');
  const { pullBack, areaOf, keepOf, meet } = await server.ssrLoadModule('/src/engine/design/pull.ts');
  const { compileDesign } = await server.ssrLoadModule('/src/engine/design/compile.ts');
  const { bankText, defaultSeq, nextSlide } = await server.ssrLoadModule('/src/engine/seq.ts');
  /** What slide `s` covers of the slide next to it. Beside the neighbour it was drawn with, only words count, and only those covered more than designed. */
  const covers = (s, now, side, other) => {
    const designed = other.at === s.at + side;
    const move = (k) => ({ ...k, x0: k.x0 + side * 360, x1: k.x1 + side * 360 });
    const keep = (designed ? other.parts.filter((p) => p.kind === 'word').map(areaOf) : keepOf(other.parts)).map(move);
    return now.some((p, i) => {
      const a = areaOf(p);
      if ((p.kind === 'sheet' && !p.over) || p.frame === 'full' || !(side > 0 ? a.x1 > 362 : a.x0 < -2)) return false;
      if (p.kind === 'word' && now === s.parts) return false;
      return keep.some((k) => meet(a, k) > (designed ? meet(areaOf(s.parts[i]), k) + 0.01 : 0));
    });
  };
  /** The most two prints of neighbouring slides lie over each other, as a share of the smaller one. Worked out here, not taken from pull.ts. */
  const size = (a) => (a.x1 - a.x0) * (a.y1 - a.y0);
  const prints = (parts) => parts.filter((p) => p.kind === 'photo' && p.frame !== 'full' && !p.blur).map(areaOf);
  const lapOf = (l, r) => Math.max(0, ...prints(l).flatMap((a) => prints(r).map((b) => meet({ ...a, x0: a.x0 - 360, x1: a.x1 - 360 }, b) / Math.min(size(a), size(b)))));
  // A print, or a chain of prints, wider than the slide: pulling it back from one neighbour pushes it at the other.
  const word = (x) => ({ kind: 'word', key: 'w', text: { en: 'a', hinglish: 'a', hindi: 'a' }, x, y: 200, w: 60, size: 20, face: 'sans' });
  const print = (x, w) => ({ kind: 'photo', frame: 'print', x, y: 100, w, h: 200 });
  for (const [what, parts, l, r] of [
    ['wide print, new slide left', [print(-60, 400)], [9, 290], [2, 10]],
    ['wide print, new slide right', [print(20, 400)], [0, 290], [9, 10]],
    ['wide print, new slides on both sides', [print(-60, 480)], [8, 290], [9, 10]],
    ['chain of prints with a caption', [print(-60, 220), print(150, 200), { ...word(100), w: 80 }], [9, 290], [2, 3]],
    ['tilted print', [{ ...print(-50, 380), rot: 0.15 }], [9, 290], [2, 30]],
  ]) {
    const s = { at: 1, parts };
    const [prev, next] = [{ at: l[0], parts: [word(l[1])] }, { at: r[0], parts: [word(r[1])] }];
    const now = pullBack(1, parts, prev, next);
    const hit = covers(s, now, -1, prev) || covers(s, now, 1, next);
    if (hit) bad++;
    console.log(`${hit ? 'FAIL' : 'ok  '} ${what}: ${hit ? 'covers a neighbour' : 'covers no words'}`);
  }
  // Files given by hand (a proof is in no design folder) are read in place of the usual list.
  const given = process.argv.slice(2).filter((a) => a.endsWith('.json')).map((a) => resolve(a));
  for (const f of given.length ? given : FILES) {
    const slides = JSON.parse(readFileSync(f, 'utf8')).slides.map((s, at) => ({ at, parts: expand(s.parts) }));
    const n = slides.length;
    if (n < 3) continue;
    const bodies = slides.slice(1, -1);
    const posts = [];
    for (let i = 0; i < bodies.length; i++) posts.push([`remove slide ${i + 2}`, bodies.toSpliced(i, 1)]);
    for (let i = 0; i <= bodies.length && bodies.length < 8; i++) for (const b of bodies) posts.push([`add a copy of slide ${b.at + 1} at ${i + 2}`, bodies.toSpliced(i, 0, b)]);
    // A slide taken out and one put at the end, as "+" does.
    for (let i = 0; i < bodies.length; i++) for (const b of bodies) posts.push([`remove slide ${i + 2}, add a copy of slide ${b.at + 1}`, [...bodies.toSpliced(i, 1), b]]);
    let pulled = 0;
    for (const [what, mid] of posts) {
      const post = [slides[0], ...mid, slides[n - 1]];
      const all = post.map((s, i) => pullBack(s.at, s.parts, post[i - 1], post[i + 1]));
      all.slice(1).forEach((now, i) => {
        const [l, r] = [post[i], post[i + 1]];
        const most = l.at + 1 === r.at ? lapOf(l.parts, r.parts) + 0.01 : 0.1;
        const lap = lapOf(all[i], now);
        if (lap > most) (bad++, console.log(`${basename(f)}: ${what}: ${Math.round(lap * 100)}% of a print is lost where slide ${l.at + 1} meets slide ${r.at + 1}`));
      });
      // A print that moved must not lie on more of its own slide's words.
      post.forEach((s, i) => s.parts.forEach((w, a) => w.kind === 'word' && !w.under && s.parts.forEach((p, b) => {
        const more = p.kind === 'photo' ? meet(areaOf(all[i][a]), areaOf(all[i][b])) - meet(areaOf(w), areaOf(p)) : 0;
        if (more > 1) (bad++, console.log(`${basename(f)}: ${what}: a print of slide ${s.at + 1} moved onto its own words`));
      })));
      post.forEach((s, i) => {
        const now = all[i];
        if (now !== s.parts) pulled++;
        for (const [side, other] of [[-1, post[i - 1]], [1, post[i + 1]]]) {
          if (!other) continue;
          const hit = covers(s, now, side, other);
          if (hit) (bad++, console.log(`${basename(f)}: ${what}: slide ${s.at + 1} still covers slide ${other.at + 1}`));
        }
      });
    }
    // "+", from the design as it is and with each slide taken out, up to the most slides.
    const spec = compileDesign(JSON.parse(readFileSync(f, 'utf8'))).seq;
    const spots = (v) => spec.body[v].slots;
    const first = defaultSeq(spec);
    for (const from of [first, ...first.map((b) => first.filter((q) => q !== b))]) {
      const out = first.find((b) => !from.includes(b));
      for (const seq = [...from], given = []; seq.length < spec.max; ) {
        const b = nextSlide(spec, seq);
        seq.push(b);
        given.push(b.v);
        const left = spec.body.some((q, v) => q.slots && !seq.some((o) => o.v === v));
        // The first slide added always has a photo spot; later ones too until every layout with photos is in the post.
        if (!spots(b.v) && (given.length === 1 || left)) (bad++, console.log(`${basename(f)}: ${out ? `slide ${out.v + 2} removed, ` : ''}added slide ${given.length} (${b.id}) has words only`));
        const words = spec.body[b.v].fields.map((w) => w.key).sort().join();
        const own = Object.keys(bankText(spec, 'en', b.id)).sort().join();
        if (words !== own) (bad++, console.log(`${basename(f)}: added slide ${b.id} would get another slide's words (${own} for ${words})`));
      }
    }
    console.log(`${basename(f)}: ${posts.length} adds and removes, ${pulled} times a slide pulled a print back`);
  }
} finally {
  await server.close();
}
console.log(bad ? `${bad} problems` : 'no problems');
process.exit(bad ? 1 : 0);
