# Creator R1: Plan DA, round 1
Target: features/creator-r1.md (lead draft v1, 5d31f9d). Evidence is file:line on main unless marked as a design branch.

## Risks, ranked
1. **Template model can't hold a "job".** `Template` has one `format` (story 360×640 or carousel 4:5) and `draw(DrawArgs)` gets only `accent` (src/engine/types.ts:178-250, :86-101). Creator jobs are multi-format, need kit + Look, and Share must export a format the user never edited. B and D would each invent this.
2. **NATIVE_API bump freezes every installed app.** OTA bundles are served per channel `ota/dev/v{NAPI}/` (.github/workflows/pages.yml:60) and a bundle that needs a higher API resets to the built-in one (src/platform/ota.ts:104). Any android/ change moves the fingerprint and CI forces a bump (scripts/native-api.mjs:41-50). Share-in in R1 = API-3 phones get no R1 and no Personal fixes until they install a new APK.
3. **Kit/Recent photos would be wiped at start.** `sweep()` deletes every photo whose draft record is missing (src/drafts/db.ts:183-188). Kit photos in that store vanish next launch; a `DB_VERSION` bump rejects while another tab holds the DB (db.ts:87).
4. **The Look sheet breaks half-detent geometry.** The half sheet is as tall as the tallest one-row panel, found by a ghost measure (Editor.tsx:1853-1875). A 4-row Look panel raises it for every tool and shrinks the card. `look`, `colour`, `type` tools already exist (Editor.tsx:196-200): Colour/Style would live twice.
5. **Fonts are missing.** The mockups use Tiro Devanagari Hindi, Mukta and Kalam (`_renderer/fonts.local.css` @ 4f8ec81; wordmark at tpl.js:44). The app loads only Anton, Instrument Serif, Caveat, Space Mono, Inter Tight, Geist, Unbounded and Anek Devanagari (index.html:13, src/engine/fonts.ts:6-18). Anek ≠ Tiro: K3 won't match and matra checks are void. Adding to `FACES` slows `fontsReady` for Personal too.
6. **HTML features don't port 1:1 to Canvas.** `textPath` ring text, blend modes, blur echo, drop-shadow, `color-mix`/`oklch`, DOM `data-fit`. Today's `ringText` is fixed-step, Hindi word-by-word (text.ts:463-490), not a fitted ring; "सिर्फ़ 3 बचे" is Restock's loud thing.
7. **The checker sees only text.** `textLog` logs text boxes only (src/engine/textlog.ts:12-14). check.js also needs photo/opaque rects and the loud tag. The watermark (draw.ts:261, 27 px bottom-right) isn't in the mockups and lands on bleed photos / outside safe zones.
8. **Hot spots.** Editor.tsx (2,612 lines), i18n.ts, App.tsx routing, draft codec, render.ts: touched by A, B and D.
9. **QA geometry doesn't cover the spec.** sheet-sweep runs 390×844 and 360×800 only (qa/sheet-sweep.mjs:18). X1 needs 360×640 + keyboard.
10. **No web manifest.** public/ has sw.js only: not installable, no share_target; Pages can't take POST (SW must); iOS ignores it.

## MUST (5)
**M1 B0 contract before any builder** (draft below). Builders don't edit types.ts, render.ts, codec.ts, App.tsx or i18n.ts beyond B0 stubs.

