import { chair } from '../../kit/furniture/index.ts'
import { painting } from '../../kit/paintings.ts'
import { Vector3 } from 'three'
import { Form, letters, type XYZ } from './form.ts'
import { curtain, eaves, reed, sideCurtains, sideWall, wing } from './monacoGarden.ts'
import { flank, roofLight } from './monacoPlan.ts'

// Principauté de Monaco, Julien Médecin. The front is fitted to A45403,
// the sides to A46149. See monacoGarden.ts. x runs right across the front,
// y = 0 is the ground and z = 0 the wall between the engaged columns.
export const monaco = { half: 6.11, floor: 0.45, bay: 3.24, depth: 12.2, steps: 1.95 }
const { floor } = monaco
const plaster = 0xeaebe8,
  pale = 0xf0f1ee,
  slate = 0x61666a,
  chalk = 0xcfd2cd,
  iron = 0x1b1c1e,
  stone = 0xd6d2c8
// Three cut plaster panels by Joseph Bouchon, copied from A45403.
const panel = { w: 2.28, h: 3.52, foot: 3.3 }
export function sgraffiti() {
  const { w, h, foot } = panel
  const outline: [number, number][] = [
    [-w / 2, 0],
    [w / 2, 0],
    [w / 2, h],
    [-w / 2, h],
  ]
  for (const [i, x] of [-monaco.bay, 0, monaco.bay].entries())
    painting('bouchon-' + (i + 1), outline, x, at(foot), 0.012, { tone: 0x606060, cut: true })
}
const at = (y: number) => floor + y

