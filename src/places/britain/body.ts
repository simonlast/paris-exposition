import * as T from 'three'
import { Form, type XYZ } from '../cours/form.ts'
import { between, curve, face, fill, oval, sheet, stroke, type Chart, type Point } from './paint.ts'
import { britishSite } from './metal.ts'
import { bays, fountainSill } from './side.ts'
import { grassPlot } from '../../plants/gardens.ts'
import { lights, steps } from './plan.ts'
import { sites } from './garden.ts'
import { glazedTub } from './vessel.ts'

// The plaster of the British pavilion and what was painted on it. Frame of
// the entrance: +z out of the door, the river to the left (-x). Measured from
// A45534 (front), A45536 (corner), A46152S and A46153S (shell niche).
const plaster = 0xebddc4,
  foot = 0xe9dcc4,
  ink = 0x45413b,
  tan = 0xbfac90,
  bark = 0x8d6f55,
  haze = 0xaab5ad,
  russet = 0xa5694c,
  sand = 0xd0b68d,
  honey = 0xdcbd84,
  white = 0xeee3cf,
  sage = 0x9fb5a3
const both = [-1, 1]
const tau = 2 * Math.PI

const top = 12.4,
  coping = 11.49
const shoulder = { x: 6.2, z: -3.1, r: 1.35, front: -1.75, back: -10.5 }
const panel = { plane: 7.5, near: -3.3, far: -10.3 }
const lengths = [shoulder.x - 4.1, (shoulder.r * Math.PI) / 2, shoulder.z - shoulder.back]
const run = lengths[0] + lengths[1] + lengths[2]
const wall = britishSite.d / 2,
  far = 1.75 - britishSite.w
// Hall for concerts, and the lower rooms behind it. Read off the air photograph of 9 October 1925
// (IGN D-117_0024), good to about half a metre.
const concert = { half: 5.8, near: -30.25, far: -41.75, top: 13.65, rim: 0.32 }
const rear = { half: 5.25, r: 1.3, top: 7.25, roof: 6.75, rim: 0.28 }

// Along the wall from the last step, round the shoulder and down the side.
const round =
  (s: number, flat = true): Chart =>
  (u, y, h) => {
    if (u < lengths[0]) return [s * (4.1 + u), y, shoulder.front + h]
    const a = Math.min(Math.PI / 2, (u - lengths[0]) / shoulder.r),
      r = shoulder.r + h
    if (a < Math.PI / 2) return [s * (shoulder.x + r * Math.sin(a)), y, shoulder.z + r * Math.cos(a)]
    const z = shoulder.z - (u - lengths[0] - lengths[1])
    const plane = flat && z < panel.near && z > panel.far ? panel.plane : shoulder.x + shoulder.r
    return [s * (plane + h), y, z]
  }
const front: Chart = (x, y, h) => [x, y, h]
const screen: Chart = (x, y, h) => [x, y, -1.07 + h]
const away = (x: number, z: number) => (p: T.Vector3) => new T.Vector3(p.x - x, 0, p.z - z)

function shell(f: Form) {
  f.use('plaster', plaster)
  // The front, one sheet with the great arch cut out of it.
  const arch = curve(56, (t) => {
    const a = Math.PI * t
    return [2.33 * Math.cos(a), 6.58 + 3.09 * Math.sin(a)]
  })
  f.slab(
    [
      [-steps[0].x, 1],
      [-steps[0].x, top],
      [steps[0].x, top],
      [steps[0].x, 1],
      [2.33, 1],
      ...arch,
      [-2.33, 1],
    ].map(([x, y]) => [x, y]),
    -1.78,
    1.78,
  )
  for (const s of both)
    for (let k = 1; k < steps.length; k++) {
      const inner = steps[k - 1].x - 0.05,
        { x, z } = steps[k]
      f.box((s * (inner + x)) / 2, 1, (z - 1.78) / 2, x - inner, top - 1, z + 1.78, 0.012)
    }
  // Shoulders and sides. The middle of each side lies a little deeper.
  const height = (v: number) => 1 + (coping - 1) * v
  const { x, z, r, back } = shoulder
  const edge = x + r
  for (const s of both) {
    const chart = round(s, false)
    const strip = (from: number, to: number, n: number) =>
      sheet(f, n, 1, (u, v) => chart(from + (to - from) * u, height(v), 0), away(s * 4, -6))
    const turn = lengths[0] + lengths[1]
    strip(0, lengths[0], 1)
    strip(lengths[0], turn, 28)
    strip(turn, turn + z - panel.near, 1)
    strip(turn + z - panel.far, run, 1)
    for (const q of [panel.near, panel.far])
      face(
        f,
        [
          [s * panel.plane, 1, q],
          [s * edge, 1, q],
          [s * edge, coping, q],
          [s * panel.plane, coping, q],
        ],
        new T.Vector3(0, 0, q === panel.near ? -1 : 1),
      )
    // Rear corner and back, seen over the gallery roof.
    sheet(
      f,
      24,
      1,
      (u, v) => {
        const a = (u * Math.PI) / 2
        return [s * (x + r * Math.cos(a)), height(v), back - r * Math.sin(a)]
      },
      away(s * x, back),
    )
    face(
      f,
      [
        [0, 8.6, back - r],
        [s * x, 8.6, back - r],
        [s * x, coping, back - r],
        [0, coping, back - r],
      ],
      new T.Vector3(0, 0, -1),
    )
  }
  const across = panel.near - panel.far,
    middle = (panel.near + panel.far) / 2
  // The river side is cut for the niche.
  const { centre } = fountainSill,
    rx = 1.262
  const cut = curve(40, (t) => [
    centre - middle + rx * Math.cos(Math.PI * t),
    5.85 + 2.068 * Math.sin(Math.PI * t),
  ])
  f.at(-panel.plane, 0, middle, 90, () =>
    f.slab(
      [
        [-across / 2, 1],
        [-across / 2, coping],
        [across / 2, coping],
        [across / 2, 1],
        [centre - middle + rx, 1],
        ...cut.map(([a, b]) => [a, b]),
        [centre - middle - rx, 1],
      ],
      0,
      0,
    ),
  )
  f.at(panel.plane, 0, middle, -90, () => f.box(0, 1, -0.05, across, coping - 1, 0.1))
  // Flat roof within the coping.
  f.use('zinc', 0x9a978d)
  // Round the glass over the hall of honour.
  const well = lights.hall
  f.box(0, 11.3, (-1.85 + well.near) / 2, 2 * x, 0.1, -1.85 - well.near)
  f.box(0, 11.3, (well.far - 11.75) / 2, 2 * x, 0.1, well.far + 11.75)
  for (const s of both)
    f.box(
      (s * (x + well.half)) / 2,
      11.3,
      (well.near + well.far) / 2,
      x - well.half,
      0.1,
      well.near - well.far,
    )
  for (const s of both) f.box(s * (x + 0.6), 11.3, -6.8, 1.2, 0.1, 7.6)
  f.box(0, 12.3, -0.95, 7.9, 0.08, 1.6)

  // Coping: a thin projecting shelf with a soft nose.
  f.use('plaster', white)
  // It starts behind the wall, which lies 5 cm deeper along the middle of each side.
  const nose = [
    [-0.1, coping],
    [0.11, coping],
    [0.135, coping + 0.03],
    [0.135, coping + 0.1],
    [0.11, coping + 0.13],
    [-0.35, coping + 0.135],
  ]
  for (const s of both) {
    const chart = round(s, false)
    const [turn, bends] = [lengths[0] + lengths[1], 28]
    const stations = [
      0,
      ...Array.from({ length: bends + 1 }, (_, i) => lengths[0] + (lengths[1] * i) / bends),
      run,
    ].filter((u, i) => i === 0 || u !== turn || i <= bends + 1)
    const path = [
      ...stations.map((u) => (h: number, y: number) => chart(u, y, h)),
      ...Array.from({ length: bends }, (_, i) => (h: number, y: number): XYZ => {
        const a = (((i + 1) / bends) * Math.PI) / 2
        return [s * (x + (r + h) * Math.cos(a)), y, back - (r + h) * Math.sin(a)]
      }),
      (h: number, y: number): XYZ => [0, y, back - r - h],
    ]
    for (let i = 1; i < path.length; i++)
      for (let j = 1; j < nose.length; j++) {
        const [a, b] = [nose[j - 1], nose[j]]
        const dy = b[1] - a[1],
          dh = b[0] - a[0]
        const [px, , pz] = path[i](1, 0),
          [qx, , qz] = path[i](0, 0)
        face(
          f,
          [path[i - 1](a[0], a[1]), path[i](a[0], a[1]), path[i](b[0], b[1]), path[i - 1](b[0], b[1])],
          new T.Vector3((px - qx) * dy, -dh, (pz - qz) * dy),
        )
      }
  }

  // Low plinth all round, in the same plaster.
  f.use('plaster', foot)
  for (const s of both) {
    f.box(s * 3.28, 0, -0.87, 1.88, 1, 1.86, 0.015)
    const chart = round(s, false)
    const ring = (h: number, y: number, H: number, Y: number) => {
      const row = (from: number, to: number, n: number) =>
        sheet(
          f,
          n,
          1,
          (u, v) => chart(from + (to - from) * u, y + (Y - y) * v, h + (H - h) * v),
          Y === y ? () => new T.Vector3(0, 1, 0) : away(s * 4, -6),
        )
      row(0, lengths[0], 1)
      row(lengths[0], lengths[0] + lengths[1], 28)
      row(lengths[0] + lengths[1], run + 1.3, 1)
    }
    ring(0.045, 0, 0.045, 0.985)
    ring(0.045, 0.985, 0.03, 1)
    ring(0.03, 1, -0.06, 1)
  }
}

