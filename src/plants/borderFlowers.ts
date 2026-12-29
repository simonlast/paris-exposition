import * as T from 'three'
import { along, Kind, mix, shoot, smooth, V, type Rgb, type Weave } from './weave.ts'
import { leaf, sheet } from './calendula.ts'
import { umbel } from './flowers.ts'
import { fan } from './potPlants.ts'

// Flowers of the Vacherot garden, grown as in flowers.ts. A45514.
const stalk: Rgb = [0.16, 0.2, 0.09]
const bearing = (a: number, rise: number) => V(Math.cos(a), rise, Math.sin(a))
const up = V(0, 1, 0)
const pale = (w: Weave, dim = 0.25): Rgb => {
  const c = 1 - dim * w.rnd()
  return [c, c, c]
}

// A dark, fine, upright plant for boxes, 0.42 m tall: stiff shoots set with
// narrow leaves, and a small yellow or rust head on one in four. A73765X shows
// the habit, not the kind. Wallflower is a guess.
export function boxShoot(w: Weave) {
  const dark: Rgb = [0.03, 0.05, 0.022],
    fresh: Rgb = [0.12, 0.155, 0.065]
  for (let k = 0; k < 11; k++) {
    w.part(1, k)
    const a = k * 2.39996,
      r = 0.12 * Math.sqrt((k + 0.2) / 11)
    const path = shoot(
      w,
      bearing(a, 0).multiplyScalar(0.5 * r),
      bearing(a, 0.5 / r),
      0.28 + 0.14 * w.rnd(),
      5,
      0.09,
      0,
    )
    w.stem(path, 0.0028, 0.0014, stalk, 0.5, 0.5)
    for (let i = 0; i < 22; i++) {
      if (w.part(2, k, i) >= 1) continue
      const t = 0.08 + (0.9 * i) / 22,
        b = i * 2.39996 + k
      const { p } = along(path, t)
      const size = (0.042 + 0.02 * w.rnd()) * (1.15 - 0.6 * t)
      w.oval(
        p,
        bearing(b, 0.9 + 0.8 * t).normalize(),
        bearing(b, 1.2)
          .add(V(w.jit(0.6), 0, w.jit(0.6)))
          .normalize(),
        size,
        0.24 * size,
        mix(dark, fresh, 0.75 * t + 0.25 * w.rnd()),
        0.15 + 0.85 * smooth(p.y / 0.3),
        0.35,
      )
    }
    w.part(3, k)
    if (k % 2)
      umbel(w, 70 + k, path[path.length - 1], bearing(a, 2.4).normalize(), 0.3 + 0.5 * w.rnd(), 0.5)
  }
}

// A climbing rose on one side of a stone pier that faces +z: stems lean in from
// the ground, cross and climb, and carry their leaves in tufts, thick from the
// knee up to head height and thin above. 2.5 m.
export function pillarRose(w: Weave) {
  const dark: Rgb = [0.055, 0.08, 0.035],
    fresh: Rgb = [0.23, 0.28, 0.13],
    bark: Rgb = [0.17, 0.132, 0.092]
  for (let k = 0; k < 8; k++) {
    w.part(1, k)
    const tall = 2.5 * (0.6 + 0.4 * w.rnd()),
      reach = (k - 3.5) * 0.085 + w.jit(0.06),
      // Two old plants. Their canes leave the ground together and fan out.
      root = (k % 3 ? -0.09 : 0.11) + w.jit(0.035),
      lean = w.jit(0.13),
      phase = 6.3 * w.rnd()
    const wind = 0.035 + 0.04 * w.rnd()
    const path = Array.from({ length: 13 }, (_, i) => {
      const t = i / 12
      return V(
        // Bare stems wander over the whole face.
        root +
          (reach - root) * smooth(2.6 * t) * (1 - 0.35 * t) +
          lean * smooth(1.6 * t) +
          1.7 * wind * Math.sin(phase + 6 * t) * smooth(5 * t),
        tall * t,
        // Rooted a little in front of the pier.
        0.03 + 0.07 * (1 - smooth(t * 3.5)) + 0.012 * Math.sin(phase + 11 * t),
      )
    })
    w.stem(path, 0.0065, 0.0025, bark, 0.75, 0.05)
    for (let i = 0; i < 26; i++) {
      w.part(2, k, i)
      const t = 0.12 + 0.88 * ((i + w.rnd()) / 26)
      const height = (t * tall) / 2.5
      if (w.rnd() > 0.22 + 0.75 * smooth((height - 0.1) * 6) * smooth((1.02 - height) * 2.1)) continue
      const { p } = along(path, t)
      const b = 0.2 + w.rnd() * 2.74
      const twig = shoot(
        w,
        p,
        V(1.2 * Math.cos(b), 0.35 + w.jit(0.9), 0.75 * Math.sin(b)),
        0.09 + 0.17 * w.rnd(),
        3,
        0.25,
        0.05,
      )
      if (w.coarse < 3) w.stem(twig, 0.0022, 0.0011, bark, 0.7, 0.4)
      for (let j = 0; j < 12; j++) {
        if (w.part(3, k, i, j) >= 1) continue
        const at = along(twig, 0.15 + (0.85 * j) / 12).p
        const e = b + (j % 2 ? 1 : -1) * (0.9 + w.jit(0.6))
        const size = 0.034 + 0.02 * w.rnd()
        w.oval(
          at,
          V(Math.cos(e), w.jit(0.9) - 0.15, 0.6 * Math.sin(e)).normalize(),
          V(w.jit(0.9), 0.7 + w.jit(0.5), 1).normalize(),
          size,
          0.58 * size,
          mix(dark, fresh, w.rnd() ** 1.4),
          0.35 + 0.65 * smooth(at.z / 0.16),
          0.4,
        )
      }
      if (i % 13 === 4) {
        w.part(4, k, i)
        const end = twig[twig.length - 1]
        w.floret(end, V(w.jit(0.5), 0.5, 1).normalize(), 0.019, pale(w), 1, 0.6)
      }
    }
  }
}

