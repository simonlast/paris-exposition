# The Lambert mother and child, in Guénot's own style

22 December 2026 · Statues · branch claude/project-thread-bj2t79

## Worked
- Naming the piece. A sharp 1937 photograph of the surviving bronze by Auguste Guénot replaced a 90-pixel figure in the garden plate, and the body came out sound from every side on the first run.
- Keeping the photograph's light and shade. Flattening it first gave correct anatomy and a generic body, which Simon noticed at once.
- Drawing the mesh in the 1937 photograph's own frame and a like light (`tools/sculpture/lambert/lit.py`). Every difference in style showed there, and most were then measured straight off the photograph.
- `wrap.py`: closes the cracked double skins TRELLIS makes, and finds the leaks by itself.
- A plain bent column for the neck, joined softly to head and shoulders. Blending two different necks left a collar.

- Hands and feet built finger by finger and toe by toe from capsules (`lambert/hand.py`, `lambert/feet.py`). The first fresh critic failed the shaped hands as lumps.

## Did not work
- Redrawing her whole body as plaster with the image model: a shop mannequin.
- Bending a mesh to the garden plate's outline: right from the front, ruined from the side.
- Soft joins on distances kept for only five cells: a ledge across the chest.

## Open
- Three fresh critics have failed it, each on a version that was then repaired. The last one passed 5 of 24 views, and all three answered "generic". The version in this commit repairs that critic's named faults (wrist ring, torn ear, pit in the hair, soles) and has not been judged since.
- Still off against the 1937 photograph: her hair wants broad bands instead of combed lines, her face is narrower, her neck longer, the belly has too few planes, and the child is slimmer with his head a little high.
- The bronze has a small support under her raised heel. Left out: in the garden light it read as a high heel.
- Her back, the knot of hair and the child's front are inferred. No photograph shows them.
