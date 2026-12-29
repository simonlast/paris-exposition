import { along, Kind, mix, shoot, smooth, up, V, type Rgb, type Weave } from './weave.ts'
import * as T from 'three'
import { leaf } from './calendula.ts'
import { fan } from './potPlants.ts'

// Flowering plants for tubs, beds and walls, grown leaf by leaf and petal by
// petal. bedding.ts lists them and draws them.
//   A45691   potted pelargoniums, bare at the foot, beside the Swedish basin
//   A45549S  pale pelargoniums over blue lobelia
//   A45593S  hollyhocks and a ribbon of nasturtiums
//   A46194S  bands of bronze foliage, blue ageratum and scarlet sage
//   A47957S  scarlet and white pelargoniums, dahlias at the hedge
// Each part starts its own run of chance with w.part(), so that every level
// of detail holds the same plant and nothing jumps when one replaces another.
// Petals are grown white and take the colour of the plant.

const stalk: Rgb = [0.15, 0.2, 0.075]
const white = (w: Weave, dim = 0.28): Rgb => {
  const c = 1 - dim * w.rnd()
  return [c, c, c]
}
const bearing = (a: number, rise: number) => V(Math.cos(a), rise, Math.sin(a))

type Zonal = {
  shoots?: number
  heads?: number
  // Leaves along each shoot, and the radius of a grown one.
  leaves?: number
  leaf?: number
  height?: number
  dark?: Rgb
  fresh?: Rgb
  // Colour of the leaf's edge, for variegated kinds.
  margin?: Rgb
  lean?: number
  // Broken heads with gaps in them, as after a few weeks in a bed.
  loose?: boolean
  // Leaves without the dark horseshoe.
  pale?: boolean
}
// Zonal pelargonium, about 45 cm across and 40 cm high before scaling. The
// leaves make one lumpy skin, turned to the light, over bare dark stems.
export function pelargonium(
  w: Weave,
  {
    shoots = 7,
    heads = 4,
    leaves = 17,
    leaf = 0.039,
    height = 0.3,
    // As dark as any leaf beside white stone (A45591S, A47087S). They were twice as pale as all others.
    dark = [0.055, 0.076, 0.04],
    fresh = [0.165, 0.2, 0.1],
    margin,
    lean = 1,
    loose = false,
    pale = false,
  }: Zonal = {},
) {
  const kind = pale ? Kind.palmate : Kind.zoned
  for (let k = 0; k < shoots; k++) {
    w.part(1, k)
    const a = k * 2.39996 + w.jit(0.4)
    const tilt = (k ? 0.4 + 0.55 * w.rnd() : 0.1) * lean
    const path = shoot(
      w,
      bearing(a, 0).multiplyScalar(0.03),
      bearing(a, 1 / Math.max(0.1, tilt)),
      height * (0.72 + 0.45 * w.rnd()),
      5,
      0.16,
      -0.05,
    )
    w.stem(path, 0.007, 0.004, [0.11, 0.115, 0.055], 0.45)
    for (let i = 0; i < leaves; i++) {
      if (w.part(2, k, i) >= 1) continue
      const t = 0.24 + (0.76 * (i + w.rnd() * 0.7)) / leaves
      const b = i * 2.39996 + k + w.jit(0.4)
      const { p } = along(path, t)
      // Lower leaves have longer stalks and reach out for the light. The
      // youngest are small and crowd the tip.
      const age = Math.min(1, 1.5 * (1 - t) + 0.35 * w.rnd() + 0.12)
      const reach = (0.03 + 0.075 * age) * (0.75 + 0.5 * w.rnd())
      const out = bearing(b, 0.35 + 0.75 * t + w.jit(0.35)).normalize()
      const at = p.clone().addScaledVector(out, reach)
      // Pale broad leaves lie nearly level, each on its own stalk.
      const drape = pale ? 0.4 : 1
      const outward = bearing(b, 0).multiplyScalar(drape * (0.35 + 0.35 * age))
      outward.x += drape * 1.6 * at.x + w.jit(pale ? 0.3 : 0.42)
      outward.z += drape * 1.6 * at.z + w.jit(pale ? 0.3 : 0.42)
      const face = outward.setY(1).normalize()
      const open = (at.y - 0.05) / (0.9 * height) + 0.42 * Math.hypot(at.x, at.z)
      const access = pale
        ? 0.05 + 0.95 * smooth(1.25 * open - 0.34 + w.jit(0.3))
        : 0.14 + 0.86 * smooth(open)
      const old = w.rnd()
      const c: Rgb =
        old < (pale ? 0.008 : 0.025) * age
          ? [0.27, 0.24, 0.1]
          : mix(dark, fresh, 0.75 * w.rnd() ** 1.5 + 0.3 * (1 - age))
      if (w.coarse === 1)
        w.stem(
          [
            p,
            p
              .clone()
              .lerp(at, 0.55)
              .add(V(0, 0.006, 0)),
            at,
          ],
          0.0021,
          0.0015,
          stalk,
          access * 0.7,
        )
      const wide = leaf * (0.42 + 0.62 * age) * (0.85 + 0.3 * w.rnd()),
        // Young leaves are funnels, old ones have opened and some turn over.
        cup = (0.34 - 0.36 * age + w.jit(0.3)) * (pale ? 0.6 : 1)
      // Nobody sees the outline of a leaf in the shade under the others.
      if (!margin && (w.fine ? access > 0.3 : pale && w.coarse === 1 && access > 0.4))
        zonal(w, at, bearing(b, -0.15).normalize(), face, wide, c, access, 0.3 * t, cup, w.rnd(), kind)
      else
        w.disc(
          at,
          bearing(b, -0.15).normalize(),
          face,
          wide,
          c,
          access,
          0.3 * t,
          pale
            ? { rim: w.coarse > 1 || w.fine ? 17 : 11, cup, cut: 0.05, kind, whole: true }
            : {
                lobes: 7,
                cup,
                cut: 0.17,
                ...(margin && old > 0.12 ? { margin: mix(c, margin, 0.55 + 0.45 * w.rnd()) } : {}),
              },
        )
    }
    if (k >= heads) continue
    // Heads stand clear of the leaves on long bare stalks.
    w.part(3, k)
    const { p } = along(path, 0.92)
    const lift = V(Math.cos(a + 0.6) * 0.05, 0.045 + 0.085 * w.rnd(), Math.sin(a + 0.6) * 0.05)
    const top = p.clone().add(lift.add(V(w.jit(0.03), 0, w.jit(0.03))))
    w.stem(
      [
        p,
        p
          .clone()
          .lerp(top, 0.55)
          .add(V(w.jit(0.01), 0.01, w.jit(0.01))),
        top,
      ],
      0.0028,
      0.0023,
      stalk,
      0.9,
      0.7,
    )
    umbel(w, 10 + k, top, bearing(a, 2.6).normalize(), w.rnd(), loose ? 0.76 : 1, loose)
  }
}

// A zonal leaf seen close: nearly round, open to its stalk by a notch, pleated
// along seven veins, with a scalloped rim that waves.
function zonal(
  w: Weave,
  at: V,
  ahead: V,
  face: V,
  size: number,
  c: Rgb,
  access: number,
  swing: number,
  cup: number,
  luck: number,
  kind: number,
) {
  const p = [6.3 * luck, 40 * luck, 90 * luck]
  fan(w, at, ahead, face, size, {
    // A few steps away the notch and the seven lobes still show.
    rings: w.fine ? 2 : 1,
    rim: w.fine ? 42 : 22,
    form: (a, t) => {
      const back = Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI)))
      // The two sides of a pale leaf meet behind its stalk, so that it looks round.
      const notch = (kind === Kind.palmate ? 0.34 : 0.72) * Math.exp(-((back / 0.24) ** 2))
      const lobe =
        kind === Kind.palmate
          ? 0.035 * Math.cos(7 * a) + 0.045 * Math.cos(21 * a)
          : 0.05 * Math.cos(7 * a) + 0.028 * Math.cos(21 * a)
      const reach = t * (1 + 0.05 * Math.sin(2 * a + p[0]) + t * t * lobe) * (1 - notch)
      const pleat = 0.045 * t * (1 - Math.abs(Math.cos(3.5 * a)) * 1.6)
      return [
        reach,
        cup * t * t + pleat + t * t * (0.1 * Math.sin(3 * a + p[1]) + 0.07 * Math.sin(5 * a + p[2])),
      ]
    },
    tint: (a, t) => {
      // Pale kinds have only a breath of the dark zone, and a bright rim.
      const zone = kind === Kind.palmate ? 0.2 * Math.exp(-(((t - 0.5) / 0.2) ** 2)) - 0.75 * t ** 8 : 0
      const k = 0.92 + 0.1 * t + 0.05 * Math.sin(3 * a + p[1]) - zone
      return [c[0] * k, c[1] * k, c[2] * k]
    },
    mark: (a, t) => [t * Math.sin(a), t * Math.cos(a)],
    kind,
    access: (t) => access * (0.82 + 0.18 * t),
    swing,
  })
}

