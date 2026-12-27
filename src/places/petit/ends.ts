import type { XYZ } from '../cours/form.ts'
import { arc, lobe, run, type Point } from '../italy/mould.ts'
import { pediment } from './plan.ts'
import { curl, hoop, rect, tone, type Mason } from './parts.ts'

// The carved pediment over each bowed end: two posts under a broken arch, with
// a shell between its volutes. Measured on plates 17 and 18 of Guérinet's 1900
// folio at 180 pixels a metre, with the width of 6.2 m read from the album's
// view of the bowed end. The figure in the middle is a cast from the plate.
const sides = [-1, 1] as const
const px = (x: number) => (x - 562) / 180
const py = (y: number) => 17.2 + (1080 - y) / 180
export function endPediment(f: Mason, z: number) {
  const { y, r, from, to, sunk } = pediment
  const [inner, outer] = [px(918), px(1052)]
  const foot = 17.05,
    impost = py(500),
    top = py(440)
  f.use('stone', tone.wall)
  const crown = arc(0, y, r - 0.1, from, Math.PI - from, 24)
  f.slab(
    [[-outer, foot], [outer, foot], [outer, impost], ...crown, [-outer, impost]],
    z - 1,
    1 - sunk,
    [],
    true,
  )
  f.use('stone', tone.pale)
  for (const s of sides) {
    const x = (s * (inner + outer)) / 2,
      w = outer - inner
    f.box(x, foot, z - 0.3, w, impost - foot, 0.62, 0.02)
    // Sunk panel with a scroll that hangs beside it.
    f.box(x, impost - 1.05, z + 0.01, w - 0.18, 0.95, 0.05, 0.015)
    f.at(s * (outer + 0.02), impost - 0.36, z - 0.12, 0, () => {
      curl(f, s * 0.02, 0, 0.27, 1.7, s > 0 ? Math.PI / 2 : Math.PI / 2, -s, 0.06, 26)
      for (let i = 0; i < 4; i++)
        lobe(f, -s * (0.32 + i * 0.05), 0.12 - i * 0.19, 0.16, 0.17 - i * 0.02, 0.12, 0.08, 8, 2)
    })
    f.use('stone', tone.pale)
    // Block of entablature with its row of eggs.
    const [a, b] = [
      Math.min(s * (inner - 0.08), s * (outer + 0.04)),
      Math.max(s * (inner - 0.08), s * (outer + 0.04)),
    ]
    const block: Point[] = [
      [a, z - 1.1],
      [a, z + 0.02],
      [b, z + 0.02],
      [b, z - 1.1],
    ]
    run(f, block, [
      [0, impost - 0.12],
      [0.03, impost - 0.1],
      [0.03, impost],
      [0.1, impost + 0.06],
      [0.12, impost + 0.14],
      [0.3, impost + 0.17],
      [0.3, impost + 0.25],
      [0.36, impost + 0.29],
      [0.4, top + 0.06],
      [0.4, top + 0.09],
      [-0.6, top + 0.11],
    ])
    const eggs = Math.round((b - a) / 0.11)
    for (let i = 0; i < eggs; i++)
      lobe(f, a + ((i + 0.5) * (b - a)) / eggs, impost + 0.08, z + 0.11, 0.045, 0.055, 0.05, 6, 2)
    // A small volute sits on the outer end of the block.
    f.at(s * 2.86, top + 0.36, z + 0.05, 0, () => curl(f, 0, 0, 0.24, 1.6, -Math.PI / 2, s, 0.055, 24))
    f.box(s * 2.86, top + 0.08, z - 0.12, 0.42, 0.3, 0.3, 0.04)
    // One half of the broken arch.
    const [p, q] = s > 0 ? [from, to] : [Math.PI - to, Math.PI - from]
    f.use('stone', tone.pale)
    hoop(
      f,
      y,
      [
        [r, z - 1.05],
        [r, z + 0.42],
        [r - 0.05, z + 0.45],
        [r - 0.14, z + 0.4],
        [r - 0.18, z + 0.34],
        [r - 0.3, z + 0.33],
        [r - 0.31, z + 0.14],
        [r - 0.42, z + 0.11],
        [r - 0.46, z + 0.04],
        [r - 0.56, z + 0.03],
        [r - 0.57, z - sunk],
      ],
      p,
      q,
      16,
    )
    for (let i = 0; i < 20; i++) {
      const t = p + ((q - p) * (i + 0.5)) / 20,
        d = r - 0.37
      lobe(f, d * Math.cos(t), y + d * Math.sin(t), z + 0.15, 0.05, 0.055, 0.05, 6, 2)
    }
    // Its volute beside the shell.
    const end = s > 0 ? to : Math.PI - to
    const [vx, vy] = [(r - 0.22) * Math.cos(end), y + (r - 0.22) * Math.sin(end)]
    f.at(vx, vy, z + 0.2, 0, () => {
      f.use('stone', tone.pale)
      f.slab(arc(0, 0, 0.27, 0, 2 * Math.PI, 24).slice(1), -0.5, 0.68, [], true)
      f.at(0, 0, 0.19, 0, () =>
        curl(f, 0, 0, 0.235, 2.1, s > 0 ? 0.4 : Math.PI - 0.4, s > 0 ? 1 : -1, 0.036, 40),
      )
    })
  }
  shell(f, py(238), z)
}

// A scallop in a round hood, on a small knob.
function shell(f: Mason, y: number, z: number) {
  const r = 0.57
  f.use('stone', tone.pale)
  hoop(
    f,
    y,
    [
      [r + 0.03, z - 0.75],
      [r + 0.03, z + 0.3],
      [r - 0.02, z + 0.34],
      [r - 0.08, z + 0.3],
      [r - 0.1, z + 0.24],
      [r - 0.14, z + 0.23],
      [r - 0.16, z + 0.12],
    ],
    -0.35,
    Math.PI + 0.35,
    30,
  )
  // Ribs spread from the foot and curl over at the rim.
  const n = 11,
    fine = 6,
    rows = 7
  const at = (i: number, j: number): XYZ => {
    const u = i / (n * fine),
      t = j / rows
    const a = -0.3 + u * (Math.PI + 0.6)
    const q = (r - 0.12) * t
    const rib = Math.abs(Math.sin(u * n * Math.PI))
    return [
      q * Math.cos(a),
      y - 0.12 * (1 - t) + q * Math.sin(a),
      z - 0.22 + 0.3 * t * t + 0.075 * rib * t,
    ]
  }
  for (let i = 0; i < n * fine; i++)
    for (let j = 0; j < rows; j++) f.quad(at(i, j + 1), at(i, j), at(i + 1, j), at(i + 1, j + 1))
  f.slab(rect(-r, y - 0.5, r, y + 0.1), z - 0.75, 0.45, [], true)
  f.box(0, y + r, z, 0.26, 0.17, 0.5, 0.05)
  for (const s of sides)
    for (let i = 0; i < 4; i++)
      lobe(f, s * (r + 0.05 + 0.04 * i), y + 0.12 - i * 0.12, z + 0.1, 0.1, 0.09, 0.09, 8, 2)
}
