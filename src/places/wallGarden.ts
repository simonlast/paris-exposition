import { along, mix, shoot, smooth, V, type Rgb, type Weave } from '../plants/weave.ts'
import { leaf, sheet } from '../plants/calendula.ts'
import { fiveLeaf } from '../plants/wallPlants.ts'

// The plants before the garden wall of the Greek house, as A45553 shows them in June.
const bearing = (a: number, rise: number) => V(Math.cos(a), rise, Math.sin(a))

// A few leaves of Virginia creeper at one place on a stem that runs up through the origin, 2 cm
// off a wall at its back. The stem itself is traced from the plate and drawn with the house.
export function vineTuft(w: Weave) {
  const dark: Rgb = [0.027, 0.043, 0.022],
    fresh: Rgb = [0.074, 0.098, 0.043],
    red: Rgb = [0.17, 0.1, 0.06]
  for (let i = 0; i < 4; i++) {
    if (w.part(1, i) >= 1) continue
    const hand = i % 2 ? 1 : -1
    const small = 0.62 + 0.42 * w.rnd()
    const foot = V(0, (i - 1.5) * 0.026 + w.jit(0.008), 0)
    const far = 0.018 + 0.058 * w.rnd()
    const hub = foot.clone().add(V(hand * far, 0.012 + 0.034 * w.rnd(), 0.004 + 0.05 * w.rnd()))
    const access = 0.3 + 0.7 * smooth((hub.z + 0.4 * far) / 0.05)
    if (w.coarse === 1)
      w.stem(
        [
          foot,
          foot
            .clone()
            .lerp(hub, 0.5)
            .add(V(0, 0.008, 0.003)),
          hub,
        ],
        0.0012,
        0.0009,
        red,
        access * 0.8,
        0.3,
      )
    fiveLeaf(w, hub, hand, small, mix(dark, fresh, 0.8 * w.rnd() ** 1.9), access)
  }
}