**M2 (superseded by D-071, see the addendum at the end)** ~~R1 ships OTA-only; Share → Postique moves to the R1.1 APK.~~ D builds the intake sheet (17/18/20) behind `Capacitor.isPluginAvailable('ShareIn')`, fed by a QA test hook. Native = ~60-line own `ShareInPlugin` (ACTION_SEND/SEND_MULTIPLE image/* on launch + `onNewIntent`, copy URIs to cache, JS `getPending()` + `shared` event); no community plugin. If the owner wants it in R1, R1 = NATIVE_API 4 and API-3 installs freeze: owner's call.

**M3 Fidelity by port, not rewrite.** Port `frames.js` path generators verbatim to `src/engine/frames-creator.ts`: they emit SVG path data, so `new Path2D(d)` clip/stroke works. Fonts: Tiro Devanagari Hindi, Mukta, Kalam loaded lazily on first Creator open (like `loadChipFonts`, Editor.tsx:417), self-hosted for offline native. OKLCH → hex in TS (no CSS oklch/color-mix). Ring text: draw straight offscreen, warp onto the arc in 1–2 px slices (shaping survives). Blur/shadows baked once per (photo, size, frame). AC: side-by-side diff sheet per template × kit × format (mockup | app export), Design DA signs.

**M4 Checker parity (`qa/creator-check.mjs`).** One Chromium page dry-runs every combination with `marks` logging (ink boxes via `measureText` actualBoundingBox per line, photo/opaque rects, loud tag, watermark); check.js rules 1:1 + label rule. Matrix comes from the same `Job.options` the Look sheet reads. 1,920 combos ≈ 5 ms each, ≤60 s; runs in builder QA and as one step in the existing Pages job (no new workflow, D-057). Long names (35 EN, 41 HI) in every slot.

**M5 X1 made provable.** Creator tools = Photos · Words · Look (+Music on a Reel); Colour and Type fold into Look. Half detent: **one row at a time with sub-tabs** (Style · Size · Frame · Colour) via `lookSubs` (Editor.tsx:1808), so the ghost-measured half height is unchanged; full = board 4's 4 rows. (If 4 rows at half: card ≥ the 0.377·vh floor, Editor.tsx:1890, at 360×640.) QA: sheet-sweep + 360×640 + Creator tools + keyboard pass (viewport cut to 55 %): last row reachable, no clipped text, ≥44 px, 16 px padding, scroller peek, no overlap; then audit-ui + phone-real shots of 21–32 and Share, EN + HI.

## SHOULD
- S1 Kit in its own IndexedDB (`postique-kit`, stores kit, photos, recent). Downscale photos on intake to 1600 px long side, JPEG q85 (about 0.4 MB, so 60 Recent ≈ 25 MB). Kit + Recent count against `MAX_BYTES` (db.ts:202) through a shared `usage()`. Recent goes first, Star and kit never. Exclude it from `sweep()` by construction (separate DB).
- S2 Colour from photos: take hue/chroma only and fix L per swatch (tint L≈0.95, mid 0.86, deep 0.30, as the mockups do), clamp chroma, and reject the skin/beige band only when another cluster has C > 0.06. Fall back to a palette per kind for 0 photos or all-beige food (cakes are beige). Same photos must give the same colour (unit test). Show it on the aha in under 1 s: run median-cut on 64 px thumbnails, not the full photos.
- S3 Pixel-identical with the flag off: creator templates are registered but not in homeSplit lists (they're explicit, homeSplit.ts:33-38). No change to `FACES` or index.html fonts with the flag off. The flag reads like `shellFlags.ts:9` (`postique.dev.creator`). `qa/same.mjs` runs on the built flag-off bundle and adds the Personal editor at both detents (not just Home).
- S4 Home perf: render cards as thumbs from the kit at thumb size, cached by (kit hash, photo id, template, look). One render worker queue, so the feed-scroll budget holds with 3 real photos in ~10 cards.
- S5 Share-by-target edge cases: a 5-slide New in → Status exports the Status variant (one frame), not slide 1. The Reel target must render from music/v1 + the beat engine even when the user edited the 4:5. The caption toast must say "Caption copied", and it shows only after the clipboard write resolves.
- S6 Builders A and B split along the contract, plus builder C for frames + checker (M3/M4) so B can focus on 4 templates + Look. Frames block templates, so C goes first, day 1–2, with stub frames in B0.

## LATER
PWA share_target (manifest + icons + POST handler in the SW + IDB stash). Today notifications. Several kits. Logo beyond 1 image. Price list on 2 slides (D-A4 not taken).

## B0 contract (draft, src/creator/contract.ts)
```ts
export type Fmt = 'feed45' | 'status916' | 'reel916' | 'story916';
export type JobId = 'cr-newin' | 'cr-offer' | 'cr-restock' | 'cr-prices';
export type FrameId = 'bleed'|'scallop'|'scallopc'|'circle'|'cameo'|'deckle'|'print'|'stack'|'ticket'|'stamp';
export type Swatch = 'tint' | 'mid' | 'deep';
export type Look = { style: 'elegant' | 'bold'; size: 'S' | 'M' | 'L'; frame: FrameId; swatch: Swatch };
export type KitColour = { seed: string /*hex*/; tint: string; mid: string; deep: string; bold: string; ink: string; paper: string };
export type Kit = { v: 1; name: string; kind: 'food'|'clothes'|'beauty'|'jewellery'|'creator'|'other';
  lang: 'en'|'hinglish'|'hi'; colour: KitColour; colourAuto: boolean; signature: FrameId;
  wa?: { number: string; app: 'wa'|'wab'|'both' }; handle?: string; city?: string; logoId?: string;
  priceLists: { id: string; title: string; items: { name: string; price: string }[] }[]; photoIds: string[] };
