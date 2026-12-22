// Duranton Fils, plot 10. Three octagons step back into oxblood lacquer, like a
// jewel case with its lid off. The leather goods are assumed.
import { V, bay, boutique, finish, lerp, octagon, on, pose, rect, spaced, tau } from '../shopkit.mjs'

const s = boutique(new URL('avenue.json', import.meta.url))
const { part, grid, box, tube, plate, lip, quad, room, vessel, lettering, random, curtain, book } = s
const { half, ground, head } = bay

const cy = 1.9
const steps = [
  [3.3, 2.72, 0.62, 0.03, 0.14, 1.0],
  [2.96, 2.4, 0.56, -0.09, 0.13, 0.86],
  [2.62, 2.08, 0.5, -0.2, 0.09, 0.74],
]
steps.forEach(([w, h, c, z, depth, tint], i) => {
  const hole = octagon(0, cy, w, h, c)
  const outer = i ? octagon(0, cy, steps[i - 1][0] + 0.02, steps[i - 1][1] + 0.02, steps[i - 1][2]) : rect(-half, half, ground, head) // prettier-ignore
  plate(outer, [hole], 'oxblood', { frame: pose(0, 0, z), depth, tile: 1.5, tint, bevel: 0.01 })
  lip(octagon(0, cy, w + 0.05, h + 0.05, c + 0.012), 0.022, 0.012, 'brass', { frame: pose(0, 0, z), tint: 1.15 }) // prettier-ignore
})
// A low black plinth with three brass threads.
box(pose(0, ground, 0.03), 2 * half, 0.21, 0.06, 'black', 'black', 0.008, 'stone')
for (const y of [0.29, 0.32, 0.35]) box(pose(0, y, 0.061), 2 * half - 0.02, 0.008, 0.008, 'brass', 'brass', 0.002, 'bronze', 1.1) // prettier-ignore
{
  const o = part('bronze', 'brass', { frame: pose(0, 0, 0.046), tint: 1.2 })
  const write = lettering(o, { waist: 0.36, thick: 0.01 })
  const high = 0.155
  const { slots, total } = spaced('DURANTON FILS', high, { wide: 1.45, gap: 0.42 })
  write('DURANTON FILS', -total / 2, 3.4, high, slots, 0.026)
  o.done()
}
// Brass fans fill the four corners of the sheet.
for (const [ex, ey] of [
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
]) {
  if (ey > 0) continue
  for (let i = 0; i < 6; i++) {
    const a = (i + 0.5) * (Math.PI / 12),
      r = 0.13 + 0.055 * (i % 2)
    const f = pose(ex * (half - 0.05), cy + ey * 1.4, 0.034, 0, 0, ex > 0 ? Math.PI / 2 - a : a - Math.PI / 2) // prettier-ignore
    box(on(f, 0, 0.05, 0), 0.009, r, 0.007, 'brass', 'brass', 0.002, 'bronze', 1.1)
  }
}

room({ wall: 'suede', floor: 'suede', ceiling: 'oxblood', side: 'suede', tile: 0.6, front: -0.3 })
curtain(-1.7, 1.7, 0.6, 3.6, -1.36, 'suede', { folds: 3.2, deep: 0.05, tint: 0.95, tile: 0.6 })
// Octagonal drums of lacquer carry the pieces at five heights.
const drum = (x, z, r, y0, y1, region) => {
  vessel(pose(x, y0, z, 0, tau / 16), [[r, 0], [r, y1 - y0 - 0.012], [r - 0.012, y1 - y0], [0.0004, y1 - y0]], region, { hard: true, sides: 8, finish: 'gloss', tall: 0.4 }) // prettier-ignore
  const ring = Array.from({ length: 8 }, (_, i) => [(r + 0.002) * Math.cos((tau * (i + 0.5)) / 8), (r + 0.002) * Math.sin((tau * (i + 0.5)) / 8)]) // prettier-ignore
  lip(ring, 0.012, 0.004, 'brass', { frame: pose(x, y1 - 0.045, z, -Math.PI / 2), finish: 'plate' })
}
box(pose(0, 0.24, -0.88), 3.4, 0.62, 1.1, 'suede', 'suede', 0.02, 'goods', 0.92)
drum(0, -0.95, 0.42, 0.86, 1.32, 'oxblood')
drum(0.8, -0.9, 0.28, 0.86, 1.2, 'black')
drum(-1.12, -1.18, 0.2, 0.86, 1.62, 'oxblood')
drum(1.14, -1.18, 0.2, 0.86, 1.68, 'oxblood')

