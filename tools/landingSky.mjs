// Project onto the surveyed floor of the north landing. In this chart
// the horizontal coordinate points east and the vertical points north.
import * as T from 'three'
import { quay } from '../src/quay.ts'
import { planarSky } from './planarSky.mjs'
import { landing } from '../src/landing.ts'

const { x, z, y, width, height, reach, density } = landing
const scene = new T.Scene()
quay(scene, new T.MeshStandardMaterial())
scene.updateMatrixWorld(true)
const map = new T.Matrix4().set(1, 0, 0, -x, 0, 0, -1, z, 0, 1, 0, -y, 0, 0, 0, 1)
const support = new T.Box3(new T.Vector3(), new T.Vector3(width, height, 0))
const region = support.clone().expandByScalar(reach)
region.min.z = 0.00015
const points = []
const box = new T.Box3(),
  v = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
scene.traverse((o) => {
  if (!o.isMesh) return
  const {
    index,
    attributes: { position },
  } = o.geometry
  const world = map.clone().multiply(o.matrixWorld)
  const frame = new T.Matrix4()
  for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
    if (o.isInstancedMesh) {
      o.getMatrixAt(k, frame)
      frame.premultiply(world)
    } else frame.copy(world)
    for (let a = 0; a < (index?.count ?? position.count); a += 3) {
      box.makeEmpty()
      for (let j = 0; j < 3; j++)
        box.expandByPoint(
          v[j].fromBufferAttribute(position, index ? index.getX(a + j) : a + j).applyMatrix4(frame),
        )
      if (region.intersectsBox(box)) for (const p of v) points.push(p.x, p.y, p.z)
    }
  }
})
const occluders = new T.BufferGeometry()
occluders.setAttribute('position', new T.Float32BufferAttribute(points, 3))
console.log(points.length / 9, 'candidate faces')
planarSky({
  file: 'src/landing-sky.png',
  width: width * density,
  height: height * density,
  samples: 48,
  reach,
  support,
  occluders,
})
