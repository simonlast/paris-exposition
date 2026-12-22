// Librairie industrielle et des arts décoratifs, plot 17. Two bound volumes for
// columns and two folios for a sill, after the front of Brodard & Taupin, 1924.
import { V, bay, boutique, finish, lerp, octagon, on, pose, rect, spaced } from '../shopkit.mjs'

const s = boutique(new URL('avenue.json', import.meta.url))
const { part, grid, box, tube, plate, lip, quad, room, picture, book, lettering, random } = s
const { ground, head } = bay

// The volumes: rounded backs with raised bands, 3.4 m tall.
for (const e of [-1, 1]) {
  const x = e * 1.5,
    w = 0.52,
    y0 = ground + 0.09,
    tall = 3.34
  const o = part('stone', e < 0 ? 'spine1' : 'spine2')
  const bands = [0.1, 0.19, 0.378, 0.56, 0.668, 0.8, 0.92]
  grid(
    o,
    22,
    150,
    (u, v) => {
      const a = (u - 0.5) * Math.PI
      const lift = bands.reduce((m, b) => Math.max(m, Math.exp(-(((v - b) / 0.0052) ** 4))), 0) * 0.02
      const cap = 0.03 * Math.max(0, 1 - Math.min(v, 1 - v) / 0.012)
      const r = 1 + (lift - cap) / 0.26
      return [x + (w / 2) * r * Math.sin(a), y0 + (1 - v) * tall, -0.08 + 0.17 * r * Math.cos(a)]
    },
    (u, v) => [0.5 + 0.5 * Math.sin((u - 0.5) * Math.PI), v],
  )
  o.done()
  box(pose(e * 1.21, ground, -0.066), 0.09, 3.44, 0.03, 'ink', 'ink', 0.002, 'stone', 0.6)
  // The joint and the edge of each board show beside the back.
  for (const f of [-1, 1])
    box(pose(x + f * (w / 2 + 0.003), y0 - 0.03, -0.12), 0.034, tall + 0.06, 0.1, 'calf', 'calf', 0.01, 'stone', 0.75) // prettier-ignore
  box(pose(x, ground, -0.07), 0.6, 0.075, 0.36, 'greencloth', 'greencloth', 0.01, 'stone', 0.6)
  box(pose(x, ground + 0.075, -0.07), 0.56, 0.02, 0.34, 'gilt', 'gilt', 0.004, 'bronze')
}
// Two folios lie across the threshold, fore-edge to the street.
for (const [y, h, d, cover, turn] of [
  [ground, 0.27, 0.33, 'olive', 0.004],
  [ground + 0.275, 0.21, 0.29, 'redcalf', -0.006],
]) {
  const f = pose(0, y, -0.1, 0, turn),
    w = 2.36,
    b = 0.028
  for (const at of [0, h - b]) box(on(f, 0, at, 0), w, b, d, cover, cover, 0.009, 'stone', 1.05)
  const o = part('stone', 'pages', { frame: f })
  grid(o, 40, 8, (u, v) => {
    const k = 2 * v - 1
    return [(u - 0.5) * (w - 0.06), lerp(h - b, b, v), d / 2 - 0.022 - 0.022 * (1 - k * k) + 0.0015 * Math.sin(u * 70)]
  }, (u, v) => [u * 7, v]) // prettier-ignore
  o.done()
}
// A leather board carries the name, lined in gold like a cover.
{
  const y0 = 3.02
  plate(rect(-1.2, 1.2, y0, head), [], 'olive', { frame: pose(0, 0, 0.02), depth: 0.12, tile: 0.42, bevel: 0.012 }) // prettier-ignore
  for (const [m, w] of [[0.03, 0.011], [0.055, 0.004]]) lip(rect(-1.2 + m, 1.2 - m, y0 + m, head - m), w, 0.002, 'gilt', { frame: pose(0, 0, 0.021) }) // prettier-ignore
  for (const e of [-1, 1]) lip(octagon(e * 1.03, y0 + 0.33, 0.13, 0.13, 0.038), 0.006, 0.002, 'gilt', { frame: pose(0, 0, 0.021) }) // prettier-ignore
  const o = part('bronze', 'gilt', { frame: pose(0, 0, 0.03), tint: 1.25 })
  const write = lettering(o, { waist: 0.42, thick: 0.007 })
  const a = spaced('LIBRAIRIE', 0.21, { gap: 0.24 })
  write('LIBRAIRIE', -a.total / 2, y0 + 0.33, 0.21, a.slots, 0.026)
  const b = spaced('DES ARTS DÉCORATIFS', 0.105, { gap: 0.26 })
  write('DES ARTS DÉCORATIFS', -b.total / 2, y0 + 0.13, 0.105, b.slots, 0.014)
  o.done()
}
lip(rect(-1.19, 1.19, 0.72, 3.02), 0.022, 0.012, 'gilt', { frame: pose(0, 0, -0.05), tint: 0.9 })

