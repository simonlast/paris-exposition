import * as T from 'three'
import { along, Kind, mix, shoot, smooth, V, type Rgb, type Weave } from './weave.ts'

// Pale double pot marigold, Calendula officinalis, 50 cm high. The large scan of
// A45514 shows the heads from the side on long bare stalks, 5 to 6 cm across and
// many petals deep, with globular buds and narrow pale leaves. What the plate is
// too small to show is taken from modern photographs of the species: petals with
// three teeth, a green cup of pointed bracts, broad soft leaves at the foot, and
// seed heads of curled brown hooks.
const stalk: Rgb = [0.2, 0.235, 0.125]
const dark: Rgb = [0.055, 0.085, 0.04],
  fresh: Rgb = [0.2, 0.245, 0.15]
const bearing = (a: number, rise: number) => V(Math.cos(a), rise, Math.sin(a))

type Sheet = {
  // Half the width at each step from claw to tip, as a share of `width`.
  outline: (t: number) => number
  // How far the spine has turned towards `face`, in radians.
  turn: (t: number) => number
  // Height of the blade beside its spine, as a share of the width.
  hollow?: (s: number, t: number) => number
  // Extra length at the tip, as a share, across the end.
  teeth?: (s: number) => number
  tint: (s: number, t: number) => Rgb
  kind: number
  access: (t: number) => number
  swing: number
  rows: number
  across: number
}
// A thin curved sheet, petal or leaf, from its root outwards.
export function sheet(
  w: Weave,
  at: T.Vector3,
  out: T.Vector3,
  face: T.Vector3,
  length: number,
  width: number,
  s: Sheet,
) {
  const side = V(0, 0, 0).crossVectors(face, out).normalize()
  const ahead = out.clone().normalize(),
    lift = V(0, 0, 0).crossVectors(ahead, side).normalize()
  const { rows, across } = s
  const grid: T.Vector3[][] = []
  const spine = at.clone()
  for (let i = 0; i <= rows; i++) {
    const t = i / rows
    if (i) {
      const a = s.turn(t - 0.5 / rows)
      spine
        .addScaledVector(ahead, (Math.cos(a) * length) / rows)
        .addScaledVector(lift, (Math.sin(a) * length) / rows)
    }
    const a = s.turn(t)
    const on = ahead.clone().multiplyScalar(Math.cos(a)).addScaledVector(lift, Math.sin(a)),
      above = lift.clone().multiplyScalar(Math.cos(a)).addScaledVector(ahead, -Math.sin(a))
    const half = s.outline(t) * width
    grid.push(
      Array.from({ length: across + 1 }, (_, j) => {
        const u = (2 * j) / across - 1
        return spine
          .clone()
          .addScaledVector(side, u * half)
          .addScaledVector(above, (s.hollow?.(u, t) ?? 0) * width)
          .addScaledVector(on, t > 0.99 ? (s.teeth?.(u) ?? 0) * length : 0)
      }),
    )
  }
  const first = w.position.length / 3
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= across; j++) {
      const down = grid[Math.min(rows, i + 1)][j].clone().sub(grid[Math.max(0, i - 1)][j]),
        over = grid[i][Math.min(across, j + 1)].clone().sub(grid[i][Math.max(0, j - 1)])
      // At a point the row has no width of its own.
      if (over.lengthSq() < 1e-12) over.copy(side)
      const t = i / rows,
        u = (2 * j) / across - 1
      w.vertex(
        grid[i][j],
        V(0, 0, 0).crossVectors(down, over).normalize(),
        s.tint(u, t),
        s.access(t),
        s.swing,
        s.kind,
        [u, 2 * t - 1],
      )
      if (!i || !j) continue
      const v = first + i * (across + 1) + j
      w.index.push(v - across - 2, v - 1, v, v - across - 2, v, v - across - 1)
    }
}

const strap = (t: number) =>
  0.5 * Math.min(1, 0.42 + 1.5 * t) * (t > 0.7 ? 1 - 2.6 * (t - 0.7) ** 1.5 : 1)
