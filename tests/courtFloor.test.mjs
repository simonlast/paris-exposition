import { test } from 'node:test'
import assert from 'node:assert/strict'
import { courtBorder } from '../src/places/south/courtPaving.ts'
import { pool } from '../src/places/south/court.ts'
import { yard } from '../src/places/south/courtSites.ts'

const corners = (g) => {
  const p = g.getAttribute('position'),
    at = (i) => [p.getX(i), p.getY(i), p.getZ(i)],
    n = g.index?.count ?? p.count
  return Array.from({ length: n / 3 }, (_, t) =>
    [0, 1, 2].map((k) => at(g.index ? g.index.getX(3 * t + k) : 3 * t + k)),
  )
}

test('Court · the strip round the hedges is paved right up to the steps, corners included', () => {
  const flat = corners(courtBorder()).filter((t) => t.every(([, y]) => y > 0.001))
  const covered = (x, z) =>
    flat.some((t) => {
      const side = t.map(([ax, , az], i) => {
        const [bx, , bz] = t[(i + 1) % 3]
        return (bx - ax) * (z - az) - (bz - az) * (x - ax)
      })
      return side.every((s) => s >= 0) || side.every((s) => s <= 0)
    })
  const step = yard.steps[0]
  let bare = 0
  for (let i = 0; i < 40; i++) {
    const along = -step + 0.02 + (i / 39) * (2 * step - 0.04)
    for (const out of [9.3, 9.8, 10.3, step - 0.02]) {
      // The same spot, seen from each of the four sides.
      const turned = [
        [along, out],
        [out, -along],
        [-along, -out],
        [-out, along],
      ]
      if (!turned.some(([x, z]) => covered(x, z))) bare++
    }
  }
  assert.equal(bare, 0)
})

test('Court · one cannot look through the inner walls of the corner basins', () => {
  const walls = corners(pool()).map(([a, b, c]) => {
    const u = b.map((v, i) => v - a[i]),
      w = c.map((v, i) => v - a[i])
    return {
      x: (a[0] + b[0] + c[0]) / 3,
      z: (a[2] + b[2] + c[2]) / 3,
      out: [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]],
    }
  })
  for (const [name, x, z, reach] of [
    ['under the bowl', 0, 0, 0.86],
    ['one arm', -1.95, -0.3, 0.6],
    ['the other arm', -0.3, -1.95, 0.6],
  ]) {
    const round = walls.filter((w) => Math.hypot(w.x - x, w.z - z) < reach && Math.abs(w.out[1]) < 1e-6)
    assert(round.length >= 8, name)
    for (const w of round) assert(w.out[0] * (x - w.x) + w.out[2] * (z - w.z) > 0, name)
  }
})
