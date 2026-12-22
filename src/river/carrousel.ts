import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { beam, box, drum, finish, group, relief, sized } from '../kit.ts'
import { paintedForm } from '../paintings.ts'
import { keepTiers } from '../renderer/tiers.ts'

// Paul Poiret's Carrousel de la Vie Parisienne on its deck over the low quay,
// west of his barges. The official plan of the quai d'Orsay gives the deck, the
// drum and the stairs, the photograph from the air of 24 May 1925 the roof, and
// A45420S, with a camera fitted to the Pont des Invalides, the Eiffel Tower and
// plot 55, every height. Metres along the bank and inland from it, except for
// the drum, which stands in site axes round its own middle.
export const attractions = { east: -147.4, west: -178.3, deck: -2.85 }
const middle = { x: -156, z: 76.3 }

const white = 0xe9e2d3,
  bright = 0xf0ece2,
  frame = 0x747c70,
  panel = 0x5b6359,
  deep = 0x23221f,
  plank = 0x8f8268,
  tar = 0x4a4238,
  sage = 0x7b9886,
  sageDark = 0x5a7464,
  felt = 0x5c5e60,
  plaster = 0xa39d92,
  brass = 0xb49a5e

// The heights of the drum and its radius there. The cloth leans in.
const foot = attractions.deck,
  sill = -0.37,
  hem = 1.72,
  band = [1.94, 2.84] as const
const wallR = 7.03
const cloth = (y: number) => 7.06 + ((y - sill) / (hem - sill)) * 0.28

const bays = 26,
  bay = (2 * Math.PI) / bays
// The middle of the open bay beside the porch, on the plate.
const first = (-19.9 * Math.PI) / 180

// Shapes drawn in their own colours, seen from outside the drum. Angles run
// from east through south.
class Skin {
  position: number[] = []
  color: number[] = []
  uv: number[] = []
  quad(p: [number, number, number][], tone?: T.Color, uv?: [number, number][]) {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.position.push(...p[i])
      if (tone) this.color.push(tone.r, tone.g, tone.b)
      if (uv) this.uv.push(...uv[i])
    }
  }
  form(smooth = false) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.position, 3))
    if (this.uv.length) g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    if (this.color.length) {
      const count = this.color.length / 3
      const tones = new Uint8Array(count * 4).fill(255)
      for (let k = 0; k < this.color.length; k++)
        tones[Math.floor(k / 3) * 4 + (k % 3)] = Math.round(this.color[k] * 255)
      g.setAttribute('color', new T.BufferAttribute(tones, 4, true))
    }
    if (!smooth) g.computeVertexNormals()
    // Faces of one colour share their corners, so a fold is round.
    const whole = mergeVertices(g)
    if (smooth) whole.computeVertexNormals()
    return this.color.length ? packed(whole) : whole
  }
}
// The kit's distance tiers read normals and colours in four bytes each.
function packed(g: T.BufferGeometry) {
  const from = g.attributes.normal,
    normal = new Int8Array(from.count * 4)
  for (let i = 0; i < from.count; i++)
    normal.set(
      [from.getX(i), from.getY(i), from.getZ(i)].map((v) => Math.round(v * 127)),
      i * 4,
    )
  return g.setAttribute('normal', new T.BufferAttribute(normal, 4, true))
}
// Thinning would mix the stripes, so each cloth is cut coarser by hand. The
// last cut also serves every greater distance.
function cuts(...shapes: T.BufferGeometry[]) {
  const last = shapes[shapes.length - 1]
  keepTiers(
    shapes[0],
    new T.Vector3(1, 1, 1),
    Array.from({ length: 5 }, (_, i) => shapes[i] ?? last),
  )
  return shapes[0]
}
const at = (r: number, a: number, y: number): [number, number, number] => [
  r * Math.cos(a),
  y,
  r * Math.sin(a),
]

