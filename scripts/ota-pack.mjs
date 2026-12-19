// Packs the app build (dist-native/) as a web update for the Android app (docs/team/features/ota-updates.md).
//   node scripts/ota-pack.mjs --dir dist-native --out dist --sha abc1234 [--native-api N] [--live <https://.../ota/>] [--flag keep|none|disabled|reset]
// Writes <out>/ota/dev/v<N>/<sha>.zip and manifest.json. With --live it also carries the previous bundles forward (the manifest on the
// website now, and the ones it lists), so a phone that is in the middle of downloading the old one does not get a 404.
//   node scripts/ota-pack.mjs --carry-only --out dist --live <url>     no new bundle: copy every live channel (v1..vN) unchanged
// Older channels (v1..v<N-1>, for APKs that were not updated) are always copied along, so a native API bump does not cut them off.
// Everything is written to a scratch folder first and moved in at the end: a failure leaves <out> untouched.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { mirror } from './ota-mirror.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(`--${k}`) ? args[args.indexOf(`--${k}`) + 1] : d);
// What the kill switches say: keep (default: whatever the website says now), none (clear them), disabled (stop updating), reset (everyone back to the APK's own web build).
const flagMode = opt('flag', 'keep');
if (!['keep', 'none', 'disabled', 'reset'].includes(flagMode)) throw new Error(`--flag must be keep, none, disabled or reset (got ${flagMode})`);
const carryOnly = args.includes('--carry-only');
const dir = resolve(opt('dir', 'dist-native'));
const out = resolve(opt('out', 'dist'));
const sha = opt('sha');
const live = opt('live', '');
const KEEP_PREVIOUS = 2;
if (!carryOnly && (!sha || !/^[0-9a-f]{7,40}$/.test(sha))) throw new Error('--sha <hex commit> is required');
const nativeApi = Number(opt('native-api', JSON.parse(readFileSync('native-api.json', 'utf8')).nativeApi));
if (!Number.isInteger(nativeApi)) throw new Error('bad native api number');

/** Moves every channel folder in `from` into <out>/ota/dev/, replacing the same-named ones. */
function moveIn(from) {
  const into = join(out, 'ota', 'dev');
  mkdirSync(into, { recursive: true });
  for (const name of readdirSync(join(from, 'ota', 'dev'))) {
    rmSync(join(into, `${name}.new`), { recursive: true, force: true });
    cpSync(join(from, 'ota', 'dev', name), join(into, `${name}.new`), { recursive: true });
    rmSync(join(into, name), { recursive: true, force: true });
    renameSync(join(into, `${name}.new`), join(into, name));
  }
}

if (carryOnly) {
  if (!live) throw new Error('--carry-only needs --live');
  const scratch = mkdtempSync(join(tmpdir(), 'ota-'));
  let n = 0;
  for (let k = 1; k <= nativeApi; k++) if (await mirror(live, k, join(scratch, 'ota', 'dev', `v${k}`))) n++;
  if (n) moveIn(scratch);
  rmSync(scratch, { recursive: true, force: true });
  console.log(`ota: carried ${n} live channel(s) forward unchanged`);
  process.exit(0);
}
if (!existsSync(join(dir, 'index.html'))) throw new Error(`${dir}/index.html is missing: run npm run build:native first`);

// What must never be in a bundle people get: the CI test hook, a service worker.
const files = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(d, e.name)) : [join(d, e.name)]));
const all = files(dir);
if (all.some((f) => /(^|[\\/])sw\.js$/.test(f))) throw new Error('a service worker is in the app build');
for (const f of all.filter((f) => /\.(js|html)$/.test(f))) if (readFileSync(f, 'utf8').includes('pqTest')) throw new Error(`the CI test hook (pqTest) is in ${f}`);

const scratch = mkdtempSync(join(tmpdir(), 'ota-'));
const chan = join(scratch, 'ota', 'dev', `v${nativeApi}`);
mkdirSync(chan, { recursive: true });

const zip = join(chan, `${sha}.zip`);
execFileSync('zip', ['-r', '-X', '-q', zip, '.'], { cwd: dir });
const bytes = readFileSync(zip);
const manifest = {
  sha,
  nativeApi,
  url: `${sha}.zip`,
  sha256: createHash('sha256').update(bytes).digest('hex'),
  size: statSync(zip).size,
  created: new Date().toISOString(),
  commitTime: Number(process.env.PQ_COMMIT_TIME || execFileSync('git', ['show', '-s', '--format=%ct', 'HEAD'], { encoding: 'utf8' }).trim()),
  ...(flagMode === 'disabled' ? { disabled: true } : {}),
  ...(flagMode === 'reset' ? { reset: true } : {}),
  prev: [],
};

if (live) {
  try {
    const base = `${live.replace(/\/$/, '')}/dev/v${nativeApi}/`;
    const res = await fetch(`${base}manifest.json?t=${Date.now()}`);
    if (res.ok) {
      const old = await res.json();
      // A kill switch stays on until someone clears it (a normal deploy must not undo it).
      if (flagMode === 'keep') {
        if (old.disabled) manifest.disabled = true;
        if (old.reset) manifest.reset = true;
      }
      // The bundle the website offers now, then the ones it still listed.
      const entries = [{ sha: old.sha, file: old.url }, ...(old.prev ?? [])].filter((e) => e.sha !== sha && /^[0-9a-f]{7,40}$/.test(e.sha) && /^[0-9a-f]+\.zip$/.test(e.file));
      for (const e of entries.slice(0, KEEP_PREVIOUS)) {
        const z = await fetch(base + e.file);
        if (!z.ok) {
          console.log(`previous bundle ${e.sha} could not be fetched (http ${z.status}): not carried forward`);
          continue;
        }
        writeFileSync(join(chan, e.file), Buffer.from(await z.arrayBuffer()));
        manifest.prev.push(e);
      }
    } else if (res.status === 404) {
      // The first publication must be asked for (--flag none, the workflow's ota_flag): a missing manifest is also what a lost one looks like, and then the kill switches would be gone.
      if (flagMode === 'keep') throw new Error('no live manifest: if this is the first publication, run the workflow by hand with ota_flag = none');
      console.log('no live manifest yet: nothing to carry forward');
    } else throw new Error(`live manifest: http ${res.status}`);
  } catch (e) {
    // Not knowing what the switches say is not allowed to lift them: stop (the website still deploys, without a web update this time).
    if (flagMode === 'keep') throw e;
    console.log(`could not carry the previous bundles forward: ${e.message}`);
  }
}

writeFileSync(join(chan, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
// Older channels stay as they are (phones whose APK is older than the newest native API still read them).
if (live) for (let k = 1; k < nativeApi; k++) await mirror(live, k, join(scratch, 'ota', 'dev', `v${k}`));
// Move in last.
const target = join(out, 'ota', 'dev', `v${nativeApi}`);
moveIn(scratch);
rmSync(scratch, { recursive: true, force: true });
console.log(`ota: ${target}/${sha}.zip ${(manifest.size / 1048576).toFixed(1)} MB sha256 ${manifest.sha256.slice(0, 12)}…, previous kept: ${manifest.prev.map((p) => p.sha).join(', ') || 'none'}`);
