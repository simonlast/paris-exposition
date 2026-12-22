import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { nib, glove, shoe, wrap, collar } from '../src/eastGoods.ts'
import { jourdainName } from '../src/eastJourdain.ts'
import { galleryAt } from '../src/model.ts'
import { eastBay, eastPair, eastEnd } from '../src/eastStock.ts'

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

const displays = []
for (const sign of [-1, 1])
  for (let i = 0; i < 6; i++)
    for (const outer of [false, true]) {
      const list = stock(eastBay, sign, i, outer)
      if (
        sign < 0
          ? (outer && i === 2) || (!outer && i === 4) || i === 5
          : (!outer && i === 0) || i === 2 || i === 3 || (!outer && i === 4)
      )
        assert.equal(list.length, 0, 'Keep all fitted shops intact ' + [sign, i, outer])
      else displays.push({ key: (sign > 0 ? 'S' : 'N') + (i + 1) + (outer ? ' quay' : ' avenue'), list })
    }
const south = galleryAt(21, 11.25)
const north = galleryAt(-15, 11.25)
const shortSpan = (north.piers[1] - north.piers[0]) / 11.5
for (const z of [...north.edges.slice(2).map((z) => -z), ...south.edges.slice(1, 3)])
  displays.push({ key: 'end ' + z, list: stock(eastEnd, z) })
for (const outer of [false, true])
  displays.push({ key: 'N7 ' + (outer ? 'quay' : 'avenue'), list: stock(eastPair, outer) })

test('East merchandise stays within the linings, clear of glazing and actual openings', () => {
  let pulls = 0
  for (const { key, list } of displays) {
    const narrow = key.startsWith('N7'),
      first = key === 'N1 quay',
      second = key === 'N2 quay',
      end = key.startsWith('end ')
    const floor = first ? 0.21 : second ? 0.48 : 0.23,
      glass = narrow ? -0.024 : end ? -0.012 : first || second ? 0.511 : 0.01
    const [left, right] = first
      ? [-0.365, 2.375]
      : second
        ? [-2.535, 1.465]
        : narrow
          ? [-1.9, 1.9]
          : end
            ? [-1.47, 1.47]
            : [-1.82, 1.82]
    const mounted = [],
      rest = [],
      fittings = []
    assert.ok(list.length >= 6, key)
    for (const { b, o } of list) {
      const [x, y, z] = b.min.toArray(),
        [u, v, w] = b.max.toArray()
      assert.ok(
        x >= left && u <= right && y > floor - 0.0001 && v <= (end ? 4.16 : narrow ? 3.77 : 3.72),
        key + ' enclosure',
      )
      if (w > glass - 0.004) {
        assert.ok(
          key.endsWith('avenue') && y >= 1 && v < 1.41 && w <= 0.104 && u - x < 0.04,
          key + ' crosses glass',
        )
        fittings.push(b)
      }
      if (first) assert.ok(u <= 0.403 || x >= 1.527, key + ' blocks arched doorway')
      if (narrow) assert.ok(u < -0.74 || x > 0.74, key + ' pier')
      // Contact graph with the floor, rear panel, jambs and first sill.
      const rear = narrow ? -0.323 : second || first ? -1.51 : -1.56
      assert.ok(z >= rear - 0.012, key + ' backing')
      if (
        Math.abs(y - floor) < 0.0001 ||
        z <= rear ||
        (!narrow && !first && !second && w > -0.1 && u >= (end ? 1.45 : 1.7845)) ||
        (!end && !narrow && y < 0.4145 && w >= -0.087)
      )
        mounted.push(b)
      else rest.push(b)
      if (o.geometry === jourdainName) {
        assert.ok(
          list.some((p) => p.o.geometry === cube && p.b.intersectsBox(b) && p.b.min.z < b.min.z),
          key + ' floating letters',
        )
      } else if (o.geometry === nib) {
        assert.ok(
          list.some((p) => p.o.geometry === cube && p.b.intersectsBox(b) && p.b.min.z < b.min.z),
          key + ' floating nib',
        )
      } else if (o.geometry === glove) {
        const cuff = new T.Vector3(0, 0.218, 0).applyMatrix4(o.matrixWorld)
        assert.ok(
          list.some((p) => p.o.geometry === cube && p.b.containsPoint(cuff)),
          key + ' unsupported cuff',
        )
      } else if (o.geometry === collar) {
        assert.ok(
          list.some((p) => p.o.geometry === wrap && p.o.matrixWorld.equals(o.matrixWorld)),
          key + ' unseated trim',
        )
      } else if (o.geometry === wrap) {
        // The two skins are supported on one real upright through the shoulder.
        assert.ok(
          list.some((p) => p.o.geometry === cube && p.b.containsPoint(o.position)),
          key + ' unmounted wrap',
        )
      } else if (o.geometry !== cube) {
        if (key === 'N3 avenue') {
          assert.ok(
            Math.abs(((u - x) * shortSpan) / (w - z) - 1) < 0.01 &&
              (v - y) / ((u - x) * shortSpan) < 2.5,
            key + ' vessel distortion',
          )
        }
        // Require a real support under the axis of every vessel and shade.
        const ray = new T.Raycaster(
          new T.Vector3(o.position.x, y + 0.0001, o.position.z),
          new T.Vector3(0, -1, 0),
          0,
          0.0002,
        )
        assert.ok(
          ray.intersectObjects(
            list.map((p) => p.o).filter((other) => other !== o),
            false,
          ).length,
          key + ' unseated ' + o.geometry.name,
        )
      }
    }
    for (let i = rest.length - 1; i >= 0; i--) {
      const j = rest.findIndex((b) =>
        mounted.some((g) => g.clone().expandByScalar(0.00001).intersectsBox(b)),
      )
      assert.ok(j >= 0, key + ' detached component')
      mounted.push(rest.splice(j, 1)[0])
    }
    if (fittings.length) {
      pulls++
      const feet = fittings.filter((b) => b.min.z < glass)
      const handle = fittings.find((b) => b.min.z > glass + 0.04)
      assert.ok(
        feet.length === 2 && handle && feet.every((b) => b.intersectsBox(handle)),
        key + ' unsecured pull',
      )
      // A real plate behind the pull must be visible on both sides of the grip.
      const grip = handle.getCenter(new T.Vector3())
      for (const side of [-1, 1]) {
        const ray = new T.Raycaster(
          new T.Vector3(grip.x + 0.021 * side, grip.y, 0.011),
          new T.Vector3(0, 0, -1),
          0,
          0.025,
        )
        const hit = ray.intersectObjects(
          list.map((p) => p.o),
          false,
        )[0]
        assert.equal(hit?.object.material, mats.bronze, key + ' lock plate hidden')
      }
      // Check 700 mm of clear aisle behind the door, including the
      // compression of the shared bays. L'Acropole and Alexandre stay full size. Stop short of the rear lining.
      const sign = Math.sign(handle.getCenter(new T.Vector3()).x)
      const span = end || /^S[12] avenue/.test(key) ? 1 : shortSpan
      const aisle = new T.Box3().setFromCenterAndSize(
        new T.Vector3(key === 'S2 avenue' ? 0 : sign * (1.73 - 0.35 / span), 1.27, -0.813),
        new T.Vector3(0.7 / span, 2.07, 1.39),
      )
      assert.ok(
        list.every((p) => !p.b.intersectsBox(aisle)),
        key + ' blocked entry',
      )
    }
  }
  assert.ok(pulls >= 4)
})

