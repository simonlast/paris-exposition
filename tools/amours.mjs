// Unfold both walls, the quay side above the river side, since the flower box is
// open at the gangways on one side only.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { planarSky } from './planarSky.mjs'
import { berth, places } from '../src/world/model.ts'
import { group, flush } from '../src/kit/kit.ts'
import { waterLevel } from '../src/renderer/riverCamera.ts'
import { amoursMap, quayBoat } from '../src/places/quays/quayBoat.ts'

const boat = places.find((p) => p.kind === 'boat' && p.x === -85)
const scene = new T.Scene()
group(-berth(boat).x, -waterLevel, -berth(boat).z, 0, () => quayBoat(boat))
flush(scene, null)
const support = new T.Box3().setFromObject(scene.children.find((o) => o.geometry.name === 'Amours arch'))
support.min.x = amoursMap.start
support.max.x = amoursMap.start + amoursMap.width
support.min.y = amoursMap.foot
support.max.y = amoursMap.foot + amoursMap.height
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
    else g.translate(0, amoursMap.rise, 0)
    g.computeBoundingBox()
    if (region.intersectsBox(g.boundingBox)) parts.push(g)
  }
}
if (parts.length !== 22) throw Error('Expected ten fans and a trough on each side')
planarSky({
  file: 'src/baked/amours-sky.png',
  width: 3520,
  height: 458,
  samples: 48,
  reach,
  support,
  occluders: mergeGeometries(parts),
})
