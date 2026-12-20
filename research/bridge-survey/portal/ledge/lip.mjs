import { lens } from '../../../../tests/galleryRoof.mjs'
import * as T from 'three'
const camera = lens('751')
function project(slope, origin, a, y, d) {
  const m = new T.Matrix4().makeRotationY(Math.atan(slope)).setPosition(...origin)
  const p = new T.Vector3(a, y, d).applyMatrix4(m).project(camera)
  return [(p.x + 1) * 4235, (1 - p.y) * 3083.5]
}
const coping = [-9, 7].map((x) => project(0.05, [-30.72, -5.95, 59.28], x, 0.014, -0.345))
const ledge = (end) =>
  [-35.9, -23.98].map((a, i) => project(0.1, [0, 0, 56], a, -6.11, i ? end : -0.845))
console.log(JSON.stringify([coping, ledge(-0.845), ledge(-0.39)]))
