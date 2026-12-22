import * as T from 'three'
import { Form, type XYZ } from './cours/form.ts'
import {
  between,
  curve,
  face,
  fill,
  oval,
  sheet,
  stroke,
  type Chart,
  type Point,
} from './britishPaint.ts'
import { britishSite } from './britishMetal.ts'
import { bays, fountainSill } from './britishSide.ts'
import { lights } from './britishPlan.ts'

// The plaster of the British pavilion and what was painted on it. Frame of
// the entrance: +z out of the door, the river to the left (-x). Measured from
// A45534 (front), A45536 (corner), A46152S and A46153S (shell niche).
const plaster = 0xebddc4,
  foot = 0xe9dcc4,
  ink = 0x45413b,
  tan = 0xbfac90,
  bark = 0x8d6f55,
  haze = 0xaab5ad,
  salmon = 0xa8694c,
  sand = 0xd0b68d,
  white = 0xeee3cf,
  sage = 0x9fb5a3
const both = [-1, 1]

// The corner turns forward in four narrow steps, each deeper than the last.
const steps = [
  { x: 3.62, z: 0 },
  { x: 3.85, z: -0.27 },
  { x: 4.01, z: -0.66 },
  { x: 4.1, z: -1.16 },
]
const top = 12.4,
  coping = 11.49