// The end of a clematis shoot, 0.2 m, with leaves in threes and, on `bloom` of them, mauve
// flowers of four broad petals round a pale tuft. It looks towards +z.
export function clematis(w: Weave, bloom = 1) {
  w.limp = true
  const dark: Rgb = [0.034, 0.056, 0.032],
    fresh: Rgb = [0.13, 0.175, 0.085],
    stalk: Rgb = [0.16, 0.12, 0.075]
  w.part(1)
  const path = shoot(w, V(0, -0.02, 0), V(w.jit(0.5), 1, 0.22), 0.2, 7, 0.3, 0.09)
  w.stem(path, 0.0015, 0.0009, stalk, 0.7, 0.3)
  const n = bloom ? 6 : 9
  for (let i = 0; i < n; i++) {
    if (w.part(2, i) >= 1) continue
    const { p } = along(path, (i + 0.5) / n)
    const hand = i % 2 ? 1 : -1
    const hub = p
      .clone()
      .add(V(hand * (0.02 + 0.035 * w.rnd()), 0.012 * w.rnd(), 0.004 + 0.035 * w.rnd()))
    const access = 0.3 + 0.7 * smooth(hub.z / 0.06)
    if (w.coarse === 1) w.stem([p, hub], 0.0008, 0.0007, stalk, access, 0.3)
    const face = V(0.4 * hand + w.jit(0.5), 0.5 + 0.5 * w.rnd(), 1).normalize()
    const down = V(0.7 * hand + w.jit(0.5), -0.75, 0.3)
    down.addScaledVector(face, -down.dot(face)).normalize()
    const side = V(0, 0, 0).crossVectors(down, face)
    const tone = mix(dark, fresh, w.rnd() ** 1.8)
    for (const turn of w.coarse > 9 ? [0] : [0, -1.25, 1.25]) {
      const a = turn + w.jit(0.2)
      const way = down.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a))
      const l = (0.034 + 0.018 * w.rnd()) * (turn ? 0.85 : 1)
      leaf(
        w,
        hub.clone().addScaledVector(way, 0.007),
        way,
        face.clone().addScaledVector(side, w.jit(0.3)).normalize(),
        l,
        0.52 * l,
        0.38,
        tone,
        access,
      )
    }
  }
  for (let i = 0; i < 3 * bloom; i++) {
    if (w.part(3, i) >= 1) continue
    const { p } = along(path, 0.35 + 0.3 * i + w.jit(0.08))
    const at = p.clone().add(V(w.jit(0.05), 0.005 + w.jit(0.03), 0.05 + 0.03 * w.rnd()))
    const face = V(w.jit(0.75), 0.15 + w.jit(0.6), 1).normalize()
    if (w.coarse === 1) w.stem([p, at], 0.0009, 0.0009, stalk, 0.8, 0.4)
    const c = 0.82 + 0.18 * w.rnd()
    const petals = i === 1 ? 5 : 4,
      radius = 0.022 + 0.007 * w.rnd()
    if (!w.fine) {
      w.floret(at, face, radius, [c, c, c], 0.95, 0.5, {
        petals: petals + 1,
        wide: 1.1,
        curl: 0.12,
        cleft: 0.72,
      })
      continue
    }
    const u = V(face.z, 0, -face.x).normalize(),
      v = V(0, 0, 0).crossVectors(face, u)
    const turn = 6.3 * w.rnd()
    for (let k = 0; k < petals; k++) {
      const a = turn + (6.2832 * k) / petals + w.jit(0.1)
      const out = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a))
      const phase = 6.3 * w.rnd()
      sheet(
        w,
        at.clone().addScaledVector(out, 0.002),
        out,
        face,
        radius * (0.95 + 0.12 * w.rnd()),
        radius * (petals > 4 ? 0.74 : 0.95),
        {
          outline: (t) =>
            0.5 * Math.sin(Math.PI * Math.min(1, 0.1 + 0.9 * t) ** 1.25) ** 0.6 * (t > 0.99 ? 0.12 : 1),
          turn: (t) => 0.3 - 0.9 * t * t,
          hollow: (s, t) => 0.05 * Math.sin(phase + 7 * t + 2 * s) - 0.06 * (1 - s * s),
          // Three darker veins run from the heart to the tip.
          tint: (s, t) => {
            const q = c * (0.93 + 0.12 * Math.abs(s) - 0.05 * t)
            return [q, 0.97 * q, q]
          },
          kind: 3,
          access: (t) => 0.6 + 0.4 * t,
          swing: 0.5,
          rows: 6,
          across: 4,
        },
      )
    }
    for (let k = 0; k < 9; k++) {
      const a = 2.4 * k,
        r = 0.0035 * Math.sqrt(k / 9)
      const from = at
        .clone()
        .addScaledVector(u, r * Math.cos(a))
        .addScaledVector(v, r * Math.sin(a))
      w.stem(
        [
          from,
          from
            .clone()
            .addScaledVector(face, 0.008)
            .addScaledVector(u, r * Math.cos(a))
            .addScaledVector(v, r * Math.sin(a)),
        ],
        0.0007,
        0.0009,
        [0.72, 0.74, 0.42],
        0.95,
        0.5,
      )
    }
  }
}