// Striped canvas in soft folds, one to a stripe, with a scalloped valance over
// its head and the pleated edge of the roof above the painted band.
const stripes = 170
const canvas = () => cuts(drape(6, 6), drape(4, 3), drape(2, 2))
function drape(steps: number, rows: number) {
  const s = new Skin()
  const red = new T.Color(0xa65a52),
    pale = new T.Color(0xe8dccd)
  const n = stripes * steps,
    top = 1.98
  const height = (j: number) => sill + ((top - sill) * j) / rows
  const r = (i: number, j: number) => {
    const t = j / rows
    const fold = 0.03 * Math.cos((i / steps) * 2 * Math.PI) * (1.15 - 0.75 * t)
    return Math.min(cloth(height(j)), 7.33) + fold + 0.02 * Math.sin((i / steps) * 0.546 + 2) * (1 - t)
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < rows; j++) {
      const [a, b] = [i, i + 1].map((k) => (k / n) * 2 * Math.PI)
      const [y, Y] = [height(j), height(j + 1)]
      s.quad(
        [at(r(i + 1, j), b, y), at(r(i, j), a, y), at(r(i, j + 1), a, Y), at(r(i + 1, j + 1), b, Y)],
        i % steps < steps / 2 ? red : pale,
      )
    }
  return s.form(true)
}
// The same cloth from inside, a hand's breadth in.
function backing() {
  const s = new Skin()
  for (let i = 0; i < 96; i++) {
    const [a, b] = [i, i + 1].map((k) => (k / 96) * 2 * Math.PI)
    s.quad([at(6.88, a, sill), at(6.88, b, sill), at(7.15, b, 2.62), at(7.15, a, 2.62)])
  }
  return s.form(true)
}
const valance = () => cuts(scallops(8), scallops(4), scallops(2))
function scallops(steps: number) {
  const s = new Skin()
  const lobes = 98,
    n = lobes * steps
  const edge = new T.Color(0x4d5066),
    body = new T.Color(0xe6dfd2)
  const drop = (i: number) => 0.09 + 0.1 * Math.abs(Math.sin((i / steps) * Math.PI))
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * 2 * Math.PI, ((i + 1) / n) * 2 * Math.PI]
    const top = 1.95
    const [l, m] = [top - drop(i + 1), top - drop(i)]
    s.quad([at(7.47, b, l), at(7.47, a, m), at(7.45, a, top), at(7.45, b, top)], body)
    s.quad([at(7.475, b, l - 0.045), at(7.475, a, m - 0.045), at(7.472, a, m), at(7.472, b, l)], edge)
  }
  return s.form()
}
function eaves() {
  const s = new Skin()
  const n = 224
  const tones = [new T.Color(0xd8d3c8), new T.Color(0xc3beb4)]
  const r = (i: number) => 7.55 + (i % 2) * 0.035
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * 2 * Math.PI, ((i + 1) / n) * 2 * Math.PI]
    s.quad(
      [at(r(i + 1), b, 2.8), at(r(i), a, 2.8), at(r(i) + 0.03, a, 3.17), at(r(i + 1) + 0.03, b, 3.17)],
      tones[i % 2],
    )
    // Under the edge, back to the band.
    s.quad([at(7.42, b, 2.84), at(7.42, a, 2.84), at(r(i), a, 2.8), at(r(i + 1), b, 2.8)], tones[1])
  }
  return cuts(s.form())
}
// Sixteen gores of pale cloth, sagging a little between their ribs.
function roof() {
  const p: number[] = [],
    index: number[] = []
  const gores = 16,
    across = 6,
    along = 14,
    n = gores * across
  for (let j = 0; j <= along; j++)
    for (let i = 0; i <= n; i++) {
      const t = j / along,
        a = (i / n) * 2 * Math.PI
      const sag = Math.sin(((i % across) / across) * Math.PI)
      const r = 7.6 * t
      // A steep little tent in the middle, then nearly flat behind the pleated edge.
      const y =
        r < 2.7
          ? 4.32 - 1.02 * (r / 2.7) ** 0.85
          : 3.3 - 0.3 * ((r - 2.7) / 4.9) - 0.05 * sag * Math.sin(((r - 2.7) / 4.9) * Math.PI)
      p.push(...at(0.02 + r, a, y))
      if (i < n && j < along) {
        const k = j * (n + 1) + i
        index.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1)
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// Places on the sheet from tools/carrouselPaint.py, in pixels.
const sheet = [4096, 640]
const spots = { name: [0, 0, 4096, 202], wave: [0, 210, 1492, 202], sign: [1504, 210, 1390, 290] }
function spot(name: keyof typeof spots, u: number, v: number): [number, number] {
  const [x, y, w, h] = spots[name]
  return [(x + 0.5 + u * (w - 1)) / sheet[0], 1 - (y + 0.5 + (1 - v) * (h - 1)) / sheet[1]]
}
// The name runs over eleven of the 28 waves. The waves alone fill the rest.
function lettering() {
  const s = new Skin()
  const wave = (2 * Math.PI) / 28,
    camera = (-16.8 * Math.PI) / 180
  // The left end of the name, 10.13 m left of the middle of the plate.
  const start = camera + (10.13 / 46.62) * 2 * Math.PI
  const run = (from: number, waves: number, name: 'name' | 'wave', of: number) => {
    const n = waves * 6
    for (let i = 0; i < n; i++) {
      const [u, U] = [i / 6, (i + 1) / 6]
      const [a, b] = [start - (from + u) * wave, start - (from + U) * wave]
      s.quad(
        [at(7.38, a, band[0]), at(7.38, b, band[0]), at(7.44, b, band[1]), at(7.44, a, band[1])],
        undefined,
        [spot(name, u / of, 0), spot(name, U / of, 0), spot(name, U / of, 1), spot(name, u / of, 1)],
      )
    }
  }
  run(0, 11, 'name', 11)
  for (let k = 0; k < 4; k++) run(11 + 4 * k, 4, 'wave', 4)
  run(27, 1, 'wave', 4)
  paintedForm('carrousel', s.form(), 0xc99a84)
}

// Local x runs along the wall and z outwards.
function facing(a: number, fn: () => void) {
  group(0, 0, 0, (a * 180) / Math.PI - 90, fn)
}
function wall() {
  const half = wallR * Math.tan(bay / 2)
  for (let i = 0; i < bays; i++) {
    const open = i % 2 === 0
    // The porch takes the place of three bays.
    if (i >= 2 && i <= 4) continue
    facing(first + i * bay, () => {
      const w = 2 * half - 0.2
      box(0, foot, wallR, 2 * half, 0.16, 0.14, frame)
      box(0, sill - 0.24, wallR, 2 * half + 0.02, 0.26, 0.12, frame)
      box(0, sill - 0.05, wallR + 0.02, 2 * half + 0.05, 0.06, 0.18, sageDark)
      if (open) {
        // A shelf over a white lattice, and the ride behind.
        box(0, -1.72, wallR + 0.03, w, 0.07, 0.3, plank)
        finish('paint', () => {
          for (let k = 0; k <= 8; k++)
            box((k / 8 - 0.5) * (w - 0.05), -2.7, wallR + 0.02, 0.045, 0.98, 0.03, white)
          for (let k = 0; k <= 5; k++) box(0, -2.7 + k * 0.187, wallR + 0.035, w, 0.045, 0.03, white)
        })
      } else {
        box(0, foot + 0.1, wallR - 0.05, w, 2.2, 0.06, panel)
        box(0, -1.8, wallR + 0.01, w, 0.12, 0.09, frame)
        for (const s of [-1, 1])
          box((s * w) / 2 - s * 0.06, foot + 0.1, wallR + 0.01, 0.1, 2.2, 0.09, frame)
        for (const [y, h] of [
          [-2.62, 0.72],
          [-1.6, 0.86],
        ]) {
          for (const s of [-1, 1]) box(s * (w / 2 - 0.2), y, wallR - 0.005, 0.03, h, 0.04, frame)
          for (const e of [0, h]) box(0, y + e, wallR - 0.005, w - 0.38, 0.03, 0.04, frame)
        }
      }
    })
    // Posts between the bays, with a cap.
    facing(first + (i + 0.5) * bay, () => {
      const r = wallR / Math.cos(bay / 2)
      box(0, foot, r, 0.24, sill - foot - 0.03, 0.18, frame)
      box(0, foot, r + 0.02, 0.3, 0.3, 0.2, sageDark)
      box(0, sill - 0.3, r + 0.02, 0.3, 0.09, 0.2, sageDark)
    })
  }
}

// What shows through the openings: the turning floor, its poles and the
// canvas over the works in the middle. The figures of the ride are on no plate.
function inside() {
  drum(0, foot + 0.02, 0, 5.9, 0.24, plank, 48)
  drum(0, foot + 0.02, 0, 5.94, 0.2, tar, 48)
  drum(0, 2.62, 0, 7.2, 0.04, 0xb8ad9a, 48)
  drum(0, foot + 0.2, 0, 1.5, 5.4, 0xc8b79c, 12, 0.92)
  finish('paint', () => {
    for (const [n, r] of [
      [16, 5.4],
      [12, 3.9],
    ])
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 2 * Math.PI
        drum(r * Math.cos(a), foot + 0.24, r * Math.sin(a), 0.028, 4.5, brass, 8)
      }
  })
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 2 * Math.PI
    beam(
      1.2 * Math.cos(a),
      3.4,
      1.2 * Math.sin(a),
      7.1 * Math.cos(a),
      2.75,
      7.1 * Math.sin(a),
      0.08,
      0.14,
      plank,
    )
  }
}

