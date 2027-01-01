# Rendering

What a builder has to know about how the fair is drawn. The library that draws it is [Marquetry](../src/marquetry/README.md), what it does not draw yet is [ranked here](one-way-of-drawing.md), and how to measure is under [performance](performance.md).

## Graphics pipelines

On the hosted Mac the longest part of loading is neither building nor downloading. The driver builds one pipeline for every pairing of a shader program with a target's pixel layout, and it does so at the first draw, one after another. `node tools/shaderCost.mjs --gpu` measured 46 ms for each large program there. Leaving out shadows, reflections, bounced light or haze barely changed that, so the number of programs matters more than their contents. Every new variant of a material costs load time.

- Give any target that draws the city the shared layout in [viewTarget.ts](../src/renderer/viewTarget.ts), so that it reuses the pipelines of the main view.
- [prepare.ts](../src/renderer/prepare.ts) compiles the opening view's surfaces first and the others only after the first frame. The driver works through its queue in order, and one lookup of the first frame waited 6.9 s behind programs that frame does not draw.
- Drawing the bridge and shops early into a few pixels, to build their pipelines while the workers are busy, was tried and dropped. On the hosted Mac's three cores it slowed the workers by more than it saved.

Pipelines also set the frame time. Chrome on a Mac keeps [at most 96 and then drops all but the last 64](https://github.com/google/angle/blob/main/src/libANGLE/renderer/metal/mtl_pipeline_cache.h). By our count a frame that needs more than about 85 rebuilds some of them every time it is drawn, which costs 25 to 40 ms on the hosted Mac. A pipeline is one program with one vertex layout (the type, stride and instance step of each attribute), one target and one blending. `npm run perf:check` counts them per view and the limit is 80. To stay under it:

- Make a new finish a branch or a uniform of an existing program, as [italy/materials.ts](../src/places/italy/materials.ts) and [cours/materials.ts](../src/places/cours/materials.ts) do. A number in `defines`, or a missing map, makes a new program. For a missing normal map, give a shared one and set `normalScale` to zero.
- [alike.ts](../src/renderer/alike.ts) evens out finishes that differ only in maps, vertex colours and number formats. It does so by itself for plain finishes and for code that never asks which maps are there (`USE_MAP` and the like).
- Reuse an existing vertex layout. Do not store colours as floats in one mesh and as bytes in the next.
- [blend.ts](../src/marquetry/blend.ts) lets joined finishes share a program even when their code differs. It lays the shaders beside each other statement by statement and puts what only some of them say behind a switch. Builders write `onBeforeCompile` as before. A finish keeps a program of its own when it is see-through, `BackSide`, flat-shaded or physical, when its vertex layout differs, when it drops pixels and the others do not, when more than 160 statements differ, or when one name means two things in two finishes.
- Data that steps every few instances belongs in a texture, as in [treeCrown.ts](../src/plants/treeCrown.ts). Each step rate is a layout of its own.

## A picture for every turn of the screen

**Off since 30 December, evening:** Simon saw looking around and rising jitter. Every picture is drawn, unless a trial sets `renderProbe.every` to 0, 2 or 3 ([why](history/log/2026-12-30-only-drawn-pictures.md)). With it the card gets two or three turns of the screen for a picture, and the newest one is moved to where the eye is at each turn ([why and what it is worth](history/log/2026-12-30-a-picture-for-every-turn.md)).

- `src/marquetry/patient.ts` holds back what goes to the card and lets it go in parts. The answers wait as well, and so does what is destroyed.
- `src/marquetry/between.ts` keeps the last two pictures with their depth and shows them for another projection. What one lacks the other has, as long as the eye is between the two.
- `src/marquetry/beats.ts` says what each turn does. First comes what one sees, then the card's next part.
- `src/app/moved.ts` foresees by the clock where the eye will be in the last turn that shows a picture, has a little more drawn beyond each edge, and lets the eye no farther than was drawn.
- A new way of drawing that reads an answer from the card gets it one or two pictures later there. Don't count in turns of the screen.
- Moved pictures are never told as drawn ones, in no log and no measurement.

## Each picture stays equally long

Where the card needs longer than a turn of a usual screen (16.7 ms) while one moves, pictures are begun a fixed number of turns apart and laid onto the page on that beat, however soon each was ready ([why](history/log/2026-12-30-an-even-beat.md)). Where it keeps up nothing changes.

- `strained` in `src/marquetry/beats.ts` tells whether a beat is needed, `rhythm` how many turns a picture gets. Both go by what the card and the page took lately, and by nothing in the scene.
- `src/app/onTheBeat.ts` begins and lays down. The picture waits in the card's own sheet meanwhile (`withholds`, `lays` in `gl.ts`), so there is no copy.
- `renderProbe.steady` set to true or false decides it for a trial.

## Never under thirty

`src/marquetry/floor.ts` lets pictures in motion do less where the card would need more than there is for thirty a second: less is loaded with each, and patches of shade for later come in fewer of them; mirrors, shapes and dots stay as they are ([why, and in this order](history/log/2026-12-30-never-under-thirty.md)). At rest everything is drawn. New work that could come a picture later asks the shared allowance (`allowance.ts`), and then it gives way by itself. `renderProbe.press` sets it by hand.

## What walls hide

About half the triangles of a street view stood behind walls. [cover.ts](../src/renderer/cover.ts) draws the 128 largest plain boxes in view into a small depth picture on the processor. Whatever lies wholly behind it is left out of that same frame, so nothing appears late after a turn. It serves the eye alone, never a mirror or the sun. A mirror is often a narrow strip or a few panes: it tells its windows ([windows.ts](../src/renderer/windows.ts)), and bunches of leaves that stand in none of them are left out.

- A plain `box` part of the kit with at least 5 m² of wall hides things without further work. Transparent and alpha tested materials do not. A surface shader must not cut holes in such a box.
- Fixed meshes and batches are tested whole, so keep a batch compact. One that spans the site is never hidden.
- Things that stand in great numbers belong in a [Crowd](../src/renderer/crowd.ts), which chooses among small clusters, as the city's trees do.
- A mesh whose vertex shader moves it by more than 0.3 m must set `frustumCulled = false`, or it may vanish early.
- A whole building or rockery gone from the page while its shapes exist: look for a corner that is no number. One is enough to spoil the boundary of the mesh. `Form.tri` leaves such faces out since 27 December 2026.
- A hole in `Form.slab` that reaches past the outline isn't cut, and what stands in it is buried (Indochina's southern beast).
- To check, draw the same view with `Cover.prototype.hidden` returning false. Single pixels may differ in hairline seams between walls, where the full scene leaks through.

