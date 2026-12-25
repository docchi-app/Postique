# Over-the-air web updates (Android app)
Status: live · Tier: T2 · Branch: feat/ota · Report to: session_01DKV8rg8Y8HYnRCZycSHkqx

## Why
Owner (2026-12-15): "Every change needs a new APK?" The app ships its own copy of the web build (dist-native), so website deploys never reach it. The owner chose OTA updates.

## Plan (Plan DA session_01DKV8ribomUFtLXBCwELF5y, D-027)
- Use @capgo/capacitor-updater pinned to ~8.54 (the 8.x line for Cap 8, MPL-2.0) in self-hosted manual mode with every Capgo cloud call off: autoUpdate:false, statsUrl:"", channelUrl:"", updateUrl:"", directUpdate:false, resetWhenUpdate:true, appReadyTimeout ~10000 (raised to 20000 from APK v4: see Gotchas).
- Flow: on launch, after Home renders, fetch the manifest. If the bundle is newer and compatible, download({url, version: sha, checksum}) and then next({id}). The bundle is applied on the next cold start, never mid-session.
- Compatibility gate: NATIVE_API (int) comes from one source file (e.g. native-api.json) and feeds both a Java BuildConfig field and a JS constant. The manifest lives at ota/dev/v{NATIVE_API}/manifest.json: {sha, nativeApi, url, sha256, size, created, disabled?, reset?}. The app accepts a bundle only if APK nativeApi ≥ bundle nativeApi. CI fails if android/** or the Capacitor plugin versions change without a NATIVE_API bump.
- versionCode = github.run_number, versionName = 0.1.0+sha, so installing a newer APK drops a stale OTA bundle (resetWhenUpdate).
- Boot safety: notifyAppReady() only after Home's first frame. The update check lives in a small isolated module with its own try/catch that runs before React, so a bundle whose app render fails can still fetch a fixed bundle. Kill switch: manifest "disabled" stops updating; "reset" calls reset() to the built-in bundle. The measurement panel gets a "Reset to built-in" button.
- Integrity: HTTPS only, host and path pinned to docchi-app.github.io/Postique/ota/, sha256 verified before next(). Same trust root as the website. A signature is LATER (needed before Play; the key is an owner-set secret).
- Version display: the label and the report show the RUNNING bundle sha (current() → version, or "builtin+<sha>"). The panel shows "Updated to <sha> (from <old>)" and "Pending: <sha>".
- Download only when the sha differs; keep the current and previous bundles and delete older ones.
- CI (pages.yml): after the website build, run build:native, zip dist-native into dist/ota/dev/v{N}/<sha>.zip, write the manifest, and carry the previous ~2 zips forward (fetch the live manifest) so a download in progress never gets a 404. Make this step continue-on-error: the website deploy must never be blocked by it. The PQ_TEST build never goes into a channel.

## Acceptance
AC1 An APK built at sha A, after a new bundle B is published: label = B after ≤2 cold starts; an offline launch still works on the last good bundle.
AC2 A broken bundle (throws before render) rolls back automatically within 1 launch; the panel logs it.
AC3 The nativeApi gate blocks an incompatible bundle.
AC4 No request to capgo.app or any host other than Pages (proxy/log check).
AC5 Checksum mismatch → the bundle is discarded.
AC6 The disabled and reset flags work; "Reset to built-in" works.
AC7 Drafts and localStorage survive an update (same origin).
AC8 The label shows the running bundle sha.
AC9 The Pages website deploy is unaffected when the OTA step fails.
AC10 Emulator CI (android.yml) covers AC1–3, 5 and 7, using a debug-only build flag that points the OTA URL at a local server or a test channel.
AC11 Website unchanged: qa/back, qa/exports, qa/nativesave, qa/feed pass; the web bundle has no updater code.

## LATER
Bundle signature (before Play), a "stable" channel promoted by workflow_dispatch, delta updates, waiting for Wi-Fi or asking before a ~12 MB download on mobile data.

## Runbook (operators; lead #3, from Review DA rounds 1–2)
- **How updates reach phones:** every push to main that changes app paths (src/, public/, index.html, package*.json, vite.config, tsconfig, native-api.json, OTA scripts) packs a new bundle under `ota/dev/v{NATIVE_API}/` on Pages. Docs-only pushes ship no bundle; the live `ota/` tree is carried over byte for byte. Phones download in the background and apply only at the next **cold start** (never on leave/return: the photo picker and share sheet count as "leave" on Android 14+).
- **First publication:** after the merge, run pages.yml by hand (workflow_dispatch on main) with `ota_flag=none` once. Normal pushes refuse to run when no live manifest exists, so the kill switches can't be silently dropped.
- **Kill switches** (workflow_dispatch on main, `ota_flag`): `disabled` = phones stop fetching and discard pending downloads; `reset` = phones go back to the bundle built into the APK at the next cold start; `keep` (default) = leave the switch as it is; `none` = clear it.
- **Roll back a bad release:** push a **revert commit** (a new, newer commit), or set `reset`. Never force-push an older commit to main: its commit time is older, so phones ignore it.
- **If the OTA step fails in CI:** the site still deploys, and the live `ota/` tree is carried forward unchanged; phones stay on what they have. Re-run the job.
- **Only main publishes.** Dispatches from other branches don't pack or carry bundles.
- **Native changes** (plugins, Android code) bump NATIVE_API; old APKs then ignore new bundles and the owner must install a new APK.
- **A build without git fails** (`npm run build:native` needs the commit time to tell newer bundles from older ones; CI sets `PQ_COMMIT_TIME` only for the emulator test).
- **Other branches:** a dispatch off main packs no bundle, but its deploy still copies the live `ota/` tree unchanged (otherwise that deploy would delete it).

## Built (merged 8aa6cc5, 2026-12-15, from feat/ota-2 @ b0d3a37)
src/platform/ota.ts (+ ota-web.ts stub for the website), scripts/ota-pack.mjs + ota-mirror.mjs, pages.yml ("Did the app change?", pack main-only, carry-only fallback, ota_flag dispatch), android/ci/ota.sh on API 34.
Apply only at cold start; kill switch deletes pending bundles + persisted switch key; 3 failed downloads per sha then stop; superseded pending pruned; commitTime required (build:native fails without it).
Not tested: real Pages download over mobile data, real phone cold-start apply, host-set assertion (B-023).
## Review DA findings + resolution
Review DA session_01DKV8rjiMhBBB9iBfZ33AGG, 2 rounds. R1 MUST: mid-session apply on Android 14+ background (photo picker) → cold start only; docs-only pushes shipped 14 MB bundles → path filter; OTA-step failure wiped kill switches → carry-only mirror. R2 MUST: kill switch vs already-downloaded bundle → delete pending + switch key; branch dispatch shipped branch bundle → pack main-only. Later: B-022, B-023.

## Owner phone test (2026-12-15) PASS
APK from run 49481346012 installed, label 8aa6cc5 → full close + reopen → label aa7e191 (latest main app bundle, newer than a496ada because wave 0 merged meanwhile). OTA works end to end; future app changes reach the phone on the next cold start, no reinstall.

## Gotchas
- **appReadyTimeout** (capacitor.config.ts, read from the APK's own config, not from the OTA bundle): 20000 in the shipped app from APK v4 (10000 before), 30000 in the emulator-test build (PQ_OTA_TEST=1). A new bundle has this long, counted from the page reload, to reach Home's first frame and call notifyAppReady. Measured reload to ready: about 8 s on a CI emulator (2f23919, 32fccf5), 5.7 s on a fast one, 12 s or more on a slow runner (run 50500733526), so the old 10 s was a coin flip.
- **A rolled-back bundle is skipped forever.** The plugin marks it failed, and ota.ts then logs "bundle <sha> failed here before: skipped" and never fetches that sha again. A good bundle that was only slow once is lost the same way, until a newer commit (a new sha) is published. In an emulator run a single "never ready on bbbbbbb" followed by "failed here before" lines in every later AC means one slow start, not many bugs: look at the first one.
- Changing appReadyTimeout needs a new APK (it is APK config), not a bundle.

## Start-up faults fixed, 25 Dec (branch fix/ota-start)
On a downloaded bundle Capacitor loads the page twice at a cold start, and the native `coldStart` flag goes to the first page only. (1) A page now leaves a note (`postique.ota.starting`, 60 s) before it asks and wipes it when its start step is over; the page that replaces it does the step instead. (2) `RESET_KEY` is cleared only once the built-in bundle runs. (3) The built-in bundle is known by its id `builtin`; its version is `0.1.0+<sha>`. (4) The manifest is asked for once more, 5 s later, when nothing answered. All in the web layer: no new APK, but the fix works for the starts AFTER the phone has this bundle. Test: `scripts/ota-start.test.mjs`.
