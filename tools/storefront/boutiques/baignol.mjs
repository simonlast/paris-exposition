// Baignol & Farjon, steel pens of Boulogne-sur-Mer, plot 15. The window is the
// outline of a nib, standing on its heel in a sheet of blue-black lacquer.
import { V, bay, boutique, finish, lerp, offset, on, pose, rect, smoothed, tau } from '../shopkit.mjs'

const s = boutique(new URL('avenue.json', import.meta.url))
const { part, grid, box, tube, plate, lip, quad, room, vessel, lettering, random, curtain } = s
const { half, ground, head } = bay

const right = smoothed([[0.72, 0.78], [0.98, 0.9], [1.13, 1.25], [1.15, 1.62], [1.0, 2.1], [0.66, 2.62], [0.3, 3.08], [0.045, 3.5]], 26) // prettier-ignore
const nib = [...right, ...right.map(([x, y]) => [-x, y]).reverse()]
const front = pose(0, 0, 0.03)
plate(rect(-half, half, ground, head), [nib], 'navy', { frame: front, depth: 0.16, tile: 1.7, edge: 'gilt', edgeFinish: 'bronze', edgeTint: 1.1 }) // prettier-ignore
// The edge steps inwards like the rolled rim of a pen, then echoes outwards.
plate(offset(nib, 0.012), [offset(nib, -0.05)], 'gilt', { frame: pose(0, 0, -0.035), depth: 0.05, finish: 'bronze', tint: 1.1 }) // prettier-ignore
plate(offset(nib, -0.03), [offset(nib, -0.085)], 'steel', { frame: pose(0, 0, -0.075), depth: 0.05, finish: 'bronze', tint: 1.05 }) // prettier-ignore
lip(offset(nib, 0.03), 0.028, 0.02, 'gilt', { frame: front })
const inside = ([x, y]) => [Math.max(-1.72, Math.min(1.72, x)), Math.min(3.62, y)]
for (const [d, w] of [[0.085, 0.009], [0.125, 0.006], [0.17, 0.004]]) lip(offset(nib, d).map(inside), w, 0.002, 'gilt', { frame: front }) // prettier-ignore
// The slit runs down from the point to the breather hole.
box(pose(0, 2.66, -0.05), 0.02, 0.86, 0.045, 'gilt', 'gilt', 0.005, 'bronze', 1.1)
{
  const o = part('bronze', 'gilt', { frame: pose(0, 2.55, -0.05), tint: 1.15 })
  grid(o, 40, 10, (u, v) => {
    const a = u * tau,
      b = v * tau
    return [(0.105 + 0.02 * Math.cos(b)) * Math.cos(a), (0.105 + 0.02 * Math.cos(b)) * Math.sin(a), 0.02 * Math.sin(b)] // prettier-ignore
  })
  o.done()
}
// Names run down the sheet, a letter to a line.
{
  const o = part('bronze', 'gilt', { frame: pose(0, 0, 0.046), tint: 1.2 })
  const write = lettering(o, { waist: 0.55, thick: 0.009 })
  const set = (word, x, y0, pitch, high) =>
    [...word].forEach((c, i) => {
      const w = high * ({ I: 0.2, J: 0.6, L: 0.62, F: 0.64, B: 0.72 }[c] ?? 0.86)
      write(c, x - w / 2, y0 - i * pitch, high, () => [0, w], 0.027)
    })
  set('BAIGNOL', -1.49, 3.29, 0.372, 0.225)
  set('FARJON', 1.49, 3.29, 0.372, 0.225)
  write('ET', -0.115, 0.43, 0.15, (i) => [[0, 0.1], [0.13, 0.1]][i], 0.018) // prettier-ignore
  o.done()
}
for (const e of [-1, 1])
  for (let i = 0; i < 4; i++) box(pose(e * (0.95 - 0.09 * i), 0.4 + 0.066 * i, 0.03), 1.3 - 0.26 * i, 0.007, 0.006, 'gilt', 'gilt', 0.002, 'bronze', 1.1) // prettier-ignore

room({ wall: 'bluevelvet', floor: 'bluevelvet', ceiling: 'navy', side: 'bluevelvet' })
curtain(-1.74, 1.74, 0.7, 3.62, -1.4, 'bluevelvet', { folds: 7, deep: 0.03, tint: 0.85 })

