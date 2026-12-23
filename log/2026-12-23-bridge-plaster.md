# Bridge plaster, edges and pylons

23 December 2026 · Murals and bridge

Six walk views at 16:00 beside the plates. The walls gave the bridge away most: they were streaked like wood.

## Worked

- Measuring streaks as a number: change of tone across the wall over change along it. A47154 gives 0.97 to 1.10, ours gave 1.41. There were no rain lines on these walls in 1925. They were weeks old.
- Dividing a scan by its own wide average (`textureLod(map, uv, 4.7)`). The grains stay and the scan's clouds go. Those clouds show how a scan repeats.
- Clamping what is left. Rare dark scars in the scan come back every tile and are easier to see than anything else.
- Reading the colour from two plates. Beside the dry road the sunlit wall is brown in A45530 (0.66 of its light, a sixth more red) and nearly grey in A47154 (0.73). The finish lies between them.
- Blunt edges of 13 mm, with a chipped skin where the normal turns fast.
- The central arch has its own colour for the plain panels. They now share `soffitRed` and the finish of the beams.
- Taking the same recipe to every other building: `stoneSkin` and its twin in `facade.ts` now have a floor under the dark specks (`specks`), half the slow stain and a third of the mended patches. Each building keeps its colour and coarseness. Looked at beside the older version on the pharmacy (A45698S) and in the French gallery (A45557S).
- The carved slopes of all three casts (arch, shop panel, pillar) had never been drawn. The shader set `normal`, but three.js had already built the frame for the plaster's grain, and the grain then put the coarse slopes of the mesh back. `tbn[2]=normal` after setting it mends that. Any shader that changes `normal` after `normal_fragment_begin` on a material with a normal map needs the same line. Contrast of the arch in A47154 went from 2.1 times the plate's to about 1.7, and its lines are thin.
- The white dashes on the corner plinths: the end of a block lay 1 mm behind the face of another. Seen edge-on, its slivers came through. One block now makes the corner.

- Looking for the same fault in the other 102 casts, with a switch in the shader that leaves the fine slopes out. Bernard's middle panel, class 7, the main gate and Belgium all change, so theirs are drawn. Swapping pictures from the page proves nothing here: `keep.ts` puts its own back.
- Taking the rain threads off every carving made for the fair (`unrained` in `src/sculpture.ts`). Old stone, marble and bronze keep them.
- A47154 looked brown because it had no sun. Its plaster has the plate's hue (red over blue 1.42 against 1.44), but the fronts had .39 of the road's light where the plate has .78. Fronts and sides differ two to one there, so a veiled sun stands in the east. At nine o'clock with half a haze: fronts .77, sides .35 (plate .39), flutes .62 (.67). Measure walls against the road before touching their paint.

- The walk itself, compared wall against dry road at eye height. The sunlit walls were a fifth redder than the road against green, the three plates say a ninth to a seventh. The paint lost 3% red and gained 2% blue. In A45530 red over blue is now 1.20 where the plate has 1.22 (it was 1.40). A fresh judge who did not know which was which chose the new walls in six views of six.
- The carvings on the pillars had half the light of the shaft, the plate has seven eighths. The street's shadow map smeared them, as it had the arch flowers. With `userData.fine` and half the slope they have two thirds.
- The dashed dark seam between neighbouring shop fronts: the buried end of one block had its front edge exactly in the face of the next. `buryEnds` in `street.ts` pulls it back.
- The return beside the central arch in A47154 has flat boards with one thin step and one slope, and soft waves in the rounds. It had triangular ridges and black cuts.
- The walls looked like one flat colour because their clouds were ten times too weak. The `wear` picture only runs from .47 to .53, and the shader treated it as if it ran from 0 to 1, so its clouds and chips never showed. `cloud()` stretches it. Look at a picture's range before setting an amount.
- The foot of the walls and the plinths are lighter than the wall in A47154 and A45530, not darker: pale dust. The plinths' top edges are broken down to white plaster, in an uneven line.
- The slow wave of the float in `stoneSkin` drew ridges a hand to a metre long on Monaco's side wall. A46149 shows a true, even wall, so the wave is a fifth of what it was, on every wall with this finish. Unevenness of 1 to 8 cm there: plate .35% (its own grain included), before .64%, now .29%.

## Failed

- Following A45530 alone. In the walk's low sun the whole street turned the colour of caramel.
- A greener wall, as A47195 suggests beside its white sills. Measured in A45530 it came out olive: red over green is 1.20 there, and the old ratio gives 1.18. Only the tone went down, by 3%.
- Judging recuts of the arch flowers by eye in the scene before the slopes were drawn. Three of them looked level or worse, but nobody saw their fine part.
- Trusting one comparison about the pylons. In A45499S they look 13% too big. The laser survey has 380 points on each coping and gives 5.8 to 6.0 m, as built. The gilded group is too big by the same share, so the camera is wrong.

## Pale sandstone, not brown (Simon, 23 December, 19:01 UTC)

Simon on the walk: "a little bit too brown. Shouldn't it be more like a lighter sandstone-y type thing?" Measured against the dry road in the same picture, sunlit wall, red, green, blue:

|                                 | red | green | blue | red over blue |
| ------------------------------- | --- | ----- | ---- | ------------- |
| A45530                          | .77 | .70   | .63  | 1.22          |
| A47154                          | .82 | .78   | .73  | 1.11          |
| Walk, release 40                | .70 | .62   | .51  | 1.38          |
| Walk, paint 1.28 times as light | .89 | .80   | .66  | 1.35          |
| Walk, less yellow too           | .93 | .85   | .75  | 1.23          |

- The paint (`stucco.color`) returns 1.28 times as much light. The yellow came from the scanned dust, so it is taken out in the shader and the paint itself stays neutral.
- Both views were set for the darker paint. A45530 has a calmer sun (4.4, was 5.25) and A47154 less exposure (0.6, was 0.95).
- The row in the shade is still darker than in either plate. That is light, not paint: don't lighten the paint for it.
- Open: A45530's own light. Its sunlit wall is now as bright as the road (1.10 against the plate's .70) and has no warmth (red over blue 1.0 against 1.22). The calmer sun was not enough.
- Drawing A45530 in a 16 GB container needs a swap file. Without one the picture comes out black.

## Inferred

- Where the soot lies on the pylons, apart from the face seen in A45499S: cornice, capitals and the wall between the columns.

## Open

- In raking light the pillar carvings are still darker than in A47154 (.66 of the shaft against .87), and shaded walls lack the sky's blue. Both wait for more light from the ground and sky.
- The seated figures at the feet of the pylons and the carved trophies. Rol 753 shows one corner very sharply.
- The carving on the arch still has more contrast than the flowers of A47154, partly because the light that comes back from the ground is too weak there. Its blurred shadows are gone (`userData.fine`: finer than the street's shadow map, so it casts none).
- The scan's small nicks can still be seen to repeat on the flutes at arm's length.
- `CAST` keeps its rain threads. They come from the plinths in A45501S and A46215S.
