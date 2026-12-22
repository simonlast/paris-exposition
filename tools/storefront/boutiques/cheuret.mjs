// Albert Cheuret, sculptor in bronze, plot 33. His own lamps of this date set
// alabaster leaves in bronze; here the plant grows round his window.
import { CatmullRomCurve3 } from 'three'
import { V, bay, boutique, finish, lerp, on, pose, rect, smoothed, spaced, tau } from '../shopkit.mjs'

const s = boutique(new URL('avenue.json', import.meta.url))
const { part, box, tube, plate, lip, room, vessel, lettering, random, curtain } = s
const { half, ground, head } = bay

// The opening narrows to a round-shouldered arch.
const side = smoothed([[1.24, 0.8], [1.27, 1.4], [1.24, 2.1], [1.06, 2.66], [0.7, 3.04], [0.24, 3.2]], 20) // prettier-ignore
const arch = [...side, ...side.map(([x, y]) => [-x, y]).reverse()]
plate(rect(-half, half, ground, head), [arch], 'marble', { frame: pose(0, 0, 0.03), depth: 0.2, tile: 2.1, bevel: 0.012 }) // prettier-ignore
lip(arch, 0.03, 0.016, 'bronze', { frame: pose(0, 0, -0.03), tint: 1.3 })
box(pose(0, ground, 0.05), 2 * half, 0.14, 0.1, 'marble', 'marble', 0.012, 'stone', 0.7)

