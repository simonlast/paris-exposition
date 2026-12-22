# The bronze girl on the arches of the Nymphéas garden

22 December 2026 · Statues · branch claude/project-thread-7qr3sz

## Worked

- A45501S at the museum's full size is grainy but clear. One light redrawing kept every form. It took the grain away and no more: compare the bob of hair, the fringe, the pleats and the hand on the ledge.
- She is one model, seen from the front in A45501S, from behind in A45492 and from the side in A45520S. The same bronze sits on all four arches and looks outwards.
- The first shaping took her front for her back. A cleaner cut-out, with the sky removed down to the ledge, fixed that.
- Drawn beside two plates she came out a tenth too wide, although her height was right. The shaping model had stretched her. A45501S and A45520S agree on the same correction.
- She is wide and low, so the closing step needed cells sized by her width. Sized by her height it ran out of memory twice.
- A critic gave 3 of 4: one matt olive tone, a thick forearm with no visible hand, a stump for the foot at the left, melted pleats and a flat crown from the side. `patina.py` answers the first: ridges are rubbed bright, hollows are dark, and the metal reflects more. The rest is open.
- The lump at the plinth's end was misread. In A45501S it is a domed shell with a round head raised at the end, most likely a tortoise, and her hand lies along the far side of the shell. `tortoise.py` writes the tortoise, the hand and the outstretched foot into the figure's distance field, on the plate's outlines.
- Shade between fingers, locks and pleats: the shading rays had started 9 mm above the skin and passed over all of it. `reshade.py` starts them 1 mm out. Found first by the thread that made log/2026-12-22-crisper-carving.md.
- A new critic gave 2.5: a waxy surface, a narrow pointed head with a pit at the temple, a lumpy arm, melted pleats. Measured on the plate her head was a tenth too small. `bob.py` enlarges and rounds it, closes the pit and calms the arm. `deepen.py` cuts the folds that are there deeper. The bronze is greyer, as in the plate. Not judged since.

## Inferred

- That the animal is a tortoise, the plates on its shell, its feet, and the far side of her hand. The toes: the plate shows only a heel, a sole and a rounded tip.
- The middle of her back hair and the back of the bag at her left hip were holes, now closed from their rims. The strands are carried up from the ones below.
- The depth of her bronze base. Its length, 0.8 m, comes from the opening of the arch.

## Open

- Who made her. Max Blondat is only a guess.
- The arches have grown since this branch began, so the four places fit the south esplanade's branch claude/project-thread-mjz595. The old figure, `child()` in `src/south/nympheas.ts`, has to come out there.
