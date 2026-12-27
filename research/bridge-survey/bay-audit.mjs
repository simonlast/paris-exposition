import assert from 'node:assert/strict'
import * as T from 'three'
import { pairedShop } from '../../src/places/bridge/shops/westShops.ts'
import { workshop } from '../../src/places/bridge/shops/boutiques.ts'
import { deck, galleryAt } from '../../src/world/model.ts'
import { lens as camera } from '../../tests/galleryRoof.mjs'
const cube = new T.BoxGeometry(),
  plane = new T.PlaneGeometry()
const glass = new T.MeshStandardMaterial({ transparent: true })
const bronze = new T.MeshStandardMaterial()
const stone = new T.MeshStandardMaterial()
const secondaryGlass = glass.clone()
const rearGlass = glass.clone()
const m = {
  glass: { siegel: { material: rearGlass }, becker: { material: glass } },
  secondaryGlass,
  ceramic: stone,
  stone,
  bronze,
  opal: stone,
  stucco: stone,
  valance: stone,
}
// Rebuild the two WS displays in the same local frames as westShops.test.mjs.
// Keep only the upper centres of their four tall bronze jambs.
function jambs() {
  const points = []
  const { piers } = galleryAt(1, -8.5)
  const width = (piers[1] - piers[0]) / 2
  for (const i of [0, 1]) {
    const z = piers[0] + width * (i + 0.5)
    const row = new T.Matrix4()
      .makeRotationY(Math.PI / 2)
      .setPosition(-8.5, deck(0, z), z)
      .scale(new T.Vector3(width / 5.75, 1, 1))
    const put = (g, mat, c, x, y, v, w, h, d, rx = 0, rz = 0, ry = 0) => {
      if (mat !== bronze || Math.abs(h - 3.448) >= 0.001) return
      const top = new T.Vector3(0, h / 2, 0)
        .applyEuler(new T.Euler(rx, ry, rz))
        .add(new T.Vector3(x, y, v))
        .applyMatrix4(row)
      points.push(top)
    }
    pairedShop(put, m, glass, cube, plane, 1, i, workshop(put, m).text)
  }
  assert.equal(points.length, 4, 'Check whether the WS jamb specification has changed')
  return points
}

const side = camera('A47154')
const posts = jambs()
const observed = [1013, 1194, 1218, 1431] // left to right, native 2560 px plate
for (const dz of [0, -0.93]) {
  const c = side.clone()
  c.position.z += dz
  c.updateMatrixWorld()
  const pixels = posts.map((post) => 1280 * (1 + post.clone().project(c).x)).sort((a, b) => a - b)
  console.log(
    'A47154 Z shift, pixels, residual',
    dz,
    pixels,
    pixels.map((v, i) => v - observed[i]),
  )
}

for (const x of [1, -1])
  for (const s of [-1, 1]) {
    const { piers: p, edges } = galleryAt(s, x)
    console.log(
      (x < 0 ? 'W' : 'E') + (s < 0 ? 'N' : 'S'),
      p.slice(0, 4).map((t) => s * t),
      edges.map((t) => s * t),
      'pitch',
      p.slice(1, 4).map((e, i) => (e - p[i]) / 2),
    )
  }