export type Job = { id: JobId; formats: Fmt[]; templateOf: Record<Fmt, string> /* Template ids */;
  options: { sizes: Look['size'][]; frames: FrameId[]; needsSharp: FrameId[] }; defaults: (k: Kit) => Look };
export type CreatorDraw = { kit: Kit; look: Look; fmt: Fmt; sharp: boolean[] /* per slot >= 1600 px */ };
// DrawArgs gains `creator?: CreatorDraw`; RenderInput gains `creator?: CreatorDraw` (render.ts passes it through).
// Draft state gains `creator?: { job: JobId; fmt: Fmt; look: Look }` (codec version +1, old drafts decode unchanged).
export type Mark = { kind: 'text'|'photo'|'opaque'|'shade'|'label'|'watermark'; x: number; y: number; w: number; h: number;
  text?: string; px?: number /* size at 1080 */; loud?: boolean; pill?: boolean };
export const markLog: { on: boolean; marks: Mark[] }; // like textLog; templates call mark() for photos/pills
export interface KitStore { get(): Promise<Kit | null>; put(k: Kit): Promise<void>; del(): Promise<void>;
  addPhotos(f: Blob[], side: 'creator'|'personal'): Promise<string[]>; recent(side): Promise<string[]>;
  star(id: string, on: boolean): Promise<void>; usage(): Promise<number>; subscribe(fn: (k: Kit|null) => void): () => void }
