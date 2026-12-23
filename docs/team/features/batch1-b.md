# Batch 1, designer B: state

| Design | File | Judge |
|---|---|---|
| Dabba | `qa/design-engine/designs/dabba.json` | passes |
| One long sentence | `designs/one-long-sentence.json` | passes, lookalike warning 0.52 (d-her-hands) |
| Two cities | `designs/two-cities.json` | FAILS lookalike only: 0.45 to d-six-yards, limit 0.50 |

- Two cities had its three rounds. Lead decides: keep with the lookalike looked at by eye, or drop. To drop it: remove the json and the eight `call-*` samples (entries and files), then run `scripts/samples.py`.
- Photo pages: Unsplash answered this session with a browser check (401), so no page was opened here. Before going live, open the page of every `move-in-*`, `call-*`, `bowl-aloo-gobi`, `bowl-kaju` and `bowl-masala` photo (licence, AI label, photographer). The other three bowls were opened by the photo gatherer.
- Bowls, `move-in-kiss`, `call-them-wave` and `call-her-look` are cropped by hand from the files on `design/batch1-photos`.
- Engine gaps: a word cannot cross a join (its room must stay inside 360), so the sentence breaks between words. No steel rim for `circle`, only the white edge.
- A `sheet` on a slide hides `full` photos reaching in from the slide before, even with `z`; `thin` photos stay on top.
