import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { keyCasting } from '../../../src/places/bridge/keyCasting.ts'
import { bridgeIron } from '../../../src/places/bridge/bridgeIron.ts'
const b = readFileSync(process.argv[2] || 'nymphs.bin')
const buf = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)
const [tag, n, ni, mi] = new Uint32Array(buf, 0, 4)
assert.equal(tag, 0x314d594e)
assert.ok(n % 4 === 0 && n <= 19000 && ni <= 3 * 36000 && mi <= 3 * 7800)
assert.equal(buf.byteLength, 16 + 9 * n + 2 * (ni + mi))
const v = Float32Array.from(
  new Int16Array(buf, 16, n * 3),
  (x, i) => (5.25 * x) / 32767 + [-21, 0, 2.2][i % 3],
)
const all = new Uint16Array(buf, 16 + 9 * n, ni + mi)
const scene = new T.Scene()
bridgeIron(scene)
scene.updateMatrixWorld(true)
const ship = keyCasting()
ship.boundsTree = new MeshBVH(ship)
const I = new T.Matrix4()
for (const q of scene.children) if (q.geometry) q.geometry.boundsTree = new MeshBVH(q.geometry)
for (const tri of [all.slice(0, ni), all.slice(ni)]) {
  const ids = Int32Array.from({ length: n }, (_, i) => i)
  function find(i) {
    while (ids[i] !== i) {
      ids[i] = ids[ids[i]]
      i = ids[i]
    }
    return i
  }
  let repeated = 0,
    open = 0,
    tiny = 0,
    flip = 0
  const edges = new Set()
  const metals = new Set()
  for (let i = 0; i < tri.length; i++) {
    const a = tri[i],
      j = i % 3 === 2 ? i - 2 : i + 1,
      b = tri[j]
    assert.ok(a < n && a !== b)
    assert.equal(a < 1351, b < 1351)
    metals.add(a < 1351)
    ids[find(a)] = find(b)
    if (edges.has(a * n + b)) repeated++
    edges.add(a * n + b)
  }
  for (const e of edges) if (!edges.has((e % n) * n + Math.floor(e / n))) open++
  assert.equal(metals.size, 2)
  const root = Int32Array.from(ids, (_, i) => find(i))
  const g = new T.BufferGeometry(),
    p = new T.BufferAttribute(v, 3)
  g.setAttribute('position', p)
  g.setIndex(new T.BufferAttribute(tri, 1))
  const tree = new MeshBVH(g)
  measure(tree)
  plate(tree)
  const norms = new T.BufferAttribute(new Int8Array(buf, 16 + 6 * n, n * 3), 3, true)
  const vector = (attr, i) => new T.Vector3().fromBufferAttribute(attr, i)
  const volumes = new Map()
  for (let j = 0; j < tri.length; j += 3) {
    const a = tri[j],
      b = tri[j + 1],
      c = tri[j + 2]
    let A = vector(p, a),
      B = vector(p, b),
      C = vector(p, c)
    const normal = B.sub(A).cross(C.sub(A))
    volumes.set(root[a], (volumes.get(root[a]) ?? 0) + A.dot(normal) / 6)
    if (normal.lengthSq() < 1e-15) tiny++
    if (normal.dot(vector(norms, a).add(vector(norms, b)).add(vector(norms, c))) < 0) flip++
  }
  let self = 0
  tree.bvhcast(tree, I, {
    intersectsTriangles(a, b, i, j) {
      if (i >= j) return
      const u = tri[i * 3],
        w = tri[j * 3]
      if (root[u] === root[w]) {
        for (let l = 0; l < 3; l++)
          for (let m = 0; m < 3; m++) if (tri[3 * i + l] === tri[3 * j + m]) return
        if (a.intersectsTriangle(b)) self++
      } else if (find(u) !== find(w) && a.intersectsTriangle(b)) ids[find(u)] = find(w)
    },
  })
  assert.deepEqual(
    { repeated, open, tiny, flip, self },
    { repeated: 0, open: 0, tiny: 0, flip: 0, self: 0 },
  )
  for (const volume of volumes.values()) assert.ok(volume > 0, 'inverted shell')
  const map = new Map()
  for (const t of tri) {
    const i = find(t)
    if (!map.has(i)) map.set(i, [])
    map.get(i).push(t)
  }
  assert.equal(map.size, 2, 'Expect two physically independent sitters')
  for (const list of map.values()) {
    const gg = new T.BufferGeometry()
    gg.setAttribute('position', p)
    gg.setIndex(list)
    const tt = new MeshBVH(gg)
    assert.ok(tt.intersectsGeometry(ship, I), 'Detached from shield')
    assert.ok(
      scene.children.some((q) => q.geometry && tt.intersectsGeometry(q.geometry, q.matrixWorld)),
      'Off the bridge iron',
    )
    console.log('Connected half', list.length / 3, 'triangles')
  }
}
// At fixed horizontal stations project half-pixel vertical sections through
// the arm. C10 and B2 use 1,600-wide photographs, scaled uniformly.
function measure(tree) {
  const rows = readFileSync(new URL('poses.csv', import.meta.url), 'utf8')
    .trim()
    .split('\n')
  for (const [id, stations] of [
    [
      'c10',
      [
        [432, 306, 325],
        [446, 304, 329],
        [469, 305, 330],
        [493, 302, 327],
        [1042, 299, 329],
        [1060, 304, 328],
        [1076, 300, 324],
        [1100, 288, 312],
        [1124, 276, 303],
      ],
    ],
    [
      'b2',
      [
        [519, 447, 499],
        [546, 454, 503],
        [572, 456, 504],
        [1337, 546, 585],
        [1362, 527, 563],
        [1380, 510, 546],
      ],
    ],
    [
      'c17',
      [
        [571, 590, 623],
        [603, 584, 631],
      ],
    ],
  ]) {
    const [w, h, x, y, z, yaw, pitch, roll, fov, shift] = rows
      .find((line) => line.startsWith(id + ','))
      .split(',')
      .slice(1)
      .map(Number)
    const r = Math.PI / 180,
      H = (h * 1600) / w,
      W = 1600
    const a = new T.Euler(pitch * r, -yaw * r, roll * r, 'YXZ')
    const f = H / 2 / Math.tan((fov * r) / 2)
    const errors = [],
      offsets = []
    for (const [u, top, base] of stations) {
      // The palm outline can project across the upper edge of the arm.
      // Pick the section containing the arm midpoint or the closest to it.
      let first, last, start
      const mid = (top + base) * 0.5
      const distance = (a, b) => Math.max(0, mid - b, a - mid)
      for (let j = top - 30; j <= base + 42; j += 0.5) {
        const dir = new T.Vector3(u - W / 2, H * (0.5 + shift) - j, -f).applyEuler(a).normalize()
        if (tree.raycastFirst(new T.Ray(new T.Vector3(x, y, z), dir), T.DoubleSide)) {
          start ??= j
          if (first === undefined || distance(start, j) < distance(first, last) || start === first) {
            first = start
            last = j
          }
        } else start = undefined
      }
      assert.ok(first && last, 'Section missed ' + id + ' ' + u)
      errors.push(last - first + 0.5 - (base - top))
      offsets.push((first + last - (base + top)) / 2)
    }
    const avg = (xs) => xs.reduce((a, x) => a + Math.abs(x), 0) / xs.length
    const [width, centre] = { c10: [4, 6], b2: [6, 13], c17: [13, 13] }[id]
    assert.ok(avg(errors) < width && avg(offsets) < centre, 'Arm cross section ' + id)
    console.log(id, 'arm width MAE', avg(errors).toFixed(2), 'centre MAE', avg(offsets).toFixed(2))
  }
}

