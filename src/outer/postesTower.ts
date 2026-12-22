import type { Form } from '../cours/form.ts'
import { raised } from '../cours/form.ts'
import { facing } from '../albert/tousShell.ts'
import { setLine } from '../signs/block.ts'
import { eave } from './postesPlan.ts'
import { iron, pale } from './postes.ts'

// The clock tower over the south-east door, and the name on the roof, from notices 00159542,
// 00159543 and 00159162.
const at = { x: 1.7, z: 7.35 }
export function clockTower(f: Form) {
  const cube = (y0: number, y1: number, half: number, arris = 0.02) =>
    f.box(at.x, y0, at.z, 2 * half, y1 - y0, 2 * half, arris)
  f.use('plaster', pale, 1.03)
  cube(eave.high - 0.05, 8.5, 1.25)
  cube(8.5, 9, 0.98)
  f.use('plaster', pale, 0.95)
  cube(9, 12.52, 0.62)
  f.use('plaster', pale, 1.05)
  cube(12.5, 14.77, 1.05)
  f.use('plaster', pale, 1.08)
  cube(14.75, 15.05, 1.17, 0.015)
  for (let k = 0; k < 4; k++)
    f.at(at.x, 0, at.z, k * 90, () => {
      f.use('plaster', pale, 1.04)
      for (const x of [-0.6, 0, 0.6]) {
        f.box(x * 0.92, 9, 0.66, 0.24, 3.3, 0.16, 0.025)
        f.box(x * 0.92, 12.3, 0.68, 0.3, 0.12, 0.22, 0.012)
      }
      clock(f)
    })
  bell(f)
}
function clock(f: Form) {
  const y = 13.62
  const ring = (r: number, n = 8, turn = 0.5) =>
    Array.from({ length: n }, (_, i) => {
      const t = ((i + turn) / n) * Math.PI * 2
      return [Math.sin(t) * r, y + Math.cos(t) * r]
    })
  f.use('metal', 0x2a2b2d)
  f.slab(ring(1.04), 1.05, 0.05, [ring(0.97)])
  f.use('glaze', 0xd9d5c8)
  f.slab(ring(0.97), 1.045, 0.015)
  f.use('metal', 0x1b1c1e)
  const mark = (t: number, a: number, b: number, w: number, z: number) => {
    const [s, c] = [Math.sin(t), Math.cos(t)]
    f.slab(
      [
        [s * a - c * w, y + c * a + s * w],
        [s * a + c * w, y + c * a - s * w],
        [s * b + c * w, y + c * b - s * w],
        [s * b - c * w, y + c * b + s * w],
      ],
      z,
      0.012,
    )
  }
  for (let i = 0; i < 60; i++) {
    const t = (i / 60) * Math.PI * 2
    if (i % 5) mark(t, 0.8, 0.84, 0.007, 1.058)
    else mark(t, 0.62, 0.84, 0.034, 1.058)
  }
  // Sixteen minutes to eleven, as in the photograph.
  const minute = (44 / 60) * Math.PI * 2
  mark((10 * Math.PI * 2 + minute) / 12, -0.1, 0.47, 0.045, 1.075)
  mark(minute, -0.14, 0.74, 0.03, 1.09)
  f.slab(ring(0.075, 16), 1.075, 0.035)
}
// Four iron legs carry the hoops round a bell and meet in a ball. Notice 00159162 shows them whole.
function bell(f: Form) {
  f.use('metal', iron)
  const hoops = [
    [15.05, 0.85],
    [15.62, 0.48],
    [16.36, 0.4],
    [16.82, 0.07],
  ]
  for (let k = 0; k < 4; k++)
    f.at(at.x, 0, at.z, k * 90, () => {
      for (const [i, [y, r]] of hoops.entries()) {
        if (i < 3) f.bar([-r, y + 0.02, r], [r, y + 0.02, r], 0.055)
        const next = hoops[i + 1]
        if (next) f.bar([r, y, r], [next[1], next[0], next[1]], 0.07)
      }
      f.bar([-0.48, 15.62, 0.48], [0.4, 16.36, 0.4], 0.025)
      f.bar([0.48, 15.62, 0.48], [-0.4, 16.36, 0.4], 0.025)
    })
  f.lathe(at.x, at.z, [
    [15.66, 0.36],
    [15.7, 0.37],
    [15.82, 0.3],
    [16.06, 0.23],
    [16.22, 0.18],
    [16.29, 0.05],
    [16.42, 0.03],
  ])
  f.bar([at.x - 0.4, 16.4, at.z], [at.x + 0.4, 16.4, at.z], 0.05)
  f.lathe(at.x, at.z, [
    [16.8, 0],
    [16.83, 0.08],
    [16.92, 0.12],
    [17.01, 0.08],
    [17.05, 0],
  ])
}
// Dark letters stand on thin iron over the edge of the east roof.
export function roofSign(f: Form) {
  facing(f, [3.9, 4.8], [3.9, -3.85], () => {
    f.use('metal', 0x1d1e20)
    const [y, h, cut] = [8.65, 0.7, { s: 0.075, t: 0.062, waist: 0.4 }]
    for (const [word, a, b] of [
      ['TELEGRAPHE', 0, 3.15],
      ['POSTE', 3.55, 5.1],
      ['TELEPHONE', 5.6, 8.65],
    ] as const)
      raised(f, setLine(word, a, b, y, h, cut, 0.4), -0.02, 0.02)
    f.use('metal', iron)
    for (const v of [8.72, 9.28]) f.bar([-0.05, v, -0.035], [8.7, v, -0.035], 0.014)
    for (const x of [0.05, 1.6, 3.1, 3.62, 5.05, 5.7, 7.1, 8.6]) {
      f.bar([x, eave.high, -0.035], [x, 9.36, -0.035], 0.022)
      f.bar([x, 9.2, -0.035], [x, eave.high, -0.55], 0.016)
      f.bar([x, 8.68, -0.035], [x + 0.2, eave.high, -0.035], 0.012)
    }
  })
}
