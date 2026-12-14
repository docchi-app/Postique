# Native save to gallery + share (Android)
Status: live (merged af60607), owner phone test pending · Tier: T2 · Branch: feat/native-save · Report to: session_01DKV8rg8Y8HYnRCZycSHkqx

## Why
Owner (phone test, 2026-12-14): "video saving is not present right now." In the app, Share and Download only show the toast "Saving in the app comes in the next build" (src/engine/export.ts NOT_YET).

## Plan (Plan DA session_01DKV8rizEtkNxiiCANea6Us, D-025)
- @capacitor/filesystem + @capacitor/share (official, 8.x).
- A small custom Kotlin plugin GallerySaver.save({path, mime, name}) in android/app, with no npm package. On API 29+ it does a MediaStore insert into RELATIVE_PATH DCIM/Postique (IS_PENDING 1, stream copy, then 0, DATE_TAKEN now) and needs no permission. On API 24–28 it writes to the public DCIM/Postique and calls MediaScannerConnection.scanFile, using WRITE_EXTERNAL_STORAGE maxSdkVersion 28 with a runtime request.
- Images and video both go to DCIM/Postique, so Samsung Gallery shows a single album.
- Moving a Blob to native code: chunked writes, blob.slice(1 MB) → base64 → writeFile, then appendFile for the rest, into Cache/out/<batchId>/<name>. Never one big base64 call. Show "Saving… N%".
- Save: the plugin copies into MediaStore, then deletes the cache file. Share: Filesystem.getUri → Share.share({files}).
- file_paths.xml is limited to `<cache-path name="out" path="out/"/>`; drop the broad external-path. Make sure ACTION_SEND_MULTIPLE with mixed MIME types grants read permission on every URI (ClipData plus FLAG_GRANT_READ_URI_PERMISSION). Patch it if Share 8 does not.
- Cleanup: delete Cache/out batches older than 1 h at app start and when a new export starts (never right after share).
- UX: Download → "Saved to gallery" toast plus haptic(), then onSaved(). Error → "Couldn't save — try Share", draft not saved. Share dismissed → 'cancelled'; share completed → onSaved(). On native, never fall back to download. ExportSheet: drop `!isNative &&` around onSaved. On API ≤28 with permission denied → "Allow storage to save, or use Share". Hindi strings for all of these.

## Must
M1 Custom MediaStore plugin, no READ_MEDIA_* permission anywhere in the merged manifest.
M2 Chunked writes only.
M3 FileProvider limited to cache/out.
M4 A draft is saved only on success.
M5 CI proves the MediaStore entry and the hash.

## Acceptance
AC1 Download of N images and/or an MP4 puts them in DCIM/Postique, visible in Google Photos / Samsung Gallery, with toast and haptic.
AC2 Share opens the system sheet with all N files (WhatsApp gets all; IG gets the video or a Feed carousel).
AC3 A 20 MB MP4 saves without a crash on a 2 GB RAM emulator, byte-identical (sha256 of the MediaStore copy vs JS). Measure the peak memory.
AC4 Merged manifest: only WRITE_EXTERNAL_STORAGE with maxSdk 28, no READ_MEDIA_*. Android 10+ shows no permission prompt.
AC5 No discard prompt after a successful save or share; a prompt after cancel or error.
AC6 Cache/out batches older than 1 h are gone after a restart.
AC7 CI: emulator API 34 (plus one API 28 run if CI time allows). A debug-only test hook (window.__pqTest, stripped from release builds) saves a ~20 MB blob; check it with `adb shell content query --uri content://media/external/{images,video}/media` for DCIM/Postique entries with the right sizes. Share(3 files) shows ChooserActivity on top. Check `aapt dump permissions`.
AC8 Website unchanged (Pages build, qa/exports.mjs 5/5, qa/back.mjs passes); bundle grows < 3 kB gz on web (lazy-load native code).

## Owner phone checklist (after merge)
Album visible in Google Photos and Samsung Gallery; the MP4 plays with a thumbnail (faststart); WhatsApp chat and Status with 4 images and with the video; IG Story video and Feed carousel; discard prompt after Save, Share and cancel.

## LATER
IG direct share (needs an FB app id), iOS.

## Built (merged af60607)
- Java (not Kotlin: the app module has no Kotlin plugin) GallerySaver plugin: MediaStore DCIM/Postique on API 29+, plus a legacy public-dir path with scanFile; delete(uri) rolls back a partial batch. Chunked 1 MB staging into Cache/out; FileProvider limited to out/; cleanup >1 h.
- @capacitor/share 8.0.3 patched (patch-package): image/* or video/* when all files are one kind, otherwise */*.
- CI: save job on API 34 (20 MB MP4 + JPEGs, sha256 and size verified in MediaStore; ChooserActivity; dismiss → cancelled). The PQ_TEST hook lives only in a separate postique-test-apk artifact.
- The API 28 emulator run was dropped (stock image ships WebView 69), so the Android 7–9 path is compiled and reviewed but untested on a device.
- Review DA: no blockers; fix round 1 covered partial-save rollback, share MIME, a clean artifact and the nits.
- Owner phone checks are still open: album in Google Photos and Samsung Gallery, MP4 thumbnail, WhatsApp chat and Status (4 images, video, mixed), IG Story video and Feed carousel, discard prompt after Save, Share and cancel.