// One ray: a strap with three teeth, grooved along, paler at the end.
function ray(
  w: Weave,
  at: T.Vector3,
  out: T.Vector3,
  face: T.Vector3,
  long: number,
  wide: number,
  rise: number,
  fall: number,
  light: number,
  access: number,
  row = 0,
) {
  const twist = w.jit(0.1),
    tooth = 0.014 + 0.014 * w.rnd()
  const near = w.fine
  sheet(w, at, out, face, long, wide, {
    outline: strap,
    turn: (t) => rise - fall * t * t,
    hollow: (u, t) => (0.1 - 0.16 * u * u * (1 - 0.5 * t)) * -1 + twist * u * t,
    teeth: (u) =>
      Math.abs(u) < 0.1 || Math.abs(u) > 0.9
        ? tooth * (Math.abs(u) > 0.9 ? 0 : 1)
        : -0.35 * tooth + 0.6 * tooth * Math.abs(u),
    // The claw is deeper in colour, and the teeth are a little burnt.
    tint: (u, t) => {
      const deep = 1 - smooth(1.7 * t)
      const c = light * (1 - 0.06 * u * u)
      return t > 0.99 && near
        ? [0.9 * c, 0.7 * c, 0.5 * c]
        : [c * (1 - 0.06 * deep), c * (1 - 0.3 * deep), c * (1 - 0.62 * deep)]
    },
    kind: Kind.petal,
    access: (t) => access * (0.22 + 0.78 * smooth(1.25 * t)),
    swing: 0.7,
    // The outer rays are seen whole, the inner ones only by their ends.
    rows: near ? 3 : w.plain ? 1 : 2,
    across: near ? (row < 2 ? 4 : 2) : 1,
  })
}
// One pointed green bract of the cup.
function bract(
  w: Weave,
  at: T.Vector3,
  out: T.Vector3,
  face: T.Vector3,
  long: number,
  wide: number,
  turn: (t: number) => number,
  access: number,
) {
  sheet(w, at, out, face, long, wide, {
    outline: (t) => 0.5 * (1 - t ** 1.7) * (0.75 + 0.6 * t),
    turn,
    hollow: (u) => 0.12 * u * u,
    tint: (_, t) => mix([0.09, 0.15, 0.04], [0.13, 0.07, 0.04], smooth(3 * t - 2)),
    kind: Kind.stem,
    access: () => access,
    swing: 0.7,
    rows: w.fine ? 3 : w.plain ? 1 : 2,
    across: w.fine ? 2 : 1,
  })
}

