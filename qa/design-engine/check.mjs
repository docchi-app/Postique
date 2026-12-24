#!/usr/bin/env node
/*
 * Checks design files: node qa/design-engine/check.mjs [files…] (none given: every file in designs/ and the ones the app ships).
 * With no files it also checks the live designs: each can be built, and none has changed the photo spots or words that people's drafts
 * are stored by (live.json).   --add: writes the live designs that are not in live.json yet into it.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { FILES } from './files.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const listFile = fileURLToPath(new URL('./live.json', import.meta.url));
const args = process.argv.slice(2);
const add = args.includes('--add');
const named = args.filter((a) => a !== '--add').map((f) => resolve(f));
const server = await createServer({ root, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
let bad = 0;
const say = (name, lines) => {
  bad += lines.length ? 1 : 0;
  console.log(`${lines.length ? 'FAIL' : 'ok  '} ${name}`);
  for (const l of lines) console.log('     ' + l);
};
try {
  const { validateDesign } = await server.ssrLoadModule('/src/engine/design/validate.ts');
  const { compileLive } = await server.ssrLoadModule('/src/engine/design/register.ts');
  const { shapeOf, shapeChanges } = await server.ssrLoadModule('/src/engine/design/shape.ts');
  /** What is wrong with a design: the validator's messages, or else why it cannot be built. */
  const wrong = (d) => {
    const lines = validateDesign(d);
    if (!lines.length) compileLive([d], (id, why) => lines.push(`It cannot be built, so the app would leave it out: ${why}`));
    return lines;
  };
  for (const f of named.length ? named : FILES) {
    let lines;
    try {
      lines = wrong(JSON.parse(readFileSync(f, 'utf8')));
    } catch (e) {
      lines = ['Cannot be read: ' + e.message];
    }
    say(f.replace(root, ''), lines);
  }
  if (!named.length) {
    const { LIVE } = await server.ssrLoadModule('/src/templates/designs/index.ts');
    const list = JSON.parse(readFileSync(listFile, 'utf8'));
    const ids = LIVE.map((d) => d?.id);
    for (const d of LIVE) {
      const lines = wrong(d);
      if (ids.filter((id) => id === d?.id).length > 1) lines.push('Two live designs have this id: give one a new id.');
      if (!lines.length && !list[d.id] && add) {
        list[d.id] = shapeOf(d);
        console.log(`added ${d.id} to live.json`);
      } else if (!lines.length && !list[d.id]) lines.push('It is live but not in live.json: run node qa/design-engine/check.mjs --add');
      else if (!lines.length) lines.push(...shapeChanges(list[d.id], shapeOf(d)).map((l) => `${l} This design is live: people's drafts would lose photos or words. Give it a new id, or undo the change.`));
      say('live: ' + d?.id, lines);
    }
    for (const id of Object.keys(list)) if (!ids.includes(id)) say('live: ' + id, ["It is in live.json but the app no longer has it: people's drafts made with it would not open. Put it back."]);
    if (add) writeFileSync(listFile, `{\n${Object.entries(list).map(([id, s]) => `  ${JSON.stringify(id)}: ${JSON.stringify(s)}`).join(',\n')}\n}\n`);
    const { WAITING } = await server.ssrLoadModule('/src/templates/designs/index.ts');
    for (const d of WAITING) say('waiting: ' + d?.id, [...wrong(d), ...(ids.includes(d?.id) ? ['It is live too: take it out of WAITING.'] : [])]);
    console.log(`${ids.length} live designs, ${WAITING.length} waiting for a yes`);
  }
} finally {
  await server.close();
}
process.exit(bad ? 1 : 0);
