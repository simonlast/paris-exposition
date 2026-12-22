# The Lambert mother and child, in Guénot's own style

22 December 2026 · Statues · branch claude/project-thread-bj2t79

## Worked
- Naming the piece. A sharp 1937 photograph of the surviving bronze by Auguste Guénot replaced a 90-pixel figure in the garden plate, and the body came out sound from every side on the first run.
- Keeping the photograph's light and shade. Flattening it first gave correct anatomy and a generic body, which Simon noticed at once.
- Drawing the mesh in the 1937 photograph's own frame and a like light (`tools/sculpture/lambert/lit.py`). Every difference in style showed there, and most were then measured straight off the photograph.
- `wrap.py`: closes the cracked double skins TRELLIS makes, and finds the leaks by itself.
- A plain bent column for the neck, joined softly to head and shoulders. Blending two different necks left a collar.

- Hands and feet built finger by finger and toe by toe from capsules (`lambert/hand.py`, `lambert/feet.py`). The first fresh critic failed the shaped hands as lumps.
- Laying the mesh's outline over the 1937 photograph. Her head was too high and narrow, her shoulders too high, and the child's head faced the wrong way. Moving those did more than any surface work.
- The child's head as a form of its own (`lambert/headturn.py`): cut free, turned to match the ear and outline in the 1937 photograph, his face lifted to look up at her, then joined again on true distances.
- Filling hollows and calming whole regions on true distances (`lambert/fuller.py`): breasts grow out of the chest, no step at the waist, the child's back is one long curve. Gentle and wide works (4 to 7 mm per metre, fading over 60 to 80 mm). Strong and narrow leaves a seam at its own edge.
- Real grain in the shared stone (`src/sculpture.ts`): fine relief that catches the sun, a few small pits, faint rain marks. The last two critics called the smooth version wax. It fades with distance so nothing flickers, and glazed pieces keep their smooth coat.
- `tools/sculpture/alone.mjs`: one statue in its real stone in four seconds.
- Folds drawn as strokes on the photograph and pressed into the form (`lambert/planes.py`).

## Did not work
- Redrawing her whole body as plaster with the image model: a shop mannequin.
- Bending a mesh to the garden plate's outline: right from the front, ruined from the side.
- Soft joins on distances kept for only five cells: a ledge across the chest.
- Easing the child's jaw into his chest over a long distance: it wiped away his nose and mouth, and showed only from the far side. Commit 834b8f3d has that fault; do not use it.

## Open
- Seven fresh critics have failed it. The seventh saw version 9: the child's trunk still lacks the folds at waist and seat and the pinched knees of 1937, her left hand and his fist make one knob, and her hair ends in a ledge over the brow. It also saw the stone's pits as bumps. They were: the relief had the wrong sign, now fixed (`dFdx(-vViewPosition)`, not `vViewPosition`).
- Critics five and seven pull opposite ways on the waist fold (too hard, then missing), and their grades did not move from version 7 to 9 while the pictures plainly did. For the next judge, show two versions and the photograph blind and ask which is closer.
- The bronze has a small support under her raised heel. Left out: in the garden light it read as a high heel.
- Her back, the knot of hair, the child's face, his front and the cut of his hair are inferred. No photograph shows them.
