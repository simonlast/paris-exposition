import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { grow, plantBedding, raisePlants } from '../src/plants/bedding.ts'
import { plainOff } from '../src/marquetry/plain.ts'
import { bladesOf, gone, standing, standingGLSL } from '../src/plants/blades.ts'

// A lawn on a slope of tiles that differ in size, turn, height and colour, and uncut grass beside it.
const tile = (i, j) => ({
  x: 0.55 * i,
  y: 0.1 * j,
  z: 0.55 * j,
  size: 0.8 + 0.05 * ((i + j) % 9),
  height: 1 + 0.1 * (i % 3),
  turn: i * 0.7 + j,
  colour: 0x808080 + 7 * i + 900 * j,
  shade: ((i * j) % 5) / 5,
})
const across = Array.from({ length: 24 }, (_, i) => i)
const plants = across.flatMap((i) => across.map((j) => tile(i, j)))
grow('sward', plants.slice(0, 400))
grow('rough', plants.slice(400))

const scene = new T.Scene()
const show = plantBedding(scene, { value: 0 })
const lawns = scene.children.filter((m) => /^Bedding · (sward|rough)$/.test(m.name))

test('Each tile of a lawn stands once, for everybody, and who walks changes nothing', () => {
  const matrix = new T.Matrix4(),
    places = new Set()
  for (const mesh of lawns) {
    const { dim } = mesh.geometry.attributes
    for (let k = 0; k < mesh.count; k++) {
      mesh.getMatrixAt(k, matrix)
      const [x, y, z] = matrix.elements.slice(12)
      const one = plants.find((p) => Math.hypot(p.x - x, p.y - y, p.z - z) < 1e-4)
      places.add(one)
      // Its colour and its shade came along.
      assert.equal(mesh.instanceColor.getX(k), Math.fround(new T.Color(one.colour).r))
      assert.ok(Math.abs(dim.getX(k) - one.shade) < 0.005)
    }
  }
  assert.equal(places.size, plants.length)
  assert.equal(
    lawns.reduce((sum, { count }) => sum + count, 0),
    plants.length,
  )
  const versions = () => lawns.map((m) => [m.count, m.instanceMatrix.version])
  const before = versions()
  for (const x of [6, 9]) show(new T.Vector3(x, 1.6, 6))
  assert.deepEqual(versions(), before)
})

const tiles = ['sward', 'rough'].map((kind) => raisePlants().find((g) => g.name === 'Bedding · ' + kind))
/** The blades of a shape, each of so many vertices: where it has its root, and its rank. */
function bladesIn({ index, attributes: { position, normal } }, vertices, count = index.count) {
  const found = new Map()
  for (let i = 0; i < count; i += 3) {
    const three = [0, 1, 2].map((c) => index.getX(i + c))
    // Triangles are laid in pairs, and some have none beside them.
    if (new Set(three).size < 3) continue
    const v = Math.floor(three[0] / vertices) * vertices
    const key = [position.getX(v), position.getY(v), position.getZ(v)].map((c) => c.toFixed(4)).join()
    if (!found.has(key)) found.set(key, normal.getY(v))
  }
  return found
}

test('From each distance on a lawn has every blade that stands there, and few others', () => {
  for (const [i, tile] of tiles.entries()) {
    const vertices = [3, 5][i]
    const all = bladesIn(tile, vertices)
    const levels = bladesOf(tile).plain.map(({ error, shape, range }) => ({
      from: error / plainOff(1),
      own: bladesIn(shape(), vertices, range[1]),
    }))
    levels.forEach(({ from, own }, k) => {
      // What is drawn up to the next level.
      const until = levels[k + 1]?.from ?? Infinity
      let most = 0
      for (const [root, rank] of all) {
        if (from < gone && rank < standing(from)) assert.ok(own.has(root), `gone from ${from} m`)
        if (rank < standing(from) + 0.02) most++
      }
      assert.ok(own.size <= Math.max(1, most), `${own.size} from ${from} to ${until} m`)
      for (const root of own.keys()) assert.ok(all.has(root))
    })
    assert.equal(levels[0].own.size, all.size)
    assert.equal(levels.at(-1).own.size, 1)
  }
})

test("A lawn at one's feet is never bare", () => {
  for (const tile of tiles) {
    const { shape, plain } = bladesOf(tile)
    const { later } = shape.userData.everywhere
    const kept = plain.find(({ error }) => error >= later)
    assert.ok(kept.range[1] > 0.12 * tile.index.count)
  }
  // The gardens beyond as well, and each lawn that stands.
  for (const { geometry } of lawns) assert.ok(geometry.userData.everywhere)
})

test('A shape of many tiles has each of them turned and moved as a copy of it would be', () => {
  const [tile] = tiles
  const places = [0, 1, 2, 3].map((quarters) => ({ x: 2 * quarters, z: -quarters, quarters }))
  const own = bladesIn(bladesOf(tile, places).plain[0].shape(), 3)
  const should = new Set()
  const at = new T.Vector3()
  for (const { x, z, quarters } of places) {
    const moved = new T.Matrix4().makeRotationY((quarters * Math.PI) / 2).setPosition(x, 0, z)
    for (const root of bladesIn(tile, 3).keys())
      should.add(
        at
          .fromArray(root.split(',').map(Number))
          .applyMatrix4(moved)
          .toArray()
          .map((c) => c.toFixed(3))
          .join(),
      )
  }
  let strays = 0
  for (const root of own.keys())
    strays += !should.has(
      root
        .split(',')
        .map((c) => Number(c).toFixed(3))
        .join(),
    )
  // Some round the other way.
  assert.ok(
    own.size > 3.9 * bladesIn(tile, 3).size && strays < 0.25 * own.size,
    `${strays} of ${own.size}`,
  )
})

test('The shader lets blades down as they are left out', () => {
  const shader = Function('away', 'pow', 'min', 'return ' + standingGLSL)
  for (let away = 0.1; away < 45; away += 0.1)
    assert.ok(Math.abs(shader(away, Math.pow, Math.min) - standing(away)) < 1e-9)
})
