import { redfern } from '../src/redfern.ts'
import { returnFlutes } from '../src/jamb.ts'
import * as T from 'three'
import assert from 'node:assert/strict'
import test from 'node:test'
const all = [],
  cube = new T.BoxGeometry(),
  rod = new T.CylinderGeometry(1, 1, 1, 7, 1, true)
const awning = new T.MeshStandardMaterial({ side: T.DoubleSide }),
  bronze = new T.MeshStandardMaterial()
redfern(
  (g, m, c, x, y, z, w, h, d, rx = 0, rz = 0) => {
    const mesh = new T.Mesh(g, m)
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, d)
    mesh.rotation.set(rx, 0, rz)
    mesh.updateMatrixWorld()
    all.push({ g, mesh, b: new T.Box3().setFromObject(mesh, true) })
  },
  { bronze, awning },
  cube,
  rod,
)
test('Redfern · one continuous inked shade, no relief, reflected size', () => {
  const edges = new Map()
  let area = 0,
    bytes = all.length * 76,
    faces = 0
  for (const { g, mesh, b } of all) {
    assert.ok(b.max.x < 2.75 && b.min.x > -2.75 && b.max.z < 1.5 && b.min.y > 2.2 && b.max.y < 4.095)
    faces += g.index.count / 3
    if (mesh.material !== awning) continue
    bytes +=
      g.index.array.byteLength + Object.values(g.attributes).reduce((a, v) => a + v.array.byteLength, 0)
    const { uv, position, normal } = g.attributes
    assert.ok(g.name.startsWith('Redfern · '))
    for (let i = 0; i < g.index.count; i += 3) {
      const idx = Array.from(g.index.array.slice(i, i + 3)),
        v = idx.map((j) => new T.Vector3().fromBufferAttribute(position, j))
      const t = new T.Triangle(...v)
      assert.ok(t.getArea() > 1e-6)
      assert.ok(
        t.getNormal(new T.Vector3()).dot(new T.Vector3().fromBufferAttribute(normal, idx[0])) > 0.95,
      )
      const [a, b, c] = idx.map((j) => new T.Vector2().fromBufferAttribute(uv, j))
      area += b.sub(a).cross(c.sub(a)) * 0.5
      for (const [n, j] of idx.entries()) {
        const k = idx[(n + 1) % 3]
        const point = (j) => new T.Vector3().fromBufferAttribute(position, j).toArray().join(',')
        const key = [point(j), point(k)].sort().join('/')
        let edge = edges.get(key)
        if (!edge)
          edges.set(
            key,
            (edge = {
              outer: [uv.getX, uv.getY].some(
                (f) => f.call(uv, j) === f.call(uv, k) && [0, 1].includes(f.call(uv, j)),
              ),
              count: 0,
            }),
          )
        edge.count++
      }
    }
  }
  for (const [key, { outer, count }] of edges) assert.equal(count, outer ? 1 : 2, key)
  assert.ok(Math.abs(area - 1) < 1e-6)
  const box = all.find((a) => a.g.name.endsWith('print')).b
  const paper = all.find((a) => a.g.name.endsWith('canvas')).b
  const fraction = (box.max.x - box.min.x) / (paper.max.x - paper.min.x)
  assert.ok(fraction > 0.63 && fraction < 0.7)
  const height = (box.max.z - box.min.z) / (paper.max.z - paper.min.z)
  assert.ok(height > 0.19 && height < 0.25)
  assert.ok(bytes < 24000 && faces < 600)
  console.log({ area, bytes, faces, fraction, height })
})
test('Redfern · anchors in both flutes, tension rods at the upper/lower rollers', () => {
  const brackets = all.filter((e) => e.g === cube && e.b.min.z < 0)
  const rails = all.filter((e) => e.g === rod && e.mesh.scale.y > 3)
  const struts = all.filter((e) => e.g === rod && e.mesh.scale.y < 3)
  assert.equal(brackets.length, 4)
  assert.equal(rails.length, 2)
  assert.equal(struts.length, 2)
  for (const { mesh, b } of brackets) {
    const hand = Math.sign(mesh.position.x)
    const pitch = (2.75 - 1.472) / 2
    const flute = new T.Mesh(returnFlutes(hand), awning)
    flute.position.set(hand * (1.472 + pitch), 0.51, 0)
    flute.scale.set(pitch / 0.72, 3.62, 1)
    flute.updateMatrixWorld()
    const ray = new T.Raycaster(
      new T.Vector3(mesh.position.x, mesh.position.y, 1),
      new T.Vector3(0, 0, -1),
    )
    const hit = ray.intersectObject(flute)[0]
    assert.ok(hit && b.containsPoint(hit.point))
  }
  for (const { mesh } of struts)
    for (const end of [-0.5, 0.5]) {
      const tip = mesh.localToWorld(new T.Vector3(0, end, 0))
      assert.ok((end < 0 ? brackets : rails).some(({ b }) => b.containsPoint(tip)))
    }
  for (const { b } of rails) {
    assert.equal(
      all.filter((e) => e.g === cube && e.b.max.x - e.b.min.x < 0.02 && b.intersectsBox(e.b)).length,
      2,
    )
    if (b.min.z < 0.5) assert.equal(brackets.filter((e) => e.b.intersectsBox(b)).length, 2)
  }
})

import { shopViews } from '../tools/shopViews.mjs'
import { comparisonViews } from '../src/matches.ts'
import { groundHeight, deck, galleryAt } from '../src/model.ts'

test('Redfern · fixed ground camera, projected size and verified word in walk', () => {
  const m = comparisonViews.find((m) => m.id === 'A45593S')
  const [, x, z, h, yaw, pitch] = shopViews().WSEnd4.split(',').map(Number)
  const z0 = galleryAt(1, -1).edges[3]
  for (const view of [m, { x, z, eye: h, yaw, pitch, shift: 0, aspect: 1280 / 800, fov: 55 }]) {
    const camera = new T.PerspectiveCamera(view.fov, view.aspect, 0.1, 300)
    camera.position.set(view.x, view.eye + groundHeight(view.x, view.z), view.z)
    camera.rotation.set((view.pitch * Math.PI) / 180, (-view.yaw * Math.PI) / 180, 0, 'YXZ')
    camera.updateMatrixWorld()
    const th = view === m ? 1900 : 800
    for (const { g, mesh } of all.filter(({ mesh }) => mesh.material === awning)) {
      const p = Array.from({ length: g.attributes.position.count }, (_, i) => {
        const pt = mesh
          .localToWorld(new T.Vector3().fromBufferAttribute(g.attributes.position, i))
          .add(new T.Vector3(-11.25, deck(0, z0), z0))
          .project(camera)
        return new T.Vector2((th * view.aspect * (1 + pt.x)) / 2, (th * (1 - pt.y + 2 * view.shift)) / 2)
      })
      const bb = new T.Box2().setFromPoints(p),
        size = bb.getSize(new T.Vector2())
      const marked = g.name.endsWith('print')
      if (view === m) {
        // Controls on size only. Existing transverse wall sits +38 px right of the observation.
        const width = marked ? 79 : 125,
          height = marked ? 7 : 31
        assert.ok(Math.abs(size.x - width) < 9 && Math.abs(size.y - height) < 3)
        console.log(g.name, bb.min, bb.max)
      } else if (marked) {
        assert.ok(
          bb.min.x > 0 && bb.max.x < th * view.aspect && bb.min.y > 0 && bb.max.y < th && size.y > 30,
        )
      }
    }
  }
})