type Stage = 'open' | 'opening' | 'bud' | 'spent' | 'seed'
function head(w: Weave, key: number, at: T.Vector3, axis: T.Vector3, stage: Stage, size: number) {
  const u = V(axis.y, -axis.x, 0.013).normalize(),
    v = V(0, 0, 0).crossVectors(axis, u)
  const way = (a: number) => u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a))
  w.part(5, key)
  if (w.coarse > 1) {
    if (stage === 'open' || stage === 'opening') {
      const r = size * (stage === 'open' ? 1 : 0.5)
      const c = 0.86 + 0.14 * w.rnd()
      const top = at.clone().addScaledVector(axis, 0.008)
      w.floret(top, axis, r / w.grown, [c, 0.93 * c, 0.84 * c], 1, 0.7, { curl: 0.25 })
      if (w.coarse < 9)
        w.floret(
          top.addScaledVector(axis, 0.006),
          axis,
          (0.6 * r) / w.grown,
          [0.95 * c, 0.86 * c, 0.7 * c],
          1,
          0.7,
          { curl: 0.5 },
        )
    } else if (w.coarse < 9)
      w.disc(
        at,
        u,
        axis,
        0.007 / w.grown,
        stage === 'seed' ? [0.2, 0.15, 0.08] : [0.15, 0.2, 0.08],
        0.9,
        0.7,
        { kind: Kind.stem, whole: true, cup: 0.6 },
      )
    return
  }
  const shut = stage === 'bud' || stage === 'opening' || stage === 'spent'
  const cup = shut ? 0.0068 : 0.0085
  // Two rows of bracts: a shallow dish under an open head, a ball round a bud.
  for (const row of [0, 1])
    for (let i = 0; i < 13; i++) {
      w.part(6, key, row, i)
      if (!w.fine && ((row && stage !== 'bud') || (i % 2 && !row))) continue
      if (w.plain && (row || i % 4)) continue
      const a = ((i + 0.5 * row) / 13) * 2 * Math.PI + w.jit(0.1)
      const long = (stage === 'bud' ? 0.0165 : 0.0145) * (0.9 + 0.2 * w.rnd())
      const root = at.clone().addScaledVector(way(a), 0.0018)
      const close = stage === 'bud' ? 2.75 : stage === 'opening' || stage === 'spent' ? 1.75 : 0.95
      bract(
        w,
        root,
        way(a),
        axis,
        long,
        w.plain ? 0.013 : w.fine || row ? 0.0042 : 0.0072,
        (t) => -0.12 + close * t + w.jit(0.05),
        0.75 + 0.25 * row,
      )
    }
  if (stage === 'bud') return
  const heart = at.clone().addScaledVector(axis, shut ? 0.007 : 0.006)
  if (stage === 'open') {
    // Outer rays lie nearly flat and droop with age, inner ones stand up.
    const age = w.rnd(),
      young = 0.6 * w.rnd() ** 2
    const rows = [
      [21, 1, 0.12, 0.55 + 0.75 * age, 0.0],
      [21, 0.97, 0.36, 0.6 + 0.6 * age, 0.0014],
      [19, 0.91, 0.62, 0.65 + 0.4 * age, 0.003],
      [18, 0.82, 0.88, 0.45, 0.0045],
      [17, 0.68, 1.12, 0.05, 0.0058],
    ]
    for (const [row, [n, reach, rise, fall, high]] of rows.entries())
      for (let i = 0; i < n; i++) {
        w.part(7, key, row, i)
        if (!w.fine && row > 2 && i % 2) continue
        // Flat rays: every other one, twice as wide, and none in the eye.
        if (w.plain && (row > 3 || (row > 1 && i % 2))) continue
        const a = ((i + 0.37 * row + 0.5 * (w.rnd() - 0.5)) / n) * 2 * Math.PI
        const long = size * reach * (0.9 + 0.16 * w.rnd())
        const root = heart
          .clone()
          .addScaledVector(way(a), cup * (0.62 - 0.11 * row))
          .addScaledVector(axis, high)
        ray(
          w,
          root,
          way(a),
          axis,
          long - 0.5 * cup,
          size * (0.25 + 0.04 * w.rnd()) * (w.plain && row > 1 ? 1.7 : 1),
          rise + young + w.jit(0.12),
          fall + w.jit(0.18),
          0.88 + 0.12 * w.rnd(),
          1 - 0.13 * row,
          row,
        )
      }
    // A small eye of closed florets.
    for (let i = 0; i < (w.fine ? 24 : 0); i++) {
      w.part(8, key, i)
      const r = 0.0046 * Math.sqrt((i + 0.5) / 24),
        a = i * 2.39996
      const foot = heart.clone().addScaledVector(way(a), r).addScaledVector(axis, 0.0035)
      const lean = axis
        .clone()
        .addScaledVector(way(a), 60 * r)
        .normalize()
      w.stem(
        [foot, foot.clone().addScaledVector(lean, 0.0034 + 0.001 * w.rnd())],
        0.0006,
        0.00045,
        [0.56, 0.34, 0.07],
        0.9,
        0.7,
      )
    }
    if (!w.fine)
      w.disc(heart.clone().addScaledVector(axis, 0.0062), u, axis, 0.0042, [0.5, 0.3, 0.06], 0.9, 0.7, {
        kind: Kind.stem,
        whole: true,
        cup: -0.3,
        rim: 7,
      })
    return
  }
  if (stage === 'opening') {
    for (let i = 0; i < 22; i++) {
      w.part(7, key, i)
      if (w.plain && i % 2) continue
      const a = i * 2.39996
      const root = heart.clone().addScaledVector(way(a), 0.0011 * Math.sqrt(i))
      ray(
        w,
        root,
        way(a),
        axis,
        size * (0.5 + 0.1 * w.rnd()),
        0.19 * size,
        1.36 + w.jit(0.1),
        0.05 + 0.3 * w.rnd(),
        0.84 + 0.1 * w.rnd(),
        0.9,
      )
    }
    return
  }
  // Withered petals hang in twisted strings, and seeds curl into hooks.
  const strings = stage === 'spent' ? 15 : 0,
    hooks = stage === 'seed' ? 19 : 0
  for (let i = 0; i < strings; i++) {
    w.part(7, key, i)
    if (w.plain && i % 2) continue
    const a = i * 2.39996
    sheet(
      w,
      heart.clone().addScaledVector(way(a), 0.004),
      way(a),
      axis,
      size * (0.45 + 0.3 * w.rnd()),
      0.0028,
      {
        outline: (t) => 0.5 - 0.3 * t,
        turn: (
          (bow, r) => (t: number) =>
            r - bow * t
        )(1.2 + 2.6 * w.rnd(), 1.35 + w.jit(0.2)),
        hollow: (u, t) => 0.6 * u * Math.sin(5 * t + i),
        tint: (_, t) => mix([0.3, 0.17, 0.075], [0.15, 0.09, 0.05], t),
        kind: Kind.stem,
        access: () => 0.9,
        swing: 0.7,
        rows: w.fine ? 6 : w.plain ? 2 : 3,
        across: 1,
      },
    )
  }
  for (let i = 0; i < hooks; i++) {
    w.part(7, key, i)
    if (w.plain && i % 2) continue
    const a = i * 2.39996,
      r = i / hooks
    const long = 0.013 + 0.006 * w.rnd()
    sheet(
      w,
      at
        .clone()
        .addScaledVector(axis, 0.003)
        .addScaledVector(way(a), 0.004 * r),
      way(a),
      axis,
      long,
      0.0032,
      {
        outline: (t) => 0.5 * (1 - 0.7 * t * t),
        turn: (
          (curl) => (t: number) =>
            0.5 + 0.9 * (1 - r) + curl * t * t
        )(2.2 + 1.2 * w.rnd()),
        hollow: (u) => 0.5 * u * u,
        tint: (_, t) => mix([0.24, 0.23, 0.1], [0.3, 0.21, 0.11], t + w.jit(0.2)),
        kind: Kind.stem,
        access: () => 0.75,
        swing: 0.7,
        rows: w.fine ? 5 : w.plain ? 2 : 3,
        across: w.plain ? 1 : 2,
      },
    )
  }
}