## Joined drawing

On a Mac every separate object costs 10 to 20 µs and a piece of a joined object about 1 µs, so the number of objects decides more than the number of triangles. [joined.ts](../src/marquetry/joined.ts) therefore takes all fixed parts apart after the scene is built and puts those with one finish into one object. Before each pass it chooses the pieces in view, and one call draws them. Places and colours are in a texture, which costs nothing measurable. Builders do not need to do anything: make meshes as usual, and share finishes.

A mesh is joined when it is opaque, uses `MeshStandardMaterial`, casts and receives shadow like its neighbours, and has no draw hooks. Some things need a word from the builder:

| What the mesh does                                     | What to do                                                                                                             |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| Swaps its shape with distance                          | `hasVersions(mesh, { shapes, cells })`, finest first, with the largest thing each leaves out in metres. Or use `T.LOD` |
| Draws fewer triangles with distance                    | `thinsBy(mesh, share)`                                                                                                 |
| Is filled again as the visitor walks                   | Give `instanceMatrix` dynamic usage and set `boundingSphere`                                                           |
| Hangs from something that moves                        | `movesAlone(group)`                                                                                                    |
| Needs to know who looks at it                          | `whenSeen(mesh, tell)`                                                                                                 |
| Carries a number for each copy                         | One instanced attribute of up to four parts                                                                            |
| Shows, hides or changes layers                         | Nothing. The mesh object still decides                                                                                 |
| Changes its own transform, vertices or triangles later | Not possible. Give it a draw hook, so that it stays apart                                                              |

