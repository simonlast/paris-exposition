# Fewer and cheaper triangles far away

Branch `claude/project-thread-f0rpf8`, after 20c4368b. At the south esplanade the card worked 27 ms on a frame: 9.7 for the scene, 7.7 to find out which triangles show, 5.9 for the lists of corners, the rest for choosing and contact shadows. 10.7 million triangles are chosen there and 254,000 show.

## Worked

- **The clock of passes** ([passes.js](../../../tools/proof/passes.js)) counts work that is handed over ahead of an open pass. Before, "shows: ..." took no time in any list.
- **Lists of corners without waiting** (`whole` in [chooser.ts](../../../src/marquetry/chooser.ts)). Where a piece goes in its list is known when it is chosen. So nothing has to be summed up again for each piece, four pieces share a group of 64, and one reading gives eight corners. Views that find out what shows no longer look at each triangle before, which on the mini cost 1.4 ms more than it saved.
- **Plants go on getting simpler** (`fewest` in [cut.ts](../../../src/marquetry/cut.ts)). No shape was simplified below 48 triangles, and at the esplanade 108,000 plants stand more than 160 m away, each about 20 dots large. Leaves now go on to 6 triangles, by the errors that [measure.ts](../../../src/marquetry/measure.ts) finds in pictures. Counted without what hides, beyond 160 m: 4.63 to 1.95 million triangles, all beds in view 14.2 to 11.7. A lawn stays as it was: its blades leave by a rule of their own, which pictures of the shape cannot measure.
- **No wind where it moves less than half a dot.** Eight sines for each corner of a leaf. It fades out from 30 to 45 m in beds and from 50 to 80 m in crowns, farther with a long lens.

- **Bedding draws again in the old renderer.** Since [dots find their place](2026-12-23-dots-find-their-place.md) its finish set `SUN_OFF` behind the text that uses it. three.js alone refused the program and every bed and hedge was gone, and Marquetry used 0 instead of 5 cm. A finish now names a function for it. Found by looking at a picture of the Gant garden (A47096S), which no test does.
- **Trees show only their leaves that show** (`Alone` in [shows.ts](../../../src/marquetry/shows.ts), `caught` in [gl.ts](../../../src/marquetry/gl.ts)). The crowns are not cut in pieces: three.js draws them with a list of bunches. So all their leaves still got their finish, 3.7 of 16.4 million triangles at the esplanade by the census of ef4790a6, and about as many at the Cours. Now any solid draw of three.js with 20,000 triangles or more waits until the lists are drawn. It is drawn bare with the rest, so trees also hide beds and the other way round. The card then writes down the corners that show, each with its copy and its vertex, and the same finish looks up what it needs from the same buffers. In a grove of 42 real trees every dot is the same in three views, 2.7 million triangles from the ground. In the test scene `pieces near by` the leaves in front leave 13,429 triangles of the knots to be drawn instead of 35,320.
- For that the trees must be drawn with everything else. They used to come last (`renderOrder` 1), which helped when what stood before them had to hide them.

## Did not work, counted only

- **Pieces of plants behind other plants**, tested against what showed in the frame before, then against its depth. Counted for the real beds and trees of the esplanade. With the exact outline of every piece 39 % of the triangles go to the north and 27 % to the south, with a box round each 33 and 20 %, with the balls there are now 19 and 5 %. Room for how far the shader moves a crown takes a third to a half of that again. Worth another look once the trees and the finish are cheap. The depth of what is near alone hides 2 %: far plants are hidden by plants that are far as well.

- **Whole pieces hidden by others.** In the example valley 67 to 85 % of all pieces show at least one triangle, so there is little to skip.
- **Leaves that no side shows, within one plant.** Looked at from 96 sides, every leaf shows from one of them.
- **Leaves deep in a bed.** Up close 45 % on average of the triangles in the middle of a bed show from no side, at 150 m 25 %. That needs a list for each place in a bed and gains perhaps a quarter. Kept in hand.

## The Ville de Paris

Counted with the real trees and buildings, at x 214, z -180, looking north. 11.2 million triangles of trees stand in the picture there, 3 to 5 million at the other places. That is why it is slow. With the building as a plain box 255,000 of 9.8 million show, and 12 in 100 bunches of leaves show at least one leaf.

- **Room.** Draws of three.js that wait had room for 8 million triangles. The rest was drawn in full. Now 16.
- **Finest leaves.** Up to 1,800 leaves within arm's length have 470 triangles each, wherever they are. Most hang overhead. Only those in the picture are listed now: 1.46 million triangles fewer here, 0.77 at the Cours.
- **Walls.** Only plain boxes hid what stands behind them. Now every large upright triangle of a still, solid shape does (`facesOf` in `src/renderer/cover.ts`). A shape counts if it throws the shadow of its plain form, because then its finish does not move it. At the Cours 1,027 trees are hidden instead of 39 and the trees need 3.4 instead of 5.3 million triangles. At the Ville de Paris 169 instead of none, but the trees behind stand over its wall, so that saves only 0.4 million. It costs the page 0.3 to 1 ms in a container while the eye moves, 2.3 at the Cours.
- **Leaves hide little.** Tested with the ball round each bunch against what stands nearer, leaves alone hide 1 % of the far trees and 20 % of the near bunches.

## Open

- Times on the Mac mini, also for the trees. Cards that number triangles (`primitive-index`, as the Mac does) take a way through the bare pass that software cannot run, so look at the trees there first.
- **The shader of a crown moves leaves up to 3.2 m** from where the shape has them. Balls that tell whether a piece is in view know nothing of it. That only concerns the crowns that are cut in pieces, for mirrors and lamps. Beds and lawns move by centimetres.
