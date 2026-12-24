# Customer love: Hide a line, clean frame (branch fix/chat-cover)

- **Hide a line** (Items, beside Replace): `creator/panels/hideLines.tsx` shows the kept part of the screenshot at screen width. A tap covers a line, a tap on or just beside a cover shows it again; Done or Back closes. Covers live on the photo as `Img.covers` (shares of the whole picture), next to `cut`, so they follow crop, format, draft and Undo; Replace clears them.
- Line finding is pixels only: `engine/doc/chatlines.ts` (`lineAt`, `firstLine`, `wallOf`). `fxImg` paints each cover as one flat block of the most common colour there, before any frame sees the picture.
- **Blur the first line** finds the first row with text, and the note says when there is none. A small centred date chip above the name is blurred together with the next line.
- **Frame**: the `chatFade` plugin is gone. `photo` layers have `fade: true`: both ends fade into the chat's own background inside the frame's window (`fadeEnds` in `engine/doc/draw.ts`).
- Top / Middle / Bottom and the "places the photo itself" note are gone from Items. A draft saved earlier with Middle or Bottom keeps it, with no control to change it.
- A photo taken to another design with "Start with your photos" loses its covers, like its cut.

## Verify
`node qa/chat-cover.mjs OUT` (`PART=light`, `dark` or `ui` runs one part). Frozen designs: `CREATOR=1 URL_A=<main> URL_B=<branch> node qa/same.mjs`: only cr-love and cr-love-status916 differ.
`qa/undo.mjs` fails its "slow phone" picture check here on main too.
Pictures: branch `design/chat-cover`, `chat-cover/before` and `chat-cover/after`.

## Not checked
Real phone, Android app, real WhatsApp screenshots (photo wallpaper, emoji, links, replies), a saved Status video with a cover, Hindi screens, 360 px wide, non-Creator templates in `qa/same.mjs` (no shared code of theirs changed except the shade key).
