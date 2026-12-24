# First-time user walk, Personal side (tester A, 2026-12-24)

Build of branch `da/first-user-a` (same app code as main ea007028), `vite preview`, Playwright, touch, 390x844; 360x640 in English and Hindi. No app code changed. Ordered by how much it bothers a user.

| # | Screen | Taps | Expected | What happened | How bad | Likely file |
|---|---|---|---|---|---|---|
| 1 | Home, website only | Have a draft; tap ⋮ on the Continue editing card; press the phone's Back | The menu closes | The app is left (blank page). The draft stays. Android app not affected by my reading of the code: its back button closes overlays first | annoys (web) | `src/App.tsx` onPop: with no editor or Settings open it never calls `closeTopOverlay()` on the Templates tab |
| 2 | Editor, 360x640 | Start with your photos, 3 photos, look at the post | Slide chips 1 2 3 + − fully visible | The bottom panel covers the lower part of the whole chip row (chips at y340-384; in the pictures about half is hidden). The line above stays visible | annoys | `src/ui/Editor.tsx` (panel height on short screens), its CSS |
| 3 | Editor, Photos | Dabba, add 4 photos, tap photo 1, tap "⇄ Swap" | I then choose the other photo | Photo 1 changes places with photo 2 at once. To swap 1 with 4 the label gives no way | annoys | `src/ui/Editor.tsx` ~2430: `swap(sel, next)` |
| 4 | Editor and Save sheet | Dabba (7 slides), add 4 photos; look at tray and slides; Preview, Save to phone | One clear answer to "what happens to the 2 empty spots" | Tray shows photos 5 and 6 as "Sample", the slides show grey circles with +. Sheet says "2 spots are still empty · Empty pages are left out. Empty spots repeat your photos.": two rules in one breath, and 7 slides become "5 images" with no word on which | annoys | `src/i18n.ts` `repeatNote`, save sheet, tray tiles |
| 5 | Editor header, Photo dump story | Open it (header "0 of 4 photos"), Add, pick 2 photos | Header and Add tile agree | Header "2 of 3 photos", Add tile "2/4", tray shows only 3 spots | annoys | `src/ui/Editor.tsx` (the two counts), that template's spots |
| 6 | Editor, Reel from Start with a song | My songs, pick a file, Use this song, open Ek Dor, Music: look for a way to take the song off | "Remove" or "No music" | Only "Change", which opens a sheet titled "Add music". No remove seen; the sheet only has a pick callback in code. May be intended for Reels | annoys (if not intended) | `src/ui/Editor.tsx` `AddMusicSheet` use |
| 7 | Editor, Photos | Tap a photo in the tray | See all I can do with it, "Remove" included | The row is wider than the screen: "Replace, Auto, Top, Centre, Bottom, ⇄ Swap" show; "Remove" is off the right edge with nothing clearly saying to slide | annoys | `src/ui/Editor.tsx` photo tools row |
| 8 | Editor header | Start with 3 photos; open Ek Dor; open Photo dump story | The design's name | "This is the o...", "Ek Dor: the ...", "Photo dum...": cut at 390 wide while Undo, Redo, restart and Preview take the room | polish | editor header CSS |
| 9 | Editor, Words | Dabba, Words | Know what each control does | "A− A+ Remove" and a bare slider: nothing says what "Remove" removes (next to a size control) or what the slider is | polish | `src/ui/Editor.tsx` words tools |
| 10 | Editor, Colour | Dabba, Colour | Colours to choose from | One unnamed swatch, nothing to change | polish | colour panel: hide the tab or say "one colour" |
| 11 | Home, Personal | Scroll to find a kind of post | Some way to narrow 49 templates (occasion, photo count, Reel) | No filters on Personal; one very long list (about 8700 px at 390 wide) | polish | Home |

## What was good
Start with your photos gave a finished post for 1, 2, 3, 7 and 12 photos, each with a plain line about the order, no page errors seen.
A draft survived a reload; opening it repeatedly and a double tap left one draft; delete had a working Undo.
Adding a 4th photo to a full 3-photo post added a slide and offered Undo; removing a slide did too.
The soft-photo "!" explains itself in plain words; the save sheet names sizes and empty spots before making files.
Hindi at 360x640: Home, editor, save sheet and "ready" screen read without cut-off words that I could see; Back closed the save sheet to Preview.

## Not checked
Real phone, real faces, iOS, the Android back button, Creator side. Online songs (no internet here): only my own generated file; choosing a different song was not done.
Moving or zooming a photo (drag, pinch); typing words, second line, dragging words, changing size; applying a Type; View chips (Story, Status, Reels).
Saved files were not opened; only one "Make 4 files" run (Hindi); Slides only / Video only not tried. Tapping during a load; Back at every sheet (only draft menu, editor panel, save sheet, Add music, Drafts).
Before/after (Then / Now): photos added only. A single-post template from Home: not opened (a single was seen only through Start with 1 photo). "Another design" tried once at 3 photos; "Arrange again" once (button turned into "No other order fits as well", seen once, so not listed above).
