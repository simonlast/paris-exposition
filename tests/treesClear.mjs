import assert from 'node:assert/strict'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'

// Planting has no walls. Everything else that is solid counts as a building.
const soft = /^(Trees|Bedding|Garden|Grass|Pomone · )/

// Every tree against every building of the finished scene. No trunk may pass
// through a floor or a roof, and no leaves may grow in a room: under a roof,
// with walls on three sides. The walking plan cannot tell, because a room that
// is open to visitors counts there as free ground.
export function treeCheck(scene, forms) {
  scene.updateMatrixWorld(true)
  const solids = [],
    box = new T.Box3(),
    m = new T.Matrix4()
  scene.traverse((o) => {
    if (!o.isMesh || soft.test(o.name)) return
    const g = o.geometry
    if (!g.attributes.position || o.material.transparent) return
    if (!g.boundingBox) g.computeBoundingBox()
    const n = o.isInstancedMesh ? o.count : 1
    for (let i = 0; i < n; i++) {
      if (o.isInstancedMesh) {
        o.getMatrixAt(i, m)
        m.premultiply(o.matrixWorld)
      } else m.copy(o.matrixWorld)
      box.copy(g.boundingBox).applyMatrix4(m)
      const { min, max } = box
      // Chairs and pots stand where they like.
      if (max.y - min.y < 0.02 || Math.max(max.x - min.x, max.z - min.z) < 0.8) continue
      solids.push({
        g,
        name: o.name || g.name,
        matrix: m.clone(),
        inverse: m.clone().invert(),
        box: box.clone(),
      })
    }
  })
  const searched = new Map()
  const search = (g) => {
    if (!searched.has(g)) searched.set(g, new MeshBVH(g, { indirect: true }))
    return searched.get(g)
  }
  const ray = new T.Ray()
  // The nearest solid that a ray meets within `far` metres.
  const meet = (near, from, way, far) => {
    let best
    for (const s of near) {
      ray.set(from, way).applyMatrix4(s.inverse)
      const hit = search(s.g).raycastFirst(ray, T.DoubleSide)
      if (!hit) continue
      const d = hit.point.applyMatrix4(s.matrix).distanceTo(from)
      if (d < far && (!best || d < best.d)) best = { d, name: s.name, box: s.box }
    }
    return best
  }
  const over = (near, { x, y, z }, pad = 0) =>
    near.filter(
      ({ box: { min, max } }) =>
        max.y > y && min.x < x + pad && max.x > x - pad && min.z < z + pad && max.z > z - pad,
    )
  const up = new T.Vector3(0, 1, 0),
    sides = [0, 1, 2, 3].map(
      (k) => new T.Vector3(Math.cos(0.6 + k * 1.5708), 0, Math.sin(0.6 + k * 1.5708)),
    )
  const p = new T.Vector3(),
    root = new T.Vector3()
  // What is wrong with one tree. `share` is the part of its leaves in a room.
  return ({ form, matrix }) => {
    const { leaves, count, radius, base } = forms[form]
    root.setFromMatrixPosition(matrix)
    const e = matrix.elements
    const wide = 1.2 * radius * Math.max(Math.hypot(e[0], e[2]), Math.hypot(e[8], e[10]))
    const reach = new T.Box3(root.clone().addScalar(-wide), root.clone().addScalar(wide))
    reach.max.y = root.y + 40
    const near = solids.filter((s) => s.box.intersectsBox(reach))
    // Up along the trunk to its first boughs, from above the kerb or grating.
    const foot = Math.min(1.2, (e[5] * base) / 2)
    p.copy(root).y += foot
    // Those on the tramway ledge lean out past the edge of the street above, as
    // fitted to a photograph.
    const pierced = root.y > -1.5 && meet(over(near, p), p, up, e[5] * 0.7 * 12.9 - foot)
    let inside = 0,
      name = pierced?.name
    const samples = 400,
      step = Math.max(1, Math.floor(count / samples))
    for (let i = 0; i < samples * step && i < count; i += step) {
      const o = 20 * i
      p.set(leaves.getInt16(o, true), leaves.getInt16(o + 2, true), leaves.getInt16(o + 4, true))
        .divideScalar(2000)
        .applyMatrix4(matrix)
      const roofs = over(near, p)
      const roof = roofs.length && meet(roofs, p, up, 40)
      if (!roof || sides.filter((way) => meet(near, p, way, 15)).length < 3) continue
      inside++
      name ??= roof.name
    }
    // Whether the foot itself is indoors.
    p.copy(root).y += foot
    const indoors =
      !!meet(over(near, p), p, up, 40) && sides.filter((way) => meet(near, p, way, 15)).length > 2
    return { pierced, indoors, share: inside / samples, name }
  }
}
// The restaurant of the press (33) was put up among the standing trees of the
// esplanade: plan IV draws their trunks inside its walls. [x from, x to, z from, z to]
const builtAround = [
  [-123, -86, 246, 279],
  [90, 120, 530.5, 553.6],
]
export const keepsTree = ({ x, z }) =>
  builtAround.some(([a, b, c, d]) => x > a && x < b && z > c && z < d)