// A round head of florets on short stalks. `stage` runs from the first open
// flowers among hanging buds, at 0, to a full ball at 1.
export function umbel(w: Weave, key: number, at: V, axis: V, stage: number, floret = 1, loose = false) {
  const full = smooth(0.35 + 1.1 * stage)
  const size = (0.022 + 0.016 * full) * (0.85 + 0.3 * w.rnd()) * (loose ? 0.74 + 0.42 * w.rnd() : 1)
  const q = new T.Quaternion().setFromUnitVectors(up, axis)
  // From across a lawn a head is a single spot of colour.
  const n =
    w.coarse > 9
      ? 1
      : w.coarse > 1
        ? loose
          ? 20
          : 14
        : Math.round((loose ? 30 : w.fine ? 25 : 19) * (0.3 + 0.7 * full))
  for (let i = 0; i < n; i++) {
    w.part(4, key, i)
    const y = n === 1 ? 1 : 1 - (1.08 * (i + 0.5)) / n,
      r = Math.sqrt(Math.max(0, 1 - y * y)),
      a = i * 2.39996
    const d = V(Math.cos(a) * r, y, Math.sin(a) * r).applyQuaternion(q)
    // The same side is missing at every level.
    const ragged = loose && n > 1 ? Math.sin(2.3 * a + key * 1.7) * r + 0.7 * Math.sin(5 * y + key) : 0
    if (ragged < -0.62) continue
    const p = at
      .clone()
      .addScaledVector(
        d,
        size * (1 + 0.3 * ragged) * (0.66 + 0.62 * w.rnd()) * (1 - 0.46 * Math.max(0, y)),
      )
    if (w.fine) w.stem([at, p], 0.0009, 0.0007, [0.24, 0.2, 0.1], 0.6, 0.7)
    const face = d
      .clone()
      .add(V(w.jit(loose ? 0.9 : 0.4), 0.16 + w.jit(0.3), w.jit(loose ? 0.9 : 0.4)))
      .normalize()
    w.floret(
      p,
      face,
      (w.coarse > 9 ? 0.012 : w.coarse > 1 ? size * 0.2 : 0.0145 + 0.004 * w.rnd()) * floret,
      white(w, loose ? 0.4 : 0.28),
      // Lower florets are shaded by the upper ones.
      (loose ? 0.32 : 0.5) +
        (loose ? 0.68 : 0.5) * smooth(0.5 + 0.6 * y) * (loose ? 0.7 + 0.3 * w.rnd() : 1),
      0.7,
      loose ? { wide: 0.7, curl: 0.2, cleft: 0.42 } : { wide: 0.82, curl: 0.15 },
    )
  }
  if (!w.fine) return
  for (let i = 0; i < Math.round(3 + 12 * (1 - full)); i++) {
    w.part(5, key, i)
    const b = i * 2.4 + key
    const bud = at.clone().add(bearing(b, -0.35 - 0.5 * w.rnd()).multiplyScalar(0.017 + 0.007 * w.rnd()))
    w.stem([at, bud, bud.clone().add(V(0, -0.009, 0))], 0.0009, 0.0021, [0.2, 0.22, 0.1], 0.75, 0.7)
  }
}

// The same plant kept in a pot for years, as beside the Swedish basin in
// A45691: a few bare woody stems, leaves only towards the ends and a head or
// two at different stages. 62 cm high before scaling.
export function leggy(w: Weave) {
  // In full sun they are half as bright as the steps behind them (A45691).
  const dark: Rgb = [0.046, 0.066, 0.033],
    fresh: Rgb = [0.115, 0.142, 0.07]
  w.part(0)
  const stems = 4 + Math.floor(2 * w.rnd())
  const first = w.rnd() * 6.3
  for (let k = 0; k < stems; k++) {
    w.part(1, k)
    const a = first + (k * 6.283) / stems + w.jit(0.5)
    const lean = 0.1 + 0.42 * w.rnd()
    const tall = k ? 0.2 + 0.26 * w.rnd() : 0.5 + 0.07 * w.rnd()
    const path = shoot(w, bearing(a, 0).multiplyScalar(0.03), bearing(a, 1 / lean), tall, 7, 0.2, -0.07)
    w.stem(path, 0.0075, 0.0038, [0.15, 0.125, 0.07], 0.75)
    const leaves = Math.round(36 * tall + 9)
    for (let i = 0; i < leaves; i++) {
      if (w.part(2, k, i) >= 1) continue
      const t = 0.22 + (0.78 * (i + 0.9 * w.rnd())) / leaves
      const b = i * 2.39996 + k + w.jit(0.7)
      const { p } = along(path, t)
      // Old leaves are the largest and hang lowest. The tip is a small tuft.
      const age = Math.min(1, 1.3 * (1 - t) + 0.45 * w.rnd())
      const reach = (0.024 + 0.075 * age) * (0.65 + 0.7 * w.rnd())
      const out = bearing(b, 0.8 - 0.55 * age + w.jit(0.45)).normalize()
      const at = p.clone().addScaledVector(out, reach)
      const droop = 0.25 + 1.15 * age * w.rnd() + 0.3 * age
      const face = bearing(b, 1 / Math.max(0.2, droop)).normalize()
      face.add(V(w.jit(0.4), w.jit(0.2), w.jit(0.4))).normalize()
      const access = 0.42 + 0.58 * smooth(0.25 + 0.55 * t + 2.2 * Math.hypot(at.x, at.z))
      const c: Rgb =
        w.rnd() < 0.05 * age ? [0.3, 0.27, 0.09] : mix(dark, fresh, 0.6 * w.rnd() + 0.45 * t * t)
      if (w.coarse === 1)
        w.stem(
          [
            p,
            p
              .clone()
              .lerp(at, 0.6)
              .add(V(0, 0.008, 0)),
            at,
          ],
          0.002,
          0.0014,
          stalk,
          access * 0.8,
        )
      w.disc(
        at,
        bearing(b, -0.6 * droop).normalize(),
        face,
        (0.021 + 0.031 * age) * (0.75 + 0.45 * w.rnd()),
        c,
        access,
        0.35,
        { lobes: 7, cup: 0.12 - 0.3 * age, cut: 0.2 },
      )
    }
    if (k === 2) continue
    w.part(3, k)
    const { p } = along(path, 0.97)
    const b = a + w.jit(0.6)
    const top = p.clone().add(
      bearing(b, 0)
        .multiplyScalar(0.05)
        .setY(0.09 + 0.05 * w.rnd()),
    )
    const bow = p
      .clone()
      .lerp(top, 0.55)
      .add(V(w.jit(0.012), 0.012, w.jit(0.012)))
    w.stem([p, bow, top], 0.0036, 0.003, stalk, 0.95, 0.7)
    // One head is still opening.
    umbel(w, 20 + k, top, bearing(b, 1.8).normalize(), k === 1 ? 0 : 0.35 + 0.65 * w.rnd())
  }
}