// Bush dahlia grown to the chest by August: many leafy stems and full round
// heads of cupped petals just clear of the leaves, facing every way. 1 m. The
// banks before La Maîtrise, A47206S.
export function bushDahlia(w: Weave, { heads = 3, bloom = 0.018, spread = 0.013 } = {}) {
  const dark: Rgb = [0.05, 0.075, 0.03],
    fresh: Rgb = [0.19, 0.24, 0.1]
  for (let k = 0; k < 13; k++) {
    w.part(1, k)
    const a = k * 2.39996 + w.jit(0.5),
      r = 0.27 * Math.sqrt((k + 0.2) / 13)
    // Shoots without a big head stay down among the leaves.
    const budded = bloom < 0.03 || k % 2 === 0
    const tall = (0.66 + 0.36 * w.rnd()) * (budded ? 1 : 0.85)
    const path = shoot(w, bearing(a, 0).multiplyScalar(0.3 * r), bearing(a, 0.75 / r), tall, 7, 0.1, 0)
    w.stem(path, 0.0045, 0.0014, [0.15, 0.17, 0.075], 0.6, 0.4)
    for (let i = 0; i < 17; i++) {
      if (w.part(2, k, i) >= 1) continue
      const t = 0.1 + (0.84 * i) / 17,
        b = i * 2.39996 + k
      const { p } = along(path, t)
      const size = (0.085 + 0.05 * w.rnd()) * (1.15 - 0.55 * t)
      const dir = bearing(b, 0.45 - 0.9 * w.rnd()).normalize()
      w.oval(
        p.clone().addScaledVector(dir, 0.35 * size),
        dir,
        bearing(b, 1.4)
          .add(V(w.jit(0.7), 0, w.jit(0.7)))
          .normalize(),
        size,
        0.52 * size,
        mix(dark, fresh, 0.75 * w.rnd() + 0.25 * t),
        0.15 + 0.85 * smooth(t * 0.9 + 1.2 * Math.hypot(p.x, p.z) - 0.2),
        0.4,
      )
    }
    for (let j = 0; j < (budded ? heads : 0); j++) {
      w.part(3, k, j)
      if (w.rnd() < (j ? 0.3 : 0)) continue
      const b = a + w.jit(2.2),
        from = along(path, 1 - 0.16 * j).p
      const top = j
        ? from.clone().add(bearing(b, 1.1 + w.rnd()).multiplyScalar(0.06 + 0.04 * w.rnd()))
        : from
      if (j && w.coarse < 3) w.stem([from, top], 0.0014, 0.0011, [0.17, 0.2, 0.085], 0.8, 0.6)
      const face = bearing(b, 0.25 + 1.1 * w.rnd()).normalize()
      const size = bloom + spread * w.rnd() ** 1.5
      if (w.coarse < 9 && bloom > 0.03) {
        // A big head is a ball of petals from any side.
        const q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), face)
        const n = w.coarse > 1 ? 10 : 20
        for (let i = 0; i < n; i++) {
          const y = 1 - (1.25 * (i + 0.5)) / n,
            r = Math.sqrt(1 - y * y)
          const d = V(Math.cos(i * 2.39996) * r, y, Math.sin(i * 2.39996) * r).applyQuaternion(q)
          w.floret(
            top.clone().addScaledVector(d, 0.6 * size),
            d,
            ((w.coarse > 1 ? 0.46 : 0.36) * size) / w.grown,
            pale(w, 0.2),
            0.55 + 0.45 * smooth(0.5 + 0.6 * y),
            0.6,
          )
        }
        continue
      }
      if (w.coarse > 1) {
        // Two cupped rows keep the head round from the side.
        w.floret(top, face, size / w.grown ** 0.8, pale(w), 1, 0.6, { curl: 0.55 })
        if (w.coarse < 9)
          w.floret(
            top.clone().addScaledVector(face, 0.3 * size),
            face,
            (0.6 * size) / w.grown ** 0.8,
            pale(w, 0.35),
            0.9,
            0.6,
            { curl: 0.7 },
          )
        continue
      }
      const rows = w.fine
        ? [
            [0, 11, 0.62, -0.1],
            [1, 10, 0.62, 0.35],
            [2, 8, 0.66, 0.8],
            [3, 5, 0.8, 1.3],
          ]
        : [
            [0, 8, 0.8, 0.05],
            [1, 7, 0.8, 0.55],
            [2, 5, 0.9, 1.1],
          ]
      for (const [row, petals, wide, curl] of rows)
        w.floret(
          top.clone().addScaledVector(face, 0.0035 * row),
          face,
          size * (1 - 0.2 * row),
          pale(w, 0.16).map((v) => v * (1 - 0.13 * row)) as unknown as Rgb,
          1 - 0.1 * row,
          0.6,
          {
            petals,
            wide,
            curl,
          },
        )
    }
  }
}