export function leaf(
  w: Weave,
  at: T.Vector3,
  out: T.Vector3,
  face: T.Vector3,
  long: number,
  wide: number,
  broad: number,
  c: Rgb,
  access: number,
) {
  // Lighter copies draw one leaf for several, larger.
  if (w.coarse > 1 || w.plain)
    return w.oval(at, out, face, long, w.plain ? Math.min(wide, 0.41 * long) : wide, c, access, 0.4)
  const wave = 0.05 + 0.09 * w.rnd(),
    phase = 6.3 * w.rnd(),
    sag = 0.35 + 1.1 * w.rnd(),
    roll = w.jit(0.25)
  const old = w.rnd() < 0.03,
    // Red leaves wither brown, green ones yellow.
    dead: Rgb = c[0] > 1.5 * c[1] ? [0.15, 0.075, 0.035] : [0.27, 0.25, 0.09]
  sheet(w, at, out, face, long, wide, {
    // `broad` is where along its length the blade is widest.
    outline: (t) =>
      0.5 *
        Math.sin(Math.PI * Math.min(1, 0.09 + 0.91 * t) ** (Math.log(0.5) / Math.log(broad))) ** 0.72 *
        (t > 0.99 ? 0 : 1) +
      (t < 0.3 ? 0.09 * (1 - t) : 0),
    turn: (t) => 0.25 - sag * t * t + 0.12 * Math.sin(phase + 5 * t),
    hollow: (u, t) =>
      0.2 * Math.abs(u) * (1 - 0.6 * t) +
      wave * u * u * Math.sin(phase + 9 * t + 1.7 * u) +
      roll * u * t,
    tint: (u, t) => {
      const k = 0.88 + 0.16 * Math.abs(u) + 0.08 * Math.sin(7 * t + phase)
      const green: Rgb = [c[0] * k, c[1] * k, c[2] * k]
      return old ? mix(green, dead, smooth(1.5 * t + 0.4 * Math.abs(u) - 0.4)) : green
    },
    kind: Kind.leaf,
    access: (t) => access * (0.6 + 0.4 * smooth(2 * t)),
    swing: 0.4,
    rows: w.fine ? 8 : wide > 0.012 ? 4 : 3,
    across: 2,
  })
}