// Bearded iris some weeks after its flowers: broad grey-green swords, half a metre and more. The
// young ones stand, and the old ones have folded over and lie on what grows below. 0.55 m tall.
export function flagIris(w: Weave) {
  const deep: Rgb = [0.1, 0.135, 0.075],
    pale: Rgb = [0.25, 0.275, 0.175],
    dry: Rgb = [0.42, 0.36, 0.2]
  for (let i = 0; i < 30; i++) {
    if (w.part(1, i) >= 1) continue
    const fan = i % 3,
      age = Math.floor(i / 3) / 9
    // Each fan of ten opens from its own root, the oldest leaves outside.
    const a = fan * 2.1 + (i % 2 ? 1 : -1) * (0.35 + 0.95 * age) + w.jit(0.45)
    const root = bearing(fan * 2.1 + 0.6, 0)
      .multiplyScalar(0.075)
      .add(bearing(a, 0).multiplyScalar(0.03 * age))
      .setY(-0.02)
    const long = (0.46 + 0.34 * w.rnd()) * (1 - 0.18 * (age < 0.2 ? 1 : 0)),
      wide = 0.024 + 0.011 * w.rnd()
    const stands = age < 0.2 || w.rnd() < 0.12
    const lean = stands ? 0.06 + 0.2 * w.rnd() : 0.2 + 0.38 * age + 0.3 * w.rnd()
    const out = bearing(a, 1 / lean).normalize()
    const bend = stands ? 0.2 + 0.7 * w.rnd() : 1.15 + 0.85 * w.rnd(),
      fold = 0.42 + 0.26 * w.rnd(),
      // A few have snapped, the others hang in a bow.
      crease = w.rnd() < 0.25 ? 0.12 : 0.5
    const c = mix(deep, pale, 0.45 + 0.55 * w.rnd()),
      old = w.rnd() < 0.3 ? 0.8 + 0.12 * w.rnd() : 2,
      twist = w.jit(0.5)
    const face = V(-out.x * out.y, out.x * out.x + out.z * out.z, -out.z * out.y)
      .normalize()
      .addScaledVector(bearing(a + 1.571, 0), twist)
      .normalize()
    sheet(w, root, out, face, long, wide * Math.min(9, w.coarse), {
      outline: (t) =>
        0.5 *
        (0.72 + 0.28 * smooth(3 * t)) *
        Math.sqrt(Math.max(0.0004, 1 - Math.max(0, (t - 0.45) / 0.55) ** 2.1)),
      turn: (t) => -bend * smooth((t - fold + crease / 2) / crease) - 0.12 * t,
      hollow: (u, t) => 0.12 * Math.abs(u) * (1 - t),
      tint: (u, t) => {
        const k = 0.9 + 0.1 * Math.abs(u)
        const g = mix(mix(deep, c, smooth(3.2 * t)), dry, smooth(8 * (t - old)))
        return [g[0] * k, g[1] * k, g[2] * k]
      },
      kind: 2,
      access: (t) => (0.25 + 0.75 * smooth(2.4 * t)) * (stands ? 0.9 : 1),
      swing: 0.18,
      rows: w.fine ? 16 : w.coarse > 9 ? 3 : w.coarse > 1 ? 5 : w.plain ? 8 : 11,
      across: w.fine ? 4 : w.coarse > 1 ? 1 : 2,
    })
  }
}

// The spent stalk of the same iris: 0.95 m, with papery sheaths, withered flowers and a pod.
export function flagStalk(w: Weave) {
  w.limp = true
  const green: Rgb = [0.16, 0.2, 0.1],
    paper: Rgb = [0.36, 0.3, 0.2],
    husk: Rgb = [0.16, 0.115, 0.075]
  w.part(1)
  const path = shoot(w, V(0, 0, 0), V(w.jit(0.16), 1, w.jit(0.16)), 0.95, 9, 0.07, 0)
  w.stem(path, 0.0052, 0.0028, green, 0.85, 0.25)
  for (let i = 0; i < 4; i++) {
    if (w.part(2, i) >= 1) continue
    const t = 0.52 + 0.155 * i
    const { p } = along(path, t)
    const a = i * 3.14 + w.jit(0.5)
    const out = bearing(a, 2.4).normalize()
    const end = p.clone().addScaledVector(out, i === 3 ? 0.012 : 0.045)
    w.stem([p, end], 0.0025, 0.0022, green, 0.9, 0.3)
    const pod = w.rnd() < 0.5
    const top = end.clone().addScaledVector(out, 0.028)
    w.stem(
      [end, end.clone().lerp(top, 0.5), top],
      pod ? 0.0075 : 0.0045,
      pod ? 0.005 : 0.003,
      pod ? [0.15, 0.19, 0.085] : husk,
      0.95,
      0.3,
    )
    for (let k = 0; k < 3; k++) {
      const b = a + 2.1 * k + w.jit(0.5)
      const way = bearing(b, k ? 1.6 : -0.9).normalize()
      leaf(
        w,
        (k ? end : top).clone(),
        way,
        bearing(b + 3.14, 0.8).normalize(),
        0.032 + 0.018 * w.rnd(),
        0.013,
        0.45,
        mix(paper, husk, w.rnd()),
        0.95,
      )
    }
  }
}

