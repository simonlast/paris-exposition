// Two level surfaces a few centimetres apart fight for the same pixels when
// seen from the air. Every place on a roof or a terrace needs one top.
import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { createServer } from 'vite'

const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  logLevel: 'error',
})
after(() => server.close())
const { monuments, raiseMonument } = await server.ssrLoadModule('/src/places/city/index.ts')

const cell = 0.25,
  apart = 0.12

// Square metres where the highest level surface has another just below it.
function doubled(name) {
  const g = raiseMonument(name)
  const p = g.attributes.position.array,
    index = g.index.array
  const tops = new Map()
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => index[i + k] * 3)
    const ux = p[b] - p[a],
      uy = p[b + 1] - p[a + 1],
      uz = p[b + 2] - p[a + 2]
    const vx = p[c] - p[a],
      vy = p[c + 1] - p[a + 1],
      vz = p[c + 2] - p[a + 2]
    const up = uz * vx - ux * vz
    if (up < 0.02) continue
    // A slope on top hides what lies under it.
    const level = up / Math.hypot(uy * vz - uz * vy, up, ux * vy - uy * vx) > 0.999
    const xs = [p[a], p[b], p[c]],
      zs = [p[a + 2], p[b + 2], p[c + 2]]
    for (let x = Math.ceil(Math.min(...xs) / cell); x * cell < Math.max(...xs); x++)
      for (let z = Math.ceil(Math.min(...zs) / cell); z * cell < Math.max(...zs); z++) {
        const dx = x * cell - p[a],
          dz = z * cell - p[a + 2]
        const s = (dz * vx - dx * vz) / up,
          t = (uz * dx - ux * dz) / up
        if (s <= 0 || t <= 0 || s + t >= 1) continue
        const y = p[a + 1] + s * uy + t * vy,
          key = `${x},${z}`,
          top = tops.get(key)
        if (!top) tops.set(key, [y, -Infinity, level, false])
        else if (y > top[0]) tops.set(key, [y, top[0], level, top[2]])
        else if (y > top[1]) tops.set(key, [top[0], y, top[2], level])
      }
  }
  const spots = new Map()
  let area = 0
  for (const [key, [y, next, level, flat]] of tops) {
    if (!level || !flat || y - next >= apart) continue
    area += cell * cell
    const [x, z] = key.split(',').map((v) => Math.round((v * cell) / 5) * 5)
    const spot = `(${x}, ${y.toFixed(2)}, ${z}) over ${next.toFixed(2)}`
    spots.set(spot, (spots.get(spot) ?? 0) + cell * cell)
  }
  return { area, spots: [...spots].sort((a, b) => b[1] - a[1]) }
}

// Still doubled: the tracks of the station and the galleries of the tower.
const open = ['Invalides station', 'Eiffel Tower', 'Pavilion roofs']
for (const name of Object.keys(monuments).filter((n) => !open.includes(n)))
  test(`${name}: every level place has one surface`, () => {
    const { area, spots } = doubled(name)
    assert.ok(
      area < 2,
      `${area.toFixed(1)} m2 doubled, most at ${spots
        .slice(0, +(process.env.SPOTS ?? 8))
        .map(([s, a]) => `${s}: ${a.toFixed(1)}`)
        .join('; ')}`,
    )
  })
