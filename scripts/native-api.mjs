// The native API number (native-api.json) says what the installed APK can do: which plugins and Java code it carries.
// A web bundle sent over the air (docs/team/features/ota-updates.md) may only run on an APK whose number is at least the bundle's.
// So when the native side changes, the number must go up. This script makes CI notice:
//   node scripts/native-api.mjs            check: fails when android/ or the Capacitor/Capgo plugin versions changed without an up-to-date fingerprint,
//                                           and (when origin/main is there) when the fingerprint moved without nativeApi going up
//   node scripts/native-api.mjs --update   after bumping nativeApi by hand: writes the new fingerprint
//   node scripts/native-api.mjs --print    prints the number only (used by CI to name the OTA channel)
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const FILE = 'native-api.json';
const read = () => JSON.parse(readFileSync(FILE, 'utf8'));

function fingerprint() {
  const h = createHash('sha256');
  // Every tracked file of the Android project except the CI scripts (they never ship in the APK).
  const files = execFileSync('git', ['ls-files', '-z', 'android'], { encoding: 'utf8' })
    .split('\0')
    .filter((f) => f && !f.startsWith('android/ci/'))
    .sort();
  for (const f of files) h.update(f).update('\0').update(readFileSync(f)).update('\0');
  // The native plugins' versions: a plugin bump changes the Java in the APK.
  const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
  const plugins = Object.entries(lock.packages)
    .filter(([k]) => /^node_modules\/@(capacitor|capgo)\/[^/]+$/.test(k))
    .map(([k, v]) => `${k}@${v.version}`)
    .sort();
  h.update(plugins.join('\n'));
  return h.digest('hex').slice(0, 16);
}

const arg = process.argv[2];
const cur = read();
if (arg === '--print') {
  console.log(cur.nativeApi);
} else if (arg === '--update') {
  writeFileSync(FILE, JSON.stringify({ nativeApi: cur.nativeApi, fingerprint: fingerprint() }, null, 2) + '\n');
  console.log(`native-api.json: nativeApi ${cur.nativeApi}, fingerprint ${fingerprint()}`);
} else {
  const fp = fingerprint();
  let bad = false;
  if (fp !== cur.fingerprint) {
    console.error(`FAIL: android/** or a Capacitor/Capgo plugin version changed (fingerprint ${fp}, recorded ${cur.fingerprint || 'none'}).\n` +
      '      Bump "nativeApi" in native-api.json (installed apps must not receive web bundles that need the new native code), then run: node scripts/native-api.mjs --update');
    bad = true;
  }
  try {
    const base = JSON.parse(execFileSync('git', ['show', `origin/main:${FILE}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
    if (base.fingerprint && base.fingerprint !== cur.fingerprint && cur.nativeApi <= base.nativeApi) {
      console.error(`FAIL: the native side changed since main (fingerprint ${base.fingerprint} -> ${cur.fingerprint}) but nativeApi is still ${cur.nativeApi} (main: ${base.nativeApi}).`);
      bad = true;
    }
  } catch {
    /* no origin/main or no native-api.json there yet: only the fingerprint check applies */
  }
  if (bad) process.exit(1);
  console.log(`ok: nativeApi ${cur.nativeApi}, native side unchanged (fingerprint ${fp})`);
}
