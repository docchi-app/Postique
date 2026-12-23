#!/usr/bin/env node
/* Checks design files: node qa/design-engine/check.mjs [files…] (none given: every file in designs/ and the ones the app ships). */
import { readFileSync } from 'node:fs';
import { FILES } from './files.mjs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('../../', import.meta.url));
const files = process.argv.slice(2).length ? process.argv.slice(2).map((f) => resolve(f)) : FILES;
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