// One leaf of a rose: five or seven leaflets on a thin rib that hangs a little,
// the last one largest.
function roseLeaf(
  w: Weave,
  key: readonly number[],
  at: T.Vector3,
  b: number,
  long: number,
  c: Rgb,
  access: number,
) {
  const pairs = w.rnd() < 0.3 ? 3 : 2
  // The lowest leaves stand off the soil.
  const rise = 0.45 + w.jit(0.6) + 0.7 * Math.max(0, 1 - at.y / 0.25),
    droop = 0.5 + 0.5 * w.rnd()
  const rib = [0, 0.33, 0.66, 1].map((t) =>
    at.clone().add(bearing(b, rise * t - droop * t * t).multiplyScalar(long * t)),
  )
  if (w.coarse < 2) w.stem(rib, w.fine ? 0.0011 : 0.0016, 0.0008, [0.15, 0.14, 0.07], access, 0.6)
  for (let j = 0; j <= 2 * pairs; j++) {
    if (w.part(...key, j) >= 1) continue
    const last = j === 2 * pairs,
      t = last ? 1 : 0.42 + (0.4 * (j >> 1)) / (pairs - 1),
      hand = last ? 0 : j % 2 ? 1 : -1
    const e = b + hand * (1 + w.jit(0.25))
    const size = long * (last ? 0.5 : 0.36 + 0.07 * (j >> 1)) * (0.9 + 0.2 * w.rnd())
    const face = bearing(e, 1.15)
      .add(V(w.jit(1.5) + 0.5 * Math.cos(b), 0, w.jit(1.5) + 0.5 * Math.sin(b)))
      .normalize()
    leaf(
      w,
      along(rib, t).p,
      bearing(e, w.jit(0.9) - 0.1).normalize(),
      face,
      size,
      (0.48 + 0.16 * w.rnd()) * size,
      0.45,
      c,
      access,
    )
  }
}
// A loose garden rose, 5 cm across when `large` is 1: broad petals in three rows that cup and
// roll back at the rim, or a bud.
function rose(w: Weave, at: T.Vector3, face: T.Vector3, open: number, large = 1) {
  const size = (0.018 + 0.007 * open) * large
  if (w.coarse > 1)
    return w.floret(
      at,
      face,
      (size * (w.coarse > 9 ? 0.75 : 0.85)) / w.grown,
      pale(w, 0.15),
      0.95,
      0.8,
      { curl: 0.45 },
    )
  if (w.plain) {
    // A cup within a cup, its heart in shade.
    const [r, g, b] = pale(w, 0.15)
    w.floret(at, face, 0.85 * size, [r, g, b], 0.9, 0.8, { curl: 0.42 })
    w.floret(
      at.clone().addScaledVector(face, 0.003),
      face,
      0.52 * size,
      [0.9 * r, 0.84 * g, 0.7 * b],
      0.75,
      0.8,
      { curl: 1.1 },
    )
    return
  }
  const side = V(face.y, -face.x, 0.01).normalize(),
    other = V(0, 0, 0).crossVectors(face, side)
  // The heart stays closed: its petals stand up and fold over one another.
  const rows = w.fine ? 4 : 3
  for (let row = 0; row < rows; row++)
    for (let i = 0; i < 5; i++) {
      const a = (i + 0.38 * row) * 1.2566 + w.jit(0.3)
      const out = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(other, Math.sin(a))
      const heart = (w.fine ? row : 1.4 * row) / 3
      const up = 1.05 * heart + 0.7 * (1 - open) * (1 - heart) + w.jit(0.16),
        light = 0.78 + 0.22 * w.rnd()
      sheet(
        w,
        at
          .clone()
          .addScaledVector(out, 0.002)
          .addScaledVector(face, 0.0015 * row),
        out,
        face,
        size * (1 - 0.42 * heart),
        size * (0.98 - 0.3 * heart),
        {
          outline: (t) => 0.5 * Math.sin(Math.PI * (0.07 + 0.58 * t)) ** 0.9,
          turn: (t) => 0.3 + up + 0.75 * heart * t - 0.9 * open * (1 - heart) * t * t,
          hollow: (u, t) => (0.13 + 0.2 * heart) * u * u * (1 - 0.4 * t),
          teeth: (u) => -0.16 * u * u,
          tint: (_, t) => {
            // Warmer and deeper at the heart.
            const k = light * (0.7 + 0.3 * t) * (1 - 0.12 * heart)
            return [k, k * (0.92 + 0.08 * t), k * (0.74 + 0.26 * t)]
          },
          kind: Kind.petal,
          access: (t) => 0.35 + 0.65 * smooth(1.3 * t),
          swing: 0.8,
          rows: w.fine ? 5 : 2,
          across: w.fine ? 4 : 2,
        },
      )
    }
}
// A rose grafted on a stem as tall as a child: a loose head of arching shoots,
// dark leaves in fives and flowers in every state. 1.5 m. A45549S, A46206S.
export function standardRose(w: Weave) {
  w.limp = true
  const dark: Rgb = [0.045, 0.08, 0.034],
    fresh: Rgb = [0.17, 0.225, 0.095],
    young: Rgb = [0.19, 0.15, 0.08],
    bark: Rgb = [0.13, 0.15, 0.07]
  const crown = V(0.012, 1.02, -0.01)
  w.stem(
    [V(0, 0, 0), V(0.026, 0.3, -0.012), V(-0.008, 0.68, 0.016), crown],
    0.011,
    0.009,
    [0.17, 0.14, 0.085],
    0.9,
    0.05,
  )
  for (let k = 0; k < 26; k++) {
    w.part(1, k)
    const a = k * 2.39996 + w.jit(0.5)
    const path = shoot(
      w,
      crown,
      bearing(a, 3.4 * w.rnd() ** 1.3 - 0.1),
      0.17 + 0.27 * w.rnd(),
      6,
      0.3,
      0.09,
    )
    w.stem(path, 0.0038, 0.0011, bark, 0.8, 0.4)
    for (let i = 0; i < 10; i++) {
      w.part(2, k, i)
      const t = Math.min(1, 0.12 + (0.88 * (i + w.rnd() * 0.6)) / 9.2),
        b = i * 2.39996 + k + w.jit(0.6)
      const { p } = along(path, t)
      // The last leaves of a shoot are smaller, and bronze while they are young.
      const c = mix(mix(dark, fresh, 0.8 * w.rnd() * t + 0.1), young, 0.6 * smooth(5 * t - 4) * w.rnd())
      const access = 0.35 + 0.65 * smooth(2.6 * Math.hypot(p.x, p.z) + 0.8 * (p.y - 1))
      roseLeaf(w, [5, k, i], p, b, (0.098 + 0.035 * w.rnd()) * (1.12 - 0.35 * t), c, access)
    }
    if (k % 5 > 1) continue
    w.part(3, k)
    const face = bearing(a, 0.8 + w.rnd()).normalize()
    const end = path[path.length - 1].clone().addScaledVector(face, 0.012)
    if (w.coarse < 2) w.stem([path[path.length - 1], end], 0.0017, 0.0024, fresh, 0.8, 0.5)
    rose(w, end, face, 0.55 + 0.45 * w.rnd(), 1.35)
  }
}

// A standard rose in its first summer, 1.05 m: a thin stem on a stake that is hardly thicker, the
// knob of the graft, and a small open head of upright shoots. No two heads are alike, and some
// have grown far more than others. The bed behind the Porte d'honneur (pc-esplanade-gate).
export function youngStandard(w: Weave) {
  w.limp = true
  const dark: Rgb = [0.05, 0.085, 0.036],
    fresh: Rgb = [0.165, 0.215, 0.09],
    young: Rgb = [0.18, 0.13, 0.07],
    bark: Rgb = [0.12, 0.14, 0.065]
  const vigour = 0.55 + 0.15 * (w.seed % 4)
  w.part(0)
  const crown = V(w.jit(0.02), 0.77, w.jit(0.02))
  w.stem(
    [V(0, -0.04, 0), V(0.012, 0.25, -0.008), V(-0.008, 0.55, 0.01), crown],
    0.0085,
    0.0075,
    [0.15, 0.125, 0.075],
    0.9,
    0.05,
  )
  w.stem(
    [V(0.02, -0.04, 0.012), V(0.018, 0.4, 0.014), V(0.016, 0.8, 0.008)],
    0.008,
    0.007,
    [0.21, 0.17, 0.115],
    0.9,
    0.04,
  )
  // Raffia round stem and stake.
  if (w.coarse < 2)
    for (const h of [0.36, 0.72])
      w.stem(
        [V(-0.004, h, 0.018), V(0.024, h + 0.008, 0.022), V(0.028, h + 0.012, -0.004)],
        0.004,
        0.004,
        [0.3, 0.25, 0.15],
        0.9,
        0.05,
      )
  w.stem(
    [crown.clone().add(V(0, -0.02, 0)), crown.clone().add(V(0, 0.018, 0))],
    0.014,
    0.012,
    bark,
    0.9,
    0.05,
  )
  const shoots = 6 + (w.seed % 3) * 2
  for (let k = 0; k < shoots; k++) {
    w.part(1, k)
    const a = k * 2.39996 + w.jit(0.6)
    const path = shoot(
      w,
      crown,
      bearing(a, 0.9 + 1.7 * w.rnd()),
      (0.17 + 0.17 * w.rnd()) * (0.6 + 0.6 * vigour),
      5,
      0.2,
      0.05,
    )
    w.stem(path, 0.0036, 0.0012, bark, 0.8, 0.4)
    const leaves = Math.round(5 + 5 * vigour)
    for (let i = 0; i < leaves; i++) {
      w.part(2, k, i)
      const t = Math.min(1, 0.22 + (0.8 * (i + 0.6 * w.rnd())) / leaves),
        b = i * 2.39996 + k + w.jit(0.6)
      const { p } = along(path, t)
      const c = mix(
        mix(dark, fresh, 0.75 * w.rnd() * t + 0.12),
        young,
        0.6 * smooth(5 * t - 4) * w.rnd(),
      )
      roseLeaf(w, [5, k, i], p, b, (0.085 + 0.03 * w.rnd()) * (1.1 - 0.35 * t), c, 0.5 + 0.5 * t)
    }
    if (w.rnd() > 0.3 + 0.35 * vigour) continue
    w.part(3, k)
    const face = bearing(a, 0.9 + 0.6 * w.rnd()).normalize()
    const end = path[path.length - 1].clone().addScaledVector(face, 0.012)
    if (w.coarse < 2) w.stem([path[path.length - 1], end], 0.0017, 0.0024, fresh, 0.8, 0.5)
    rose(w, end, face, 0.4 + 0.6 * w.rnd(), 1.3)
  }
}