// A fleshy leaf: hollow above, keeled below, drawn along a curve to its point.
function leaf(
  region,
  finishName,
  points,
  wide,
  up,
  { tint = 1, hollow = 0.3, belly = 0.35, n = 22, blunt = 0 } = {},
) {
  // prettier-ignore
  const c = new CatmullRomCurve3(points.map((p) => V(...p)), false, 'centripetal')
  const o = part(finishName, region, { tint })
  const long = c.getLength()
  // Fine ribs run the length of the upper face, as in a cast from nature.
  const top = Array.from({ length: 13 }, (_, i) => {
    const a = i / 6 - 1
    return [a, -hollow * 0.55 * (1 - a * a) + (i % 2 ? 0.07 : 0)]
  })
  const section = [...top, [0.6, -hollow * 0.4 - belly * 0.5], [0, -hollow * 0.6 - belly], [-0.6, -hollow * 0.4 - belly * 0.5], [-1, 0]] // prettier-ignore
  const rows = Array.from({ length: n + 1 }, (_, j) => {
    const t = j / n,
      p = c.getPointAt(t),
      d = c.getTangentAt(t)
    const w = (wide / 2) * Math.max(blunt * (1 - t ** 8), Math.min(1, 0.62 + 1.5 * t) * (1 - t ** 2.4) ** 0.85) + 0.0012 // prettier-ignore
    const x = V(...up)
      .cross(d)
      .normalize()
    const y = d.clone().cross(x)
    return section.map(([a, b], i) => {
      const q = p
        .clone()
        .addScaledVector(x, a * w)
        .addScaledVector(y, b * w)
      return o.v(Math.max(-1.775, Math.min(1.775, q.x)), q.y, q.z, i / 6, (t * long) / 0.3)
    })
  })
  for (let j = 1; j <= n; j++)
    for (let i = 0; i < 16; i++) o.f(rows[j - 1][i], rows[j][i], rows[j][i + 1], rows[j - 1][i + 1])
  o.done()
}
// Bronze leaves climb both jambs, overlapping, and lean in over the arch.
for (const e of [-1, 1]) {
  // Foot, knee, tip, width and lift of each leaf, the hindmost first.
  const grown = [
    [1.7, 0.36, 1.74, 1.1, 1.66, 1.95, 0.13, 0.03],
    [1.68, 1.0, 1.74, 1.9, 1.62, 2.75, 0.13, 0.03],
    [1.68, 1.8, 1.72, 2.6, 1.42, 3.3, 0.13, 0.03],
    [1.66, 2.4, 1.6, 3.05, 1.12, 3.56, 0.13, 0.04],
    [1.5, 2.7, 1.3, 3.2, 0.74, 3.58, 0.12, 0.05],
    [1.36, 0.36, 1.28, 0.75, 1.36, 1.2, 0.11, 0.05],
    [1.6, 0.36, 1.64, 0.9, 1.52, 1.62, 0.14, 0.06],
    [1.46, 0.36, 1.4, 1.0, 1.44, 1.86, 0.13, 0.08],
    [1.56, 0.9, 1.58, 1.6, 1.36, 2.3, 0.14, 0.07],
    [1.44, 1.3, 1.38, 1.9, 1.42, 2.62, 0.12, 0.09],
    [1.54, 1.7, 1.5, 2.3, 1.18, 2.92, 0.14, 0.08],
    [1.4, 2.1, 1.28, 2.6, 0.9, 3.04, 0.12, 0.1],
    [1.44, 2.3, 1.3, 2.86, 0.84, 3.32, 0.13, 0.08],
    [1.14, 2.76, 0.92, 3.06, 0.5, 3.24, 0.1, 0.1],
    [1.2, 2.86, 0.94, 3.24, 0.36, 3.42, 0.1, 0.08],
    [1.68, 0.36, 1.72, 0.6, 1.76, 0.95, 0.1, 0.08],
    [1.52, 0.36, 1.52, 0.6, 1.6, 0.92, 0.11, 0.11],
    [1.4, 0.36, 1.33, 0.5, 1.22, 0.74, 0.09, 0.1],
  ]
  grown.forEach(([a, b, c, d, f, g, w, z], i) => {
    const wob = 0.05 * (random() - 0.5),
      drop = 0.09 * (random() - 0.5)
    leaf('bronze', 'bronze', [[e * a, b, 0.036], [e * (c + 0.4 * wob), d, 0.036 + z], [e * lerp(c, f, 0.62), lerp(d, g, 0.6) + 0.3 * drop, 0.04 + z], [e * (f + wob), g + drop, 0.05 + 0.3 * z]], w, [0, 0, 1], { tint: 1.05 + 0.4 * random() * (i % 2), hollow: 0.5, belly: 0.1, n: 26 }) // prettier-ignore
  })
}
// Over the arch a lamp of alabaster opens between two bronze sheaths.
for (let i = -4; i <= 4; i++) {
  const a = i * 0.34,
    long = 0.4 - 0.035 * Math.abs(i)
  leaf('alabaster', 'glow', [[0.02 * i, 3.18, 0.05], [0.5 * long * Math.sin(a), 3.18 + 0.5 * long * Math.cos(a), 0.13], [long * Math.sin(a), 3.18 + long * Math.cos(a), 0.09]], 0.13, [0, 0, 1], { tint: 0.7 + 0.1 * (i % 2 === 0), blunt: 0.62, n: 12 }) // prettier-ignore
}
vessel(pose(0, 3.12, 0.06), [[0.03, -0.09], [0.07, -0.03], [0.1, 0.05], [0.085, 0.09]], 'bronze', { finish: 'bronze', sides: 24, sz: 0.8, tint: 1.4 }) // prettier-ignore
{
  const o = part('bronze', 'gilt', { frame: pose(0, 0, 0.04), tint: 1.15 })
  const write = lettering(o, { waist: 0.64, thick: 0.007 })
  const r = spaced('ALBERT CHEURET', 0.16, { gap: 0.34 })
  write('ALBERT CHEURET', -r.total / 2, 0.52, 0.16, r.slots, 0.017)
  o.done()
}

room({ wall: 'greensilk', floor: 'greensilk', ceiling: 'greensilk', side: 'greensilk' })
curtain(-1.74, 1.74, 0.5, 3.62, -1.4, 'greensilk', { folds: 6, deep: 0.04, tint: 1.05 })
box(pose(0, 0.24, -0.75), 3.4, 0.5, 1.1, 'greensilk', 'greensilk', 0.02, 'goods', 0.85)

