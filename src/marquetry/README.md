# Marquetry

Draws scenes with far more detail than a card could draw whole. It cuts every shape into small pieces at many levels of detail, sends only those that a view needs, and lets the graphics card choose among them in every frame. It works under three.js: materials, lights and shadows stay as they are written.

It needs WebGPU. There is no other path. It knows nothing of the exposition, and `tests/marquetry/general.test.mjs` fails if it ever does.

See it: `npm run dev`, then open `/examples/marquetry/`. Add `?plain` for three.js alone, `?walkers=5000` or `?trees=600` for more. [stage.ts](../../examples/marquetry/stage.ts) shows the whole of what a page has to do.

## Use

```ts
const { gl } = await openWebGPU(canvas, { show: true })
const renderer = new WebGLRenderer({ canvas, context: gl })

movesAlone(sails) // before joining: whatever will move as a whole
scene.updateMatrixWorld(true)
const joined = joinParts(renderer, scene, { fine: true, more: true })

while (joined.send(48e6)) await nextFrame() // it can be drawn once this ends
const own = cutters() // workers
joined.refine(own.cut).finally(own.end) // goes on while the scene is drawn

function frame() {
  if (joined.recast()) renderer.shadowMap.needsUpdate = true
  joined.prepare(camera, () => false, renderer.shadowMap.needsUpdate)
  renderer.render(scene, camera)
  joined.done()
}
```

| Call                                         | What it does                                                                                                                                                                                                                                                                                                                                                                            |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `openWebGPU(canvas, { show, kept })`         | Gives a context that three.js takes for WebGL. `kept` holds shaders translated earlier; without it two translators are fetched first                                                                                                                                                                                                                                                    |
| `joinParts(renderer, scene, options)`        | Takes over the scene. `fine` readies it for `refine`; `more` says that things will be added later, so shapes stay in memory; `height` is the height in dots that detail is chosen for (1300); `isEye` tells the visitor's camera from a mirror's, or else the first one drawn is; `sunLayer` is a layer that joined things keep off; `find` hands over shapes cut before (`library.ts`) |
| `send(bytes)`                                | Sends a part. Tells whether there is more                                                                                                                                                                                                                                                                                                                                               |
| `refine(cut)`                                | Cuts shapes and hands them to the store. Give it `cutters().cut`, or `cutShape` to do it on the spot                                                                                                                                                                                                                                                                                    |
| `add(root)`                                  | Joins something new. Put it in the scene and update its matrices first; then `send` until it is done and call `show()`                                                                                                                                                                                                                                                                  |
| `remove(root)`, `end()`                      | Gives what is below an object, or the whole scene, back to three.js and frees its room                                                                                                                                                                                                                                                                                                  |
| `prepare(camera, hidden, casting)`, `done()` | Before and after each `render`. `hidden` tells of a box whether something the scene knows of stands before it. Give one for the visitor's camera even if it always says no: only then are draws written down and repeated, which saves most of the processor's work, and faces turned away left out. Give none for a mirror. `casting` says that shadows are drawn in this frame        |
| `expect(x, y, z)`                            | Tells where the eye is about to go, so that what it needs there comes on the way                                                                                                                                                                                                                                                                                                        |
| `recast()`                                   | Whether shadows should be drawn again because finer pieces have come                                                                                                                                                                                                                                                                                                                    |
| `store()`                                    | What is on the card: `used`, `sent`, `waits()`, `full()`                                                                                                                                                                                                                                                                                                                                |

## What is drawn how

| In the scene                                                          | How                                                                                                                              |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Opaque `MeshStandardMaterial`, alone or as an `InstancedMesh`         | In pieces, once `refine` has cut it                                                                                              |
| The same, below an object given to `movesAlone`                       | In pieces too, and follows its object. Moving it costs one record on the card                                                    |
| The same, added with `add`                                            | Whole, at full detail                                                                                                            |
| An `InstancedMesh` whose `instanceMatrix` is not static               | In pieces, filled again whenever it or its `count` changes. It needs a `boundingSphere` that holds everywhere it will ever reach |
| A mesh with an attribute named in `changesAlways`                     | By three.js as usual                                                                                                             |
| Glass, cut-out pictures, skinned and morphing shapes, other materials | By three.js as usual                                                                                                             |

An object that shows no triangle because it, or anything above it, is hidden costs nothing. To take one out for good, call `joined.remove(object)`: its meshes are three.js's again, and its room is free. Taking it out of the scene alone does not stop it from being drawn.

What three.js draws as usual costs its full finish only where it shows, if it is solid, writes depth, has 20,000 triangles or more in one draw, and a `renderOrder` of 0 or less. That goes for any shader and any attributes. Such a draw is made together with the pieces, not when three.js comes to it.

Leaves and grass: set `geometry.userData.massed = true` on a shape made of many small loose parts. From afar it then keeps fewer and larger ones, instead of thinning out.

What stands everywhere: a few shapes of which copies stand all over the scene, such as trees, can be there before anybody comes near. Say in `geometry.userData.everywhere` down to which error in metres their steps come early and stay: `{ outline, later }`. Those down to `outline` come first of all, so keep them few. With `share` it is at most that part of the largest error the shape has, for shapes of many small parts whose errors are small and yet all one sees.

What a shader bends: say in `geometry.userData.moves` how far it carries a vertex at most, in the units of the scene. Hidden pieces of it are then found by their boxes. Without it they are found by balls that take no account of the bending. Never say too little, or what shows goes missing. If the shader bends some parts of a shape much farther than others, as with a tree, give `geometry.userData.bends` instead: a function that tells how far, at most, for any ball in the shape.

## How pieces arrive