// Hollyhock: broad rough leaves at the foot, smaller up the stem, and tall
// spires of buds with open flowers up one side. A45593S, left foreground,
// where many slender spires stand close together. 1.25 m before scaling.
export function hollyhock(w: Weave) {
  // On foot they glowed beside the lawn. The plate, though overexposed, has them hardly lighter.
  const dull: Rgb = [0.075, 0.095, 0.044],
    pale: Rgb = [0.175, 0.197, 0.1]
  for (let k = 0; k < 7; k++) {
    w.part(1, k)
    const a = k * 2.39996 + w.jit(0.6)
    const lean = 0.04 + 0.34 * w.rnd() ** 1.5
    const tall = k ? 0.42 + 0.7 * w.rnd() : 1.3
    const path = shoot(w, bearing(a, 0).multiplyScalar(0.09), bearing(a, 1 / lean), tall, 8, 0.05, 0)
    w.stem(path, 0.0095, 0.003, [0.33, 0.35, 0.2], 0.95, 0.6)
    const leaves = 30
    for (let i = 0; i < leaves; i++) {
      if (w.part(2, k, i) >= 1) continue
      // Six old leaves hang on long stalks near the ground. Above them the
      // stem is bare for a hand.
      const low = i < 6
      const t = low ? 0.1 + 0.022 * i : 0.3 + (0.6 * (i - 6 + 0.7 * w.rnd())) / (leaves - 6)
      const b = i * 2.39996 + a + w.jit(0.4)
      const { p } = along(path, t)
      const reach = low ? 0.13 + 0.09 * w.rnd() : 0.13 * (1 - t) ** 1.2 * (0.6 + 0.6 * w.rnd()) + 0.03
      const at = p.clone().add(bearing(b, 0.55).multiplyScalar(reach))
      if (w.coarse === 1) w.stem([p, at], 0.0028, 0.0018, [0.25, 0.3, 0.13], 0.6)
      const face = bearing(b, 1.25)
        .add(V(w.jit(0.5), w.jit(0.3), w.jit(0.5)))
        .normalize()
      w.disc(
        at,
        bearing(b, -0.35).normalize(),
        face,
        (low ? 0.068 : 0.034 * (1 - t) + 0.017) * (0.75 + 0.45 * w.rnd()),
        w.rnd() < 0.06 ? [0.42, 0.38, 0.16] : mix(dull, pale, w.rnd()),
        0.26 + 0.74 * smooth(p.y / 0.55 + 1.2 * reach),
        0.4,
        { rim: 13, lobes: 5, cup: -0.14, kind: Kind.palmate, cut: 0.13 },
      )
    }
    // Spire. Buds crowd the top, open flowers sit below them, seed below those.
    const buds = 34
    for (let i = 0; i < buds; i++) {
      const rank = w.part(3, k, i)
      if (w.coarse > 1 && rank >= 1.6) continue
      const s = i / buds,
        t = 0.36 + 0.635 * s ** 0.72
      const { p } = along(path, t)
      const b = i * 2.1 + a + w.jit(0.6)
      const out = bearing(b, 0.45).normalize()
      const plump = 1.5 - 1.05 * s
      const at = p.clone().addScaledVector(out, 0.016 + 0.014 * plump)
      if (s < 0.72 && s > 0.1 && w.rnd() < 0.14) {
        const face = bearing(b, 0.25)
          .add(V(w.jit(0.5), w.jit(0.3), w.jit(0.5)))
          .normalize()
        w.floret(
          at,
          face,
          (0.025 + 0.012 * w.rnd()) / (w.coarse > 1 ? w.grown : 1),
          white(w, 0.2),
          1,
          0.8,
          { wide: 1.2, curl: 0.75 },
        )
        if (w.fine)
          w.stem([at, at.clone().addScaledVector(face, 0.017)], 0.0035, 0.002, [0.7, 0.62, 0.24], 1, 0.8)
        continue
      }
      const c = mix(dull, pale, 0.35 + 0.65 * w.rnd())
      // A bud is three sepals closed over each other.
      for (let j = 0; j < (w.coarse > 1 ? 1 : 3); j++) {
        const turn = bearing(b + j * 2.09, 0)
        w.oval(
          p.clone().addScaledVector(out, 0.008 + 0.006 * plump),
          out.clone().addScaledVector(turn, 0.35).normalize(),
          turn.clone().addScaledVector(up, 0.3).normalize(),
          0.029 * plump,
          0.021 * plump,
          c,
          1,
          0.8,
        )
      }
      // The narrow leaf beneath it.
      w.oval(
        p,
        bearing(b, 0.1).normalize(),
        up,
        0.062 * plump * (0.7 + 0.5 * w.rnd()),
        0.026 * plump,
        mix(dull, pale, w.rnd()),
        1,
        0.8,
      )
    }
  }
}

// Nasturtiums: parasol leaves at every height on thin stalks, with open
// flowers among them. The ragged ribbon in A45593S.
export function nasturtium(w: Weave) {
  const mid: Rgb = [0.17, 0.235, 0.1],
    pale: Rgb = [0.42, 0.48, 0.26]
  const leaves = 74
  for (let i = 0; i < leaves; i++) {
    if (w.part(1, i) >= 1) continue
    const a = i * 2.39996,
      r = 0.235 * Math.sqrt((i + 0.5) / leaves) * (0.8 + 0.4 * w.rnd())
    // The outer leaves hang down to the grass.
    const h = (0.03 + 0.18 * w.rnd()) * (1.2 - 3.1 * r)
    const at = V(Math.cos(a) * r, h, Math.sin(a) * r)
    if (w.coarse === 1)
      w.stem(
        [V(at.x * 0.4, 0, at.z * 0.4), V(at.x * 0.85, h * 0.6, at.z * 0.85), at],
        0.0016,
        0.0012,
        [0.26, 0.32, 0.13],
        0.45,
      )
    const face = bearing(a, 1.6)
      .add(V(w.jit(0.45), 0, w.jit(0.45)))
      .normalize()
    w.disc(
      at,
      bearing(a, 0),
      face,
      0.023 + 0.022 * w.rnd(),
      mix(mid, pale, w.rnd()),
      0.16 + 0.84 * smooth(h / 0.17),
      0.5,
      {
        rim: 9,
        cup: 0.1,
        kind: Kind.palmate,
        cut: 0.06,
      },
    )
  }
  const flowers = w.coarse > 20 ? 6 : w.coarse > 9 ? 10 : w.coarse > 1 ? 17 : 22
  for (let i = 0; i < flowers; i++) {
    w.part(2, i)
    const a = i * 2.39996 + 1,
      r = 0.215 * Math.sqrt((i + 0.5) / flowers)
    const h = (0.15 + 0.085 * w.rnd()) * (1.15 - 1.9 * r)
    const at = V(Math.cos(a) * r, h, Math.sin(a) * r)
    const face = bearing(a, 0.95)
      .add(V(w.jit(0.6), 0, w.jit(0.6)))
      .normalize()
    if (w.coarse === 1)
      w.stem([V(at.x * 0.7, 0.03, at.z * 0.7), at], 0.0013, 0.0011, [0.3, 0.33, 0.14], 0.6, 0.5)
    // A deep cup: the petals stand up from a narrow throat.
    w.floret(
      at,
      face,
      (0.0185 + 0.006 * w.rnd()) / (w.coarse > 1 ? w.grown * 0.88 : 1),
      white(w, 0.3),
      1,
      0.6,
      { wide: 0.95, curl: 0.8 },
    )
    // The spur behind it, and the dark throat.
    if (w.fine) {
      w.stem(
        [
          at,
          at
            .clone()
            .addScaledVector(face, -0.02)
            .add(V(0, -0.006, 0)),
        ],
        0.0032,
        0.0008,
        [0.5, 0.3, 0.12],
        0.8,
        0.6,
      )
      w.stem(
        [at.clone().addScaledVector(face, 0.001), at.clone().addScaledVector(face, 0.006)],
        0.0045,
        0.002,
        [0.42, 0.13, 0.05],
        0.8,
        0.6,
      )
    }
  }
}

