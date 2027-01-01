import { Form, type XYZ } from './form.ts'
import { paper } from '../../kit/paintings.ts'
import { holland } from './netherlandsPlan.ts'
import { lion } from './netherlandsArms.ts'

// The hall of the Dutch pavilion, from the two photographs of its interior and
// the description in M.-T. van Thoor's article: rosewood boards, a cove of
// glass, a podium with a sofa, benches, cupboards, iron screens and three
// carpets. The prints are too coarse to copy the patterns of carpets and tapestry or
// the two sculptures, so the first are plain and the second are left out.
const rosewood = 0x7a4830,
  dark = 0x3a2c27,
  pale = 0xd0c4aa,
  gold = 0xb39a5c

export function dutchHall() {
  const f = new Form(1967)
  f.at(0, holland.lift, 0, 0, () => {
    shell(f)
    front(f)
    podium(f)
    furniture(f)
    carpets(f)
  })
  return f
}
const y0 = holland.floor
function shell(f: Form) {
  const { half, front: Z, back } = holland.hall
  const wing = -8.06
  // Dark under the joints, or the ground outside would show through them.
  f.use('wood', 0x2a1d14)
  f.quad(
    [-half, y0 - 0.004, Z],
    [half, y0 - 0.004, Z],
    [half, y0 - 0.004, back],
    [-half, y0 - 0.004, back],
  )
  // Parquet round the edge, darker linoleum with cream bands in the middle.
  f.use('wood', 0x7d5b3e)
  const plank = 0.11
  for (let k = 0; k * plank < 2 * half; k++) {
    f.paint(0x7a583c, f.vary(0.12))
    const x = -half + k * plank
    f.quad(
      [x, y0, Z],
      [x + plank - 0.002, y0, Z],
      [x + plank - 0.002, y0, back],
      [x, y0, back],
      [Z, k * 0.4, Z, k * 0.4 + 0.1, back, k * 0.4 + 0.1, back, k * 0.4],
    )
  }
  f.use('metal', 0x35302e)
  f.box(0, y0, -3.75, 6.3, 0.004, 6.5)
  f.use('metal', 0xb3a88e)
  for (const s of [-1, 1])
    for (let k = 0; k < 3; k++) {
      f.box(s * (2.55 + 0.17 * k), y0 + 0.0005, -3.75, 0.06, 0.005, 6.3)
      if (!k) f.box(0, y0 + 0.0005, -3.75 + s * 3.0, 5.0, 0.005, 0.06)
    }
  // Boards of rosewood, each lapping the next and edged in a paler tone, then a
  // plain band up to the sloping lights.
  const boards = (along: 'x' | 'z', at: number, from: number, to: number, out: number, top = 2.05) => {
    const n = 9,
      h = (top - y0) / n
    const mid = (from + to) / 2,
      long = to - from
    for (let i = 0; i < n; i++) {
      const y = y0 + i * h
      const put = (off: number, yy: number, tall: number, thick: number) =>
        along === 'x'
          ? f.box(mid, yy, at + out * off, long, tall, thick, 0.003)
          : f.box(at + out * off, yy, mid, thick, tall, long, 0.003)
      f.use('wood', rosewood, f.vary(0.1))
      put(0.03, y, h - 0.02, 0.05)
      f.use('wood', 0x9a7452)
      put(0.036, y + h - 0.026, 0.02, 0.06)
    }
    f.use('wood', 0x68402c)
    if (along === 'x') f.box(mid, top, at + out * 0.02, long, 2.72 - top, 0.05)
    else f.box(at + out * 0.02, top, mid, 0.05, 2.72 - top, long)
  }
  for (const s of [-1, 1]) {
    boards('z', s * (half + 0.03), wing, Z, -s)
    // Beside the door, below the big window.
    const [a, b] = s > 0 ? [0.98, half] : [-half, -0.98]
    boards('x', Z + 0.03, a, b, -1, 1.5)
    f.use('wood', dark)
    f.box(s * 4.35, 2.72, Z - 0.2, 0.74, 1.6, 0.06)
    // Cloakroom and office stand on both sides of the podium.
    f.use('wood', 0x583828)
    const [c, d] = [2.62, half]
    f.box((s * (c + d)) / 2, y0, wing - 0.03, d - c, 4.1, 0.08)
    f.box(s * c, y0, (wing + back) / 2, 0.08, 4.1, wing - back)
    f.use('wood', rosewood)
    f.box((s * (c + d)) / 2 + s * 0.35, y0, wing + 0.02, 0.86, 2.1, 0.05, 0.006)
    f.use('metal', gold)
    f.box((s * (c + d)) / 2 + s * 0.02, y0 + 1.02, wing + 0.055, 0.12, 0.02, 0.03, 0.004)
  }
  // Plaster under the roof: a level cove above the glass, then steep slopes
  // that end in the light from the kink of the roof.
  // The rear wall stands before the end of the roof's tiles, 2 cm thick about the gable's face.
  const last = back - 0.11
  const cove = 4.31,
    rim = 8.6
  f.use('plaster', pale)
  // The level part is a ring, open in the middle.
  const [X, x, N, n] = [4.75, 4.05, 0.84, -1.0]
  f.quad([-X, cove, n], [X, cove, n], [X, cove, N], [-X, cove, N])
  for (const s of [-1, 1]) {
    const [a, b] = s > 0 ? [x, X] : [-X, -x]
    f.quad([a, cove, last], [b, cove, last], [b, cove, n], [a, cove, n])
  }
  // The slopes start behind the edge of the cove, so that no light shows between.
  slopes(f, x + 0.06, n + 0.06, cove + 0.012, 2.6, -1.95, rim, last - 0.02)
  // Ceiling of the cap above the strip of glass.
  f.use('plaster', 0xd8d2c2)
  f.quad([-2.72, 10.0, back], [2.72, 10.0, back], [2.72, 10.0, 0.36], [-2.72, 10.0, 0.36])
  // Rear wall above the stained glass, and the thin post that runs up it.
  f.use('plaster', 0xa89a82)
  f.quad([-4.4, 4.12, last], [4.4, 4.12, last], [2.75, 10, last], [-2.75, 10, last])
  f.use('wood', dark)
  f.box(0, y0, back + 0.02, 0.17, 9.6, 0.17, 0.006)
  f.box(0, 4.0, back - 0.06, 5.2, 0.16, 0.16, 0.006)
}
// Undersides, facing into the room.
function slopes(
  f: Form,
  x: number,
  z: number,
  y: number,
  X: number,
  Z: number,
  Y: number,
  back: number,
) {
  f.use('plaster', pale)
  f.quad([x, y, z], [-x, y, z], [-X, Y, Z], [X, Y, Z])
  f.quad([x, y, back], [x, y, z], [X, Y, Z], [X, Y, back])
  f.quad([-x, y, z], [-x, y, back], [-X, Y, back], [-X, Y, Z])
}

