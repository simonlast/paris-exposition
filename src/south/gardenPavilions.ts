// The Lalique pavilion, the review Art et Décoration with Rouard and Puiforcat,
// Süe et Mare's Musée d'Art contemporain and the Maison Fontaine.
// The first three follow plates XXXIII, XL and XLVIII of the 1925 report, seen
// from one side each. Backs repeat the seen fronts. The colours are guesses from
// grey plates. The Maison Fontaine has no picture and is kept plain.
import * as T from 'three'
import type { Place } from '../model.ts'
import { backedPane, beam, both, box, drum, finish, glass, group, relief } from '../kit.ts'
import { dice, fuse, hedge, blooms, painted, planting, sheet, slab, vase, type V3 } from '../southKit.ts'
import { mix, noise } from './plumet.ts'
import { border, fontaine, lalique, musee, outline, revue } from './gardenPavilionSites.ts'

const whole = (key: string, make: () => T.BufferGeometry, x = 0, y = 0, z = 0, bearing = 0) =>
  relief('garden-' + key, make, x, y, z, 1, 1, 1, 0xffffff, bearing)

// Sign writing. Each capital is a list of strokes on a grid four wide and six
// high, two digits a point.
const strokes: Record<string, string> = {
  A: '002640 1232',
  B: '00063645433303 43413000',
  C: '45361605010030 3041',
  D: '00062644422000',
  E: '46060040 0333',
  F: '460600 0333',
  G: '45361605010030414323',
  H: '0006 4046 0343',
  I: '2026',
  L: '060040',
  M: '0006234640',
  N: '00064046',
  O: '1636454130100105 0516',
  P: '0006364543 433303',
  Q: '1636454130100105 0516 2240',
  R: '00063645433303 2340',
  S: '4536160504133342413010 1001',
  T: '0646 2026',
  U: '060110304146',
  V: '062046',
  Ç: '45361605010030 3041 2021',
  X: '0046 0640',
  Y: '0623 4623 2320',
  '-': '0343',
  ',': '1101',
  É: '46060040 0333 2738',
  '"': '1614 3634',
  "'": '2624',
  È: '46060040 0333 2718',
}
const wide = (c: string) =>
  c === ' '
    ? 0.55
    : c === 'I' || c === "'" || c === ','
      ? 0.3
      : c === 'M'
        ? 1.1
        : 'EFLS'.includes(c)
          ? 0.72
          : 0.92
// Flat painted strokes in one line of the given length, foot at y.
export function words(
  text: string,
  x: number,
  y: number,
  length: number,
  h: number,
  line: number,
  tone: number,
) {
  const air = 0.3,
    total = [...text].reduce((s, c) => s + wide(c) + air, -air),
    k = length / total
  const out: T.BufferGeometry[] = []
  let at = x - length / 2
  for (const c of text) {
    for (const run of (strokes[c] ?? '').split(' ')) {
      const p = (run.match(/\d\d/g) ?? []).map((q) => [
        at + (c === 'I' || c === "'" ? 0.5 : +q[0] / 4) * wide(c) * k,
        y + (+q[1] / 6) * h,
      ])
      for (let i = 1; i < p.length; i++) {
        const [a, b] = [p[i - 1], p[i]],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
        const ux = ((b[0] - a[0]) / l) * line * 0.5,
          uy = ((b[1] - a[1]) / l) * line * 0.5
        out.push(
          sheet(
            1,
            1,
            (u, v) => {
              const e = u ? b : a,
                s = u ? 1 : -1,
                t = v ? 1 : -1
              return [e[0] + s * ux - t * uy, e[1] + s * uy + t * ux, 0]
            },
            tone,
          ),
        )
      }
    }
    at += (wide(c) + air) * k
  }
  return out
}

// Flat roof or terrace over a convex outline given clockwise from above.
const cap = (points: [number, number][], tone: number) => {
  const n = points.length,
    p = new Float32Array(points.flatMap(([x, z]) => [x, 0, z]))
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(p, 3))
  const index: number[] = []
  for (let i = 2; i < n; i++) index.push(0, i, i - 1)
  g.setIndex(index)
  g.computeVertexNormals()
  // Whichever way the outline turns, the roof faces the sky.
  if (g.attributes.normal.getY(0) < 0) {
    for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]]
    g.setIndex(index)
    g.computeVertexNormals()
  }
  return painted(g, tone)
}
// Run a builder on each wall: x along it, z outward, origin at its middle.
function walls(points: [number, number][], build: (length: number, i: number) => void) {
  points.forEach(([x, z], i) => {
    const [X, Z] = points[(i + 1) % points.length]
    // Points run clockwise seen from the south, so outward is to the right.
    const bearing = (Math.atan2(z - Z, x - X) * 180) / Math.PI
    group((x + X) / 2, 0, (z + Z) / 2, bearing, () => build(Math.hypot(X - x, Z - z), i))
  })
}
const chair = () => {
  const wood = 0x9a7442,
    iron = 0x4a4540
  const leg = (x: number, a: number) =>
    slab(0, -0.46, 0, 0.022, 0.92, 0.022, iron).rotateX(a).translate(x, 0.42, 0)
  return fuse(
    ...[-0.18, 0.18].flatMap((x) => [leg(x, 0.36), leg(x * 0.9, -0.42)]),
    ...[0, 1, 2, 3].map((i) => slab(0, 0.44, -0.13 + i * 0.09, 0.38, 0.018, 0.07, wood)),
    slab(0, 0.72, -0.2, 0.38, 0.09, 0.02, wood),
    slab(0, 0.6, -0.17, 0.38, 0.05, 0.02, wood),
  )
}
const seats = (list: [number, number, number][]) => {
  for (const [x, z, a] of list) whole('chair', chair, x, 0, z, a)
}