// Trailing lobelia: a cushion of thin stems and small leaves, blue all over.
// 15 cm high. Between the pelargoniums of A45549S.
export function lobelia(w: Weave) {
  const dark: Rgb = [0.05, 0.085, 0.035],
    fresh: Rgb = [0.17, 0.24, 0.09]
  const sprigs = 34
  for (let k = 0; k < sprigs; k++) {
    w.part(1, k)
    const a = k * 2.39996,
      r = 0.13 * Math.sqrt((k + 0.5) / sprigs)
    const top = V(
      Math.cos(a) * r * 1.25,
      (0.1 + 0.055 * w.rnd()) * (1.1 - 2.6 * r),
      Math.sin(a) * r * 1.25,
    )
    const path = [V(top.x * 0.35, 0, top.z * 0.35), V(top.x * 0.8, top.y * 0.6, top.z * 0.8), top]
    if (w.coarse < 9) w.stem(path, 0.0013, 0.0008, stalk, 0.4, 0.3)
    for (let i = 0; i < 9; i++) {
      if (w.part(2, k, i) >= 1) continue
      const t = 0.12 + (0.7 * (i + w.rnd())) / 9
      const b = i * 2.4 + k
      const { p } = along(path, t)
      w.oval(
        p,
        bearing(b, 0.5).normalize(),
        bearing(b, 2).normalize(),
        0.019,
        0.0065,
        mix(dark, fresh, w.rnd()),
        0.15 + 0.8 * smooth(p.y / 0.1),
        0.3,
      )
    }
    for (let i = 0; i < 5; i++) {
      if (w.part(3, k, i) >= (w.coarse > 9 ? 2 : 1.4)) continue
      const { p } = along(path, 0.62 + 0.095 * i)
      const b = i * 2.4 + k
      const face = bearing(b, 1)
        .add(V(w.jit(0.4), 0, w.jit(0.4)))
        .normalize()
      const at = p.clone().addScaledVector(face, 0.009)
      if (w.coarse > 1) {
        w.floret(at, face, 0.0062, white(w, 0.35), 0.9, 0.4)
        continue
      }
      // Three broad lobes below, two narrow ones above.
      const u = V(face.z, 0, -face.x).normalize(),
        down = V(0, 0, 0).crossVectors(u, face)
      if (down.y > 0) down.negate()
      const c = white(w, 0.35)
      for (const [s, l, wide] of w.fine
        ? [
            [0, 0.0085, 0.0065],
            [1, 0.0082, 0.006],
            [-1, 0.0082, 0.006],
            [2.45, 0.006, 0.0026],
            [-2.45, 0.006, 0.0026],
          ]
        : [
            [0, 0.0088, 0.0085],
            [1.2, 0.0084, 0.0085],
            [-1.2, 0.0084, 0.0085],
          ]) {
        const out = down.clone().multiplyScalar(Math.cos(s)).addScaledVector(u, Math.sin(s))
        w.petal(at, out, face, l, wide, c, 0.95, 0.4, 0.05)
      }
    }
  }
}

// Ageratum: soft round clusters of fringed blue heads over a leafy cushion,
// 25 cm high. The blue band in A46194S.
export function ageratum(w: Weave) {
  const dark: Rgb = [0.06, 0.095, 0.04],
    fresh: Rgb = [0.2, 0.26, 0.11]
  for (let k = 0; k < 15; k++) {
    w.part(1, k)
    const a = k * 2.39996,
      r = 0.15 * Math.sqrt((k + 0.3) / 15)
    const top = V(Math.cos(a) * r, (0.17 + 0.07 * w.rnd()) * (1.08 - 1.7 * r), Math.sin(a) * r)
    const path = [V(top.x * 0.4, 0, top.z * 0.4), V(top.x * 0.85, top.y * 0.6, top.z * 0.85), top]
    if (w.coarse < 9) w.stem(path, 0.0024, 0.0016, stalk, 0.5, 0.3)
    for (let i = 0; i < 8; i++) {
      if (w.part(2, k, i) >= 1) continue
      const t = 0.2 + (0.72 * i) / 8,
        b = Math.floor(i / 2) * 1.57 + (i % 2) * Math.PI + k
      const { p } = along(path, t)
      const size = 0.047 * (0.8 + 0.4 * w.rnd()) * (1.15 - 0.5 * t)
      w.oval(
        p,
        bearing(b, 0.35).normalize(),
        bearing(b, 1.8).normalize(),
        size,
        0.72 * size,
        mix(dark, fresh, w.rnd()),
        0.15 + 0.85 * smooth(p.y / 0.17),
        0.3,
      )
    }
    const tufts = w.coarse > 9 ? 1 : w.coarse > 1 ? 3 : 8
    for (let i = 0; i < tufts; i++) {
      w.part(3, k, i)
      const b = i * 2.39996,
        d = tufts > 1 ? 0.024 * Math.sqrt((i + 0.4) / tufts) : 0
      const at = top.clone().add(V(Math.cos(b) * d, 0.012 - 10 * d * d, Math.sin(b) * d))
      const face = bearing(b, 1.4).normalize()
      const c = white(w, 0.3)
      if (w.coarse > 1) {
        w.floret(at, face, tufts > 1 ? 0.012 : 0.018, c, 0.95, 0.4)
        continue
      }
      // Threads all round a small button.
      const threads = w.fine ? 15 : 8
      for (let j = 0; j < threads; j++) {
        const y = 1 - (1.05 * (j + 0.5)) / threads,
          q = j * 2.39996
        const out = V(Math.cos(q) * Math.sqrt(1 - y * y), y, Math.sin(q) * Math.sqrt(1 - y * y))
        const flat = V(-out.z, 0.2, out.x).normalize()
        w.petal(at, out, flat, 0.0115, w.fine ? 0.004 : 0.007, c, 0.65 + 0.35 * y, 0.4, 0)
      }
    }
  }
}

// Scarlet sage: leafy to half its height, then upright spikes with flowers in
// whorls, each a tube in a bell of the same red. 45 cm. A46194S.
export function salvia(w: Weave) {
  const dark: Rgb = [0.045, 0.085, 0.03],
    fresh: Rgb = [0.16, 0.225, 0.08]
  for (let k = 0; k < 9; k++) {
    w.part(1, k)
    const a = k * 2.39996,
      r = 0.12 * Math.sqrt((k + 0.2) / 9)
    const tall = 0.33 + 0.13 * w.rnd() - 0.5 * r
    const path = shoot(
      w,
      V(Math.cos(a) * r * 0.5, 0, Math.sin(a) * r * 0.5),
      bearing(a, 0.6 / r),
      tall,
      5,
      0.05,
      0,
    )
    w.stem(path, 0.0034, 0.0016, stalk, 0.6, 0.4)
    for (let i = 0; i < 12; i++) {
      if (w.part(2, k, i) >= 1) continue
      const t = 0.12 + (0.48 * i) / 12,
        b = Math.floor(i / 2) * 1.57 + (i % 2) * Math.PI + k
      const { p } = along(path, t)
      const at = p.clone().add(bearing(b, 0.4).multiplyScalar(0.02))
      const size = 0.067 * (0.75 + 0.45 * w.rnd()) * (1.25 - t)
      w.oval(
        at,
        bearing(b, 0.12).normalize(),
        bearing(b, 1.5)
          .add(V(w.jit(0.3), 0, w.jit(0.3)))
          .normalize(),
        size,
        0.62 * size,
        mix(dark, fresh, w.rnd()),
        0.13 + 0.87 * smooth(p.y / 0.24 + 0.6 * r),
        0.3,
      )
    }
    const whorls = 11
    for (let i = 0; i < whorls; i++) {
      const s = i / whorls,
        t = 0.6 + 0.4 * s
      const { p } = along(path, t)
      const n = w.coarse > 1 ? 2 : 4
      for (let j = 0; j < n; j++) {
        if (w.part(3, k, i, j) >= 2.2) continue
        const b = (j * 6.283) / n + i * 0.8 + w.jit(0.3)
        const out = bearing(b, 0.75).normalize()
        const l = 0.034 * (1.1 - 0.75 * s) * (0.8 + 0.4 * w.rnd())
        const face = bearing(b, -0.9).negate().normalize()
        const c = white(w, 0.35)
        w.petal(p, out, face, l, 0.42 * l, c, 0.75 + 0.25 * s, 0.6, 0.35)
        // The tube of an open flower reaches past its bell.
        if (w.coarse === 1 && s < 0.7 && w.rnd() < 0.5)
          w.petal(
            p.clone().addScaledVector(out, 0.7 * l),
            bearing(b, 0.25).normalize(),
            up,
            0.8 * l,
            0.22 * l,
            c,
            1,
            0.6,
            0.1,
          )
      }
    }
  }
}

