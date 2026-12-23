Six carousels filled with 24 ordinary photos of people. 2x strips, contact-sheet.jpg, cuts.txt (cuts.mjs), photo-list.txt.
Code used: feat/next d1149ba. Photos fill the slots in list order; each carousel starts where the one before stopped (order: didi, sea-line,
december, her-hands, udaipur, six-yards). redo/photos.json "missed" = face boxes marked by hand, used for counting only.

Redo after a code change (checkout = a tree with the new code at HEAD and node_modules installed):
  python3 shots/faces-people/redo/make.py <code checkout> shots/faces-people
(run from this branch; make.py works in a throwaway worktree and removes it.)

Redone with a few photos traded per carousel (SWAPS in redo/make.py): 0 cuts on all six; whole sheet looked at.
