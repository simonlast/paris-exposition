# One look for plain sun and plain shade

26 December 2026 · Renderer · `src/renderer/shadowSteps.ts`, `sunSame` in `src/renderer/shadow.ts`

At Moser's garden the sun's shadow takes 6.1 to 6.6 ms of the 21 ms of all finishes (Mac mini, measured by leaving it out: `tools/proof/parts.mjs --less=sunShadow`). Sunlit ground asked the shadow map 16 times, plain shade 28 times, the rim of a shadow up to 60 times. For most dots all of those give the same answer.

## Worked

- **The map keeps the nearest and the farthest depth of each block of its dots**, with a rim around it. A spot that lies before the nearest is all in sun, and one behind the farthest all in shade. Only where neither is sure is everything asked as before, so the picture is the same to the last bit: six views in software, with lawn, beds, posts, a wall and a tree, differ by nothing.
- **Two sizes.** The near steps hold good for 8 dots of the map around a spot, the wide ones for 16, for ground that a pixel meets at a slant.
- **They lie in the map's own smaller steps.** Some finishes read 16 pictures already, which is as many as many cards allow, so there was no room for one more. WebGL can't read a single depth of a map that compares, so this part is written for our translator only (`#ifdef MARQUETRY`).
- They are made anew each time a part of the map is drawn. `tests/marquetry/sun.js` works them out from the map and compares, also after walking on, when the map is drawn in parts that wrap around.

## Did not work

- **The sun worked out once for each dot of the screen** (`?sun=`, 6ce061396): slower at all three places, by 5 to 14 ms. It stays out.
- At first the steps were made from a map that had been told to clear and wasn't cleared yet, and all lay in shade. The renderer puts off a clear until something is drawn, so whoever reads by himself asks for `encoder(true)`.

- The first version drew right in small scenes and was refused by the Mac mini's build. naga learns that a picture holds depths where it meets a comparison, so a finish that read a single depth before any comparison had the wrong type. The translator now puts one comparison ahead of each such read (`depth_` in `src/marquetry/glsl.ts`), and `tests/marquetry/glsl.test.mjs` runs the real translator on both orders. **Small scenes don't meet every finish: before handing over new shader text, have all of the fair's translated.** In a container the shader step can do that much (all 236, a minute once the shapes are cut), though it can't draw the squares.

## Second step: the tilt of level ground

On the Mac mini the first version won only 0.1 to 0.4 ms. Trials that change the shader text on a finished page (`tools/proof/parts.mjs --sun`) showed why: the many looks cost 5 ms at Moser's garden and 1.9 at the bridge, and open ground still took them all. Plain shade was known at once, plain sun hardly ever. Level ground lies aslant to the sun, so within a block its near end, or its own underside there, seemed to shade the spot that asked.

- **Every depth is now told as it would be in the middle of its block with the tilt of level ground taken out**, and whoever asks does the same with theirs. There is one sun, so the tilt is the same all over the fair. Any tilt gives a right answer as long as both use the same, so walls and leaves stay on the safe side.
- The margins follow from that: how far each sample can come above or below level ground, and two dots more, as a sample reads whole dots.
- The picture is the same to the last bit in four views in software, and one dot apart under a low sun. On a slab with a lawn most of the open lawn is now known at once, where nearly all of it asked in full.
- **Compare old, new and old again.** One view differed in 208 dots, only because finer shapes arrived between the two pictures.

## Open

- A face that is in the map itself, as the top of something drawn from both sides, still asks in full. Its own dots lie closer to it than the margin.
- Walls ask in full, and so does ground beyond some 23 m, where a pixel is longer than the wide steps hold good for.
- The time of the second step on the Mac mini.