// The gabled porch looks east along the quay, to one side of the drum. Its boards fan out over a round arch.
const reach = 3.6,
  porchWide = 4.6
function gable() {
  const p = new T.Shape()
  const [w, h] = [porchWide / 2 - 0.95, 0.72]
  p.moveTo(-w, -0.33)
  p.lineTo(-w, 0.72)
  p.lineTo(-w, 0.72 + (0.95 / (porchWide / 2)) * h)
  p.lineTo(0, 0.72 + h + 0.1)
  p.lineTo(w, 0.72 + (0.95 / (porchWide / 2)) * h)
  p.lineTo(w, -0.33)
  p.lineTo(1.24, -0.33)
  p.absarc(0, -0.33, 1.24, 0, Math.PI, false)
  p.closePath()
  return new T.ExtrudeGeometry(p, { depth: 0.1, bevelEnabled: false, curveSegments: 14 })
}
function lining() {
  const s = new Skin()
  const r = 1.3,
    n = 72
  for (let i = 0; i < n; i++) {
    const [x, X] = [i, i + 1].map((k) => (k / n - 0.5) * 2 * r)
    const h = (q: number) => Math.sqrt(Math.max(0, r * r - q * q))
    s.quad(
      [
        [x, 0, 0],
        [X, 0, 0],
        [X, h(X), 0],
        [x, h(x), 0],
      ],
      new T.Color(i % 8 < 4 ? 0xa65a52 : 0xe8dccd),
    )
  }
  return cuts(s.form())
}
const hoop = (r: number, tube: number) => () => new T.TorusGeometry(r, tube, 6, 28, Math.PI)
function porch() {
  facing(-0.0997, () => {
    group(-3.42, 0, 0, 0, porchFront)
  })
}
function porchFront() {
  const z = 7.35
  const back = (s: number) => (s < 0 ? 3.5 : 1.2)
  for (const s of [-1, 1]) {
    const x = s * (porchWide / 2 - 0.48)
    box(x, foot, z - back(s) / 2 + 0.05, 0.94, 3.55, back(s), frame)
    for (const [dx, wide] of [
      [-0.2, 0.26],
      [0.2, 0.26],
    ]) {
      box(x + dx, foot + 0.42, z + 0.04, wide, 1.95, 0.05, panel)
      for (const e of [-1, 1]) box(x + dx + (e * wide) / 2, foot + 0.4, z + 0.05, 0.03, 2, 0.06, sage)
    }
    box(x, foot, z + 0.03, 1, 0.3, 0.12, sageDark)
    box(x, 0.02, z + 0.03, 1, 0.09, 0.14, sageDark)
    box(x, 0.24, z + 0.05, 0.62, 0.28, 0.04, panel)
    box(x, 0.68, z - back(s) / 2 + 0.07, 1.06, 0.12, back(s) + 0.12, sageDark)
    // The slope of the gable, with its board and a felted top.
    const [ex, ey] = [s * (porchWide / 2 + 0.38), 0.72]
    beam(ex, ey, z + 0.02, 0, ey + 0.92, z + 0.02, 0.2, 0.09, frame)
    const long = Math.hypot(ex, 0.92),
      lean = Math.atan2(0.92, porchWide / 2 + 0.38)
    box(
      ex / 2,
      ey + 0.52,
      z - reach / 2 + 0.25,
      long + 0.06,
      0.07,
      reach + 0.1,
      sageDark,
      0,
      0,
      -s * lean,
    )
  }
  relief('carrousel-gable', gable, 0, 0, z - 0.1, 1, 1, 1, frame)
  // Boards of the gable, like rays round the arch.
  for (let i = 1; i < 18; i++) {
    const a = (i / 18) * Math.PI,
      c = Math.cos(a),
      s = Math.sin(a)
    const top = Math.min(
      1.72 / Math.max(Math.abs(c), 0.01),
      (1.62 + 0.33 - 0.31 * Math.abs(c)) / Math.max(s, 0.01),
    )
    if (top > 1.3)
      beam(
        1.27 * c,
        -0.33 + 1.27 * s,
        z + 0.012,
        top * c,
        -0.33 + top * s,
        z + 0.012,
        0.024,
        0.02,
        sageDark,
      )
  }
  relief('carrousel-hoop', hoop(1.25, 0.05), 0, -0.33, z + 0.02, 1, 1, 1, sage)
  // Striped lining behind the arch, a counter with a white front, a board.
  relief('carrousel-lining', lining, 0, -0.35, z - 0.3, 1, 1, 1, 0xffffff)
  box(0, foot, z - 0.24, 2.6, 1.25, 0.08, white)
  for (let i = 0; i <= 6; i++) box((i / 6 - 0.5) * 2.5, foot + 0.08, z - 0.19, 0.04, 1.1, 0.03, bright)
  box(0, -1.6, z - 0.14, 2.75, 0.06, 0.52, plank)
  box(0.1, -0.3, z - 0.1, 0.98, 0.4, 0.04, 0x7d4b40)
  box(0.1, -0.46, z - 0.1, 0.4, 0.13, 0.03, 0x8a5240)
  box(-0.1, foot, z - 1.1, 2.9, 3.3, 0.05, deep)
  // Its long side, towards the street, in three panels.
  const flank = -porchWide / 2 - 0.02
  for (let i = 0; i < 3; i++) {
    const c = z - 0.55 - i * 1.08
    for (const [y, h] of [
      [foot + 0.4, 1.05],
      [foot + 1.65, 1.6],
    ]) {
      box(flank, y, c, 0.04, h, 0.82, panel)
      for (const e of [-1, 1]) box(flank - 0.01, y, c + e * 0.42, 0.05, h, 0.05, sage)
      for (const e of [0, h]) box(flank - 0.01, y + e - 0.02, c, 0.05, 0.05, 0.88, sage)
    }
  }
  box(flank, foot, z - 1.7, 0.08, 0.3, 3.4, sageDark)
}