// The long gallery behind, with its row of tall windows on the river side.
function gallery(f: Form) {
  const near = -11.8,
    eaves = 8.85,
    mid = (near + concert.far) / 2,
    half = (near - concert.far) / 2
  f.use('plaster', plaster, 0.97)
  const outline = [
    [-half, 0],
    [half, 0],
    [half, eaves],
    [-half, eaves],
  ]
  // In bands and piers: one outline with four holes left a stray triangle
  // across the fourth window.
  const [sill, head] = [1.938, 7.04]
  const piece = (l: number, r: number, low: number, high: number) =>
    f.slab(
      [
        [l, low],
        [r, low],
        [r, high],
        [l, high],
      ],
      -0.378,
      0.378,
    )
  f.at(-wall, 0, mid, 90, () => {
    piece(-half, half, 0, sill)
    piece(-half, half, head, eaves)
    // From the rear corner to the front, stepping over each window.
    let from = -half
    for (const z of [...bays].sort((a, b) => a - b)) {
      piece(from, z - mid - 0.9, sill, head)
      from = z - mid + 0.9
    }
    piece(from, half, sill, head)
  })
  f.at(wall, 0, mid, -90, () => f.slab(outline, -0.378, 0.378))
  spray(f)
  f.use('plaster', plaster, 0.97)
  f.box(0, 0, concert.far + 0.19, 2 * wall, eaves, 0.38)
  concertRoof(f)
  rearRooms(f)
}

// The hall for concerts under the lantern: a parapet round a low hipped roof.
function concertRoof(f: Form) {
  const { half, near, far, top, rim } = concert
  const long = near - far,
    mid = (near + far) / 2,
    low = 0.5
  f.use('plaster', plaster, 0.97)
  f.box(0, 8.85, mid, 2 * half, top - low - 8.85, long)
  for (const s of both) f.box(s * (half - rim / 2), top - low, mid, rim, low, long)
  for (const z of [near - rim / 2, far + rim / 2]) f.box(0, top - low, z, 2 * (half - rim), low, rim)
  // It rises to the foot of the lantern.
  const [x, z] = [half - rim, long / 2 - rim]
  const [u, h] = [2.3, top + 0.02]
  const foot = top - low + 0.05
  f.use('zinc', 0x8f8e88)
  for (const s of both) {
    face(
      f,
      [
        [s * x, foot, mid - z],
        [s * x, foot, mid + z],
        [s * u, h, mid + u],
        [s * u, h, mid - u],
      ],
      new T.Vector3(0, 1, 0),
    )
    face(
      f,
      [
        [-x, foot, mid + s * z],
        [x, foot, mid + s * z],
        [u, h, mid + s * u],
        [-u, h, mid + s * u],
      ],
      new T.Vector3(0, 1, 0),
    )
  }
}

// The rooms at the very back: plain walls with round corners, three windows to the west and a flat
// roof within a parapet, with two roof lights under bars.
function rearRooms(f: Form) {
  const { half, r, top, roof, rim } = rear
  const near = concert.far,
    flat = half - r
  f.use('plaster', plaster, 0.97)
  const windows = [
    [-0.57, 0.57, 2.7, 4.6],
    [-2.28, -1.6, 2.7, 5.1],
    [1.6, 2.28, 2.7, 5.1],
  ]
  const box = ([a, b, c, d]: number[]) => [
    [a, c],
    [b, c],
    [b, d],
    [a, d],
  ]
  f.at(0, 0, far, 180, () => {
    f.slab(box([-flat, flat, 0, top]), -rim, rim, windows.map(box))
    for (const [a, b, c, d] of windows) {
      f.use('plaster', 0x54483c)
      f.slab(box([a, b, c, d]), -0.31, 0.02)
      f.use('wood', 0x6b5a48)
      const n = b - a > 1 ? 2 : 1
      for (const x of [a + 0.03, b - 0.03, ...(n > 1 ? [(a + b) / 2] : [])])
        f.box(x, c, -0.2, 0.06, d - c, 0.05, 0.006)
      for (const y of [c, c + (d - c) * 0.62, d - 0.06])
        f.box((a + b) / 2, y, -0.2, b - a, 0.06, 0.05, 0.006)
      f.use('pane', 0x8f9a98)
      f.slab(box([a, b, c, d]), -0.215, 0.004)
      f.use('plaster', white)
      f.box((a + b) / 2, c - 0.07, 0.02, b - a + 0.14, 0.07, 0.16, 0.01)
    }
    f.use('plaster', plaster, 0.97)
  })
  for (const s of both) {
    f.box(s * (half - rim / 2), 0, (near + far + r) / 2, rim, top, near - far - r)
    const turn =
      (radius: number, y: number) =>
      (u: number, v: number): XYZ => {
        const a = (u * Math.PI) / 2
        return [s * (flat + radius * Math.cos(a)), y + (top - y) * v, far + r - radius * Math.sin(a)]
      }
    const outside = away(s * flat, far + r)
    sheet(f, 16, 1, turn(r, 0), outside)
    sheet(f, 16, 1, turn(r - rim, roof), (p) => outside(p).negate())
    for (let i = 0; i < 16; i++) {
      const [a, b] = [i / 16, (i + 1) / 16]
      face(
        f,
        [turn(r, 0)(a, 1), turn(r, 0)(b, 1), turn(r - rim, 0)(b, 1), turn(r - rim, 0)(a, 1)],
        new T.Vector3(0, 1, 0),
      )
    }
  }
  f.use('zinc', 0x8b8a84)
  const inner = half - rim / 2
  f.box(0, roof - 0.1, (near + far + r) / 2, 2 * inner, 0.1, near - far - r)
  f.box(0, roof - 0.1, far + r / 2 + rim / 4, 2 * flat, 0.1, r - rim / 2)
  for (const s of both)
    for (let i = 0; i < 12; i++) {
      const at = (k: number): XYZ => {
        const a = (k * Math.PI) / 24,
          q = r - rim / 2
        return [s * (flat + q * Math.cos(a)), roof, far + r - q * Math.sin(a)]
      }
      face(f, [[s * flat, roof, far + r], at(i), at(i + 1)], new T.Vector3(0, 1, 0))
    }
  // Bars right across, and shorter ones over the two lights.
  f.use('plaster', 0xd6cdb9)
  const [front, back] = [-42.45, -45.45]
  for (const z of [front, back]) f.box(0, roof, z, 2 * inner - 0.2, 0.22, 0.14, 0.01)
  f.box(-1.6, roof, back - 1, 3.3, 0.16, 0.1, 0.01)
  for (const s of both) {
    const [a, b] = [1.7, 4.6]
    f.use('plaster', 0xd6cdb9)
    for (const x of [a, b]) f.box(s * x, roof, (front + back) / 2, 0.1, 0.2, front - back)
    for (let i = 1; i < 4; i++)
      f.box((s * (a + b)) / 2, roof + 0.06, front + ((back - front) * i) / 4, b - a, 0.14, 0.08, 0.008)
    f.use('plaster', 0x3b3d3c)
    f.box((s * (a + b)) / 2, roof, (front + back) / 2, b - a, 0.012, front - back)
    f.use('pane', 0x9aa4a1)
    f.box((s * (a + b)) / 2, roof + 0.1, (front + back) / 2, b - a, 0.008, front - back)
  }
}