// A fern in the shade of a wall: seven arching fronds, half a metre, feathered to the tip.
export function fern(w: Weave) {
  const deep: Rgb = [0.05, 0.085, 0.028],
    light: Rgb = [0.23, 0.29, 0.1],
    rib: Rgb = [0.2, 0.2, 0.09]
  for (let k = 0; k < 7; k++) {
    w.part(1, k)
    const a = k * 2.39996 + w.jit(0.3)
    const long = 0.42 + 0.16 * w.rnd()
    const path = shoot(
      w,
      bearing(a, 0).multiplyScalar(0.015),
      bearing(a, 1.7 + 1.3 * w.rnd()),
      long,
      9,
      0.05,
      0.13,
    )
    if (w.coarse < 9) w.stem(path, 0.0017, 0.0008, rib, 0.7, 0.3)
    const tone = mix(deep, light, 0.25 + 0.7 * w.rnd())
    const pairs = 19
    for (let i = 0; i < pairs; i++)
      for (const hand of [-1, 1]) {
        if (w.part(2, k, 2 * i + (hand + 1) / 2) >= 1) continue
        const t = 0.14 + (0.85 * (i + (hand > 0 ? 0.3 : 0))) / pairs
        const { p, d } = along(path, t)
        const side = V(-d.z, 0, d.x).normalize().multiplyScalar(hand)
        const face = V(0, 0, 0).crossVectors(d, side).multiplyScalar(-hand)
        if (face.y < 0) face.negate()
        const l = 0.085 * Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * t) ** 0.95) ** 0.8 + 0.006
        const way = side
          .clone()
          .addScaledVector(d, 0.35 + 0.4 * t)
          .addScaledVector(face, -0.12 + w.jit(0.1))
          .normalize()
        leaf(
          w,
          p,
          way,
          face.addScaledVector(d, w.jit(0.2)).normalize(),
          l,
          0.24 * l + 0.002,
          0.3,
          mix(tone, light, 0.4 * t),
          0.4 + 0.6 * smooth(1.6 * t),
        )
      }
  }
}

// Shoots of an oriental thuja, 18 cm: flat fans of scale leaves that all stand upright, edge
// against edge, dark inside and yellow-green at their tips.
export function thuyaSpray(w: Weave) {
  w.limp = true
  const deep: Rgb = [0.035, 0.055, 0.022],
    green: Rgb = [0.07, 0.105, 0.034],
    tip: Rgb = [0.165, 0.2, 0.05]
  for (let k = 0; k < 5; k++) {
    w.part(1, k)
    const a = k * 2.39996 + w.jit(0.6)
    const foot = bearing(a, 0)
      .multiplyScalar(0.02 + 0.045 * w.rnd())
      .setY(-0.05 + 0.05 * w.rnd())
    const path = shoot(w, foot, bearing(a, 2.6 + 2 * w.rnd()), 0.13 + 0.08 * w.rnd(), 6, 0.1, 0.02)
    if (w.coarse < 2) w.stem(path, 0.0022, 0.001, deep, 0.4, 0.2)
    // The plane of the fan runs outward and up.
    const plane = bearing(a + 1.571 + w.jit(0.7), w.jit(0.4)).normalize()
    const light = 0.5 + 0.5 * w.rnd()
    const twigs = 15
    for (let i = 0; i <= twigs; i++) {
      const t = 0.12 + (0.88 * i) / twigs
      const { p, d } = along(path, t)
      const side = V(0, 0, 0)
        .crossVectors(plane, d)
        .normalize()
        .multiplyScalar(i % 2 ? 1 : -1)
      const long = i === twigs ? 0.034 : 0.07 * (1.12 - 0.75 * t)
      const way =
        i === twigs
          ? d.clone()
          : d
              .clone()
              .addScaledVector(side, 0.62 - 0.2 * t)
              .normalize()
      for (let j = 0; j < 5; j++) {
        if (w.part(2, k, 5 * i + j) >= 1) continue
        // Each twig forks again, in the same plane.
        const from = p.clone().addScaledVector(way, long * 0.19 * j)
        const out = way
          .clone()
          .addScaledVector(side, j === 4 ? 0 : j % 2 ? 0.42 : -0.42)
          .normalize()
        const far = t * 0.55 + 0.12 * j
        const c = mix(mix(deep, green, smooth(1.6 * far)), tip, light * smooth(2.4 * far - 1.15))
        w.oval(
          from,
          out,
          plane.clone().addScaledVector(side, w.jit(0.4)).normalize(),
          0.02 + 0.01 * w.rnd(),
          0.0062,
          c,
          0.12 + 0.88 * smooth(1.2 * far),
          0.3,
        )
      }
    }
  }
}