// The platform: boards on joists, posts in the water and on the quay, a white
// beam along its edge, and one flight up from the garden at its corner.
const stair = { from: 10.2, to: 12.3, foot: -141.6 }
function platform() {
  const { east, west, deck } = attractions
  const [river, land] = [-3.1, 15.6]
  const depth = land - river,
    mid = (river + land) / 2
  finish('timber', () => {
    for (let a = west + 0.12, i = 0; a < east; a += 0.235, i++)
      box(a, deck - 0.05, mid, 0.225, 0.05, depth, [0xa89a80, 0x9d8f76, 0xb0a289, 0xa39479][(i * 7) % 4])
    for (let d = river + 0.3; d < land; d += 0.92)
      box((east + west) / 2, deck - 0.27, d, east - west - 0.2, 0.22, 0.09, tar)
    for (let a = west + 0.2; a <= east; a += (east - west - 0.4) / 8) {
      box(a, deck - 0.55, mid, 0.2, 0.28, depth - 0.2, tar)
      for (const d of [river + 0.35, 1.2, 5.2, 9.2, 13])
        if (!(d > 9 && d < 13.5 && a > east - 1))
          box(a, d < 0 ? -9 : -7.2, d, 0.2, deck - 0.5 - (d < 0 ? -9 : -7.2), 0.2, tar)
    }
  })
  finish('paint', () => {
    // The plate shows the edge as a pale beam with braced posts below it.
    box(east + 0.05, deck - 0.34, mid, 0.12, 0.3, depth, white)
    box((east + west) / 2, deck - 0.34, river - 0.05, east - west, 0.3, 0.12, white)
    for (const d of [river + 0.1, 0.9, 5, 9]) {
      box(east + 0.03, -6.3, d, 0.17, 3.2, 0.17, white)
      if (d < 9) beam(east + 0.03, -4.9, d, east + 0.03, deck - 0.3, d + 1.7, 0.11, 0.11, bright)
      beam(east + 0.03, -4.9, d, east + 0.03, deck - 0.3, d - (d < 0 ? 0.6 : 1.7), 0.11, 0.11, bright)
    }
    // The corner over the water is boxed in, with a rounded cap on its post.
    box(east - 1.9, deck - 0.75, river - 0.02, 3.9, 1.1, 0.1, white)
    box(east + 0.08, deck - 0.75, river + 1.1, 0.1, 1.1, 2.3, white)
    drum(east - 0.1, deck - 1.1, river + 0.2, 0.34, 0.3, white, 16, 1.25)
    drum(east - 0.1, -8.8, river + 0.2, 0.2, 4.95, white, 16)
  })
  // Stairs.
  const steps = 18,
    low = -6.06
  finish('timber', () => {
    for (let i = 0; i < steps; i++) {
      const t = (i + 1) / steps
      const a = stair.foot + (east - stair.foot) * ((i + 0.5) / steps)
      box(
        a,
        low + (deck - low) * t - 0.045,
        (stair.from + stair.to) / 2,
        0.36,
        0.045,
        stair.to - stair.from,
        0xa89a80,
      )
      box(
        a + 0.16,
        low + (deck - low) * (t - 1 / steps),
        (stair.from + stair.to) / 2,
        0.02,
        0.18,
        stair.to - stair.from,
        tar,
      )
    }
  })
  finish('paint', () => {
    for (const d of [stair.from - 0.05, stair.to + 0.05]) {
      beam(stair.foot + 0.2, low + 0.05, d, east, deck - 0.12, d, 0.3, 0.07, white)
      for (const h of [0.5, 0.95])
        beam(stair.foot, low + h + 0.06, d, east, deck + h, d, 0.06, 0.06, bright)
      for (let i = 0; i <= 4; i++) {
        const t = i / 4
        box(
          stair.foot + (east - stair.foot) * t,
          low + (deck - low) * t - 0.1,
          d,
          0.08,
          1.12,
          0.08,
          bright,
        )
      }
    }
    // A plain rail where the plate does not look, so nobody walks off the edge.
    const rail = (a: number, d: number, A: number, D: number) => {
      const n = Math.round(Math.hypot(A - a, D - d) / 2.2)
      for (const h of [0.5, 0.98])
        box(
          (a + A) / 2,
          deck + h,
          (d + D) / 2,
          Math.abs(A - a) + 0.06,
          0.06,
          Math.abs(D - d) + 0.06,
          bright,
        )
      for (let i = 0; i <= n; i++)
        box(a + ((A - a) * i) / n, deck, d + ((D - d) * i) / n, 0.08, 1.04, 0.08, bright)
    }
    rail(west + 0.1, river + 0.1, east - 6, river + 0.1)
    rail(west + 0.1, river + 0.1, west + 0.1, land)
  })
  // Grey boards shut the deck off from the rising path.
  finish('timber', () => {
    for (let a = west; a < east; a += 0.2)
      box(
        a,
        deck,
        land,
        0.19,
        2.25 + 0.04 * Math.sin(a * 9),
        0.03,
        Math.sin(a * 23) > 0 ? 0x7f8078 : 0x74766e,
      )
    for (let d = stair.to + 0.15; d < land; d += 0.2) box(east, deck, d, 0.03, 2.25, 0.19, 0x7a7c74)
    for (let a = west; a < east; a += 2.4) box(a, deck, land - 0.06, 0.1, 2.3, 0.1, tar)
  })
}
// The tall white hoop beside the drum, on braced feet. Its use is unknown.
function gate() {
  finish('paint', () => {
    group(-148.9, 0, -1.1, 90, () => {
      const r = 1.08,
        spring = -0.56
      relief('carrousel-gate', hoop(r, 0.055), 0, spring, 0, 1, 1, 1, bright)
      for (const s of [-1, 1]) {
        box(s * r, foot, 0, 0.11, spring - foot, 0.11, bright)
        beam(s * (r + 0.95), foot, 0, s * r, foot + 1.15, 0, 0.09, 0.09, bright)
        beam(s * r, foot, 0.8, s * r, foot + 1.1, 0, 0.07, 0.07, bright)
        box(s * (r + 0.45), foot, 0, 1.2, 0.09, 0.12, bright)
      }
    })
  })
}
function sign() {
  const d = 7,
    [low, high] = [-3.13, -1.88]
  group(-142.6, 0, d, -90, () => {
    finish('paint', () => {
      box(0, low, -0.04, 6, high - low, 0.05, 0xbfc4c2)
      for (const x of [-2.2, 0.4, 2.6]) box(x, -6.2, -0.12, 0.13, 4.3, 0.11, bright)
    })
    const s = new Skin()
    s.quad(
      [
        [-3, low, 0],
        [3, low, 0],
        [3, high, 0],
        [-3, high, 0],
      ],
      undefined,
      [spot('sign', 0, 0), spot('sign', 1, 0), spot('sign', 1, 1), spot('sign', 0, 1)],
    )
    paintedForm('carrousel', s.form(), 0xc99a84)
  })
}

