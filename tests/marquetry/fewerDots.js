// A view drawn into a picture with fewer dots than the window, as while somebody moves, and then
// with all of them. `thick` says that nobody finds a leaf of its masses that is a little off. For tests/marquetry/fewerDots.mjs.
import * as T from 'three'
import { stage } from '/examples/marquetry/stage.ts'
import { look, valley } from '/examples/marquetry/valley.ts'

export async function run({ wide, high, few, thick }) {
  const world = valley({ trees: 60, grass: 2500, houses: 14, walkers: 0 })
  const { scene, camera } = world
  if (thick)
    scene.traverse(({ geometry }) => geometry?.userData.massed && (geometry.userData.thick = true))
  const { renderer, joined, over, ready, size, read } = await stage(
    document.createElement('canvas'),
    world,
    { show: false },
  )
  size(wide, high)
  look(camera, 0, 70, 0, 30, -0.35)
  await ready
  const target = new T.WebGLRenderTarget(...few, { samples: 4, type: T.HalfFloatType })
  const draw = async (into) => {
    renderer.setRenderTarget(into)
    if (joined.recast()) renderer.shadowMap.needsUpdate = true
    joined.prepare(camera, () => false, renderer.shadowMap.needsUpdate)
    renderer.render(scene, camera)
    joined.done()
    renderer.setRenderTarget(null)
    const picture = into ? undefined : await read()
    await over.idle()
    await new Promise((next) => setTimeout(next))
    const { triangles, missed } = joined.told()
    return { picture, triangles, missed }
  }
  // The window has to have had a picture before it can be told from the other.
  await draw(null)
  let moving
  for (let i = 0; i < 40 || (i < 200 && joined.store().waits()); i++) moving = await draw(target)
  const first = await draw(null)
  let rest
  for (let i = 0; i < 20; i++) rest = await draw(null)
  let wrong = 0
  for (let i = 0; i < first.picture.length; i++)
    if (Math.abs(first.picture[i] - rest.picture[i]) > 8) wrong++
  return {
    wrong,
    missed: [moving.missed, first.missed],
    triangles: [moving.triangles, rest.triangles],
  }
}