// The end of a bough of the upright plum yew, 0.3 m: blunt needles of four centimetres all round
// a thick stem, dark above and pale beneath, close as a bottle brush. A47119S.
export function yewShoot(w: Weave) {
  w.limp = true
  const deep: Rgb = [0.026, 0.045, 0.026],
    green: Rgb = [0.062, 0.092, 0.05],
    tip: Rgb = [0.14, 0.18, 0.085]
  w.part(1)
  const path = shoot(w, V(0, -0.02, 0), V(w.jit(0.15), 1, w.jit(0.15)), 0.29, 6, 0.1, -0.02)
  if (w.coarse < 2) w.stem(path, 0.004, 0.002, [0.1, 0.1, 0.05], 0.3, 0.1)
  const needles = 118
  for (let i = 0; i < needles; i++) {
    if (w.part(2, i) >= 1) continue
    const t = (i + 0.5) / needles
    const { p, d } = along(path, t)
    // Denser in whorls, where each year's growth ended.
    const a = i * 2.39996 + w.jit(0.35)
    const young = smooth(4 * t - 2.9)
    const out = bearing(a, 0.35 + 1.5 * young + w.jit(0.3))
      .normalize()
      .addScaledVector(d, 0.25)
      .normalize()
    const long = (0.042 + 0.014 * w.rnd()) * (1 - 0.4 * young) * (0.72 + 0.28 * smooth(6 * t))
    const c = mix(mix(deep, green, w.rnd()), tip, young * (0.45 + 0.4 * w.rnd()) + 0.12 * w.rnd())
    w.oval(
      p,
      out,
      V(0, 1, 0).addScaledVector(out, -out.y).normalize(),
      long,
      0.0056,
      c,
      0.35 + 0.65 * smooth(1.4 * t),
      0.15,
    )
  }
}

// A side twig of a rose, 0.13 m, with a few leaves of five leaflets on thin stalks. Few enough
// that the cane it sits on and the wall behind it show. A47119S.
export function roseTwig(w: Weave) {
  w.limp = true
  const dark: Rgb = [0.04, 0.06, 0.03],
    fresh: Rgb = [0.135, 0.165, 0.078],
    red: Rgb = [0.2, 0.12, 0.07]
  w.part(1)
  const twig = shoot(w, V(0, -0.01, 0), V(w.jit(0.4), 1, w.jit(0.4)), 0.12, 5, 0.35, 0.05)
  if (w.coarse < 3) w.stem(twig, 0.0018, 0.0009, red, 0.7, 0.2)
  for (let i = 0; i < 5; i++) {
    const { p } = along(twig, 0.25 + (0.75 * i) / 4)
    const a = i * 2.39996 + w.jit(0.6)
    const out = bearing(a, 0.35 + w.jit(0.5)).normalize()
    const long = 0.062 * (0.75 + 0.5 * w.rnd())
    const path = shoot(w, p, out, long, 4, 0.12, 0.13)
    if (w.coarse === 1) w.stem(path, 0.0009, 0.0006, fresh, 0.8, 0.3)
    const c = mix(dark, fresh, w.rnd() ** 1.4)
    for (let j = 0; j < 5; j++) {
      if (w.part(2, i, j) >= 1) continue
      const t = j === 4 ? 1 : j < 2 ? 0.42 : 0.74
      const { p: at, d } = along(path, t)
      const hand = j % 2 ? 1 : -1
      const side = V(-d.z, 0, d.x).normalize()
      const way =
        j === 4
          ? d.clone()
          : d
              .clone()
              .multiplyScalar(0.55)
              .addScaledVector(side, hand)
              .add(V(0, -0.1, 0))
              .normalize()
      const face = V(0, 1, 0).addScaledVector(side, w.jit(0.6)).addScaledVector(way, -way.y).normalize()
      const size = (j === 4 ? 0.034 : 0.027) * (0.8 + 0.4 * w.rnd())
      leaf(w, at, way, face, size, 0.6 * size, 0.5, mix(c, fresh, 0.25 * w.rnd()), 0.6 + 0.4 * w.rnd())
    }
  }
}
