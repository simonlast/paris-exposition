// Independent geometric oracle for street reflection support at the two
// folded showcases. No shaders, textures, browser or external test data.
import assert from 'node:assert/strict'
import * as T from 'three'
import { MeshBVH, acceleratedRaycast } from 'three-mesh-bvh'
import { workshop, acropoleZ } from '../src/places/bridge/shops/boutiques.ts'
import { pairedShop } from '../src/places/bridge/shops/westShops.ts'
import { matches } from '../src/archive/matches.ts'
import { deck, deckSlope, galleryAt, groundHeight, rad } from '../src/world/model.ts'
import { bed, front } from '../src/ground/ground.ts'

const clear = new T.MeshStandardMaterial({ transparent: true })
const materials = {
  opal: new T.MeshStandardMaterial(),
  glass: { acropole: { material: clear }, becker: { material: clear } },
}
function indexed(o) {
  o.geometry.boundsTree ??= new MeshBVH(o.geometry, { indirect: true })
  o.raycast = acceleratedRaycast
  return o
}
const roads = [0, -13.13, 13.13].map((x) => indexed(new T.Mesh(bed(x, x ? 13.48 : 12.8, deck, true))))
const ray = new T.Raycaster()
ray.firstHitOnly = true

function scene(side) {
  const items = [],
    east = side === 1
  const { piers } = galleryAt(1, -8.5),
    width = (piers[1] - piers[0]) / 2
  const z = east ? acropoleZ : piers[0] + width / 2
  const base = new T.Matrix4()
    .makeRotationY((-side * Math.PI) / 2)
    .setPosition(8.5 * side, deck(0, z), z)
    .scale(new T.Vector3(east ? 1 : width / 5.75, 1, 1))
  function put(g, m, c, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) {
    const o = new T.Mesh(g, m)
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.rotation.set(rx, ry, rz)
    o.updateMatrix()
    o.matrixAutoUpdate = false
    o.matrix.premultiply(base)
    o.updateMatrixWorld()
    items.push(indexed(o))
  }
  const shop = workshop(put, materials)
  if (east) shop.acropole()
  else pairedShop(put, materials, clear, new T.BoxGeometry(), new T.PlaneGeometry(), 1, 0, shop.text)
  return items
}

