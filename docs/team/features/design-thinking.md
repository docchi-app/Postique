# Design thinking: the carousel engine learns to invent (D-123)
Owner, 25 Dec: "it needs to invent the designs. Layouts, full background image that goes till end. Linkings to frames, carousel that feel like everyday things about different categories. It has to be a design thing. It needs to take design inspiration too. About design, color combination, typography - which font of which type where to use it. It need to work on minute details. Always check the old carousel if they do not match the quality we give remove it."

Lead's reading. Builds on design-engine.md, design-engine-tool.md and `origin/feat/studio-kit:docs/team/research/taste.md` (all rules there stand: studio-first, never live AI, people not animals, Hindi must fit, a colour change is not a new design, no text on joins, live designs frozen).

**No Hindi for now (D-124):** wherever this file, the tool guide or taste.md asks for Hindi, skip it. English and Hinglish only. No Hindi fonts, partners, pictures or marks. B7 adds: the `hindi` field becomes optional for new designs.

## Part A: check of every live carousel (branch study/carousel-audit)
- A1 List every carousel a person can reach: the designs in `src/templates/designs`, the 12 `w5-*`, and all older ones in Home, search and Trending. Take the list from the code, not from memory.
- A2 Draw each one: its own samples, Hindi, and the plain phone photos set, with 3, 4 and 6 photos where it allows them. Look at every picture.
- A3 Mark each keep, fix or remove, with one plain reason. Bar: one clear idea; a reason to swipe on every slide; joins that link; type and colours chosen on purpose; plain phone photos still look good; Hindi whole; no cut faces, no words on faces; no lookalike of a better one. The six kept verdicts in taste.md are the measure.
- A4 Write down what each remove costs: other places that name the id (Home lists, ideas, Trending, tests, drafts, notifications). Remove = hidden from every place it is offered; old drafts still open; the file stays.
- A5 Result: `docs/team/research/carousel-audit.md` (table, best first), one contact sheet for keep and one for fix and remove, 390 wide readable. No app code changes.

## Part B: study and spec (branch study/design-thinking)
- B1 Inspiration, in our own words, no copied layouts or pictures: magazines and photo books, posters, film titles, packaging, Indian print (matchbox, truck art, cinema posters, textile borders, wedding cards), seamless Instagram carousels. Per source: the principle, why it works, how it becomes a carousel. Sources named.
- B2 Layout ideas, at least 20 on paper, at least 8 not possible or not used today. Must include: one background picture running from the first slide to the last with things living on it; frames linked across joins (a frame cut by the join, a line, thread, road, ribbon, shadow or horizon that carries on); a pace over the slides (loud, quiet, close, wide, end).
- B3 Everyday things by category: tea, commute, school run, kitchen, market, rain, gym, desk, pets as a subject for words only, friends, parents, festivals at home, moving house, first salary, weekend. For each: the object or place that gives the design its shape (a tiffin, a ticket, a shelf), not a sticker on a grid.
- B4 Colour: rules for picking paper, ink and accent from the photos and the mood, with combinations written as values, contrast numbers, and what never goes together.
- B5 Type: which kind of font for which job (cover, small label, long line, number, quote), pairs that work, size steps, spacing, and the Hindi partner of each. First check which fonts the app has; say which free ones (OFL, with Hindi where possible) are worth adding and their size in KB.
- B6 Minute details checklist, each line measurable or a clear yes/no: edges lined up, equal gaps, optical centre, line breaks and widows, shadow direction the same everywhere, frame thickness, tape and paper angle, join drift 0 px, face position, caption distance.
- B7 What the format, the judge and the phone's arranging must gain for B2 to B6: a list with the files, the risk to frozen designs, and the cost. Lookalike must compare more than photo boxes. Say what is a studio rule (words for the AI designer) and what is code.
- B8 Spec with slices that can run side by side, and the proof set: 6 new designs, each from a different B2 idea and B3 category, one of them the full running background. Nothing goes in the app before the owner has seen them.
- Files: `docs/team/research/design-thinking-study.md`, `docs/team/features/design-thinking-spec.md`; draw at least 3 rough proofs with the tool to test the riskiest ideas, one the running background.

## Then
Design DA on A and B → lead decides → build the format and judge gains → proof of 6 → owner → batches of about 12. Weak old ones are hidden and the owner gets the pictures in the same message.
