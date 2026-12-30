# Gotchas (lasting lessons; open when you hit one of these areas)

## Sessions
- `create_session` source_revision: a full 40-character sha or a branch name. A short sha fails at start (ref_not_found) and the session sits PENDING. A clone may be stale if a push races: tell the child the exact sha.
- Sessions guess their own tokens 40–90K too low; `context_usage` reads 0 mid-turn. Measure (START.md "Rotation"). Fix rounds go to a FRESH builder.
- Children sometimes stop and wait for a "go". Brief them "never wait for a go"; look for status_bucket=blocked at every check-in.
- "Done" reports sometimes go to the previous lead: check `list_sessions` children too.
- Force-pushes are blocked: add commits or push a new branch name, never rebase + force. Branch deletion is refused from sessions (403).
- One QA suite at a time per dev server, and no edits under a live one: both give fake timeouts. Separate servers in parallel are fine.

## CI and deploy
- Push to main = production deploy (Pages, ~1 min) and, if app paths changed, a new OTA bundle to every phone at its next cold start. Rollback = revert commit or `ota_flag=reset`; never force-push an older commit.
- After every merge check BOTH workflows (Pages + Android debug APK), and that `ota/dev/v<N>/manifest.json` has main's last app commit.
- android.yml cancels in-progress runs per branch: only ONE session dispatches CI on a branch. Docs-only pushes don't trigger it.
- NATIVE_API bump: the OTA channel path moves (`ota/dev/vN/`), and the first Pages run fails to pack: dispatch pages.yml with `ota_flag=none`. CI scripts must not hardcode the version.
- Emulator flakes (Play services restart kills the app: smoke, save, sharein): re-run failed jobs once; prove a regression with the same sha on two runs before blaming code. `smoke` has hung at emulator boot since 2026-12-17.
- notify CI: the test APK must not take the live OTA; lock-screen checks run on a tall screen.
- `touch` CI job: a system notice ("Enable Google Play services") can drop over the app and take the taps, so touch.sh switches pop-up notices off. Look at the pictures before blaming the app.

## Touch and keyboard
- `pointercancel` carries clientX/clientY 0: never read a distance from it. The browser sends it when a slanted swipe becomes its own scroll.
- Android can lose a finger-up. A gesture must not wait for it: the next first finger, blur, app hidden and unmount end it (`useAbandon`).
- Count a swipe from the slide it began on, not from where the strip is now: a quick second swipe starts half-way.
- CDP touch: a flick is only a flick when the finger events are sent without waiting for each answer.

## QA and review pages
- Never edit `src/` while a browser suite runs on that dev server: the page reloads in the middle and the run is worthless.
- qa/same and qa/exports need the dev server (harness.html), not vite preview.
- Mockup and shot files never on feature branches or main (public, size): design/* branches only.
- Review pages: check popovers and menus inside horizontal scrollers for clipping before sending to the owner.

## Owner preferences
- One message per finished thing; done or blocked only; questions batched (≤4) with a recommendation; say "created/updated", never "published". Think deeply before showing plans.
- New features need the owner's OK before main. Small fixes: one review round at most.
- (22 Dec) The Counter worker deploy hung 6 h and was cancelled on every run from 16 Dec: trending tests read the repo's own "off" block file, failed, and left a test server open, so `node --test` never ended. Tests now use their own file, servers are unref'd, the job has a 10 min limit. After a release check worker.yml too, not only Pages.

## From small faults round 2 (28 Dec)
- The hidden copy that measures the panel's height has the same class names as the real panel: look things up inside the real one. A measurement must not depend on which tool is open or on thumbnails that arrive late.
- `slidesOf` makes the end slides anew on every call: compare them by id, never by object.
- `qa/drafts.mjs` runs only on a built site (`vite build` + `vite preview`); `qa/save-now.mjs`, `qa/first-save.mjs` and `qa/small-editor.mjs` only on the dev server (they import `/src/...`).
- `qa/design-engine/words.mjs` needs `URL` with a slash at the end.
- A tap on a template opens its page, not the editor (D-133). Checks that expect the editor run with `VITE_TPL_PAGE=0` on the dev server, or `PAGE=0` for `qa/drafts.mjs` and `qa/drafts-back.mjs` on a built site.
- An emulator step that talks to the app over DevTools must call its own `connect()` first: a forward left by an earlier step is not there.
- The app logs "screen home" for the template's page too. A test that must know which one shows asks the page (`.tp` or `.home`). Seen as "back on Home did not minimize": the app was right, the test pressed back one time too few.
- A copy of a photo kept by the engine (toned, cut, blurred) must be dropped when the sample photo behind it finishes loading: register it with `onRepaint` (`src/engine/repaint.ts`), else the drawn stand-in stays. Check: `qa/design-engine/samples-slow.mjs`.
- Never remove a draft while Home can already show it: a tap in that moment opens the post without its photos and stores it so. Remove before Home first reads the drafts, and only when no other tab has an editor up.

## From the second first-time check (30 Dec)
- Two testers who know nothing of the code found more in an hour than the suites: suites only repeat what we thought of. Do it again after each larger change.
- `Saver.jobs` holds the whole draft, photos too: a job added for one small thing must be taken out again when it is done.
- A check that waits for faces can fail when other browsers run beside it (the app turns the press down when faces are late): run that part alone, do not loosen it.
- A copied `node_modules/.vite` or two dev servers sharing one can load a module twice ("Mediabunny loaded twice"): delete it before starting.