const stages: Stage[] = [
  'open',
  'open',
  'bud',
  'open',
  'spent',
  'open',
  'opening',
  'open',
  'seed',
  'bud',
  'open',
]
export function calendula(w: Weave) {
  w.limp = true
  // Broad leaves at the foot, wider towards the end.
  for (let i = 0; i < 15; i++) {
    if (w.part(1, i) >= 1) continue
    const a = i * 2.39996 + w.jit(0.4),
      rise = 0.35 + 1.1 * w.rnd()
    const foot = bearing(a, 0)
      .multiplyScalar(0.02 + 0.03 * w.rnd())
      .setY(0.01 + 0.05 * w.rnd())
    const long = 0.095 + 0.055 * w.rnd()
    leaf(
      w,
      foot,
      bearing(a, rise).normalize(),
      bearing(a, 1 / (0.4 + rise))
        .setComponent(1, 1)
        .normalize(),
      long,
      0.36 * long,
      0.66,
      mix(dark, fresh, 0.65 * w.rnd()),
      0.35 + 0.35 * w.rnd(),
    )
  }
  for (let k = 0; k < 6; k++) {
    w.part(2, k)
    const a = k * 2.39996 + w.jit(0.5)
    const tall = 0.24 + 0.2 * w.rnd()
    const path = shoot(
      w,
      bearing(a, 0).multiplyScalar(0.02),
      bearing(a, 2 + 1.6 * w.rnd()),
      tall,
      9,
      0.19,
      -0.05,
    )
    w.stem(path, 0.0031, 0.0019, stalk, 0.75, 0.6)
    for (let i = 0; i < 10; i++) {
      if (w.part(3, k, i) >= 1) continue
      // Leaves climb the stalk, smaller and smaller, almost to the head.
      const t = 0.06 + 0.82 * ((i + 0.5 * w.rnd()) / 10) ** 1.1,
        b = i * 2.39996 + k
      const { p } = along(path, t)
      const long = (0.088 - 0.056 * t) * (0.8 + 0.4 * w.rnd())
      const out = bearing(b, 0.55 + 0.5 * t + w.jit(0.35)).normalize()
      const tone = mix(dark, fresh, 0.25 + 0.75 * w.rnd())
      leaf(
        w,
        p,
        out,
        V(-out.x * out.y, 1 - out.y * out.y, -out.z * out.y).normalize(),
        long,
        (0.37 - 0.08 * t) * long,
        0.6 - 0.2 * t,
        tone,
        0.3 + 0.7 * smooth(p.y / 0.26 + 0.8 * Math.hypot(p.x, p.z)),
      )
    }
    w.part(4, k)
    const top = path[path.length - 1],
      axis = along(path, 0.98)
        .d.clone()
        .add(V(w.jit(0.6), 0.6, w.jit(0.6)))
        .normalize()
    head(
      w,
      k,
      top,
      axis,
      stages[(k + 2 * Math.floor(3 * w.rnd())) % stages.length],
      0.022 + 0.008 * w.rnd(),
    )
    // A side shoot, one head behind the first.
    for (const j of k === 4 ? [0, 1] : k % 2 ? [0] : []) {
      w.part(9, k, j)
      const t = 0.52 + 0.2 * j + w.jit(0.06),
        b = a + (j ? 1 : -1) * (1 + w.rnd())
      const { p, d } = along(path, t)
      const side = shoot(
        w,
        p,
        d.clone().addScaledVector(bearing(b, 0), 0.75),
        0.1 + 0.09 * w.rnd(),
        5,
        0.12,
        -0.05,
      )
      if (w.coarse < 9) w.stem(side, 0.0019, 0.0014, stalk, 0.8, 0.6)
      for (let i = 0; i < 3; i++) {
        if (w.part(10, k, j, i) >= 1) continue
        const at = along(side, 0.15 + 0.27 * i).p,
          e = b + i * 2.4
        const long = 0.034 + 0.016 * w.rnd()
        leaf(
          w,
          at,
          bearing(e, 1).normalize(),
          bearing(e, -1).setComponent(1, 1).normalize(),
          long,
          0.24 * long,
          0.4,
          mix(dark, fresh, 0.5 + 0.5 * w.rnd()),
          0.9,
        )
      }
      w.part(11, k, j)
      const end = side[side.length - 1]
      head(
        w,
        20 + 2 * k + j,
        end,
        along(side, 0.98)
          .d.clone()
          .add(V(w.jit(0.6), 0.2, w.jit(0.6)))
          .normalize(),
        stages[(3 + k + 4 * j) % stages.length],
        0.019 + 0.008 * w.rnd(),
      )
    }
  }
}

