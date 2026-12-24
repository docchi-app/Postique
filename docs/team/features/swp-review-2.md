# Second review of "Start with your photos" (feat/swp at e4455af against origin/main)
**No new must-fix.** One should-fix is new on this branch (N1), one is old and also on main (N2). M1, M2, S1-S4 of the first review are not repeated.
Desktop Chromium, 390x844, web and app builds with the fake Android shell. No real phone. Photos: places, food and things; hardly any faces.
Scripts: `node qa/swp-review-2-walk.mjs <url> <folder> <en|hi> <n>` and `node qa/swp-review-2-cases.mjs <url of an app build> <case>`.

## Should-fix
**N1. "Arrange again" drops a crop the person chose. Reproduced** (case `crop`).
5 photos, tap photo 1, choose Bottom, press Arrange again: the crop goes from `bottom` to `auto`. Toast: "Photos moved around". Undo is offered.
Dragging a photo holds it, choosing Top / Centre / Bottom does not (saved draft: no `held`). By the code, Another design then also replaces the post in place instead of making a new draft (not run).
The logic file (section 3) names only drag, zoom, swap, replace and spare, so this is a gap in the rule: the lead decides.
Where: the `crop-seg` control, Editor.tsx:2405 and :2951; `replaceChoice` in fromPhotos.ts sets `auto`. Smallest fix: wrap that change in `hold(..., slot)`, as Editor.tsx:753 does.

**N2. Photo deleted from the gallery while its post is open: export fails every time. Reproduced on this branch AND on main** (cases `exportGone`, `exportKept`, `plainGone`).
5 photos, post open and saved, files deleted, Save to phone: "Something went wrong. Try again." The same steps with the files kept: "Ready". Trying again cannot help, and nothing says why.
The draft's own stored copies are whole (5 of 5, right sizes), but the open post still reads the picked files.
Where: photo.ts:104 `decode(img.src)`. Smallest fix: when that fails, read the stored copy. Whether a restart cures the export: my run did not settle it.
Desktop files stand in for Android's gallery here; check once on a phone.

## Small
- **The toast "..., as a new draft. Your first one is saved." covers part of both buttons and the tool bar** (seen, English). Place it above the sheet.
- **The card moves about 12 px** when the line under it comes or goes (seen: 9 photos, before and after Arrange again). Keep the line's space.
- **The card is blank while its line and buttons already show**, 0.4 s after opening (seen, 9 photos).
- App killed about 0.3 s after Another design with typed words: two equal drafts (1 of 6 kill times). Already in the builder's note; nothing lost.

## What held
| Area | Result |
|---|---|
| Walks from Home, English 1, 2, 5, 9, 24 and Hindi 1, 5, 9, 24 | all reached the Preview screen, no page errors; pick to post 3.3 to 7.1 s with three browsers running |
| Reminder tap while arranging | the reminder's draft opens, no draft made from the photos; Back works as from Home (first closes the panel, then leaves) |
| App away 4 s while arranging | post open on return, one draft |
| Stop (double tap), Try again, Back, Try again to the end | right each time, no leftover draft |
| Double tap on Home, Arrange again, Another design | one picker; one step each |
| Another design with a typed word | word in both drafts, the old draft's data the same except its photo numbers (`raw`, `pick`), as designed |
| Another design with a replaced photo | the new photo is in both drafts; the old one keeps its hold |
| Two drafts sharing a photo | never: 0 shared, 0 loose. One draft deleted: the other keeps 5 of 5 and opens |
| Killed 0, 15, 40, 80, 150, 300 ms after the tap | every draft complete, no loose photos |
| Photos deleted while arranging | Home, "These photos could not be opened. Try others." |
| Photos deleted after opening | Arrange again and Another design still work; both drafts store full-size photos |

## The grey buttons
- **"No other design fits": reached** with 20 photos, then Add up to 36. Readable; a press does nothing, which is right. It does not say that fewer photos would help. At 30 it was still active.
- **"No other order fits as well": NOT reached** in 4 pairs or triples of normal photos and 16 tries with a tiny photo mixed in. It probably needs a cut face, which these photos do not have.

## Opening Home (home-start.mjs, 6x slower CPU, 3 runs a side in turn, nothing else running)
| ms | main | feat/swp |
|---|---|---|
| blocking time | 7125, 7710, 7819 | 7126, 7865, 7856 |
| first card | 510, 493, 509 | 453, 611, 630 |
| cards drawn | 3354, 3761, 3619 | 3032, 3904, 3813 |
| Settings tap answered | 4581, 5302, 5408 | 5272, 5775, 5454 |

Not measurably slower in blocking time or drawing. The tap was slower in all 3 pairs (46 to 691 ms); three runs cannot tell that from noise.

## Not tested
- "No other order fits as well" and "You placed them all" on screen; lines about faces, with real faces.
- Holding by drag, zoom or swap (only Replace was driven).
- Pictures looked at: English 2, 9, 24 and Hindi 5, 24 in part. The 1-photo walks and Hindi 9 ran but were not looked at.
- The walk stops at Preview. Export was finished only for 5 photos in English, as one file; its picture was not looked at.
- Storage failing half-way for a reason other than a kill; any real phone.