// Blood-leaf, a bedding plant grown for dark red foliage: round puckered
// leaves in pairs, 30 cm high. The front band in A46194S.
// `dusty` is the plum-coloured kind round the elephants: broader leaves that hang
// like scales, dull below and rosy at the tips. A46203S.
export function bloodleaf(w: Weave, dusty = false, russet = false) {
  const dark: Rgb = russet ? [0.055, 0.03, 0.016] : dusty ? [0.05, 0.028, 0.034] : [0.034, 0.017, 0.017],
    fresh: Rgb = russet ? [0.2, 0.088, 0.048] : dusty ? [0.155, 0.084, 0.09] : [0.142, 0.058, 0.043],
    tip: Rgb = russet ? [0.31, 0.155, 0.09] : dusty ? [0.27, 0.155, 0.145] : [0.24, 0.115, 0.088]
  for (let k = 0; k < 13; k++) {
    w.part(1, k)
    const a = k * 2.39996,
      r = 0.16 * Math.sqrt((k + 0.3) / 13)
    const tall = (0.24 + 0.1 * w.rnd()) * (1.1 - 1.4 * r)
    const path = shoot(
      w,
      V(Math.cos(a) * r * 0.5, 0, Math.sin(a) * r * 0.5),
      bearing(a, 0.4 / r),
      tall,
      5,
      0.08,
      0,
    )
    if (w.coarse === 1) w.stem(path, 0.003, 0.0016, [0.075, 0.03, 0.028], 0.6, 0.3)
    for (let i = 0; i < 28; i++) {
      if (w.part(2, k, i) >= 1) continue
      const t = 0.1 + (0.9 * Math.floor(i / 2) * 2) / 26,
        b = Math.floor(i / 2) * 1.5 + (i % 2) * Math.PI + k
      const { p } = along(path, t)
      const at = p.clone().add(bearing(b, 0.5).multiplyScalar(0.013))
      const size = (dusty ? 0.043 : russet ? 0.05 : 0.036) * (0.6 + 0.65 * w.rnd()) * (1.25 - 0.55 * t)
      const young = w.rnd()
      // The pair at the tip stands up.
      const out = bearing(b, (dusty ? -0.25 : 0.35) + 0.9 * t ** 3 + w.jit(0.4)).normalize(),
        face = bearing(b, 1.7)
          .add(V(w.jit(0.4), 0, w.jit(0.4)))
          .normalize(),
        // The youngest pair at a tip is pink, and one leaf in five has stayed olive,
        // which mottles a bed from afar. A46194S, A46336S.
        c =
          t > 0.8 && young > (dusty || russet ? 0.3 : 0.82)
            ? mix(fresh, tip, 0.7 * w.rnd())
            : young < (russet ? 0.32 : 0.2) && !dusty
              ? mix([0.06, 0.066, 0.026], [0.165, 0.17, 0.066], w.rnd())
              : mix(dark, fresh, young * young * 0.8 + 0.25 * t),
        // Dark hollows part one plant from the next.
        access = 0.08 + 0.92 * smooth(1.25 * (p.y / 0.22) - 2.6 * r)
      if (w.fine && !dusty) leaf(w, at, out, face, 1.1 * size, 0.42 * size, 0.38, c, access)
      else w.oval(at, out, face, size, (dusty ? 0.82 : 0.62) * size, c, access, 0.35)
    }
  }
}

// A small dahlia for bedding: dark divided leaves and flowers of two rows of
// petals round a yellow eye, looking every way. 60 cm. A47957S, at the hedge.
export function dahlia(w: Weave) {
  const dark: Rgb = [0.045, 0.08, 0.03],
    fresh: Rgb = [0.16, 0.22, 0.08]
  for (let k = 0; k < 10; k++) {
    w.part(1, k)
    const a = k * 2.39996,
      r = 0.16 * Math.sqrt((k + 0.2) / 10)
    const tall = 0.42 + 0.2 * w.rnd() - 0.6 * r
    const path = shoot(
      w,
      V(Math.cos(a) * r * 0.4, 0, Math.sin(a) * r * 0.4),
      bearing(a, 0.42 / r),
      tall,
      6,
      0.1,
      0,
    )
    w.stem(path, 0.0045, 0.0018, [0.14, 0.15, 0.06], 0.6, 0.5)
    for (let i = 0; i < 9; i++) {
      w.part(2, k, i)
      const t = 0.12 + (0.66 * i) / 9,
        b = Math.floor(i / 2) * 1.57 + (i % 2) * Math.PI + k
      const { p } = along(path, t)
      const long = 0.12 * (0.75 + 0.45 * w.rnd()) * (1.2 - 0.6 * t)
      const rib = [
        p,
        p.clone().add(bearing(b, 0.45).multiplyScalar(0.5 * long)),
        p.clone().add(bearing(b, 0.25).multiplyScalar(long)),
      ]
      if (w.coarse === 1) w.stem(rib, 0.0014, 0.0008, stalk, 0.5, 0.3)
      const c = mix(dark, fresh, w.rnd())
      for (let j = 0; j < 5; j++) {
        if (w.part(5, k, i, j) >= 1) continue
        // Two pairs of leaflets and one at the end.
        const at = along(rib, j > 3 ? 0.95 : 0.4 + 0.33 * Math.floor(j / 2)).p
        const e = b + (j > 3 ? 0 : (j % 2 ? 1 : -1) * 0.95)
        const size = 0.46 * long * (j > 3 ? 1.25 : 1)
        w.oval(
          at,
          bearing(e, 0.05).normalize(),
          bearing(e, 1.9)
            .add(V(w.jit(0.3), 0, w.jit(0.3)))
            .normalize(),
          size,
          0.56 * size,
          c,
          0.13 + 0.87 * smooth(at.y / 0.36 + 0.7 * Math.hypot(at.x, at.z)),
          0.35,
        )
      }
    }
    if (k % 5 === 4) continue
    w.part(3, k)
    const top = path[path.length - 1]
    const face = bearing(a + w.jit(1), 0.9 + 0.8 * w.rnd()).normalize()
    if (w.coarse > 1) {
      w.floret(top, face, 0.031 / w.grown, white(w, 0.3), 1, 0.7)
      continue
    }
    for (const [row, petals] of w.fine
      ? [
          [0, 9],
          [1, 7],
        ]
      : [[0, 8]])
      w.floret(
        top.clone().addScaledVector(face, 0.004 * row),
        face,
        0.036 - 0.009 * row,
        white(w, 0.25),
        1,
        0.7,
        { petals, wide: 0.62, curl: 0.25 + 0.3 * row },
      )
    eye(w, top.clone().addScaledVector(face, 0.007), face, 0.008)
  }
}

// The yellow boss in the middle of a daisy or a dahlia.
function eye(w: Weave, at: V, face: V, radius: number) {
  const n = w.fine ? 12 : 1
  if (n === 1) {
    w.disc(at, V(face.y, -face.x, 0.01).normalize(), face, radius, [0.62, 0.36, 0.04], 1, 0.7, {
      rim: 5,
      cup: -0.4,
      kind: Kind.stem,
    })
    return
  }
  const u = V(face.y, -face.x, 0.013).normalize(),
    v = V(0, 0, 0).crossVectors(face, u)
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996,
      r = radius * Math.sqrt((i + 0.3) / n)
    const p = at
      .clone()
      .addScaledVector(u, r * Math.cos(a))
      .addScaledVector(v, r * Math.sin(a))
    const tip = p.clone().addScaledVector(face, radius * 0.75 - 0.35 * r)
    w.stem([p, tip], 0.0017, 0.0012, i % 3 ? [0.66, 0.4, 0.05] : [0.5, 0.26, 0.03], 1, 0.7)
  }
}

// Ivy or creeper on a wall that faces +z: leaves overlap like tiles, hang
// from their stalks and leave gaps. 60 cm high.
export function ivy(w: Weave) {
  const dark: Rgb = [0.035, 0.068, 0.026],
    fresh: Rgb = [0.17, 0.235, 0.09]
  for (let k = 0; k < 4; k++) {
    w.part(1, k)
    const path = shoot(w, V(w.jit(0.16), 0, 0.01), V(w.jit(0.35), 1, 0.02), 0.6, 5, 0.3, 0)
    for (const p of path) p.z = Math.max(0.01, p.z * 0.35)
    if (w.coarse < 4) w.stem(path, 0.0035, 0.0018, [0.13, 0.09, 0.055], 0.5, 0.05)
    for (let i = 0; i < 17; i++) {
      if (w.part(2, k, i) >= 1) continue
      const t = (i + w.rnd()) / 17
      const { p } = along(path, t)
      const at = p.clone().add(V(w.jit(0.085), w.jit(0.03), 0.02 + 0.065 * w.rnd()))
      const young = w.rnd()
      if (w.fine) w.stem([p, at], 0.0012, 0.001, [0.24, 0.16, 0.08], 0.5)
      w.disc(
        at,
        V(w.jit(0.7), -1, 0.35).normalize(),
        V(w.jit(0.5), 0.45 + w.jit(0.35), 1).normalize(),
        0.021 + 0.024 * w.rnd(),
        mix(dark, fresh, young * young),
        0.36 + 0.64 * smooth((at.z - 0.02) / 0.06),
        0.25,
        { rim: 10, lobes: 5, cup: -0.1, kind: Kind.palmate, cut: 0.4 },
      )
    }
  }
}