// ---------------------------------------------------------------- Lalique
const cement = 0xd2ccc0,
  grey = 0x8d877c,
  blockGlass = 0xdde6e1,
  blockDeep = 0x94a8a4,
  iron = 0x2a2e2f,
  dusk = 0x1b2123

// Long and short pressed glass blocks under each cornice.
function frieze(length: number, y: number, z: number, h: number, pitch: number) {
  const n = Math.max(1, Math.round(length / pitch)),
    p = length / n
  finish('paint', () => {
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * p - length / 2
      box(x - p * 0.14, y, z, p * 0.56, h, 0.05, blockGlass)
      box(x + p * 0.34, y, z, p * 0.18, h, 0.05, blockDeep)
    }
  })
}
// A post or rail of the entrance built from alternating blocks.
function string(x: number, y: number, z: number, length: number, up: boolean, w: number) {
  const pitch = 0.42,
    n = Math.max(1, Math.round(length / pitch)),
    p = length / n
  finish('paint', () => {
    for (let i = 0; i < n; i++)
      for (const [o, s, c] of [
        [0.31, 0.56, blockGlass],
        [0.81, 0.32, blockDeep],
      ]) {
        const t = (i + o) * p
        if (up) box(x, y + t - (s * p) / 2, z, w, s * p, 0.12, c)
        else box(x - length / 2 + t, y, z, s * p, w, 0.12, c)
      }
  })
}
// Leaded panes: slim glass bars over dark glazing.
function panes(x: number, y: number, z: number, w: number, h: number, across: number, up: number) {
  backedPane(x, y, z - 0.05, w, h, 0.04, dusk)
  finish('paint', () => {
    for (let i = 1; i < across; i++) box(x - w / 2 + (i * w) / across, y, z, 0.05, h, 0.05, blockDeep)
    for (let j = 1; j < up; j++) box(x, y + (j * h) / up - 0.025, z, w, 0.05, 0.05, blockGlass)
  })
}
function volume(w: number, d: number, z: number, soffit: number, top: number, lip: number) {
  const { floor, plinth } = lalique
  finish('stone', () => {
    box(0, 0, z, w + 0.05, floor + plinth, d + 0.05, grey)
    box(0, soffit, z, w + 2 * lip, 0.13, d + 2 * lip, cement)
  })
  finish('plaster', () => box(0, floor + plinth, z, w, top - floor - plinth, d, cement))
}
function pavilionLalique() {
  const L = lalique,
    W = L.wing,
    { half, depth, floor, door } = L
  const span = 2 * (half + W.out),
    mid = -W.back - W.depth / 2
  volume(span, W.depth, mid, W.soffit, W.top, W.lip)
  // The entrance wall stands round its opening.
  const deep = 0.55
  volume(2 * half, depth - deep, -deep - (depth - deep) / 2, L.soffit, L.top, L.lip)
  finish('stone', () => {
    for (const s of both) {
      const w = half - door.half
      box((s * (half + door.half)) / 2, 0, -deep / 2, w, floor + L.plinth, deep + 0.05, grey)
    }
  })
  finish('plaster', () => {
    for (const s of both)
      box(
        (s * (half + door.half)) / 2,
        floor + L.plinth,
        -deep / 2,
        half - door.half,
        L.top - floor - L.plinth,
        deep,
        cement,
      )
    box(0, door.top, -deep / 2, 2 * door.half, L.top - door.top, deep, cement)
    box(0, L.soffit, -deep / 2 + L.lip / 2, 2 * (half + L.lip), 0.13, deep + L.lip, cement)
  })
  for (const b of [0, 180])
    group(0, 0, b ? -depth : 0, b, () => frieze(2 * half - 0.1, L.soffit - 0.25, 0.03, 0.17, 0.66))
  for (const s of both)
    group(s * half, 0, -depth / 2, s * -90, () => frieze(depth - 0.1, L.soffit - 0.25, 0.03, 0.17, 0.66))
  // Entrance.
  const z = -0.38,
    foot = floor,
    rail = 3.5,
    head = 4.8
  finish('paint', () => box(0, foot, z - 0.13, 2 * door.half, door.top - foot, 0.08, iron))
  for (const x of [-2.5, -1.18, 1.18, 2.5]) {
    string(x, foot + 0.12, z, door.top - foot - 0.2, true, 0.19)
    finish('stone', () => box(x, foot, z, 0.3, 0.2, 0.2, grey))
  }
  for (const [x, w] of [
    [-1.84, 1.1],
    [0, 2.14],
    [1.84, 1.1],
  ]) {
    string(x, rail, z, w, false, 0.17)
    if (x) string(x, head, z, w, false, 0.24)
    for (const [y, h, rows] of [
      [foot + 0.12, rail - foot - 0.2, 6],
      [rail + 0.25, head - rail - 0.3, 2],
    ]) {
      if (x) panes(x, y, z, 0.88, h, 2, rows)
      else for (const s of both) panes(s * 0.51, y, z, 0.92, h, 2, rows)
    }
  }
  whole(
    'lalique-name',
    () => fuse(...words('R LALIQUE', 0, 0, 1.4, 0.25, 0.045, 0xf2eee0)),
    0,
    head,
    z + 0.06,
  )
  // Side doors of the wings, three leaves under a glass lintel.
  for (const s of both)
    group(s * (half + W.out), 0, mid, s * -90, () => {
      frieze(W.depth - 0.1, W.soffit - 0.19, 0.03, 0.13, 0.5)
      finish('paint', () => box(0, floor, -0.06, 3.9, 3.42, 0.16, iron))
      frieze(3.7, 3.56, 0.04, 0.2, 0.42)
      for (const x of [-1.22, 0, 1.22]) {
        backedPane(x, floor + 0.1, 0.02, 1.06, 2.85, 0.04, dusk)
        finish('paint', () => {
          for (const y of [0.7, 1.4, 2.1]) box(x, floor + y, 0.05, 1.06, 0.035, 0.03, iron)
        })
      }
      finish('stone', () => {
        box(0, 0, 0.75, 4.6, floor - 0.02, 1.5, grey)
        box(0, 0, 1.68, 2.6, floor / 2, 0.36, grey)
      })
    })
  for (const [x, v, b] of [
    [-1, -W.back, 0],
    [1, -W.back, 0],
    [-1, -W.back - W.depth, 180],
    [1, -W.back - W.depth, 180],
  ])
    group(x * (half + W.out / 2), 0, v, b, () => frieze(W.out - 0.1, W.soffit - 0.19, 0.03, 0.13, 0.5))
  // Stoneware terrace by Sèvres with a flight let into its front.
  const S = L.steps,
    run = 1.35
  finish('stone', () => {
    box(0, 0, (S.front - run) / 2, 2 * S.side, floor, S.front - run, grey)
    for (const s of both)
      box((s * (S.side + S.half)) / 2, 0, S.front - run / 2, S.side - S.half, floor, run, grey)
    box(0, floor - 0.03, (S.front - run) / 2, 2 * S.side + 0.04, 0.05, S.front - run + 0.04, 0xb5aea0)
    for (const s of both)
      box(
        (s * (S.side + S.half)) / 2,
        floor - 0.03,
        S.front - run / 2 + 0.01,
        S.side - S.half + 0.04,
        0.05,
        run + 0.02,
        0xb5aea0,
      )
    for (let k = 1; k < 4; k++)
      box(
        0,
        0,
        S.front - run + 0.2 * k * 1.12,
        2 * S.half,
        floor * (1 - k / 4),
        0.45 * k,
        k % 2 ? 0xa79f91 : grey,
      )
  })
  // Cones in the two re-entrant corners, over a kerbed strip.
  for (const s of both) {
    planting('cone', s * (half + 1.55), 0.1, -1.05, 1.15, 3.35, 1.15)
    box(s * (half + W.out / 2), 0, -1.1, W.out - 0.1, 0.16, 1.9, 0x4a3b2a)
    hedge(s * (half + W.out / 2), 0.1, -1.75, W.out - 0.3, 0.45, 0.5)
  }
  // Low pale rail from the terrace toward the gallery.
  finish('paint', () => {
    const a = [4.98, 4.05],
      b = [9.1, -2.9]
    beam(a[0], 0.42, a[1], b[0], 0.42, b[1], 0.04, 0.04, 0xe8e2d2)
    for (let i = 0; i <= 4; i++)
      box(a[0] + ((b[0] - a[0]) * i) / 4, 0, a[1] + ((b[1] - a[1]) * i) / 4, 0.05, 0.42, 0.05, 0xe8e2d2)
  })
  // Rear light, assumed: one tall leaded bay.
  group(0, 0, -depth, 180, () => {
    finish('paint', () => box(0, 1.5, 0, 2.6, 3.3, 0.06, iron))
    for (const s of both) {
      panes(s * 0.62, 1.6, 0.06, 1.12, 3.1, 2, 5)
      string(s * 1.32, 1.5, 0.05, 3.3, true, 0.16)
    }
  })
  seats([
    [-9.3, 0.6, 40],
    [-9.9, 1.2, 80],
    [8.6, 0.2, -20],
    [9.4, 0.5, 30],
  ])
}

