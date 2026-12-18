// Copies one published update channel (manifest + every zip it names) from the live website into a folder, byte for byte.
// Used by ota-pack.mjs, and by the deploy when it has no new bundle to publish (or the packing failed): a Pages deploy replaces the whole site,
// so whatever is not copied into the new deploy disappears, including the kill switches in the manifest and zips a phone is downloading.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * fetch with retries (B-049): a 5xx, a 429 or a network error is tried again up to 4 times (2, 4, 8 s apart). Pages answered a carry with
 * one 503 on 2026-12-17 and that deploy went out without ota/ (v1 and v2 lost), so a passing blip must never decide what phones see.
 */
async function get(url, tries = 4) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url);
      if (res.status < 500 && res.status !== 429) return res;
      if (i >= tries) return res;
      console.log(`ota-mirror: ${url}: http ${res.status}, retry ${i}`);
    } catch (e) {
      if (i >= tries) throw e;
      console.log(`ota-mirror: ${url}: ${e.message}, retry ${i}`);
    }
    await new Promise((r) => setTimeout(r, 1000 * 2 ** i));
  }
}

/** Returns the manifest, or null when that channel was never published (404). Any other trouble throws. */
export async function mirror(live, k, dest) {
  const base = `${live.replace(/\/$/, '')}/dev/v${k}/`;
  const res = await get(`${base}manifest.json?t=${Date.now()}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`live manifest v${k}: http ${res.status}`);
  const text = await res.text();
  const m = JSON.parse(text);
  mkdirSync(dest, { recursive: true });
  const names = [m.url, ...(m.prev ?? []).map((p) => p.file)].filter((f) => /^[0-9a-f]+\.zip$/.test(f));
  for (const f of names) {
    const z = await get(base + f);
    if (!z.ok) throw new Error(`v${k}/${f}: http ${z.status}`);
    writeFileSync(join(dest, f), Buffer.from(await z.arrayBuffer()));
  }
  writeFileSync(join(dest, 'manifest.json'), text);
  return m;
}
