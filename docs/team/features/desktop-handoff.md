# Postique on a computer: handoff (mockup only, no app code changed)
Open `mockups/desktop/index.html` from a clone (works from file://). Shots: `mockups/desktop/shots/` (`today-*` = the app now). Study: `desktop-study.md`.

**Idea:** a light table: the whole post lies flat and large in front of you, photos on one side, controls on the other.
You never leave the table to look at something else.

## Screens: what changes and why
- **Home:** left rail (start, Personal/Creator, filters, drafts, settings) and a grid of about 5 across; hover runs through a
  card's slides. Why: today the banner and switch push 47 templates down, with 1.5 rows seen and no way to narrow.
- **Template:** no page. A dock at the bottom shows the whole strip; Home stays above; left/right step through. Why: comparing took Back, scroll, open.
- **Start with your photos:** drop photos or a folder; see them, the post, and three other designs side by side. Why: a computer's photos live in folders.
- **Editor, carousel:** photos left, one slide large with its neighbours joined on, whole strip under it, Words/Look/Type right. Why: today the strip is tiny.
- **Editor, story:** same frame, story as tall as the window.
- **Save:** one dialog listing the files, "Save 5 pictures", then how to post them on instagram.com. No "Save to phone".
- **Widths:** designed 900 px up (1280, 1440, 1920); below, the page says so. The phone app stays as it is.

## New features (owner: yes or no, each)
1. Search templates. 2. Filter: carousels/stories. 3. Filter: how many photos you have. 4. Filter "Good for" (tags already in `ui/templateAbout.ts`).
5. Hover to run through slides. 6. Drop files or a folder anywhere, and onto one slot or one template. 7. "Choose a folder".
8. Four designs shown at once (today "Another design", one at a time). 9. Sort photos "oldest first" (file date). 10. Keyboard keys and a key list.
11. Right-click menus. 12. "Save into a folder" (Chrome and Edge only). 13. "Copy this slide".
Also a choice: Share is not shown on a computer.

## Cost to build (S about a day or less, M a few days, L a week or more)
| Part | Size | Files |
|---|---|---|
| Home rail and grid | M | `ui/Home.tsx`, `TemplateCard.tsx`, `styles.css`, `homeSplit.ts` |
| Search and filters | S | `ui/Home.tsx`, `templateAbout.ts` |
| Hover through slides | M (draw on demand, watch memory) | `ui/TemplateCard.tsx` |
| Template dock | M | `ui/TemplatePage.tsx`, `template-page.css`, `App.tsx` |
| Drop files/folder | S on Home, M onto a slot | `App.tsx`, `ui/LiveCanvas.tsx`, `engine/photo.ts` |
| Start result screen | M | `ui/StartPhotos.tsx` (`engine/design/choose.ts` already ranks a list) |
| Editor desktop layout | **L** | `ui/Editor.tsx` (hot spot), `editor-v2.css`, `LiveCanvas.tsx` |
| Keys, right click | S | `ui/Editor.tsx`, `history.ts` |
| Save dialog, wide Drafts and Settings | S-M | `ui/ExportSheet.tsx`, `Preview.tsx`, `Settings.tsx`, `DraftRow.tsx` |

Suggested order: editor layout, drop + keys, Home, dock, the rest.

## Not sure about / what the mockup fakes
- Photo slots, typing and type styles work on "Till the lights came on" only. Saving and copying are pretend; draft data is sample.
- Story words and type are not redrawn; filters and colour are CSS approximations. Story has no Preview button (View chips stand in).
- The theme tags were written for "More like this"; check them before using them as filter names.
- Creator is only its template grid: the shop kit and feed (flag off today) are not designed. Hindi UI not drawn.
- Laptops with touch screens have no hover; cards must still open on tap.
- Checked in Chromium only (helper's run: 960, 1280, 1440, 1920, no console errors). Real folder drop, Safari and Firefox not tried.
- The branch adds about 12 MB of pictures to a public repo; no need to merge it to main.