function front(f: Form) {
  const { front: Z } = holland.hall
  const clear = holland.porch.clear
  // Frame of the inner doors, and the two leaves opened into the room.
  f.use('wood', dark)
  for (const s of [-1, 1]) f.box(s * (clear + 0.09), y0, Z + 0.08, 0.17, 2.75, 0.5, 0.008)
  f.box(0, y0 + 2.2, Z + 0.08, 2 * clear + 0.36, 0.55, 0.5, 0.008)
  for (const s of [-1, 1])
    f.at(s * (clear - 0.01), y0 + 0.01, Z - 0.17, s * 82, () => {
      const w = -s * 0.415
      f.use('wood', 0x3b4a70)
      for (const e of [-1, 1]) f.box(w + e * 0.37, 0, 0, 0.09, 2.16, 0.045, 0.004)
      f.box(w, 0, 0, 0.7, 0.3, 0.045, 0.004)
      f.box(w, 2.06, 0, 0.7, 0.1, 0.045, 0.004)
      f.use('metal', 0xd0a02f)
      for (const e of [-1, 1]) f.box(w + e * 0.315, 0.3, 0, 0.018, 1.76, 0.05)
      f.box(w, 0.3, 0, 0.62, 0.018, 0.05)
      f.box(w, 2.045, 0, 0.62, 0.018, 0.05)
      f.box(w - 0.0, 0.95, 0.045, 0.6, 0.025, 0.025, 0.006)
      f.use('pane', 0xdfe6e6)
      f.quad([w - 0.31, 0.31, 0], [w + 0.31, 0.31, 0], [w + 0.31, 2.05, 0], [w - 0.31, 2.05, 0])
    })
  // Arms of the Netherlands above the door, held by two lions.
  f.at(0, 0, Z - 0.18, 180, () => {
    f.use('wood', 0x33425e)
    f.box(0, y0 + 2.26, 0, 1.5, 0.43, 0.03, 0.004)
    f.use('metal', 0x28499a)
    f.slab(
      [
        [-0.15, 2.88],
        [-0.15, 2.72],
        [0, 2.56],
        [0.15, 2.72],
        [0.15, 2.88],
      ],
      0.015,
      0.02,
    )
    const put = (x: number, y: number, z: number): XYZ => [x, y, -z]
    lion(f, (x, y, z) => put(0.8 * x, y, z), 0, 2.6, 0.24, 0xc99b32, 1, 0.045)
    for (const s of [-1, 1])
      lion(f, (x, y, z) => put(x + s * 0.38, y, z), 0, 2.55, 0.34, 0xc99b32, -s, 0.03)
    f.use('metal', 0xc99b32)
    for (let i = -2; i <= 2; i++) f.box(i * 0.05, 2.89, 0.02, 0.03, 0.06 - 0.008 * Math.abs(i), 0.02)
  })
  // Pierced iron screens before the glass on both sides.
  for (const s of [-1, 1]) {
    const [a, b] = [1.35, 3.05]
    f.use('metal', 0x191a1c)
    for (const x of [a, b]) f.box(s * x, 1.5, Z - 0.1, 0.05, 2.2, 0.05, 0.004)
    for (const y of [1.55, 3.6]) f.box((s * (a + b)) / 2, y, Z - 0.1, b - a, 0.05, 0.05, 0.004)
    const n = 8,
      m = 10
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const x = s * (a + ((i + 0.5) * (b - a)) / n),
          y = 1.6 + ((j + 0.5) * 2.0) / m
        const r = 0.082
        // Interlocking hooks, turned by a quarter from one to the next.
        const q = ((i + 2 * j) % 4) * (Math.PI / 2)
        const pts: XYZ[] = []
        for (let k = 0; k <= 9; k++) {
          const u = q + (k / 9) * 4.4,
            w = r * (1 - 0.055 * k)
          pts.push([x + w * Math.cos(u), y + w * Math.sin(u), Z - 0.1])
        }
        f.tube(pts, 0.011, 5)
        if (i) f.box(x - (s * (b - a)) / n / 2, y - 0.1, Z - 0.1, 0.012, 0.2, 0.014)
      }
  }
}