// Annual phlox, Phlox drummondii, 25 to 30 cm high and sprawling. The likeliest
// plant for the pink, white and mauve clusters under the marigolds of A45514,
// 4 to 5 cm across; the plate does not show single flowers. Each is a flat wheel
// of five broad overlapping petals on a narrow tube, with a deeper eye.
function star(w: Weave, at: T.Vector3, axis: T.Vector3, size: number, light: number, access: number) {
  const u = V(axis.y, -axis.x, 0.013).normalize(),
    v = V(0, 0, 0).crossVectors(axis, u)
  const turn = 6.3 * w.rnd(),
    age = w.rnd()
  // One in six is still half shut and one in nine is browning and limp.
  const bend = age < 0.16 ? -1.1 - 0.5 * w.rnd() : age > 0.89 ? 1.3 : 0.6 * w.rnd() - 0.05
  if (age < 0.16 || age > 0.89) size *= 0.72
  if (age > 0.89) light *= 0.62
  if (!w.fine) {
    // A few steps away: five round petals with nicks between them, and the
    // colour of the eye running out from the middle.
    const n = w.coarse > 1 ? 10 : 15,
      r = size * (w.coarse > 1 ? w.grown ** 0.4 : 1),
      lean = w.jit(0.2)
    const tilt = axis.clone().addScaledVector(u, lean).normalize()
    const heart = w.vertex(
      at,
      tilt,
      [0.62 * light, 0.34 * light, 0.48 * light],
      0.7 * access,
      0.6,
      Kind.petal,
      [0, 0],
    )
    for (let i = 0; i < n; i++) {
      const nick = i % (n / 5) === 0
      const a = turn + (2 * Math.PI * (i + (n > 10 && !nick ? (i % 3 === 1 ? -0.2 : 0.2) : 0))) / n
      const out = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a))
      const c = light * (nick ? 0.8 : 1)
      w.vertex(
        at
          .clone()
          .addScaledVector(out, r * (nick ? (n > 10 ? 0.64 : 0.74) : 1))
          .addScaledVector(
            axis,
            r * ((nick ? 0.2 : 0.1) - 0.4 * bend * (nick ? 0.3 : 1) - lean * Math.cos(a)),
          ),
        tilt
          .clone()
          .addScaledVector(out, 0.35 * (nick ? -1 : 0.6))
          .normalize(),
        [c, 0.97 * c, 0.98 * c],
        access,
        0.6,
        Kind.petal,
        [nick ? 0.9 : 0.2, 1],
      )
      w.index.push(heart, heart + 1 + i, heart + 1 + ((i + 1) % n))
    }
    return
  }
  for (let i = 0; i < 5; i++) {
    const a = turn + (i * 2 * Math.PI) / 5 + w.jit(0.05)
    const out = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a))
    const long = size * (0.94 + 0.1 * w.rnd()),
      tilt = w.jit(0.14),
      ripple = w.jit(0.05)
    sheet(w, at.clone().addScaledVector(out, 0.0006), out, axis, long, 1.04 * size, {
      outline: (t) => [0.09, 0.34, 0.5, 0.27][Math.round(3 * t)],
      turn: (t) => 0.5 - bend * t - 0.75 * smooth(2.4 * t) + tilt * t,
      // Each petal lies over the next like the vanes of a wheel.
      hollow: (s, t) => 0.09 * s * t + ripple * s * s,
      teeth: (s) => (Math.abs(s) < 0.1 ? 0.03 : 0),
      tint: (s, t) => {
        const eye = 1 - smooth(3.2 * t - 0.25),
          c = light * (0.95 + 0.05 * Math.abs(s))
        return [c * (1 - 0.3 * eye), c * (1 - 0.72 * eye), c * (1 - 0.5 * eye)]
      },
      kind: Kind.petal,
      access: (t) => access * (0.65 + 0.35 * t),
      swing: 0.6,
      rows: 3,
      across: 2,
    })
  }
}
export function annualPhlox(w: Weave) {
  w.limp = true
  for (let k = 0; k < 9; k++) {
    w.part(1, k)
    const a = k * 2.39996 + w.jit(0.4)
    const path = shoot(
      w,
      bearing(a, 0).multiplyScalar(0.015),
      bearing(a, 0.5 + 1.9 * w.rnd()),
      0.13 + 0.19 * w.rnd(),
      6,
      0.19,
      -0.09,
    )
    w.stem(path, 0.0021, 0.0014, stalk, 0.65, 0.5)
    for (let i = 0; i < 12; i++) {
      if (w.part(2, k, i) >= 1) continue
      const t = 0.05 + (0.86 * i) / 12,
        b = i * 2.39996 + k
      const { p } = along(path, t)
      const long = (0.06 - 0.022 * t) * (0.75 + 0.5 * w.rnd())
      const out = bearing(b, 0.45 + w.jit(0.45)).normalize()
      leaf(
        w,
        p,
        out,
        V(-out.x * out.y, 1 - out.y * out.y, -out.z * out.y).normalize(),
        long,
        (0.2 + 0.09 * w.rnd()) * long,
        0.48,
        mix(dark, fresh, 0.2 + 0.8 * w.rnd()),
        0.22 + 0.78 * smooth(p.y / 0.18),
      )
    }
    w.part(3, k)
    const top = path[path.length - 1],
      axis = along(path, 0.98)
        .d.clone()
        .add(V(0, 0.9, 0))
        .normalize()
    const u = V(axis.y, -axis.x, 0.013).normalize(),
      v = V(0, 0, 0).crossVectors(axis, u)
    // The truss forks, so that its outline is never a ball.
    const branch = [0, 1, 2].map((i) =>
      bearing(2.1 * i + w.jit(0.6), w.jit(1.1)).multiplyScalar(0.004 + 0.013 * w.rnd()),
    )
    const flowers = 4 + Math.floor(13 * w.rnd() ** 1.1)
    for (let i = 0; i < flowers + 4; i++) {
      if (w.part(4, k, i) >= (i ? 1.6 : 9)) continue
      const e = i * 2.39996,
        r = Math.sqrt((i + 0.3) / flowers)
      const out = u.clone().multiplyScalar(Math.cos(e)).addScaledVector(v, Math.sin(e))
      const dir = axis
        .clone()
        .addScaledVector(out, (0.75 + 0.5 * w.rnd()) * r)
        .addScaledVector(V(w.jit(0.3), w.jit(0.3), w.jit(0.3)), 1)
        .normalize()
      // The truss is domed: its middle stands highest.
      const neck = top
        .clone()
        .addScaledVector(dir, 0.011 + 0.014 * w.rnd() * (0.4 + r))
        .addScaledVector(axis, 0.012 * (1 - r * r))
        .addScaledVector(branch[i % 3], 0.6 + 0.4 * r)
      if (i >= flowers) {
        // Rolled buds and the green teeth of spent flowers round the edge.
        if (w.coarse > 1 || w.plain) continue
        w.stem([top, neck], 0.0009, 0.0013, stalk, 0.7, 0.6)
        w.stem(
          [neck, neck.clone().addScaledVector(dir, 0.004), neck.clone().addScaledVector(dir, 0.011)],
          0.0014,
          0.0003,
          i % 2 ? [0.42, 0.3, 0.33] : stalk,
          0.85,
          0.6,
        )
        continue
      }
      const mouth = neck.clone().addScaledVector(dir, 0.01 + 0.007 * w.rnd())
      if (w.coarse === 1 && !w.plain) {
        w.stem([top, neck], 0.0009, 0.0015, stalk, 0.6, 0.6)
        w.stem([neck, mouth], 0.0011, 0.0009, [0.4, 0.34, 0.33], 0.7, 0.6)
      }
      if (w.plain) w.stem([top, mouth], 0.0012, 0.0012, stalk, 0.6, 0.6)
      star(
        w,
        mouth,
        dir,
        0.0108 + 0.003 * w.rnd(),
        (0.72 + 0.28 * w.rnd()) * (1 - 0.14 * r * r),
        1 - 0.5 * r * r,
      )
    }
  }
}