// Low zinc roof over the gallery, with one roof light to each bay on the
// northern slope, as in the air photograph. That picture hides the river slope.
// A47908 shows the cotton ceiling evenly bright, so the same lights are inferred
// there. The pitch is inferred too.
function ridge(f: Form) {
  const eave = { x: 5.75, y: 8.95 },
    top = 9.85
  const at = (x: number, z: number, h = 0): [number, number, number] => [
    x,
    top - ((top - eave.y) * Math.abs(x)) / eave.x + h,
    z,
  ]
  const [near, last] = [-11.84, -30.2]
  const { left, right, half } = lights.gallery
  const up = new T.Vector3(0, 1, 0)
  // Zinc above and a whitewashed ceiling below, which carries the light down.
  const sheetOf = (x0: number, x1: number, z0: number, z1: number) => {
    face(f, [at(x0, z0), at(x1, z0), at(x1, z1), at(x0, z1)], up)
    f.use('plaster', 0xe6e2d8)
    const low = [at(x0, z0, -0.12), at(x1, z0, -0.12), at(x1, z1, -0.12), at(x0, z1, -0.12)]
    face(f, low, up.clone().negate())
    f.use('zinc', 0xb4b2a8)
  }
  for (const s of both) {
    const [l, r] = [s * left, s * right]
    f.use('zinc', 0xb4b2a8)
    sheetOf(0, l, near, last)
    sheetOf(r, s * eave.x, near, last)
    let from = near
    for (const z of [...bays].reverse()) {
      f.use('zinc', 0xb4b2a8)
      sheetOf(l, r, from, z + half)
      from = z - half
      f.use('metal', 0x6f7672)
      for (let i = 0; i <= 6; i++) {
        const q = z + half - (2 * half * i) / 6
        f.bar(at(l, q, 0.03), at(r, q, 0.03), 0.035, 0.05)
      }
      for (const x of [l, (l + r) / 2, r]) f.bar(at(x, z + half, 0.03), at(x, z - half, 0.03), 0.05)
      f.use('pane', 0xb9c2bd)
      face(
        f,
        [at(l, z + half, 0.05), at(r, z + half, 0.05), at(r, z - half, 0.05), at(l, z - half, 0.05)],
        up,
      )
      // Its ribs scatter the sun. No clear pane throws a shadow, so this underside does.
      f.use('plaster', 0xdfe2dc)
      face(
        f,
        [at(l, z + half, 0.03), at(r, z + half, 0.03), at(r, z - half, 0.03), at(l, z - half, 0.03)],
        up.clone().negate(),
      )
    }
    f.use('zinc', 0xb4b2a8)
    sheetOf(l, r, from, last)
  }
  f.box(0, top - 0.02, (near + last) / 2, 0.22, 0.05, near - last, 0.01)
  // The glass over the front hall, dark from the air. Ribbed like that of the gallery, it lets the
  // day in and no beam of the sun: A45534 shows the hall behind the open door without a fleck. From
  // the hall it is an even pale sheet behind the bars. Only a face turned from the sun throws a
  // shadow, so the underside is what stops the beam.
  const h = lights.hall
  const pane = (y: number): [number, number, number][] => [
    [-h.half, y, h.near],
    [h.half, y, h.near],
    [h.half, y, h.far],
    [-h.half, y, h.far],
  ]
  f.use('glaze', 0x5f6866)
  face(f, pane(11.39), up)
  f.use('plaster', 0xbfc6c0)
  face(f, pane(11.37), up.clone().negate())
}

