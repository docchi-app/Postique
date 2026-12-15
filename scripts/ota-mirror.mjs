// Copies one published update channel (manifest + every zip it names) from the live website into a folder, byte for byte.
// Used by ota-pack.mjs, and by the deploy when it has no new bundle to publish (or the packing failed): a Pages deploy replaces the whole site,
// so whatever is not copied into the new deploy disappears, including the kill switches in the manifest and zips a phone is downloading.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** Returns the manifest, or null when that channel was never published (404). Any other trouble throws. */
export async function mirror(live, k, dest) {
  const base = `${live.replace(/\/$/, '')}/dev/v${k}/`;
  const res = await fetch(`${base}manifest.json?t=${Date.now()}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`live manifest v${k}: http ${res.status}`);
  const text = await res.text();
  const m = JSON.parse(text);
  mkdirSync(dest, { recursive: true });
  const names = [m.url, ...(m.prev ?? []).map((p) => p.file)].filter((f) => /^[0-9a-f]+\.zip$/.test(f));
  for (const f of names) {
    const z = await fetch(base + f);
    if (!z.ok) throw new Error(`v${k}/${f}: http ${z.status}`);
    writeFileSync(join(dest, f), Buffer.from(await z.arrayBuffer()));
  }
  writeFileSync(join(dest, 'manifest.json'), text);
  return m;
}
