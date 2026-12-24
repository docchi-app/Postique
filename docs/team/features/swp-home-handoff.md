# Start with your photos, slice S5 (Home to the open post): handoff
Branch `feat/swp-home`. Code: `src/ui/StartPhotos.tsx` (picker, job, screen), App.tsx (`startPhotos`, `stopStart`), Home.tsx (`.starts`).
- The job is what `opening` holds in App, so Back, Stop and other opens treat it as an open. One history entry.
- Saved at once: `savedDraft` is the post without photos, so the normal first save starts by itself.
- **For S6:** `Choosing.lost` already holds the files that did not open. Give `lineOf` `nulls: 0`, or row 1 counts them twice. `again` starts as `{ k: 0, shown: [order] }`. The ranking is cancelled after opening: call `chooseDesigns` again.
- **Today, no single is live:** 1 usable photo = Home, "Pick 2 or more photos." + Pick, also when several were picked and 1 opened. 2 photos should open a carousel (not run in the browser).
## Differs
- New words in `swp`: home, homeSub, stay (en, hi). The Hindi needs a reader.
- Look A: the song card lost its covers and second line; `heroSub` is gone.
- In the editor the first Back closes the open panel, as in every post; the second is Home.
## Checked
home-start against the base: the same within the noise (3 runs). tsc, build, node tests (23, 7, 6, 6), `swp-home.mjs` 28 of 28 (35 s), music-home 24 of 24. Looked at: Home en + hi, arranging hi, post en.
`home-tabs.mjs` crashes at its start (`__NATIVE_BUILD__`), on the base too; its new lines never ran.
## Not checked
Real phone, 20+ photos, app in the background, notification tap while arranging, creator-a.mjs, code review skills. Pictures are not pushed: `node qa/design-engine/swp-home.mjs <folder>` makes them.