// ------------------------------------------------------ Art et Décoration
const chalk = 0xefe8da,
  ebony = 0x232021,
  pale = 0xf3eee2
// Shop front of a wall: dark piers edged white, blinds, and pots on show.
function shopWall(length: number, bays: number, from = -length / 2, to = length / 2) {
  const { base, shop } = revue
  const mid = (from + to) / 2,
    w = to - from,
    p = w / bays
  finish('stone', () => box(mid, 0, -0.02, w, base - 0.1, 0.3, 0x3a3532))
  finish('paint', () => {
    box(mid, base - 0.1, 0, w, 0.32, 0.26, pale)
    box(mid, shop - 0.12, 0.02, w, 0.13, 0.3, ebony)
    for (let i = 0; i < w / 0.5; i++)
      box(from + 0.25 + i * 0.5, shop - 0.09, 0.175, 0.24, 0.05, 0.02, pale)
    for (let i = 0; i <= bays; i++) {
      const x = from + i * p,
        edge = i === 0 ? 1 : i === bays ? -1 : 0
      box(x + edge * 0.13, base + 0.1, 0.02, 0.24, shop - base - 0.2, 0.26, ebony)
      for (const s of both)
        if (edge !== -s)
          box(x + edge * 0.13 + s * 0.19, base + 0.1, 0.03, 0.12, shop - base - 0.2, 0.28, pale)
    }
  })
  for (let i = 0; i < bays; i++) {
    const x = from + (i + 0.5) * p,
      g = p - 0.6
    backedPane(x, base + 0.2, -0.12, g, shop - base - 0.3, 0.04, dusk)
    whole('blind' + g.toFixed(2), () => display(g), x, base + 0.24, -0.09)
  }
}
// Drawn blind, side curtains and glazed pots seen behind the pane.
function display(w: number) {
  const roll = dice(Math.round(w * 97))
  const parts = [
    sheet(
      30,
      1,
      (u, v) => [(u - 0.5) * w, 1.66 + v * 1.12, 0.012 * Math.sin(u * 40)],
      (x) => mix(0xece5d3, 0xcfc6b2, 0.5 + 0.5 * Math.sin((x / w) * 40)),
    ),
  ]
  for (const s of both)
    parts.push(
      sheet(
        8,
        1,
        (u, v) => [s * (w / 2 - 0.02 - (s > 0 ? 1 - u : u) * 0.26), v * 1.7, 0.02 * Math.sin(u * 19)],
        (x) => mix(0xe6dfcd, 0xb9b09d, 0.5 + 0.5 * Math.sin(x * 60)),
      ),
    )
  const tones = [0x3f5b66, 0x9a5b34, 0x2f3230, 0xcfc7ae, 0x6f7f56]
  for (let i = 0; i < 4; i++) {
    const h = 0.24 + 0.3 * roll(),
      r = 0.1 + 0.08 * roll()
    parts.push(
      vase(
        [
          [r * 0.5, 0],
          [r, h * 0.55],
          [r * 0.8, h * 0.85],
          [r * 0.4, h],
        ],
        10,
        tones[Math.floor(roll() * 5)],
      ).translate((-0.3 + 0.2 * i) * w, 0.1 + (i % 2) * 0.18, -0.005),
    )
  }
  const g = fuse(...parts)
  // Squeeze the shelf into the shallow case behind the glass line.
  g.scale(1, 1, 0.35)
  return g
}
function review() {
  const { half, shop, wing, shoulder, hall, soffit, roof, over, base, door } = revue
  walls(outline, (length, i) => {
    const front = i === outline.length - 1
    if (front) return
    finish('plaster', () => box(0, shop, -0.15, length + 0.02, wing - shop, 0.3, chalk))
    finish('paint', () => box(0, wing - 0.06, -0.13, length + 0.12, 0.1, 0.42, ebony))
    finish('plaster', () => box(0, 0, -0.33, length - 0.1, shop, 0.2, 0x6c6358))
    // Shop windows on the two street sides and the cut corners. The rear is plain.
    if (i === 2 || i === 3) finish('plaster', () => box(0, 0, -0.12, length, shop, 0.24, chalk))
    else shopWall(length, 2)
    if (i === 0 || i === 5) {
      const left = i === 0
      whole(
        left ? 'rouard' : 'puiforcat',
        () =>
          fuse(
            ...words(left ? 'ROUARD' : 'PUIFORCAT', 0, 0.33, left ? 2.25 : 2.9, 0.36, 0.045, 0x4a4238),
            ...words(
              left ? 'CERAMISTE VERRIER' : 'ORFÈVRE',
              0,
              0,
              left ? 2.35 : 1.5,
              0.19,
              0.025,
              0x4a4238,
            ),
          ),
        0,
        4.2,
        0.012,
      )
    }
  })
  const flat = outline.map(([x, z]): [number, number] => [x + 24.6, z - 467.2])
  whole('review-roof', () => cap(flat, 0x8f8a80), -24.6, wing - 0.05, 467.2)
  group(revue.x, 0, revue.z, revue.bearing, () => {
    // Entrance wall, stepped at the shoulders, round a tall doorway.
    finish('plaster', () => {
      for (const s of both) {
        box((s * (half + door.half)) / 2, shop, -0.15, half - door.half, door.top - shop, 0.3, chalk)
        box((s * (half + door.half)) / 2, 0, -0.33, half - door.half, shop, 0.2, 0x6c6358)
      }
      box(0, door.top, -0.15, 2 * half, shoulder - door.top, 0.3, chalk)
      box(0, shoulder, -0.15, 2 * hall, soffit - shoulder, 0.3, chalk)
      // The hall behind it steps up to an attic.
      box(-0.35, wing - 0.1, -4.45, 10.4, 6.6 - wing, 8.3, chalk)
      box(0, 6.5, -2.0, 2 * hall, soffit - 6.5, 3.4, chalk)
      box(0, 6.8, -7.4, 10.2, 2.0, 7.6, chalk)
    })
    finish('paint', () => {
      box(0, soffit, (over - 3.4) / 2, 2 * (hall + over), roof - soffit, over + 3.4, ebony)
      box(-0.85, 6.6, -4.4, 11.6, 0.3, 7.8, ebony)
      box(0, 8.8, -7.4, 10.35, 0.12, 7.75, ebony)
    })
    for (const s of both) shopWall(0, 1, s > 0 ? door.half : -half, s > 0 ? half : -door.half)
    // Doorway: a black band laid with staggered white bricks.
    const w = 0.44
    finish('paint', () => {
      for (const s of both) box(s * (door.half - w / 2), base, 0.02, w, door.top - base, 0.34, ebony)
      box(0, door.top - w, 0.02, 2 * door.half, w, 0.34, ebony)
      const brick = (x: number, y: number, up: boolean) =>
        box(x, y, 0.2, up ? 0.09 : 0.21, up ? 0.21 : 0.09, 0.02, pale)
      for (let j = 0; j < 17; j++)
        for (const s of both)
          for (const q of [-1, 0, 1])
            brick(s * (door.half - w / 2) + q * 0.115, base + 0.06 + j * 0.265 + (q ? 0 : 0.13), true)
      for (let j = -8; j <= 8; j++)
        for (const q of [-1, 0, 1])
          brick(j * 0.265 + (q ? 0 : 0.13), door.top - w / 2 - 0.045 + q * 0.115, false)
    })
    whole('review-hall', hallway, 0, base, 0)
    whole(
      'review-name',
      () =>
        fuse(
          ...words('LA REVUE "ART ET DECORATION"', 0, 6.76, 7.6, 0.42, 0.045, 0x4a4238),
          ...words('ET LE GROUPE DES', 0.03, 6.46, 2.45, 0.19, 0.025, 0x4a4238),
          ...words('ARTISANS FRANÇAIS', 0.05, 5.98, 4.85, 0.36, 0.042, 0x4a4238),
          ...words('CONTEMPORAINS', 0.03, 5.52, 4.85, 0.36, 0.042, 0x4a4238),
        ),
      0,
      0,
      0.012,
    )
    finish('stone', () => {
      for (let k = 0; k < 3; k++)
        box(
          0,
          0,
          0.55 + 0.17 * k,
          5.4 + 0.35 * k,
          base * (1 - k / 3),
          1.1 + 0.34 * k,
          k % 2 ? 0xd8d0c0 : 0xe6dfd0,
        )
    })
    // Pale drums with clipped box either side of the door.
    for (const s of both) {
      finish('stone', () => {
        drum(s * 2.55, base, 0.7, 0.3, 0.95, 0xd9d2c4, 18)
        drum(s * 2.55, base, 0.7, 0.34, 0.08, 0xb7ab93, 18)
        drum(s * 2.55, base + 0.9, 0.7, 0.33, 0.07, 0xb7ab93, 18)
      })
      planting('box', s * 2.55, base + 0.9, 0.7, 0.56, 0.5, 0.56)
      planting('cone', s * (half + 0.15), 0, 0.95, 1.1, 3.8, 1.1)
    }
    seats([
      [-3.6, 2.6, 150],
      [-2.4, 3.1, 200],
      [-6.8, 3.4, 30],
      [-8.4, 3.0, 300],
      [-9.2, 4.0, 190],
      [-7.6, 4.6, 100],
      [4.6, 2.3, 160],
      [6.3, 1.4, 60],
    ])
  })
}
// Dim entrance hall behind the doorway, with a hanging above the doors.
function hallway() {
  const w = 1.98,
    h = 4.36,
    d = 1.9
  const shade = (x: number, y: number, z: number) =>
    mix(0x57493c, 0x1d1916, Math.min(1, -z / d) * 0.8 + 0.12 * noise(x * 3, y * 3))
  const wall = (a: V3, b: V3, up: V3, n = 6) =>
    sheet(n, n, (u, v) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * u + up[i] * v) as V3, shade)
  return fuse(
    wall([-w, 0, 0.1], [-w, 0, -d], [0, h, 0]),
    wall([w, 0, -d], [w, 0, 0.1], [0, h, 0]),
    wall([-w, h, -d], [w, h, -d], [0, 0, d + 0.1]),
    wall([-w, 0, 0.1], [w, 0, 0.1], [0, 0, -d - 0.1]),
    // Patterned hanging over a pair of dark panelled doors.
    sheet(
      40,
      24,
      (u, v) => [(u - 0.5) * 2 * w, h - 1.5 + v * 1.5, -0.5],
      (x, y) => {
        const a = Math.abs(((x * 1.6 + y * 1.1 + 40) % 1) - 0.5),
          b = Math.abs(((x * 1.6 - y * 1.1 + 40) % 1) - 0.5)
        return Math.min(a, b) < 0.09 ? 0x8b8374 : 0x4d463d
      },
    ),
    slab(0, 0, -d + 0.04, 2 * w, h - 1.4, 0.05, 0x2a211a),
    ...[-1.45, -0.5, 0.5, 1.45].map((x) => slab(x, 0.15, -d + 0.08, 0.8, h - 1.75, 0.05, 0x3a2e23)),
    slab(0, 0.1, -d + 0.13, 0.05, h - 1.6, 0.03, 0x8a713f),
  )
}