// A bush rose of the same planting, cut back in spring: 0.36 m, a handful of canes from one foot,
// leaves to the ground and a few flowers.
export function lowRose(w: Weave) {
  w.limp = true
  const dark: Rgb = [0.036, 0.056, 0.031],
    fresh: Rgb = [0.105, 0.132, 0.068],
    young: Rgb = [0.19, 0.13, 0.07],
    bark: Rgb = [0.12, 0.14, 0.065]
  const canes = 5 + (w.seed % 3)
  for (let k = 0; k < canes; k++) {
    w.part(1, k)
    const a = k * 2.39996 + w.jit(0.6)
    const foot = V(0.02 * Math.cos(a), -0.01, 0.02 * Math.sin(a))
    const path = shoot(w, foot, bearing(a, 0.9 + 1.1 * w.rnd()), 0.2 + 0.18 * w.rnd(), 5, 0.22, 0.04)
    w.stem(path, 0.0042, 0.0013, bark, 0.7, 0.3)
    for (let i = 0; i < 8; i++) {
      w.part(2, k, i)
      const t = Math.min(1, 0.18 + (0.84 * (i + 0.6 * w.rnd())) / 8),
        b = i * 2.39996 + k + w.jit(0.6)
      const { p } = along(path, t)
      const c = mix(
        mix(dark, fresh, 0.75 * w.rnd() * t + 0.12),
        young,
        0.55 * smooth(5 * t - 4) * w.rnd(),
      )
      roseLeaf(
        w,
        [5, k, i],
        p,
        b,
        (0.09 + 0.03 * w.rnd()) * (1.1 - 0.3 * t),
        c,
        0.3 + 0.7 * smooth(p.y / 0.2),
      )
    }
    if (w.rnd() > 0.32) continue
    w.part(3, k)
    const face = bearing(a, 1 + 0.6 * w.rnd()).normalize()
    const end = path[path.length - 1].clone().addScaledVector(face, 0.012)
    if (w.coarse < 2) w.stem([path[path.length - 1], end], 0.0017, 0.0024, fresh, 0.8, 0.5)
    rose(w, end, face, 0.35 + 0.65 * w.rnd(), 1.35)
  }
}

// A young rose tied up a thin stick, 1.05 m: one or two wiry canes that wind
// round it, leaves from the ankle to the tip, and a flower or two. A45492.
// `trusses` is how many heads each cane carries near its tip instead, for the
// clumps in full flower beside the south-west arch. A45501S.
export function tiedRose(w: Weave, trusses = 0) {
  w.limp = true
  const dark: Rgb = [0.05, 0.064, 0.038],
    fresh: Rgb = [0.158, 0.175, 0.11],
    bark: Rgb = [0.13, 0.12, 0.06]
  w.part(0)
  const post = 0.92 + 0.12 * w.rnd()
  w.stem(
    [V(0, -0.03, 0), V(w.jit(0.012), 0.5 * post, w.jit(0.012)), V(0, post, 0)],
    0.0055,
    0.0045,
    [0.19, 0.155, 0.105],
    0.8,
    0.05,
  )
  const canes = 3
  for (let k = 0; k < canes; k++) {
    w.part(1, k)
    const tall = (k ? 0.55 + 0.4 * w.rnd() : 1) * 1.05,
      phase = 6.3 * w.rnd(),
      loose = 0.012 + 0.045 * w.rnd()
    const path = Array.from({ length: 9 }, (_, i) => {
      const t = i / 8,
        r = loose + 0.05 * (1 - smooth(4 * t)) + 0.09 * Math.max(0, t - 0.8)
      return V(r * Math.cos(phase + 5 * t), tall * t, r * Math.sin(phase + 5 * t))
    })
    w.stem(path, 0.0036, 0.0016, bark, 0.65, 0.3)
    const leaves = Math.round(25 * tall)
    for (let i = 0; i < leaves; i++) {
      w.part(2, k, i)
      // The foot is nearly bare, so the sticks show there.
      const t = 0.13 + 0.87 * ((i + 0.8 * w.rnd()) / leaves) ** 0.72
      const { p } = along(path, t)
      const b = i * 2.39996 + phase + w.jit(0.6)
      const access = 0.12 + 0.88 * smooth(0.05 + 0.85 * t + w.jit(0.3))
      // Young leaves at the tip are bronze.
      const c = mix(
        mix(dark, fresh, 0.8 * w.rnd() ** 1.3),
        [0.2, 0.125, 0.075],
        0.7 * smooth(6 * t - 5) * w.rnd(),
      )
      roseLeaf(w, [3, k, i], p, b, (0.072 + 0.04 * w.rnd()) * (1.1 - 0.35 * t), c, access)
    }
    // Loose heads of four to seven, facing every way, with a bud or two between.
    for (let i = 0; i < trusses; i++) {
      w.part(5, k, i)
      const t = i ? 0.62 + 0.36 * w.rnd() : 1,
        b = 6.3 * w.rnd()
      const { p } = along(path, t)
      const neck = p.clone().add(bearing(b, 1.2).multiplyScalar(0.05 + 0.05 * w.rnd()))
      if (w.coarse < 9)
        w.stem(
          [
            p,
            p
              .clone()
              .lerp(neck, 0.5)
              .add(V(0, 0.01, 0)),
            neck,
          ],
          0.0018,
          0.0013,
          bark,
          0.8,
          0.5,
        )
      const blooms = 4 + Math.floor(4 * w.rnd())
      for (let j = 0; j < blooms; j++) {
        const face = bearing(j * 2.39996 + b, 0.15 + 1.2 * w.rnd()).normalize()
        const end = neck.clone().addScaledVector(face, 0.034 + 0.018 * w.rnd())
        if (w.coarse < 2) w.stem([neck, end], 0.0011, 0.0009, fresh, 0.8, 0.5)
        rose(w, end, face, j && w.rnd() < 0.2 ? 0.05 : 0.45 + 0.5 * w.rnd())
      }
    }
    // Flowers on short side shoots, mostly in the upper half.
    for (let i = 0; i < 2; i++) {
      w.part(4, k, i)
      if (w.rnd() > 0.46) continue
      const t = 0.35 + 0.65 * w.rnd() ** 0.8,
        b = 6.3 * w.rnd(),
        open = 0.75 * w.rnd() ** 0.6
      const { p } = along(path, t)
      const end = p.clone().add(bearing(b, 1.1 + 0.8 * w.rnd()).multiplyScalar(0.055 + 0.04 * w.rnd()))
      if (w.coarse < 9)
        w.stem(
          [
            p,
            p
              .clone()
              .lerp(end, 0.5)
              .add(V(0, 0.008, 0)),
            end,
          ],
          0.0014,
          0.0011,
          bark,
          0.8,
          0.6,
        )
      const face = bearing(b, 0.9 + w.rnd()).normalize()
      if (w.coarse < 2)
        for (let j = 0; j < 5; j++)
          w.oval(end, bearing(j * 1.2566, 0.5).normalize(), up, 0.015, 0.005, fresh, 0.7, 0.8)
      rose(w, end, face, open)
    }
  }
}