// Marguerites: a ferny clump under open white flowers with yellow eyes.
export function daisy(w: Weave) {
  const dark: Rgb = [0.07, 0.11, 0.04],
    fresh: Rgb = [0.24, 0.31, 0.13]
  for (let i = 0; i < 28; i++) {
    w.part(1, i)
    const a = i * 2.39996,
      r = 0.05 + 0.14 * w.rnd()
    const top = V(Math.cos(a) * r, 0.22 + 0.17 * w.rnd(), Math.sin(a) * r)
    const path = [
      V(Math.cos(a) * 0.03, 0, Math.sin(a) * 0.03),
      top
        .clone()
        .multiplyScalar(0.55)
        .add(V(w.jit(0.02), 0.02, w.jit(0.02))),
      top,
    ]
    if (w.coarse < 9) w.stem(path, 0.0022, 0.0012, dark, 0.6, 0.4)
    for (let j = 0; j < 12; j++) {
      if (w.part(2, i, j) >= 1) continue
      const t = 0.08 + (0.8 * j) / 12,
        b = j * 2.4 + i
      const { p } = along(path, t)
      const long = 0.05 * (0.7 + 0.6 * w.rnd())
      // Close up a leaf is a feather of narrow blades.
      for (const f of w.fine ? [-0.7, 0, 0.7] : [0])
        w.oval(
          f ? p.clone().add(bearing(b, 0.5).multiplyScalar(0.3 * long)) : p,
          bearing(b + f, 0.5 + w.jit(0.2)).normalize(),
          V(w.jit(0.6), 1, w.jit(0.6)).normalize(),
          f ? 0.6 * long : long,
          w.fine ? 0.0065 : 0.012,
          mix(dark, fresh, w.rnd()),
          0.2 + 0.8 * smooth(p.y / 0.24),
          0.4,
        )
    }
    if (i % 2 || (w.coarse > 9 && i % 8)) continue
    w.part(3, i)
    const face = bearing(a, 2)
      .add(V(w.jit(0.35), 0, w.jit(0.35)))
      .normalize()
    if (w.coarse > 1) {
      w.floret(top, face, 0.026 / Math.min(w.grown, 2), white(w, 0.06), 1, 0.7)
      continue
    }
    w.floret(top, face, 0.025, white(w, 0.08), 1, 0.7, {
      petals: w.fine ? 15 : 7,
      wide: w.fine ? 0.32 : 0.8,
      curl: 0.12,
    })
    eye(w, top, face, 0.0062)
  }
}

// Dwarf box set close as an edging, 34 cm high and once clipped. Shoots fan out
// from the root and each ends at its own height. A47957S, along the grass.
export function edging(w: Weave) {
  // Grey-green with paler, yellower tips on top (A45549S).
  const dark: Rgb = [0.12, 0.145, 0.085],
    fresh: Rgb = [0.33, 0.36, 0.215],
    tips: Rgb = [0.37, 0.38, 0.2]
  const half = 0.135,
    high = 0.31
  // Behind the leaves stands the dark twiggy inside of the hedge, so that no
  // one sees through it.
  for (const [n, u] of [
    [V(0, 1, 0), V(1, 0, 0)],
    [V(0, 0, 1), V(1, 0, 0)],
    [V(0, 0, -1), V(-1, 0, 0)],
    [V(1, 0, 0), V(0, 0, -1)],
    [V(-1, 0, 0), V(0, 0, 1)],
  ] as const) {
    const v = V(0, 0, 0).crossVectors(n, u)
    const mid = V(0, 0.5 * (high - 0.045), 0).addScaledVector(
      n,
      n.y ? 0.5 * (high - 0.045) : half - 0.038,
    )
    const tall = n.y ? half - 0.038 : 0.5 * (high - 0.045)
    const c = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([a, b]) =>
      w.vertex(
        mid
          .clone()
          .addScaledVector(u, a * (half - 0.038))
          .addScaledVector(v, b * tall),
        n,
        [0.04, 0.05, 0.024],
        0.3,
        0,
        Kind.stem,
        [0, 0],
      ),
    )
    w.index.push(c[0], c[1], c[2], c[0], c[2], c[3])
  }
  // Tufts of small leaves all over the clipped top and the long sides, fewer at
  // the ends, where the next plant touches.
  // Every third tuft sits deeper, in the shade of the others.
  const tufts = 150
  for (let k = 0; k < tufts; k++) {
    w.part(1, k)
    const pick = (k * 0.618034) % 1,
      a = 2 * ((k * 0.7548777 + 0.02 * w.rnd()) % 1) - 1,
      b = (k * 0.5698403 + 0.02 * w.rnd()) % 1
    const top = pick < 0.31,
      end = pick > 0.8,
      side = k % 2 ? 1 : -1
    const n = top ? V(0, 1, 0) : end ? V(side, 0, 0) : V(0, 0, side)
    const at = top
      ? V(a * half, high, (2 * b - 1) * half)
      : end
        ? V(side * half, b * high, a * half)
        : V(a * half, b * high, side * half)
    // The shoulder is worn round.
    const shoulder =
      smooth((Math.max(Math.abs(at.z), 0) / half - 0.7) / 0.3) * smooth((at.y / high - 0.75) / 0.25)
    at.y -= 0.022 * shoulder
    at.z *= 1 - 0.1 * shoulder
    const deep = k % 3 === 1
    at.addScaledVector(n, w.jit(0.016) - (deep ? 0.02 : 0))
    const young = w.rnd(),
      u = top ? V(1, 0, 0) : V(n.z, 0, -n.x),
      v = V(0, 0, 0).crossVectors(n, u)
    const lit = (top ? 1 : 0.72 + 0.27 * (at.y / high)) * (deep ? 0.55 : 1)
    for (let i = 0; i < 18; i++) {
      if (w.part(2, k, i) >= 1) continue
      const turn = i * 2.39996 + k,
        d = Math.sqrt((i + w.rnd()) / 18)
      const out = u.clone().multiplyScalar(Math.cos(turn)).addScaledVector(v, Math.sin(turn))
      const p = at
        .clone()
        .addScaledVector(out, 0.046 * d)
        .addScaledVector(n, 0.008 - 0.02 * d * d + w.jit(0.008))
      p.y = Math.max(0.004, p.y)
      const size = (deep ? 0.021 : 0.0155) * (0.75 + 0.45 * w.rnd())
      w.oval(
        p,
        out
          .clone()
          .addScaledVector(n, 0.5 + w.jit(0.8))
          .add(V(0, 0.35, 0))
          .normalize(),
        n
          .clone()
          .addScaledVector(out, 0.35)
          .add(V(w.jit(0.7), 0.45 + w.jit(0.3), w.jit(0.7)))
          .normalize(),
        size,
        0.62 * size,
        mix(
          dark,
          top && !deep && young > 0.45 ? tips : fresh,
          (0.45 * young + 0.45 * w.rnd()) * (0.5 + 0.5 * lit),
        ),
        lit * (1 - 0.55 * d * d * w.rnd()),
        0.03,
      )
    }
  }
}

