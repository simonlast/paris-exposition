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
15. `rays.py`: a pixel of the plate and a depth give a point on the figure. `hands.py` builds every finger that way (`handlib.py`
    is the hand of the Lambert group), cuts the old hand off and welds the new one on in a small box (`weldn.py`).
16. `landmarks_face.py`: moves a face onto the plate's landmarks, then adds lids, lips and grooves in the same way.
17. `fill.py`: a ragged hole on a side the plate does not show. The gap is outlined in a square-on view and grown back from its rim.
    `soften.py` calms the surface inside a ball. `one.py` reads the whole figure once more as one distance field, so no weld shows.
18. `bounce.py`: pale stone lights its own hollows, so its baked shade is lifted by the formula for the stone's own paleness.
19. `emboss.py`: the way to crisp detail. Braids, hems and pleats are drawn in the plate's own pixels as heights, and the shape is slid
    along the line of sight to meet them. The edges are as sharp as the cells of the distance field (2.4 mm here), and every line sits
    where the plate has it. Pleats must lean out toward their hem: flat steps with a groove between them look engraved.
20. `welcome/`: a whole small set for one figure, Dejean's Welcome. `cam.py` finds the plate's camera from her outline alone, `at.py` turns a pixel and a depth into a point, `smooth.py` takes the dots of a printed plate off sleek stone, and `hands.py`, `head.py` and `foot.py` rebuild what the print was too coarse to give. Eyes are drawn as heights over the face, never as balls set into it: balls bulge from the side.
21. `patina.py`: the last step, after the cast. Rubbed ridges, dark hollows, rain streaks and stains in several sizes, for bronze, marble or stone. Every critic had failed bare casts for one even tone. Run it again after each new cast, since the chart changes, and list the cast under `toned` in `src/sculptureSites.ts`.
22. `reshade.py`: the shade picture alone, made again from the full shape in half a minute. Rays must start about 1 mm above the skin.
23. `tortoise.py`: how to add a small modelled piece. Limbs, shell and fingers are written as distances straight into the figure's field, so there is no seam. Measure the old limb's sections first and start the new one inside it, then calm the join in a ball that fades out.
24. `deepen.py`: melted pleats and locks become cut ones, because what stands out at the scale of a fold is added again. It moves nothing and invents nothing. Read the figure once more with `one.py` after it.
25. Measure the head against the whole figure in plate and render before the last cast. `bob.py` shows how to enlarge one and give it a round crown.
26. **Two or more plates of one figure: build it from its joints.** `joints.py` crosses the rays of the solved cameras and gives every elbow, hand and fold in space, here within 3 pixels in three plates. `triton.py` then models swelling forms through those points and compares outline and shading from the same cameras. It took about two hours and beat the shaping model, which made flat slabs with loose arms of a figure 270 pixels high. It suits smooth, rounded sculpture.
27. `calm.py in out bones.json`: the raw shape has pocks all over. Name the bones and their thickness once; skin along them is smoothed up to a limit, so muscles stay, while faces, hands and hair are left as shaped. `sand` smooths a ball, `fill` closes a hole with rock, `rough` carves a blank back. Examples: `palais/music-calm.json`, `court/left.json`. About two minutes.
28. **Known objects are built, not shaped.** `palais/build.py` puts a violin and a bow of true proportions on the axis read off the shape, cuts the melted ones away and closes four fingers over the neck. Subdivide such parts before the cast (`ready.py` does), or their maps come out black.
29. **Two grainy plates of one view**: align and average them, trace the outline on dark grey, then let the image model draw it clear (`paint.py`, STR .7 to .75). Compare each limb with the plate. It has invented a third arm, an anklet and a slab behind the figure. Redo only that part with a mask, or cut it away (`court/left.py`).
30. **Measure before anything else.** `ratios.py` puts plate and shape at one height on a ruler. Every model used here pulls a body toward an average one: heads came out a seventh too narrow, hands a third too big, arms a fifth too thin, and critics who saw only the shape passed them. Check the picture the image model draws the same way, before shaping it.
31. **Carving on a wall** (`../../honour/panels.sh`, the best result so far for a small, blurred relief): lay every view flat, align and average, let the image model draw it clear at STR .62 to .66, take the facing of each spot from that picture, and add it up to heights with the ground pressed flat. Then lay our outline over the plate. Outlines hold, but heads come out a tenth to a third too big (`heads.py` sets them back), and the model puts tools, long hair and ornaments where the plate shows none. Flatten those.
32. **One figure, one plate: look through its camera, then bend.** `through.py figure.json shape.npz look.jpg` finds how the camera of the plate saw the shape, from
    eight or more marks, and lays our outline over the photograph. `--bend` then moves the shape in the plane of the photograph, by some forty pairs of points
    along the outline, until the two agree. Depth is untouched, so sides and back stay whole. A level view camera looks up by shifting its lens: upright columns stay
    upright, and the horizon lies far below the picture. Distance comes from how much round column drums sag. Example: `palais/music-plate.json`.
    Bend first and build afterwards: hands (`../body/hand.py`), instrument, block and stones go onto the bent figure at pixels of the plate (`palais/build.py`,
    which works in a folder `fit` next to the shape). Music's head is now 3 percent off the plate.