// A leaf of an ivy-leaved geranium: thick, a little glossy, five blunt points and
// straight sides between them, the stalk set in at the back.
function ivyLeaf(
  w: Weave,
  at: T.Vector3,
  ahead: T.Vector3,
  face: T.Vector3,
  size: number,
  c: Rgb,
  access: number,
  swing: number,
) {
  const luck = 6.3 * w.rnd(),
    cup = 0.15 + w.jit(0.6)
  if (w.coarse > 1)
    return w.disc(at, ahead, face, size, c, access, swing, {
      lobes: 5,
      cup,
      cut: 0.34,
      kind: Kind.palmate,
    })
  fan(w, at, ahead, face, size, {
    rings: w.fine ? 2 : 1,
    rim: 15,
    form: (a, t) => {
      // Points at 0, 72 and 144 degrees either side, and a notch at the stalk.
      const step = (2 * Math.PI) / 5
      const off = Math.abs(((a / step + 100.5) % 1) - 0.5) * step
      const side = 0.72 / Math.cos(0.62 * (step / 2 - off))
      const point = side + (1 - side) * (1 - (2 * off) / step) ** 1.3
      const back = Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI)))
      const reach =
        t * point * (1 - 0.6 * Math.exp(-((back / 0.3) ** 2))) * (1 + 0.06 * Math.sin(a + luck))
      return [reach, t * t * (cup + 0.22 * Math.sin(2 * a + luck) + 0.12 * Math.cos(5 * a))]
    },
    tint: (a, t) => {
      const k = 0.88 + 0.16 * t + 0.05 * Math.sin(3 * a + luck)
      return [c[0] * k, c[1] * k, c[2] * k]
    },
    mark: (a, t) => [t * Math.sin(a), t * Math.cos(a)],
    kind: Kind.palmate,
    access: (t) => access * (0.82 + 0.18 * t),
    swing,
  })
}
// An ivy-leaved geranium in full flower, 0.36 m tall: wiry pale stems that run
// every way, bend over and hang, pointed leaves, and loose heads of ten or so
// large florets on long bare stalks. A47096S.
export function ivyGeranium(w: Weave, heads = 0.42) {
  const dark: Rgb = [0.032, 0.045, 0.022],
    fresh: Rgb = [0.158, 0.163, 0.08],
    wire: Rgb = [0.15, 0.17, 0.085]
  const stems = 11
  for (let k = 0; k < stems; k++) {
    w.part(1, k)
    const a = k * 2.39996 + w.jit(0.5),
      flat = k ? 0.35 + 0.9 * w.rnd() : 0.1
    const long = 0.3 + 0.15 * w.rnd()
    const path = shoot(
      w,
      bearing(a, 0).multiplyScalar(0.03),
      bearing(a, 1 / flat),
      long,
      6,
      0.3,
      0.08 + 0.1 * flat,
    )
    if (w.coarse < 9) w.stem(path, 0.0034, 0.0016, wire, 0.6, 0.3)
    const leaves = 27
    for (let i = 0; i < leaves; i++) {
      if (w.part(2, k, i) >= 1) continue
      const t = 0.12 + (0.88 * (i + 0.7 * w.rnd())) / leaves,
        b = i * 2.39996 + k + w.jit(0.6)
      const { p } = along(path, t)
      const at = p.clone().add(bearing(b, 0.3 + w.jit(0.9)).multiplyScalar(0.018 + 0.028 * w.rnd()))
      const open = at.y / 0.27 + 0.8 * Math.hypot(at.x, at.z)
      const access = 0.07 + 0.93 * smooth(1.25 * open - 0.46 + w.jit(0.35))
      const young = w.rnd()
      if (w.coarse === 1) w.stem([p, at], 0.0012, 0.0011, wire, access * 0.8, 0.4)
      ivyLeaf(
        w,
        at,
        bearing(b, w.jit(0.8) - 0.2).normalize(),
        bearing(b, 1.1)
          .add(V(w.jit(1.1) + 1.2 * at.x, 0, w.jit(1.1) + 1.2 * at.z))
          .normalize(),
        (0.012 + 0.016 * w.rnd()) * (1.2 - 0.4 * t),
        // One in eighty has yellowed.
        young < 0.0125 ? [0.33, 0.27, 0.09] : mix(dark, fresh, 0.75 * young * young + 0.25 * t),
        access,
        0.4 * t,
      )
    }
    w.part(3, k)
    if (w.rnd() > heads) continue
    const { p } = along(path, 0.55 + 0.4 * w.rnd())
    const lift = bearing(a + w.jit(1.2), 1.3)
      .normalize()
      .multiplyScalar(0.034 + 0.034 * w.rnd())
    const top = p.clone().add(lift)
    w.stem(
      [
        p,
        p
          .clone()
          .lerp(top, 0.5)
          .add(V(0, 0.008, 0)),
        top,
      ],
      0.0017,
      0.0014,
      wire,
      0.9,
      0.6,
    )
    const n = w.coarse > 9 ? 3 : w.coarse > 1 ? 8 : 9 + Math.floor(7 * w.rnd()),
      full = 0.68 + 0.42 * w.rnd()
    for (let i = 0; i < n; i++) {
      w.part(4, k, i)
      // A close, domed head, its florets edge to edge.
      const y = 1 - (1.15 * (i + 0.5)) / n,
        r = Math.sqrt(Math.max(0, 1 - y * y)),
        b = i * 2.39996 + k
      const d = V(Math.cos(b) * r, y, Math.sin(b) * r)
      const at = top.clone().addScaledVector(d, (0.022 + 0.01 * w.rnd()) * full)
      if (w.fine) w.stem([top, at], 0.0008, 0.0007, wire, 0.7, 0.7)
      const face = d
        .clone()
        .add(V(w.jit(0.7) + 0.35 * Math.cos(a), 0.25 + w.jit(0.4), w.jit(0.7) + 0.35 * Math.sin(a)))
        .normalize()
      w.floret(
        at,
        face,
        (full * (0.0165 + 0.006 * w.rnd()) * (w.coarse > 9 ? 1.45 : w.coarse > 1 ? 1.2 : 1)) / w.grown,
        pale(w, 0.34),
        0.42 + 0.58 * smooth(0.5 + 0.6 * y),
        0.7,
        // Round petals, heads of every size from a bud to a full one (A47096S at 2000 pixels).
        { wide: 1.05, curl: 0.2 + 0.4 * w.rnd(), cleft: 0.72 },
      )
    }
  }
}

