#!/usr/bin/env node
/* Every add and remove of a middle slide, on every design: after pulling back, does a print still cover a neighbour's words or main photo? */
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { FILES } from './files.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const server = await createServer({ root, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, watch: null } });
let bad = 0;
try {
  const { expand } = await server.ssrLoadModule('/src/engine/design/parts.ts');
  const { pullBack, areaOf, keepOf, meet } = await server.ssrLoadModule('/src/engine/design/pull.ts');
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
  for (const f of FILES) {
    const slides = JSON.parse(readFileSync(f, 'utf8')).slides.map((s, at) => ({ at, parts: expand(s.parts) }));
    const n = slides.length;
    if (n < 3) continue;
    const bodies = slides.slice(1, -1);
    const posts = [];
    for (let i = 0; i < bodies.length; i++) posts.push([`remove slide ${i + 2}`, bodies.toSpliced(i, 1)]);
    for (let i = 0; i <= bodies.length && bodies.length < 8; i++) for (const b of bodies) posts.push([`add a copy of slide ${b.at + 1} at ${i + 2}`, bodies.toSpliced(i, 0, b)]);
    let pulled = 0;
    for (const [what, mid] of posts) {
      const post = [slides[0], ...mid, slides[n - 1]];
      post.forEach((s, i) => {
        const now = pullBack(s.at, s.parts, post[i - 1], post[i + 1]);
        if (now !== s.parts) pulled++;
        for (const [side, other] of [[-1, post[i - 1]], [1, post[i + 1]]]) {
          if (!other) continue;
          const hit = covers(s, now, side, other);
          if (hit) (bad++, console.log(`${basename(f)}: ${what}: slide ${s.at + 1} still covers slide ${other.at + 1}`));
        }
      });
    }
    console.log(`${basename(f)}: ${posts.length} adds and removes, ${pulled} times a slide pulled a print back`);
  }
} finally {
  await server.close();
}
console.log(bad ? `${bad} problems` : 'no problems');
process.exit(bad ? 1 : 0);
