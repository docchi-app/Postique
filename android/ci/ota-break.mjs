// Makes a web bundle that never starts, for the emulator test of web updates (android/ci/ota.sh):
// the page loads, but the app's script is replaced by one that throws, so Home never renders and the bundle never says it is ready.
// Usage: node ota-break.mjs <app build folder>
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const file = join(process.argv[2], 'index.html');
const html = readFileSync(file, 'utf8');
const broken = html.replace(/<script type="module"[^>]*><\/script>/, '<script>throw new Error("broken bundle, on purpose (CI test)")</script>');
if (broken === html) throw new Error('no module script in index.html');
writeFileSync(file, broken);
console.log('broke', file);
