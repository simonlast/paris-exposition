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

## Open

- The top of a thin slab, up to a hand's breadth thick, and ground beyond some 15 m still ask in full: the slab's own underside, and the length of a pixel on the ground, make it unsure.
- The time on the Mac mini.