// Hanging borders under the coping of the shoulders and sides.
function border(f: Form) {
  const pitch = run / 15,
    t0 = coping - 0.02
  f.finish = 'plaster'
  for (const s of both) {
    const chart = round(s)
    for (let k = 0; k < 15; k++) {
      const a = k * pitch,
        c = a + pitch / 2,
        half = pitch / 2
      // The mast bracket and the ends of the panel keep the border whole.
      f.paint(0xe4ddcf)
      const joint = a + pitch
      // Pale disc that peeps out between two arches.
      if (k < 14) {
        const disc = oval(joint, t0 - 0.13, 0.155, 0.15, 20)
        between(
          f,
          chart,
          joint - 0.155,
          joint + 0.155,
          8,
          (t) => t0 - 0.13 - 0.15 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)),
          (t) => Math.min(t0, t0 - 0.13 + 0.15 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2))),
          0.005,
        )
        f.paint(0xb3ab9b)
        stroke(
          f,
          chart,
          disc.filter(([, y]) => y <= t0),
          0.009,
          0.009,
        )
      }
      // Cloud with stepped lobes, drawn in stripes.
      const drop = (x: number) => {
        const q = Math.abs(x)
        if (q < 0.1) return 0.31 + 0.055 * Math.sqrt(1 - (q / 0.1) ** 2)
        if (q < 0.185) return 0.215 + 0.03 * Math.sqrt(1 - ((q - 0.14) / 0.046) ** 2)
        return Math.max(0.03, 0.135 + 0.03 * Math.sqrt(Math.max(0, 1 - ((q - 0.215) / 0.045) ** 2)))
      }
      const cloud = 0.26
      f.paint(tan)
      const n = 26
      for (let i = 0; i < n; i++) {
        const x = (j: number) => -cloud + (2 * cloud * j) / n
        f.paint(i % 3 === 1 ? 0xb09c80 : tan)
        const mid = drop((x(i) + x(i + 1)) / 2)
        between(
          f,
          chart,
          c + x(i),
          c + x(i + 1),
          1,
          () => t0 - mid,
          () => t0,
          0.008,
        )
      }
      f.paint(bark)
      stroke(
        f,
        chart,
        curve(n, (t) => {
          const x = -cloud + 2 * cloud * t
          return [c + x, t0 - drop(x)]
        }),
        0.014,
        0.012,
      )
      // The black arch swells at its head.
      f.paint(ink)
      stroke(
        f,
        chart,
        curve(18, (t) => [
          c - half * Math.cos(Math.PI * t),
          t0 - 0.37 + 0.352 * Math.sin(Math.PI * t) ** 0.8,
        ]),
        (t) => 0.012 + 0.02 * Math.sin(Math.PI * t),
        0.016,
      )
      // Drapery on the round shoulders only, a tassel at every joint.
      const z = shoulder.z - (joint - lengths[0] - lengths[1])
      const plain = z > panel.near
      if (plain || k === 0) {
        f.paint(haze)
        const sag = (t: number) => t0 - 0.5 - 0.15 * Math.sin(Math.PI * t) ** 0.85
        between(
          f,
          chart,
          a + 0.03,
          joint - 0.03,
          12,
          (t) => sag(t) - 0.012 - 0.045 * Math.sin(Math.PI * t),
          (t) => sag(t),
        )
        f.paint(0x8b958d)
        stroke(
          f,
          chart,
          curve(12, (t) => [
            a + 0.03 + (pitch - 0.06) * t,
            sag(t) - 0.012 - 0.045 * Math.sin(Math.PI * t),
          ]),
          0.009,
        )
      }
      f.paint(0x8c8672)
      fill(f, chart, oval(joint, t0 - 0.49, 0.042, 0.034, 12), 0.016)
      const y = t0 - 0.53
      fill(f, chart, [
        [joint - 0.012, y],
        [joint + 0.012, y],
        [joint + 0.026, y - 0.13],
        [joint - 0.026, y - 0.13],
      ])
      f.paint(0x5d5345)
      fill(f, chart, [
        [joint - 0.028, y - 0.13],
        [joint + 0.028, y - 0.13],
        [joint + 0.012, y - 0.25],
        [joint - 0.012, y - 0.25],
      ])
    }
    waves(f, chart, 0.02, run - 0.05, Math.round(run / 0.6))
  }
}
// Running wave over the plinth, sage grey under a dark line, traced from the large scan of A45534.
// Each wave rises slowly towards the door, rolls over in a curl with a bead at its end, and the
// next one starts under the curl.
function waves(f: Form, chart: Chart, from: number, to: number, n: number) {
  const step = (to - from) / n
  // Height over the plinth, from the curl of the next wave at 0 to the crest at 1.
  const height = (q: number) =>
    1 + (q < 0.35 ? 0.12 + 0.085 * (1 - q / 0.35) ** 2.4 : 0.12 + 0.125 * ((q - 0.35) / 0.65) ** 1.7)
  for (let j = 0; j < n; j++) {
    const a = from + j * step
    const { centre, half } = fountainSill
    const z = shoulder.z - (a + step / 2 - lengths[0] - lengths[1])
    if (chart(a, 1, 0)[0] < -7.4 && Math.abs(z - centre) < half + 0.4) continue
    f.paint(0x8fa198)
    between(
      f,
      chart,
      a,
      a + step,
      14,
      () => 1.002,
      (t) => height(1 - t),
    )
    f.paint(0x3f4346)
    const curl = curve(18, (t) => {
      const w = Math.PI * (0.3 + 1.75 * t),
        r = 0.056 * (1 - 0.66 * t)
      return [a - 0.036 + r * Math.cos(w), 1.206 + r * Math.sin(w)]
    })
    stroke(f, chart, [...curve(16, (t) => [a + step * (1 - t), height(t)]), ...curl.slice(1)], 0.017)
    const [x, y] = curl.at(-1)!
    fill(f, chart, oval(x - 0.012, y + 0.004, 0.02, 0.019, 10), 0.004)
  }
}

// Fine drawing on the front: a border with half rounds, a volute and long
// drops with tassels on every face of the stepped corners.
function drawing(f: Form) {
  f.finish = 'plaster'
  const y0 = 12.24
  const line: Point[] = [[-2.99, y0]]
  for (let j = -2; j <= 2; j++)
    line.push(
      [1.17 * j - 0.25, y0],
      ...curve(12, (t): Point => [
        1.17 * j - 0.19 * Math.cos(Math.PI * t),
        y0 - 0.03 - 0.19 * Math.sin(Math.PI * t),
      ]),
      [1.17 * j + 0.25, y0],
    )
  line.push([2.99, y0])
  f.paint(sage)
  stroke(f, front, line, 0.02)
  for (const s of both) {
    const m: Chart = (x, y, h) => [s * x, y, h]
    f.paint(sage)
    stroke(
      f,
      m,
      [
        ...curve(9, (t): Point => [
          2.99 + 0.42 * (1 - Math.cos((t * Math.PI) / 2)),
          y0 - 0.37 * Math.sin((t * Math.PI) / 2),
        ]),
        [3.41, 10.6],
        [3.24, 10.6],
        [3.24, 10.93],
        [3.4, 10.93],
      ],
      0.02,
    )
    // Three rectangles inside each other (A45536).
    for (const i of [1, 2]) {
      const [l, t] = [3.24 + 0.032 * i, 0.045 * i]
      const r = 3.41 - 0.032 * i
      stroke(
        f,
        m,
        [
          [l, 10.6 + t],
          [r, 10.6 + t],
          [r, 10.93 - t],
          [l, 10.93 - t],
          [l, 10.6 + t],
        ],
        0.012,
      )
    }
    f.paint(ink)
    stroke(
      f,
      m,
      [
        [3.6, 12.34],
        ...curve(30, (t): Point => {
          const a = Math.PI * (0.35 + 3.1 * t),
            r = 0.155 * (1 - 0.86 * t)
          return [3.4 + r * Math.cos(a) * 1.05, 12.17 + r * Math.sin(a)]
        }),
      ],
      (t) => 0.026 - 0.012 * t,
      0.014,
    )
    // Front and side face of every step carry one drop, as wide as the face (A45536).
    for (let k = 1; k < steps.length; k++) {
      const { x, z } = steps[k],
        inner = steps[k - 1].x
      dropped(f, (a, y, h) => [s * a, y, z + h], (x + inner) / 2, (x - inner) / 2 - 0.008, 10.44)
    }
    for (let k = 0; k < steps.length; k++) {
      const { x, z } = steps[k],
        back = steps[k + 1]?.z ?? shoulder.front
      const side: Chart = (a, y, h) => [s * (x + h), y, a]
      if (k < 3) dropped(f, side, (z + back) / 2, (z - back) / 2 - 0.008, 10.4)
      else {
        // Two long S curves close the row beside the shoulder.
        f.paint(ink)
        for (const [o, l] of [
          [-0.33, 0.62],
          [-0.47, 0.52],
        ])
          stroke(
            f,
            side,
            curve(30, (t): Point => {
              if (t < 0.7) {
                const q = t / 0.7
                return [z + o + 0.045 * Math.sin(q * 2 * Math.PI), 12.36 - l * q]
              }
              const a = (Math.PI * 1.7 * (t - 0.7)) / 0.3
              return [z + o - 0.055 + 0.055 * Math.cos(a), 12.36 - l - 0.055 * Math.sin(a)]
            }),
            (t) => 0.012 + 0.034 * Math.sin(Math.PI * Math.min(1, t * 1.25)) ** 2,
            0.014,
          )
        dropped(f, side, z - 0.13, 0.122, 10.4)
      }
    }
  }
}
function dropped(f: Form, chart: Chart, c: number, w: number, end: number) {
  const high = 12.36,
    join = 11.72,
    // Two cords come together at a small bar and run on side by side to the tassel.
    neck = Math.min(0.026, w * 0.4)
  f.finish = 'plaster'
  f.paint(0xbfc3b4)
  fill(
    f,
    chart,
    [
      [c - w, high],
      [c + w, high],
      ...curve(8, (t): Point => [c + neck + (w - neck) * (1 - t) ** 1.7, high - (high - join) * t]),
      ...curve(8, (t): Point => [c - neck - (w - neck) * t ** 1.7, join + (high - join) * t]).slice(
        0,
        -1,
      ),
    ],
    0.006,
  )
  f.paint(ink)
  for (const s of both)
    stroke(
      f,
      chart,
      [
        ...curve(9, (t): Point => [
          c + s * (neck + (w - neck) * (1 - t) ** 1.7),
          high - (high - join) * t,
        ]),
        [c + s * 0.006, end + 0.03],
      ],
      0.013,
      0.012,
    )
  stroke(
    f,
    chart,
    [
      [c - neck - 0.008, join],
      [c + neck + 0.008, join],
    ],
    0.016,
    0.014,
  )
  // Little yoke and a russet tassel.
  stroke(
    f,
    chart,
    curve(8, (t): Point => [c + 0.055 * (2 * t - 1), end - 0.045 + 0.05 * Math.sin(Math.PI * t) ** 0.7]),
    0.017,
    0.016,
  )
  f.paint(0x9c5a43)
  fill(
    f,
    chart,
    [
      [c - 0.012, end],
      [c + 0.012, end],
      [c + 0.04, end - 0.17],
      [c - 0.04, end - 0.17],
    ],
    0.01,
  )
}

