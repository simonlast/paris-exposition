import { ExtrudeGeometry, Shape } from 'three'
import { backedPane, beam, both, box, drum, group, oval, relief } from '../../kit/kit.ts'
import { globe, ledge } from '../../plants/gardens.ts'
import { parasol, Sheet, type Point } from './sheet.ts'

// La Tamise as it stood in June: A45418 and A45566S from the bridge, A73765X
// from across the river. Corners seen in both directions were intersected,
// which puts them within about 0.3 m. x runs along the quay towards the
// bridge, z to the river, and 0 is the terrace floor.
const wall = 0xe6dfd0,
  cream = 0xf0ead9,
  shade = 0xc4bdaf,
  timber = 0x6e3324,
  blue = 0x80989e,
  ochre = 0xcda762,
  dark = 0x2c2a28,
  foot = -5.95
const face = 9.9

// The tent: hem, seam between stripes and ornament, and ridge.
const hem = { x: 12.4, y: 2.85, z: 11.4 },
  seam = { x: 9.25, y: 5.72, z: 8.7 },
  ridge = { x: 5.7, y: 7.33, z: 5.4 },
  rear = -9.6
const fall = 0.46
function tent(s: Sheet) {
  // Cloth hangs hollow between seam and hem, with slack folds over the hem.
  const sag = (v: number) => 0.42 * Math.sin(Math.PI * v ** 0.85)
  const slack = (along: number, v: number) =>
    0.05 * (1 - v) ** 2 * Math.sin(along * 3.1 + 1.3 * Math.sin(along * 0.9)) +
    0.035 * Math.sin(Math.PI * v) * Math.sin(along * 6.76)
  const mix = (a: number, b: number, t: number) => a + (b - a) * t
  for (const back of [false, true]) {
    const under = back ? 0.03 : 0
    const river = (u: number, v: number): Point => [
      mix(-1, 1, u) * mix(hem.x, seam.x, v),
      mix(hem.y, seam.y, v) - sag(v) * (1 - Math.abs(2 * u - 1) ** 10) - under,
      mix(hem.z, seam.z, v) - under + (1 - Math.abs(2 * u - 1) ** 12) * slack(24.8 * u, v),
    ]
    // The picture is laid out in metres, so the slope covers a trapezium of it.
    const [columns, rows] = back ? [24, 6] : [108, 8]
    for (let i = 0; i < columns; i++)
      for (let j = 0; j < rows; j++) {
        const q = [
          [i, j],
          [i + 1, j],
          [i + 1, j + 1],
          [i, j + 1],
        ].map(([a, b]) => [a / columns, b / rows])
        const p = q.map(([u, v]) => river(u, v))
        const t = q.map(([u, v]) => [0.5 + ((u - 0.5) * mix(24.8, 18.5, v)) / 24.8, v])
        for (const k of back
          ? [
              [0, 2, 1],
              [0, 3, 2],
            ]
          : [
              [0, 1, 2],
              [0, 2, 3],
            ])
          s.triangle(
            k.map((n) => p[n]),
            back ? 'shade' : 'front',
            back ? undefined : k.map((n) => t[n]),
          )
      }
    for (const side of both)
      s.field(
        (u, v) => {
          const z = side > 0 ? mix(mix(hem.z, seam.z, v), rear, u) : mix(rear, mix(hem.z, seam.z, v), u)
          return [
            side * (mix(hem.x, seam.x, v) - under + slack(z, v) * Math.min(1, (hem.z - z) / 2)),
            mix(hem.y, seam.y, v) - sag(v) * Math.min(1, (hem.z - z) / 2) - under,
            z,
          ]
        },
        back ? 12 : 84,
        back ? 6 : 8,
        back ? 'shade' : 'side',
        { back },
      )
  }
  // Ornamented crown: river slope, two hips and the slope behind.
  const at = (x: number, top: boolean, z: number): Point => [x, top ? ridge.y : seam.y, z]
  const behind = 2 * ridge.z - seam.z
  const part = (x: number) => 0.5 + x / 18.5
  const slope = (turn: number, z: number) => {
    const p = [
      at(-seam.x * turn, false, z),
      at(seam.x * turn, false, z),
      at(ridge.x * turn, true, ridge.z),
      at(-ridge.x * turn, true, ridge.z),
    ]
    const t = [
      [0, 0],
      [1, 0],
      [part(ridge.x), 1],
      [part(-ridge.x), 1],
    ]
    for (const k of [
      [0, 1, 2],
      [0, 2, 3],
    ])
      s.triangle(
        k.map((n) => p[n]),
        'crown',
        k.map((n) => t[n]),
      )
  }
  slope(1, seam.z)
  slope(-1, behind)
  for (const k of both)
    s.triangle(
      [
        at(k * seam.x, false, k > 0 ? seam.z : behind),
        at(k * seam.x, false, k > 0 ? behind : seam.z),
        at(k * ridge.x, true, ridge.z),
      ],
      'crown',
      [
        [0.33, 0],
        [0.67, 0],
        [0.5, 1],
      ],
    )
  // Upright backs where the cloth ends over the flat roof.
  s.quad(
    [
      at(seam.x, false, behind),
      at(-seam.x, false, behind),
      [-seam.x, 3.1, behind],
      [seam.x, 3.1, behind],
    ],
    'white',
    undefined,
    true,
  )
  for (const k of both) {
    const inner: Point[] = [
      [k * seam.x, 3.1, k > 0 ? rear : behind],
      [k * seam.x, 3.1, k > 0 ? behind : rear],
      [k * seam.x, seam.y, k > 0 ? behind : rear],
      [k * seam.x, seam.y, k > 0 ? rear : behind],
    ]
    s.quad(inner, 'white')
    const end: Point[] = [
      [k * hem.x, hem.y, rear],
      [k * seam.x, hem.y, rear],
      [k * seam.x, seam.y, rear],
    ]
    s.triangle(k > 0 ? end : [end[1], end[0], end[2]], 'white')
  }
  // Hanging edges. The two corner cloths have a plain one with a yellow cord.
  const plain = 5.75
  for (const k of both) {
    const [a, b] = k > 0 ? [plain, hem.x] : [-hem.x, -plain]
    for (const back of [false, true]) {
      s.quad(
        [
          [a, hem.y - fall, hem.z],
          [b, hem.y - fall, hem.z],
          [b, hem.y, hem.z],
          [a, hem.y, hem.z],
        ],
        'shade',
        undefined,
        back,
      )
      s.quad(
        [
          [a, hem.y - fall, hem.z],
          [b, hem.y - fall, hem.z],
          [b, hem.y - fall + 0.06, hem.z + 0.004],
          [a, hem.y - fall + 0.06, hem.z + 0.004],
        ],
        'edge',
        undefined,
        back,
      )
    }
  }
  scallops(s, [-plain, hem.y, hem.z], [plain, hem.y, hem.z], fall, 'valance')
  scallops(s, [hem.x, hem.y, hem.z], [hem.x, hem.y, rear], fall, 'valance')
  scallops(s, [-hem.x, hem.y, rear], [-hem.x, hem.y, hem.z], fall, 'valance')
}