// A steel pen: rolled heel, shoulders, a slit and a drawn point. Along +y.
function pen(o, f, long, tint = 0) {
  const n = 6,
    p = V(0, 0, 0)
  const wide = (v) => (v < 0.45 ? 0.105 : v < 0.62 ? lerp(0.105, 0.13, (v - 0.45) / 0.17) : 0.13 * (1 - (v - 0.62) / 0.38) ** 0.8) // prettier-ignore
  const rows = [0, 0.02, 0.44, 0.6, 0.78, 0.9, 1].map((v) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = lerp(-1.25, 1.25, i / n),
        w = Math.max(wide(v), 0.006)
      p.set(w * long * Math.sin(a), v * long, 0.085 * long * (Math.cos(a) - 0.3) * (1 - 0.6 * v)).applyMatrix4(f) // prettier-ignore
      return o.v(p.x, p.y, p.z, i / n + tint, v)
    }),
  )
  for (let j = 1; j < rows.length; j++)
    for (let i = 0; i < n; i++) o.f(rows[j - 1][i], rows[j - 1][i + 1], rows[j][i + 1], rows[j][i])
}
// Pens laid out as suns on velvet discs.
function sun(f, r, rings) {
  vessel(on(f, 0, 0, -0.03).multiply(pose(0, 0, 0, Math.PI / 2)), [[r + 0.05, 0], [r + 0.05, 0.022], [r + 0.03, 0.026], [0.0004, 0.026]], 'navy', { hard: true, finish: 'gloss', sides: 56 }) // prettier-ignore
  lip(Array.from({ length: 56 }, (_, i) => [(r + 0.04) * Math.cos((tau * i) / 56), (r + 0.04) * Math.sin((tau * i) / 56)]), 0.01, 0.004, 'gilt', { frame: f, finish: 'plate' }) // prettier-ignore
  rings.forEach(([from, long, n, metal, turn = 0], k) => {
    const o = part('plate', metal)
    for (let i = 0; i < n; i++) {
      const g = on(f, 0, 0, 0.002 + 0.004 * k, 0, 0, (tau * (i + turn)) / n + 0.012 * (random() - 0.5))
      pen(o, on(g, 0, from * r, 0), long * r)
    }
    o.done()
  })
  vessel(on(f, 0, 0, 0).multiply(pose(0, 0, 0, Math.PI / 2)), [[0.13 * r, 0], [0.12 * r, 0.02], [0.06 * r, 0.035], [0.0004, 0.038]], 'gilt', { finish: 'plate', sides: 28 }) // prettier-ignore
}
sun(pose(0, 2.12, -1.24, -0.04), 0.62, [[0.72, 0.28, 60, 'steel'], [0.47, 0.27, 44, 'gilt', 0.5], [0.26, 0.23, 30, 'steel'], [0.1, 0.18, 18, 'gilt']]) // prettier-ignore
sun(pose(-0.86, 1.5, -1.05, -0.06, 0.22), 0.36, [[0.66, 0.34, 40, 'gilt'], [0.36, 0.32, 26, 'steel', 0.5], [0.12, 0.26, 16, 'gilt']]) // prettier-ignore
sun(pose(0.86, 1.5, -1.05, -0.06, -0.22), 0.36, [[0.66, 0.34, 40, 'gilt'], [0.36, 0.32, 26, 'steel', 0.5], [0.12, 0.26, 16, 'gilt']]) // prettier-ignore
// Stepped table under velvet.
box(pose(0, 0.24, -0.72), 3.4, 0.46, 1.2, 'bluevelvet', 'bluevelvet', 0.02, 'goods', 0.9)
box(pose(0, 0.7, -0.9), 2.7, 0.14, 0.62, 'bluevelvet', 'bluevelvet', 0.02, 'goods', 0.95)
box(pose(0, 0.84, -1.04), 2.0, 0.15, 0.34, 'bluevelvet', 'bluevelvet', 0.02, 'goods')
// Gross boxes, some open and full of pens.
const lid = (x, y, z, turn, k, w = 0.13, h = 0.042) => {
  const f = pose(x, y, z, 0, turn)
  box(f, w, h, w * 0.8, k === 3 ? 'gilt' : ['bluevelvet', 'redcalf', 'greencloth'][k], 'paper', 0.002, 'goods', 1) // prettier-ignore
  quad(on(f, 0, h + 0.0012, (w * 0.8) / 2, -Math.PI / 2), w - 0.003, w * 0.8 - 0.003, 'box' + k)
}
const standing = (x, y, z, turn, k, w = 0.15) => {
  const f = pose(x, y, z, 0, turn).multiply(pose(0, 0, 0, -0.16))
  box(f, w, w, 0.035, ['bluevelvet', 'redcalf', 'greencloth', 'gilt'][k], 'paper', 0.002, 'goods')
  quad(on(f, 0, 0.001, 0.0185), w - 0.003, w - 0.003, 'box' + k)
}
for (const e of [-1, 1]) {
  let y = 0.84
  for (const [n, k] of [
    [5, e < 0 ? 0 : 2],
    [4, 1],
    [3, 3],
    [2, 0],
    [1, 1],
  ]) {
    // prettier-ignore
    for (let i = 0; i < n; i++) standing(e * 0.92 + (i - (n - 1) / 2) * 0.125, y, -1.0 + 0.004 * n, 0.06 * (random() - 0.5), k, 0.118) // prettier-ignore
    y += 0.117
  }
}
for (const [x, z, a, k, layers] of [
  [-1.02, -0.66, 0.4, 1, 3],
  [-0.85, -0.6, -0.2, 0, 1],
  [0.98, -0.66, -0.3, 2, 3],
  [0.8, -0.6, 0.5, 3, 2],
  [-0.62, -0.72, 0.1, 3, 2],
  [0.6, -0.72, -0.15, 1, 1],
])
  // prettier-ignore
  for (let i = 0; i < layers; i++) lid(x, 0.84 + 0.043 * i, z, a + 0.25 * (random() - 0.5), (k + (i % 2)) % 4)
