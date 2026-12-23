# Marquetry

Draws scenes with far more detail than a card could draw whole. It cuts every shape into small pieces at many levels of detail, sends only those that a view needs, and lets the graphics card choose among them in every frame. It works under three.js: materials, lights and shadows stay as they are written.

It needs WebGPU. There is no other path. It knows nothing of the exposition, and `tests/marquetry/general.test.mjs` fails if it ever does.

See it: `npm run dev`, then open `/examples/marquetry/`. Add `?plain` for three.js alone, `?walkers=5000` or `?trees=600` for more. [stage.ts](../../examples/marquetry/stage.ts) shows the whole of what a page has to do.

## Use

The door, `joinParts`, still stands in `src/renderer/joined.ts` and will move in here.

```ts
const { gl } = await openWebGPU(canvas, { show: true })
const renderer = new WebGLRenderer({ canvas, context: gl })

movesAlone(sails) // before joining: whatever will move as a whole
scene.updateMatrixWorld(true)
const joined = joinParts(renderer, scene, true, true)
camera.layers.enable(3) // the visitor's own camera

while (joined.send(48e6)) await nextFrame() // it can be drawn once this ends
const own = cutters() // workers
joined.refine(own.cut).finally(own.end) // goes on while the scene is drawn

function frame() {
  if (joined.recast()) renderer.shadowMap.needsUpdate = true
  joined.prepare(camera, undefined, renderer.shadowMap.needsUpdate)
  renderer.render(scene, camera)
  joined.done()
}
```

| Call                                     | What it does                                                                                                                         |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `openWebGPU(canvas, { show, kept })`     | Gives a context that three.js takes for WebGL. `kept` holds shaders translated earlier; without it two translators are fetched first |
| `joinParts(renderer, scene, fine, more)` | Takes over the scene. `fine` readies it for `refine`; `more` says that things will be added later, so shapes are kept in memory      |
| `send(bytes)`                            | Sends a part. Tells whether there is more                                                                                            |
| `refine(cut)`                            | Cuts shapes and hands them to the store. Give it `cutters().cut`, or `cutShape` to do it on the spot                                 |
| `add(root)`                              | Joins something new. Put it in the scene and update its matrices first; then `send` until it is done and call `show()`               |
| `prepare`, `done`                        | Before and after each `render`                                                                                                       |
| `recast()`                               | Whether shadows should be drawn again because finer pieces have come                                                                 |
| `store()`                                | What is on the card: `used`, `sent`, `waits()`, `full()`                                                                             |

## What is drawn how

| In the scene                                                          | How                                                                                                           |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Opaque `MeshStandardMaterial`, alone or as an `InstancedMesh`         | In pieces, once `refine` has cut it                                                                           |
| The same, below an object given to `movesAlone`                       | Whole, follows its object                                                                                     |
| The same, added with `add`                                            | Whole, at full detail                                                                                         |
| An `InstancedMesh` whose `instanceMatrix` is not static               | Whole, filled again whenever it changes. It needs a `boundingSphere` that holds everywhere it will ever reach |
| Glass, cut-out pictures, skinned and morphing shapes, other materials | By three.js as usual                                                                                          |

An object that shows no triangle because it, or anything above it, is hidden costs nothing. Taking a joined object out of the scene does not stop it from being drawn yet: hide it with `visible = false`. Its shape stays in memory.

Leaves and grass: set `geometry.userData.massed = true` on a shape made of many small loose parts. From afar it then keeps fewer and larger ones, instead of thinning out.

## When things go wrong

| Case                                         | What happens                                                                                                               |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Too little room on the card                  | Everything in view becomes coarser together, over a few seconds, and then rests. Nothing goes missing                      |
| The simplest pieces of all shapes do not fit | `refine` fails with "No room on the card for the simplest shapes"                                                          |
| The card is lost                             | The canvas gets `webglcontextlost`. Drawing does nothing from then on. Build the scene anew and open it on the same canvas |
| No WebGPU                                    | `openWebGPU` fails                                                                                                         |

## Cannot do yet

- Take a joined shape out and give back its room.
- Draw moving things or things from `add` in pieces.
- Open again after a lost card with the same scene objects.

## Files

| File                                                   | Holds                                                               |
| ------------------------------------------------------ | ------------------------------------------------------------------- |
| `webgpu.ts`, `gl.ts`, `glsl.ts`, `kept.ts`, `again.ts` | Three.js on WebGPU: the context, its shaders, and draws that repeat |
| `shape.ts`, `cut.ts`, `cut.worker.ts`, `measure.ts`    | Cutting a shape into pieces and measuring how far each is off       |
| `file.ts`, `ready.ts`                                  | Pieces as a file, and shapes cut before the page opened             |
| `store.ts`, `room.ts`, `sheet.ts`                      | The room on the card                                                |
| `chooser.ts`, `lists.ts`, `aim.ts`                     | Choosing pieces                                                     |

## Tests

| Command                                  | Checks                                                                                                                                                     |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `node --test tests/marquetry/*.test.mjs` | The parts, without a card                                                                                                                                  |
| `npm run check:webgpu`                   | WebGPU draws what WebGL draws                                                                                                                              |
| `npm run check:hard`                     | The example against three.js alone: things added early, thousands that move, a small store, a lost card, a changing window. Give part of a name to run one |