export const useKit: () => Kit | null;
export function shareRender(draftId: string, fmt: Fmt): Promise<Blob[]>; // D owns impl, B guarantees every Fmt draws
```
Mount points, one owner each: `Editor.tsx` gets `creatorTools(d)` (B, returns the tool list + Look panel) and `ctaFor(d)` (D). `App.tsx` gets `<CreatorFirstRun/>` (A) and `<ShareIntake/>` (D). Strings: `src/creator/strings-{a,b,d}.ts`. The lead registers the 4 job ids with stub templates that draw a labelled box, so A's Home and D's Share work from day 1.

## Pre-mortem: "Jan 2027, Creator R1 failed"
1. *Ship slipped 3 weeks while B rebuilt frames by eye and the posts looked cheaper than the mockups.* → M3 (verbatim port) + C slice + diff sheets.
2. *Share → Postique shipped, and 100 % of installs stopped updating until they found the new APK. A Personal crash fix never reached them.* → M2.
3. *Users lost their kit after a week.* → S1 (separate DB, sweep can't touch it).
4. *Owner opened the Look sheet on a small phone: the card shrank to a stamp and Colour sat in two places.* → M5.
5. *Hindi Restock stamp rendered as broken glyphs on a ring.* → M3 slice-warp + K3 shots.
6. *A merge storm on Editor.tsx/i18n.ts ate two review rounds.* → M1 mount points + strings split.
7. *Brand colour came out muddy beige for every bakery.* → S2.
8. *Checker green but real exports failed: the watermark sat on the photo.* → M4 includes the watermark.

## Questions for the owner (with recommendations)
1. Share → Postique (Android) in the R1.1 APK, not R1? **Yes** (M2).
2. Look at half detent: one row + sub-tabs, 4 rows at full? **Yes** (M5).
3. Watermark on Creator posts: keep it, with a fixed checked spot per format? **Keep, checked** (M4).

## Addendum (r1b, after D-071): cheapest correct native path inside NATIVE_API 4
Owner decided: share-in ships in R1 with a new APK (NATIVE_API 4), and R1.1 becomes 5. Below, M2 is replaced. Every change under `android/` moves the fingerprint (scripts/native-api.mjs:41), so **anything native that R1 needs and is not in this APK waits for API 5**.

**Native gap the draft misses.** AC-D2 ("direct to WhatsApp / WhatsApp Business") and AC-D4 ("two WhatsApps → two Status buttons") need native code too. Today's only outbound path is `Share.share({ files })` (src/platform/nativeSave.ts:115). It can't pick a target package, and with targetSdk 35 (android/variables.gradle:4) the app can't even see which WhatsApps are installed without a `<queries>` block. If this is left out of API 4, the R1 Share sheet falls back to the system chooser.

**M2′ One plugin, `ShareKitPlugin.java` (~150 lines), with all of R1's native code in the API-4 APK:**
1. **In.** Add an `intent-filter` on MainActivity for `SEND` + `SEND_MULTIPLE`, `image/*` (no video in R1: the JS answers it with a toast).
   - Copy NotifyPlugin's pattern (NotifyPlugin.java:33-60): handle the intent in `load()` for a cold start and in `handleOnNewIntent()` for a warm start (launchMode singleTask, AndroidManifest.xml:16). Then `notifyListeners('shared', …, true)` (retained until JS listens), and finally `setAction(ACTION_MAIN)` with a consumed id so a task restore doesn't deliver it twice.
   - **Copy the bytes natively, at once, on a background thread.** The URI grant ends with the activity, and process death loses it. Write to `cache/in/<uuid>.jpg`, outside the FileProvider's `out/` path (res/xml/file_paths.xml).
   - **While copying: decode HEIC/HEIF, apply EXIF rotation, downscale to 2048 px on the long side and encode JPEG q90.** The WebView can't decode HEIC, and a 50 MP S24 shot is too large for the bridge or Recent.
   - Cap at 10 images and send JS paths. JS reads them with `fetch(Capacitor.convertFileSrc(uri))`, as transcode.ts:35 already does; no base64 over the bridge. `getPending()` serves JS loaded after the event, e.g. after an OTA reset.
2. **Out.** `installed()` → `{ wa, wab, ig }` through `<queries><package>` for com.whatsapp, com.whatsapp.w4b and com.instagram.android.
   - `shareTo({ files, pkg, text })` sends `ACTION_SEND(_MULTIPLE)` with `setPackage` and a FileProvider grant, with EXTRA_TEXT for the caption (WhatsApp uses it). If the package is missing or the send throws, it falls back to the chooser.
   - Instagram Story: `com.instagram.share.ADD_TO_STORY`; feed: `setPackage`. The Instagram caption comes from the clipboard only (Instagram ignores EXTRA_TEXT).
   - Honest copy: there is no public "post to WhatsApp Status" intent. The WhatsApp chat picker opens with "My status" at the top, so the button says "WhatsApp → My status", not "Posted".
3. **Not native:** the Photo Picker (web input, AC-A2), the clipboard, and colour.

**Back and task.** Share from WhatsApp opens Postique in its own task (singleTask), so system Back at the intake root leaves the app, not WhatsApp. AC: Back closes the intake sheet first, then at root follows today's root rule (android-back.md). Don't add a separate share activity: that means more native code and two WebViews.

**Sequencing (the cheapest correct order):**
1. **D-native first, as its own small branch.** It holds the plugin, the manifest changes and the JS wrapper `src/platform/shareKit.ts` with a web stand-in in the vite alias list (vite.config.ts:92-99, like `@capacitor/share`), plus `native-api.json` 4 with the fingerprint updated through `--update`. The lead merges it early, with the `creatorR1` flag off, so there's nothing visible.
2. **APK to the owner's S24 in week 1.** Every later Creator slice then arrives over the v4 OTA channel, and native scope freezes at that merge.
3. **First Pages run after the bump fails to pack** (NOW.md gotcha). The lead dispatches pages.yml once with `ota_flag=none` in that merge's commit window, and no one else touches CI on main meanwhile (D-057; android.yml cancel-in-progress gotcha).
4. **The v3 channel freezes at its last bundle**, so API-3 installs get nothing more. That's acceptable pre-launch (test phones only), but say it to the owner in the merge note.

**ACs to add (D-native):**
- Cold start: share 1 and 3 photos from Google Photos and from WhatsApp, with the app killed first. Warm start: the same with the app in the background.
- Process death: open the share, kill the app from adb, reopen. Expected: no duplicate intake and no crash.
- HEIC input becomes an upright JPEG. A shared video gets the toast. 11 images: the first 10 are kept, with a toast.
- `installed()` reports correctly on the S24 with WA + WAB. `shareTo` opens the right app with the caption. A missing app falls back to the chooser.
- These run through the android/ci emulator scripts with an `am start -a android.intent.action.SEND` line plus one S24 manual pass. A new `android/ci/sharein.sh` is added to the existing android.yml run, with no new workflow.

**Not taken:** community send-intent plugins. They add a dependency the fingerprint check also tracks and a licence row in Settings (build.gradle:69), and none of them cover HEIC or the outbound package targeting. The PWA share_target stays LATER (no manifest; iOS ignores it).