// A few leaves through a wall are lost in it. A tree that the plan sets hard
// against a house may keep a few more, once it is cut back as far as it goes.
export const allowed = 0.01
export const pressed = 0.065

export function checkTreesClear(scene, standing, forms, trims) {
  assert.ok(standing.length > 1500)
  const check = treeCheck(scene, forms)
  const faults = standing.flatMap((s) => {
    if (s.tree.seen || keepsTree(s.tree)) return []
    const { pierced, share, name } = check(s)
    const cut = trims.some(([x, z, width]) => width && Math.hypot(x - s.tree.x, z - s.tree.z) < 0.1)
    if (!pierced && share <= (cut ? pressed : allowed)) return []
    return [
      `${s.tree.x.toFixed(1)}, ${s.tree.z.toFixed(1)}: ${pierced ? 'trunk' : `${Math.round(100 * share)}% of the crown`} in ${name || 'a building'}`,
    ]
  })
  assert.deepEqual(faults, [], 'Trees in buildings. Run node tools/clearTrees.mjs')
}

// Crowns that hide what a photograph shows. `clear` names, for each photograph,
// parts of the plate without a leaf in front, as left, top, right and bottom in
// fractions of it. Only trees within `beside` metres count: further off, a crown may
// as well stand behind the subject.
const beside = 22
export const hiding = 0.04
export function leavesBefore(match, boxes, standing, forms) {
  const camera = new T.PerspectiveCamera(match.fov, match.aspect, 0.1, 900)
  camera.position.set(match.x, match.eye, match.z)
  camera.rotation.set(match.pitch * T.MathUtils.DEG2RAD, -match.yaw * T.MathUtils.DEG2RAD, 0, 'YXZ')
  camera.updateMatrixWorld()
  camera.projectionMatrix.elements[9] = match.shift * 2
  const view = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse)
  const [wide, high] = [64, 48],
    hidden = new Set(),
    found = []
  const p = new T.Vector3()
  for (const { tree, form, matrix } of standing) {
    if (Math.hypot(tree.x - match.x, tree.z - match.z) > beside) continue
    const { leaves, count } = forms[form]
    const place = view.clone().multiply(matrix),
      before = hidden.size
    for (let i = 0; i < count; i++) {
      const o = 20 * i
      p.set(leaves.getInt16(o, true), leaves.getInt16(o + 2, true), leaves.getInt16(o + 4, true))
        .divideScalar(2000)
        .applyMatrix4(place)
      const x = (p.x + 1) / 2,
        y = (1 - p.y) / 2
      if (Math.abs(p.z) < 1 && boxes.some(([l, t, r, b]) => x > l && x < r && y > t && y < b))
        hidden.add(Math.floor(y * high) * wide + Math.floor(x * wide))
    }
    if (hidden.size > before) found.push(`${tree.x.toFixed(1)}, ${tree.z.toFixed(1)}`)
  }
  const area = boxes.reduce((sum, [l, t, r, b]) => sum + (r - l) * (b - t), 0) * wide * high
  return { share: hidden.size / area, trees: found }
}
export function checkSight(clear, findMatch, standing, forms) {
  assert.ok(standing.length > 1500)
  const faults = Object.entries(clear).flatMap(([id, boxes]) => {
    const { share, trees } = leavesBefore(findMatch(id), boxes, standing, forms)
    return share > hiding
      ? [`${id}: ${Math.round(100 * share)}% behind the trees at ${trees.join(' and ')}`]
      : []
  })
  assert.deepEqual(
    faults,
    [],
    'Crowns before what a photograph shows. Run node tools/plants/fitBoughs.mjs',
  )
}