// Cloth hanging from a line, cut in scallops 0.8 m wide, seen from both sides.
function scallops(s: Sheet, a: Point, b: Point, drop: number, look: string, pitch = 0.8) {
  const long = Math.hypot(b[0] - a[0], b[2] - a[2])
  const count = Math.max(1, Math.round(long / pitch)),
    steps = 6
  const at = (i: number, low: boolean): [Point, number[]] => {
    const t = i / (count * steps)
    const cut = low ? 1 - 0.24 * Math.abs(Math.cos((Math.PI * i) / steps)) ** 2 : 0
    const u = ((i / steps) % 10) / 10
    return [
      [a[0] + (b[0] - a[0]) * t, a[1] - drop * cut, a[2] + (b[2] - a[2]) * t],
      [u, 1 - cut],
    ]
  }
  for (let i = 0; i < count * steps; i++) {
    const c = [at(i, true), at(i + 1, true), at(i + 1, false), at(i, false)]
    // The last strip of each ten runs to the far end of the picture.
    for (const n of [1, 2]) if (c[n][1][0] === 0) c[n][1][0] = 1
    for (const k of [
      [0, 1, 2],
      [0, 2, 3],
      [0, 2, 1],
      [0, 3, 2],
    ])
      s.triangle(
        k.map((n) => c[n][0]),
        look,
        k.map((n) => c[n][1]),
      )
  }
}

// Paired flights over a pointed barrel. 17 treads of 0.2875 by 0.175 m each.
const pitch = 0.2875,
  rise = 0.175,
  flight = 17