// The golden splay of the great arch and the painted screen inside it.
function portal(f: Form) {
  f.use('plaster', 0xab947a)
  const lining = (t: number, d: number): XYZ => {
    const w = 2.3 - 0.56 * d,
      h = 3.06 - 0.91 * d,
      z = -0.901 * d
    const straight = 5.58
    const l = 2 * straight + 9,
      s = t * l
    if (s < straight) return [w, 1 + s, z]
    if (s > l - straight) return [-w, 1 + l - s, z]
    const a = ((s - straight) / 9) * Math.PI
    return [w * Math.cos(a), 6.58 + h * Math.sin(a), z]
  }
  sheet(
    f,
    96,
    4,
    lining,
    (p) => new T.Vector3(-p.x, p.y > 6.58 ? 6.58 - p.y : 0, 0.2),
    (u, v) => {
      // Gold paint, laid by hand in soft clouds.
      const n = Math.sin(u * 61 + 3 * Math.sin(v * 5)) * Math.sin(u * 23 + v * 7)
      return new T.Color(0xab947a).multiplyScalar(1 + 0.045 * n)
    },
  )
  // White plinth under the gold on either side, a hand's breadth over the landing (A45534).
  f.paint(foot)
  for (const side of both) {
    const at = (d: number, y: number): XYZ => [side * (2.288 - 0.56 * d), y, -0.901 * d + 0.006]
    sheet(
      f,
      4,
      1,
      (u, v) => at(u, 1 + 0.24 * v),
      (p) => new T.Vector3(-p.x, 0, 0.2),
    )
    sheet(
      f,
      4,
      1,
      (u, v) => {
        const [x, y, z] = at(u, 1.24)
        return [x + side * 0.02 * v, y, z]
      },
      () => new T.Vector3(0, 1, 0),
    )
  }
  // Cream bead on the arris with a sea-green line round it.
  const rim = (d: number, z: number, n = 72) =>
    curve(n, (t): Point => {
      const l = 2 * 5.58 + 9,
        s = t * l
      if (s < 5.58) return [2.31 + d, 1 + s]
      if (s > l - 5.58) return [-2.31 - d, 1 + l - s]
      const a = ((s - 5.58) / 9) * Math.PI
      return [(2.31 + d) * Math.cos(a), 6.58 + (3.07 + d) * Math.sin(a)]
    }).map(([x, y]): XYZ => [x, y, z])
  f.paint(white)
  f.tube(rim(0.01, 0), 0.042, 10)
  f.paint(sage)
  stroke(
    f,
    front,
    rim(0.085, 0).map(([x, y]): Point => [x, y]),
    0.055,
  )

  // Screen: cream plaster round the door and its fanlight, warmer than the walls outside.
  f.paint(0xedd9b0)
  const w = 1.8,
    spring = 6.18
  f.slab(
    [
      [-w, 1],
      ...curve(40, (t): Point => [-w * Math.cos(Math.PI * t), 6.58 + 2.2 * Math.sin(Math.PI * t)]).map(
        ([x, y]) => [x, y],
      ),
      [w, 1],
      [1.09, 1],
      ...curve(40, (t): Point => [
        1.09 * Math.cos(Math.PI * t),
        spring + 1.735 * Math.sin(Math.PI * t),
      ]).map(([x, y]) => [x, y]),
      [-1.09, 1],
    ],
    -1.19,
    0.12,
  )
  const ring = (i: number, n: number, rx: number, ry: number): Point => {
    const a = (Math.PI * i) / n
    return [rx * Math.cos(a), spring + ry * Math.sin(a)]
  }
  // Thirteen rays of the sun round the fanlight, each with a drawn point and a round valley
  // beside it, sand inside a russet line. Angles and lengths from the 2,000 px scan of A45534.
  const quarter = [3, 14.7, 26, 38, 52, 70]
  const tips = [...quarter, 90, ...quarter.map((a) => 180 - a).reverse()].map((a) => (a * Math.PI) / 180)
  const flame: Point[] = [],
    root: Point[] = []
  for (let i = 0; i < tips.length - 1; i++)
    for (let j = i ? 1 : 0; j <= 12; j++) {
      const t = j / 12,
        a = tips[i] + (tips[i + 1] - tips[i]) * t
      const out = Math.abs(2 * t - 1) ** 3.4
      flame.push([(1.2 + 0.24 * out) * Math.cos(a), spring + (1.94 + 0.32 * out) * Math.sin(a)])
      root.push([1.1 * Math.cos(a), spring + 1.745 * Math.sin(a)])
    }
  f.paint(honey)
  for (let i = 1; i < flame.length; i++)
    fill(f, screen, [root[i - 1], flame[i - 1], flame[i], root[i]], 0.006)
  f.paint(russet)
  stroke(f, screen, flame, 0.036, 0.012)
  // The painted edge runs up the jamb and on round the arch. Dark cells against the reveal,
  // then a buff band, a white line and a broad russet zigzag. A tooth is 53 cm high.
  const teeth = 32,
    rise = 5.58,
    arc = curve(60, (t): Point => [
      1.605 * Math.cos((t * Math.PI) / 2),
      6.58 + 2.02 * Math.sin((t * Math.PI) / 2),
    ])
  const run = [0]
  for (let i = 1; i < arc.length; i++)
    run.push(run[i - 1] + Math.hypot(arc[i][0] - arc[i - 1][0], arc[i][1] - arc[i - 1][1]))
  const long = rise + run[60]
  const edgeAt = (l: number, out: number): Point => {
    if (l <= rise) return [1.605 + out, 1 + l]
    const i = Math.max(
      1,
      run.findIndex((v) => v >= l - rise - 1e-9),
    )
    const t = (l - rise - run[i - 1]) / (run[i] - run[i - 1])
    const [a, b] = [0, 1].map((k) => arc[i - 1][k] + (arc[i][k] - arc[i - 1][k]) * t)
    const n = Math.hypot(a / 1.605 ** 2, (b - 6.58) / 2.02 ** 2)
    return [a + (out * a) / 1.605 ** 2 / n, b + (out * (b - 6.58)) / 2.02 ** 2 / n]
  }
  const zig = (out: number) =>
    Array.from({ length: teeth + 1 }, (_, i) =>
      edgeAt((i * long) / teeth, out + (i % 2 ? -0.077 : 0.077)),
    )
  for (const s of both) {
    const m: Chart = (x, y, h) => screen(s * x, y, h)
    f.paint(0x3f3a37)
    stroke(
      f,
      m,
      Array.from({ length: 97 }, (_, i) => edgeAt((i * long) / 96, 0.13)),
      0.12,
      0.004,
    )
    f.paint(honey)
    stroke(f, m, zig(0.06), 0.08, 0.007)
    f.paint(0xf4ecdc)
    stroke(f, m, zig(0.029), 0.02, 0.01)
    f.paint(russet)
    stroke(f, m, zig(0), 0.044, 0.012)
    // Russet ovals behind the lance, an orange light on the side of the zigzag.
    for (let i = 0; i < 8; i++) {
      const y = 1.53 + i * 0.54
      const egg = (r: number, h: number, x = 1.347) =>
        curve(20, (t): Point => [x + r * Math.cos(tau * t), y + h * Math.sin(tau * t)]).slice(1)
      f.paint(russet)
      fill(f, m, egg(0.135, 0.192), 0.006)
      f.paint(0xd9b27c)
      fill(f, m, egg(0.115, 0.17), 0.01)
      f.paint(0x9a5237)
      fill(f, m, egg(0.083, 0.15, 1.325), 0.014)
    }
    // Scalloped sea-green edge beside the door.
    f.paint(0xc4d3c4)
    const lobes = 34
    for (let i = 0; i < lobes; i++) {
      const h = (spring - 1.4) / lobes,
        y = 1 + i * h
      fill(
        f,
        m,
        [
          [1.09, y],
          ...curve(6, (t): Point => [1.125 + 0.045 * Math.sin(Math.PI * t), y + h * t]),
          [1.09, y + h],
        ],
        0.007,
      )
    }
  }
}