// Aloe lamp: a rosette of alabaster leaves rising from bronze ones.
function aloe(x, y, z, k, count = 11, turn = 0) {
  vessel(pose(x, y, z), [[0.1 * k, 0], [0.1 * k, 0.014 * k], [0.06 * k, 0.03 * k], [0.035 * k, 0.07 * k], [0.05 * k, 0.12 * k], [0.0004, 0.13 * k]], 'bronze', { finish: 'plate', sides: 8, hard: true, tint: 1.4 }) // prettier-ignore
  const ring = (n, spread, rise, wide, region, kind, at, tint) => {
    for (let i = 0; i < n; i++) {
      const a = (tau * (i + at)) / n + turn,
        c = Math.cos(a),
        d = Math.sin(a),
        q = 1 + 0.1 * (random() - 0.5)
      const p = (r, h) => [x + r * k * c, y + h * k * q, z + r * k * d]
      leaf(region, kind, [p(0.03, 0.1), p(spread * 0.5, 0.1 + rise * 0.45), p(spread * 0.85, 0.1 + rise * 0.8), p(spread, 0.1 + rise)], wide * k, [-c, 0.2, -d], { tint, n: 12, blunt: kind === 'glow' ? 0.35 : 0 }) // prettier-ignore
    }
  }
  ring(count, 0.13, 0.42, 0.085, 'alabaster', 'glow', 0, 0.85)
  ring(count - 3, 0.055, 0.5, 0.075, 'alabaster', 'glow', 0.5, 1)
  ring(count - 2, 0.21, 0.17, 0.06, 'bronze', 'plate', 0.3, 1.4)
}
aloe(-0.74, 0.74, -0.62, 1.0, 11)
aloe(0.86, 0.74, -0.74, 1.18, 12, 0.3)
aloe(-1.2, 0.74, -1.0, 0.8, 9, 0.1)
aloe(1.3, 0.74, -1.12, 0.75, 9, 0.5)