// A gladiolus of 1925, 1.15 m: a flat fan of ribbed swords, and a spike whose flowers all look
// one way. The lowest are wide open, the next half open, and green buds close the tip. Plate L of
// the report's volume on gardens shows them in clumps before Ploquin's hedge.
export function gladiolus(w: Weave) {
  const dark: Rgb = [0.075, 0.115, 0.055],
    fresh: Rgb = [0.2, 0.27, 0.125]
  w.part(1)
  // The fan stands along x. The flowers look to +z.
  const lean = w.jit(0.1)
  const path = shoot(
    w,
    V(0, -0.02, 0),
    V(lean, 1, 0.05 + w.jit(0.05)),
    1.12 + 0.12 * w.rnd(),
    12,
    0.022,
    -0.004,
  )
  w.stem(path, 0.0058, 0.0024, [0.17, 0.23, 0.1], 0.75, 0.35)
  const swords = 8
  for (let i = 0; i < swords; i++) {
    w.part(2, i)
    const hand = i % 2 ? 1 : -1,
      high = Math.floor(i / 2)
    // The outer ones are short and lean out, the inner ones wrap the stem.
    const long = [0.42, 0.6, 0.66, 0.5][high] * (0.88 + 0.24 * w.rnd()),
      slope = [0.42, 0.24, 0.13, 0.08][high] + w.jit(0.05)
    const foot = V(hand * (0.018 - 0.004 * high), 0.02 + 0.07 * high, w.jit(0.006))
    const out = V(hand * slope, 1, w.jit(0.1)).normalize()
    const c = mix(dark, fresh, 0.2 + 0.2 * high + 0.3 * w.rnd()),
      tired = w.rnd() < 0.3
    sheet(w, foot, out, V(w.jit(0.25), 0, 1).normalize(), long, 0.03 + 0.008 * w.rnd(), {
      outline: (t) => 0.5 * Math.min(1, 0.6 + 1.6 * t) * Math.sqrt(Math.max(0.002, 1 - t ** 3.2)),
      turn: (t) => (0.08 + 0.35 * (w.seed % 3 === i % 3 ? 1 : 0)) * t * t,
      // Ribs run its whole length.
      hollow: (u) => (w.fine ? 0.045 * Math.cos(9.4 * u) : 0.07 * (1 - Math.abs(u))),
      tint: (_, t) => (tired && t > 0.86 ? mix(c, [0.36, 0.27, 0.13], smooth(9 * (t - 0.86))) : c),
      kind: Kind.stem,
      access: (t) => 0.3 + 0.7 * smooth(1.2 * t + 0.25 * high),
      swing: 0.25,
      rows: w.fine ? 9 : w.coarse > 1 ? 2 : w.plain ? 3 : 5,
      across: w.fine ? 6 : w.coarse > 1 ? 1 : 2,
    })
  }
  // Some spikes have only begun, others are nearly over.
  const flowers = 15,
    out = 5 + (w.seed % 5)
  for (let i = 0; i < flowers; i++) {
    w.part(3, i)
    const s = i / (flowers - 1),
      t = 0.55 + 0.44 * s ** 0.88
    const { p, d } = along(path, t)
    const hand = i % 2 ? 1 : -1
    // They stand in two ranks, a little apart.
    const way = V(hand * (0.42 + w.jit(0.14)), 0.3 + 0.75 * s, 1).normalize()
    const open = i < out ? 1 : i < out + 3 ? 0.55 - 0.13 * (i - out) : 0
    const size = (1 - 0.35 * s) * (0.92 + 0.16 * w.rnd())
    if (w.coarse < 9) {
      // Two green bracts hold each flower.
      sheet(w, p, d.clone().addScaledVector(way, 0.55).normalize(), way, 0.05 * size, 0.017 * size, {
        outline: (u) => 0.5 * (1 - u ** 2.2) * (0.8 + 0.5 * u),
        turn: () => 0.1,
        hollow: (u) => 0.3 * u * u,
        tint: () => mix(fresh, [0.3, 0.36, 0.19], 0.6),
        kind: Kind.stem,
        access: () => 0.85,
        swing: 0.45,
        rows: w.fine ? 4 : 2,
        across: w.fine ? 2 : 1,
      })
    }
    if (!open) {
      if (w.coarse > 9) continue
      const tip = p
        .clone()
        .addScaledVector(d, 0.03 * size)
        .addScaledVector(way, 0.022 * size)
      if (i < 13)
        w.stem(
          [p, tip, tip.clone().addScaledVector(d, 0.012).addScaledVector(way, 0.006)],
          0.0052 * size,
          0.0016,
          [0.52, 0.56, 0.38],
          0.95,
          0.5,
        )
      continue
    }
    const u = V(0, 0, 0).crossVectors(up, way).normalize(),
      v = V(0, 0, 0).crossVectors(way, u)
    const throat = p.clone().addScaledVector(way, 0.02 * size)
    const tone = 0.93 + 0.07 * w.rnd()
    if (w.coarse > 1) {
      const c: Rgb = [tone, tone, 0.95 * tone]
      w.floret(
        throat.clone().addScaledVector(way, 0.028 * size),
        way,
        (0.043 * size * (0.45 + 0.55 * open)) / w.grown,
        c,
        1,
        0.55,
        { petals: 6, wide: 1.15, curl: -0.25 },
      )
      continue
    }
    for (let j = 0; j < 6; j++) {
      w.part(4, i, j)
      // Three broad petals within three narrower ones. The uppermost bends over like a hood.
      const inner = j % 2 === 0,
        a = (j / 6) * 2 * Math.PI + Math.PI / 2 + w.jit(0.07)
      const side = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a))
      const hood = j === 0
      const long = (inner ? 0.062 : 0.058) * size,
        wide = (inner ? 0.046 : 0.036) * size
      const flare = (hood ? 0.75 : 1.25) * open + w.jit(0.08),
        wave = 6.3 * w.rnd()
      sheet(
        w,
        throat.clone().addScaledVector(side, 0.003),
        way.clone().addScaledVector(side, 0.18).normalize(),
        side.clone().negate(),
        long,
        wide,
        {
          outline: (t) => 0.5 * Math.sin(Math.PI * Math.min(1, 0.1 + 0.82 * t) ** 1.25) ** 0.7,
          // It leaves the tube straight and then turns outward.
          turn: (t) => -flare * smooth(1.35 * t),
          hollow: (x, t) =>
            0.13 * x * x * (1 - t) +
            (w.fine ? 0.045 * t * Math.abs(x) * Math.sin(8 * t + 3 * x + wave) : 0),
          tint: (x, t) => {
            // Greenish cream deep in the throat, a faint line along the middle.
            const deep = 1 - smooth(2.4 * t),
              line = w.fine && Math.abs(x) < 0.2 ? 0.96 : 1
            return [
              tone * line * (1 - 0.14 * deep),
              tone * line * (1 - 0.06 * deep),
              tone * line * (0.97 - 0.42 * deep),
            ]
          },
          kind: Kind.petal,
          access: (t) => 0.5 + 0.5 * smooth(1.6 * t),
          swing: 0.55,
          rows: w.fine ? 6 : w.plain ? 2 : 4,
          across: w.fine ? 4 : 2,
        },
      )
    }
    if (w.fine)
      for (const j of [-1, 0, 1]) {
        const e = throat
          .clone()
          .addScaledVector(way, 0.036 * size)
          .addScaledVector(u, 0.004 * j)
          .addScaledVector(v, 0.007)
        w.stem([throat, e], 0.0009, 0.0007, [0.75, 0.74, 0.6], 0.9, 0.55)
        w.stem(
          [e, e.clone().addScaledVector(way, 0.008).addScaledVector(v, 0.002)],
          0.0016,
          0.0012,
          [0.46, 0.36, 0.42],
          0.9,
          0.55,
        )
      }
  }
}