// A46152S and A46153S. A red funnel leans out of the wall. Shells in green,
// white and cobalt sit in it, large and small in turn, and shrink on the way
// down. Their tones were measured beside the ivory in the same shade. The arch below has a rounded frame and a slate grey reveal.
function niche(f: Form) {
  const { centre, plane } = fountainSill
  const rx = 1.259,
    ry = 2.065,
    spring = 5.85,
    neck = 5.5
  const at = (x: number, y: number, d: number): XYZ => [-plane - d, y, centre + x]
  // Follow the arch from the head (0) down one side, by angle then height.
  const quarter = 2.75
  const inner = (l: number, w = 0): Point =>
    l < quarter
      ? [
          (rx + w) * Math.sin((l / quarter) * (Math.PI / 2)),
          spring + (ry + w * 1.35) * Math.cos((l / quarter) * (Math.PI / 2)),
        ]
      : [rx + w, spring - (l - quarter)]
  // The rim, fitted to fifteen points of A46152S: an ellipse down to the shoulder, just above the
  // spring of the arch, then a hollow curve in to the frame.
  const rim = { x: 1.78, foot: 1.708, y: 5.9, high: 3.12, l: 2.65 }
  const outer = (l: number): Point => {
    if (l < rim.l) {
      const a = (l / rim.l) * (Math.PI / 2)
      const pinch = 0.45 * Math.max(0, l / rim.l - 0.6) ** 2
      return [rim.x * Math.sin(a) - pinch, rim.y + rim.high * Math.cos(a)]
    }
    const c = Math.max(0, 1 - (l - rim.l) / (end - rim.l))
    return [rim.foot - (rim.foot - rx - 0.19) * Math.sqrt(1 - c * c), neck + (rim.y - neck) * c]
  }
  const end = quarter + spring - neck
  const lip = (l: number) => {
    // A46152S from the side: the funnel leans out furthest at its head.
    if (l < rim.l) return 0.32 + 0.4 * Math.cos((l / rim.l) * (Math.PI / 2)) ** 0.5
    return 0.09 + 0.23 * Math.max(0, 1 - (l - rim.l) / (end - rim.l)) ** 0.7
  }
  // Point on the splay. The third number lifts it towards the viewer.
  const splay = (s: number, l: number, r: number, h = 0): XYZ => {
    const [a, b] = inner(l, 0.17),
      [c, d] = outer(l)
    const depth = 0.07 + (lip(l) - 0.07) * r
    return at(
      s * (a + (c - a) * r - h * 0.45),
      b + (d - b) * r - (l < quarter ? h * 0.45 : 0),
      depth + h,
    )
  }
  const inwards = (p: T.Vector3) => new T.Vector3(-1, (6.2 - p.y) * 0.2, (centre - p.z) * 0.8)
  const outside = (p: T.Vector3) => new T.Vector3(-0.2, p.y > spring ? p.y - spring : 0, p.z - centre)
  f.finish = 'tile'
  for (const s of both) {
    f.use('plaster', 0x6f5547)
    sheet(f, 60, 3, (u, v) => splay(s, u * end, v), inwards)
    // Cobalt ground that shows between the feet of the shells.
    f.paint(0x5f6488)
    sheet(f, 50, 2, (u, v) => splay(s, u * 2.55, 0.4 * v, 0.008), inwards)
    f.paint(0x5d625a)
    sheet(f, 50, 1, (u, v) => splay(s, u * 2.55, 0.4 + 0.08 * v, 0.008), inwards)
    // Rounded lip, then the plaster back of the hood.
    const n = 72
    const row = Array.from({ length: n + 1 }, (_, i) => {
      const l = (end * i) / n,
        [x, y] = outer(l)
      return at(s * x, y, lip(l))
    })
    f.use('plaster', 0x977560)
    f.tube(row, 0.03, 8)
    f.use('plaster', plaster)
    sheet(
      f,
      60,
      4,
      (u, v) => {
        const [x, y] = outer(u * end)
        const flare = 0.02 + 0.15 * v * v
        const a = Math.min(1, (u * end) / quarter) * (Math.PI / 2)
        return at(s * (x + flare * Math.sin(a)), y + flare * Math.cos(a), lip(u * end) * (1 - v) - 0.004)
      },
      outside,
    )
    // Rounded frame of the arch down to the sill, dark behind and rose in front.
    const frame = (w: number, d: number) => (l: number) => {
      const [x, y] = inner(l, w)
      return at(s * x, y, d)
    }
    const full = quarter + spring - 1
    const mould: [number, number, number][] = [
      [0, -0.01, 0xa87b69],
      [0.012, 0.075, 0xa87b69],
      [0.05, 0.11, 0xb08674],
      [0.1, 0.112, 0xa87b69],
      [0.145, 0.085, 0x6b3a2e],
      [0.18, 0.02, 0x5a3026],
      [0.2, -0.01, 0x5a3026],
    ]
    for (let j = 1; j < mould.length; j++) {
      f.paint(mould[j][2])
      const [a, b] = [mould[j - 1], mould[j]]
      sheet(
        f,
        44,
        1,
        (u, v) => {
          const l = u * full
          return frame(a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v)(l)
        },
        j < 4 ? inwards : (p) => outside(p).add(new T.Vector3(-0.6, 0, 0)),
      )
    }
    // Thin moulding that runs down outside the frame from the neck.
    f.paint(0x9b6a56)
    f.tube([at(s * (rx + 0.215), neck + 0.05, 0.02), at(s * (rx + 0.215), 1.0, 0.02)], 0.022, 6)
    // Slate grey reveal back to the gilded slats, with a brown shadow gap.
    f.use('plaster', 0x5a5658)
    sheet(
      f,
      44,
      1,
      (u, v) => {
        const [x, y] = inner(u * full, -0.002)
        return at(s * x, y, -0.01 - 0.25 * v)
      },
      inwards,
    )
    f.paint(0x6b4a2c)
    sheet(
      f,
      44,
      1,
      (u, v) => {
        const [x, y] = inner(u * full, -0.002)
        return at(s * x, y, -0.26 - 0.1 * v)
      },
      inwards,
    )
  }

  // Shells. Where along the arch, half its spread at the foot and at the round
  // end, how far out it reaches, and whether it is a large green one or a small cobalt one.
  const cells: { l: number; foot: number; r: number; reach: number; large: boolean }[] = [
    { l: 0.5, foot: 0.13, r: 0.28, reach: 0.77, large: false },
    { l: 1.03, foot: 0.17, r: 0.32, reach: 0.75, large: true },
    { l: 1.44, foot: 0.1, r: 0.17, reach: 0.65, large: false },
    { l: 1.77, foot: 0.11, r: 0.2, reach: 0.66, large: true },
    { l: 2.04, foot: 0.09, r: 0.15, reach: 0.6, large: false },
    { l: 2.28, foot: 0.1, r: 0.17, reach: 0.63, large: true },
    { l: 2.6, foot: 0.14, r: 0.2, reach: 0.51, large: true },
  ]
  const span = (l: number) => {
    const p = new T.Vector3(...splay(1, l, 0)),
      q = new T.Vector3(...splay(1, l, 1))
    return p.distanceTo(q)
  }
  const stretch = (l: number, r: number) =>
    new T.Vector3(...splay(1, l + 0.01, r)).distanceTo(new T.Vector3(...splay(1, l - 0.01, r))) / 0.02
  const green = new T.Color(0x626750),
    ivory = new T.Color(0xdfe3d6),
    teal = new T.Color(0x5d625a),
    cobalt = new T.Color(0x5f6488),
    pale = new T.Color(0xa2aba0)
  const shellAt = (
    s: number,
    c: { l: number; foot: number; r: number; reach: number; large: boolean },
    lift: number,
    last: boolean,
  ) => {
    const deep = span(c.l),
      rc = c.reach - c.r / deep,
      wide = stretch(c.l, rc)
    // Round end drawn in metres on the splay, then carried back to l and r.
    const rimAt = (p: number): [number, number] => {
      const a = Math.PI * (1.12 * p - 0.06)
      return [c.l - (c.r * Math.cos(a)) / wide, rc + (c.r * Math.sin(a)) / deep]
    }
    const footAt = (p: number): [number, number] => [c.l + c.foot * (2 * p - 1), 0.02]
    const dish = (p: number, q: number): XYZ => {
      const [a, b] = footAt(p),
        [d, e] = rimAt(p)
      // Straight flutes from the foot that open into a round bowl.
      const l = a + (d - a) * q ** 1.25,
        r = b + (e - b) * q
      const hollow =
        Math.sin(Math.PI * Math.min(1, Math.max(0, p))) * Math.sin(Math.PI * Math.min(1, q * 0.98))
      const [x, y, z] = splay(l < 0 ? -s : s, Math.abs(l), Math.min(0.985, r), lift - 0.018 * hollow)
      return [x, y, z]
    }
    f.use('plaster')
    sheet(f, 14, 26, dish, inwards, (p, q) => {
      const side = 0.86 + 0.14 * Math.sin(Math.PI * p)
      if (last) return pale.clone().multiplyScalar(side * (1.1 - 0.2 * q))
      const t = T.MathUtils.smoothstep(q, 0.4, 0.62)
      return (c.large ? ivory : cobalt)
        .clone()
        .lerp(c.large ? green : teal, t)
        .multiplyScalar(side)
    })
    f.paint(0x857558)
    f.tube(
      Array.from({ length: 21 }, (_, i) => dish(i / 20, 1)).map(
        (p) => [p[0] - 0.004, p[1], p[2]] as XYZ,
      ),
      0.007,
      5,
    )
  }
  for (const s of both) {
    for (const c of cells) if (!c.large) shellAt(s, c, 0.022, false)
    cells.forEach((c, i) => c.large && shellAt(s, c, 0.044 + 0.002 * i, i === cells.length - 1))
  }
  shellAt(1, { l: 0, foot: 0.2, r: 0.37, reach: 0.8, large: true }, 0.062, false)

  // Row of small gilt shells standing on the frame round the head.
  const count = 15
  for (let i = 0; i < count; i++) {
    const l = ((i - (count - 1) / 2) * 2 * 1.42) / (count - 1),
      s = l < 0 ? -1 : 1
    const hw = 0.108
    const fan = (p: number, q: number): XYZ => {
      const a = Math.PI * p
      const m = l - hw * Math.cos(a) * (0.72 + 0.28 * q)
      const rise = 0.005 + 0.165 * q * (0.3 + 0.7 * Math.sin(a))
      return splay(
        m < 0 ? -1 : 1,
        Math.abs(m),
        rise / span(Math.abs(m)),
        0.082 + 0.02 * Math.sin(a * 7) ** 2 * q * 0.4,
      )
    }
    f.use('plaster')
    sheet(f, 14, 3, fan, inwards, (p, q) =>
      new T.Color(0xd2bf8e).multiplyScalar((0.82 + 0.2 * Math.cos(p * Math.PI * 14)) * (0.8 + 0.3 * q)),
    )
    f.paint(0xe2d3aa)
    f.tube(
      Array.from({ length: 13 }, (_, k) => fan(k / 12, 1)),
      0.009,
      4,
    )
    void s
  }

  // Sill with a row of small blue scallops under it.
  f.use('plaster', white)
  f.at(-plane, 0, centre, 90, () => {
    f.box(0, 0.95, -0.13, 2 * (rx + 0.24), 0.06, 0.52, 0.01)
    f.use('plaster', 0xa8b8bd)
    for (let i = -4; i <= 4; i++)
      f.slab(
        [
          [i * 0.3 - 0.145, 0.95],
          ...curve(9, (t): Point => [
            i * 0.3 - 0.145 * Math.cos(Math.PI * t),
            0.93 - 0.1 * Math.sin(Math.PI * t),
          ]).map(([x, y]) => [x, y]),
          [i * 0.3 + 0.145, 0.95],
        ],
        0.1,
        0.012,
      )
  })
}