// -------------------------------------------------- Musée d'Art contemporain
const lime = 0xeee5d2,
  shadeline = 0xa79b86
const corners = (half: number, cut: number): [number, number][] => {
  const k = half - cut
  return [
    [half, k],
    [k, half],
    [-k, half],
    [-half, k],
    [-half, -k],
    [-k, -half],
    [k, -half],
    [half, -k],
  ]
}
// Cut-cornered block: two crossed boxes and four corner slabs.
function block(half: number, cut: number, y: number, h: number, tone: number) {
  const k = half - cut
  box(0, y, 0, 2 * half, h, 2 * k, tone)
  box(0, y, 0, 2 * k, h, 2 * half, tone)
  for (const a of [45, 135, 225, 315])
    group(0, 0, 0, a, () => {
      const reach = (2 * half - cut) / Math.SQRT2
      box(0, y, reach - 0.6, Math.SQRT2 * cut, h, 1.2, tone)
    })
}
function dome() {
  const { dome: r, top, crown } = musee
  const foot = top + 0.1,
    rise = crown - foot
  const at = (a: number, t: number, lift: number): V3 => {
    const c = Math.cos(t),
      s = Math.sin(t)
    return [(r * c + lift * c) * Math.sin(a), rise * s + lift * s, (r * c + lift * c) * Math.cos(a)]
  }
  const lead = (x: number, y: number, z: number) => {
    const a = Math.atan2(x, z),
      streak = noise(a * 13 + 9, y * 0.7 + 3),
      t = y / rise
    return mix(
      mix(0xaaa392, 0x827d70, streak),
      0x625e55,
      t > 0.57 && t < 0.62 ? 0.7 : 0.15 * noise(x, z),
    )
  }
  const parts = [sheet(56, 12, (u, v) => at(u * Math.PI * 2, (v * Math.PI) / 2, 0), lead)]
  // Standing seams, every other one stopping at the lap joint.
  for (let i = 0; i < 28; i++) {
    const a = ((i + 0.5) / 28) * Math.PI * 2,
      stop = i % 2 ? 0.63 : 1.45,
      w = i % 2 ? 0.02 : 0.045
    for (const s of both)
      parts.push(
        sheet(
          1,
          i % 2 ? 4 : 9,
          (u, v) => {
            const t = v * stop,
              ridge = s > 0 ? 1 - u : u
            const o = (s * (s > 0 ? u : 1 - u) * w) / (r * Math.cos(t))
            return at(a + o, t, ridge * 0.06)
          },
          i % 2 ? 0x8b8576 : 0xb9b2a0,
        ),
      )
  }
  parts.push(
    vase(
      [
        [0.75, rise - 0.12],
        [0.72, rise + 0.03],
        [0.5, rise + 0.08],
        [0.42, rise + 0.22],
        [0.16, rise + 0.3],
        [0, rise + 0.3],
      ],
      14,
      0x9a917d,
    ),
  )
  return fuse(...parts)
}
// Carved panel of the signboard: a flower basket cut into marble.
const grille = () =>
  sheet(
    26,
    26,
    (u, v) => {
      const x = (u - 0.5) * 2,
        y = (v - 0.5) * 2,
        e = 1 - Math.max(Math.abs(x), Math.abs(y))
      const k = e < 0.08 ? 0 : -0.035 + 0.05 * leafage(x, y)
      return [x * 0.53, y * 0.53, k]
    },
    (x, y) => mix(0x6f6654, 0xd8ccb3, leafage(x / 0.53, y / 0.53)),
  )