function podium(f: Form) {
  const back = holland.hall.back
  const top = y0 + 0.3
  f.use('wood', 0x4a2e22)
  f.box(0, y0, (-8.3 + back) / 2, 5.16, 0.3, -8.3 - back, 0.006)
  f.use('wood', 0x8a6a4a)
  f.box(0, y0 + 0.27, -8.29, 5.16, 0.035, 0.05, 0.006)
  // Gold-coloured sheets round it, with fine dark joints: the board behind lies just below their faces.
  // Their edges stay sharp: a bevel above the eye catches the sun as a dashed line.
  f.use('wood', 0x1c1410)
  f.box(0, top, back - 0.019, 5.1, 2.36 - top, 0.02)
  for (let i = 0; i < 8; i++) {
    f.use('zinc', gold, f.vary(0.08))
    f.box(-2.24 + 0.64 * i, top, back - 0.02, 0.632, 1.98 - top + 0.4, 0.03)
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 2; i++) {
      f.use('zinc', gold, f.vary(0.08))
      f.box(s * 2.56, top, -8.36 - 0.6 * i - 0.2, 0.03, 1.8, 0.55)
    }
  // Sofa in two halves of pale green metallised concrete about a column.
  const Z = -7.55
  for (const s of [-1, 1]) {
    const x = s * 0.96
    f.use('zinc', 0x8fa78c)
    f.box(x, y0 + 0.14, Z, 1.56, 0.14, 0.72, 0.03)
    f.box(x, y0 + 0.14, Z - 0.38, 1.56, 0.86, 0.12, 0.02)
    f.box(s * 1.74, y0 + 0.14, Z - 0.05, 0.1, 0.55, 0.75, 0.02)
    f.use('wood', dark)
    for (let k = 0; k < 6; k++) f.box(x - 0.65 + 0.26 * k, y0, Z + 0.05, 0.06, 0.15, 0.5)
    // Jaap Gidding's tapestry covered it. Its pattern can't be read, so the wool is plain.
    f.use('leaf', 0x7a3a34)
    f.box(x, y0 + 0.28, Z + 0.02, 1.5, 0.13, 0.66, 0.05)
    f.box(x, y0 + 0.42, Z - 0.27, 1.5, 0.52, 0.1, 0.04)
  }
  f.use('zinc', 0x8fa78c)
  f.box(0, y0, Z - 0.1, 0.32, 1.02, 0.8, 0.02)
  // Raedecker's head at its foot and the bronze St Anne on top are left out: the prints
  // are too coarse to copy them.
}

