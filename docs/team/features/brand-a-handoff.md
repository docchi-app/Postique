# Brand builder A: handoff (part A, branch feat/brand-a, code at d43170b)

**Done:** A1-A7, A9 by local check (icons seen at 24/48/180, `npm run build`, `build:native`, `gradlew assembleDebug`, `native-api.mjs`).
**Built, never run on a device or CI:** A2, A3, A8 (`android/ci/launch.sh` + `launch.py`; the .py tried only on a synthetic video).

**Left**
- Plan DA findings (they come straight to the builder): take a MUST when its evidence holds and it stays in the spec and design.
- simplify + code-review skills, qa scripts.
- Notification shade shot in the launch job (skipped).
- Check A3 against C's side (`index.html` on feat/brand-c): the `pq-launch-gone` listener must be added before `painted()` is called.

**Know**
- `brand/make-icons.mjs` imports `src/brand/mark.ts` (C's file): runs only once C's is in the tree.
- Launch frame = native overlay (`LaunchPlugin.java`) until `painted()`, 3 s at most.
- The launch CI job fails until C's page calls `painted()`.
- Gradle here: SDK from Google's command-line tools; Maven Central answers 429, so use an init script pointing at maven-central.storage-download.googleapis.com.
- After any change under `android/` (not `android/ci/`): `node scripts/native-api.mjs --update`; nativeApi stays 5.