const leafage = (x: number, y: number) => {
  let d = 9
  for (const [a, b, r] of [
    [0, 0.05, 0.3],
    [-0.5, 0.42, 0.25],
    [0.5, 0.42, 0.25],
    [-0.52, -0.42, 0.26],
    [0.52, -0.42, 0.26],
    [0, 0.68, 0.2],
    [0, -0.66, 0.2],
  ]) {
    const q = Math.hypot(x - a, y - b),
      t = Math.atan2(y - b, x - a)
    d = Math.min(d, Math.abs(q - r * (0.72 + 0.28 * Math.cos(6 * t))) - 0.05)
  }
  return Math.max(0, Math.min(1, 0.5 - d * 9))
}
function contemporary() {
  const { half, cut, string: line, soffit, top } = musee
  finish('plaster', () => {
    block(half - 0.02, cut, 0, 1.1, 0xe2d6be)
    block(half, cut - 0.02, 1.1, line - 1.1, lime)
    block(half + 0.02, cut, line, soffit - line, lime)
    block(half + 0.14, cut + 0.05, soffit, top - soffit, 0xf3ecdc)
  })
  whole('musee-roof', () => cap(corners(7.3, 3.1), 0x6d685e), 0, top + 0.09, 0)
  finish('zinc', () => drum(0, top, 0, musee.dome + 0.28, 0.13, 0x6d685e, 40))
  whole('musee-dome', dome, 0, top + 0.1, 0)
  for (const [i, bearing] of [0, 90, 180, 270].entries())
    group(0, 0, 0, bearing, () => {
      const long = 2 * (half - cut)
      group(0, 0, half, 0, () => {
        finish('stone', () => {
          box(0, line - 0.02, 0.01, long, 0.035, 0.03, shadeline)
          box(0, 1.08, 0, long, 0.03, 0.02, shadeline)
          for (const s of both) box(s * (long / 2 - 0.62), 1.1, 0, 0.025, line - 1.12, 0.012, shadeline)
          for (let k = 0; k < 44; k++)
            box((k - 21.5) * (long / 44), soffit - 0.1, 0.06, 0.11, 0.09, 0.1, lime)
        })
        for (const s of both) whole('basket', grille, s * 2.48, 2.31, 0.03)
        whole(
          'sue-et-mare',
          () =>
            fuse(
              ...words('SUE', -1.12, 2.32, 1.15, 0.46, 0.085, 0x6b604c),
              ...words('ET', -0.22, 2.32, 0.38, 0.24, 0.045, 0x6b604c),
              ...words('MARE', 0.93, 2.32, 1.55, 0.46, 0.085, 0x6b604c),
              ...words("MUSEE D'ART", 0, 2.02, 2.1, 0.21, 0.045, 0x6b604c),
              ...words('CONTEMPORAIN', 0, 1.72, 3.0, 0.21, 0.045, 0x6b604c),
            ),
          0,
          0,
          0.025,
        )
      })
      // The corner to the right of this wall. The north one toward the avenue
      // is open. The opposite corner is assumed to match it.
      group(0, 0, 0, 45, () => {
        const reach = (2 * half - cut) / Math.SQRT2,
          w = Math.SQRT2 * cut
        group(0, 0, reach, 0, () => {
          finish('stone', () => {
            for (const s of both) {
              box(s * (w / 2 - 0.02), 0, 0.02, 0.05, line, 0.05, lime)
              box(s * (w / 2 - 0.6), 0, 0.02, 0.04, soffit, 0.04, shadeline)
            }
            for (let k = 0; k < 20; k++)
              box((k - 9.5) * (w / 20), soffit - 0.1, 0.06, 0.11, 0.09, 0.1, lime)
          })
          if (i % 2) blank(w)
          else whole('musee-door', doorway, 0, 0, 0.03)
        })
      })
    })
  // Hedge, flowers and turf between the building and the avenue.
  group(half, 0, 0, 0, () => {
    const { from, to, out } = border
    const mid = (from + to) / 2,
      long = to - from
    finish('plain', () => box(3.3, 0, mid - 0.2, 3.9, 0.05, long + 0.4, 0x66743c))
    hedge(out, 0, mid, 0.8, 1.25, long)
    for (let z = from + 0.7; z < to - 0.3; z += 1.45)
      blooms(out + 1, 0.02, z, 1.0, 0.34, 1.35, [0xf0ead9, 0xe7d9c0])
    planting('cone', out + 0.35, 0, -1.3, 1.0, 4.25, 1.0)
  })
}
const blank = (w: number) =>
  finish('stone', () => {
    box(0, 0.5, 0.03, w - 1.7, 2.9, 0.03, 0xe6dbc6)
    box(0, 0.42, 0.04, w - 1.6, 0.06, 0.07, shadeline)
  })