// The green hut with a tent roof at the stern of the last barge.
function tent() {
  const s = new Skin()
  const [w, h, n] = [2.35, 0.78, 6]
  const tone = new T.Color(0x9fac9c)
  const y = (t: number) => h * (1 - t) ** 1.25
  const corner = (t: number, k: number): [number, number, number] => {
    const [x, z] = [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1],
    ][k % 4]
    return [x * t * w, y(t), z * t * w]
  }
  for (let k = 0; k < 4; k++) {
    for (let i = 0; i < n; i++)
      s.quad(
        [corner((i + 1) / n, k), corner((i + 1) / n, k + 1), corner(i / n, k + 1), corner(i / n, k)],
        tone,
      )
    const drop = (p: [number, number, number]): [number, number, number] => [p[0], -0.14, p[2]]
    s.quad([drop(corner(1, k)), drop(corner(1, k + 1)), corner(1, k + 1), corner(1, k)], tone)
  }
  return cuts(s.form())
}
function hut() {
  const a = -151,
    d = -5.9
  finish('timber', () => {
    box(a, -8.4, d, 5.4, 1.5, 5, tar)
    for (let i = 0; i < 22; i++) box(a - 2.6 + i * 0.247, -6.9, d, 0.235, 0.05, 5, plank)
  })
  finish('paint', () => {
    box(a, -6.85, d, 3.9, 3.4, 3.9, 0x8d9a8a)
    for (const s of [-1, 1])
      for (const e of [-1, 1]) box(a + s * 1.96, -6.85, d + e * 1.96, 0.12, 3.42, 0.12, 0x6d7a6b)
    box(a + 1.98, -5.55, d + 0.1, 0.06, 1.15, 1.6, 0x7a5b45)
    for (const e of [-1, 1])
      for (const f of [0, 1])
        box(a + 2.0, -5.45 + f * 0.5, d + 0.1 + e * 0.38, 0.04, 0.44, 0.62, 0x3d4646)
  })
  relief('carrousel-tent', tent, a, -3.46, d, 1, 1, 1, 0xffffff)
}

