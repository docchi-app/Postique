# S2b handoff
Branch feat/r1f2-s2b (on S1 9a22d3f). Done: Offer ×3 + Price list ×2 docs, plugins ticketStub*/menuRows*, creator-check docs 432/432, diff sheets on design/r1f2-shots (s2b-diff/).
Left: wait for Design DA OK; then move offerMusic/fitspecs-b2/pricesFrameCount users, delete offer*.ts/prices*.ts; S2.3 createCreatorDraft; fix any DA findings.
Verify: node qa/creator-check.mjs; OUT=dir node qa/creator-diff-docs.mjs; node qa/r1f2-codec.mjs (6 known perPage FAILs, not mine).