// Splayed marble opening standing before the corner, with bronze doors in it.
function doorway() {
  const d = 0.66,
    w = 1.03,
    h = 3.44,
    th = 0.27,
    outer = 1.62,
    H = 4.0
  const stone = (x: number, y: number) => mix(0xefe6d4, 0xe0d4bc, noise(x * 2.3 + 5, y * 1.7))
  const quad = (a: V3, b: V3, c: V3, e: V3, tone: number | typeof stone) =>
    sheet(
      3,
      3,
      (u, v) =>
        [0, 1, 2].map(
          (i) => (a[i] * (1 - u) + b[i] * u) * (1 - v) + (e[i] * (1 - u) + c[i] * u) * v,
        ) as V3,
      tone,
    )
  const bronze = 0x4f4331
  return fuse(
    quad([-outer, 0, d], [-w - 0.12, 0, d], [-w - 0.12, H, d], [-outer, H, d], stone),
    quad([w + 0.12, 0, d], [outer, 0, d], [outer, H, d], [w + 0.12, H, d], stone),
    quad([-w - 0.12, h + 0.1, d], [w + 0.12, h + 0.1, d], [w + 0.12, H, d], [-w - 0.12, H, d], stone),
    quad([-w - 0.12, 0, d], [-w, 0, 0.1], [-w, h, 0.1], [-w - 0.12, h + 0.1, d], 0xcfc2a9),
    quad([w, 0, 0.1], [w + 0.12, 0, d], [w + 0.12, h + 0.1, d], [w, h, 0.1], 0xe9dfcb),
    quad([-w, h, 0.1], [w, h, 0.1], [w + 0.12, h + 0.1, d], [-w - 0.12, h + 0.1, d], 0xb9ad96),
    quad([-outer, 0, 0], [-outer, 0, d], [-outer, H, d], [-outer, H, 0], stone),
    quad([outer, 0, d], [outer, 0, 0], [outer, H, 0], [outer, H, d], stone),
    slab(0, 0, 0.7, 2 * outer + 0.3, 0.13, 1.5, 0xe4dac7),
    slab(0, 0.13, 0.5, 2 * w + 0.2, th - 0.13, 1.0, 0xeae1cf),
    slab(0, th, 0.02, 2 * w, h - th, 0.04, 0x15191a),
    // Left leaf open on a dark room, right leaf frosted.
    slab(w / 2, th + 0.1, 0.05, w - 0.16, h - th - 0.5, 0.03, 0x8f9189),
    ...[-w + 0.05, -0.05, 0.05, w - 0.05].map((x) => slab(x, th, 0.08, 0.07, h - th, 0.07, bronze)),
    ...[th, h - 0.36, h - 0.07].map((y) => slab(0, y, 0.08, 2 * w, 0.07, 0.06, bronze)),
    slab(0.17, 1.2, 0.13, 0.03, 0.5, 0.05, 0xb0904f),
  )
}