// A handbag: a pillowed body, a flap with a cut edge, a clasp and a strap.
function bag(f, w, h, d, skin, { flap = 0.55, strap = 0.8, metal = 'gilt', slack = 0 } = {}) {
  const o = part('goods', skin, { frame: f })
  const n = 28
  grid(o, n, 14, (u, v) => {
    const a = u * tau,
      c = Math.cos(a),
      q = Math.sin(a)
    const swell = Math.sin(Math.PI * Math.min(1, 0.12 + v * 0.86)) ** 0.5
    const r = 1 / (Math.abs(c) ** 5 + Math.abs(q) ** 5) ** 0.2
    return [(w / 2) * r * c * lerp(1, 0.94, v), v * h - slack * v * Math.cos(a) ** 2 * 0.02, (d / 2) * r * q * (0.25 + 0.85 * swell)] // prettier-ignore
  }, (u, v) => [u * 2, v]) // prettier-ignore
  o.done()
  // prettier-ignore
  const lid = part('goods', skin, { frame: f, tint: 1.08 })
  grid(lid, 22, 12, (u, v) => {
    const x = (u - 0.5) * 2,
      cut = 1 - 0.55 * Math.abs(x) ** 2.4
    const along = v * (d * 0.5 + flap * h * cut)
    const over = Math.min(1, along / (d * 0.5))
    const down = Math.max(0, along - d * 0.5)
    const y = h * 1.005 + 0.004 - down + 0.006 * Math.sin(over * Math.PI)
    return [(w / 2) * 1.005 * x * lerp(0.95, 1, Math.min(1, down / h)), y, lerp(-d * 0.18, d * 0.2, over) + d * 0.36 * Math.sin(Math.min(1, down / (0.6 * h)) * Math.PI * 0.5)] // prettier-ignore
  }, (u, v) => [u, v * 0.7]) // prettier-ignore
  lid.done()
  vessel(on(f, 0, h * (1 - flap) + 0.012, d * 0.57).multiply(pose(0, 0, 0, Math.PI / 2)), [[0.017, 0], [0.016, 0.006], [0.008, 0.012], [0.0004, 0.013]], metal, { finish: 'plate', sides: 8, hard: true }) // prettier-ignore
  if (strap) {
    const k = strap * h
    const at = (x, y, z) => V(x, y, z).applyMatrix4(f)
    tube([at(-w * 0.36, h, 0), at(-w * 0.34, h + 0.6 * k, 0.004), at(-w * 0.16, h + k, 0.01), at(w * 0.16, h + k, 0.01), at(w * 0.34, h + 0.6 * k, 0.004), at(w * 0.36, h, 0)], 0.0055, skin, { finish: 'goods' }) // prettier-ignore
    for (const e of [-1, 1]) vessel(on(f, e * w * 0.36, h - 0.008, 0), [[0.009, 0], [0.011, 0.012], [0.006, 0.022]], metal, { finish: 'plate', sides: 12 }) // prettier-ignore
  }
}
bag(pose(0, 1.32, -0.9, 0, -0.12), 0.42, 0.28, 0.13, 'redcalf', { strap: 0.7 })
bag(pose(-0.74, 1.275, -0.86, 0, 0.3), 0.3, 0.21, 0.1, 'olive', { strap: 0.9 })
bag(pose(1.14, 1.68, -1.16, 0, -0.35), 0.29, 0.23, 0.09, 'ink', { strap: 0.8, metal: 'silver' })
bag(pose(-1.12, 1.62, -1.16, 0, 0.35), 0.31, 0.22, 0.09, 'tan', { strap: 0.75 })
bag(pose(0.34, 0.86, -0.46, 0, 0.35), 0.3, 0.19, 0.08, 'calf', { strap: 0, flap: 0.8 })

