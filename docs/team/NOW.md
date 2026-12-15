# NOW (live handover; rewrite on every state change)
Lead: session_01DKV8rj6ia5C3DnqwkSg4Yj (lead #3, since 2026-12-15 05:23Z). Lead #2 was session_01DKV8rg8Y8HYnRCZycSHkqx (rotated at ~392K context); lead #1 was session_01DKV8riwaQ8F1ftsY3r66w8.
App main: 8c4c06a+ (templates slice live; native save, feed scroll, P1a/P1b, android-back all live)

## First steps for lead #3
1. Tell the owner you're up (one line).
2. Send each live child below "Report to is now session_01DKV8rj6ia5C3DnqwkSg4Yj". Lead #2 also messages them, but confirm.
3. Start a check-in chain (send_later, 15 min) over the live children.

## Live children (all report to lead #3)
- session_01DKV8rif4y89TaFpcGeZsDq: builder, OTA updates (features/ota-updates.md, D-027, branch feat/ota). Nearly done; one smoke job flaky. On done → Review DA → merge → the owner installs ONE last APK by hand (the current APK has no updater). Then verify the label shows the running bundle sha.
  2026-12-15 05:30Z: builder DONE (5f7f29c, CI green run 49470208065, AC1–11 on emulator). Round 2 coded; merge candidate is feat/ota-2 (rebase, no force-push), CI pending → DA final check of MUST A/B → merge → dispatch pages.yml ota_flag=none once. Earlier: Review DA session_01DKV8rjiMhBBB9iBfZ33AGG: 3 MUST (update applies mid-session on Android 14+ background, e.g. photo picker → reload; docs-only pushes ship 14 MB bundles; OTA-step failure wipes kill switches) + SHOULD 4,5,7 → builder fix round 1 (05:35Z). DA waits for round 2. Builder note: every main push (even docs-only) makes a ~14 MB bundle; consider skipping OTA for docs-only pushes.
- session_01DKV8rfeYspDWCHUt7qMhgJ: builder, wave 0 templates (feat/wave0). Hardens the owner-APPROVED designs: Year wrapped 5, Photo dump 4, Tips 5. Renders are in docs/team/mockups/wave0 on design/wave0. They go visible on Home near the top; the existing 2-slide photo dump is KEPT (owner); a Hinglish example-copy switch; the Tips @handle starts empty and is hidden when blank (lead call; the owner may override). On done → Review DA (design bar + before/after) → merge (T2, already approved) → included in the next APK/OTA.
  06:24Z: builder DONE ebc4a31 (CI green 49478223507; renders docs/team/mockups/wave0/hardened/). Known: editor swipe p50 50–66 ms vs 33 ms (headless 4× CPU), needs phone check. Review DA session_01DKV8riBWGjAt7EACoXT1tL running.
- Audit 1B DONE and MERGED (research/audit-1b.md; session_01DKV8rjyPZrAyQKmj5HodSn archived): 20 keepers, fix 17, retire 23 (8 new incl. nowplaying, recap, editorial), BTS uncovered. Wave 1 briefs = Scrapbook page, Trip, Besties, Birthday, Before/after + Festive card (rec.; Lohri/Sankranti 4 weeks out). T0 fix #1 done: monthrecap calendar follows month/year. Owner YES to all (D-029): nowplaying hidden; Festive in W1; you/me + empty @handle; recap 2 months/slide.
- session_01DKV8rg8W9FD5EMyXehFDUX: designer, wave 1 (design/wave1): Scrapbook page, Trip, Besties, Birthday, Before/after, Festive + Home Personal|Creator mockup → owner OK on renders.
  06:08Z: 6 templates rendered (design/wave1, docs/team/mockups/wave1, qa/wave1.mjs OK). Home mockup was static → sent back for the owner's "proper mockup" (real Home.tsx behind ?mock=home-split, phone frame, recording, IG post previews). 06:15Z hi-fi Home pushed (docs/team/mockups/wave1/home/, ?mock=home-split on design/wave1, webm + post previews) and sent to owner for OK. Designer copied wave0 drafts into its branch: on port, take feat/wave0's version. Designer Qs (a) real counts until variable slides (b) swatch = occasion (c) 1-or-3 = one card (d) no flag/emblem: lead agrees, owner to confirm.
- After feat/wave0 merges: T1 legacy copy pass (sample names/@handles in bestie, cover, birthday, ticket, drop, catalogue, editorial, classic → you/me + empty handle hidden when blank; card sublines min–max) and the variable-slides builder (D-014: one at a time on Editor.tsx/templates).
- Variable slides: Plan DA DONE (session_01DKV8rj2kwXb9rUa8tyFp8Q, archive). Spec written: features/variable-slides.md (T2). Builder waits for feat/wave0 to merge (D-014: both touch Editor.tsx + wave0 templates). Owner decision pending (P1): 12-month recap = 2 months per body slide (rec.) vs raising the 10 cap.

## Programme state: Templates v2 (features/templates-v2.md, D-028)
- Done: Plan DA; slice (25 on Home, 15 hidden via the `hidden` flag, honest names, no trending chip) MERGED 8c4c06a with owner OK; trend brief v1 MERGED (research/trends-2026-12.md); wave 0 approved.
- The owner said yes to: ~20 templates, a Personal | Creator Home, Indian Gen Z + Hinglish example copy, mockup approval per wave, starting audit 1B and the slides plan in parallel.
- Owner still to do: review the 42-line Hinglish bank (sent in chat); a swipe file of 20–30 example posts (chat only, never in the repo; KB is public); maybe a 5–10 person tester panel.

## Recent fixes (2026-12-15)
- CI debug key is cached (android.yml): APKs now install over each other. The owner had to uninstall once.
- Gallery order: slide 1 gets the newest DATE_TAKEN (4424d44). Swipe video has no mock post frame (D-026).
- Owner's last APK: run 49456323923 (label 5df9323). Save and share confirmed working by the owner.
- maxDpr2 is ON by default, fps60 OFF (D-024); feedPauseOnScroll ON, feedLowDpr OFF.

## Waiting on owner
- Delete merged branches (sessions get 403): feat/cap-p0, feat/webcodecs-export, fix/android-back, feat/smooth-preview, feat/feed-scroll, feat/native-save, feat/templates-slice, research/trends-2026-12 (+ future ones).
- Sentry project + DSN (P2). Domain (not blocking). A cheap Android 9 phone test (the legacy save path is untested).
- Phone checks for native save/share: WhatsApp/IG multi-file, album in Samsung Gallery/Google Photos.

## Gotchas
- Push to main = production deploy (Pages ~1 min). android.yml builds the APK per push.
- The CI smoke job sometimes dies (emulator memory); re-run failed jobs once before suspecting code. The video job once failed on apt-get (flake).
- The qa/same and qa/exports scripts need the dev server (harness.html), not vite preview. URL has no trailing slash.
- Children's screenshots live in their containers: ask them to commit small renders under docs/team/mockups/ (never public/), or render them yourself.
- Branch deletion and repo creation are refused from sessions (403).
