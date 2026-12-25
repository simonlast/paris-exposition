import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { inflateSync } from 'node:zlib'
import { FrontPack, raiseFront } from '../src/places/city/streetFront.ts'
import { aside, changed, constantine, ordinary, streets } from '../src/places/city/streetRow.ts'
import { walkable } from '../src/world/model.ts'

// Outer rings of the surveyed houses, as in tools/parisCity.py.
const file = inflateSync(readFileSync(new URL('../public/city/houses.bin', import.meta.url)))
const data = file.buffer.slice(file.byteOffset, file.byteOffset + file.length)
const [houses, , , , before, sideCount, cornerCount] = new Uint32Array(data, 0, 7)
const start = 28 + before * 6
const corners = new Int16Array(data.slice(start, start + cornerCount * 4))
const sides = new Uint16Array(
  data.slice(start + cornerCount * 4, start + cornerCount * 4 + sideCount * 2),
)
const meta = new Uint8Array(data, start + cornerCount * 4 + sideCount * 2)
const plots = []
for (let i = 0, c = 0, s = 0; i < houses; i++)
  for (let r = 0; r < meta[4 * i]; r++) {
    const count = sides[s++]
    s += count
    if (!r)
      plots.push(
        Array.from({ length: count }, (_, k) => [corners[c + 2 * k] / 10, corners[c + 2 * k + 1] / 10]),
      )
    c += 2 * count
  }
const inside = (ring, x, z) => {
  let odd = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [[ax, az], [bx, bz]] = [ring[i], ring[j]]
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) odd = !odd
  }
  return odd
}
const length = (f) => Math.hypot(f.to[0] - f.from[0], f.to[1] - f.from[1])
const invented = [
  ordinary([0, 0], [24, 0], 20, 0.3),
  ordinary([0, 0], [1.4, 1.4], 20, 0.7),
  ordinary([0, 0], [9, 0], 5, 0.1),
  aside(constantine[1], [0, 0], [23, 0]),
]

test('Every opening, balcony and dormer fits on its front', () => {
  for (const f of [...streets.flatMap((s) => s.fronts), ...invented]) {
    const long = length(f)
    for (const r of f.rows) {
      const bays = r.bays ?? f.bays
      const name = `${f.from}: row at ${r.sill} m`
      assert.equal(r.state.length, bays.length, name)
      assert.ok(r.head > r.sill && r.head < f.eaves, name)
      bays.forEach((u, i) => {
        if (r.state[i] === ' ') return
        assert.ok(
          u - r.wide / 2 > 0 && u + r.wide / 2 < long,
          `${name}, bay ${i} of ${long.toFixed(1)} m`,
        )
      })
    }
    for (const b of f.balconies ?? [])
      assert.ok(b.from >= -0.1 && b.to <= long + 0.1 && b.to > b.from, `${f.from}`)
    if (f.dormers) assert.equal(f.dormers.state.length, f.dormers.at.length)
  }
})
test('Fronts face the fair, and their shapes stay in range', () => {
  for (const { middle, box, fronts } of streets) {
    const [wall, iron] = [new FrontPack(middle), new FrontPack(middle)]
    for (const f of fronts) {
      // The left end comes first, seen from the ground where visitors stand.
      const [dx, dz] = [f.to[0] - f.from[0], f.to[1] - f.from[1]]
      // The villas far west on the Cours are seen from the walk before them.
      const [x, z] = f.from[0] < -380 ? [-422, -80] : [(box[0] + box[1]) / 2, (box[2] + box[3]) / 2]
      const [ox, oz] = [x - f.from[0], z - f.from[1]]
      assert.ok(dx * oz - dz * ox > 0, `${f.from}`)
      raiseFront(wall, iron, f)
    }
    for (const pack of [wall, iron]) {
      const { attributes, index, low, high } = pack.shape()
      const at = attributes.position[0]
      const normal = attributes.normal[0]
      for (const f of fronts)
        for (const p of [f.from, f.to])
          assert.ok(
            p.every((v, k) => Math.abs(v - middle[k]) < 320),
            `${f.from}`,
          )
      if (fronts === constantine) assert.ok(high[2] - low[2] > 20000 && high[1] < 4000)
      for (const v of index) assert.ok(v < at.length / 4)
      // Corners wind the way the normal points, or a face would be see-through.
      for (let i = 0; i < index.length; i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) =>
          Array.from(at.slice(index[i + k] * 4, index[i + k] * 4 + 3)),
        )
        const e = b.map((v, k) => v - a[k]),
          g = c.map((v, k) => v - a[k])
        const n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]]
        const l = Math.hypot(...n)
        if (l < 40) continue
        const m = normal.slice(index[i] * 4, index[i] * 4 + 3)
        assert.ok(n[0] * m[0] + n[1] * m[1] + n[2] * m[2] > 0, `face at ${a}`)
      }
    }
  }
})
test('Every house with another height in 1925 is one house of the survey', () => {
  for (const { at, to = at } of changed)
    assert.equal(
      plots.filter((p) =>
        [at, to].every((c) => p.some(([x, z]) => Math.hypot(x - c[0], z - c[1]) < 0.15)),
      ).length,
      1,
      `${at}`,
    )
})
test('Nobody can stand inside a house of the city', () => {
  for (const ring of plots) {
    const [xs, zs] = [ring.map((p) => p[0]), ring.map((p) => p[1])]
    if (Math.max(...xs) < -460 || Math.min(...xs) > 420) continue
    for (let x = Math.min(...xs) + 0.5; x < Math.max(...xs); x += 1.5)
      for (let z = Math.min(...zs) + 0.5; z < Math.max(...zs); z += 1.5)
        if (walkable(x, z) && inside(ring, x, z)) {
          // The Pavillon du quai of 1925 stood where a small lodge stands today.
          assert.ok(
            Math.hypot(x + 302, z - 111) < 9,
            `inside a house at ${x.toFixed(1)}, ${z.toFixed(1)}`,
          )
        }
  }
})
