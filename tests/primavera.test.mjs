import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { matches } from '../src/matches.ts'
import { groundHeight, walkable, rad } from '../src/model.ts'
import { group, flush } from '../src/kit.ts'
import { primavera, primaveraDetails } from '../src/primavera.ts'
import { site, primaveraTrees, primaveraSeats, hitsPrimavera } from '../src/primaveraSites.ts'
const scene = new T.Scene(),
  meshes = []
group(site.x, 0, site.z, site.rot, () => primavera())
// The pooled chairs also add a holder that has no shape of its own.
flush({ add: (...m) => meshes.push(...m.filter((o) => o.geometry)) }, null)
primaveraDetails(scene, new T.MeshStandardMaterial())
const m = matches.find((m) => m.id === 'A47102S')
const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
camera.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
camera.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
camera.projectionMatrix.elements[9] = m.shift * 2
camera.updateMatrixWorld()
const project = (p) => {
  const r = p.clone().project(camera)
  return [1280 * (1 + r.x), 950 * (1 - r.y)]
}
test('Primavera · built crown silhouettes and entrance alignment on A47102S', () => {
  const mesh = scene.getObjectByName('Primavera · baskets and trailing ivy')
  const matrix = new T.Matrix4()
  const pos = mesh.geometry.attributes.position
  const tops = [
    [-3.5, 10.45, 1826, 537],
    [3.5, 10.45, 2086, 696],
  ]
  for (const [x, z, u, v] of tops) {
    const b = new T.Box2()
    const inverse = new T.Matrix4().makeRotationY(-135 * rad)
    const center = new T.Vector3(site.x, 0, site.z)
    for (let j = 0; j < mesh.count; j++) {
      mesh.getMatrixAt(j, matrix)
      const local = new T.Vector3().setFromMatrixPosition(matrix).sub(center).applyMatrix4(inverse)
      if (local.y < 8.45 || Math.hypot(local.x - x, local.z - z) > 1.6) continue
      for (let i = 0; i < pos.count; i++) {
        const point = new T.Vector3().fromBufferAttribute(pos, i).applyMatrix4(matrix)
        b.expandByPoint(new T.Vector2(...project(point)))
      }
    }
    assert.ok(!b.isEmpty(), 'missing leaves above the planter')
    console.log('basket', x, 'top offset', (b.min.y - v).toFixed(1), 'px')
    assert.ok(Math.abs((b.min.x + b.max.x) / 2 - u) < 42 && Math.abs(b.min.y - v) < 42)
  }
})
test('Primavera · seating and tree positions preserve all archive cameras', () => {
  for (const s of [...primaveraTrees, ...primaveraSeats])
    assert.ok(hitsPrimavera(s.x, s.z) && !walkable(s.x, s.z), JSON.stringify(s))
  for (const c of matches) assert.ok(walkable(c.x, c.z))
  for (let i = 0; i < primaveraSeats.length; i++)
    for (let j = i + 1; j < primaveraSeats.length; j++) {
      const a = primaveraSeats[i],
        b = primaveraSeats[j]
      assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.445)
    }
})
test('Primavera · each of eight repeated lens fields has finite normals and vertices', () => {
  const crowns = scene.getObjectByName('Primavera · cast glass lenses')
  assert.equal(crowns.count, 8)
  assert.ok(crowns.geometry.index.count > 0)
  assert.ok(crowns.geometry.attributes.normal.array.every(Number.isFinite))
  const { castLens, position } = crowns.geometry.attributes
  assert.equal(castLens.count, position.count)
  assert.ok(castLens.array.every(Number.isFinite))
  const index = crowns.geometry.index
  for (let i = 0; i < index.count; i += 3) {
    const apex = index.getX(i)
    assert.equal(castLens.getX(apex), 0)
    assert.ok(castLens.getY(apex) > 0 && castLens.getY(apex) < 0.08)
    assert.ok(castLens.getZ(apex) >= 0 && castLens.getZ(apex) <= 1)
    for (const rim of [index.getX(i + 1), index.getX(i + 2)]) {
      assert.equal(castLens.getX(rim), 1)
      assert.equal(castLens.getY(rim), castLens.getY(apex))
      assert.equal(castLens.getZ(rim), castLens.getZ(apex))
    }
  }
  for (const m of [...meshes, ...scene.children])
    assert.ok(m.geometry.attributes.position.array.every(Number.isFinite))
})

test('Primavera · the curved crown meets the roof and projects against the sky in A47102S', () => {
  // Native upper contour above the vents, ordered left to right. Include
  // the actual raised seams, with no translation of the camera or samples.
  const outline = [515, 489, 474, 461, 453, 450, 445, 450, 455, 466, 482, 500]
  const rows = outline.map(() => Infinity)
  const joins = [new Set(), new Set()]
  const p = new T.Vector3(),
    matrix = new T.Matrix4()
  for (const mesh of meshes) {
    const { geometry: g } = mesh
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      if (g.type !== 'LatheGeometry' && matrix.elements[13] < 11.55) continue
      const section = []
      for (let v = 0; v < g.attributes.position.count; v++) {
        p.fromBufferAttribute(g.attributes.position, v).applyMatrix4(matrix)
        if (g.type === 'LatheGeometry' && Math.abs(p.y - 11.59) < 0.001) {
          const key = [p.x, p.z].map((x) => Math.round(x * 1e4)).join()
          joins[g.attributes.position.getY(0) < 5 ? 0 : 1].add(key)
        }
        section.push(project(p))
      }
      // The silhouette is the upper envelope of the projected edges.
      const idx = g.index
      for (let t = 0; t < (idx?.count ?? section.length); t += 3)
        for (let j = 0; j < 3; j++) {
          const a = t + j,
            b = t + ((j + 1) % 3)
          const [x, y] = section[idx ? idx.getX(a) : a]
          const [u, v] = section[idx ? idx.getX(b) : b]
          if (x === u) continue
          for (let k = 0; k < rows.length; k++) {
            const s = (1003 + 30 * k - x) / (u - x)
            if (s >= 0 && s <= 1) rows[k] = Math.min(rows[k], y + s * (v - y))
          }
        }
    }
  }
  assert.ok(joins[0].size >= 60)
  assert.deepEqual(joins[0], joins[1], 'Open joint between dome and shoulder')
  const rms = Math.sqrt(rows.reduce((s, y, i) => s + (y - outline[i]) ** 2, 0) / rows.length)
  assert.ok(Math.abs(Math.min(...rows) - 446) < 5, 'Check crown elevation')
  assert.ok(rms < 16, 'Primavera crown silhouette RMS ' + rms + ' px')
})

