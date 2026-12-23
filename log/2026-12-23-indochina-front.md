# Indochina's front: tiles, porch and carvings from the plates again

23 December 2026 · Outline thread · plan A150

## Worked
- Laying the scene and A45446S side by side at the same crop showed four faults at once: grooves instead of tile rolls, white porch stone, melted glazed panels and red doors.
- The rolls were quads wound the wrong way, so one saw the inside of the far half. One swap mended every roof of the pavilion.
- The glazed panels and the winged lions carry the averaged plates as their colour over a low relief. The crane, the dragon, the branches and the wing now read as they do in the plates. The eave's shadow is divided out with the brightness of the plain stone on both sides, row by row and per colour, or the shaded half stays blue.
- On the right of the lions A48004S is stained by damp and A48003S has a crack, so A45449 takes over there.
- The carved porch stone is darkened to half the wall's brightness and its pale carving raised against its own surroundings, measured over stone only. The gilt letters of the two boards are drawn out of the average as they are: blurred, none guessed.

- Colonial Art's gable, belt, door fret, strips and tablet got the same treatment (`paint` in `tools/colonial.py`). The tablet had been given the bright gilding meant for other statues and stood white over the door; the plates show dull gilt on dark green.

## Did not work
- Filling the flowers in front of the dragon panel by inpainting made a fan of streaks. The mirrored other corner covers them.
- Deeper relief under the pictures lights every hollow twice.

## Open
- The panels are as sharp as four plates allow. A nearer photograph would help most.

## Second pass on the seven carved panels

- `crisp` in `tools/asie.py` undoes the lens blur of the averaged plates (Richardson and Lucy, 14 rounds, 3 to 4 pixels). It draws the porch panels and the dragon panel noticeably sharper and adds no line that the plates lack. More rounds ring.
- The dragon's field had been flat by mistake: the border's height was laid over all of it. It is sunk and carved again.
- The lion's outline, tail, two hind legs and the ground are now traced from A48004S. Cut out by the broken fret alone, the legs were torn and the ground had holes.
- Release 31 had brought in another version of the same seven panels meanwhile. In blind pairs against that one, all seven of these were preferred: the lions at 92 percent, the porch panels, dragon and gable at 60 to 75. The middle porch panel tied at first, until a pale band left over from the eave's shadow was taken out.
- None passes `critique/round.md` yet, at 2.5 to 3. Heads and limbs are a few pixels wide in every plate. A sharper plate of the porch would be needed to go further.

## Second round, on what the critic found

- The key pattern of the frieze ran the wrong way: each T stood off its edge on a short stub. In A48003S and A48004S it stands on the edge and reaches almost across, arms bent back, between two frame lines. The band is 0.35 m tall, not 0.30, and as wide as the lion's panel.
- The pilasters between the windows are 0.38 m wide with round upper corners. The small carvings above and below them are too soft in every plate to copy, so they are left out.
- The ears beside the porch are solid carved plates over a small stepped foot (A45449). They had been drawn as a bent wire.
- Colonial Art's porch roof: half-round tiles in rows with dark channels between, olive worn to ochre (A45449, A46139S). It had looked like fish scales.
- The green strips of the door have no repeat that can be averaged (best match 0.15), so they stay as the plates give them.
- `tools/asie.py` has `seen` and `calm` back from release 31, because `tools/colonial.py` uses them.
