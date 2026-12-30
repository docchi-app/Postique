/*
 * The words check of the template page, run by every build: each template Home offers has a description, none is over 150
 * characters, and no description is left for a template Home does not offer.
 *   node scripts/template-words.mjs
 */
import { build } from 'esbuild';

// homeSplit pulls in every template; bundle it for node (templates only declare data and draw functions, nothing runs at import).
const r = await build({
  stdin: {
    contents: "export { SPLIT } from './src/ui/homeSplit'; export { ABOUT } from './src/ui/templateAbout';",
    resolveDir: new URL('..', import.meta.url).pathname,
    loader: 'ts',
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  logLevel: 'error',
  define: { __APP_BUILD__: '"t"', __NATIVE_BUILD__: 'false', __NATIVE_API__: '2', __COMMIT_TIME__: '0', __PQ_TEST__: 'false' },
  loader: { '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl', '.svg': 'dataurl', '.css': 'empty' },
});
const { SPLIT, ABOUT } = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'));

const offered = new Set([...SPLIT.personal, ...SPLIT.creator].map((c) => c.t.id));
const bad = [
  ...[...offered].filter((id) => !ABOUT[id]?.text).map((id) => `no description for "${id}" (add it to src/ui/templateAbout.ts)`),
  ...Object.entries(ABOUT).filter(([, v]) => [...v.text].length > 150).map(([id, v]) => `the description of "${id}" has ${[...v.text].length} characters (at most 150)`),
  ...Object.keys(ABOUT).filter((id) => !offered.has(id)).map((id) => `"${id}" is described but not offered on Home`),
];
if (bad.length) {
  for (const m of bad) console.error('template words: ' + m);
  process.exit(1);
}
console.log(`template words: ${offered.size} templates, all described`);