const crest = 1.34,
  landing = crest + pitch * flight,
  start = landing + 1.54,
  end = start + pitch * flight
const front = 11.9,
  deep = 1.62
// Left half of the opening, from the crown down to the quay.
const arc = (t: number): [number, number] => {
  // The quadratic through the crown, a shoulder and the springing.
  const u = 1 - t
  return [2 * u * t * 4.18 + t * t * 5.29, u * u * -1.12 + 2 * u * t * -2.25 + t * t * foot]
}
function flank() {
  const p = new Shape()
  p.moveTo(-end, foot)
  p.lineTo(-start, -2.975)
  p.lineTo(-landing, -2.975)
  p.lineTo(-crest, 0)
  p.lineTo(crest, 0)
  p.lineTo(landing, -2.975)
  p.lineTo(start, -2.975)
  p.lineTo(end, foot)
  for (let i = 12; i >= 0; i--) p.lineTo(...arc(i / 12))
  for (let i = 1; i <= 12; i++) p.lineTo(-arc(i / 12)[0], arc(i / 12)[1])
  p.closePath()
  return new ExtrudeGeometry(p, { depth: deep, bevelEnabled: false })
}
function stair(s: Sheet) {
  relief('tamise-flank', flank, 0, 0, front - deep, 1, 1, 1, wall)
  box(0, -0.41, front - deep - 0.75, 2 * crest, 0.41, 1.6, wall)
  const mid = front - deep / 2
  for (const k of both) {
    // Painted barrel, one medallion to every 1.4 m.
    s.field(
      (u, v) => {
        const [x, y] = arc(k > 0 ? 1 - v : v)
        return [k * (x - 0.012), y - 0.012, k > 0 ? front - u * deep : front - u * deep]
      },
      1,
      14,
      'vault',
      { part: k > 0 ? [0.5, 0, 1, 1] : [0, 0, 0.5, 1], turn: true, back: k < 0 },
    )
    // Grey band round the mouth, edged with dark lines.
    // An even offset of the curve: it meets its mirror image over the crown
    // and stands square on the quay.
    const lip = (t: number, out: number): Point => {
      const u = 1 - t
      const x = 2 * u * t * (4.18 + 0.8 * out) + t * t * (5.29 + 1.044 * out)
      const y = u * u * (-1.12 + 1.036 * out) + 2 * u * t * (-2.25 + 0.82 * out) + t * t * foot
      return [k * x, y, front + 0.012]
    }
    for (let i = 0; i < 14; i++) {
      const [t, u] = [i / 14, (i + 1) / 14]
      const band = (a: number, b: number, look: string, z: number) => {
        const q = [lip(u, a), lip(u, b), lip(t, b), lip(t, a)].map(([x, y, w]): Point => [
          x,
          Math.max(foot, y),
          w + z,
        ])
        s.quad(q, look, undefined, k < 0)
      }
      band(0, 0.62, 'grey', 0)
      band(0, 0.05, 'line', 0.004)
      band(0.6, 0.65, 'line', 0.004)
    }
    // Blue-green strings, treads and a dark line below.
    for (const [x, y] of [
      [crest, 0],
      [start, -2.975],
    ]) {
      const X = x + flight * pitch,
        Y = y - flight * rise
      beam(k * x, y - 0.17, front + 0.03, k * X, Y - 0.17, front + 0.03, 0.27, 0.08, blue)
      s.line(
        k > 0
          ? [
              [x, y - 0.36, front + 0.014],
              [X, Y - 0.36, front + 0.014],
            ]
          : [
              [-X, Y - 0.36, front + 0.014],
              [-x, y - 0.36, front + 0.014],
            ],
        0.05,
        'line',
      )
      for (let i = 0; i < flight; i++) {
        box(k * (x + pitch * (i + 0.5)), y - rise * (i + 1.12), mid, pitch, rise * 1.12, deep, 0xb9b2a6)
        box(k * (x + pitch * (i + 0.04)), y - rise * i - 0.028, mid, 0.03, 0.03, deep, 0x6c6862)
      }
      for (const z of [front + 0.02, front - deep + 0.04]) {
        for (const up of [0.1, 0.92])
          beam(k * x, y + up, z, k * X, Y + up, z, up > 0.5 ? 0.1 : 0.07, 0.07, timber)
        for (const i of [0, flight])
          box(k * (x + i * pitch), y - i * rise - 0.5, z, 0.12, 1.55, 0.12, timber)
        for (let i = 0; i < flight; i++)
          box(k * (x + pitch * (i + 0.5)), y - rise * (i + 0.5) + 0.1, z, 0.045, 0.84, 0.045, timber)
      }
    }
    for (const z of [front + 0.02, front - deep + 0.04]) {
      for (const up of [0.1, 0.92])
        box(k * (landing + 0.77), -2.975 + up - 0.04, z, 1.54, 0.08, 0.08, timber)
      for (let j = 1; j < 6; j++) box(k * (landing + j * 0.257), -2.9, z, 0.045, 0.84, 0.045, timber)
    }
    box(k * (landing + 0.77), -3.36, front + 0.03, 1.54, 0.385, 0.07, blue)
    // Upright field below the landing.
    const c = k * (landing + 0.77)
    s.quad(
      [
        [c - 0.72, foot + 0.05, front + 0.016],
        [c + 0.72, foot + 0.05, front + 0.016],
        [c + 0.72, -3.38, front + 0.016],
        [c - 0.72, -3.38, front + 0.016],
      ],
      'panel',
    )
    // Grey plinth along the foot of each flank.
    const out = k * (start + 0.6)
    box((out + k * end) / 2, foot, front + 0.012, Math.abs(end - start - 0.6), 0.3, 0.024, 0x8f8f93)
  }
  box(0, -0.27, front + 0.03, 2 * crest, 0.24, 0.08, blue)
  for (const up of [0.1, 0.92]) box(0, up - 0.04, front + 0.02, 2 * crest, 0.08, 0.08, timber)
  // Openwork shield before the top landing.
  const w = 0.44
  s.quad(
    [
      [-w, 0.02, front + 0.09],
      [w, 0.02, front + 0.09],
      [w, 1.12, front + 0.09],
      [-w, 1.12, front + 0.09],
    ],
    'plaque',
  )
  box(0, 0.02, front + 0.045, 0.86, 1.08, 0.05, 0x8d8a88)
  // Middle pier with its scaled tree, dark passages either side.
  box(0, foot, 9.2, 1.62, 5.1, 1.7, 0xd5cec3)
  s.quad(
    [
      [-0.42, foot + 0.4, 10.06],
      [0.42, foot + 0.4, 10.06],
      [0.42, foot + 2.6, 10.06],
      [-0.42, foot + 2.6, 10.06],
    ],
    'emblem',
  )
}