// Golden feather, the yellow-green feverfew that gardeners clip into bands: a
// close cushion of small cut leaves, 15 cm high. A47172, round the dark beds.
export function feather(w: Weave, dark: Rgb = [0.27, 0.285, 0.09], fresh: Rgb = [0.6, 0.575, 0.3]) {
  const tufts = 42
  for (let k = 0; k < tufts; k++) {
    w.part(1, k)
    const a = k * 2.39996,
      r = Math.sqrt((k + 0.4) / tufts)
    const from = V(Math.cos(a) * 0.075 * r, 0, Math.sin(a) * 0.075 * r)
    const top = V(
      Math.cos(a) * 0.13 * r + w.jit(0.012),
      (0.15 - 0.1 * r ** 5) * (0.88 + 0.24 * w.rnd()),
      Math.sin(a) * 0.13 * r + w.jit(0.012),
    )
    const age = w.rnd()
    for (let i = 0; i < 13; i++) {
      if (w.part(2, k, i) >= 1) continue
      const t = 0.12 + (0.88 * (i + 0.6 * w.rnd())) / 13,
        b = i * 2.39996 + k
      const p = from.clone().lerp(top, t)
      const size = 0.029 * (0.7 + 0.5 * w.rnd()) * (1.2 - 0.45 * t)
      const ahead = bearing(b, 0.1 + 1.1 * t ** 3).normalize(),
        face = bearing(b, 1.5)
          .add(V(w.jit(0.6), 0, w.jit(0.6)))
          .normalize()
      const c = mix(dark, fresh, 0.3 * age + 0.7 * t * w.rnd() ** 0.6),
        access = 0.08 + 0.92 * smooth(1.25 * (p.y / 0.12) - 0.3 + 0.2 * r ** 3)
      if (!w.fine) {
        w.oval(p, ahead, face, size, 0.6 * size, c, access, 0.1 * t)
        continue
      }
      // Cut into blunt lobes nearly to the midrib, each with a tooth or two.
      const luck = 6.3 * w.rnd()
      fan(w, p.clone().addScaledVector(ahead, 0.55 * size), ahead, face, 0.58 * size, {
        rings: 1,
        rim: 28,
        form: (a, v) => {
          const oval = 1 / Math.hypot(Math.cos(a), Math.sin(a) / 0.72)
          const lobe = 0.5 + 0.5 * Math.cos(7 * a)
          const cut = v * (0.56 + 0.44 * lobe ** 0.6) * (1 + 0.06 * Math.sin(2 * a + luck))
          return [oval * cut, v * v * (0.12 * Math.sin(2 * a + luck) - 0.16 * Math.abs(Math.cos(a)))]
        },
        tint: (_, v) => [c[0] * (0.86 + 0.2 * v), c[1] * (0.88 + 0.16 * v), c[2] * (0.86 + 0.2 * v)],
        mark: (a, v) => [v * Math.sin(a), v * Math.cos(a)],
        kind: Kind.leaf,
        access: (v) => access * (0.85 + 0.15 * v),
        swing: 0.1 * t,
      })
    }
  }
}

// Soft broad leaves, pointed and waved, on a few bare stems: the plant in the
// planters of the shop arcade, A47099. Its kind cannot be read. 50 cm high.
export function broadleaf(w: Weave) {
  const dark: Rgb = [0.1, 0.145, 0.075],
    fresh: Rgb = [0.33, 0.4, 0.23]
  for (let k = 0; k < 4; k++) {
    w.part(1, k)
    const a = k * 2.39996,
      lean = k ? 0.18 + 0.2 * w.rnd() : 0.05
    const tall = 0.28 + 0.13 * w.rnd()
    const path = shoot(w, bearing(a, 0).multiplyScalar(0.03), bearing(a, 1 / lean), tall, 5, 0.09, 0)
    w.stem(path, 0.0065, 0.004, [0.27, 0.3, 0.16], 0.6, 0.2)
    const leaves = 8
    for (let i = 0; i < leaves; i++) {
      w.part(2, k, i)
      if (w.coarse > 9 && i % 2) continue
      const t = 0.38 + (0.6 * i) / (leaves - 1),
        b = i * 2.39996 + a + w.jit(0.4)
      const { p } = along(path, t)
      const long = (0.21 - 0.075 * t) * (0.8 + 0.4 * w.rnd())
      const rise = -0.1 + 1.15 * t ** 2 + w.jit(0.2)
      const joint = p.clone().add(bearing(b, 0.5).multiplyScalar(0.045))
      if (w.coarse < 9) w.stem([p, joint], 0.0034, 0.0028, [0.27, 0.31, 0.16], 0.7, 0.3)
      blade(
        w,
        joint,
        b,
        rise,
        long,
        0.56 * long,
        mix(dark, fresh, 0.75 * w.rnd() + 0.25 * t),
        0.3 + 0.7 * smooth(1.5 * t - 0.35),
        0.4,
      )
    }
  }
}

// Indian shot: a few stout stems wrapped in upright paddles of leaves, each
// with a loose spike of large torn flowers. A metre tall. A45571X.
export function canna(w: Weave) {
  const dark: Rgb = [0.07, 0.12, 0.05],
    fresh: Rgb = [0.24, 0.34, 0.14]
  for (let k = 0; k < 4; k++) {
    w.part(1, k)
    const a = k * 2.39996,
      out = k ? 0.09 : 0.01,
      tall = 0.78 + 0.26 * w.rnd()
    const path = shoot(w, bearing(a, 0).multiplyScalar(out), bearing(a, 7), tall, 6, 0.05, 0)
    w.stem(path, 0.011, 0.006, [0.2, 0.27, 0.11], 0.7, 0.2)
    for (let i = 0; i < 6; i++) {
      w.part(2, k, i)
      const t = 0.08 + 0.11 * i,
        b = a + i * 2.6 + w.jit(0.5)
      const { p } = along(path, t)
      const long = (0.42 - 0.04 * i) * (0.85 + 0.3 * w.rnd())
      blade(
        w,
        p,
        b,
        2.3 + 0.35 * i + w.jit(0.5),
        long,
        0.36 * long,
        mix(dark, fresh, 0.7 * w.rnd() + 0.05 * i),
        0.4 + 0.6 * smooth(1.6 * t + 0.2),
        0.5,
      )
    }
    if (k === 3) continue
    for (let i = 0; i < 7; i++) {
      w.part(3, k, i)
      const { p } = along(path, 0.84 + 0.026 * i),
        b = a + i * 2.1 + w.jit(0.6)
      const petals = w.coarse > 1 ? 2 : 4
      for (let j = 0; j < petals; j++) {
        const e = b + (j - (petals - 1) / 2) * 0.75
        const way = bearing(e, 0.7 + w.jit(0.7)).normalize(),
          face = bearing(e + w.jit(0.8), 1.4).normalize()
        const l = (0.062 + 0.02 * w.rnd()) * (petals === 2 ? 1.25 : 1)
        w.petal(p, way, face, l, 0.55 * l, white(w, 0.35), 0.95, 0.5, 0.25)
      }
    }
  }
}

// A big leaf that arches from its stalk to a hanging tip and waves along its
// edge. `rise` is the slope at which it sets out.
function blade(
  w: Weave,
  from: V,
  way: number,
  rise: number,
  long: number,
  wide: number,
  c: Rgb,
  access: number,
  swing: number,
) {
  const n = w.fine ? 9 : w.coarse > 9 ? 2 : w.coarse > 1 ? 3 : 6
  const out = bearing(way, 0),
    side = V(-out.z, 0, out.x)
  const phase = 6.3 * w.rnd(),
    droop = 0.8 + 0.7 * w.rnd()
  const first = w.position.length / 3
  const p = from.clone()
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const slope = rise - droop * 1.5 * t
    const dir = out.clone().setY(slope).normalize()
    if (i) p.addScaledVector(dir, long / n)
    const face = V(0, 0, 0).crossVectors(side, dir).normalize()
    if (face.y < 0) face.negate()
    const half = 0.5 * wide * Math.sin(Math.PI * Math.min(1, 0.06 + 0.94 * t) ** 0.72) + 0.002
    for (const s of [-1, 0, 1]) {
      const wave = s ? 0.16 * half * Math.sin(9 * t + phase + s) + 0.3 * half : 0
      w.vertex(
        p
          .clone()
          .addScaledVector(side, s * half)
          .addScaledVector(face, wave),
        face
          .clone()
          .addScaledVector(side, -0.42 * s)
          .normalize(),
        c,
        access * (s ? 1 : 0.92),
        swing * (0.5 + 0.5 * t),
        Kind.leaf,
        [s, 2 * t - 1],
      )
    }
    if (!i) continue
    const q = first + 3 * i
    for (const s of [0, 1]) w.index.push(q - 3 + s, q + 1 + s, q + s, q - 3 + s, q - 2 + s, q + 1 + s)
  }
}