// A short leafy shoot with leaves as broad as a palm, 22 cm: the skin of a round bush whose leaves
// lie over each other like shields. Plate L of the report's volume on gardens, by Ploquin's slab.
export function shieldShoot(w: Weave) {
  const dark: Rgb = [0.036, 0.058, 0.026],
    fresh: Rgb = [0.16, 0.21, 0.095]
  w.part(1)
  const path = shoot(w, V(0, 0, 0), V(w.jit(0.2), 1, w.jit(0.2)), 0.18, 5, 0.09, 0)
  w.stem(path, 0.0036, 0.002, [0.2, 0.19, 0.1], 0.45, 0.3)
  for (let i = 0; i < 8; i++) {
    if (w.part(2, i) >= 1) continue
    const t = 0.25 + (0.75 * i) / 7,
      a = i * 2.39996 + w.jit(0.4)
    const { p } = along(path, t)
    const reach = 0.075 - 0.045 * t
    const at = p.clone().add(bearing(a, 0.55 + 0.5 * t).multiplyScalar(reach))
    if (w.coarse === 1) w.stem([p, at], 0.0017, 0.0012, [0.25, 0.28, 0.13], 0.6, 0.35)
    const face = bearing(a, 0.75 + 1.3 * t)
      .add(V(w.jit(0.45), w.jit(0.2), w.jit(0.45)))
      .normalize()
    const c = mix(dark, fresh, 0.15 + 0.5 * t + 0.35 * w.rnd())
    w.disc(
      at,
      bearing(a, -0.3).normalize(),
      face,
      (0.047 - 0.017 * t) * (0.8 + 0.4 * w.rnd()),
      c,
      0.25 + 0.75 * smooth(1.3 * t),
      0.4,
      {
        rim: 17,
        lobes: 3,
        cup: -0.16 + w.jit(0.22),
        kind: Kind.palmate,
        cut: 0.035,
      },
    )
  }
}

// A bronze-leaved bedding begonia, 0.3 m: a cushion of upright shoots with glossy copper leaves
// that overlap, and small pale pink flowers here and there. Before Belgium's garden hall (A46130S).
export function copperleaf(w: Weave) {
  const dark: Rgb = [0.046, 0.026, 0.014],
    fresh: Rgb = [0.165, 0.075, 0.04],
    young: Rgb = [0.26, 0.14, 0.082],
    green: Rgb = [0.085, 0.098, 0.036],
    stalk: Rgb = [0.15, 0.055, 0.035]
  for (let k = 0; k < 6; k++) {
    w.part(1, k)
    const a = 2.39996 * k + w.jit(0.6)
    const out = 0.25 + 0.75 * w.rnd()
    const path = shoot(
      w,
      bearing(a, 0).multiplyScalar(0.02 * out),
      V(0.55 * out * Math.cos(a), 1, 0.55 * out * Math.sin(a)),
      0.18 + 0.08 * w.rnd(),
      4,
      0.15,
      0,
    )
    w.stem(path, 0.0045, 0.0028, stalk, 0.7, 0.3)
    for (let i = 0; i < 9; i++) {
      if (w.part(2, k, i) >= 1) continue
      const t = 0.2 + 0.095 * i,
        b = i * 2.39996 + a
      const { p } = along(path, Math.min(1, t))
      const at = p.clone().add(bearing(b, 0.55).multiplyScalar(0.036 * (1.15 - 0.6 * t)))
      if (w.coarse < 2) w.stem([p, at], 0.0018, 0.0014, stalk, 0.6, 0.3)
      // Shaded leaves keep some green.
      const c = mix(
        mix(mix(dark, green, 0.8 * w.rnd() * (1 - t)), fresh, w.rnd() * (0.35 + 0.65 * t)),
        young,
        0.8 * smooth(3 * t - 2) * w.rnd(),
      )
      w.disc(
        at,
        bearing(b, -0.15).normalize(),
        bearing(b, 1.1 + t)
          .add(V(w.jit(0.5), 0, w.jit(0.5)))
          .normalize(),
        0.031 * (1.1 - 0.4 * t) * (0.85 + 0.3 * w.rnd()),
        c,
        0.3 + 0.7 * t,
        0.3,
        {
          kind: Kind.palmate,
          cup: 0.12,
          cut: 0.03,
        },
      )
    }
    if (k !== w.seed % 6) continue
    const top = path[path.length - 1]
    for (let i = 0; i < 4; i++) {
      w.part(3, k, i)
      const b = i * 1.7 + a
      const at = top.clone().add(V(0.02 * Math.cos(b), 0.022 + w.jit(0.01), 0.02 * Math.sin(b)))
      if (w.coarse < 2) w.stem([top, at], 0.0012, 0.0009, stalk, 0.9, 0.5)
      w.floret(at, bearing(b, 0.8).normalize(), 0.0115 / w.grown ** 0.8, pale(w, 0.2), 1, 0.6, {
        petals: 4,
        wide: 0.95,
        curl: 0.25,
      })
    }
  }
}