// Wave-lined walls. The lines run on round the corner at the same height.
function waves(
  s: Sheet,
  from: number,
  to: number,
  z: number,
  gap?: (x: number, y: number) => boolean,
  round = 0,
) {
  for (let i = 0; i < 18; i++) {
    const y = foot + 0.35 + i * 0.27
    const n = Math.round((to - from) / 0.28)
    let run: Point[] = []
    const flush = () => {
      if (run.length > 1) s.line(run, 0.032, 'line')
      run = []
    }
    for (let j = 0; j <= n; j++) {
      const x = from + ((to - from) * j) / n
      const h =
        y +
        0.075 * Math.sin(((x + round) / 2.15) * Math.PI * 2 + 0.35 * Math.sin(i * 1.7)) +
        0.02 * Math.sin((x + round) * 1.3 + i)
      if (gap?.(x, h)) flush()
      else run.push([x, h, z])
    }
    flush()
  }
}

// One length of balcony between two points on the plan. White lengths are
// taller. Planters stand a little forward and hold clipped plants.
function balcony(s: Sheet, a: [number, number], b: [number, number], planted: boolean) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1])
  const bearing = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
  group((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, bearing, () => {
    if (planted) {
      box(0, -0.62, -0.18, long, 0.58, 0.5, blue)
      box(0, -0.06, -0.18, long + 0.05, 0.05, 0.56, 0xa9bcbe)
      ledge(0, -0.06, -0.18, long - 0.15, { depth: 0.36, rise: 0.3, drop: 0.12, flowers: undefined })
      for (const i of [-1, 0, 1]) {
        drum(i * long * 0.32, -0.05, -0.18, 0.02, 0.3, 0x4a3a2a, 5)
        globe(i * long * 0.32, -0.18, 0.46, 0.46, 0.18)
      }
      for (const k of both) box(k * (long / 2 - 0.04), -0.2, -0.45, 0.07, 1.15, 0.07, timber)
      box(0, 0.86, -0.45, long, 0.08, 0.08, timber)
    } else {
      box(0, -0.62, -0.09, long, 1.14, 0.18, wall)
      box(0, 0.5, -0.09, long + 0.06, 0.06, 0.26, cream)
    }
    box(0, -0.72, -0.05, long, 0.1, 0.16, 0x4a4b50)
    box(0, -0.94, -0.12, long, 0.24, 0.12, ochre)
    scallops(s, [-long / 2, -0.76, 0.03], [long / 2, -0.76, 0.03], 0.36, 'ochre', 0.34)
    // Scroll brackets close each length.
    for (const k of both) drum(k * (long / 2), -0.98, -0.12, 0.13, 0.3, blue, 10)
  })
}

