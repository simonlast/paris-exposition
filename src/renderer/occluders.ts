import * as T from 'three'

// Only explicit, inscribed solids. An arbitrary extruded profile can have holes.
const solids = new WeakMap<T.BufferGeometry, T.Box3>()
export function registerSolid(shape: T.BufferGeometry, box: T.Box3) {
  solids.set(shape, box)
}

type Axis = 'x' | 'z'
type Wall = {
  source: T.InstancedMesh
  band?: T.Box3
  index: number
  bounds: T.Box3
  axis: Axis
  transverse: Axis
  lo: number
  hi: number
  bottom: number
  top: number
  distance: number
  sign: number
}

// The opaque lining in workshop.room is 4 cm thick. The structural core
// in street spans 1.86 m across each row.
// Read the actual instances so a missing shop cannot hide its neighbours.
// The 4 cm inset also excludes the 6 mm bevel of the detailed DELZA casting.
export function shopOccluders() {
  const walls: Wall[] = [],
    active: Wall[] = [],
    bands: Wall[] = []
  const eye = new T.Vector3(),
    forward = new T.Vector3()
  const identity = new T.Matrix4()
  function register(source: T.InstancedMesh) {
    const g = source.geometry,
      mat = source.material,
      band = solids.get(g)
    if (Array.isArray(mat) || mat.transparent || mat.alphaTest || !mat.depthWrite) return
    if (!band) {
      if (!(g instanceof T.BoxGeometry)) return
      const { width, height, depth } = g.parameters
      if (width !== 1 || height !== 1 || depth !== 1) return
    }
    const matrix = new T.Matrix4()
    for (let i = 0; i < source.count; i++) {
      source.getMatrixAt(i, matrix)
      const e = matrix.elements
      const lining =
        Math.abs(Math.hypot(e[8], e[10]) - 0.04) < 1e-6 && e[5] >= 3.4 && Math.hypot(e[0], e[2]) >= 2.9
      // The shorter western core is 82% of the former height. Never
      // project its shadow above the actual transformed upper edge.
      const core = Math.abs(e[0] - 1.86) < 1e-6 && e[5] > 4.9 && e[10] > 2
      if (!band && !lining && !core) continue
      if (
        e[1] ||
        e[4] ||
        e[6] ||
        e[9] ||
        Math.min(Math.abs(e[8]), Math.abs(e[10])) > 1e-7 ||
        Math.min(Math.abs(e[0]), Math.abs(e[2])) > 1e-7
      )
        continue
      const axis = core || Math.abs(e[8]) > 0.02 ? 'x' : 'z'
      if (!band && !g.boundingBox) g.computeBoundingBox()
      const bounds = (band ?? g.boundingBox!).clone().applyMatrix4(matrix)
      walls.push({
        source,
        band,
        index: i,
        bounds,
        axis,
        transverse: axis === 'x' ? 'z' : 'x',
        lo: 0,
        hi: 0,
        bottom: 0,
        top: 0,
        distance: 0,
        sign: 0,
      })
    }
  }
  function prepare(camera: T.Camera, frustum: T.Frustum) {
    active.length = bands.length = 0
    // Only the primary camera sees both rows and transparent glass.
    if (!(camera instanceof T.PerspectiveCamera) || !camera.layers.isEnabled(3)) return
    eye.setFromMatrixPosition(camera.matrixWorld)
    camera.getWorldDirection(forward)
    for (const w of walls) {
      const { source, bounds, axis: i, transverse: j } = w
      if (
        !source.visible ||
        !source.layers.test(camera.layers) ||
        !source.matrixWorld.equals(identity) ||
        !frustum.intersectsBox(bounds)
      )
        continue
      if (Array.isArray(source.material) || !source.material.visible) continue
      if (w.band) {
        const m = source.material
        if (
          source.count <= w.index ||
          solids.get(source.geometry) !== w.band ||
          m.transparent ||
          m.alphaTest ||
          !m.depthWrite ||
          m.side === T.BackSide ||
          m.clippingPlanes?.length
        )
          continue
      }
      const a = bounds.min,
        b = bounds.max
      const side = eye[i] < a[i] ? 1 : -1
      const delta = (side === 1 ? a[i] : b[i]) - eye[i]
      const d = delta * side
      if (d < 0.25 || d > 150) continue
      // All four corners must survive the near clip plane.
      const near =
        delta * forward[i] +
        ((forward[j] > 0 ? a : b)[j] - eye[j]) * forward[j] +
        ((forward.y > 0 ? a : b).y - eye.y) * forward.y
      if (near < camera.near + 0.04) continue
      if (w.band) {
        const plane = frustum.planes[5],
          n = plane.normal
        if (
          plane.constant +
            n[i] * (eye[i] + delta) +
            n[j] * (n[j] > 0 ? a : b)[j] +
            n.y * (n.y > 0 ? a : b).y <
          0.04
        )
          continue
      }
      w.sign = side
      w.distance = d
      w.lo = (a[j] + 0.04 - eye[j]) / d
      w.hi = (b[j] - 0.04 - eye[j]) / d
      w.bottom = (a.y + 0.04 - eye.y) / d
      w.top = (b.y - 0.04 - eye.y) / d
      if (w.band) bands.push(w)
      else active.push(w)
    }
  }
  // Four linear inequalities bound the cone through the inset face. The
  // extremum of each over the instance box is attained at one of its corners.
  function inside(box: T.Box3, list: Wall[]) {
    const a = box.min,
      b = box.max
    for (const w of list) {
      const { axis: i, transverse: j, sign, lo, hi, bottom, top } = w
      const from = ((sign > 0 ? a : b)[i] - eye[i]) * sign
      if (from <= w.distance + 0.12) continue
      const to = ((sign > 0 ? b : a)[i] - eye[i]) * sign
      if (
        to <= 180 &&
        a[j] - eye[j] > lo * (lo > 0 ? to : from) &&
        b[j] - eye[j] < hi * (hi > 0 ? from : to) &&
        a.y - eye.y > bottom * (bottom > 0 ? to : from) &&
        b.y - eye.y < top * (top > 0 ? from : to)
      )
        return true
    }
    return false
  }
  return {
    register,
    prepare,
    hidden: (box: T.Box3) => inside(box, active),
    hiddenCast: (box: T.Box3) => inside(box, bands),
  }
}
