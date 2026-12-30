# Handoff: template page, the way in and out (feat/tpl-way)
Done: shellFlags `templatePage()`, App history per spec section 4, arrive() picture element, stub TemplatePage, qa/template-back.mjs
(25/25 at 360 and 412), touch-check.yml, pages.yml dist grep, touch.sh, smoke.sh (notify.sh opens no template card: unchanged).
Left:
- Merge feat/tpl-page when B2 is ready (take B2's side for B2's files). Home then passes `onPick(t, el)`. template-back.mjs needs: Back arrow
  with accessible name "Back", related cards `.card[data-tid]`, buttons "Use this template" and "See all templates".
- drafts-back, page on: "add + remove a slide, Back" fails: the editor is still up 1.2 s after the header arrow. Not diagnosed.
  The script then stops at `.dr .dc-open`, so later checks did not run with the page on.
- Not run yet: drafts.mjs on a built site (PAGE=0), swp-stuck, swp-again (both ways), first-photo pick with the page on.
Run: dev server with the page on `npx vite --port 5199`; off: `VITE_TPL_PAGE=0 npx vite --port 5198`; `URL=... node qa/<script>`.