function table(x: number, z: number, y = 0) {
  drum(x, y + 0.02, z, 0.5, 0.72, 0xf2eee4, 10, 0.86)
  for (const k of both) {
    box(x + k * 0.72, y + 0.4, z, 0.4, 0.05, 0.4, dark)
    box(x + k * 0.9, y + 0.4, z, 0.05, 0.5, 0.4, dark)
    for (const e of both) box(x + k * 0.72 + 0.17 * e, y, z + 0.16 * k, 0.035, 0.42, 0.035, dark)
  }
}

// The quay before the arch in A45418: a rail of rough timber on braced
// trestles, clipped trees and tables at the foot of the stair, and the
// boat's lines made fast.
function quayside() {
  const raw = 0xd0c8b6,
    line = 0x77705f
  const rail = (from: number, to: number, count: number) => {
    const step = (to - from) / (count - 1)
    for (let i = 0; i < count; i++) {
      const x = from + i * step,
        lean = 0.03 * Math.sin(i * 2.3)
      box(x, foot, 13.2 + lean, 0.13, 1.16, 0.13, raw)
      box(x, foot, 13.62, 0.12, 0.13, 1.25, raw)
      beam(x + 0.02, foot + 0.1, 14.12, x, foot + 0.84, 13.26, 0.1, 0.08, raw)
    }
    // Boards of uneven length, lapped at the posts.
    for (let i = 0; i + 1 < count; i++)
      for (const y of [0.56, 1.1]) {
        const a = from + i * step,
          dip = 0.02 * Math.sin(i * 4.1 + y * 9)
        beam(
          a - 0.12,
          foot + y + dip,
          13.29 + 0.03 * (i % 2),
          a + step + 0.12,
          foot + y - dip,
          13.29 + 0.03 * (i % 2),
          0.11,
          0.045,
          raw,
        )
      }
  }
  rail(-5.3, 5.2, 7)
  rail(12.6, 20.4, 5)
  for (const [x, z, w] of [
    [13.5, 10.9, 0.95],
    [14.3, 9.9, 1],
    [17.2, 11.7, 0.9],
  ]) {
    drum(x, foot, z, 0.26, 0.42, 0x8c6a4c, 9, 1.18)
    drum(x, foot + 0.4, z, 0.035, 0.9, 0x4a3a2a, 6)
    globe(x, z, w, w * 0.98, foot + 1.15)
  }
  for (const [x, z] of [
    [15.7, 9.3],
    [18, 9.8],
    [18.4, 7.4],
    [15.6, 6.4],
  ])
    table(x, z, foot)
  const slack = (a: Point, b: Point, drop: number) => {
    const at = (t: number): Point => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t - 4 * drop * t * (1 - t),
      a[2] + (b[2] - a[2]) * t,
    ]
    for (let i = 0; i < 12; i++) beam(...at(i / 12), ...at((i + 1) / 12), 0.045, 0.045, line)
  }
  drum(3.6, foot, 14.7, 0.09, 0.26, 0x5a5650, 9, 1.3)
  slack([-6.8, -5.7, 19], [2.4, foot + 0.03, 15.36], 0.75)
  slack([2.4, foot + 0.03, 15.36], [3.6, foot + 0.16, 14.7], 0.02)
  slack([-6.8, -5.7, 18.4], [-5.6, foot + 0.05, 14.9], 0.25)
}

