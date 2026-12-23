// What every garment of real cloth is cut and finished with. drape.mjs lets it fall.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { V } from './cloth.mjs'
import { fall, flatten, openness, sampled, skin, solid, tangles } from './drape.mjs'
import { dress } from './thin.mjs'

export const tau = 2 * Math.PI
export const mix = (a, b, t) => a + (b - a) * t
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
export const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
export const at = (r, a, h, k) => [r * Math.sin(a), h, k * r * Math.cos(a)]
export const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
export function table(t, s, w) {
  const [m, k] = [t.length - 1, t[0].length - 1]
  const [a, b] = [Math.min(m - 1, Math.floor(s * m)), Math.min(k - 1, Math.floor(w * k))]
  const [u, v] = [s * m - a, w * k - b]
  return t[0][0].map((_, c) => mix(mix(t[a][b][c], t[a][b + 1][c], v), mix(t[a + 1][b][c], t[a + 1][b + 1][c], v), u)) // prettier-ignore
}
// A sheet from its shape in space, and how much wider it is cut than that.
export function cut(shape, [m, k], full, log) {
  const net = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: k + 1 }, (_, j) => shape(j / k, i / m))) // prettier-ignore
  const run = net.map((row, i) => {
    const sum = [0]
    for (let j = 1; j <= k; j++) sum.push(sum[j - 1] + far(row[j], row[j - 1]) * full(i / m))
    return sum
  })
  const down = net.map((row) => row.map(() => 0))
  for (let j = 0; j <= k; j++)
    for (let i = 1; i <= m; i++) down[i][j] = down[i - 1][j] + far(net[i][j], net[i - 1][j])
  const flat = flatten(net, run, down, log)
  const across = Math.max(...run.map((r) => r[k])),
    long = Math.max(...down[m])
  return { net, flat, across, long }
}
export const count = (l, cell) => 2 * Math.round(l / cell / 2)

// The mesh to draw, with u and v from 0 to 1 for each corner, and its edges as lines of
// points for hems, seams and piping.
export function finish(state, faces, move) {
  const g = state.grids[0]
  move?.(state.P)
  const fine = skin(state)
  fine.flat = fine.flat.map(({ id }, k) => ({
    id,
    at: [(k % (g.nx + 1)) / g.nx, Math.floor(k / (g.nx + 1)) / g.ny],
  }))
  const line = (n, f) =>
    Array.from({ length: n + 1 }, (_, i) => V(...fine.P.slice(3 * f(i), 3 * f(i) + 3)))
  const edges = {
    start: line(g.ny, (j) => g.ids[g.at(0, j)]),
    end: line(g.ny, (j) => g.ids[g.at(g.nx, j)]),
    middle: line(g.ny, (j) => g.ids[g.at(g.nx / 2, j)]),
    neck: line(g.nx, (i) => g.ids[g.at(i, 0)]),
    hem: line(g.nx, (i) => g.ids[g.at(i, g.ny)]),
  }
  return { ...dress(fine, faces, (x, _y, z) => [x, 0, z]), fine, edges }
}

const kept = new URL('../../.test/cloth/', import.meta.url)
const solver = readFileSync(new URL('./drape.mjs', import.meta.url), 'utf8')