test('Primavera · hanging and upper sprays start on stems seated in the baskets', () => {
  const plants = scene.getObjectByName('Primavera · baskets and trailing ivy')
  const m = new T.Matrix4()
  const stems = [],
    shoots = [],
    seats = [],
    blossoms = []
  const baskets = []
  for (const mesh of meshes) {
    const type = mesh.geometry.type
    if (type === 'BufferGeometry') {
      const pos = mesh.geometry.attributes.position
      mesh.getMatrixAt(0, m)
      for (let v = 0; v < pos.count; v++) {
        const p = new T.Vector3().fromBufferAttribute(pos, v).applyMatrix4(m)
        if (p.y > 8.65) blossoms.push(p)
      }
    }
    if (type !== 'BoxGeometry' && type !== 'CylinderGeometry') continue
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m)
      const y = m.elements[13]
      if (type === 'CylinderGeometry') {
        if ([8.236, 4.51, 8.534].some((h) => Math.abs(y - h) < 0.001)) {
          const basket = new T.Mesh(mesh.geometry)
          basket.matrixWorld.copy(m)
          if (y > 8.5) seats.push(basket)
          else baskets.push(basket)
        }
      } else if (
        y > 3 &&
        [0, 2].every((k) => new T.Vector3().setFromMatrixColumn(m, k).length() < 0.016)
      ) {
        const parts = y > 8.59 ? shoots : stems
        parts.push(
          new T.Line3(
            new T.Vector3(0, -0.5, 0).applyMatrix4(m),
            new T.Vector3(0, 0.5, 0).applyMatrix4(m),
          ),
        )
      }
    }
  }
  assert.equal(stems.length, 42 * 4)
  let roots = 0
  for (const segment of stems) {
    if (stems.some((s) => s.end.distanceTo(segment.start) < 0.00002)) continue
    const dir = segment.delta(new T.Vector3()).negate()
    const ray = new T.Raycaster(segment.end, dir.clone().normalize(), 0, dir.length())
    assert.ok(ray.intersectObjects(baskets, false).length, 'Detached vine')
    roots++
  }
  assert.equal(roots, 42)
  assert.equal(shoots.length, 2 * 68)
  let blooms = 0
  for (const branch of shoots) {
    const dir = branch.delta(new T.Vector3()).negate()
    const ray = new T.Raycaster(branch.end, dir.clone().normalize(), 0, dir.length())
    assert.ok(ray.intersectObjects(seats, false).length, 'Detached crown shoot')
    if (blossoms.some((p) => p.distanceTo(branch.end) < 0.00002)) blooms++
  }
  assert.equal(blooms, 72)
  // The branch starts at texel (258,17) in the top-right tile.
  const uv = plants.geometry.attributes.uv
  const remap = (v, min, max) => (2 * (v - min)) / (max - min) - 1
  const base = new T.Vector3(
    remap(0.5 + 258 / 1024, uv.getX(0), uv.getX(1)),
    remap(0.5 + 17 / 1024, uv.getY(0), uv.getY(2)),
    0,
  )
  const point = new T.Vector3()
  const tips = []
  let fans = 0
  for (let i = 0; i < plants.count; i++) {
    plants.getMatrixAt(i, m)
    const root = base.clone().applyMatrix4(m)
    if (root.y > 8.55) {
      assert.ok(m.determinant() > 0)
      assert.ok(
        shoots.some((s) => s.closestPointToPoint(root, true, point).distanceTo(root) < 0.00002),
        'Detached crown spray',
      )
      fans++
      continue
    }
    if (m.elements[5] > -0.8 * new T.Vector3().setFromMatrixColumn(m, 1).length()) continue
    assert.ok(
      stems.some((s) => s.closestPointToPoint(root, true, point).distanceTo(root) < 0.00002),
      'Unattached spray',
    )
    tips.push([...project(new T.Vector3(0, 0.74, 0).applyMatrix4(m)), root.y > 6])
  }
  assert.equal(fans, 616)
  assert.equal(tips.length, 12 * 24 + 30 * 19)
  // A47102S at 2560 px, two near drops, one far and one corner.
  // The ±30 px allowance includes the existing shaft misregistration.
  for (const [x, y] of [
    [1811, 879],
    [1864, 871],
    [2128, 954],
    [810, 1193],
  ]) {
    const rows = tips
      .filter(([u, , high]) => high === y < 1000 && Math.abs(u - x) < 30)
      .map(([, v]) => v)
    assert.ok(Math.abs(Math.max(...rows) - y) < 30, 'Check vine reach at x=' + x)
  }
})