// ------------------------------------------------------------ Maison Fontaine
// Conjecture on the plan's outline: the same cut corners as its neighbour,
// facing the gap that the plan leaves in the hedge on the avenue.
function house() {
  const { half, cut, top } = fontaine
  finish('stone', () => {
    block(half + 0.06, cut, 0, 0.55, 0xb9ad98)
    block(half, cut, 0.55, top - 0.9, lime)
    block(half + 0.22, cut + 0.09, top - 0.35, 0.28, 0xf1e9d8)
    block(half - 1.3, cut, top - 0.07, 0.95, lime)
    block(half - 1.18, cut, top + 0.8, 0.12, 0xf1e9d8)
  })
  const bronze = 0x6b5532
  for (const [i, bearing] of [0, 90, 180, 270].entries())
    group(0, 0, 0, bearing, () =>
      group(0, 0, half, 0, () => {
        const entry = i === 1
        for (const x of [-4.2, -2.1, 0, 2.1, 4.2]) {
          const door = entry && !x
          const y = door ? 0.3 : 1.15,
            h = 4.9 - y
          finish('stone', () => {
            for (const s of both) box(x + s * 0.72, y - 0.1, 0.05, 0.16, h + 0.2, 0.14, 0xf1e9d8)
            box(x, y + h, 0.05, 1.6, 0.14, 0.16, 0xf1e9d8)
            if (!door) box(x, y - 0.16, 0.08, 1.6, 0.12, 0.22, 0xf1e9d8)
          })
          box(x, y, 0.015, 1.28, h, 0.04, glass)
          finish('gilt', () => {
            for (const u of [-0.62, 0, 0.62]) box(x + u, y, 0.05, 0.045, h, 0.05, bronze)
            for (let k = 0; k <= 5; k++)
              box(x, y + (k * (h - 0.05)) / 5, 0.05, 1.28, 0.045, 0.05, bronze)
          })
        }
        if (entry) {
          whole(
            'fontaine-name',
            () => fuse(...words('FONTAINE', 0, 0, 3.6, 0.42, 0.07, 0x5a4726)),
            0,
            5.22,
            0.01,
          )
          finish('stone', () => {
            for (const k of [0, 1])
              box(0, 0, 0.45 + 0.17 * k, 2.4 + 0.5 * k, 0.3 - 0.15 * k, 0.9 + 0.34 * k, 0xe4dac7)
          })
        }
        for (const s of both) if (entry) hedge(s * 4.6, 0, 1.6, 5.4, 0.8, 0.6)
      }),
    )
}

export function gardenPavilions(p: Place): boolean {
  if (p.ref === '10') {
    group(lalique.x - p.x, 0, lalique.z - p.z, lalique.bearing, pavilionLalique)
  } else if (p.ref === '11') group(-p.x, 0, -p.z, 0, review)
  else if (p.ref === '12') house()
  else if (p.ref === '13') contemporary()
  else return false
  return true
}