// Half column between two fillets, all run from the terrace to the cornice.
function shaft(f: Form, x: number, wide = 0.27) {
  f.use('plaster', pale)
  const top = 6.98
  const section = (r: number, cx: number, z: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const p = (k: number): [number, number, Vector3] => {
        const a = -Math.PI / 2 + (k * Math.PI) / n
        return [
          cx + r * Math.sin(a),
          z + r * 0.86 * Math.cos(a),
          new Vector3(Math.sin(a), 0, Math.cos(a)),
        ]
      }
      const [a, b] = [p(i), p(i + 1)]
      f.tri([a[0], floor, a[1]], [b[0], floor, b[1]], [b[0], at(top), b[1]], [a[2], b[2], b[2]])
      f.tri([a[0], floor, a[1]], [b[0], at(top), b[1]], [a[0], at(top), a[1]], [a[2], b[2], a[2]])
    }
  }
  section(wide, x, 0.12, 18)
  for (const s of [-1, 1]) {
    f.box(x + s * (wide + 0.055), floor, 0.03, 0.09, top, 0.16, 0.008)
    section(0.045, x + s * (wide + 0.145), 0.03, 8)
  }
}
// Pale plait on slate, cut as shallow relief.
function plait(f: Form, x: number, y0: number, y1: number, z: number, w: number) {
  const pitch = 0.075,
    n = Math.round((y1 - y0) / pitch)
  f.use('plaster', chalk)
  for (let i = 0; i < n; i++) {
    const y = y0 + (i + 0.2) * pitch
    for (const s of [-1, 1])
      for (const [a, b] of [
        [0.06, 0.24],
        [0.27, 0.45],
      ]) {
        const [l, r] = [x + s * a * w, x + s * b * w]
        const lift = 0.045 * (a < 0.2 ? 1 : 0.4)
        const p: XYZ[] = [
          [l, y + lift, z],
          [r, y + lift + 0.04, z],
          [r, y + lift + 0.062, z],
          [l, y + lift + 0.022, z],
        ]
        if (s < 0) p.reverse()
        f.quad(p[0], p[1], p[2], p[3])
      }
  }
}
// A flat iron ribbon rolled into a spiral, its tail turned to the next one.
function curl(f: Form, x: number, y: number, r: number, way: number, up: number) {
  const n = 20
  f.tube(
    Array.from({ length: n + 1 }, (_, i): XYZ => {
      const t = i / n
      const a = up * (-2.5 + 9.6 * t)
      const q = r * (1.12 - 0.92 * t ** 0.8)
      return [x + way * q * Math.cos(a), y + q * Math.sin(a), 0.006]
    }),
    (t) => 0.0062 - 0.0022 * t,
    4,
  )
}
// One leaf of the iron doors, measured on A45403 at 1.5 mm a pixel. u runs from the
// hinge to the meeting stile. Three diamonds stand on a kicking plate, each tied to
// the outer stile by a small collar, with rolled scrolls in every sharp corner.
const leafOf = { w: 0.742, high: 2.59, foot: 0.28, top: 2.52, middle: 0.445, side: 0.15, meet: 0.7 }
function gateLeaf(f: Form) {
  const { w, high, foot, top, middle, side, meet } = leafOf
  f.use('metal', iron)
  f.box(0.012, 0.02, 0, 0.066, high, 0.045)
  f.box(w - 0.02, 0.02, 0, 0.045, high, 0.045)
  f.box(w / 2, high - 0.055, 0, w, 0.075, 0.045)
  f.box(w / 2, 0.02, 0, w, 0.15, 0.04)
  f.box(w / 2, foot - 0.02, 0, w - 0.05, 0.018, 0.022)
  for (const [u, thick] of [
    [side + 0.02, 0.024],
    [0.295, 0.016],
    [0.336, 0.008],
    [0.555, 0.008],
    [0.598, 0.016],
  ])
    f.box(
      u,
      thick > 0.02 ? 0.15 : foot - 0.01,
      -0.004,
      thick,
      high - (thick > 0.02 ? 0.17 : foot + 0.03),
      0.014,
    )
  const half = (top - foot) / 6
  // Half the height of the flat side by which a diamond meets its collar.
  const flat = 0.055
  const slope = (middle - side) / (half - flat)
  for (let i = 0; i < 6; i++) {
    const point = foot + half * (i % 2 ? i + 1 : i),
      wide = foot + half * (i % 2 ? i : i + 1)
    const to = Math.sign(wide - point)
    f.bar([middle, point, 0.01], [side, wide - to * flat, 0.01], 0.017, 0.014)
    f.bar([middle, point, 0.01], [meet, point + (to * (meet - middle)) / slope, 0.01], 0.017, 0.014)
    // Two scrolls lean on each crossing, one fills the corner at the head and foot.
    for (const s of [-1, 1])
      if (point === foot || Math.abs(point - top) < 0.01)
        curl(f, middle + s * 0.105, point + to * 0.037, 0.031, s, to)
      else curl(f, middle + s * 0.112, point + to * 0.036, 0.034, -s, to)
  }
  for (let i = 0; i < 3; i++) {
    const v = foot + half * (2 * i + 1)
    f.box(side, v - flat - 0.004, 0.01, 0.015, 2 * flat + 0.008, 0.014)
    for (const k of [-1, 0, 1])
      for (const [u, s] of [
        [0.232, 1],
        [0.65, -1],
      ])
        curl(f, u, v + k * 0.073, k ? 0.034 : 0.037, s, k || 1)
    // The collar: a bent strap on the stile and four rods across.
    f.bar([0.045, v - 0.062, 0.01], [0.082, v - 0.032, 0.01], 0.013, 0.014)
    f.bar([0.082, v - 0.034, 0.01], [0.082, v + 0.034, 0.01], 0.013, 0.014)
    f.bar([0.082, v + 0.032, 0.01], [0.045, v + 0.062, 0.01], 0.013, 0.014)
    for (const k of [-1.5, -0.5, 0.5, 1.5])
      f.bar([0.08, v + k * 0.015, 0.01], [side, v + k * 0.015, 0.01], 0.0055, 0.008)
  }
  // Half of the round lock plate sits on each leaf.
  f.slab(
    Array.from({ length: 21 }, (_, k): [number, number] => [
      w - 0.112 * Math.sin((k * Math.PI) / 20),
      1.035 + 0.112 * Math.cos((k * Math.PI) / 20),
    ]),
    0.012,
    0.022,
  )
}
function gate(f: Form, x: number, open: boolean) {
  const half = 0.794,
    high = 2.64
  f.use('metal', iron)
  for (const s of [-1, 1]) f.box(x + s * (half - 0.02), floor, -0.1, 0.04, high, 0.07)
  f.box(x, at(high - 0.04), -0.1, 2 * half, 0.04, 0.07)
  f.at(x - half + 0.045, floor, -0.1, 0, () => gateLeaf(f))
  const right = () => f.at(0, 0, 0, 180, () => gateLeaf(f))
  if (open) f.at(x + half - 0.045, floor, -0.13, 98, right)
  else f.at(x + half - 0.045, floor, -0.1, 0, right)
}
// The hall behind the doors, as far as the three doorways of A45403 show it: pale walls
// and floor, a broad opening under a dark beam to a low room with two curtained windows,
// a long dark table with fruit, a brown case with a palm on each side, and a wicker seat
// by a window at the right. The day comes in by the windows and by the glass roof, which
// the air photographs show. What no doorway shows is left bare.
const room = { side: flank.face - 0.6, back: -7.25, gap: 1.6, head: 2.79 }
function salon(f: Form) {
  const { side, back, gap, head } = room
  const { face, back: rear, front, top } = flank.wing
  const wall = 0xd0c8b4
  f.use('stone', 0xcdc4b1)
  f.box(0, floor - 0.06, (back - 0.1) / 2 - 0.05, 2 * side + 0.2, 0.06, -back + 0.1)
  f.box(0, floor - 0.06, (front + rear) / 2, 2 * face - 0.3, 0.06, front - rear - 0.1)
  f.use('plaster', wall)
  // The river wall in the colour of the room, with the white of the front on its outside.
  const outer = flank.face - 0.05
  for (const [tint, z, thick] of [
    [wall, -7.36, 0.22],
    [plaster, -7.485, 0.03],
  ]) {
    f.use('plaster', tint)
    for (const s of [-1, 1]) f.box((s * (gap + outer)) / 2, 0, z, outer - gap, flank.eave.y, thick)
    f.box(0, 3.02, z, 2 * gap + 0.1, flank.eave.y - 3.02, thick)
  }
  f.use('wood', 0x3d2a1e)
  f.box(0, head, -7.375, 2 * gap, 0.23, 0.29, 0.01)
  // Long table with fruit.
  f.use('wood', 0x35241a)
  f.box(0, at(0.4), -5, 2.7, 0.055, 0.85, 0.01)
  f.box(0, at(0.31), -5, 2.5, 0.09, 0.7)
  for (const x of [-1.2, 1.2])
    for (const z of [-5.34, -4.66]) f.box(x, floor, z, 0.075, 0.32, 0.075, 0.01)
  for (let i = 0; i < 26; i++) {
    const heap = [-0.75, -0.1, 0.55][i % 3]
    const a = i * 2.4,
      r = 0.2 * Math.sqrt(f.random())
    f.use('stone', [0xc8622a, 0xb5451f, 0xd08a34][i % 3], f.vary(0.12))
    const lift = 0.09 * (1 - r / 0.2)
    f.lathe(
      heap + r * Math.cos(a),
      -5 + r * Math.sin(a),
      Array.from({ length: 7 }, (_, k): [number, number] => [
        at(0.455) + lift + 0.036 * (1 - Math.cos((k * Math.PI) / 6)),
        0.037 * Math.sin((k * Math.PI) / 6) + 0.0005,
      ]),
      9,
    )
  }
  for (const s of [-1, 1]) {
    const [x, z] = [s * 3.45, -5.2]
    f.use('wood', 0x4d3020)
    f.box(x, floor, z, 0.62, 0.09, 0.5, 0.008)
    f.box(x, floor + 0.09, z, 0.56, 1.72, 0.45, 0.008)
    f.box(x, at(1.81), z, 0.64, 0.07, 0.52, 0.012)
    for (const y of [0.16, 1.0]) f.box(x, at(y), z + 0.228, 0.44, 0.72, 0.012, 0.006)
    jar(f, x, at(1.88), z, 0.42, 0.55, 0x8a5a40)
    fronds(f, x, at(2.12), z, 11, 0.95)
  }
  // Low plants against the window wall on both sides.
  for (const [x, z, h] of [
    [4.95, -4.3, 0.75],
    [4.85, -5.4, 0.9],
    [-4.6, -4.4, 0.7],
    [-4.0, -4.9, 0.6],
  ]) {
    jar(f, x, floor, z, 0.4, 0.55, 0x8a5a40)
    swords(f, x, at(0.27), z, 60, h, 0.45)
  }
  wickerSeat(f, 4.35, -4.6)
  // The low room behind.
  f.use('plaster', wall)
  const wallTo = (z: number, pieces: [number, number, number, number][], tone: number) => {
    f.use('plaster', tone)
    for (const [x0, x1, y0, y1] of pieces) f.box((x0 + x1) / 2, y0, z, x1 - x0, y1 - y0, 0.25)
  }
  const { sill, lintel, openings } = rearWindows
  const [l, r] = openings
  wallTo(
    rear + 0.125,
    [
      [-face, l[0], 0, top - 0.06],
      [l[1], r[0], 0, top - 0.06],
      [r[1], face, 0, top - 0.06],
      ...openings.flatMap(([a, b]): [number, number, number, number][] => [
        [a, b, 0, sill],
        [a, b, lintel, top - 0.06],
      ]),
    ],
    plaster,
  )
}
// Two windows towards the river, seen from inside through the middle door.
const rearWindows = {
  sill: 0.95,
  lintel: 3,
  openings: [
    [-1.32, -0.05],
    [0.52, 1.79],
  ] as [number, number][],
}
function rearFrames(f: Form) {
  const { sill, lintel, openings } = rearWindows
  const z = flank.wing.back + 0.12
  for (const [a, b] of openings) {
    const [x, w] = [(a + b) / 2, b - a]
    f.use('stone', stone)
    f.box(x, sill - 0.05, flank.wing.back + 0.05, w + 0.12, 0.06, 0.24, 0.008)
    f.use('wood', 0x7f6248)
    for (const e of [-1, 0, 1])
      f.standing(() => f.box(x + e * (w / 2 - 0.03), sill, z, 0.06, lintel - sill, 0.06, 0.006))
    for (const y of [sill, lintel - 0.06]) f.box(x, y, z, w - 0.12, 0.06, 0.056, 0.006)
    f.use('pane', 0xdfe6e2)
    f.quad(
      [x + w / 2, sill, z - 0.01],
      [x - w / 2, sill, z - 0.01],
      [x - w / 2, lintel, z - 0.01],
      [x + w / 2, lintel, z - 0.01],
    )
  }
}
// Cloth in the windows, apart from the walls because the day comes through it. The
// middle door shows a rust one drawn over half of its window and a rose one over the
// whole of the other. The side doors show yellow ones, A46149 the same from outside.
export function monacoCurtains() {
  const f = new Form(641)
  for (const s of [-1, 1]) sideCurtains(f, s)
  const z = flank.wing.back + 0.32
  const [y0, y1] = [rearWindows.sill - 0.05, 3.1]
  f.at(0, 0, 0, 0, () => {
    curtain(f, -0.3, z, 0.62, y0, y1, 1, 0xb5653c)
    curtain(f, 1.15, z, 1.45, y0, y1, 2, 0xc99a8c)
  })
  return f
}
// Palm leaves: an arching rib with narrow leaflets hanging from both sides.
function fronds(f: Form, x: number, y: number, z: number, count: number, length: number) {
  for (let i = 0; i < count; i++) {
    const a = i * 2.399963,
      rise = 0.45 + 0.85 * f.random(),
      l = length * (0.75 + 0.35 * f.random())
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const p = (t: number): XYZ => {
      const out = l * t * Math.cos(rise)
      return [x + c * out, y + l * t * Math.sin(rise) - 0.75 * l * t * t, z + s * out]
    }
    f.use('leaf', [0x4f6535, 0x5f7743, 0x43582e][i % 3], f.vary(0.15))
    f.tube([p(0), p(0.25), p(0.5), p(0.75), p(1)], (t) => 0.007 - 0.005 * t, 4)
    for (let k = 3; k < 22; k++) {
      const t = k / 22
      const q = p(t),
        reach = 0.3 * length * Math.sin(Math.PI * Math.min(1, 0.15 + 0.85 * t)) + 0.05
      for (const e of [-1, 1]) {
        const tip: XYZ = [
          q[0] + c * 0.4 * reach - e * s * reach,
          q[1] - 0.35 * reach,
          q[2] + s * 0.4 * reach + e * c * reach,
        ]
        const w = 0.011
        f.tri([q[0] - c * w, q[1], q[2] - s * w], [q[0] + c * w, q[1], q[2] + s * w], tip)
      }
    }
  }
}
// A low seat of split cane whose side sweeps up from the foot to the back, with a pale
// cushion. The open door shows it from its side.
function wickerSeat(f: Form, x: number, z: number) {
  const n = 14
  const rim = (t: number) => 0.44 + (0.42 * Math.max(0, t - 0.25) ** 1.6) / 0.75 ** 1.6
  const u = (t: number) => x - 0.62 + 1.2 * t
  f.use('weave', 0x4b3524)
  for (const s of [-1, 1])
    for (let i = 0; i < n; i++) {
      const [a, b] = [i / n, (i + 1) / n]
      const w = z + s * 0.36
      const face = [
        [u(a), at(0.08), w],
        [u(b), at(0.08), w],
        [u(b), at(rim(b)), w],
        [u(a), at(rim(a)), w],
      ] as XYZ[]
      f.quad(face[0], face[1], face[2], face[3])
      f.quad(face[1], face[0], face[3], face[2])
    }
  f.box(x + 0.57, at(0.08), z, 0.05, rim(1) - 0.08, 0.72, 0.01)
  f.box(x - 0.6, at(0.08), z, 0.05, rim(0) - 0.08, 0.72, 0.01)
  f.box(x, at(0.3), z, 1.15, 0.05, 0.7)
  for (const s of [-1, 1])
    f.tube(
      Array.from({ length: n + 1 }, (_, i): XYZ => [u(i / n), at(rim(i / n)), z + s * 0.36]),
      0.02,
      7,
    )
  for (const e of [-0.55, 0.55])
    for (const s of [-1, 1]) f.box(x + e, floor, z + s * 0.32, 0.05, 0.1, 0.05)
  f.use('plaster', 0xcfc9ae)
  f.box(x - 0.08, at(0.35), z, 0.95, 0.13, 0.62, 0.05)
  f.at(x + 0.42, at(0.45), z, 0, () => f.box(0, 0, 0, 0.16, 0.42, 0.56, 0.06))
}
// Sword leaves for the yucca and dracaena in the garden jars.
function swords(f: Form, x: number, y: number, z: number, count: number, length: number, arch: number) {
  for (let i = 0; i < count; i++) {
    const a = i * 2.399963,
      rise = 0.15 + 1.25 * f.random(),
      l = length * (0.65 + 0.45 * f.random())
    f.use('leaf', [0x5f7443, 0x76884f, 0x4b6038][i % 3], f.vary(0.15))
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const p = (t: number): XYZ => {
      const out = l * t * Math.cos(rise) * (1 + 0.1 * t),
        up = l * t * Math.sin(rise) - arch * l * t * t
      return [x + c * out, y + up, z + s * out]
    }
    for (let k = 0; k < 5; k++) {
      const [t, T] = [k / 5, (k + 1) / 5]
      const wide = (q: number) => 0.026 * (0.5 + 1.4 * q) * (1 - q) ** 0.6 + 0.002
      const [a0, b0] = [p(t), p(T)]
      f.quad(
        [a0[0] - s * wide(t), a0[1], a0[2] + c * wide(t)],
        [a0[0] + s * wide(t), a0[1], a0[2] - c * wide(t)],
        [b0[0] + s * wide(T), b0[1], b0[2] - c * wide(T)],
        [b0[0] - s * wide(T), b0[1], b0[2] + c * wide(T)],
      )
    }
  }
}
function jar(f: Form, x: number, y: number, z: number, scale: number, wide = scale, colour = 0xb68a69) {
  f.use('stone', colour)
  f.lathe(
    x,
    z,
    [
      [0, 0.125],
      [0.02, 0.145],
      [0.1, 0.225],
      [0.19, 0.275],
      [0.28, 0.29],
      [0.37, 0.272],
      [0.47, 0.23],
      [0.57, 0.19],
      [0.63, 0.178],
      [0.655, 0.192],
      [0.675, 0.19],
      [0.675, 0.158],
      [0.56, 0.15],
      [0.56, 0],
    ].map(([h, r]) => [y + h * scale, r * wide]),
    30,
  )
}
function tallJar(f: Form, x: number, y: number, z: number) {
  f.use('stone', 0xb89882)
  f.lathe(
    x,
    z,
    [
      [0, 0.2],
      [0.02, 0.225],
      [0.12, 0.27],
      [0.28, 0.305],
      [0.45, 0.315],
      [0.58, 0.295],
      [0.68, 0.25],
      [0.745, 0.222],
      [0.775, 0.226],
      [0.79, 0.262],
      [0.83, 0.265],
      [0.835, 0.225],
      [0.7, 0.2],
      [0.7, 0],
    ].map(([h, r]) => [y + h, r * 0.82]),
    34,
  )
}
// Bent iron armchairs by the eastern chestnut, at the left of the plate.
export function monacoChairs() {
  chair('arm', -4.32, 6.05, 338, 0)
  chair('arm', -3.62, 6.45, 352, 0)
  chair('arm', -5.02, 6.3, 20, 0)
}

