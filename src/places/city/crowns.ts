import * as T from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { inLayers } from '../../marquetry/layered.ts'
import { leavesRough } from '../../renderer/calm.ts'
import { lcg } from './haze.ts'

// Trees far beyond the paths. A lumpy crown with a shaded core stands in for a
// whole tree. Those within about 120 m of the grounds are `parkTrees`. Loose
// sprays break the outline of the ones that still show one from the paths. Nearer
// still, over an open square, a spray is a tuft of many small leaves.
export function crown(seed: number, detail: number, sprays = 0, leaves = 1, sides = 5) {
  const random = lcg(seed)
  const lobes = Array.from({ length: 11 }, () => {
    const a = random() * Math.PI * 2,
      y = random() * 1.5 - 0.55
    return new T.Vector3(Math.cos(a) * (1 - y * y * 0.4), y, Math.sin(a) * (1 - y * y * 0.4)).normalize()
  })
  const g = new T.IcosahedronGeometry(1, detail)
  const v = new T.Vector3()
  const low = sprays ? 0.5 : 0.66
  // Turns a direction into the point of the crown that it meets.
  const swell = (v: T.Vector3) => {
    v.normalize()
    let r = low
    for (const l of lobes) r = Math.max(r, low + (1.02 - low) * Math.exp(-7.5 * (1 - v.dot(l))))
    const n = Math.sin(v.x * 9 + seed) * Math.cos(v.y * 11) * Math.sin(v.z * 10 + 1.7)
    v.multiplyScalar(r * (1 + 0.09 * n))
    // Flatten the underside where the crown is lifted over the walks.
    return v.set(v.x * 0.5, 0.62 + Math.max(v.y, -0.62) * 0.4, v.z * 0.5)
  }
  const solid = g.attributes.position
  const points: number[] = []
  for (let i = 0; i < solid.count; i++) {
    swell(v.fromBufferAttribute(solid, i))
    if (sprays) v.set(v.x * 0.9, 0.62 + (v.y - 0.62) * 0.9, v.z * 0.9)
    points.push(...v)
  }
  const corner = new T.Vector3()
  for (let i = 0; i < sprays; i++) {
    const y = 1 - (2 * (i + 0.5)) / sprays,
      a = i * 2.39996 + random()
    swell(v.set(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y)))
    const size = (0.06 + 0.065 * random()) / Math.cbrt(leaves)
    for (let n = 0; n < leaves; n++) {
      const leaf =
        leaves > 1
          ? new T.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(0.13).add(v)
          : v
      for (let k = 0; k < 3; k++) {
        corner.set(random() - 0.5, random() - 0.5, random() - 0.5).normalize()
        points.push(...corner.multiplyScalar(size).add(leaf))
      }
    }
  }
  const p = new T.Float32BufferAttribute(points, 3)
  g.setAttribute('position', p)
  g.deleteAttribute('uv')
  g.deleteAttribute('normal')
  g.computeVertexNormals()
  const normal = g.attributes.normal
  const trunk = new T.CylinderGeometry(0.022, 0.035, 0.5, sides, 1, true)
    .toNonIndexed()
    .translate(0, 0.25, 0)
  const position = new Float32Array(p.array.length + trunk.attributes.position.array.length)
  position.set(p.array)
  position.set(trunk.attributes.position.array, p.array.length)
  const normals = new Float32Array(position.length)
  // Point the shading outward, half way between the facet and the mass.
  for (let i = 0; i < p.count; i++) {
    v.set(p.getX(i), (p.getY(i) - 0.5) * 1.1, p.getZ(i)).normalize()
    if (i < solid.count)
      v.multiplyScalar(0.8).add(new T.Vector3().fromBufferAttribute(normal, i)).normalize()
    v.toArray(normals, i * 3)
  }
  normals.set(trunk.attributes.normal.array, p.array.length)
  const out = new T.BufferGeometry()
  out.setAttribute('position', new T.BufferAttribute(position, 3))
  out.setAttribute('normal', new T.BufferAttribute(normals, 3))
  // The renderer may then join leaves far off, and leave out those that don't show while one moves.
  if (sprays) Object.assign(out.userData, { massed: true, rough: leavesRough })
  return out
}

/** How far off the plainer one may be told to be, as a share of the height of the tree, and how much larger it is. */
const off = 0.09,
  larger = 1.11
/**
 * A crown that only shows from 420 m on. Two kilometres off it is ten dots high and seventeen thousand of them stand
 * there, so from 1.3 km on a plainer one takes its place. That is a little larger, as few faces reach less far between
 * their corners, and so covers as much of the picture as the first.
 */
export function farCrown() {
  const sides = 3
  const whole = crown(5, 1),
    plain = crown(5, 0, 0, 1, sides)
  whole.setIndex([...Array(whole.attributes.position.count).keys()])
  const { position, normal } = plain.attributes
  const v = new T.Vector3()
  // The trunk stands as it did.
  for (let i = 0; i < position.count - 6 * sides; i++) {
    v.fromBufferAttribute(position, i)
    v.y -= 0.62
    position.setXYZ(i, v.x * larger, 0.62 + v.y * larger, v.z * larger)
    // Round, so that faces share their corners.
    v.normalize()
    normal.setXYZ(i, v.x, v.y, v.z)
  }
  const both = [whole, mergeVertices(plain)]
  const [fine, rough] = both.map((g) => g.index!.count)
  return inLayers(mergeGeometries(both)!, [
    [0, fine, 0],
    [fine, rough, off],
  ])
}
