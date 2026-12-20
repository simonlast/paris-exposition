// Unfold the whole outboard wall, plus just the opposite landing end.
// Keeping real neighbours in these strips makes the outer fans end cleanly.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { planarSky } from './planarSky.mjs'
import { berth, places } from '../src/model.ts'
import { group, flush } from '../src/kit.ts'
import { waterLevel } from '../src/renderer/riverCamera.ts'
import { amoursMap, quayBoat } from '../src/quayBoat.ts'

const boat = places.find((p) => p.kind === 'boat' && p.x === -85)
const scene = new T.Scene()
group(-berth(boat).x, -waterLevel, -berth(boat).z, 0, () => quayBoat(boat))
flush(scene, null)
const support = new T.Box3().setFromObject(scene.children.find((o) => o.geometry.name === 'Amours arch'))
support.min.x = amoursMap.start
const reach = 0.53
const region = support.clone().expandByScalar(reach)
region.min.z = support.max.z
const parts = []
for (const mesh of scene.children) {
  const shape = mesh.geometry
  if (!['amours-trellis', 'amours-trough'].includes(shape.name)) continue
  for (let i = 0; i < mesh.count; i++) {
    const m = new T.Matrix4()
    mesh.getMatrixAt(i, m)
    const g = shape.index ? shape.toNonIndexed() : shape.clone()
    for (const a in g.attributes) if (a !== 'position') g.deleteAttribute(a)
    g.applyMatrix4(m)
    if (m.elements[14] < 0) g.scale(1, 1, -1)
    else g.translate(-amoursMap.shift, 0, 0)
    g.computeBoundingBox()
    if (region.intersectsBox(g.boundingBox)) parts.push(g)
  }
}
if (parts.length !== 13) throw Error('Expected ten full-side fans, one terminal fan and two troughs')
planarSky({
  file: 'src/amours-sky.png',
  width: 3584,
  height: 202,
  samples: 48,
  reach,
  support,
  occluders: mergeGeometries(parts),
})
