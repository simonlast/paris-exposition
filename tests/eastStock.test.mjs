import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { glove, shoe } from '../src/eastGoods.ts'
import { jourdainName } from '../src/eastJourdain.ts'
import { alexandre, grille, inset } from '../src/alexandre.ts'
import { gloveShop, jourdainShop } from '../src/eastStock.ts'

const cube = new T.BoxGeometry()
const mats = {
  stone: new T.MeshBasicMaterial({ side: T.DoubleSide }),
  bronze: new T.MeshBasicMaterial({ side: T.DoubleSide }),
}
function stock(f, ...args) {
  const pieces = []
  f(
    (g, m, c, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) => {
      assert.ok([mats.stone, mats.bronze].includes(m) && Math.min(w, h, d) > 0 && Number.isFinite(c))
      const o = new T.Mesh(g, m)
      o.position.set(x, y, z)
      o.rotation.set(rx, ry, rz)
      o.scale.set(w, h, d)
      o.updateMatrixWorld()
      const b = new T.Box3().setFromObject(o, true)
      pieces.push({ o, b })
    },
    mats,
    cube,
    ...args,
  )
  return pieces
}

test('Alexandre and Jourdain stay inside their linings and rest on something', () => {
  for (const [key, list] of [
    ['gloves', stock(gloveShop)],
    ['ceramics', stock(jourdainShop)],
  ]) {
    const mounted = [],
      rest = []
    for (const { b, o } of list) {
      assert.ok(b.min.x >= -1.82 && b.max.x <= 1.82 && b.min.y > 0.2299 && b.max.y <= 3.72, key)
      assert.ok(b.min.z >= -1.572, key + ' backing')
      if (o.geometry === glove) {
        const cuff = new T.Vector3(0, 0.218, 0).applyMatrix4(o.matrixWorld)
        assert.ok(list.some((p) => p.o.geometry === cube && p.b.containsPoint(cuff)))
      } else if (o.geometry !== cube && o.geometry !== jourdainName) {
        const ray = new T.Raycaster(
          new T.Vector3(o.position.x, b.min.y + 0.0001, o.position.z),
          new T.Vector3(0, -1, 0),
          0,
          0.0002,
        )
        const others = list.map((p) => p.o).filter((other) => other !== o)
        assert.ok(ray.intersectObjects(others, false).length, key + ' unseated ' + o.geometry.name)
      }
      const touches =
        Math.abs(b.min.y - 0.23) < 0.0001 || b.min.z <= -1.56 || (b.max.z > -0.1 && b.max.x >= 1.7845)
      ;(touches || (b.min.y < 0.4145 && b.max.z >= -0.087) ? mounted : rest).push(b)
    }
    for (let i = rest.length - 1; i >= 0; i--) {
      const j = rest.findIndex((b) =>
        mounted.some((g) => g.clone().expandByScalar(0.00001).intersectsBox(b)),
      )
      assert.ok(j >= 0, key + ' detached component')
      mounted.push(rest.splice(j, 1)[0])
    }
  }
  assert.equal(stock(gloveShop).filter((p) => p.o.geometry === glove).length, 24)
})

test('New display pieces have positive-volume closed surfaces', () => {
  for (const g of [glove, shoe]) {
    const edges = new Map()
    let volume = 0
    const points = g.attributes.position
    for (let i = 0; i < g.index.count; i += 3) {
      const tri = [0, 1, 2].map((j) => new T.Vector3().fromBufferAttribute(points, g.index.getX(i + j)))
      assert.ok(new T.Triangle(...tri).getArea() > 1e-9, g.name + ' collapsed triangle')
      for (let j = 0; j < 3; j++) {
        const a = tri[j]
          .toArray()
          .map((x) => Math.round(x * 1e6))
          .join(',')
        const b = tri[(j + 1) % 3]
          .toArray()
          .map((x) => Math.round(x * 1e6))
          .join(',')
        if (!edges.delete(b + '/' + a)) {
          assert.ok(!edges.has(a + '/' + b), g.name + ' winding')
          edges.set(a + '/' + b, true)
        }
      }
      volume += tri[0].dot(tri[1].cross(tri[2])) / 6
    }
    assert.ok(volume > 0 && edges.size === 0, g.name + ' open edges ' + edges.size)
  }
})

test('EALP 0 222 · the three signs sit above the grille and both hanging shades meet their rails', () => {
  const signs = stock(alexandre)
  const words = signs
    .filter(({ o }) => o.geometry === grille || o.geometry === inset)
    .sort((a, b) => a.b.min.x - b.b.min.x)
  assert.deepEqual(
    words.map((p) => p.o.geometry.name),
    [grille.name, inset.name, grille.name],
  )
  for (const [i, { b, o }] of words.entries()) {
    assert.ok(b.min.y > 3.1 && b.max.y < 3.48 && b.max.z < 0.01)
    assert.ok(b.max.x <= 1.78 && b.min.x >= -1.78 && o.matrix.determinant() > 0)
    if (i) assert.ok(words[i - 1].b.max.x < b.min.x)
  }
  const shades = signs.filter((p) => p.o.geometry.name === 'Alexandre · pendant canopy')
  assert.equal(shades.length, 2)
  const room = stock(gloveShop)
  for (const { b } of shades) {
    assert.ok(
      room.some(
        (p) =>
          Math.abs(p.b.max.y - b.min.y) < 1e-5 && p.b.intersectsBox(b.clone().expandByScalar(0.00001)),
      ),
    )
    assert.ok(signs.some((p) => p.b.min.y < b.max.y && p.b.max.y > 3 && p.b.intersectsBox(b)))
  }
})