// Three gabled lights side by side behind a broad pale rim, with a dark gutter
// all round, as the aerial photograph of 24 May 1925 shows them. Their glass
// reads as bright as the plaster, so it is taken as whitened. The bars are
// inferred.
function skylights(f: Form) {
  const under = flank.eave.y
  // A raised rim stands over the walls, inside the eave, as both air photographs show. Its
  // height is inferred: from the ground it stays hidden.
  const y = under + 0.34
  const [inner, near, far] = [flank.face - 0.18, -0.06, flank.back + 0.12]
  f.use('plaster', pale)
  for (const s of [-1, 1])
    f.box(s * (inner + 0.09), under + 0.2, (near + far) / 2, 0.18, 0.58, near - far + 0.36, 0.012)
  for (const z of [near + 0.09, far - 0.09])
    f.box(0, under + 0.2, z, 2 * inner + 0.02, 0.58, 0.18, 0.012)
  const { half: a, near: b, far: c } = roofLight
  f.use('zinc', 0x4c5254)
  f.box(0, y - 0.03, (near + b) / 2, 2 * inner, 0.042, near - b)
  f.box(0, y - 0.03, (far + c) / 2, 2 * inner, 0.042, c - far)
  for (const s of [-1, 1]) f.box((s * (a + inner)) / 2, y - 0.03, (b + c) / 2, inner - a, 0.042, b - c)
  const { span, rise, foot } = gable
  for (const x of [-span / 2, span / 2]) f.box(x, y - 0.03, (b + c) / 2, 0.1, 0.042, b - c)
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * span
    const long = b - c,
      n = Math.round(long / 0.62)
    for (const s of [-1, 1]) {
      const at = (t: number, z: number, lift = 0): XYZ => [
        x + s * (span / 2 - 0.05) * (1 - t),
        foot + rise * t + lift,
        z,
      ]
      f.use('zinc', 0x7b8385)
      f.box(x + s * (span / 2 - 0.05), y, (b + c) / 2, 0.05, 0.21, long)
      for (let k = 0; k < n; k++) {
        const p = b - (long * k) / n
        f.use('metal', 0xb9bebb)
        f.bar(at(0, p, 0.012), at(1, p, 0.012), 0.03, 0.03)
      }
      f.bar(at(0, c, 0.012), at(1, c, 0.012), 0.03, 0.03)
    }
    f.use('zinc', 0x8d9597)
    f.box(x, foot + rise - 0.01, (b + c) / 2, 0.16, 0.045, long + 0.06, 0.012)
    f.use('plaster', plaster)
    for (const [z, s] of [
      [b, 1],
      [c, -1],
    ]) {
      const g: XYZ[] = [
        [x - span / 2 + 0.05, y, z],
        [x + span / 2 - 0.05, y, z],
        [x + span / 2 - 0.05, foot, z],
        [x - span / 2 + 0.05, foot, z],
      ]
      const top: XYZ = [x, foot + rise, z]
      if (s > 0) {
        f.quad(g[0], g[1], g[2], g[3])
        f.tri(g[3], g[2], top)
      } else {
        f.quad(g[1], g[0], g[3], g[2])
        f.tri(g[2], g[3], top)
      }
      // The same gable from inside. Without it the hall saw the bare sky there.
      const [p, q, r, t, peak] = [...g, top].map(([u, v, w]): XYZ => [u, v, w - s * 0.02])
      if (s > 0) {
        f.quad(q, p, t, r)
        f.tri(r, t, peak)
      } else {
        f.quad(p, q, r, t)
        f.tri(t, r, peak)
      }
    }
  }
}
const gable = { span: (2 * roofLight.half) / 3, rise: 0.62, foot: flank.eave.y + 0.54 }
// The whitened glass of the three lights, apart from the roof because the day comes
// through it. `under` is what the hall sees of it.
export function monacoRoofGlass(under = false) {
  const f = new Form(642)
  const { near: b, far: c } = roofLight
  const { span, rise, foot } = gable
  const n = Math.round((b - c) / 0.62)
  for (let i = 0; i < 3; i++)
    for (const s of [-1, 1])
      for (let k = 0; k < n; k++) {
        const at = (t: number, z: number, lift = 0): XYZ => [
          (i - 1) * span + s * (span / 2 - 0.05) * (1 - t),
          foot + rise * t + lift - (under ? 0.03 : 0),
          z,
        ]
        const [p, q] = [b - ((b - c) * k) / n, b - ((b - c) * (k + 1)) / n]
        f.use('plaster', under ? 0x5c5e5a : 0xe4e6e0, f.vary(0.045))
        for (const [t, u] of [
          [0, 0.5],
          [0.5, 1],
        ]) {
          const e = t ? 0 : 0.008
          if (s > 0 !== under) f.quad(at(t, p, e), at(t, q, e), at(u, q), at(u, p))
          else f.quad(at(t, q, e), at(t, p, e), at(u, p), at(u, q))
        }
      }
  return f
}
export function monacoPavilion() {
  const f = new Form(64)
  const { half, bay, steps } = monaco
  const top = flank.eave.y - floor
  const [door, high] = [0.794, 2.64]
  // Shell around the open salon.
  f.use('plaster', plaster)
  for (const s of [-1, 1]) {
    sideWall(f, s)
    f.box((s * (bay + door + 5.9)) / 2, 0, -0.1, 5.9 - bay - door, at(high), 0.2)
    f.box(s * (bay / 2), 0, -0.1, bay - 2 * door, at(high), 0.2)
    // The angle stands forward as a pier. Three reeds turn round it, thickest at the corner,
    // as the side (A46149) and the front (A45403) both show.
    f.use('plaster', pale)
    f.box(s * 5.815, 0, 0.065, 0.23, flank.eave.y, 0.53, 0.01)
    for (const [z, r, x] of [
      [-0.025, 0.04, 5.93],
      [0.125, 0.076, 5.915],
      [0.31, 0.088, 5.95],
    ])
      reed(f, s * x, z, r, flank.eave.y)
    // The lower wall beside the door is sunk by a finger, up to the height of the lintel.
    f.box(s * 5.55, at(2.24), 0.004, 0.3, top - 2.24, 0.02, 0.004)
    f.use('plaster', plaster)
  }
  f.box(0, at(high), -0.1, 11.8, top - high, 0.2)
  salon(f)
  rearFrames(f)
  for (const x of [-1.5 * bay, -0.5 * bay, 0.5 * bay, 1.5 * bay]) shaft(f, x)
  for (const [i, x] of [-bay, 0, bay].entries()) {
    // The incised panel hangs under this shallow frame. See sgraffiti().
    const [w, y1] = [panel.w / 2, at(panel.foot + panel.h)]
    f.use('plaster', pale)
    f.box(x, y1, 0.04, 2 * w + 0.1, 0.1, 0.12, 0.01)
    // Slate board with one plaited line.
    f.use('plaster', slate)
    f.box(x, at(3.04), 0.13, 2.514, 0.26, 0.26, 0.012)
    f.use('plaster', chalk)
    for (let k = 0; k < 62; k++) {
      const u = x - 1.23 + (k + 0.5) * 0.0397,
        y = at(3.1)
      f.quad(
        [u - 0.016, y, 0.262],
        [u - 0.004, y, 0.262],
        [u + 0.016, y + 0.022, 0.262],
        [u + 0.004, y + 0.022, 0.262],
      )
      f.quad(
        [u + 0.004, y - 0.022, 0.262],
        [u + 0.016, y - 0.022, 0.262],
        [u - 0.004, y, 0.262],
        [u - 0.016, y, 0.262],
      )
    }
    // Plaited jambs and the reeded reveal around the grille.
    for (const s of [-1, 1]) {
      const u = x + s * 1.02
      f.use('plaster', slate)
      f.box(u, floor, 0.07, 0.27, 3.04, 0.14, 0.008)
      plait(f, u, at(0.06), at(2.62), 0.1425, 0.27)
      f.use('plaster', chalk)
      f.box(u, at(2.66), 0.14, 0.27, 0.035, 0.012)
      f.use('plaster', pale)
      for (let k = 0; k < 3; k++)
        f.box(x + s * (door + 0.02 + k * 0.034), floor, 0.03 + k * 0.012, 0.026, high, 0.05, 0.006)
    }
    f.use('plaster', pale)
    f.box(x, at(high), 0.02, 1.77, 0.42, 0.06)
    for (let k = 0; k < 34; k++) f.box(x - 0.86 + k * 0.052, at(high + 0.01), 0.055, 0.02, 0.4, 0.014)
    if (i === 1) {
      // Grimaldi shield between two draped supporters.
      f.use('stone', 0xeee7d6)
      f.box(x, at(2.72), 0.075, 0.27, 0.27, 0.02)
      f.use('stone', 0x9e3b2f)
      for (let a = 0; a < 5; a++)
        for (let b = 0; b < 5; b++) {
          const [u, v] = [x - 0.108 + a * 0.054, at(2.747) + b * 0.054]
          f.slab(
            [
              [u, v - 0.027],
              [u + 0.027, v],
              [u, v + 0.027],
              [u - 0.027, v],
            ],
            0.086,
            0.006,
          )
        }
      f.use('stone', 0x5a4636)
      for (const s of [-1, 1]) {
        f.box(x + s * 0.27, at(2.71), 0.075, 0.09, 0.29, 0.03, 0.01)
        f.box(x + s * 0.29, at(2.98), 0.075, 0.15, 0.05, 0.035, 0.01)
        f.bar([x + s * 0.24, at(2.93), 0.085], [x + s * 0.14, at(2.84), 0.085], 0.03, 0.02)
      }
      f.tube(
        [
          [x - 0.33, at(2.7), 0.085],
          [x - 0.15, at(2.68), 0.09],
          [x, at(2.655), 0.09],
          [x + 0.15, at(2.68), 0.09],
          [x + 0.33, at(2.7), 0.085],
        ],
        0.016,
        6,
      )
    } else {
      f.use('plaster', pale)
      f.box(x, at(2.77), 0.062, 1.34, 0.15, 0.02)
      f.use('metal', slate)
      for (const y of [2.768, 2.918]) f.box(x, at(y), 0.07, 1.34, 0.008, 0.012)
      letters(f, i ? 'DE MONACO' : 'PRINCIPAUTE', x, at(2.785), 0.074, 1.26, 0.112, 0.014, 0.008)
    }
    gate(f, x, i === 2)
  }
  // A shallow band closes the wall under the eave.
  f.use('plaster', pale)
  f.box(0, at(6.96), 0.02, 11.6, top - 6.96, 0.4, 0.012)
  eaves(f, bay)
  skylights(f)
  wing(f)
  // Terrace and two treads of long slabs, each with its nose over the riser below, and
  // the blocks that carry the jars. The joints are those of A45403.
  const slab = 0.055
  for (let i = 0; i < 3; i++) {
    const y = (floor * (3 - i)) / 3,
      front = 1.3 + i * 0.32,
      back = i ? front - 0.42 : -0.03,
      long = 2 * half - 0.5
    f.use('stone', 0xc9c2b1)
    f.box(0, 0, (front - 0.035 + back) / 2, long, y - slab, front - 0.035 - back)
    const cuts = [-long / 2, -4.03, -2.42, -0.8, 0.8, 2.42, 4.03, long / 2]
    for (let k = 1; k < cuts.length; k++) {
      f.use('stone', stone, f.vary(0.05))
      f.box(
        (cuts[k] + cuts[k - 1]) / 2,
        y - slab,
        (front + back) / 2,
        cuts[k] - cuts[k - 1] - 0.005,
        slab,
        front - back,
        0.008,
      )
    }
  }
  for (const x of [-bay / 2, bay / 2]) {
    // Two stones side by side under one slab.
    f.use('stone', stone)
    f.box(x - 0.09, 0, 1.38, 0.495, floor - 0.03, 1.2, 0.008)
    f.use('stone', stone, 0.96)
    f.box(x + 0.25, 0, 1.38, 0.175, floor - 0.03, 1.2, 0.008)
    f.use('stone', stone)
    f.box(x, floor - 0.03, 1.38, 0.76, 0.06, 1.28, 0.01)
    jar(f, x, floor + 0.03, 1.68, 0.98, 1.02, x < 0 ? 0xb08a72 : 0x94694f)
  }
  for (const s of [-1, 1]) {
    f.use('stone', stone)
    f.box(s * (half - 0.35), 0, 1.35, 1.5, floor + 0.02, 1.4, 0.012)
    // Tall straight-sided jars with long arching leaves. A46149 also shows the eastern one.
    const x = s * 5.38
    tallJar(f, x, floor + 0.02, 1.35)
    swords(f, x, floor + 0.82, 1.35, 130, 0.95, 0.75)
    if (s < 0) continue
    // The western bed is seen only at its edge, in A45403.
    f.use('wood', 0x54483a)
    f.tube(
      [
        [half + 0.9, 0, 0.5],
        [half + 0.95, 1.2, 0.45],
        [half + 0.85, 2.3, 0.4],
      ],
      0.045,
      8,
    )
    swords(f, half + 0.85, 2.3, 0.4, 90, 0.85, 0.35)
    for (let k = 0; k < 5; k++)
      swords(f, half + 0.7 + 0.35 * k, 0.05, 1.6 + 0.4 * (k % 2), 26, 0.7, 0.35)
  }
  return f
}