function furniture(f: Form) {
  const Z = holland.hall.front
  for (const s of [-1, 1]) {
    // Long bench without a back, on concrete feet.
    f.use('wood', rosewood)
    f.box(s * 3.8, y0 + 0.4, -4.35, 0.52, 0.09, 4.1, 0.012)
    f.use('wood', 0x7d4a30)
    f.box(s * 3.8, y0 + 0.34, -4.35, 0.44, 0.06, 4.0, 0.006)
    f.use('stone', 0x9b978d)
    for (const z of [-5.9, -4.35, -2.8]) {
      f.box(s * 3.8, y0, z, 0.4, 0.34, 0.2, 0.012)
      f.box(s * 3.8, y0, z, 0.5, 0.06, 0.3, 0.012)
    }
    // Cupboard with a table top in the corner by the door.
    f.use('wood', rosewood)
    f.box(s * 4.55, y0, Z - 0.33, 0.95, 0.95, 0.56, 0.008)
    f.use('wood', 0x6e402a)
    f.box(s * 4.25, y0 + 0.72, Z - 0.52, 1.5, 0.06, 0.92, 0.01)
    f.box(s * 3.58, y0, Z - 0.52, 0.07, 0.72, 0.8, 0.006)
    f.use('metal', gold)
    for (const e of [-1, 1]) f.box(s * 4.55 + e * 0.05, y0 + 0.4, Z - 0.625, 0.02, 0.12, 0.02, 0.004)
  }
}
function carpets(f: Form) {
  const rug = (x: number, z: number, w: number, d: number, colour: number) => {
    f.use('leaf', colour)
    f.box(x, y0, z, w, 0.012, d, 0.004)
  }
  // Fishes in black, white and grey before the door, purple-red waves behind one bench,
  // rectangles behind the other. No print shows them clearly, so only the tones are given.
  rug(0, -2.6, 3.3, 2.2, 0x8f8d88)
  f.use('leaf', 0x232326)
  for (const e of [-1, 1]) {
    f.box(0, y0 + 0.002, -2.6 + e * 1.04, 3.3, 0.0125, 0.07)
    f.box(e * 1.6, y0 + 0.002, -2.6, 0.07, 0.0125, 2.1)
  }
  rug(-4.55, -4.35, 0.78, 3.6, 0x6d2436)
  rug(4.55, -4.35, 0.78, 3.6, 0x2b3042)
}

// Day and Night by R. N. Roland Holst. His chalk designs are in the
// Rijksmuseum, RP-T-1979-231-E to H. Four of them have just the shape of half
// a window; which stood where is inferred.
export function dutchWindows() {
  const { back } = holland.gable
  const [low, top] = [2.52, 3.77]
  const y = holland.lift
  const [x0, x1] = [0.2, 2.6]
  for (const [s, row] of [
    [-1, 1],
    [1, 0],
  ]) {
    const [a, b] = s > 0 ? [x0, x1] : [-x1, -x0]
    const [v, V] = row ? [0.5, 1] : [0, 0.5]
    const uv = [0, v, 1, v, 1, V, 0, V]
    paper(
      'holland-windows',
      [a, low, 0, b, low, 0, b, top, 0, a, top, 0].map((q, i) =>
        i % 3 === 1 ? q + y : i % 3 ? back + 0.06 : q,
      ),
      uv,
      [0, 1, 2, 0, 2, 3],
      {
        tone: 0x4c5160,
        lit: 0.7,
      },
    )
    // Seen from the garden the glass is dark and the leads are pale: a dense net of small pieces,
    // taken one by one from A45414S by tools/dutch_outside_glass.py. It is far finer than the
    // chalk designs show, and the two are not reconciled.
    const [o, O] = row ? [0, 0.5] : [0.5, 1]
    paper(
      'holland-outside',
      [b, low, 0, a, low, 0, a, top, 0, b, top, 0].map((q, i) =>
        i % 3 === 1 ? q + y : i % 3 ? back + 0.03 : q,
      ),
      [0, o, 1, o, 1, O, 0, O],
      [0, 1, 2, 0, 2, 3],
      { tone: 0x5e5f5e },
    )
  }
}
