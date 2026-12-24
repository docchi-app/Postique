# First-user test, Creator side, part 2 (tester B2, 24 Dec)

Build of main (414cf68), `vite preview`, Playwright Chromium, 390x844 touch, English. Creator on, shop "Meena Sweets" (Food). Chat screenshots drawn in a canvas (made-up names and number); repo sample photos; songs served from the repo's `music/v1` test files; own song a 20 s WAV. Found, not fixed. Continues `first-user-b.md` (not repeated here).

"Seen" says how often: the rows in the first table were each seen at least twice.

| # | Screen | Taps | Expected | What happened | How bad | Likely file |
|---|---|---|---|---|---|---|
| 1 | Customer love, saved picture | Creator > Customer love > + on the card > chat screenshot with "Call her on 98765 00000" in a message > Share > Photo instead > Save (light chat, then dark) | The number is hidden, or there is a way to hide it | Number fully readable in both saved pictures (dark one with "Blur the first line" on). The only hand controls are "Blur the first line" and "Cut the top"; neither can cover a line in the middle. The small note warns about names, not numbers. Undo does bring back a cut | blocks (privacy) | creator/panels/items.tsx, engine/doc/photofx.ts |
| 2 | Customer love, saved picture | Same as 1, open the saved file | Clean frame | Pale straight-edged bands run across the scalloped frame at top and bottom; the last message ("...best shop in town") sits under the bottom edge (both saves) | annoys | templates/plugins (chatFade), engine/doc/chatLayouts.ts |
| 3 | Customer love, Items | Add the screenshot, look at the row beside Replace (light and dark) | All choices visible, or none | "This design places the photo itself" sits beside Top / Middle / Bottom. Only Top is on screen; Middle starts at x=381 of 390 and Bottom at 467. The row scrolls sideways with no hint | annoys | creator/panels/items.tsx, styles.css |
| 4 | Product reel, Music | Product reel > add photo > Music (a song is set) > Change | A way to take the song off ("No music") | Neither the Music panel nor the Change sheet has one. Only another song can be picked | annoys | ui/Editor.tsx, music sheet |
| 5 | Product reel, Music with own song | Music > Change > My songs > Use (20 s song) > tap Short, then Long | "Starts at" matches the box | Label reads "Starts at 0:11" for both Short (8 s) and Long (18 s), while the box moves to near the start for Long. 0:11 + 18 s would pass the end of a 0:20 song | annoys | ui music section (Editor.tsx) |
| 6 | Customer love, Music tool | Customer love > Music (also seen with Add music tapped) | No Music tool on a still post, or words that fit it | "Music plays in Reel and Story" and "photos change on a fixed 0.8 s timer" on a one-picture Post 4:5 / Status 9:16 that offers neither Reel nor Story; a large Add music button opens the full song list | annoys | ui/Editor.tsx |

## Seen only once (not confirmed)
- "Blur the first line" turned on made no visible change on the dark chat (the top strip of the cut picture was empty chat background). An owner may think it hid something.
- Words tool: tapping the word "Price" (not its switch) turned the price off; the field then reads "Hidden - tap to add".
- Music tab > song > Use this song (Creator mode): the first cards in "Templates for this song" are Personal templates (Twelve frames, Ek Dor, Photo dump). The list was not scrolled to the end, so Product reel may be lower.
- The song sheet shows "0:37" at the top and "0:30" beside its player.

## What was good
- Music tab: a preview plays; leaving the tab stops it. Own WAV added, "Beat found: 120 BPM", listed under My songs; chosen in a Product reel and still there after leaving and reopening the draft.
- 5-product reel saved: 1080x1920, 18.0 s with sound, Photo size L, Motion None; all five photos shown, last page a grid of all five; empty product names not printed.
- Before/after Reel (sweep split) saved: 1080x1920, 9.2 s with sound; no round slider handle in the file, only the dividing line. Side by side preview shows no handle.

## Not checked
Token limit. 1-product reel saved file (B saved one). Prices on all five products. The preview play/pause button. Last-page options. Before/after Side by side saved file, and Reel without music. What Top / Middle / Bottom do on a chat picture. Undo of the blur switch. Long length in a saved file. Status with a song. Downloading songs over a real network. Hindi. 360x640. Real phone, Android app.
