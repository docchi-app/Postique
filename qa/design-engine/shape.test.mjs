#!/usr/bin/env node
/* shape.ts notices a live design that gains or loses its ground photo. node qa/design-engine/shape.test.mjs */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const server = await createServer({ root: fileURLToPath(new URL('../../', import.meta.url)), logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } });
const { shapeOf, shapeChanges } = await server.ssrLoadModule('/src/engine/design/shape.ts');
const photo = JSON.parse(readFileSync(new URL('./designs/ground-photo.json', import.meta.url), 'utf8'));
const [is, none, drawn] = [photo, { ...photo, ground: undefined }, { ...photo, ground: photo.ground.else }].map(shapeOf);
const rows = { lost: [is, none, 1], gained: [none, is, 1], 'photo to drawn': [is, drawn, 1], 'the same': [is, is, 0], 'drawn added': [none, drawn, 0] };
let bad = 0;
for (const [name, [a, b, n]] of Object.entries(rows)) {
  const ok = shapeChanges(a, b).length === n;
  bad += ok ? 0 : 1;
  console.log(ok ? 'ok  ' : 'FAIL', name);
}
await server.close();
process.exit(bad ? 1 : 0);
