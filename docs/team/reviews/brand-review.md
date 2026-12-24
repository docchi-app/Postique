# Brand review (feat/brand @ c75d563c against main), 25 Dec

**NO-GO until M1 is fixed and seen; then GO with the release steps in M2.** Hide-join itself was not reviewed here.

## MUST
**M1. Everyone with a saved draft sees a broken opening, at every cold start.** `src/brand/opening.ts:308`.
The green slide flies halfway to the button, then the screen cuts to black, the name "postique" comes back and fades out.
- Seen in 6 of 6 cold starts at normal CPU (390x844 and 360x640, default flags, a draft made in the editor). Without a draft it is right.
- Cause, measured: the drafts list is waited for 1000 ms at most. Home's first draw blocks the page longer than that, so the limit fires 100 to 130 ms before the list is read (6 of 6). The slide is aimed at the button at y 64; the row then moves it to y 206; the check before take-off undoes part two, and the name and the black ground come back at full strength.
- Reproduce: make a draft, close the page, open it in a new page of the same profile. Or `node qa/opening-ends.mjs <url> "draft row above"` (with a trending/v1.json on the server): red 5 of 5.
- Tried in a throwaway copy: limit 3000 and waiting until `.home .dc` is there: right 6 of 6, about 0.35 to 0.6 s longer. Limit 1000 with the wait for the row alone: still wrong 6 of 6. At 4x CPU not tried with the 3000 limit.
- Also change the undo path: when part two is undone after the name has folded, do not show the name again.

**M2. Release steps (nobody can choose `ota_flag` on a push).**
1. Plain push to main: the website is deployed with the new code. "Web update for the Android app" FAILS (`scripts/ota-pack.mjs`: no live v5 manifest and flag keep). That step may fail, so the run can still be green. v3 and v4 are copied unchanged, v5 stays 404. Run here against the live channels: exit 1, then "carried 2 live channel(s)".
2. When that run has finished, start pages.yml by hand on main with `ota_flag = none`, once. Not keep (fails again), not disabled or reset. Check that `ota/dev/v5/manifest.json` answers 200. Until then a new APK works, but gets no web updates.
3. No other app push until that run is done: a push cancels a run in progress.

**What an installed app (nativeApi 4) sees after the push: nothing new.** It reads only `ota/dev/v4/`, which stays at 522fea3. No new icon, opening or loaders, no message that a new APK exists, and **Reels, music and Hindi stay visible there**, because hide-join is in the same push. No later web fix reaches it either. If old installs must get the hiding: push feat/hide-join alone first (it is still nativeApi 4), let its run finish, then push brand.

## SHOULD
- **S1. A font host that hangs (not refuses) keeps the app from starting.** `index.html` stylesheet link before the module script. Font host never answering: the mark for 10 s, then an empty dark page, still empty after 16 s. Main is empty for the same 16 s, so this is not new. Host answering after 6 s: Home after about 8 s on both. The link should not block the script (for example media="print" until loaded).
- **S2. Launch CI on this commit is red** (run 51664932573: API 34 and 30; 28 and 24 green).
  - 30: test fault. The tap landed on Settings (after.png); all other starts there were right.
  - 34: after the activity was made again in the same process, the launch frame stayed 2994 ms after painted(). It does come off; taps do nothing meanwhile. Not explained; look at it on the owner's phone.
- **S3. `qa/loadersheet.mjs` stops at its own Cancel step** (`.kinds` not there in 15 s, 2 of 2). A separate check of Cancel worked, so why the script fails is not known.

## LATER
- L1. `index.html` starts the opening 1500 ms after painted() even if the launch frame is still up. With a fake PQLaunch that goes off at 5 s, the opening was over before that. The brand-a hand-off saw 2.7 s on an emulator, so a slow phone can miss the start of it.
- L2. App code that never loads or crashes: mark for 10 s (never loads) or 8 s (crashes), then empty. On main: empty at once.
- L3. After Cancel the loader goes on ("Slide 4 of 5") until the slides are done, 1 to 4 s. Main does the same.
- L4. At 4x CPU with a draft, Home moves down 142 px after the opening is gone (3 of 3). Not compared with main.
- L5. By reading only: a waiting web update is applied at a cold start by a reload, which cuts the opening; the reloaded page gets mode "skip".

## Time from start to a usable Home, median of 5, alternating, no draft
| CPU | main | brand |
|---|---|---|
| 1x | 0.55 s (0.51-0.62) | 1.80 s (1.79-1.81) |
| 4x | 2.15 s (1.71-2.30) | 2.27 s (2.22-2.50) |

"Usable" = cards drawn and no opening on top. At normal speed the opening costs about 1.25 s; a tap skips it. It did not make the app itself slower: blocking time 186 against 242 ms at 1x.

## Checked and right
- Opening in Chromium: app code 4 s and 12 s late, fonts refused, no Web Animations, no timeline, reduced motion, storage blocked, no animation frames, address with a hash. Each reaches Home.
- Tap, Back (early, late, twice, after it), turned phone, button off screen, Creator setup, music off, first start: `qa/opening-ends.mjs`. "Back" was 9 ms over its limit once, then right twice.
- Website without PQLaunch. Fake PQLaunch: play, skip, never gone, dy() fails, no mode().
- API 34 recording looked at: launch frame to opening to Home, no black frame seen; the mark moves at most 1 px (28 to 34 not all looked at).
- Save sheet: two saves in a row (loader each time, 3 files each), a save that stops halfway and its retry, failed save, refused permission, cancelled and failed share. Buttons come back, no page errors.
- `qa/nativesave.mjs` has 4 red discard-prompt checks; the same 4 are red on main.
- `covered` in Home.tsx, seen.ts, back.ts, store.ts: read, no fault found. seen.ts and back.ts also through opening-ends.
- Loader pictures are 192 px wide, under 0.2 MB each (worked out, not measured).

## Not checked
Real phones. The launch frame on old WebViews. Real app to background during the opening. Real share-in, and notification tap beyond CI's mode "skip". Reload and Back to Home by browser navigation. The slow video path (`qa/slowcancel.mjs`), a full 10 s video on this build, memory during export. Loaders at 360x640. Website update over an old service worker.

## Added: fix/launch-ci @ 964eaf0c (cards wait for the launch frame)
**This diff: GO. M1 is NOT fixed by it** (fake PQLaunch, real draft: broken 3 of 3), so the verdict on the release stays NO-GO.
- Can the cards wait forever? No case found. `src/platform/launch.ts` ends the wait after 1.5 s at the latest, by a timer that needs no event and no animation frame. Without PQLaunch, or with one without mode(), there is no wait.
- Cards drawn in all 12 cases in Chromium: website, old APK, play, launch frame never gone, gone after 5 s, mode skip and never gone, reduced motion, font CSS refused, font files hanging, no animation frames, reload, page left and Back. Latest 2.8 s (font files hanging, its own 2.5 s limit), else at most 1.95 s.
- It explains S2's API 34 case: Home's cards in one long task before the first frame was handed over. Whether the emulator is green now: not seen here.
- LATER: if the frame is not handed over within 1.5 s, the long task starts under it and the old hold can come back.
- For "page left and Back", whether Chromium used its page cache or loaded again was not checked.