room({ wall: 'greencloth', floor: 'greencloth', ceiling: 'paper', half: 1.75 })
// Raked shelves, each with a rail to hold the plates.
const rake = 0.3
const shelf = (y, z, deep, w = 3.4) => {
  const f = pose(0, y, z, Math.PI / 2 - (Math.PI / 2 - rake))
  box(pose(0, y - 0.02, z), w, 0.022, deep, 'greencloth', 'greencloth', 0.003, 'goods', 0.8)
  box(pose(0, y, z + deep / 2 - 0.008), w, 0.02, 0.012, 'brass', 'brass', 0.003, 'plate')
  return f
}
shelf(0.8, -0.6, 0.82, 3.3)
shelf(1.42, -1.16, 0.26)
shelf(2.02, -1.3, 0.24)
// Two easels hold an open portfolio: text on the left, a plate on the right.
const open = (x, y, z, turn, plateName, k = 1) => {
  const f = pose(x, y, z, 0, turn).multiply(pose(0, 0, 0, -0.32))
  const w = 0.3 * k,
    h = 0.41 * k
  for (const e of [-1, 1]) {
    const g = on(f, 0, 0, 0, 0, -e * 0.16).multiply(pose((e * w) / 2, 0, 0))
    box(on(g, 0, -0.006, -0.012), w + 0.012, h + 0.012, 0.005, 'redcalf', 'redcalf', 0.001, 'goods')
    for (let i = 0; i < 3; i++) box(on(g, e * 0.002 * i, 0.003 * i, -0.007 + 0.0022 * i), w - 0.012, h - 0.008, 0.0018, 'paper', 'paper', 0.0004, 'goods', 0.68 - 0.03 * i) // prettier-ignore
    if (e > 0) quad(on(g, 0, 0.034 * k, 0.0012), w - 0.07 * k, h - 0.075 * k, plateName, { tint: 0.85 })
    else
      for (let i = 0; i < 13; i++)
        box(on(g, i % 5 === 4 ? -0.03 * k : 0, h - (0.07 + 0.021 * i) * k, 0), (i % 5 === 4 ? 0.14 : 0.2) * k, 0.004 * k, 0.0012, 'ink', 'ink', 0.0002, 'goods') // prettier-ignore
  }
}
const lean = (x, y, z, turn, image, w, h, cover = true) => {
  const f = pose(x, y, z, 0, turn).multiply(pose(0, 0, 0, -0.2))
  if (cover) {
    box(on(f, 0, 0, 0), w, h, 0.02, 'calf', 'calf', 0.003, 'goods')
    quad(on(f, 0, 0.0025, 0.0108), w - 0.005, h - 0.005, image, { tint: 0.82 })
  } else picture(f, w, h, image, { mount: 0.035, tint: 0.72, finish: 'goods' })
}
// Every shelf overlaps small and large, plates in front of covers.
const shelfful = (y, z, list) =>
  list.forEach(([x, image, w, tall], i) => {
    const mounted = !image.startsWith('cover')
    lean(x, y, z + 0.035 * (i % 3) - 0.02 * random(), 0.24 * (random() - 0.5), image, w, w * tall, !mounted) // prettier-ignore
  })
