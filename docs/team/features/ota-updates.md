# Over-the-air web updates (Android app)
Status: building · Tier: T2 · Branch: feat/ota · Report to: session_01DKV8rg8Y8HYnRCZycSHkqx

## Why
Owner (2026-12-15): "Every change needs a new APK?" The app ships its own copy of the web build (dist-native), so website deploys never reach it. The owner chose OTA updates.

## Plan (Plan DA session_01DKV8ribomUFtLXBCwELF5y, D-027)
- Use @capgo/capacitor-updater pinned to ~8.54 (the 8.x line for Cap 8, MPL-2.0) in self-hosted manual mode with every Capgo cloud call off: autoUpdate:false, statsUrl:"", channelUrl:"", updateUrl:"", directUpdate:false, resetWhenUpdate:true, appReadyTimeout ~10000.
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

## Runbook (builder's notes, 2026-12-15)
- **How it works now:** the app downloads the newest bundle after Home renders (status "pending") and switches to it only at a cold start (new app process, before React). Leaving the app, a photo picker or the share sheet never reloads the page. A bundle that has not said "ready" 10 s after Home's frame is rolled back by the plugin; its sha is remembered and not fetched again. 3 failed downloads of one sha: given up.
- **First publication:** run the Pages workflow by hand once with `ota_flag = none`. A normal push refuses to publish when the live manifest is missing (it might be a lost kill switch) and just deploys the website.
- **Only `main` publishes.** Other refs deploy the website only and keep the live `ota/` folder as it is.
- **Docs-only pushes** (nothing under src/, public/, index.html, package*.json, vite.config.ts, tsconfig.json, native-api.json, the ota scripts) publish no new bundle; the live `ota/` tree is copied into the deploy unchanged (`scripts/ota-pack.mjs --carry-only`). The same copy runs if packing fails.
- **Kill switches** (workflow_dispatch `ota_flag`): `disabled` = stop updating, `reset` = every app goes back to the web build inside its APK at its next cold start and stays there, `none` = clear them, `keep` (default, and every push) = leave them as they are.
- **Rolling back a bad bundle:** either revert the commit on main (the revert is a newer commit, so phones take it), or dispatch with `ota_flag = reset`. **Force-pushing an older commit to main does NOT reach phones**: the app only takes a bundle whose commit time is not older than its own.
- **Native changes:** edit anything under android/ or a Capacitor/Capgo plugin version -> bump `nativeApi` in native-api.json and run `node scripts/native-api.mjs --update` (CI fails otherwise). Old APKs keep reading their own channel (ota/dev/v<N>/), which every deploy carries along.
- **A build without git** fails (`npm run build:native` needs the commit time).
- **Emulator test** (android/ci/ota.sh, job `ota`): if the emulator's Play services restart and stop the app, the script starts it again and prints a "note:" line.