// Casements between red posts, standing open to the terrace.
function room() {
  const back = 4.6
  box(0, -0.05, 0.4, 22.6, 0.06, 19, 0x8b6f55)
  box(0, 2.9, 0, 22.8, 0.2, 19.4, shade)
  box(0, 0, back, 22, 2.9, 0.12, 0xa59682)
  for (const k of both) box(k * 5.6, 0, 6.9, 0.12, 2.9, 4.5, 0xa59682)
  const line = [-11.1, -9.7, -8.3, -6.9, -5.5, -4, -2.5, -1, 1, 2.5, 4, 5.5, 6.9, 8.3, 9.7, 11.1]
  line.forEach((x, i) => {
    box(x, 0, 9.05, 0.17, 2.9, 0.17, timber)
    const next = line[i + 1]
    if (next === undefined) return
    box((x + next) / 2, 2.55, 9.05, next - x, 0.35, 0.12, timber)
    const wide = (next - x) / 2 - 0.12
    // The middle bays are folded right back.
    for (const k of both)
      group(
        k < 0 ? x + 0.1 : next - 0.1,
        0,
        9.12,
        k * (i > 4 && i < 9 ? 82 : 38 + 14 * Math.sin(i * 2.7 + k)),
        () => {
          const c = (-k * wide) / 2
          backedPane(c, 0.12, 0, wide, 2.36, 0.012, 0x5c6568)
          for (const e of both) box(c + (e * wide) / 2, 0.06, 0, 0.055, 2.46, 0.05, cream)
          for (const y of [0.06, 0.52, 1.02, 1.52, 2.02, 2.47])
            box(c, y, 0, wide, y < 0.1 || y > 2.4 ? 0.07 : 0.035, 0.045, cream)
        },
      )
  })
  for (const k of both)
    for (let i = 0; i < 9; i++) {
      const z = 8.2 - i * 1.9
      box(k * 11.2, 0, z, 0.17, 2.9, 0.17, timber)
      if (i > 5) continue
      backedPane(k * 11.2, 0.45, z - 0.95, 0.03, 2.05, 1.7, 0x3c4446)
      for (const y of [0.4, 1.1, 1.8, 2.5]) box(k * 11.2, y, z - 0.95, 0.07, 0.05, 1.75, cream)
      for (const d of [-0.45, 0, 0.45]) box(k * 11.2, 0.4, z - 0.95 + d, 0.07, 2.1, 0.045, cream)
    }
  // Laid tables along the windows and out on the middle terrace.
  for (const x of [-9.4, -7.2, 7.3, 9.5]) table(x, 7.4)
  for (const x of [-4.1, -2.1, 2, 3.4, 4.8]) table(x, 9.75)
  for (const x of [-3.6, -0.6, 2.4]) table(x, 6.6)
}