- After the join a mesh is no longer in the scene. `scene.traverse` does not find it. `joinedIn(scene).groups` lists the parts.
- To draw the whole scene with one finish, use `renderWith()` instead of `overrideMaterial`.
- Finishes that differ only in `side` share a program when joined.
- A joined part may only change the state of the card through `renderer.state`. Told directly, the card and three's record drift apart, and the next picture shows the backs of walls.
- Normals are kept as four short numbers, whatever the builder made.
- The lists of a group hold every piece of the fair. A piece left out costs the card almost as much as a small one that is drawn, so each view gets short lists of its own (`pack`) with only what it draws, and neighbours in one shape joined. The sun and other passes that choose while they draw send stretches of the full lists instead.
- To change what is chosen in a frame, touch only the pieces in use (`used`, `many`). Going through all of them, or into each of the 14,500 parts for its box, took 5 to 7 ms a frame.
- `renderProbe.loose = true` sends the stretches again, to compare.
- A place can come later: `joinParts(renderer, scene, fine, true)` joins what is there, and `joinedIn(scene).add(place)` joins the rest, with the same finishes and so without compiling. `send(bytes)` puts part of its shapes on the card and tells how much is left, `show()` draws it. Call `forget()` after the last place. Each place adds its own groups and so draw calls, so prefer a few large places.
- `node tests/joinedScene.mjs` finds parts that are lost, drawn twice or not whole, and compares six views.
- To compare, set `renderProbe.apart = true` before the scene opens. Everything is then drawn one by one. `node tools/joinedCost.mjs --gpu` times both.

## Simpler shapes far off

[tiers.ts](../src/renderer/tiers.ts) makes up to four simpler versions of every template of the south esplanade, by moving its corners onto a grid. A rod or slat thinner than the grid used to collapse to a line. A row of them is far larger than one, so chair backs, balusters and wire cages lost their parts beyond 28 m. A surface that would lose more than a sixth of its area now takes a finer grid, and stays whole when none will do. `tests/tiers.test.mjs` checks a thin rod at several angles.

## Pictures at the size they are seen

A picture of 2,048 dots on a sign that fills 200 pixels needs only its smaller sizes. [keep.ts](../src/renderer/keep.ts) keeps each picture on the card at the size that the nearest thing using it can show, and fetches the finer sizes as the visitor comes closer. Fair pictures loaded through `Pictures` or `fetchPicture` take part by themselves. They also open that way: a build puts small versions in one file ([smallPictures.mjs](../tools/smallPictures.mjs)), and `keep.ts` fetches the full ones that the opening view needs, or that it cannot judge, before the first picture.

- The card packs pictures at rest in blocks, which take a quarter of the room ([packAway.ts](../src/renderer/packAway.ts)). What it made in one visit the browser keeps in files of its own (up to 1.2 GB, [keptBlocks.ts](../src/renderer/keptBlocks.ts)), and the next visit has those pictures in blocks from the start, without fetching, unpacking or packing them. It also keeps which ones look worse in blocks. A picture that hangs only in a `normalMap` slot may be further off than others, as nobody sees that where slopes change from dot to dot. They go by the name a build gives them, so while developing nothing is kept. Raise `packedAs` in `src/marquetry/blocks.ts` whenever blocks are made in another way. `node tests/marquetry/keptBlocks.mjs` makes two visits.
- The most stretched part of a shape decides, so an atlas with one enlarged swatch stays large. Give enlarged parts their own picture.
- A picture stays whole when its finish cuts holes with it, when it is filled again later, when its coordinates are turned, or when the shader reads it in a way that [reads.ts](../src/renderer/reads.ts) cannot follow.
- Finer sizes are asked for one second ahead of the walk, and for the end of a flight when it starts. One that comes late sharpens gently.
- It never drops sizes while the pictures fit in 350 MB. Tools that open the scene without a start view keep everything whole.