// Strip of turf at the foot of the river side (A45536, A46152S), rounded at its
// two ends. Hung on the main thread, in the frame of the entrance.
export function britishLawn() {
  const [near, last] = [-3.4, -31]
  const edge = (z: number) => {
    const end = Math.min(1, Math.max(0, Math.min(near - z, z - last) / 1.5))
    return -(7.72 + 1.65 * Math.sqrt(1 - (1 - end) ** 2))
  }
  // Closer points at the ends, where the outline turns.
  const n = 40
  const rim = Array.from({ length: n + 1 }, (_, k): Point => {
    const z = near + ((last - near) * (1 - Math.cos((Math.PI * k) / n))) / 2
    return [edge(z), z]
  })
  const back = -(wall + 0.05)
  grassPlot(
    'britain-lawn',
    [...rim, [back, last], [back, -11.6], [-7.62, -11.6], [-7.62, near]],
    () => 0.06,
  )
}

// Carved spray on the corner of the concert hall: a large yellow flower with a small
// one beside it, long leaves and one hanging strand (A45536). Positions were read
// through the camera of that plate. The other corner is in no photograph.
function spray(f: Form) {
  const [cx, cy, z] = [-5.27, 13.6, -30.24]
  const greens = [0x7c8a6a, 0x6d7d60, 0x8a9573, 0x5f7056]
  // A leaf with a raised rib. `a` is its direction from straight down.
  const frond = (x: number, y: number, long: number, a: number, h: number, wide = 0.062) => {
    const [dx, dy] = [Math.sin(a), -Math.cos(a)],
      n = 7
    const colour = greens[Math.floor(f.random() * greens.length)]
    const curl = 0.25 * (f.random() - 0.5)
    const at = (t: number, e: number): [number, number, number] => {
      const w = e * wide * Math.sin(Math.PI * Math.min(1, t ** 0.75)) ** 0.8,
        bow = curl * long * t * t
      return [
        x + dx * long * t - dy * (w + bow),
        y + dy * long * t + dx * (w + bow),
        z + 0.015 + h * Math.sin(Math.PI * (0.12 + 0.8 * t)) + (e ? 0 : 0.035 * Math.sin(Math.PI * t)),
      ]
    }
    for (let i = 0; i < n; i++)
      for (const e of both) {
        const [t, u] = [i / n, (i + 1) / n]
        f.use('plaster', e > 0 ? colour : 0xa9b08c, 0.9 + 0.2 * f.random())
        face(f, [at(t, 0), at(u, 0), at(u, e), at(t, e)], new T.Vector3(0, 0, 1))
      }
  }
  const flower = (x: number, y: number, r: number, h: number) => {
    for (const [row, k, tint] of [
      [15, 1, 0xe8d79a],
      [11, 0.72, 0xe2c87c],
    ])
      for (let i = 0; i < row; i++) {
        const a = (2 * Math.PI * (i + 0.5 * (k < 1 ? 1 : 0))) / row + 0.12 * (f.random() - 0.5)
        const long = r * k * (0.92 + 0.16 * f.random()),
          lift = h + (k < 1 ? 0.04 : 0)
        const at = (t: number, e: number): [number, number, number] => {
          const w = e * r * 0.17 * Math.sin(Math.PI * Math.min(1, 0.12 + 0.85 * t)) ** 0.7
          return [
            x + Math.cos(a) * long * t - Math.sin(a) * w,
            y + Math.sin(a) * long * t + Math.cos(a) * w,
            z + lift + 0.05 * Math.sin(Math.PI * t) - (e ? 0.012 : 0),
          ]
        }
        f.use('plaster', tint, 0.93 + 0.14 * f.random())
        for (let j = 0; j < 4; j++)
          for (const e of both)
            face(
              f,
              [at(j / 4, 0), at((j + 1) / 4, 0), at((j + 1) / 4, e), at(j / 4, e)],
              new T.Vector3(0, 0, 1),
            )
      }
    f.use('plaster', 0xc79a4e)
    f.at(x, y, z + h + 0.03, 0, () => {
      for (let i = 0; i < 19; i++) {
        const [q, a] = [r * 0.22 * Math.sqrt(i / 19), i * 2.4]
        f.ball(q * Math.cos(a), q * Math.sin(a), 0.03, r * 0.055, 0, [0xc79a4e])
      }
    })
  }
  // Leaves behind the flowers: a wide fan below, short ones along the coping.
  for (let i = 0; i < 26; i++) {
    const a = -1.15 + (2.3 * i) / 25 + 0.1 * (f.random() - 0.5)
    // The corner of the wall cuts the fan short on the left.
    const long = Math.min(0.62 + 0.3 * Math.cos(a) * f.random(), a < 0 ? 0.5 / Math.sin(-a) : 9)
    frond(cx + 0.1 * Math.sin(a), cy - 0.05, long, a, 0.05 + 0.05 * f.random())
  }
  for (const [x, a] of [
    [0.3, 1.25],
    [0.42, 1.1],
    [0.62, 1.35],
    [0.72, 1.12],
    [0.78, 0.95],
  ])
    frond(cx + x, cy - 0.1 - x * 0.18, 0.42, a, 0.05)
  // The strand, in overlapping pairs.
  for (let i = 0; i < 9; i++)
    for (const s of both)
      frond(
        cx - 0.2 + 0.025 * Math.sin(i * 1.7) + s * 0.035,
        cy - 0.6 - i * 0.255,
        0.42,
        s * (0.16 + 0.1 * f.random()),
        0.05,
        0.045,
      )
  flower(cx, cy, 0.33, 0.13)
  flower(cx + 0.7, cy - 0.24, 0.17, 0.1)
}

