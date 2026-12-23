# Marquetry draws with WebGPU, and the card chooses the pieces

22 December 2026 · the whole scene · renderer

## Worked

- **`?gpu` in the address opens the fair with WebGPU.** The scene and its materials stay as they are: three.js gets a context that looks like WebGL and hands everything to WebGPU ([gl.ts](../src/marquetry/gl.ts)), and the shaders are translated while the page runs ([glsl.ts](../src/marquetry/glsl.ts)). The esplanade, drawn in software, differs from today's picture by more than 8 of 255 in 0.08 % of its values. Without the switch nothing changes.
- **`npm run check:webgpu`** draws small scenes both ways and compares them.
- **`?gpu&core=new`: the card chooses the pieces** ([chooser.ts](../src/marquetry/chooser.ts)), for the eye, the sun and the mirrors. It leaves out whole chunks, picks each piece by its distance and by what stands before it, and tells which finer ones to fetch. On a scene of 62 shapes 0.00 % of the pixels in three views differ from WebGL by more than 4 of 255, once both choose equally fine.
- A trial with plants alone ran in half the time on two hosted Macs, see [bench.md](../docs/bench.md#tries-on-their-own).

## Did not work

- **Turning the picture round twice.** The translator already turns it, so the first view of the fair was black.
- **The smallest build of the shader compiler** (`web-min-nocompute` of glslang) cannot compile what colours a pixel. The full one works.
- **Fixed lists in the trial.** Ten times the plants did not fit, and I first took that for a limit of WebGL.
- **Testing beside the fair.** With pieces it takes nearly all of a 16 GB container in software. Two of the first four runs were lost to tests that ran at the same time.

## Open

- The whole fair with `?gpu&core=new` has not been seen yet, and nothing of the fair has been timed on a Mac with WebGPU.
- Finding out what is hidden draws rough shapes first. In the small scene that took as many triangles as it left over.
- Shadows are still drawn whole each time they change. Tiles that are kept come next.

## The whole fair, 23 December 2026

The esplanade first came out as one grey slab. It was the simplest step of the Paris streets, 32 triangles for 6.5 km, which stayed because pieces were sent in the wrong order: what was missed most was fetched first, and what came last was sent first. Now what is missed most is sent first, at most 64 steps are on their way at a time, and what waited 30 frames is asked for anew. A piece that is rougher than was asked for no longer hides what is behind it.

With that the esplanade is drawn with its buildings, gardens and trees. In software, with only 320 MB for pieces, 9 % of the values are still more than 8 off today's picture: plants are coarser for want of room, and some shadows had not been drawn again. Not timed on a Mac yet.

It takes 9 million triangles there. 80,000 bedding plants are in view, and even a plant 300 m off, a pixel or two high, takes 34. About 2 of the 5 million triangles counted for beds are beyond 100 m. Merging far plants is the next saving.

What stands around the eye is now fetched as well, once all that is in view has come, so that a turn of the head does not show rough pieces. Not measured yet.

## Climbing on the Mac mini, 23 December 2026

Milliseconds of a frame and, after the slash, of our own code. One visit each, so a millisecond or two may be noise. The series is in [mini.json](../docs/bench/mini.json).

| Version | Cours | Garden | Esplanade | Map |
|---|---|---|---|---|
| today | 55.4 / 18.4 | 34.4 / 10.5 | 35.0 / 8.8 | 82.9 / 23.4 |
| 747461db, first with the card choosing | 157.9 / 46.8 | 33.2 / 11.0 | | 60.8 / 30.1 |
| daa4a850, no vain search for room | 44.2 / 23.2 | 33.9 / 11.9 | 36.5 / 10.7 | 61.5 / 30.0 |
| 4a0d035c, half the work for each draw | 39.0 / 18.5 | 32.3 / 10.1 | 34.0 / 8.9 | 58.2 / 23.5 |

- **The search for old pieces began anew in every frame** once the room on the card was full, and took four fifths of the frame at the Cours. It now stops after one round without a find.
- **Shadows asked for pieces of a fifth of a texel**, far finer than their picture can show. They now ask only for what is above one texel.
- **Draws that only follow the camera are written down once and repeated** ([again.ts](../src/marquetry/again.ts)). Which numbers change is found by watching two draws for each name, so no material has to say. At the esplanade 403 of 435 groups are repeated for the eye, in about 30 calls. The picture differs from one with every draw made anew no more than two such pictures differ from each other. `renderProbe.anew = true` makes every draw anew.
- A number that begins to change without warning is wrong in the other draws for one frame, then followed.
- The card needs 21 to 43 ms, and 37 % fewer pixels save only 6 to 9 % of that. So it is the geometry that costs. The largest single thing is the river's mirror on the map, 16.8 ms.
- **Triangles that make no dot are left out before they are drawn** ([chooser.ts](../src/marquetry/chooser.ts), `corners`). When the card writes the corners of a piece it first finds where its vertices fall in the picture. It drops triangles that face away, that lie beside the picture, and small ones that cover none of the points where the picture is sampled. In a test scene of 40 materials that leaves 70 % of the triangles near by and about half far off, and every dot is the same, with four samples a dot. It works only where a shader leaves each vertex where the shape has it, so not for leaves in the wind yet. `renderProbe.uncut = true` draws all.
- **A mirror's pieces follow its own picture**, which has fewer dots than the window, and the river may be up to eight times coarser when it is seen from high up: water then gives back a fiftieth of the light.
- **The houses of Paris, 1.7 million triangles, were never cut in pieces**, since they keep their places as four short numbers. Now they are, and what is hidden of them is skipped. They hardly get simpler with distance: at 6 km 80 % of the triangles are still there, because every house keeps its numbers for colour. A simple shape for the far city is open.
- What went wrong on the way: with a margin of a hundredth of a dot, edges of shadows changed, since a card may round places to a sixteenth of a dot. Shadows were first tested with the picture of the eye instead of the sun's. And draws were forgotten when the lists on the card grew, after they had been left out for being repeated, so an object could be missing for one frame.
- **Repeating draws was slower at first**: 43.9 instead of 38.2 ms a frame at the Cours, 37.2 instead of 32.8 in the garden, 38.9 instead of 34.6 at the esplanade, 60.8 instead of 58.1 on the map (7cf94d5e, one visit each). While the eye turns, about ten names change for hundreds of draws in every frame, and our own code went through each of them. Now a value that many draws hold is kept once, and a small step on the card writes it to each draw. Our code only touches the few values themselves. To be timed.
- **What the eye cannot see is no longer sorted out twice.** Our code still asked for every object whether it was in view or hidden, before the card did the same for its pieces. `renderProbe.sorted = true` brings the old way back.
- **Tried, no gain: thinning leaves by how far they are seen from outside.** In a hedge only a third of all leaf surface is seen, so I let hidden leaves go first and grew only what stays in sight, then also kept the outline, averaged colours and looked again after each step. Measured against the full plant at 24, 64 and 128 m, with the same number of triangles the picture came no closer than with the present way. The present steps at half a pixel are about as far off as four samples a dot are by themselves. Two things showed on the way: a tied rose loses a third of its light from 64 m on, and one whole pixel instead of half differs about twice as much as sampling does.
- **What each view draws, counted by name on the mini** (`tools/proof/census.js`, 92d90d90): 8.1 million triangles at the Cours, 12.2 in the garden, 13.1 at the esplanade, 6.7 on the map. One group with box, bedding and grass has 9.1 million of the garden's and 10.1 of the esplanade's.
- **Leaves may now be one dot off instead of half a dot.** I compared single plants with the full shape in software at 6 to 40 m. With one dot a box plant or a privet is at least as close to it as in today's renderer, which closes leaves with distance, and takes the same number of triangles or fewer. It goes only for shapes whose maker says that they are a mass of leaves (`userData.massed`). Whether it flickers when walking has to be seen.
- **The wood of the Cours pavilions was never cut in pieces.** A shape that keeps its places as shares in short numbers and has over 30 % small loose parts was refused, since vertices could not be added. They can now. The wood of the Provence pavilion goes from 24,000 triangles to 13,400 at 120 m and 7,000 at 600 m.
- **Looking at each triangle costs more than it saves** at eye level: 1.6 to 3.9 ms against 0.9 to 1.8 ms. It now looks only at pieces whose triangles are about as small as a dot, and copies the rest as it did before.
- **A full store** searched for old pieces again and again, up to 6.5 ms a frame. What can go is now gathered once for each time the card tells what it uses, and nothing is asked for in between when there is no room.
- **Tried and taken out: leaves that hide what is behind them.** The depth of the last picture, moved to where the eye is now, was used to leave out pieces. The picture stayed right, but behind hedges two plants deep not one piece was left out. Leaves have gaps, and the farthest thing seen through them counts.
- **Of small shapes in rows only the first was drawn.** Copies of shapes under 200 triangles are kept in runs of up to 64. Since abf6c25d small shapes go to the card too, and there each run became one copy: boards, kerbs and boxes were missing. All times of core=new from abf6c25d to 0577266c are a little too good for it. Found by drawing the bridge alone, before and after. Each copy goes over by itself now, 320,000 more in the whole fair, and the lists of them on our side are let go.
- **The carved panels and shop goods of the bridge are cut in pieces.** 199 meshes with 9.1 million triangles had an older way of their own to get simpler, or kept their numbers between others. At the Cours they were 173 draws with 1.4 million triangles. With `?core` the panels leave out what they need to fold, and lists between others are taken apart first. What stays outside the pieces falls from 11.6 to 2.5 million triangles in the whole fair, mostly lamps, tree feet and glass.
- **What was asked for could wait for ever.** A step can only be drawn once the simpler steps beside it are there. If those were behind something nobody asked for them, so 48 of 316 pieces stayed too rough at rest. The store asks for them itself now.
- **The site shadow was drawn again without end at rest,** 6.3 to 9.7 ms a frame on the mini (measured by the proof thread): anything that came or went for the eye counted as news for the sun. Now only what the sun missed counts, and with a full store it looks ever more seldom.
- **A wall that is not drawn from behind no longer hides anything from there.**
- **Long bars grew into spikes.** Where loose parts are left out, the others grow around their middle. A leaf hides that, but the end of a long bar goes far: seen on an iron door and on shop goods. How far a part grows now counts as error, except in a mass of leaves.
- **Letters were left out like leaves.** Of "JUNGMANN ET Cie" over a bridge shop only G, N and C were left at six dots high, a little larger than before. In anything but a mass of leaves a part that goes now leaves an error of its own size, so all letters stay until they are smaller than a dot.
- **Guessing which shapes are leaves was wrong, so the makers say it now.** The rule was: small loose parts that face many ways. On the Mac mini the curved tiles of a roof beside the main avenue (A48013) had about 15 holes, and such tiles fit the rule. Beds, hedges and tree crowns now carry `massed`, and nothing else is thinned like leaves. The holes still have to be seen gone on the mini.
- **Leaves go by their own size.** A leaf that goes now costs about half its width, and one that grows a quarter of how far it grew. Before, long leaves were judged by their length, so finely curved petals and leaves hardly got simpler. Against full plants with 64 samples a dot, a pelargonium at 40 m takes 2,364 triangles instead of 8,810 and a privet 27,332 instead of 40,436, and at 16 and 40 m both are closer to the full plant than four samples a dot are. Box is a little further off than that (4.4 against 3.5 at 40 m). *Tried first and taken out:* an error of an eighth of the leaf took seven times fewer triangles and turned plants into blobs.
- **A kept picture kept its holes.** The sun's shadow and the mirrors in the shop glass are drawn once and stay. If the list of corners was too short that time, whole groups at its end were missing. The shadow was drawn again only later and ever more seldom, a mirror never. Both are now drawn again within three frames once there is room, and mirrors also when finer pieces have come. The sun starts with twice the room. When room runs out, a piece with many corners no longer fits while small ones still do. That matches the pictures from the mini, where the shadow of a building kept its statues and flags and lost its walls. It is a guess until it has been drawn there, and so is the same cause for the black panes.
- **The small sun maps were drawn with far too rough shapes.** Shop fronts and the quay passage have small, sharp maps of the sun of their own. Their camera has no perspective, but the choice of pieces took it for a lens 23 m away. By the numbers a shape could be more than ten dots of the map off. A shape may now be a fifth of a dot off, as in the other shadows. These maps were also never drawn again when finer pieces came. They are now, and the shadows that stay take turns, one a frame, so that no frame waits for all.
- **The shadow around the visitor scrolls.** It was one map of 96 m that was drawn whole every 18 m of a walk ([shadow.ts](../src/renderer/shadow.ts)). Now it is 16 by 16 tiles of 6 m that stay where they are in the picture. A step draws only the strip that is new, in place of the one left behind, and at most one strip a frame. A walk of 190 m in a test scene took 72 strips, never two in one step, and at five places no colour value differed by more than 8 of 255 from a map drawn afresh. The same holds with WebGPU against WebGL. When finer shapes arrive the map is drawn again a quarter at a time. It is as deep as the whole fair now, so walking towards the sun redraws nothing either. Both renderers use it. Not timed yet.
- **The shadow judged small triangles by the wrong grid.** The fair takes three quarters of the shadow map, but the test for triangles that meet no dot used the whole map. It takes the part that is drawn now.
