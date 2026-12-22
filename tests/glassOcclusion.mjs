// Run after node tests/glassMotion.mjs, from the same checkout.
// node tests/glassOcclusion.mjs [frames directory] [--outliers]
// Use the original broad rectangles. Partition by geometry alone before
// reading image differences. No colour, error or previous mask drives this.
import { readFileSync } from 'node:fs'
import { PNG } from 'pngjs'
import assert from 'node:assert/strict'
import * as T from 'three'
import { MeshBVH, acceleratedRaycast } from 'three-mesh-bvh'
import { workshop, acropoleZ } from '../src/boutiques.ts'
import { pairedShop } from '../src/westShops.ts'
import { deck, galleryAt, groundHeight, rad } from '../src/model.ts'

const clear = new T.MeshStandardMaterial({ transparent: true })
const materials = {
  opal: new T.MeshStandardMaterial(),
  glass: { dumas: { material: clear }, acropole: { material: clear }, becker: { material: clear } },
}
function indexed(o) {
  o.geometry.boundsTree ??= new MeshBVH(o.geometry, { indirect: true })
  o.raycast = acceleratedRaycast
  return o
}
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

// Trace a sample strip outside the patch too. At Acropole the wire and
// frame in front of the door matter, and behind it adjacent objects can
// exchange coverage. Becker's multicolour mantle is a *single* mesh.
function classify(shop, camera, x, y, w, h, radius) {
  const width = w + 2 * radius,
    height = h + 2 * radius
  const uv = (i, j) => new T.Vector2((i + x - radius + 0.5) / 720 - 1, 1 - (j + y - radius + 0.5) / 450)
  const clip = new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  const box = new T.Box3().setFromPoints([
    new T.Vector3(...uv(-1, -1), -1),
    new T.Vector3(...uv(width, height), 1),
  ])
  const near = shop.filter((o) => new T.Box3().setFromObject(o).applyMatrix4(clip).intersectsBox(box))
  const hits = []
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      ray.setFromCamera(uv(i, j), camera)
      const [front, back] = ray.intersectObjects(near)
      hits.push(front?.object.material === clear ? back?.object : null)
    }
  return (x, y) => {
    const centre = hits[(y + radius) * width + x + radius]
    let edge = !centre || centre.geometry.name === 'A47154 mantle'
    for (let j = y; j <= y + 2 * radius; j++)
      for (let i = x; i <= x + 2 * radius; i++) {
        const other = hits[j * width + i]
        if (other === null) return 'front'
        if (other !== centre) edge = true
      }
    return edge ? 'back' : 'clear'
  }
}

const dir = process.argv.slice(2).find((arg) => !arg.startsWith('--')) ?? '.test/engine/glass-current'
const rows = []
const f = 450 / Math.tan(27.5 * rad)
function rotated(frame, x, y, s) {
  const u = x + 0.5 - 720,
    v = y + 0.5 - 450,
    c = Math.cos(0.01 * rad),
    d = s * Math.sin(0.01 * rad)
  const k = f / (f * c + u * d),
    X = (u * c - f * d) * k + 719.5,
    Y = v * k + 449.5
  const ix = Math.floor(X),
    iy = Math.floor(Y),
    dx = X - ix,
    dy = Y - iy
  const row = (j) => frame(ix, j) * (1 - dx) + frame(ix + 1, j) * dx
  return row(iy) * (1 - dy) + row(iy + 1) * dy
}

for (const [name, side, x, z, boxes] of [
  [
    'acropole',
    1,
    5.68,
    acropoleZ,
    [
      ['left', 461, 493, 104, 190, 2],
      ['right', 885, 493, 100, 190, 2],
    ],
  ],
  ['becker', -1, -5.35, 16.2, [['fold', 656, 511, 185, 146, 1]]],
]) {
  const shop = scene(side)
  const c = new T.PerspectiveCamera(55, 1440 / 900, 0.12, 2500)
  c.position.set(x, groundHeight(x, z) + 1.72, z)
  c.rotation.set(0, (-side * Math.PI) / 2, 0, 'YXZ')
  c.updateMatrixWorld()
  const [base, left, right, before, after] = ['', '-left', '-right', '-before', '-after'].map(
    (suffix) => {
      const { width, height, data } = PNG.sync.read(readFileSync(dir + '/' + name + suffix + '.png'))
      assert.deepEqual([width, height], [1440, 900])
      return (x, y) => data[(y * width + x) * 4 + 1]
    },
  )
  for (const [patch, x0, y0, w, h, pad] of boxes) {
    const region = classify(shop, c, x0, y0, w, h, pad)
    for (const step of ['yaw', 'strafe']) {
      const over = { front: 0, back: 0, clear: 0 }
      let n = 0,
        peak = 0,
        sum = 0
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const x = x0 + i,
            y = y0 + j,
            group = region(i, j)
          const pair =
            step === 'yaw'
              ? rotated(left, x, y, -1) + rotated(right, x, y, 1)
              : before(x, y) + after(x, y)
          const residual = Math.abs(base(x, y) - pair * 0.5)
          if (residual > 10) {
            over[group]++
            if (process.argv.includes('--outliers')) console.log(patch, step, x, y, group, residual)
          }
          if (group === 'clear') {
            n++
            sum += residual
            peak = Math.max(peak, residual)
          }
        }
      rows.push({
        patch,
        step,
        pixels: w * h,
        clearPixels: n,
        allOver10: over.front + over.back + over.clear,
        ...over,
        clearMean: +(sum / n).toFixed(4),
        clearPeak: +peak.toFixed(2),
        clearPct: +((100 * over.clear) / n).toFixed(4),
      })
    }
  }
}
console.table(rows)
for (const r of rows) {
  assert.ok(r.clearPixels > r.pixels / 2, r.patch + ' insufficient clear glass')
  assert.ok(r.clearMean > 0 && r.clear / r.clearPixels < 0.002, r.patch + ' clear ' + r.step)
}
