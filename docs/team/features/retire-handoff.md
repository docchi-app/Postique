# feat/retire-carousels: handoff (token limit)

Done: main merged (`templateName` keeps `plain` and reads NAMED), tsc, build, build:native OK. Old tests edited (commit "Tests: use offered cards...").
Cards: Trip -> Birthday; Photo dump -> Album pages (drafts.mjs, drafts-back, undo, swp-gone, notify-ui, notify.sh w5-album); Scrapbook page -> Festive card,
Besties -> You & me, dumpgrid -> puzzle (notify-ui, notify.sh); trending six -> dump, w1-birthday, bestie for the three retired.
Old-draft opening (`openOld`, drafts-lib): wave1-editor, wave1-hifi, wave0-editor, editor-v2 (Wrapped), word-drag, seq-editor. Intake names in creator-share.

## Left
1. `node qa/notify-ids.mjs` and `qa/notify-copy.mjs` FAIL (9 problems, ours): dumpgrid, monthrecap, w0-dump (and others) need "removed" notes in
   qa/notify-known-ids.json; retired ids still in NOTIF_NAME are flagged "not on Home" (they must stay for old drafts: the check should allow RETIRED ids).
2. seq-editor: openOld does NOT work there (it blocks indexedDB on purpose). Revert that hunk and find another way; on main it already fails (two file inputs).
3. notify-ui: branch 24 fails (timed out at 560 s), main 27 (hidden-name timeouts, stale). ASK/ASKB on branch still fail waiting for the editor: compare one by one.
4. Intake screen at 360 and 390 (Personal and Creator): not looked at.
5. Not run: drafts.mjs, drafts-back, audit-ui, video, editor-audit, wave1-hifi, drafts-export. notify.sh needs CI.

## Also on main (not ours)
wave0-editor, wave1-editor (d-* cards lead Home), trending AC1 (4), undo, editor-v2 360x640, scroll-lock CREDITS/EDITOR, swp-gone, creator-share B1 / timeout.
Only on branch, unchecked: scroll-lock ASK (3209 -> 0), creator-share "D2 thumbnail is the Status variant".
Pass: retired, word-drag, creator-check 3456/3456 (printed), trending-ids --check, test:trending 25/25.

## Added by the lead after the stop: NOT built, do it first
`w1-scrapbook` stays offered with its 1-slide look; only layout `sb-3` is hidden. So 8 retired cards, not 9.
- src/templates/retired.ts: take `w1-scrapbook` out of RETIRED; add `RETIRED_LOOKS: ReadonlySet<string> = new Set(['sb-3'])`.
- src/ui/homeSplit.ts: at `const ls = t.layouts?.length ? t.layouts : undefined;` filter those out (Home card must not say "1 or 3 slides").
- src/ui/Editor.tsx: the `d.tpl.layouts.map` chips leave them out, except the look the draft was opened with (kept in a ref). The map uses `i`: check indexes still point at the right layout.
- qa/retired.mjs: update, with an old sb-3 draft. If not simple, keep the whole card hidden and tell the lead.
- Tests: scrapbook taps on the 1-slide look can use the card again (wave1-editor openOld and its counts 40/14, "1 or 3 slides", not-listed names; wave1-hifi OLD map).