// A console: fluted alabaster top on two scrolling bronze stems.
{
  const y = 0.74,
    z = -1.12
  for (const e of [-1, 1])
    for (const k of [0, 1])
      tube([V(e * (0.1 + 0.1 * k), y, z), V(e * (0.3 + 0.08 * k), y + 0.18, z + 0.02), V(e * (0.24 + 0.1 * k), y + 0.42, z + 0.02), V(e * (0.38 + 0.08 * k), y + 0.58, z), V(e * (0.44 + 0.03 * k), y + 0.66, z)], 0.013, 'bronze', { finish: 'plate' }) // prettier-ignore
  box(pose(0, y + 0.66, z), 1.14, 0.035, 0.34, 'marble', 'marble', 0.006, 'gloss', 1.1)
  box(pose(0, y, z), 0.7, 0.03, 0.26, 'marble', 'marble', 0.006, 'gloss', 1.1)
  vessel(pose(0, y + 0.695, z), [[0.07, 0], [0.075, 0.012], [0.03, 0.03], [0.024, 0.08], [0.05, 0.1], [0.0004, 0.104]], 'bronze', { finish: 'plate', sides: 28, tint: 1.4 }) // prettier-ignore
  vessel(pose(0, y + 0.79, z), [[0.03, 0], [0.13, 0.03], [0.2, 0.09], [0.225, 0.15], [0.217, 0.15], [0.19, 0.095], [0.12, 0.04], [0.0004, 0.016]], 'alabaster', { finish: 'glow', sides: 40, tint: 0.85, turns: 3 }) // prettier-ignore
  for (const e of [-1, 1]) {
    vessel(pose(e * 0.42, y + 0.695, z), [[0.035, 0], [0.05, 0.05], [0.056, 0.13], [0.03, 0.2], [0.034, 0.23], [0.03, 0.23], [0.025, 0.2], [0.0004, 0.19]], 'bronze', { finish: 'plate', sides: 28, tint: 1.5 }) // prettier-ignore
    for (let i = 0; i < 7; i++) {
      const a = (i - 3) * 0.24
      leaf('gilt', 'plate', [[e * 0.42, y + 0.9, z], [e * 0.42 + 0.12 * Math.sin(a), y + 1.02, z + 0.01 * i], [e * 0.42 + 0.27 * Math.sin(a), y + 1.16 + 0.06 * Math.cos(3 * a), z + 0.02 * (i % 2)]], 0.05, [0, 0, 1], { n: 8 }) // prettier-ignore
    }
  }
}
// Wall lamps like half-opened tulips.
for (const [x, y] of [
  [-1.02, 2.12],
  [1.04, 2.2],
  [-0.52, 2.46],
  [0.54, 2.5],
]) {
  // prettier-ignore
  const z = -1.3
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.36
    leaf('alabaster', 'glow', [[x + 0.015 * i, y, z + 0.03], [x + 0.15 * Math.sin(a), y + 0.14 * Math.cos(a), z + 0.13 - 0.02 * Math.abs(i)], [x + 0.25 * Math.sin(a), y + 0.31 * Math.cos(a), z + 0.13 - 0.02 * Math.abs(i)]], 0.115, [0, 0, 1], { n: 10, blunt: 0.55, tint: 0.82 + 0.06 * (i % 2) }) // prettier-ignore
  }
  for (let i = -1; i <= 1; i++) leaf('bronze', 'plate', [[x + 0.02 * i, y - 0.18, z + 0.02], [x + 0.05 * i, y - 0.04, z + 0.09], [x + 0.11 * i, y + 0.09, z + 0.15]], 0.07, [0, 0, 1], { n: 8, tint: 1.5 }) // prettier-ignore
}
// The chandelier: six arms of leaves under a bowl.
{
  const x = 0,
    y = 2.72,
    z = -0.62
  for (const [dx, dz] of [[0.1, 0], [-0.05, 0.087], [-0.05, -0.087]]) tube([V(x + 0.2 * dx, 3.64, z + 0.2 * dz), V(x + dx, 3.2, z + dz), V(x + 1.6 * dx, y + 0.12, z + 1.6 * dz)], 0.004, 'bronze', { finish: 'plate' }) // prettier-ignore
  vessel(pose(x, y, z), [[0.0004, -0.09], [0.1, -0.07], [0.19, -0.01], [0.24, 0.08], [0.232, 0.08], [0.18, 0.0], [0.0004, -0.06]], 'alabaster', { finish: 'glow', sides: 40, tint: 0.9, turns: 3 }) // prettier-ignore
  for (let i = 0; i < 9; i++) {
    const a = (tau * i) / 9,
      c = Math.cos(a),
      d = Math.sin(a)
    leaf('bronze', 'plate', [[x + 0.03 * c, y - 0.12, z + 0.03 * d], [x + 0.17 * c, y - 0.05, z + 0.17 * d], [x + 0.27 * c, y + 0.07, z + 0.27 * d], [x + 0.36 * c, y + 0.11, z + 0.36 * d]], 0.075, [-c, 0.6, -d], { n: 10, tint: 1.5 }) // prettier-ignore
  }
  vessel(pose(x, y - 0.17, z), [[0.0004, 0], [0.02, 0.012], [0.03, 0.04], [0.012, 0.07]], 'bronze', { finish: 'plate', sides: 16, tint: 1.5 }) // prettier-ignore
}
// Small pieces on the table: a bronze inkstand, coupes and a low square lamp.
for (const [x, z, r, region] of [[-0.24, -0.42, 0.11, 'bronze'], [0.36, -0.4, 0.09, 'gilt'], [-1.12, -0.42, 0.1, 'gilt']]) // prettier-ignore
  vessel(pose(x, 0.74, z), [[0.5 * r, 0], [0.5 * r, 0.01], [0.22 * r, 0.02], [0.2 * r, 0.05], [0.75 * r, 0.085], [r, 0.11], [0.96 * r, 0.112], [0.7 * r, 0.092], [0.0004, 0.07]], region, { finish: 'plate', sides: 32, tint: 1.3 }) // prettier-ignore
{
  const f = pose(0.08, 0.74, -0.68, 0, 0.3)
  box(f, 0.16, 0.05, 0.16, 'marble', 'marble', 0.004, 'gloss')
  for (const e of [-1, 1]) for (const g of [-1, 1]) box(on(f, e * 0.066, 0.05, g * 0.066), 0.012, 0.23, 0.012, 'bronze', 'bronze', 0.002, 'plate', 1.4) // prettier-ignore
  box(on(f, 0, 0.055, 0), 0.118, 0.22, 0.118, 'alabaster', 'alabaster', 0.003, 'glow', 0.8)
  box(on(f, 0, 0.28, 0), 0.17, 0.014, 0.17, 'bronze', 'bronze', 0.003, 'plate', 1.4)
}
finish(s, 'cheuret', ['stone', 'bronze', 'plate', 'goods', 'gloss', 'cloth', 'glow'])