`store.ts` asks for pieces and lays them in, a little with each picture. What must always hold:

- To ask costs nothing, so a picture first asks for all that it may, whatever else is waiting.
- What a view misses goes by how much it is missed. Files of whole places share the time with it, half each, and both get something done in every picture.
- What comes in gets a share of every second and not of every picture, or a slow page would fall behind twice over (`pace` in `budget.ts`). A page above 40 pictures a second gets no more for it, or a picture that comes a little late would make the next one later.
- What waits is given up only once nobody has missed it for thirty pictures and two seconds.
- What the file of a place has brought isn't fetched a second time, also if a view had asked for it before.

## When things go wrong

| Case                                         | What happens                                                                                                                                                                                  |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Too little room on the card                  | Shadows and then everything in view become coarser together, as far as the view needs, and then it rests. The same view always ends the same. Nothing goes missing                            |
| The simplest pieces of all shapes do not fit | `refine` fails with "No room on the card for the simplest shapes"                                                                                                                             |
| The card is lost                             | The canvas gets `webglcontextlost`, and drawing does nothing from then on. Call `joined.end()`, which gives the scene back, and open it again on the same canvas. For both `more` must be set |
| No WebGPU                                    | `openWebGPU` fails                                                                                                                                                                            |

## Cannot do yet

- Draw things from `add` in pieces.
- Draw what bends, such as a walking person, in pieces. What moves as a whole works.

A few marks have to be set before joining: `movesAlone(object)`, `hasVersions(mesh, versions)` for a mesh that changes its shape with distance, `whenLooking(mesh, tell)` to hear which camera looks, `trimsOnly(hook)` for a hook that only leaves out what cannot be seen, and `runsOn(name)` for an instanced attribute that counts on with the corners.

## Files

| File                                                                             | Holds                                                                                                                                                                                                                                                        |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `webgpu.ts`, `gl.ts`, `glsl.ts`, `kept.ts`, `again.ts`                           | Three.js on WebGPU: the context, its shaders, and draws that repeat                                                                                                                                                                                          |
| `ahead.ts`, `stands.ts`                                                          | Programs asked for before they are needed, and one that draws for several until the card has made them                                                                                                                                                       |
| `shape.ts`, `cut.ts`, `cut.worker.ts`, `measure.ts`, `likeness.ts`, `exposed.ts` | Cutting a shape into pieces, and measuring how far each is off, whether it still looks like the shape, and which leaves show                                                                                                                                 |
| `file.ts`, `ready.ts`                                                            | Pieces as a file, and shapes cut before the page opened                                                                                                                                                                                                      |
| `store.ts`, `room.ts`, `sheet.ts`                                                | The room on the card                                                                                                                                                                                                                                         |
| `packed.ts`                                                                      | Pieces packed for the way to the card, and how the card lays them out                                                                                                                                                                                        |
| `blocks.ts`, `shelf.ts`                                                          | Pictures packed in blocks by the card, and parts of files and such pictures kept from one visit to the next                                                                                                                                                  |
| `budget.ts`                                                                      | How much time a picture may give to what can come later                                                                                                                                                                                                      |
| `needs.ts`, `needs.worker.ts`, `counting.ts`, `notches.ts`                       | Who needs which step, counted in a worker                                                                                                                                                                                                                    |
| `chooser.ts`, `ranges.ts`, `recalled.ts`, `serves.ts`, `lists.ts`, `aim.ts`      | Choosing pieces                                                                                                                                                                                                                                              |
| `shows.ts`, `dots.ts`, `placed.ts`, `shared.ts`, `pairs.ts`, `balls.ts`          | Finding out what shows before anything gets its finish, what a dot works out itself, a program with nothing but the place of its corners, and triangles that share corners, two by two in all pieces. The balls that copies stay in, kept on the card        |
| `corners.ts`                                                                     | Finishing a triangle of a few dots at its three corners instead of at each dot, for a finish that says `#define FINISH_AT_CORNERS`, or `#define SMALL_AT_CORNERS` if the card is to find the small ones in each picture                                      |
| `depth.ts`, `depthPictures.ts`, `depth.worker.ts`                                | Depths of a shadow map as small files, read from the card and written back to it                                                                                                                                                                             |
| `joined.ts`, `roster.ts`, `levels.ts`, `unlaced.ts`, `blend.ts`                  | The door: takes a scene over, keeps what shows, and lets finishes share shaders                                                                                                                                                                              |
| `library.ts`, `library.worker.ts`, `reading.ts`, `wishes.ts`                     | Finds shapes that were cut when a site was built, and reads their files beside the page, only the blocks of 32 KB that are needed and what is missed most first. The files of about 1 MB can lie on any server that allows other sites to read parts of them |
| `apart.ts`                                                                       | Shapes that came without their numbers, because only their pieces are drawn, and where those pieces lie                                                                                                                                                      |
| `switches.ts`                                                                    | What a test may switch, on `window.renderProbe`                                                                                                                                                                                                              |

## Tests

| Command                           | Checks                                                                                                                                                                                |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm test -- marquetry`           | The parts, without a card                                                                                                                                                             |
| `npm run test:renderer -- webgpu` | WebGPU draws what WebGL draws                                                                                                                                                         |
| `npm run test:renderer -- hard`   | The example against three.js alone: things added early, thousands that move, a small store, a far leap, a fast flight, a lost card, a changing window. Give part of a name to run one |
| `npm run test:renderer -- motion` | Every frame while the eye moves and files come late or in the wrong order, against three.js alone. A seed gives the same run again                                                    |
| `npm run test:renderer -- walkUp` | Whether fine ornament of the fair keeps its tone and does not sparkle as one walks up to it. `--show` saves pictures                                                                  |