shelfful(1.42, -1.16, [
  [-1.3, 'cover5', 0.3, 1.34],
  [-0.98, 'plate1', 0.21, 1.33],
  [-0.72, 'cover0', 0.29, 1.34],
  [-0.4, 'plate0', 0.27, 1.33],
  [-0.12, 'cover6', 0.25, 1.36],
  [0.17, 'jewel0', 0.26, 1.33],
  [0.42, 'cover2', 0.23, 1.32],
  [0.72, 'plate4', 0.3, 1.33],
  [1.0, 'cover4', 0.26, 1.34],
  [1.29, 'cover7', 0.3, 1.33],
])
shelfful(2.02, -1.3, [
  [-1.26, 'plate3', 0.24, 1.33],
  [-0.94, 'cover3', 0.29, 1.34],
  [-0.7, 'cover4', 0.21, 1.3],
  [-0.4, 'plate2', 0.28, 1.33],
  [-0.05, 'cover7', 0.24, 1.34],
  [0.26, 'cover1', 0.29, 1.34],
  [0.55, 'jewel1', 0.22, 1.33],
  [0.82, 'cover2', 0.27, 1.34],
  [1.14, 'plate0', 0.28, 1.33],
  [1.4, 'cover6', 0.22, 1.33],
])
open(0.02, 0.83, -0.62, 0.05, 'plate3', 1.5)
open(-0.86, 0.82, -0.52, 0.26, 'plate2', 1.1)
open(0.88, 0.82, -0.5, -0.22, 'plate1', 1.05)
lean(-0.45, 0.82, -0.86, 0.1, 'plate0', 0.36, 0.48, false)
lean(0.5, 0.82, -0.88, -0.08, 'cover3', 0.36, 0.48)
lean(1.2, 0.82, -0.8, -0.3, 'cover0', 0.32, 0.43)
lean(-1.24, 0.82, -0.84, 0.3, 'cover2', 0.32, 0.43)
// One folio lies open flat, its loose plates slid out over the table.
for (const [x, z, a, image] of [
  [-0.3, -0.3, 0.3, 'plate4'],
  [0.02, -0.26, -0.12, 'jewel1'],
  [0.2, -0.31, -0.5, 'plate2'],
]) {
  // prettier-ignore
  const f = pose(x, 0.79 + 0.004 * (x + 1), z, 0, a).multiply(pose(0, 0, 0, -1.42))
  box(f, 0.25, 0.33, 0.003, 'paper', 'paper', 0.0005, 'goods', 0.8)
  quad(on(f, 0, 0.035, 0.0025), 0.19, 0.25, image, { tint: 0.85 })
}
// Stacks with every volume turned a little.
const stack = (x, z, y, list) => {
  for (const [w, h, d, cover] of list) {
    book(pose(x + 0.02 * (random() - 0.5), y, z, 0, 0.35 * (random() - 0.5) + (random() > 0.6 ? 0.3 : 0)), w, h, d, cover) // prettier-ignore
    y += h
  }
  return y
}
stack(-1.02, -0.27, 0.8, [[0.3, 0.045, 0.24, 'ink'], [0.26, 0.035, 0.2, 'redcalf'], [0.24, 0.05, 0.19, 'tan'], [0.2, 0.026, 0.15, 'olive']]) // prettier-ignore
stack(1.02, -0.28, 0.8, [[0.32, 0.04, 0.25, 'tan'], [0.28, 0.055, 0.22, 'olive'], [0.23, 0.03, 0.18, 'ink']]) // prettier-ignore
stack(0.46, -0.24, 0.8, [
  [0.24, 0.03, 0.19, 'redcalf'],
  [0.21, 0.04, 0.16, 'calf'],
])
// A row of quartos on the top shelf, spines out, one leaning on the next.
for (const [x0, n, y, z] of [
  [-1.32, 0, 0, 0],
  [-0.62, 15, 2.56, -1.36],
  [0.45, 11, 2.56, -1.36],
]) {
  let x = x0
  for (let i = 0; i < n; i++) {
    const w = 0.022 + 0.03 * random(),
      h = 0.21 + 0.15 * random() ** 2,
      d = 0.17
    const c = ['calf', 'redcalf', 'olive', 'ink', 'tan', 'greencloth'][Math.floor(random() * 6)]
    const f = pose(x + w / 2, y, z, 0, 0, i === n - 1 ? 0.16 : 0)
    box(f, w, h, d, c, c, 0.004, 'goods')
    for (const v of [0.12, 0.2, 0.8]) box(on(f, 0, v * h, d / 2), w * 0.96, 0.003, 0.002, 'gilt', 'gilt', 0.0005, 'plate') // prettier-ignore
    x += w + 0.001
  }
}
box(pose(0, 2.54, -1.36), 3.4, 0.022, 0.24, 'greencloth', 'greencloth', 0.003, 'goods', 0.8)
// One shaded lamp hangs over the table.
tube([V(0, 3.64, -0.55), V(0, 3.0, -0.55), V(0, 2.88, -0.55)], 0.005, 'brass', { finish: 'plate' })
s.vessel(pose(0, 2.62, -0.55), [[0.23, 0], [0.2, 0.09], [0.09, 0.2], [0.03, 0.24], [0.012, 0.27]], 'olive', { hard: true, finish: 'gloss', sides: 32 }) // prettier-ignore
s.vessel(pose(0, 2.62, -0.55), [[0.0005, 0.03], [0.04, 0.035], [0.06, 0.07], [0.03, 0.12]], 'paper', { finish: 'glow', sides: 20 }) // prettier-ignore

finish(s, 'librairie', ['stone', 'bronze', 'plate', 'goods', 'gloss', 'glow'])
