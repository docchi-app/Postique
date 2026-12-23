# reel-fixes hand-off (branch feat/reel-fixes)
Done, tsc clean, seen only on engine frames (`qa/reel-fixes.mjs`, 13 cases, 0 errors):
- Item 1, code read only: cuts were wrong in one caller, `Editor.setReel` (now passes photos + creator). `evenPlan` keeps the length, so `reelSeconds`, `lengthSeconds`, `lengthPlan` are right without them. LiveCanvas, exportVideo and Creator share pass the full input.
- Item 3 a-e: `reelLayers` + `reelNames` (draw.ts), `endLayers` (endslots.ts), `beatWord` min size, Photo size hidden for Full bleed (look.tsx `sizeless`).
Not done:
- 1: real MP4 with 5 products + song against the preview. Also `SectionPicker fills` (MusicPanel) reads `reel.motion`, not Look Motion, and still marks rolls that `evenPlan` drops.
- 2: editor on a phone (360/412, en/hi, sheet closed/half/full); nothing opened yet.
- 3, to judge: last page names are small (max 42, 56 for two); at S its photos sit at the foot of the cell (gap above); 5 products give flat right-hand photos. One-line names pull the price up a line. Benefit words beside the price, Full bleed, no WhatsApp line, centred, Hindi: not looked at.
- 4 (real photos, 1/2/3/5, few beats, no song, still, Home card), 6 (every suite, vite build, beat-marks on main): not started.
- cr-reel-status916 shares this layout: check it too.