// Side shoots and seedlings that close the ground between the flowers, 8 to
// 16 cm high, with an odd bud. A45514 shows no soil inside the border.
export function lowLeaves(w: Weave) {
  w.limp = true
  for (let k = 0; k < 9; k++) {
    w.part(1, k)
    const a = k * 2.39996 + w.jit(0.5),
      foot = bearing(a, 0).multiplyScalar(0.03 + 0.07 * w.rnd())
    const path = shoot(w, foot, bearing(a, 0.2 + 1.2 * w.rnd()), 0.06 + 0.1 * w.rnd(), 5, 0.2, -0.04)
    w.stem(path, 0.0017, 0.0011, stalk, 0.4, 0.4)
    const broad = w.rnd() < 0.22,
      tiny = w.rnd() < 0.45
    for (let i = 0; i < 12; i++) {
      if (w.part(2, k, i) >= 1) continue
      const t = 0.06 + (0.92 * i) / 12,
        b = i * 2.39996 + k
      const { p } = along(path, t)
      const long = (broad ? 0.058 : tiny ? 0.034 : 0.05) * (1.1 - 0.5 * t) * (0.7 + 0.6 * w.rnd())
      const out = bearing(b, 0.35 + 0.7 * t + w.jit(0.5)).normalize()
      leaf(
        w,
        p,
        out,
        V(-out.x * out.y, 1 - out.y * out.y, -out.z * out.y).normalize(),
        long,
        (broad ? 0.38 : tiny ? 0.32 : 0.2) * long,
        broad ? 0.62 : 0.42,
        mix(dark, fresh, 0.1 + 0.8 * w.rnd()),
        0.2 + 0.6 * smooth(p.y / 0.13),
      )
    }
  }
}