// Independent historical read. At y through each knee measure the first
// silhouette boundary from the outside, and vice versa for the staff tips.
function plate(tree) {
  const eye = new T.Vector3(-44.878751, 1.345301, 82.690398)
  const r = Math.PI / 180,
    angles = new T.Euler(-0.444438 * r, -24.658589 * r, -2.441387 * r, 'YXZ')
  const f = (6167 * 0.5) / Math.tan((39.746516 * r) / 2)
  function edge(x, y, u, v) {
    for (let j = 0; j <= 180; j++) {
      const dir = new T.Vector3(x + j * u - 4235, 6167 * (0.5 - 0.030237) - y - j * v, -f)
        .applyEuler(angles)
        .normalize()
      if (tree.raycastFirst(new T.Ray(eye, dir), T.DoubleSide)) return u ? x + j * u : y + j * v
    }
    throw Error('Missing silhouette in 751')
  }
  const observed = [2846, 2860, 3148, 2750, 2692]
  const projected = [
    edge(2800, 2892, 1, 0),
    edge(2800, 2950, 1, 0),
    edge(3200, 2901, -1, 0),
    edge(2816, 2680, 0, 1),
    edge(3119, 2650, 0, 1),
  ]
  assert.ok(
    projected.every((e, i) => Math.abs(e - observed[i]) < 25),
    'Rol envelope',
  )
  console.log(
    '751 knee X, staff Y',
    projected,
    'differences',
    projected.map((e, i) => e - observed[i]),
  )
}