export function tamise() {
  group(-1.99, 0, 0, -2, () => {
    const s = new Sheet()
    // Openings low in the wall: a pair west of the stair, one round the corner.
    const west = [-9.55, -7.65]
    // The passages round the corner are cut 1.5 m deep into both ends.
    box(0, foot, -1.345, 22.8, 5.55, 16.49, wall)
    box(0, foot, 7.95, 19.8, 5.55, 2.1, wall)
    box(0, -1.9, 7.95, 22.8, 1.5, 2.1, wall)
    box(0, foot, 9.445, 22.8, 5.55, 0.89, wall)
    box(0, -0.42, 0.2, 23.2, 0.4, 19.7, shade)
    for (const x of west) {
      backedPane(x, foot, face - 0.05, 1.2, 3.3, 0.16, dark)
      // Splayed white reveals that meet in a point.
      for (const k of both) {
        box(x + k * 0.72, foot, face + 0.02, 0.24, 3.1, 0.2, cream)
        beam(x + k * 0.72, foot + 3.05, face + 0.02, x, foot + 3.75, face + 0.02, 0.24, 0.2, cream)
      }
    }
    waves(
      s,
      -11.4,
      11.4,
      face + 0.014,
      (x, y) =>
        (Math.abs(x) < 5 && y < -1) || west.some((c) => Math.abs(x - c) < 0.95 && y < foot + 3.8),
    )
    s.hang()
    for (const k of both)
      group(k * 11.4, 0, 0.15, -k * 90, () => {
        // The bearing turns this face outward.
        waves(s, -9.75, 9.75, 0.014, (x, y) => k * x < -6.7 && k * x > -9 && y < -1.8, k * 21.15)
        s.hang()
      })
    for (const k of both) {
      // Inside, a lattice of small panes in a painted frame behind the opening.
      backedPane(k * 9.93, foot, 7.95, 0.06, 4.05, 2.1, 0x4c4a46)
      for (const e of [-1, 0, 1]) box(k * 9.99, foot, 7.95 + e * 0.98, 0.08, 4.05, 0.09, blue)
      for (const y of [0.02, 0.85, 1.7, 2.55, 3.3]) box(k * 9.99, foot + y, 7.95, 0.07, 0.07, 2.1, blue)
      for (const e of both) {
        box(k * 11.43, foot, 7.95 + e * 1.13, 0.16, 3.25, 0.16, blue)
        beam(
          k * 11.43,
          foot + 3.2,
          7.95 + e * 1.13,
          k * 11.43,
          foot + 4.05,
          7.95 + e * 0.5,
          0.16,
          0.16,
          blue,
        )
      }
      box(k * 11.43, foot + 3.97, 7.95, 0.16, 0.16, 1.1, blue)
    }
    stair(s)
    quayside()
    for (const [x, y, z, look, r] of [
      [-3.1, -3.75, 11, 'rose', 1.15],
      [-1.2, -3.85, 11.15, 'aqua', 1.2],
      [1, -3.95, 11.2, 'orange', 1.05],
      [2.8, -4.05, 11.25, 'orange', 0.95],
      [-7.4, 1.72, 10.2, 'aqua', 1],
      [-2.9, 1.66, 10.5, 'edge', 1.05],
      [2.7, 1.62, 10.6, 'rose', 1.05],
      [4.6, 1.66, 10.5, 'rose', 1],
      [7.4, 1.68, 10.6, 'orange', 1.1],
    ] as [number, number, number, string, number][]) {
      parasol(s, x, y, z, look, r)
      const base = y < 0 ? foot : 0
      drum(x, base, z, 0.025, y - base + 0.4, cream, 6)
    }
    tent(s)
    for (const k of both) {
      const at = (x: number, z: number): [number, number] => [k * x, z]
      const run = (a: [number, number], b: [number, number], planted: boolean) =>
        k > 0 ? balcony(s, a, b, planted) : balcony(s, b, a, planted)
      run(at(5.9, 11.1), at(7.9, 11.2), false)
      run(at(7.9, 11.6), at(10.8, 11.6), true)
      run(at(10.8, 11.3), at(11.9, 11.2), false)
      run(at(11.9, 11.2), at(13, 10), false)
      run(at(13, 10), at(13, 8.6), false)
      run(at(13.3, 8.6), at(13.3, 5.8), true)
      run(at(13, 5.8), at(13, 3.4), false)
      run(at(13.3, 3.4), at(13.3, 1), true)
      run(at(13, 1), at(13, -0.6), false)
      box(k * 9.3, -0.2, 10.4, 7, 0.2, 1.7, shade)
      box(k * 12.2, -0.2, 4.6, 1.7, 0.2, 10.4, shade)
      for (const x of [5.9, 5.96]) box(k * x, -0.62, 10.3, 0.12, 1.14, 1.5, wall)
      // Terrace rail between the stair and the balcony.
      box(k * 3.65, -0.2, 10, 4.6, 0.2, 0.6, shade)
      for (const up of [0.08, 0.9]) box(k * 3.65, up, 10.22, 4.6, 0.08, 0.08, timber)
      for (let i = 0; i < 24; i++) box(k * (1.45 + i * 0.193), 0.1, 10.22, 0.045, 0.82, 0.045, timber)
      for (const x of [1.45, 3.65, 5.85]) box(k * x, -0.1, 10.22, 0.11, 1.12, 0.11, timber)
    }
    s.hang(true)
    room()
    // Flat roof behind the cloth, with its skylights (24 May, from the air).
    box(0, 3, -3.7, 18.5, 0.12, 11.6, 0xcfc8ba)
    box(0, 3.1, rear + 0.1, 18.5, 0.5, 0.2, wall)
    for (const [x, z, w, d] of [
      [-6.4, -0.6, 3.6, 0.7],
      [6.2, -1.2, 3.4, 0.7],
      [0.4, -5.6, 1, 3],
      [5.6, -5.8, 1, 2.6],
      [-5, -4.2, 2, 1.6],
    ]) {
      box(x, 3.1, z, w + 0.2, 0.35, d + 0.2, wall)
      backedPane(x, 3.42, z, w, 0.05, d, 0x3d474a)
    }
  })
}