// Takes the place of `drape` in cloth.mjs for a garment that is already described that way:
// `at` is where the cloth starts, `rest` the length of its threads and `pins` the points
// that are held. It falls as real cloth and comes back on the same grid, so that hems,
// facings and turned edges can go on as before. body is the distance to everything
// beneath it, cell the width of a thread in the first pass, and loose shifts the start.
export function hung({
  nx,
  ny,
  closed = false,
  at: start,
  rest,
  pins,
  body,
  stuff,
  cell = 0.036,
  stages,
  loose,
  seed = 1,
  log,
}) {
  // prettier-ignore
  const w = closed ? nx : nx + 1
  const id = (i, j) => j * w + (closed ? (i + nx) % nx : i)
  const net = Array.from({ length: ny + 1 }, (_, j) =>
    Array.from({ length: nx + 1 }, (_, i) => start(i / nx, j / ny, i, j).toArray()),
  )
  const run = net.map((_, j) => {
    const sum = [0]
    for (let i = 1; i <= nx; i++) sum.push(sum[i - 1] + rest(id(0, j), id(1, j), w))
    return sum
  })
  const down = net.map((_, j) =>
    net[0].map((_, i) => (j ? j * rest(id(Math.min(i, w - 1), 0), id(Math.min(i, w - 1), 1), w) : 0)),
  )
  // A fall takes up to a minute, so it is kept in .test/cloth until the cut, what lies
  // beneath it or the way of falling changes.
  const probe = net.flat().filter((_, i) => i % 7 === 0).map((p) => +body(p[0] * 0.98, p[1], p[2]).toFixed(5)) // prettier-ignore
  const key = createHash('sha1').update(JSON.stringify([net, run, down, pins, probe, stuff, cell, stages, seed, loose?.toString(), solver])) // prettier-ignore
  const name = new URL(key.digest('hex') + '.json', kept)
  if (existsSync(name)) {
    const { p, light } = JSON.parse(readFileSync(name))
    return { nx, ny, w, closed, id, p: p.map((q) => V(...q)), light }
  }
  const flat = flatten(net, run, down, log)
  const held = new Map(pins.map(([i, j, to]) => [`${i} ${j}`, to?.toArray() ?? net[j][i]]))
  const [wide, long] = [Math.max(...run.map((r) => r[nx])), Math.max(...down[ny])]
  const box = (f, by) => [0, 1, 2].map((c) => f(...net.flat().map((p) => p[c])) + by)
  const near = sampled(body, box(Math.min, -0.3), box(Math.max, 0.3), 0.012)
  const state = fall(
    {
      stuff,
      panels: [
        {
          nx: count(wide, cell),
          ny: count(long, cell),
          cut: (u, v) => table(flat, v, u),
          start: (u, v) => {
            const p = table(net, v, u)
            return loose ? loose(p, u, v) : p
          },
        },
      ],
      seams: closed
        ? [
            [
              [0, 'left'],
              [0, 'right'],
            ],
          ]
        : [],
    },
    {
      solids: [solid(near)],
      // The whole upper edge is held if its points are, and any other pin near a thread.
      hold: (_k, u, v) => {
        if (v === 0 && held.has('0 0')) return table(net, 0, u)
        const [i, j] = [Math.round(u * nx), Math.round(v * ny)]
        const on = held.get(`${i} ${j}`)
        return on && j ? on : null
      },
      stages: stages ?? [
        { seconds: 1.5, sub: 16 },
        { seconds: 0.7, sub: 22 },
      ],
      seed: 11 + seed,
      log,
    },
  )
  const fine = skin(state)
  const shade = openness(fine),
    g = state.grids[0]
  const read = (values, size) => {
    const rows = Array.from({ length: g.ny + 1 }, (_, j) =>
      Array.from({ length: g.nx + 1 }, (_, i) => {
        const k = g.ids[g.at(i, j)]
        return Array.from({ length: size }, (_, q) => values[size * k + q])
      }),
    )
    const out = []
    for (let j = 0; j <= ny; j++) for (let i = 0; i < w; i++) out.push(table(rows, j / ny, i / nx))
    return out
  }
  if (log) console.log(tangles(fine).length, 'points caught')
  const p = read(state.P, 3),
    light = read(shade, 1).map(([l]) => l)
  mkdirSync(kept, { recursive: true })
  writeFileSync(name, JSON.stringify({ p, light }))
  return { nx, ny, w, closed, id, p: p.map((q) => V(...q)), light }
}

// Turns a tube of cloth so that its outside is the side that emit() lights: the rows run
// the other way round if its faces look inwards.
export function turned(sim) {
  const { p, w, ny, id } = sim,
    j = Math.floor(ny / 2)
  const c = V(0, 0, 0)
  for (let i = 0; i < w; i++) c.addScaledVector(p[id(i, j)], 1 / w)
  let out = 0
  for (let i = 0; i < w; i++) {
    const down = p[id(i, j + 1)].clone().sub(p[id(i, j)])
    out += down.cross(p[id(i + 1, j)].clone().sub(p[id(i, j)])).dot(p[id(i, j)].clone().sub(c))
  }
  if (out > 0) return sim
  const back = (a) => a.map((_, k) => a[k - (k % w) + ((w - (k % w)) % w)])
  return { ...sim, p: back(p), light: back(sim.light) }
}