// Each point has one visible first hit. Reflect about the geometric pane
// normal. Limit both solutions by the same opposite street and ray length.
function measure(eye, p, n, probe) {
  const s = Math.sign(probe.x),
    r = p.clone().sub(eye).normalize().reflect(n)
  if (s * r.x >= 0) return
  const cap = Math.min(27, (8.5 + s * p.x) / Math.max(0.001, -s * r.x))
  const dir = (d) =>
    p
      .clone()
      .addScaledVector(r, Math.max(0.1, Math.min(cap, d)))
      .sub(probe)
      .normalize()
  ray.set(p, r)
  const ground = ray.intersectObjects(roads)[0]?.distance ?? Infinity
  const grade = -deckSlope(probe.z),
    foot = groundHeight(probe.x, probe.z)
  const inv = 1 / Math.max(0.001, grade * r.z - r.y)
  const walk = (p.y - foot - (p.z - probe.z) * grade) * inv
  const x = Math.abs(p.x + r.x * Math.max(0.1, Math.min(cap, walk)))
  const road = 1 - T.MathUtils.smoothstep(x, front - 0.5, front + 0.25)
  const estimate = walk + 0.114 * road * inv
  const old = (p.y - 1.26) / Math.max(0.001, -r.y)
  const exact = dir(ground),
    lookup = dir(process.argv.includes('--old') ? old : estimate)
  return {
    bed: ground < cap,
    old: dir(old).angleTo(exact) / rad,
    foot: dir(walk).angleTo(exact) / rad,
    candidate: lookup.angleTo(exact) / rad,
    lookup,
  }
}
const controls = [
  [1, 'A47195'],
  [1, 'centre', 7.68, -23.51, 1.62, 61, -26],
  [1, 'both', 6.68, -24.125, 1.62, 90, -4],
  [1, 'doors', 5.68, -24.125, 1.62, 90, -3],
  [1, 'approach', 5.58, -26.84, 1.62, 132, 0],
  [1, 'left', 7.78, -24.994, 1.62, 90, -7],
  [1, 'right', 7.78, -23.221, 1.62, 90, -7],
  [1, 'far', 0, -24.125, 1.62, 90, 0],
  [-1, 'A47154'],
  [-1, 'west', -5.35, 16.2, 1.62, -90, -6],
  [-1, 'corner', -5, 19, 1.62, -43, -3],
  [-1, 'near', -6.8, 15, 1.62, -119, -15],
  [-1, 'oblique', -4.8, 12.5, 1.62, -138, -7],
  [-1, 'distant', 1.5, 16.2, 1.62, -90, 0],
]
const q = (a, p) => a.sort((a, b) => a - b)[Math.floor((a.length - 1) * p)]
console.log(
  'pose, ground rays, p95 error old / step-free / kerb, worst error, peak 1 cm curvature in degrees',
)
for (const side of [1, -1]) {
  const shop = scene(side)
  const probe = side > 0 ? new T.Vector3(8.18, 3.22, acropoleZ) : new T.Vector3(-8.4, 3.22, 16.2)
  for (const [s, name, x, z, eye, yaw, pitch] of controls) {
    if (s !== side) continue
    const v = matches.find((m) => m.id === name) ?? {
      x,
      z,
      eye,
      yaw,
      pitch,
      fov: 55,
      aspect: 1260 / 810,
      shift: 0,
    }
    const c = new T.PerspectiveCamera(v.fov, v.aspect, 0.12, 2500)
    c.position.set(v.x, groundHeight(v.x, v.z) + v.eye, v.z)
    c.rotation.set(v.pitch * rad, -v.yaw * rad, 0, 'YXZ')
    c.projectionMatrix.elements[9] = 2 * v.shift
    c.updateMatrixWorld()
    const hits = [],
      bends = []
    for (const pane of shop.filter((o) => o.material === clear)) {
      // A compressed west bay shears the returns. Use the true plane normal.
      const n = new T.Vector3(0, 0, 1).applyNormalMatrix(
        new T.Matrix3().getNormalMatrix(pane.matrixWorld),
      )
      for (let i = -7; i <= 7; i++)
        for (let j = -14; j <= 14; j++) {
          const p = new T.Vector3(i / 16, j / 31, 0).applyMatrix4(pane.matrixWorld)
          const ndc = p.clone().project(c)
          if (Math.max(Math.abs(ndc.x), Math.abs(ndc.y), Math.abs(ndc.z)) > 1) continue
          const view = p.clone().sub(c.position).normalize()
          if (n.dot(view) > -0.15) continue
          ray.set(c.position, view)
          if (ray.intersectObjects(shop)[0]?.object !== pane) continue
          const at = (d) => measure(c.position.clone().add(new T.Vector3(0, 0, d)), p, n, probe)
          const a = at(0)
          if (!a) continue
          if (a.bed) hits.push(a)
          const prev = at(-0.01),
            next = at(0.01)
          if (prev && next) bends.push(a.lookup.angleTo(prev.lookup.add(next.lookup).normalize()) / rad)
        }
    }
    const error = (k, p = 0.95) =>
      q(
        hits.map((h) => h[k]),
        p,
      )
    const peak = Math.max(...bends)
    assert.ok(hits.length > 10, 'Insufficient projected coverage: ' + name)
    console.log(
      name,
      hits.length,
      ...[error('old'), error('foot'), error('candidate'), error('candidate', 1), peak].map((d) =>
        d.toFixed(3),
      ),
    )
    assert.ok(error('candidate') < 2 && error('candidate') < error('old') / 5, name + ' large ray error')
    assert.ok(bends.length > 10 && peak < 0.05, name + ' abrupt 1 cm parallax change')
  }
}