// A snapdragon, 0.5 m: a few leafy stems, each with a dense spike that opens from below. Two round
// lips close the mouth of every flower. Flowers are grown white and take the colour of the plant.
// Plate LXXI of the report's volume on gardens, before the wall of Vacherot's garden.
export function snapdragon(w: Weave) {
  const dark: Rgb = [0.055, 0.09, 0.04],
    fresh: Rgb = [0.18, 0.24, 0.1],
    stalk: Rgb = [0.19, 0.24, 0.11]
  for (let k = 0; k < 4; k++) {
    w.part(1, k)
    const a = k * 2.39996 + w.jit(0.4),
      tall = (k ? 0.4 : 0.5) * (0.85 + 0.25 * w.rnd())
    const path = shoot(
      w,
      V(0.02 * Math.cos(a), -0.02, 0.02 * Math.sin(a)),
      V((k ? 0.26 : 0.05) * Math.cos(a), 1, (k ? 0.26 : 0.05) * Math.sin(a)).normalize(),
      tall,
      9,
      0.03,
      -0.02,
    )
    if (w.coarse < 9) w.stem(path, 0.0032, 0.0018, stalk, 0.6, 0.35)
    for (let i = 0; i < 20; i++) {
      if (w.part(2, k, i) >= 1) continue
      const t = 0.05 + (0.52 * i) / 20,
        b = i * 2.39996 + k
      const { p } = along(path, t)
      const long = 0.052 * (0.8 + 0.4 * w.rnd()) * (1.1 - 0.5 * t)
      const out = V(Math.cos(b), 0.5 + w.jit(0.3), Math.sin(b)).normalize()
      w.oval(
        p.clone().addScaledVector(out, 0.3 * long),
        out,
        V(-out.x * 0.6, 1, -out.z * 0.6).normalize(),
        long,
        0.3 * long,
        mix(dark, fresh, w.rnd()),
        0.25 + 0.75 * smooth(1.8 * t),
        0.35,
      )
    }
    const flowers = 20
    for (let i = 0; i < flowers; i++) {
      if (w.part(3, k, i) >= 1) continue
      const s = i / (flowers - 1),
        t = 0.52 + 0.47 * s,
        b = i * 2.39996 + 2 * k
      const { p, d } = along(path, t)
      const out = V(Math.cos(b), 0.12, Math.sin(b)).normalize()
      if (s > 0.8) {
        // Green buds close the tip.
        if (w.coarse < 9)
          w.stem(
            [p, p.clone().addScaledVector(out, 0.008).addScaledVector(d, 0.006)],
            0.0035,
            0.0015,
            [0.4, 0.44, 0.28],
            0.9,
            0.5,
          )
        continue
      }
      const size = 0.0165 * (1.05 - 0.5 * s) * (0.9 + 0.2 * w.rnd())
      const c = 0.9 + 0.1 * w.rnd()
      const mouth = p.clone().addScaledVector(out, 0.017 * (1.1 - 0.4 * s))
      if (w.coarse > 1) {
        w.floret(mouth, out, (1.5 * size) / w.grown, [c, c, 0.95 * c], 0.95, 0.5, { wide: 1.2 })
        continue
      }
      const side = V(-out.z, 0, out.x)
      for (const [x, y, k2] of [
        [-0.42, 0.62, 1],
        [0.42, 0.62, 1],
        [-0.62, -0.42, 0.95],
        [0.62, -0.42, 0.95],
        [0, -0.72, 1],
      ]) {
        const way = side.clone().multiplyScalar(x).addScaledVector(d, y).normalize()
        w.petal(mouth, way, out, 1.25 * size * k2, 1.25 * size, [c, c, 0.95 * c], 0.95, 0.5, 0.45)
      }
      // The yellowish palate between the lips.
      w.disc(
        mouth.clone().addScaledVector(out, 0.004),
        side,
        out,
        0.32 * size,
        [c, 0.93 * c, 0.6 * c],
        0.9,
        0.5,
        { cup: -0.5, kind: Kind.petal },
      )
    }
  }
}

// Marguerites in June: a tuft of narrow toothed leaves at the ground, then bare wiry stalks half a
// metre tall, whose flat white flowers all look up at one height. A45409S, round the bird cages.
export function marguerite(w: Weave) {
  const dark: Rgb = [0.05, 0.075, 0.035],
    fresh: Rgb = [0.16, 0.205, 0.095]
  for (let i = 0; i < 34; i++) {
    if (w.part(1, i) >= 1) continue
    const a = i * 2.39996,
      r = 0.02 + 0.05 * w.rnd(),
      long = 0.075 * (0.7 + 0.6 * w.rnd())
    const out = bearing(a, 0.5 + 1.6 * w.rnd()).normalize()
    w.oval(
      V(r * Math.cos(a), 0.01 + 0.05 * w.rnd(), r * Math.sin(a)),
      out,
      V(-out.x * 0.6, 1, -out.z * 0.6).normalize(),
      long,
      0.17 * long,
      mix(dark, fresh, w.rnd()),
      0.3 + 0.4 * w.rnd(),
      0.2,
    )
  }
  const stalks = 13
  for (let k = 0; k < stalks; k++) {
    w.part(2, k)
    const a = k * 2.39996 + w.jit(0.4),
      r = 0.03 + 0.1 * Math.sqrt(k / stalks)
    const foot = V(0.03 * Math.cos(a), 0, 0.03 * Math.sin(a))
    const tall = 0.42 + 0.09 * w.rnd()
    const path = shoot(w, foot, V(r * Math.cos(a), tall, r * Math.sin(a)).normalize(), tall, 7, 0.06, 0)
    if (w.coarse < 9) w.stem(path, 0.0019, 0.0012, [0.13, 0.17, 0.075], 0.55, 0.5)
    // Small leaves clasp the lower half of a stalk.
    for (let i = 0; i < 7; i++) {
      if (w.part(3, k, i) >= 1) continue
      const t = 0.08 + 0.09 * i,
        b = i * 2.39996 + k
      const { p } = along(path, t)
      const long = 0.042 * (1.2 - t) * (0.8 + 0.4 * w.rnd())
      w.oval(
        p,
        bearing(b, 0.8).normalize(),
        bearing(b, 1.4).normalize(),
        long,
        0.2 * long,
        mix(dark, fresh, w.rnd()),
        0.3 + 0.6 * t,
        0.3,
      )
    }
    if (w.coarse > 9 && k % 2) continue
    w.part(4, k)
    const top = path[path.length - 1],
      face = V(w.jit(0.45), 1, w.jit(0.45)).normalize()
    const size = 0.022 + 0.004 * w.rnd(),
      white = 0.9 + 0.1 * w.rnd(),
      c: Rgb = [white, white, 0.97 * white]
    if (w.coarse > 1) {
      w.floret(top, face, size / w.grown ** 0.5, c, 1, 0.7)
      continue
    }
    w.floret(top, face, size, c, 1, 0.7, {
      petals: w.fine ? 17 : 9,
      wide: w.fine ? 0.3 : 0.62,
      curl: 0.05,
    })
    w.disc(
      top.clone().addScaledVector(face, 0.003),
      V(face.y, -face.x, 0).normalize(),
      face,
      0.0055,
      [0.62, 0.42, 0.06],
      1,
      0.7,
      { cup: -0.3 },
    )
  }
}
