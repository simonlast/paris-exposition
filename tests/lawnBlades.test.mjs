import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { grow, plantBedding } from '../src/plants/bedding.ts'
import { gone, standing } from '../src/plants/meadow.ts'
import { mostAt } from '../src/plants/lawns.ts'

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
// Those that hold every tile with all its blades.
const lawns = scene.children.filter((m) => /^Bedding · (sward|rough)$/.test(m.name))

// All that is said of a tile, and the triangles of it that are drawn.
const matrix = new T.Matrix4()
function* tilesOf(mesh) {
  const parts = [mesh.instanceMatrix, mesh.instanceColor, mesh.geometry.getAttribute('dim')]
  for (let k = 0; k < mesh.count; k++)
    yield {
      key: parts.map(({ array, itemSize: n }) => array.slice(n * k, n * k + n).join()).join('|'),
      matrix: mesh.getMatrixAt(k, matrix) ?? matrix.fromArray(mesh.instanceMatrix.array, 16 * k),
    }
}
const root = new T.Vector3()

test('Near a lawn every blade that stands is drawn, once, and few that do not', () => {
  for (const at of [
    [6, 1.6, 6],
    [6.2, 1.6, 6.1],
    [0, 0.5, 13],
    [6, 6, 6],
    [-7, 1.6, 6],
    [-20, 1.6, 6],
    [6, 1.6, 6],
  ]) {
    const eye = new T.Vector3(...at)
    show(eye)
    const drawn = new Map()
    let all = 0
    for (const mesh of scene.children.filter((m) => m.visible && /sward|rough/.test(m.name)))
      for (const { key } of tilesOf(mesh)) {
        assert.ok(!drawn.has(key), 'A tile is drawn twice')
        const { index, attributes } = mesh.geometry
        const blades = new Set()
        for (let i = 0; i < index.count; i += 3)
          blades.add([0, 1, 2].map((n) => attributes.position.getX(index.getX(i + n)).toFixed(4)).join())
        drawn.set(key, blades)
        all += index.count / 3
      }
    let standingNow = 0
    for (const lawn of lawns)
      for (const { key, matrix } of tilesOf(lawn)) {
        const { index, attributes } = lawn.geometry
        for (let i = 0; i < index.count; i += 3) {
          const v = index.getX(i)
          root.fromBufferAttribute(attributes.position, v).applyMatrix4(matrix)
          const away = root.distanceTo(eye)
          if (away >= gone || attributes.normal.getY(v) >= standing(away)) continue
          standingNow++
          const id = [0, 1, 2].map((n) => attributes.position.getX(index.getX(i + n)).toFixed(4)).join()
          assert.ok(drawn.get(key)?.has(id), `A blade ${away.toFixed(2)} m from ${at} is missing`)
        }
      }
    if (at[1] === 1.6 && at[0] === 6) assert.ok(all < 3 * standingNow, `${all} for ${standingNow}`)
  }
})

test('Every set of tiles has room for as many as are ever that near', () => {
  const plots = [0, 40].map((at) => {
    const plot = new T.InstancedMesh(new T.BufferGeometry(), new T.MeshBasicMaterial(), 400)
    for (let i = 0; i < 400; i++)
      plot.setMatrixAt(
        i,
        new T.Matrix4().setPosition(at + 0.55 * (i % 20), 0, 0.55 * Math.floor(i / 20)),
      )
    plot.boundingSphere = new T.Sphere(new T.Vector3(at + 5, 0, 5), 8)
    return plot
  })
  const most = mostAt(plots)
  assert.deepEqual(
    most,
    [...most].sort((a, b) => a - b),
  )
  // Tiles nearer than 2.6 m to somebody in the middle of a plot, and all of one plot from there.
  let there = 0
  for (let i = 0; i < 400; i++)
    there += Number(Math.hypot(0.55 * (i % 20) - 5, 0.55 * Math.floor(i / 20) - 5) < 2.6)
  assert.ok(most[0] >= there && most[0] < 6 * there, `${most[0]} for ${there}`)
  assert.ok(most.at(-1) >= 400 && most.at(-1) <= 800)
})