// Spilled pens in shallow lacquer trays.
for (const [x, y, z, r, metal] of [
  [-0.28, 0.84, -0.7, 0.13, 'steel'],
  [0.24, 0.84, -0.68, 0.14, 'gilt'],
  [-0.62, 0.7, -0.3, 0.15, 'gilt'],
  [0.68, 0.7, -0.32, 0.16, 'steel'],
]) {
  // prettier-ignore
  vessel(pose(x, y, z), [[0.6 * r, 0], [r, 0.02], [r + 0.004, 0.022], [r - 0.004, 0.02], [0.6 * r, 0.006], [0.0004, 0.006]], 'redcalf', { hard: true, finish: 'gloss', sides: 32 }) // prettier-ignore
  const o = part('plate', metal)
  for (let i = 0; i < 46; i++) {
    const a = random() * tau,
      d = r * 0.72 * Math.sqrt(random())
    pen(o, pose(x + d * Math.cos(a), y + 0.012 + 0.03 * (1 - d / r) * random(), z + d * Math.sin(a), -Math.PI / 2 + 0.5 * (random() - 0.5), 0, random() * tau), 0.044) // prettier-ignore
  }
  o.done()
}
// Penholders fan out of glass jars.
const holder = (from, to, region, r = 0.0042) => {
  const a = V(...from),
    b = V(...to)
  tube([a, a.clone().lerp(b, 0.5), b], r, region, { finish: 'gloss' })
  const f = pose(0, 0, 0)
  const d = b.clone().sub(a).normalize()
  f.makeBasis(V(0, 0, 1).cross(d).normalize(), d, V(0, 0, 1).cross(d).normalize().cross(d)).setPosition(b) // prettier-ignore
  const o = part('plate', 'steel')
  pen(o, f, 0.045)
  o.done()
}
for (const [x, y, z, n] of [
  [-0.36, 0.99, -0.98, 16],
  [0.36, 0.99, -0.98, 16],
  [0, 0.7, -0.34, 20],
]) {
  // prettier-ignore
  vessel(pose(x, y, z), [[0.05, 0], [0.056, 0.01], [0.05, 0.1], [0.062, 0.13], [0.058, 0.13], [0.046, 0.1], [0.05, 0.014], [0.0004, 0.012]], 'silver', { finish: 'plate', sides: 24 }) // prettier-ignore
  for (let i = 0; i < n; i++) {
    const a = (tau * i) / n + 0.3 * random(),
      q = 0.35 + 0.65 * random()
    holder([x + 0.02 * Math.cos(a), y + 0.02, z + 0.02 * Math.sin(a)], [x + 0.13 * q * Math.cos(a), y + 0.27 - 0.05 * q, z + 0.09 * q * Math.sin(a)], ['redcalf', 'black', 'gilt', 'greencloth', 'tan'][i % 5]) // prettier-ignore
  }
}
// The shop's giant pen leans across the velvet.
{
  const f = pose(1.36, 0.74, -0.42, 0, 0.12, 1.36)
  vessel(f, [[0.0004, 0], [0.02, 0.004], [0.034, 0.12], [0.038, 0.5], [0.032, 0.86], [0.036, 0.9]], 'redcalf', { finish: 'gloss', sides: 28 }) // prettier-ignore
  vessel(f, [[0.037, 0.89], [0.04, 0.9], [0.04, 0.96], [0.034, 0.97]], 'gilt', { hard: true, finish: 'plate', sides: 28 }) // prettier-ignore
  const o = part('plate', 'steel')
  pen(o, on(f, 0, 0.94, -0.01, 0, -Math.PI / 2), 0.3)
  o.done()
}
finish(s, 'baignol', ['stone', 'bronze', 'plate', 'goods', 'gloss', 'cloth'])
