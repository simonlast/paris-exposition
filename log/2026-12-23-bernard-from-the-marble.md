# Bernard's outer panels, carved again from the marble

`tools/bernard/marble.py`, casts `bernard-left` and `bernard-right`, photograph A46160.

The panels read from the Nantes plaster had torn shapes round the couple, a bare field, blank faces and a traced child that faced the wrong way. The plaster is an enlargement of Bernard's marble of 1913 (Musée d'Orsay RF 3514), and the museum photographed that panel by panel.

## Worked

- Looking for the first version of the piece, not only for the one that stood at the fair. The marble shows what the plaster's small photograph loses: hair in strands, faces in profile, the second child, the hill.
- Laying the marble on the panel with about 30 matching points and a smooth warp. It hangs on a curve; the ledge and the upper edge are made straight afterwards.
- Enlarging four times, then reading the surface in three overlapping parts of about 940 pixels. The plain photograph gave crisper edges than one with its light evened.
- One reading of the whole panel instead of groups cut out and pasted on a flat field. The torn shapes were the edges of those cuts.
- Adding the plaster's soft slopes under the marble's lines where the marble is faint: the couple, the seated group, the standing women at the right. From the porch the marble alone looked pale beside the middle panel.
- A few millimetres of roundness inside the outline of each head of the left panel, because the museum's light is flat.
- Running the chiselled ground on where the marble ends, level with what lies beside it, and calming the chisel marks along the top. Plain stone there read as a carving that stops too early.

- Letting the plaster lead again wherever it differs from the marble. A critic held the panel against A46160: at the fair the dancers' robes end above the feet, their legs are bare and no cloth crosses the leading man's chest. The Nantes plaster shows the same. That group is now read from the plaster as one piece.
- Laying the plaster's readings of single bodies (`rotunda_frieze.py`) into the marble's cloth, with a dozen points along each outline: both nudes, the seated man, the pair behind him and the standing pair. The marble's reading had left notches at waists and hips.
- The three children from the photograph taken from the left (`he_mB`): real bodies where tracing gave cushions.
- Averaging four readings of the same picture, each with another seed. One reading of the small plaster photograph scratches the cloth, every seed in another way. The average keeps folds, knees and even fingers, and drops the scratches (`again` in `marble.py`).

## Did not work

- Smoothing one reading instead (bilateral filter): the scratches turn into waxy blotches.

- Tracing the three children and swelling the outlines: flat cushions with rims.
- Trusting the marble for the whole composition. It is the first version, not the one that stood here.

- The traced figures of the seated group (`forms.py`): smooth sausages beside the real carving.
- The marble alone for the standing heads at the right end: its reading broke into a block, so the plaster leads there.

## Judged

A fresh blind judge saw both versions in the court, from the ground: left 2.5 against 4.5 for the version of release 33, right 2.5 against 3.5, from the side 2 against 3. The reclining child's bound head and long arm were named as faults too, but the marble has them so.

After the dancers and bodies were taken from the plaster, a third fresh judge compared the panels with the version before, again in the court: left 3.5 against 4.5, right 3.5 against 3.8, from the side 3 against 4. Still open: the second dancer's raised foot, a mottled skirt, the three children running together, heads that stay shallow above strong legs.

The court around them changed too. The door has dark lights above and small panes with a short curtain below, as in the photograph; it had the pale leaded glass of the Dutch front. The hedge is clipped level and closed, the fir a dense cone. The end of the eave and the end of the hall's roof above the porch are closed.