// The gallery roof on its own. It keeps the sun out, but the bake of the sky looks
// through it: the photographer of A47908 found the gallery as bright as day under
// lights whose number and size nobody recorded.
export function britishRidge() {
  const f = new Form(4792)
  ridge(f)
  return f
}

// White irons that hold each mast to the wall, a metre and a half under the coping: a collar with
// a broad disc in front, and two rods that end in forks (A46152S, A45536).
function clasps(f: Form) {
  const y = 0.87 * coping
  for (const s of both)
    for (const z of [-4.3, -9.7]) {
      const mast = s * 7.83
      f.use('metal', 0xe8e5dc)
      f.lathe(
        mast,
        z,
        [
          [y - 0.05, 0.08],
          [y - 0.045, 0.1],
          [y + 0.045, 0.1],
          [y + 0.05, 0.08],
        ],
        14,
      )
      f.tube(
        [
          [mast + s * 0.09, y, z],
          [mast + s * 0.095, y, z],
          [mast + s * 0.125, y, z],
          [mast + s * 0.13, y, z],
        ],
        (t) => (t > 0.02 && t < 0.98 ? 0.165 : 0.001),
        18,
      )
      // One rod above the other. Both run along the wall towards the street and end in a fork.
      const along = 0.75
      const wall = s * (shoulder.x + shoulder.r - 0.01)
      for (const e of [-1, 1]) {
        f.tube(
          [
            [mast, y + e * 0.09, z],
            [wall, y + e * 0.09, z + along],
          ],
          0.022,
          6,
        )
        for (const d of [-1, 1])
          f.tube(
            [
              [wall + s * 0.035, y + e * 0.09, z + 0.88 * along],
              [wall, y + e * 0.09 + d * 0.07, z + along + 0.03],
            ],
            0.015,
            5,
          )
      }
    }
}

export function britishBody() {
  const f = new Form(76)
  shell(f)
  gallery(f)
  border(f)
  clasps(f)
  drawing(f)
  portal(f)
  niche(f)
  for (const [x, z, , , vessel] of sites) if (vessel === 'blue') glazedTub(f, x, z, -90)
  return f
}
