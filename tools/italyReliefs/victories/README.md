# The Victories, carved again

The first ones, from `../glory.py`, have the right outline but smooth tubes for
bodies. That outline was checked against A47919S and A45523S, so it stays.

1. Draw the present panels as a plain clay picture, one figure to a picture,
   1280 by 928 pixels, 800 to a metre.
2. FLUX.2-klein-4B (Apache 2.0) turns the clay into finished marble: "keep
   exactly the same pose, outline, proportions and position". Name the gown,
   the feathers, the hair and the hands in words. Compare the outline after.
3. A fault in the clay stays in the marble, whatever the words say. Mend it in
   the picture by hand: here a stub at the right one's shoulder, and her feet,
   which come from her companion turned round.
4. `parts.py vL`, then `parts.py vRx`: one mask for every part.
5. `carve.py vL`, then `carve.py vRx`: a depth for every part, rounded at its
   edge; the slopes that Marigold (OpenRAIL++) sees; dark lines as cuts.
6. `pack.py vL-h.npz vRx-h.npz` writes both into `src/places/italy/reliefs.bin`.
7. `calm.py`, once, lays the wings half as high and takes the chips out from
   between their feathers. In A47919S bodies and rods throw firm shadows and the
   wings hardly show; the chips had turned to stipple from the square.
