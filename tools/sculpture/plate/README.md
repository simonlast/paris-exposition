# From one sharp plate to a finished statue

The working scripts of the stone nude on the lawn and the woman with the sword (22 December 2026).
They read and write files in the current folder, so copy them next to the work and change the numbers.
Each has its measures written in. They show the method; they are not general tools.

1. `paint.py` one folder up at `STR=.5`, from the untouched crop. Higher values make generic bodies.
   For a plate with little grain, `cv2.fastNlMeansDenoisingColored` alone is enough and invents nothing.
2. Cut out on a 1536 pixel square, then `trellis.py cut.png out.npz --res 1024`.
3. `outer.py` keeps only the skin that can be seen from outside. Seal the soles first.
4. `mend.py` smooths only where the camera of the plate could not see.
5. `limbs.py`, `legs.py`, `torso.py`: a limb or trunk as distance from its own axis, closed all round.
   `lfeet.py`: feet from capsules. `arms.py`: takes lumps off a limb by the same measure.
6. `weld.py` joins closed solids with a soft seam, through a distance field.
7. `solidleaves.py` turns thin crossing leaves into one carved mass.
8. `place.py` solves turn, size and place from two plates with known cameras. `whole.py` adds hair, sword and dome.
9. `slim.py`: Manifold's own `simplify(0.0004)` before any other thinning. Unions leave slivers that
   nothing else removes, and they ate 18,000 of 40,000 faces while the face fell apart.
10. `cast.py` thins, unwraps and writes the files. `far.py` makes the distant copy from a coarse solid.
11. `heavy.py`, `flutes.py`: corrections after the critic, made on the finished shape. `toes.py`: tiptoe feet that follow a round base.
12. `face.py`: a weak face read as a height above a plane, evened left to right, then given lids and lips.
13. `bareback.py`: a back for a figure seen only from the front, after `solid.py` one folder up has closed the shape. Put a floor
    plate under the raw shape first. Two plates of the same view can also be aligned and averaged (`cv2.findTransformECC`), which
    halves the grain and invents nothing.
14. `crisp.py`: closing a shape softens it. This moves the closed skin back towards the raw one in chosen zones only
    (hands, braid, folds). Over a whole body it brings ridges back into the hair, neck and arms.
