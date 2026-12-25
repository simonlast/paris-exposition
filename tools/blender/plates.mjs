// Share the survey lens with geometry tests. Send world coordinates for
// several rays so a different camera convention cannot silently flip a plate.
import * as T from 'three'
import { matches } from '../../src/archive/matches.ts'
import { lens } from '../lens.mjs'

const plates = {}
for (const m of matches) {
  const cam = lens(m)
  const rays = []
  for (const x of [-0.91, 0, 0.91])
    for (const y of [-0.93, 0, 0.93])
      for (const z of [0.97, 0.999]) {
        const p = new T.Vector3(x, y, z).unproject(cam)
        rays.push([p.toArray(), (x + 1) / 2, (y + 1) / 2])
      }
  plates[m.id] = {
    matrix: cam.matrixWorld.toArray(),
    aspect: cam.aspect,
    focal: 0.5 * cam.projectionMatrix.elements[5],
    shift: 0.5 * cam.projectionMatrix.elements[9],
    near: m.near ?? cam.near,
    far: cam.far,
    rays,
  }
}
console.log(JSON.stringify(plates))
