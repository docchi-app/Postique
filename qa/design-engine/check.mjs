#!/usr/bin/env node
/* Checks design files: node qa/design-engine/check.mjs [files…] (none given: every file in designs/). */
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('../../', import.meta.url));
const dir = join(root, 'qa/design-engine/designs');
const files = process.argv.slice(2).length ? process.argv.slice(2).map((f) => resolve(f)) : readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => join(dir, f));
const server = await createServer({ root, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, watch: null } });
let bad = 0;
try {
  const { validateDesign } = await server.ssrLoadModule('/src/engine/design/validate.ts');
  for (const f of files) {
    let design, lines;
    try {
      design = JSON.parse(readFileSync(f, 'utf8'));
    } catch (e) {
      lines = ['Not valid JSON: ' + e.message];
    }
    lines ??= validateDesign(design);
    bad += lines.length ? 1 : 0;
    console.log(`${lines.length ? 'FAIL' : 'ok  '} ${f.replace(root, '')}`);
    for (const l of lines) console.log('     ' + l);
  }
} finally {
  await server.close();
}
process.exit(bad ? 1 : 0);