// The east end of the roller coaster: a green station on a plastered base, and
// the false rock with its lookout beside the bridge.
const truss = 4.6
function station() {
  const [from, to] = [-181.4, -201.6],
    d = 8.95,
    eave = 8.35,
    ridge = 9.8,
    floor = 5.4
  finish('paint', () => {
    const middle = (from + to) / 2,
      long = from - to
    box(middle - 6, 0, d - truss + 1.1, long + 12, 5.55, 0.3, plaster)
    box(middle, floor - 0.2, d, long, 0.2, 2 * truss - 0.8, sageDark)
    for (let a = from; a >= to - 0.1; a -= long / 5) {
      for (const s of [-1, 1]) {
        const z = d + s * (truss - 0.6)
        box(a, 0, z, 0.2, eave, 0.2, sage)
        beam(a, eave - 0.9, z, a, eave, z - s * 0.9, 0.12, 0.12, sage)
        beam(a, eave - 0.05, d + s * truss, a, ridge - 0.08, d, 0.2, 0.12, sage)
        beam(a, eave, d + s * 1.9, a, ridge - 0.5, d + s * 0.2, 0.12, 0.1, sage)
      }
      box(a, eave - 0.1, d, 0.16, 0.2, 2 * truss, sage)
      box(a, eave, d, 0.14, ridge - eave - 0.1, 0.16, sage)
    }
    // Curved panels between the posts, and braces under the floor.
    for (let i = 0; i < 14; i++) {
      const z = d - 3.8 + (i + 0.5) * 0.543,
        h = 1.35 + 0.3 * Math.abs(Math.sin(((i + 0.5) / 7) * Math.PI))
      box(from, floor, z, 0.08, h, 0.53, i % 2 ? 0x6f8c7a : 0x7a9684)
    }
    for (const s of [-1, 1]) {
      box(middle, floor + 0.9, d + s * (truss - 0.6), long, 0.12, 0.1, sage)
      box(middle, floor + 0.05, d + s * (truss - 0.6), long, 0.8, 0.05, sageDark)
    }
    for (const [z, Z] of [
      [d - 3.9, d - 1],
      [d - 1, d - 3.9],
    ])
      beam(from, 1.6, z, from, floor - 0.2, Z, 0.16, 0.12, sage)
    for (const z of [d - 1, d + 1.6]) box(from, 0, z, 0.18, floor, 0.18, sage)
    // Stairs down along the front.
    for (const h of [0, 0.95])
      beam(from + 0.7, 5.35 + h, d - 3.4, from + 0.7, 0.6 + h, d + 4.4, 0.24 - 0.17 * h, 0.09, sage)
    for (let i = 0; i < 26; i++)
      box(from + 0.45, 0.65 + i * 0.187, d + 4.3 - i * 0.3, 0.75, 0.04, 0.3, sageDark)
  })
  for (const s of [-1, 1]) {
    const lean = Math.atan2(ridge - eave, truss)
    box(
      (from + to) / 2,
      (eave + ridge) / 2 + 0.05,
      d + (s * truss) / 2,
      from - to + 1,
      0.07,
      truss / Math.cos(lean) + 0.5,
      felt,
      0,
      s * lean,
    )
  }
}
function rock() {
  // Seen from the river: a sheer face to the east, then a long curve down.
  const p = new T.Shape()
  const outline = [
    [0, 0], [0, 12.9], [-0.9, 13.1], [-1.8, 12.5], [-2.9, 13], [-4, 12.8], [-6, 12.6], [-8, 11.9],
    [-10, 10.7], [-12, 9.1], [-14, 7.3], [-16, 5.6], [-18, 4.6], [-18, 0],
  ] // prettier-ignore
  outline.forEach(([a, y], i) => (i ? p.lineTo(a, y) : p.moveTo(a, y)))
  p.closePath()
  return new T.ExtrudeGeometry(p, {
    depth: 4.2,
    bevelEnabled: true,
    bevelSize: 0.12,
    bevelThickness: 0.12,
    bevelSegments: 1,
  })
}
function lookout() {
  // Past the bridge, behind the white front (backdrop/attractions.ts).
  group(-245.9, -0.17, 2.6, 0, () => sized(1.16, rockwork))
}
function rockwork() {
  const a = 0
  relief('coaster-rock', rock, a, 0, 3.4, 1, 1, 1, plaster)
  finish('paint', () => {
    for (const [d, top] of [
      [5.9, 13.95],
      [3.0, 12.95],
    ]) {
      box(a + 0.2, 6.9, d, 0.34, top - 6.9, 0.3, 0xcfc8ba)
      drum(a + 0.2, top, d, 0.28, 0.4, 0xd8d2c4, 10, 0.55)
    }
    box(a + 0.1, 7.7, 4.6, 0.1, 2.1, 1.5, deep)
    box(a + 0.16, 2.6, 4.6, 0.1, 2.4, 1.1, deep)
    beam(a + 0.14, 7.8, 3.9, a + 0.14, 8.7, 4.6, 0.12, 0.12, 0xcfc8ba)
    beam(a + 0.14, 7.8, 5.3, a + 0.14, 8.7, 4.6, 0.12, 0.12, 0xcfc8ba)
    // The timber frame on top.
    for (const d of [2.9, 6.3]) {
      box(a - 0.5, 12.6, d, 0.18, 3.5, 0.18, 0x7d776b)
      beam(
        a - 0.5,
        14.1,
        d + (d < 4 ? -0.1 : 0.1),
        a - 0.5,
        14.95,
        d + (d < 4 ? -0.75 : 0.75),
        0.1,
        0.1,
        0x7d776b,
      )
    }
    box(a - 0.5, 15.9, 4.6, 0.18, 0.16, 3.6, 0x7d776b)
    box(a - 0.5, 14.95, 4.6, 0.18, 0.16, 5, 0x7d776b)
    box(a - 0.5, 15.2, 4.6, 0.05, 0.6, 3.2, 0x8f8a7e)
  })
}

export function carrousel() {
  // The caller stands in the frame of the bank.
  platform()
  gate()
  sign()
  hut()
  station()
  lookout()
}
export function carrouselDrum() {
  group(middle.x, 0, middle.z, 0, () => {
    relief('carrousel-canvas', canvas, 0, 0, 0, 1, 1, 1, 0xffffff)
    relief('carrousel-backing', backing, 0, 0, 0, 1, 1, 1, 0xb79a8c)
    relief('carrousel-valance', valance, 0, 0, 0, 1, 1, 1, 0xffffff)
    relief('carrousel-eaves', eaves, 0, 0, 0, 1, 1, 1, 0xffffff)
    relief('carrousel-roof', roof, 0, 0, 0, 1, 1, 1, 0xd9d2c2)
    lettering()
    finish('paint', wall)
    inside()
    finish('paint', porch)
  })
}