test('East inferred displays reuse stock without duplicating materials or large meshes', () => {
  const pieces = displays.filter((s) => s.key !== 'S6 quay').flatMap((s) => s.list)
  const custom = new Set([wrap, collar, glove, shoe, nib])
  function cost(items) {
    const shapes = new Set(items.map((p) => p.o.geometry))
    const faces = items.reduce((n, p) => n + p.o.geometry.index.count / 3, 0)
    const bytes =
      items.length * 76 +
      [...shapes].reduce((m, g) => m + g.attributes.position.count * 24 + g.index.count * 2, 0)
    return { shapes: shapes.size, faces, bytes }
  }
  assert.equal(displays.length, 20)
  const ceramics = cost(displays.find((s) => s.key === 'S6 quay').list)

  assert.ok(ceramics.shapes <= 8 && ceramics.bytes < 75000 && ceramics.faces < 11500)
  const standard = cost(pieces.filter((p) => !custom.has(p.o.geometry)))
  const goods = cost(pieces.filter((p) => custom.has(p.o.geometry)))
  assert.ok(standard.shapes <= 4 && standard.bytes < 98000 && standard.faces <= 21800)
  assert.ok(goods.shapes === 4 && goods.bytes < 34000 && goods.faces <= 14000)
})

test('New display pieces have positive-volume closed surfaces', () => {
  for (const g of [wrap, collar, glove, shoe, nib]) {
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
  for (const [key, g, n] of [
    ['N2 avenue', nib, 40],
    ['N4 avenue', wrap, 2],
    ['N4 quay', wrap, 3],
    ['S2 avenue', glove, 24],
  ]) {
    assert.equal(
      displays.find((d) => d.key === key).list.filter((p) => p.o.geometry === g).length,
      n,
      key,
    )
  }
})

import { alexandre, grille, inset } from '../src/alexandre.ts'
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
  const room = stock(eastBay, 1, 1, false)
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
