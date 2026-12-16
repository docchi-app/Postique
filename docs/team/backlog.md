# Backlog (one line each: id, idea, source, size)
B-001 Delete merged branches on docchi-app/Postique (owner only; sessions get 403): phase1-grids, phase2-text, carousel-strip, phase3-smart, safezone-layout, sample-photos, fix/sample-swaps. T0
B-002 Classic grid / Scatter: move only handle/caption out of safe zone instead of shrinking photos. Lead offer. T1
B-003 DONE 2026-12-14 (features/sample-swaps.md).
B-004 Size budget for public/samples (~11 MB) and per-template load; track before adding more. T0
B-005 Test on real low-end Android + iOS Safari (MediaRecorder, memory). Owner-device. T1
B-006 Split app README: user guide vs dev map (move dev notes into architecture.md here?). T0
B-007 Spread goa-beach-wide (11), sunset-silhouette (10), kulhad-chai (10) using a per-template meaning table. From sample-swaps DA. T1
B-008 samples.py: warn on id used in >N templates; fail on unused or duplicate-in-template ids. T0
B-009 samples.json: store licenceChecked date + photographerType for audit. T0
B-010 iOS app (capacitor-app P3). T2
B-011 Native encoders (Media3/AVAssetWriter) only if WebCodecs export misses AC3. T2
B-012 ML Kit/Vision face detection in-app. T1
B-013 Live updates (Capgo/Capawesome) with nativeApiVersion gate. T2
B-014 Deep links + own domain. T1
B-015 RevenueCat/IAP, notifications, Reels direct share, iOS custom album. T2
B-016 samples.py: add --check / skip unchanged ids and pin Pillow (re-running re-hashes all photos, busts caches). From sample-swaps builder. T0
B-017 `vite dev` crashes the editor (drawImage on 0-size canvas in LiveCanvas/Thumb); prod build fine. T0
B-018 Sample nits: bestie fist looks male under riya/anu; citylights too dark in dump polaroid; maggi without hills. T0