// Two suitcases, with stitched corners, straps and brass locks.
for (const [y, w, h, d, skin, a] of [
  [0.86, 0.56, 0.17, 0.36, 'calf', 0.12],
  [1.032, 0.46, 0.145, 0.31, 'tan', -0.1],
  [1.178, 0.36, 0.095, 0.25, 'redcalf', 0.2],
]) {
  const f = pose(-0.76, y, -0.88, 0, a),
    dark = skin === 'calf' ? 'ink' : 'calf'
  box(f, w, h * 0.6, d, skin, skin, 0.012, 'goods')
  box(on(f, 0, h * 0.6, 0), w, h * 0.4, d, skin, skin, 0.012, 'goods', 1.05)
  box(on(f, 0, h * 0.585, 0), w + 0.002, 0.006, d + 0.002, dark, dark, 0.001, 'goods', 0.7)
  for (const e of [-1, 1]) {
    box(on(f, e * (w / 2 - 0.02), 0, 0), 0.044, h + 0.002, d + 0.005, dark, dark, 0.01, 'goods')
    box(on(f, e * w * 0.27, 0, 0), 0.02, h + 0.003, d + 0.008, dark, dark, 0.003, 'goods', 1.1)
    box(
      on(f, e * w * 0.27, h * 0.45, d / 2 + 0.005),
      0.032,
      0.026,
      0.005,
      'gilt',
      'gilt',
      0.002,
      'plate',
    )
    box(on(f, e * w * 0.14, h * 0.5, d / 2), 0.026, 0.034, 0.007, 'gilt', 'gilt', 0.002, 'plate')
  }
  tube([[-0.05, 0], [-0.045, 0.022], [0.045, 0.022], [0.05, 0]].map(([x, z]) => V(x, h * 0.46 - z * 0.6, d / 2 + z).applyMatrix4(f)), 0.0075, dark, { finish: 'goods' }) // prettier-ignore
}
// A dressing case stands open, its silver tops in fitted wells.
{
  const f = pose(0.8, 1.2, -0.88, 0, -0.2),
    w = 0.42,
    d = 0.27
  box(f, w, 0.1, d, 'calf', 'bluevelvet', 0.006, 'goods')
  const up = on(f, 0, 0.1, -d / 2).multiply(pose(0, 0, 0, -0.2))
  box(up, w, d, 0.035, 'calf', 'calf', 0.005, 'goods')
  quad(on(up, 0, 0.014, 0.0182), w - 0.03, d - 0.028, 'bluevelvet', { tint: 1.1 })
  quad(on(up, -0.08, 0.045, 0.02), 0.16, 0.18, 'silver', { finish: 'plate' })
  for (const [x, z, r, h] of [[-0.155, -0.07, 0.026, 0.05], [-0.09, -0.07, 0.022, 0.06], [-0.03, -0.075, 0.026, 0.045], [-0.155, 0.01, 0.022, 0.03], [-0.1, 0.015, 0.028, 0.025], [0.05, -0.07, 0.03, 0.03]]) // prettier-ignore
    vessel(on(f, x, 0.094, z), [[r, 0], [r, h * 0.8], [r * 0.85, h], [0.0004, h * 1.04]], 'silver', { finish: 'plate', sides: 8, hard: true }) // prettier-ignore
  for (const [x, z, l] of [[0.13, -0.04, 0.15], [0.05, 0.05, 0.13], [-0.09, 0.085, 0.16]]) // prettier-ignore
    vessel(on(f, x, 0.106, z, 0, 0.1).multiply(pose(0, 0, 0, 0, 0, Math.PI / 2)), [[0.0004, -l / 2], [0.012, -l / 2 + 0.01], [0.016, 0], [0.012, l / 2 - 0.01], [0.0004, l / 2]], 'shagreen', { finish: 'gloss', sides: 14 }) // prettier-ignore
  tube([V(-0.05, 0.03, d / 2 + 0.004), V(-0.04, 0.045, d / 2 + 0.03), V(0.04, 0.045, d / 2 + 0.03), V(0.05, 0.03, d / 2 + 0.004)].map((p) => p.applyMatrix4(f)), 0.007, 'calf', { finish: 'goods' }) // prettier-ignore
}
// Sharkskin boxes, cigarette cases, blotters and a fan of notebooks.
const casket = (f, w, h, d, skin, line = 'paper') => {
  box(f, w, h * 0.66, d, skin, skin, 0.003, 'gloss')
  box(on(f, 0, h * 0.66, 0), w, 0.0025, d, line, line, 0.0005, 'goods')
  box(on(f, 0, h * 0.66 + 0.0025, 0), w, h * 0.34, d, skin, skin, 0.005, 'gloss', 1.06)
  vessel(on(f, 0, h * 0.6, d / 2).multiply(pose(0, 0, 0, Math.PI / 2)), [[0.008, 0], [0.007, 0.004], [0.0004, 0.007]], 'silver', { finish: 'plate', sides: 12 }) // prettier-ignore
}
casket(pose(-0.36, 0.86, -0.47, 0, 0.3), 0.26, 0.11, 0.18, 'shagreen')
casket(pose(-0.33, 0.972, -0.48, 0, -0.1), 0.15, 0.055, 0.11, 'ink', 'gilt')
casket(pose(0.72, 0.86, -0.47, 0, -0.35), 0.22, 0.09, 0.16, 'shagreen')
casket(pose(-1.16, 0.86, -0.5, 0, 0.45), 0.24, 0.12, 0.16, 'black', 'gilt')
casket(pose(1.2, 0.86, -0.46, 0, -0.5), 0.2, 0.1, 0.15, 'redcalf', 'gilt')
for (const [x, z, a, k, w, h] of [
  [-0.8, -0.46, 0.2, 'redcalf', 0.24, 0.17],
  [-0.74, -0.44, -0.25, 'olive', 0.18, 0.13],
  [0.62, -0.62, 0.05, 'ink', 0.3, 0.2],
  [0.65, -0.6, -0.3, 'tan', 0.15, 0.11],
  [0.98, -0.44, 0.4, 'tan', 0.2, 0.14],
]) {
  // prettier-ignore
  const lift = k === 'olive' || (k === 'tan' && x < 0.5) ? 0.021 : 0
  book(pose(x, 0.86 + lift, z, 0, a), w, 0.02, h, k)
  for (const e of [-1, 1]) for (const g of [-1, 1]) box(on(pose(x, 0.88 + lift, z, 0, a), e * (w / 2 - 0.014), 0, g * (h / 2 - 0.014)), 0.026, 0.0016, 0.026, 'gilt', 'gilt', 0.0005, 'plate') // prettier-ignore
}
for (let i = 0; i < 9; i++) {
  const a = lerp(-0.75, 0.75, i / 8)
  const f = pose(-0.06, 0.862 + 0.002 * i, -0.42, -Math.PI / 2 + 0.03, 0, -a)
  box(on(f, 0, 0.05, 0), 0.05, 0.12, 0.006, ['redcalf', 'olive', 'tan', 'ink', 'calf'][i % 5], 'paper', 0.002, 'goods') // prettier-ignore
}
// Belts hang in loops from a brass rail at each side.
for (const e of [-1, 1]) {
  tube([V(e * 0.78, 2.72, -1.2), V(e * 1.1, 2.72, -1.2), V(e * 1.45, 2.72, -1.2)], 0.008, 'brass', { finish: 'plate' }) // prettier-ignore
  for (let i = 0; i < 6; i++) {
    const x = e * (0.86 + 0.105 * i),
      long = 0.55 + 0.16 * random(),
      skin = ['tan', 'redcalf', 'ink', 'olive', 'calf', 'black'][(i + (e > 0 ? 2 : 0)) % 6]
    const o = part('cloth', skin)
    grid(o, 1, 36, (u, v) => {
      const a = v * tau,
        hang = long * (0.5 - 0.5 * Math.cos(a))
      return [x + (u - 0.5) * 0.034 + 0.02 * Math.sin(a * 0.5) * 0.4, 2.732 - hang, -1.2 + 0.018 * Math.sign(Math.sin(a)) * Math.min(1, 3 * Math.abs(Math.sin(a))) + 0.02 * Math.sin(a)] // prettier-ignore
    }, (u, v) => [u * 0.2, v * 3]) // prettier-ignore
    o.done()
    const b = pose(x, 2.72 - long * 0.62, -1.155)
    for (const [bx, by, bw, bh] of [[0, 0.024, 0.05, 0.007], [0, -0.024, 0.05, 0.007], [-0.022, 0, 0.007, 0.05], [0.022, 0, 0.007, 0.05]]) box(on(b, bx, by, 0), bw, bh, 0.006, i % 2 ? 'silver' : 'gilt', 'gilt', 0.001, 'plate') // prettier-ignore
  }
}
// A tall portfolio of gilt-ruled calf stands behind the middle.
{
  const f = pose(0, 1.32, -1.2, -0.08)
  box(f, 0.62, 0.84, 0.03, 'olive', 'olive', 0.004, 'goods')
  for (const [m, w] of [[0.03, 0.006], [0.05, 0.003]]) lip(rect(-0.31 + m, 0.31 - m, m, 0.84 - m), w, 0.001, 'gilt', { frame: on(f, 0, 0, 0.0155), finish: 'plate' }) // prettier-ignore
  for (const r of [0.14, 0.11, 0.05]) lip(octagon(0, 0.44, 2 * r, 2.5 * r, 0.6 * r), 0.004, 0.001, 'gilt', { frame: on(f, 0, 0, 0.0155), finish: 'plate' }) // prettier-ignore
}
finish(s, 'duranton', ['stone', 'bronze', 'plate', 'goods', 'gloss', 'cloth'])