// What lies on dug soil under summer flowers, a patch 30 cm across: clods and
// crumbs, a few fallen leaves and petals, and bits of dry stalk. Inferred.
export function crumbs(w: Weave) {
  const damp: Rgb = [0.045, 0.03, 0.02],
    dry: Rgb = [0.12, 0.085, 0.055]
  for (let i = 0; i < 40; i++) {
    if (w.part(1, i) >= 1) continue
    const a = i * 2.39996 + w.jit(0.3),
      out = 0.17 * Math.sqrt((i + 0.5) / 40)
    const r = (0.0035 + 0.011 * w.rnd() ** 3) * w.grown
    const at = bearing(a, 0)
      .multiplyScalar(out)
      .setY(0.25 * r)
    const c = mix(damp, dry, w.rnd() ** 1.5)
    const n = w.coarse > 1 ? 4 : 5,
      first = w.position.length / 3
    // A lump like a broken cushion: a ring round the foot and one off the top.
    const spin = 6.3 * w.rnd()
    for (const [h, wide] of [
      [-0.3, 1],
      [0.45 + 0.3 * w.rnd(), 0.6],
    ])
      for (let k = 0; k < n; k++) {
        const e = spin + (k * 2 * Math.PI) / n + 0.5 * h
        const d = r * wide * (0.75 + 0.5 * w.rnd())
        const o = V(Math.cos(e), 0.8 * h, Math.sin(e))
        w.vertex(at.clone().add(V(o.x * d, r * h, o.z * d)), o.normalize(), c, 0.7, 0, Kind.stem, 0.5)
      }
    const top = w.vertex(at.clone().add(V(0.1 * r, r * 0.8, 0)), V(0, 1, 0), c, 0.8, 0, Kind.stem, 0.5)
    for (let k = 0; k < n; k++) {
      const q = (k + 1) % n
      w.index.push(
        first + k,
        first + n + k,
        first + q,
        first + q,
        first + n + k,
        first + n + q,
        first + n + k,
        top,
        first + n + q,
      )
    }
  }
  for (let i = 0; i < 7; i++) {
    if (w.part(2, i) >= 1) continue
    const a = 6.3 * w.rnd(),
      b = 6.3 * w.rnd()
    const at = bearing(a, 0)
      .multiplyScalar(0.16 * Math.sqrt(w.rnd()))
      .setY(0.006)
    const long = 0.02 + 0.03 * w.rnd()
    const tone = mix([0.22, 0.15, 0.06], [0.1, 0.06, 0.03], w.rnd())
    const curl = w.jit(1.6)
    sheet(w, at, bearing(b, 0), V(w.jit(0.3), 1, w.jit(0.3)).normalize(), long, 0.32 * long, {
      outline: (t) => 0.5 * Math.sin(Math.PI * (0.06 + 0.92 * t)),
      turn: (t) => 0.3 + curl * t * (0.4 - t),
      hollow: (u, t) => 0.35 * u * u * (0.4 + t),
      tint: (u) => mix(tone, [0.05, 0.03, 0.02], 0.5 * (1 - Math.abs(u))),
      kind: Kind.stem,
      access: () => 0.75,
      swing: 0,
      rows: w.fine ? 5 : w.coarse > 1 ? 1 : 3,
      across: 2,
    })
  }
  for (let i = 0; i < 4; i++) {
    if (w.part(3, i) >= 1) continue
    const at = bearing(6.3 * w.rnd(), 0)
      .multiplyScalar(0.12)
      .setY(0.005)
    w.stem(
      shoot(w, at, bearing(6.3 * w.rnd(), 0.05), 0.03 + 0.05 * w.rnd(), 4, 0.25, -0.02),
      0.0011,
      0.0007,
      [0.2, 0.15, 0.08],
      0.8,
    )
  }
}