// A slender begonia: round leaves up a single pale stalk with a loose spray of
// small flowers at its end. 30 cm. A47099, along the rim of the planters.
export function begonia(w: Weave) {
  const dark: Rgb = [0.13, 0.18, 0.085],
    fresh: Rgb = [0.42, 0.5, 0.29]
  for (let k = 0; k < 2; k++) {
    w.part(1, k)
    const a = 2.6 * k + w.jit(0.6)
    const path = shoot(
      w,
      bearing(a, 0).multiplyScalar(0.025),
      bearing(a, 5),
      0.2 + 0.07 * w.rnd(),
      4,
      0.1,
      0,
    )
    w.stem(path, 0.0045, 0.0028, [0.36, 0.38, 0.22], 0.75, 0.3)
    for (let i = 0; i < 6; i++) {
      w.part(2, k, i)
      if (w.coarse > 9 && i % 2) continue
      const t = 0.35 + 0.12 * i,
        b = i * 2.6 + a
      const { p } = along(path, t)
      const at = p.clone().add(bearing(b, 0.45).multiplyScalar(0.032))
      if (w.coarse === 1) w.stem([p, at], 0.0016, 0.0013, [0.36, 0.38, 0.2], 0.7, 0.3)
      w.disc(
        at,
        bearing(b, -0.1).normalize(),
        bearing(b, 1.4)
          .add(V(w.jit(0.4), 0, w.jit(0.4)))
          .normalize(),
        (0.031 * (1.1 - 0.4 * t) * (0.85 + 0.3 * w.rnd())) / (w.coarse > 1 ? w.grown * 0.85 : 1),
        mix(dark, fresh, w.rnd()),
        0.4 + 0.6 * t,
        0.3,
        { kind: Kind.palmate, cup: 0.1, cut: 0.05 },
      )
    }
    const top = path[path.length - 1]
    const n = w.coarse > 9 ? 3 : 9
    for (let i = 0; i < n; i++) {
      w.part(3, k, i)
      const b = i * 2.39996,
        r = 0.032 * Math.sqrt((i + 0.4) / n)
      const at = top.clone().add(V(Math.cos(b) * r, 0.045 - 14 * r * r + w.jit(0.012), Math.sin(b) * r))
      if (w.coarse === 1) w.stem([top, at], 0.0012, 0.0009, [0.4, 0.36, 0.22], 0.9, 0.6)
      const face = bearing(b, 0.9)
        .add(V(w.jit(0.6), w.jit(0.3), w.jit(0.6)))
        .normalize()
      w.floret(
        at,
        face,
        (0.0125 + 0.004 * w.rnd()) / (w.coarse > 1 ? w.grown * 0.8 : 1),
        white(w, 0.18),
        1,
        0.6,
        { petals: 4, wide: 0.95, curl: 0.25 },
      )
    }
  }
}

// Dark red bedding set out plant by plant: one bare stalk, 30 cm high, with
// pairs of broad drooping leaves that crowd at its head. A45673S, in the beds
// of the patio.
export function perilla(w: Weave) {
  // Dull plum, not orange: beside the white stone A47087S gives 1.2 times as much red as green.
  const dark: Rgb = [0.05, 0.022, 0.024],
    fresh: Rgb = [0.21, 0.092, 0.068]
  for (let k = 0; k < 3; k++) {
    w.part(1, k)
    const a = k * 2.2 + w.jit(0.6)
    const tall = k ? 0.13 + 0.07 * w.rnd() : 0.3
    const path = shoot(w, V(0, 0, 0), bearing(a, k ? 1.7 : 9), tall, 5, 0.09, 0)
    if (w.coarse < 9) w.stem(path, 0.0034, 0.002, [0.2, 0.07, 0.05], 0.55, 0.3)
    const pairs = k ? 2 : 4
    for (let i = 0; i < 2 * pairs; i++) {
      w.part(2, k, i)
      const tier = i >> 1,
        t = k ? 0.6 + 0.4 * tier : [0.42, 0.66, 0.86, 1][tier]
      const b = tier * 1.5 + (i % 2) * Math.PI + a + w.jit(0.35)
      const { p } = along(path, t)
      const grown = (k ? 0.045 : [0.05, 0.068, 0.058, 0.034][tier]) * (0.8 + 0.4 * w.rnd())
      const joint = p.clone().add(bearing(b, 0.35).multiplyScalar(0.018))
      if (w.coarse < 4) w.stem([p, joint], 0.0014, 0.001, [0.2, 0.07, 0.05], 0.6, 0.3)
      const young = w.rnd()
      blade(
        w,
        joint,
        b,
        0.45 * t + w.jit(0.3),
        grown,
        0.82 * grown,
        mix(dark, fresh, 0.6 * young * young + 0.4 * t * w.rnd()),
        0.35 + 0.65 * t,
        0.35,
      )
    }
  }
}

// Upright leafy shoots, bare at the foot, that let the sky through: 65 cm
// high. A45673S, on the beams of the patio.
export function sprig(w: Weave) {
  const dark: Rgb = [0.034, 0.064, 0.024],
    fresh: Rgb = [0.17, 0.225, 0.075]
  for (let k = 0; k < 5; k++) {
    w.part(1, k)
    const a = k * 2.39996
    const path = shoot(
      w,
      bearing(a, 0).multiplyScalar(0.05 + 0.05 * w.rnd()),
      bearing(a, 5 + 4 * w.rnd()),
      0.4 + 0.27 * w.rnd(),
      6,
      0.1,
      0,
    )
    if (w.coarse < 9) w.stem(path, 0.0036, 0.0016, [0.17, 0.13, 0.075], 0.6, 0.35)
    const leaves = 30
    for (let i = 0; i < leaves; i++) {
      if (w.part(2, k, i) >= 1) continue
      const t = 0.12 + 0.88 * ((i + w.rnd()) / leaves) ** 0.62,
        b = i * 2.39996 + k
      const { p } = along(path, t)
      const at = p.clone().add(bearing(b, 0.6).multiplyScalar(0.012 + 0.05 * w.rnd() * t))
      const size = 0.057 * (0.65 + 0.6 * w.rnd())
      const young = w.rnd()
      if (w.fine) w.stem([p, at], 0.001, 0.0008, [0.18, 0.2, 0.09], 0.6, 0.35)
      w.oval(
        at,
        bearing(b, 0.35 + w.jit(0.5)).normalize(),
        bearing(b, 1.4)
          .add(V(w.jit(0.6), 0, w.jit(0.6)))
          .normalize(),
        size,
        0.56 * size,
        mix(dark, fresh, young * young * 0.75 + 0.25 * t),
        0.45 + 0.55 * t,
        0.4,
      )
    }
  }
}

// Sprays that arch over a rim and hang 45 cm, with a few pale flowers near
// their ends. The rim lies along x and they fall towards +z. A45673S.
export function trailer(w: Weave) {
  const dark: Rgb = [0.04, 0.075, 0.03],
    fresh: Rgb = [0.19, 0.25, 0.1]
  for (let k = 0; k < 4; k++) {
    w.part(1, k)
    const path = shoot(
      w,
      V(w.jit(0.14), 0, 0),
      V(w.jit(0.6), 0.55, 1),
      0.3 + 0.3 * w.rnd(),
      7,
      0.16,
      0.42,
    )
    for (const p of path) p.z = Math.max(0.015, Math.min(0.2, p.z))
    if (w.coarse < 9) w.stem(path, 0.0026, 0.0014, [0.19, 0.21, 0.1], 0.6, 0.3)
    for (let i = 0; i < 17; i++) {
      if (w.part(2, k, i) >= 1) continue
      const t = (i + w.rnd()) / 17
      const { p } = along(path, t)
      const at = p.clone().add(V(w.jit(0.06), w.jit(0.03), 0.01 + 0.045 * w.rnd()))
      const young = w.rnd()
      if (w.fine) w.stem([p, at], 0.0012, 0.001, [0.22, 0.22, 0.1], 0.55, 0.3)
      w.disc(
        at,
        V(w.jit(0.8), -0.8, 0.4).normalize(),
        V(w.jit(0.6), 0.7 + w.jit(0.4), 0.8).normalize(),
        0.017 + 0.017 * w.rnd(),
        mix(dark, fresh, young * young * 0.8 + 0.2 * t),
        0.5 + 0.5 * t,
        0.35,
        { rim: 10, lobes: 5, cup: -0.1, kind: Kind.palmate, cut: 0.3 },
      )
    }
    if (k < 2) {
      w.part(3, k)
      const { p } = along(path, 0.55 + 0.35 * w.rnd())
      const at = p.clone().add(V(0, 0.02, 0.055))
      for (let i = 0; i < 5; i++) {
        const b = i * 1.257 + k,
          q = at.clone().add(V(0.013 * Math.cos(b), 0.013 * Math.sin(b), 0.004))
        w.oval(
          q,
          V(Math.cos(b), Math.sin(b), 0.25).normalize(),
          V(0, 0.2, 1).normalize(),
          0.021,
          0.018,
          white(w, 0.15),
          1,
          0.35,
        )
      }
    }
  }
}
