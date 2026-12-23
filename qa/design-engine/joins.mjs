#!/usr/bin/env node
/* Every add and remove of a middle slide, on every design: after pulling back, does a print still cover a neighbour's words or main photo? */
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('../../', import.meta.url));
const dir = root + 'qa/design-engine/designs/';
const server = await createServer({ root, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, watch: null } });
let bad = 0;
try {
  const { expand } = await server.ssrLoadModule('/src/engine/design/parts.ts');
  const { pullBack, areaOf, keepOf, meet } = await server.ssrLoadModule('/src/engine/design/pull.ts');
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
    const slides = JSON.parse(readFileSync(dir + f, 'utf8')).slides.map((s, at) => ({ at, parts: expand(s.parts) }));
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
          if (!other || other.at === s.at + side) continue;
          const keep = keepOf(other.parts).map((k) => ({ ...k, x0: k.x0 + side * 360, x1: k.x1 + side * 360 }));
          const hit = now.some((p) => p.kind !== 'word' && p.kind !== 'sheet' && p.frame !== 'full' && (side > 0 ? areaOf(p).x1 > 362 : areaOf(p).x0 < -2) && keep.some((k) => meet(areaOf(p), k) > 0));
          if (hit) (bad++, console.log(`${f}: ${what}: slide ${s.at + 1} still covers slide ${other.at + 1}`));
        }
      });
    }
    console.log(`${f}: ${posts.length} adds and removes, ${pulled} times a slide pulled a print back`);
  }
} finally {
  await server.close();
}
console.log(bad ? `${bad} problems` : 'no problems');
process.exit(bad ? 1 : 0);
