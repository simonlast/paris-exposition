// Project actual faces, bevels and sides onto the print grid.
import * as T from 'three'
import { herbst } from '../../../tools/studies.mjs'
import { lens } from '../../../tools/lens.mjs'
import { decorator } from '../../../src/places/bridge/shops/herbstPlan.ts'
import { herbstName } from '../../../src/places/bridge/shops/herbstName.ts'
import { deck } from '../../../src/world/model.ts'
const camera = lens(herbst)
const world = new T.Matrix4()
  .makeRotationY(-Math.PI / 2)
  .setPosition(8.56, deck(0, 20.6) + 2.839, decorator.z)
const g = herbstName()
const faces = []
for (let i = 0; i < g.index.count; i += 3) {
  const face = [0, 1, 2].map((j) => {
    const p = new T.Vector3()
      .fromBufferAttribute(g.attributes.position, g.index.getX(i + j))
      .applyMatrix4(world)
      .project(camera)
    return [332.5 * (1 + p.x), 407 * (1 - p.y)]
  })
  faces.push(face)
}
console.log(JSON.stringify(faces))