- B-019 P1c native feel (from P1 Plan DA M5): no white flash, SystemBars edge-to-edge + safe areas, press states, @capacitor/haptics at 5 moments, overscroll none, web giveaways; plus filter slider debounce, Android hardware back. Next after P1a.
- B-020 LATER from P1 Plan DA: shared bottom-sheet with detents, predictive back, glass bars, WebGL/WebGPU renderer (only if 2D proves GPU-bound), OffscreenCanvas render worker, low-end tuning pass (needs reference phone).
- B-021 Engine-wide: skip redraws of a settled carousel in LiveCanvas (idle CPU/battery; does not help swipe p50). From wave0 Review DA.
- B-022 OTA: on a slow network the cold-start set() reload can land ~4 s after Home shows (lost tap). Skip the switch this launch if the manifest peek finishes after homeReady. From OTA Review DA.
- B-023 OTA: assert the emulator's contacted host set is only the test server (AC4 evidence). From OTA Review DA #6.
- B-024 Variable slides LATER: reorder, insert-at, duplicate slide; wrapped/monthrecap month bodies (mockup + owner OK first). From variable-slides Plan DA.
- B-025 wave0 kit.softShadow keys the sprite on scale S; during the strip↔slide camera zoom S changes every frame → a new blurred sprite per frame (cache clears at 48). Round S coarsely or use live shadowBlur while the camera moves. From wave0 Review DA.
- B-026 DONE a0c7c52 (features/polish-1.md). Legacy copy pass (T1, D-029): sample names/@handles in bestie, cover, birthday, ticket, drop, catalogue, editorial, classic → "you / me", empty handle hidden when blank; card sublines min–max (audit 1B list); stale seasonal copy (flashcut SUMMER '26, "december dump", past birthday date, puzzle HELLO 2027 after mid-Jan). Touches legacy template files only (can run alongside wave1 + variable slides if those don't own them).
- B-027 DONE a0c7c52. Variable slides polish (Review DA round 1 LATER): removed slide's words are lost once the 6 s undo is gone (keep removed text keys in draft); bank text repeats after b9+ (id mod 8); sample photos shift when a middle slide is removed (0 user photos only); slide chips wrap to 2 rows at 7+ slides (layout jump); 0.65 s swipe hold per slide at 10 slides is hard to read (design check).
- B-028 DONE a0c7c52. Arch taps (festive jharokha, birthday cover arch) use the bounding box: empty corners above the curve select the photo. Needs an engine shape hook (roundPhotos-style). Also wave 1 "My words" restore across Festive occasions brings back the old occasion's words (N2). From wave 1 Review DA.
- B-029 polish-1 LATER: hidden templates still say "DEC 2026"; show removed slides' words in "Not in your post"; exact ogee hit path; re-added slide returns at the end, not its old spot; thin Hinglish sets on ticket/birthday; one romanisation (pura/poora).
- B-030 Crop by dragging/pinching one big photo (needs a new crop model; engine has 4 crop biases). From editor-v2 Design DA 2.
- B-031 editor-v2 LATER (Review DA): split Editor.tsx into Sheet/Header/PhotoGrid/PreviewRow; landscape phone layout (sheet gets no body at 640×360); DOM nodes/listeners grow over 20 editor opens (also on main).
- B-032 editor-v2 LATER: occasional 67 ms detent spike at 4× CPU (GC/draw); put drag-settle and "All photos" setDetent in a transition; keep half height stable across tools on ≤799 px phones; verify .slot-soft hit pad with elementFromPoint; real-phone pass (keyboard, gestures).
- B-033 drafts R1 LATER (Review DA + builder): makeRoom vs pending Undo; multi-tab orphan sweep; web storage bar vs 400 MB copy; codec analysis race with native FaceDetector; Settings history under editor; overlapping toasts. Details features/drafts.md "Later".
- B-034 R2 notifications LATER (Plan DA): manifest-borne "what's new" so the old bundle can announce a pending one (tap applies it); OEM autostart/battery guidance for Xiaomi/Oppo/Vivo; time-zone/clock-change re-plan; notification thumbnail; per-kind ignore counters.
- B-035 Automatic trending (D-040): anonymous counts {template id, day} on export, no device id, no IP stored; tiny serverless counter (owner account needed); scheduled job turns counts into trending.json shipped in the OTA bundle/manifest; Trending badge/row + optional notification (R2 rules). Needs: privacy/About text + Play data-safety update, new host allow-listed. ON by default, NO off-switch (D-041). → features/trending.md (building).
- B-036 R2 Review DA LATER: exported MainActivity accepts a forged ACTION_TAP (sign with a per-install token); seen baseline written on nativeApi 1 too, so never-scrolled old cards count as new after the APK install.
- B-037 UI audit LATER (Design DA 2026-12-16): one overlay grammar (bottom sheets for actions, centred only for destructive confirms) documented in design-system.md; real-device checks of touch scroll chaining, safe-area insets, back gesture; DiscardDialog fail path shots.
- B-038 WhatsApp Status (check 2026-12-16): today Status = preview frame + safe zone only (safezones.ts:28-31, Editor.tsx:2110); exports 1080x1920 H.264 12 Mbps MP4, 3-8 s; share = generic system chooser (nativeSave.ts:107). Missing: file-size guard (~16 MB WhatsApp cap), Status length check, direct "Share to WhatsApp" (native ACTION_SEND + setPackage com.whatsapp), real-phone test, Status-tuned layouts. Effort S (label + device test) / M (button + size guard) / L (Status layouts).

B-039 2026-12-16 CI ota job AC1 is flaky (2 of 3 attempts on 8ea05f5 failed: 'ready on bbbbbbb but the label says aaaaaaa', then never ready). Harden ota.sh label()/cdp attach after a cold start; cause unknown (control run on ci/ota-control).
B-040 2026-12-16 While trending is off (D-050) the About/privacy text still says anonymous counts are uploaded: harmless overstatement; revisit the copy at launch when counts are turned back on.
B-041 2026-12-16 OWNER BUGS (phone shot on design/owner-bugs-1217, shots/): (1) Editor Type sheet at half detent does not scroll: the Animation row is cut off and is only reachable by dragging the sheet up. Every sheet must scroll inside at every detent. (2) Carousel preview slides go under the header/preview row (the "Sample photos" chip is clipped at the top). (3) TOP PRIORITY (owner, 01:00 IST): scrolling inside the editor sheets is unreliable, both vertical (sheet body) and horizontal (photo strip, pill rows, tiles). A swipe often doesn't scroll, and the owner has to touch other places before it works. It must feel as instant as Instagram/CapCut. Suspects: the useScrollLock touchmove handling, the sheet detent-drag handler capturing pointer/touch on the body, touch-action/overscroll CSS, nested scroller hand-off, passive listeners. Needs a real touch test (CDP Input.dispatchTouchEvent on mobile emulation plus the Android emulator) of: first swipe scrolls at once, in every sheet × detent × row. Owner: "check for more such issues". START AT 04:00 IST 2026-12-17 (22:30Z), not before. Process: Design DA audit of all sheets × detents × templates (carousel/story) at 390/360 en+hi → builder → owner shots.
