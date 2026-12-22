# The avenue beds and the Cour des Métiers beds, and leaves lit from the wrong side

22 December 2026 · Planting · A45549S, A45578S, A47172, A47173

## Worked
- **Leaves were lit from below.** `disc` in `src/weave.ts` and the blade of `broadleaf` and `perilla` wound their triangles against their normals. Geraniums, ivy, nasturtiums, hollyhocks, begonias and trailers showed their undersides, lit from the ground, all over the fair. `tests/plantFaces.test.mjs` now checks every species at every level.
- Avenue beds: level round grey-green leaves with dark gaps, broken terracotta and white heads that crowd towards the hedge, lobelia between them, a clipped box edge with a flat top, dug soil, a few standard roses, and marigolds and long grass at the foot of the hedge. All of it can be seen in the two plates.
- Cour des Métiers: a dense golden band with a sharp outline, and dark red planting about twice as high. A47173 shows the band on the basin side too, so it runs all the way round.
- Joined with the redder, taller bed before Mulhouse that another branch had built from the same plates: `paleBed(…, full)`.

- Second pass after a critic (2 for the match, 3 up close, where 0 is best): smaller geranium leaves with scallops, faint zones and a bright rim; heads of separate florets; a box edge made of tufts on a clipped top and sides with a dark inner layer; plants 28 cm apart so that they close over the soil. The flowers, lobelia and box in the kerb view now take about 1.07 million triangles.

- Cour des Métiers after a critic (1.5 for the match, 2.5 up close, not judged again): the outer row of the gold and of the red is set along the line first and the rest filled in behind, so the edge is straight and meets the grass. Finer leaves, a browner red with a few pink tips, a creamier gold.
- **Light through a leaf** turned every leaf yellow-green, so red ones went orange and gold ones lemon in low sun. The shader in `src/bedding.ts` now keeps red and cream leaves in their own colour.

## Did not work
- Box leaves spread evenly through the whole hedge. It looked like confetti over a hole, however many there were. Leaves belong on the clipped surface.
- Round leaves without a notch from 2 m on. They saved the most and looked like lily pads.
- Colours tuned under the old light. Once the leaves faced the right way they turned mint, and every pale species had to be darkened.
- Leaves that wave and cup as much from 5 m as from 1 m. With few corners they look like folded paper. `pale` pelargoniums stay almost flat.
- A lobed leaf of 144 triangles for the golden band. The plants stand 12 cm apart, so it has 56 now and only within 1.7 m.
- A geranium leaf with 35 points round its edge. It lost its scallops and looked cut with scissors. 42 points follow them.
- Changing a shared species for one bed only. The taller red planting stood up as shrubs before class 7, and the cream-edged leaves of the Indochina court glared once they faced the light. Both were set back by eye against A47983 and A46203S. Draw every bed that uses a species after changing it.
- Three browsers drawing at once. The container runs out of memory. Two is the most.

## Critic
- 0 is best. Avenue beds 2.5, then 2.5 again. Cour des Métiers 2.5. Each bed was changed after its last critic and has not been judged since. Neither has passed.

## Inferred
- The kinds in the Cour des Métiers: golden feverfew for the band, iresine or a like plant for the red. The plates do not settle them. The soil is hidden in every plate.

## Open
- The golden leaves turn lemon, and the red ones copper, where the low sun shines on them.
- The plants of the avenue beds still read as separate domes from 1 m.
- Grass blades lie on the stone kerbs of the Cour des Métiers. That is the lawn's edge, not the bed.
- A view from the kerb over an avenue bed, in a wide cone with nothing hidden left out: its flowers, lobelia and box took 1.4 million triangles and now take about 0.96. The saving is triangles without area at the heart of every curved leaf, plainer leaves in deep shade, and nearer steps between levels. The lawn in the same view takes over 3 million. Frame time and shimmer were not measured.
- The sky light has to be baked again, because the soil of the avenue beds is new fixed ground.
