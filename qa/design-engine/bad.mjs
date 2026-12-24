#!/usr/bin/env node
/* One bad design per fault (bad/): each must be rejected for that fault and no other. node qa/design-engine/bad.mjs */
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

/** File → how its fault is reported. The face ones are judged on the faces test photos; the rest leave those as warnings. */
const BAD = {
  holes: /"holes" are not open/,
  'weak-contrast': /^Weak contrast/,
  'long-hindi': /^Long Hindi/,
  'too-small': /too small to read/,
  'nothing-big': /^Nothing big/,
  'dead-slide': /^Dead slide/,
  'no-swipe': /^No reason to swipe/,
  'same-slide': /^Same slide again/,
  'sliver-crop': /^Sliver crop/,
  lookalike: /^Lookalike/,
  'cut-face': /^Cut face/,
  'face-on-join': /^Face on a join/,
  'word-on-face': /^Word on a face/,
  'word-on-join': /^Word on a join|its room runs outside|reaches under|covers/,
};
const judge = fileURLToPath(new URL('./judge.mjs', import.meta.url));
let wrong = 0;
for (const [name, own] of Object.entries(BAD)) {
  const file = fileURLToPath(new URL(`./bad/${name}.json`, import.meta.url));
  const args = /face/.test(name) ? [judge, file] : [judge, file, '--faces-warn'];
  const out = await promisify(execFile)('node', args).then((r) => r.stdout, (e) => e.stdout + e.stderr);
  const faults = out.split('\n').filter((l) => l.startsWith('     ') && !/^ {5}(warning|measured|judged)/.test(l)).map((l) => l.trim());
  const ok = out.startsWith('FAIL') && faults.length > 0 && faults.every((l) => own.test(l));
  wrong += ok ? 0 : 1;
  console.log(ok ? 'ok   ' : 'WRONG', name, '→', faults.join(' | ') || 'passed');
}
process.exit(wrong ? 1 : 0);