const shoulder = { x: 6.2, z: -3.1, r: 1.35, front: -1.75, back: -10.5 }
const panel = { plane: 7.5, near: -3.3, far: -10.3 }
const lengths = [shoulder.x - 4.1, (shoulder.r * Math.PI) / 2, shoulder.z - shoulder.back]
const run = lengths[0] + lengths[1] + lengths[2]
const wall = britishSite.d / 2,
  far = 1.75 - britishSite.w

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
  const nose = [
    [0, coping],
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
    mid = (near + far) / 2,
    half = (near - far) / 2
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
  f.at(0, 0, far, 180, () =>
    f.slab(
      [
        [-wall, 0],
        [wall, 0],
        [wall, eaves],
        [-wall, eaves],
      ],
      -0.3,
      0.3,
    ),
  )
  ridge(f)
  // Hall for concerts, under the lantern.
  f.use('plaster', plaster, 0.97)
  f.box(0, eaves, -36, 11.6, 4.8, 11.5)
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
  const sheetOf = (x0: number, x1: number, z0: number, z1: number) =>
    face(f, [at(x0, z0), at(x1, z0), at(x1, z1), at(x0, z1)], up)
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
    }
    f.use('zinc', 0xb4b2a8)
    sheetOf(l, r, from, last)
  }
  f.box(0, top - 0.02, (near + last) / 2, 0.22, 0.05, near - last, 0.01)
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
// Running wave over the plinth, blue-grey water under a dark crest.
function waves(f: Form, chart: Chart, from: number, to: number, n: number) {
  const step = (to - from) / n
  const crest = (t: number) => 1.045 + 0.125 * (1 - t) ** 2.2 - 0.02 * Math.sin(Math.PI * t)
  for (let j = 0; j < n; j++) {
    const a = from + j * step
    const { centre, half } = fountainSill
    const z = shoulder.z - (a + step / 2 - lengths[0] - lengths[1])
    if (chart(a, 1, 0)[0] < -7.4 && Math.abs(z - centre) < half + 0.4) continue
    f.paint(0xa3b6bb)
    between(
      f,
      chart,
      a,
      a + step,
      10,
      () => 1.002,
      (t) => crest(t),
    )
    f.paint(0x4c4f4e)
    const curl = curve(14, (t) => {
      const q = Math.PI * (1.05 - 1.75 * t),
        r = 0.082 * (1 - 0.62 * t)
      return [a + step - 0.012 + r * Math.cos(q) * 0.9 + 0.05, 1.112 + r * Math.sin(q)]
    })
    stroke(f, chart, [...curve(10, (t) => [a + step * t * 0.94, crest(t * 0.94)]), ...curl], 0.02)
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
  stroke(f, front, line, 0.03)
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
      0.028,
    )
    for (const i of [0, 1, 2])
      stroke(
        f,
        m,
        [
          [3.29 + 0.035 * i, 10.66],
          [3.29 + 0.035 * i, 10.87],
        ],
        0.012,
      )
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
      (t) => 0.034 - 0.018 * t,
      0.014,
    )
    // Front and side face of every step carry one drop.
    for (let k = 1; k < steps.length; k++) {
      const { x, z } = steps[k],
        w = x - steps[k - 1].x
      dropped(
        f,
        (a, y, h) => [s * a, y, z + h],
        (x + steps[k - 1].x) / 2,
        Math.min(0.1, w * 0.42),
        10.44,
      )
    }
    for (let k = 0; k < steps.length; k++) {
      const { x, z } = steps[k],
        back = steps[k + 1]?.z ?? shoulder.front
      const side: Chart = (a, y, h) => [s * (x + h), y, a]
      if (k < 3) dropped(f, side, (z + back) / 2, Math.min(0.13, (z - back) * 0.36), 10.4)
      else {
        // Two long S curves close the row beside the shoulder.
        f.paint(ink)
        for (const [o, l] of [
          [-0.2, 0.62],
          [-0.42, 0.52],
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
            (t) => 0.012 + 0.018 * Math.sin(Math.PI * t),
            0.014,
          )
        dropped(f, side, z - 0.06, 0.05, 10.4)
      }
    }
  }
}
function dropped(f: Form, chart: Chart, c: number, w: number, end: number) {
  const high = 12.36,
    join = 11.72
  f.finish = 'plaster'
  f.paint(0xcfc7b8)
  fill(
    f,
    chart,
    [
      [c - w, high],
      [c + w, high],
      ...curve(8, (t): Point => [c + w * (1 - t) ** 1.7, high - (high - join) * t]),
      ...curve(8, (t): Point => [c - w * t ** 1.7, join + (high - join) * t]).slice(1, -1),
    ],
    0.006,
  )
  f.paint(ink)
  for (const s of both)
    stroke(
      f,
      chart,
      [
        ...curve(9, (t): Point => [c + s * w * (1 - t) ** 1.7, high - (high - join) * t]),
        [c + s * 0.004, end + 0.03],
      ],
      0.013,
      0.012,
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
  f.use('plaster', 0xa88762)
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
      return new T.Color(0xa88762).multiplyScalar(1 + 0.045 * n)
    },
  )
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

  // Screen: cream plaster round the door and its fanlight.
  f.paint(white)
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
  // Fourteen rays of the sun round the fanlight.
  const n = 28
  const ray = (i: number, o = 0) =>
    i % 2 === 0 ? ring(i, n, 1.5 - o, 2.22 - o * 1.4) : ring(i, n, 1.235 - o * 0.4, 1.885 - o * 0.4)
  f.paint(salmon)
  for (let i = 0; i < n; i++)
    fill(f, screen, [ring(i, n, 1.1, 1.745), ray(i), ray(i + 1), ring(i + 1, n, 1.1, 1.745)], 0.006)
  f.paint(sand)
  for (let i = 0; i < n; i++)
    fill(
      f,
      screen,
      [ring(i, n, 1.1, 1.745), ray(i, 0.05), ray(i + 1, 0.05), ring(i + 1, n, 1.1, 1.745)],
      0.012,
    )
  for (const s of both) {
    const m: Chart = (x, y, h) => screen(s * x, y, h)
    // Zigzag in three colours up the edge and on round the arch.
    const zig = (o: number): Point[] => {
      const list: Point[] = []
      const up = 29
      for (let i = 0; i < up; i++)
        list.push([1.655 + o + 0.055 * (i % 2 ? 1 : -1), 1 + (i * (spring - 1)) / up])
      for (let i = 0; i <= 14; i++) {
        const r = 0.055 * ((i + up) % 2 ? 1 : -1) + o
        const a = (Math.PI * i) / 28
        list.push([(1.655 + r) * Math.cos(a), spring + (2.44 + r * 1.2) * Math.sin(a)])
      }
      return list
    }
    f.paint(sand)
    stroke(f, m, zig(0.062), 0.05, 0.008)
    f.paint(salmon)
    stroke(f, m, zig(0), 0.042, 0.01)
    // Russet half discs look out from behind the round column.
    for (let i = 0; i < 9; i++) {
      const y = 1.3 + i * 0.543
      const half = (r: number, h: number) =>
        curve(14, (t): Point => [1.4 - r * Math.sin(Math.PI * t), y - h * Math.cos(Math.PI * t)])
      f.paint(salmon)
      fill(f, m, half(0.17, 0.2), 0.006)
      f.paint(0xc48e69)
      fill(f, m, half(0.13, 0.155), 0.011)
      f.paint(0x8f5844)
      fill(f, m, half(0.085, 0.11), 0.016)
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
// down. The arch below has a rounded frame and a cobalt reveal.
function niche(f: Form) {
  const { centre, plane } = fountainSill
  const rx = 1.259,
    ry = 2.065,
    spring = 5.85,
    neck = 4.4,
    shoulderY = 4.9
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
  const outer = (l: number): Point => {
    if (l < quarter) {
      const a = (l / quarter) * (Math.PI / 2)
      return [1.87 * Math.sin(a), spring + 3.138 * Math.cos(a)]
    }
    const y = spring - (l - quarter)
    if (y > shoulderY) return [1.87 - 0.13 * ((spring - y) / (spring - shoulderY)) ** 2, y]
    const c = Math.min(1, (y - neck) / (shoulderY - neck))
    return [1.74 - (1.74 - rx - 0.19) * Math.sqrt(Math.max(0, 1 - c * c)), y]
  }
  const end = quarter + spring - neck
  const lip = (l: number) => {
    const y = spring - (l - quarter)
    if (l < quarter || y > shoulderY) return 0.49
    return 0.09 + 0.4 * ((y - neck) / (shoulderY - neck)) ** 0.7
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
    f.use('plaster', 0x7a4c3f)
    sheet(f, 60, 3, (u, v) => splay(s, u * end, v), inwards)
    // Cobalt ground that shows between the feet of the shells.
    f.paint(0x414f82)
    sheet(f, 50, 2, (u, v) => splay(s, u * 3.55, 0.46 * v, 0.008), inwards)
    f.paint(0x475e60)
    sheet(f, 50, 1, (u, v) => splay(s, u * 3.55, 0.46 + 0.12 * v, 0.008), inwards)
    // Rounded lip, then the plaster back of the hood.
    const n = 72
    const row = Array.from({ length: n + 1 }, (_, i) => {
      const l = (end * i) / n,
        [x, y] = outer(l)
      return at(s * x, y, lip(l))
    })
    f.use('plaster', 0xa2705c)
    f.tube(row, 0.03, 8)
    f.use('plaster', plaster)
    sheet(
      f,
      60,
      4,
      (u, v) => {
        const [x, y] = outer(u * end)
        const flare = 0.02 + 0.09 * v * v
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
    // Cobalt reveal back to the gilded slats, with a brown shadow gap.
    f.use('plaster', 0x3a4672)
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

  // Shells. Where along the arch, half its spread at the foot and the round
  // end, and whether it is a large green one or a small cobalt one.
  const cells: { l: number; foot: number; r: number; reach: number; large: boolean }[] = [
    { l: 0.8, foot: 0.2, r: 0.29, reach: 0.6, large: false },
    { l: 1.42, foot: 0.2, r: 0.36, reach: 0.64, large: true },
    { l: 1.96, foot: 0.16, r: 0.2, reach: 0.58, large: false },
    { l: 2.38, foot: 0.16, r: 0.25, reach: 0.58, large: true },
    { l: 2.76, foot: 0.13, r: 0.16, reach: 0.52, large: false },
    { l: 3.06, foot: 0.12, r: 0.21, reach: 0.56, large: true },
    { l: 3.46, foot: 0.24, r: 0.25, reach: 0.44, large: true },
  ]
  const span = (l: number) => {
    const p = new T.Vector3(...splay(1, l, 0)),
      q = new T.Vector3(...splay(1, l, 1))
    return p.distanceTo(q)
  }
  const stretch = (l: number, r: number) =>
    new T.Vector3(...splay(1, l + 0.01, r)).distanceTo(new T.Vector3(...splay(1, l - 0.01, r))) / 0.02
  const green = new T.Color(0x566b5c),
    ivory = new T.Color(0xdfe3d6),
    teal = new T.Color(0x475e60),
    cobalt = new T.Color(0x414f82),
    pale = new T.Color(0x86a097)
  const shellAt = (
    s: number,
    c: { l: number; foot: number; r: number; reach: number; large: boolean },
    lift: number,
    last: boolean,
  ) => {
    const deep = span(c.l),
      rc = c.reach - 0,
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
    f.paint(0xb79c78)
    f.tube(
      Array.from({ length: 21 }, (_, i) => dish(i / 20, 1)).map(
        (p) => [p[0] - 0.004, p[1], p[2]] as XYZ,
      ),
      0.011,
      5,
    )
  }
  for (const s of both) {
    for (const c of cells) if (!c.large) shellAt(s, c, 0.022, false)
    cells.forEach((c, i) => c.large && shellAt(s, c, 0.034 + 0.002 * i, i === cells.length - 1))
  }
  shellAt(1, { l: 0, foot: 0.32, r: 0.46, reach: 0.55, large: true }, 0.036, false)

  // Row of small gilt shells standing on the frame round the head.
  const count = 19
  for (let i = 0; i < count; i++) {
    const l = ((i - (count - 1) / 2) * 2 * 2.3) / (count - 1),
      s = l < 0 ? -1 : 1
    const hw = 0.127
    const fan = (p: number, q: number): XYZ => {
      const a = Math.PI * p
      const m = l - hw * Math.cos(a) * (0.35 + 0.65 * q) * 1
      const rise = 0.02 + 0.19 * q * (0.3 + 0.7 * Math.sin(a))
      return splay(
        m < 0 ? -1 : 1,
        Math.abs(m),
        rise / span(Math.abs(m)),
        0.05 + 0.02 * Math.sin(a * 7) ** 2 * q * 0.4,
      )
    }
    f.use('plaster')
    sheet(f, 14, 3, fan, inwards, (p, q) =>
      new T.Color(0xb39a5e).multiplyScalar((0.82 + 0.2 * Math.cos(p * Math.PI * 14)) * (0.8 + 0.3 * q)),
    )
    f.paint(0xd8c79a)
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

// Strip of turf at the foot of the river side (A45536, A46152S).
function turf(f: Form) {
  const slices = 7
  const cells = 60,
    [near, last] = [-3.4, -31]
  const inner = (z: number) => -(z > -11.6 ? 7.62 : wall + 0.05)
  // Rounded at the two ends.
  const edge = (z: number) => {
    const end = Math.min(1, Math.max(0, Math.min(near - z, z - last) / 1.5))
    return -(
      7.7 +
      1.65 * Math.sqrt(1 - (1 - end) ** 2) +
      0.05 * Math.sin(z * 1.3) +
      0.03 * Math.sin(z * 3.7)
    )
  }
  // Short cells at the ends, where the outline turns.
  const station = (k: number) => near + ((last - near) * (1 - Math.cos((Math.PI * k) / cells))) / 2
  for (let k = 0; k < cells; k++) {
    const [a, b] = [station(k), station(k + 1)]
    f.use('lawn', 0xffffff)
    for (let i = 0; i < slices; i++) {
      const y = 0.03 + (i / (slices - 1)) * 0.065
      f.level(i / (slices - 1))
      const mid = (a + b) / 2
      f.quad(
        [edge(a), y, a],
        [inner(mid), y, a],
        [inner(mid), y, b],
        [edge(b), y, b],
        [edge(a), a, inner(mid), a, inner(mid), b, edge(b), b],
      )
    }
  }
}

export function britishBody() {
  const f = new Form(76)
  shell(f)
  gallery(f)
  border(f)
  drawing(f)
  portal(f)
  niche(f)
  turf(f)
  return f
}
