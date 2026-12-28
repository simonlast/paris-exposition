import * as T from 'three'
import { leaf, sheet } from './calendula.ts'
import { along, Kind, mix, shoot, smooth, V, type Mark, type Rgb, type Weave } from './weave.ts'

// The big pot at the right of A45514, whose scan shows single flowers and
// leaves: ruffled petunias 9 cm across with a dark throat, furled dark buds,
// soft oval leaves, and nasturtium leaves of 4 to 8 cm trailing over the lip.
// Veins, sepals and withered trumpets follow modern photographs of the species.
const stalk: Rgb = [0.15, 0.2, 0.075]
const bearing = (a: number, rise: number) => V(Math.cos(a), rise, Math.sin(a))

type Fan = {
  rings: number
  rim: number
  // Distance from the heart and height, as shares of the radius.
  form: (a: number, t: number) => readonly [reach: number, height: number]
  tint: (a: number, t: number) => Rgb
  mark: (a: number, t: number) => Mark
  kind: number
  access: (t: number) => number
  swing: number
}
// A round sheet drawn ring by ring from its heart, for trumpets and shields.
export function fan(w: Weave, at: T.Vector3, ahead: T.Vector3, face: T.Vector3, radius: number, f: Fan) {
  const x = ahead.clone().addScaledVector(face, -face.dot(ahead)).normalize(),
    y = V(0, 0, 0).crossVectors(x, face)
  const point = (a: number, t: number) => {
    const [reach, height] = f.form(a, t)
    return at
      .clone()
      .addScaledVector(x, Math.cos(a) * reach * radius)
      .addScaledVector(y, Math.sin(a) * reach * radius)
      .addScaledVector(face, height * radius)
  }
  const first = w.position.length / 3
  const e = 0.04
  for (let i = 0; i <= f.rings; i++)
    for (let j = 0; j <= f.rim; j++) {
      const t = i / f.rings,
        a = (2 * Math.PI * j) / f.rim
      const out = point(a, Math.min(1, t + e)).sub(point(a, Math.max(0, t - e))),
        round = point(a + e, Math.max(t, e)).sub(point(a - e, Math.max(t, e)))
      const n = V(0, 0, 0).crossVectors(out, round).normalize()
      if (n.dot(face) < 0) n.negate()
      w.vertex(point(a, t), n, f.tint(a, t), f.access(t), f.swing, f.kind, f.mark(a, t))
      if (!i || !j) continue
      const v = first + i * (f.rim + 1) + j
      // At the heart the inner ring is a single point.
      if (i > 1) w.index.push(v - f.rim - 2, v - f.rim - 1, v)
      w.index.push(v - f.rim - 2, v, v - 1)
    }
}

// A trumpet of five joined lobes. Its edge is ruffled and falls back a little,
// each lobe has a rib, and the throat is dark with dark veins running out.
function trumpet(
  w: Weave,
  neck: T.Vector3,
  face: T.Vector3,
  size: number,
  light: number,
  access: number,
) {
  const side = V(face.y, -face.x, 0.013).normalize()
  const tube = 0.62 * size
  const mouth = neck.clone().addScaledVector(face, tube)
  if (w.coarse > 9)
    return w.disc(mouth, side, face, size / w.grown ** 0.7, [light, 0.97 * light, light], access, 0.6, {
      cup: 0.35,
      cut: 0.2,
      kind: Kind.petal,
    })
  const p = Array.from({ length: 5 }, () => 6.3 * w.rnd())
  // Young flowers are still half shut. Old ones go limp, and their lobes fold
  // back one by one.
  const age = w.rnd()
  const open = age < 0.3 ? 0.5 + 1.4 * age : 1,
    limp = smooth(2 * age - 0.5)
  const ruffle = 0.055 + 0.06 * w.rnd() + 0.05 * limp,
    fall = 0.06 + 0.12 * w.rnd() + 0.22 * limp,
    lean = w.jit(0.2)
  const folds = Array.from({ length: 5 }, () => (w.rnd() - 0.4) * (0.22 + 0.4 * limp))
  const uneven = Array.from({ length: 5 }, () => 0.94 + 0.12 * w.rnd())
  fan(w, mouth, side, face, size, {
    rings: w.fine ? 6 : w.plain || w.coarse > 1 ? 2 : 3,
    rim: w.fine ? 60 : w.plain ? 15 : w.coarse > 1 ? 7 : 25,
    form: (a, t) => {
      const lobe = Math.abs(Math.cos(2.5 * a)),
        which = Math.floor((((a / (2 * Math.PI)) * 5 + 0.5) % 5) + 5) % 5,
        own = uneven[which]
      const edge = t * t * t
      const reach =
        (0.075 + 0.925 * t ** 1.55) *
        (1 -
          edge * (0.27 * (1 - lobe) ** 1.7 + (1 - own) * lobe) +
          0.014 * edge * Math.sin(13 * a + p[0]))
      const deep = -0.55 * (1 - smooth(2.3 * t))
      const wave =
        ruffle *
        t ** 1.9 *
        (Math.sin(4 * a + p[1]) + 0.8 * Math.sin(7 * a + p[2]) + 0.45 * Math.sin(11 * a + p[3]))
      // The very edge is frilled.
      const frill = w.fine
        ? 0.035 * t ** 7 * (Math.sin(19 * a + p[4]) + 0.7 * Math.sin(26 * a + p[1]))
        : 0
      const back = folds[which] * edge * smooth(1.6 * lobe)
      return [
        reach * (1 - (1 - open) * t) * (1 - 0.5 * Math.abs(back)),
        deep +
          (0.16 + 0.75 * (1 - open)) * t -
          fall * open * edge -
          back +
          wave +
          frill +
          lean * t * Math.cos(a) -
          0.07 * lobe ** 6 * t * (1.4 - t),
      ]
    },
    tint: (a, t) => {
      const lobe = Math.abs(Math.cos(2.5 * a))
      const throat = 1 - smooth(2.6 * t - 0.25 - 0.5 * lobe ** 6 * (1 - t))
      const c = light * (1 - 0.1 * lobe ** 10 * (1 - t))
      return [c * (1 - 0.72 * throat), c * (1 - 0.86 * throat), c * (1 - 0.62 * throat)]
    },
    mark: (a, t) => [0.5 - Math.abs((((5 * a) / Math.PI + 40) % 2) - 1), 2 * t - 1],
    kind: Kind.petal,
    access: (t) => access * (0.3 + 0.7 * smooth(1.8 * t)),
    swing: 0.6,
  })
  sepals(w, neck, face, 0.02)
}
function sepals(w: Weave, neck: T.Vector3, face: T.Vector3, long: number) {
  if (w.plain || w.coarse > 1) return
  const u = V(face.y, -face.x, 0.013).normalize(),
    v = V(0, 0, 0).crossVectors(face, u)
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * Math.PI) / 5
    const out = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a))
    sheet(w, neck.clone().addScaledVector(out, 0.002), out, face, long * (0.9 + 0.2 * w.rnd()), 0.0055, {
      outline: (t) => 0.5 * Math.sin(Math.PI * (0.12 + 0.8 * t)),
      turn: (t) => 0.35 + 1.3 * smooth(3 * t) - 0.75 * t,
      hollow: (s) => 0.2 * s * s,
      tint: (_, t) => mix([0.1, 0.14, 0.05], [0.16, 0.21, 0.08], t),
      kind: Kind.stem,
      access: () => 0.75,
      swing: 0.6,
      rows: w.fine ? 3 : 2,
      across: 1,
    })
  }
}
// A furled bud, or a withered trumpet hanging like a wet rag.
function furled(w: Weave, neck: T.Vector3, face: T.Vector3, long: number, dead: boolean) {
  if (w.coarse > 1) return
  const side = V(face.y, -face.x, 0.013).normalize()
  const turn = 2 + 2 * w.rnd(),
    phase = 6.3 * w.rnd()
  const tone: Rgb = dead ? [0.24, 0.14, 0.2] : [0.23, 0.14, 0.26]
  fan(w, neck, side, face, long, {
    rings: w.fine ? 6 : w.plain ? 2 : 4,
    rim: w.fine ? 25 : w.plain ? 7 : 15,
    // Five folds wound round the axis.
    form: (a, t) => {
      const body = dead
        ? 0.05 + 0.1 * Math.sin(2.7 * t) + 0.02 * Math.sin(9 * t + phase)
        : 0.06 + 0.12 * t * (1.75 - 1.5 * t)
      return [
        body *
          (1 + 0.17 * smooth(3 * t) * Math.cos(5 * a + turn * t + phase)) *
          (t > 0.99 && !dead ? 0.3 : 1),
        t,
      ]
    },
    tint: (a, t) => {
      const k = 0.95 + 0.08 * Math.cos(5 * a + turn * t + phase)
      return mix([0.24, 0.24, 0.15], [tone[0] * k, tone[1] * k, tone[2] * k], smooth(2.2 * t))
    },
    mark: (a) => [Math.cos(5 * a), 0],
    kind: Kind.stem,
    access: () => 0.85,
    swing: 0.6,
  })
  sepals(w, neck, face, 0.018)
}

// 45 cm high and lax.
// `bloom` is the share of flowers that are out.
export function petunia(w: Weave, bloom = 1) {
  w.limp = true
  const dark: Rgb = [0.05, 0.078, 0.028],
    fresh: Rgb = [0.155, 0.205, 0.075]
  const open: { at: T.Vector3; size: number }[] = []
  const shoots = Array.from({ length: 11 }, (_, k) => {
    w.part(1, k)
    const a = k * 2.39996 + w.jit(0.4),
      out = k ? 0.35 + 0.75 * w.rnd() : 0.1
    const long = (k ? 0.24 + 0.16 * w.rnd() : 0.35) * (1.1 - 0.15 * out)
    const path = shoot(w, bearing(a, 0).multiplyScalar(0.03), bearing(a, 1 / out), long, 7, 0.17, 0.05)
    w.stem(path, 0.0034, 0.0018, stalk, 0.6, 0.4)
    return { path, a }
  })
  for (const [k, { path, a }] of shoots.entries()) {
    for (let i = 0; i < 6; i++) {
      w.part(3, k, i)
      if (i > 1 && w.rnd() < 0.55) continue
      if (bloom < 1 && w.rnd() > bloom) continue
      const { p, d } = along(path, 1 - 0.12 * i)
      const b = a + w.jit(1.8),
        face = bearing(b, -0.15 + 1.1 * w.rnd()).normalize()
      const size = 0.029 + 0.019 * w.rnd()
      // Turn a flower that would cut through its neighbour, or leave it out.
      let clear = false
      for (let go = 0; go < 9 && !clear; go++) {
        if (go) face.copy(bearing(b + w.jit(1.5), -0.3 + 1.6 * w.rnd()).normalize())
        const mouth = p
          .clone()
          .addScaledVector(d, 0.018)
          .addScaledVector(face, 0.022 + 0.7 * size)
        clear = open.every((o) => o.at.distanceTo(mouth) > 0.82 * (o.size + size))
        if (clear) open.push({ at: mouth, size })
      }
      if (!clear) continue
      const state = i ? w.rnd() : 0.5 * w.rnd() + 0.35
      const bent = p.clone().addScaledVector(d, 0.018).addScaledVector(face, 0.022)
      if (w.coarse === 1)
        w.stem(
          [p, p.clone().addScaledVector(d, 0.013).addScaledVector(face, 0.008), bent],
          0.0013,
          0.0014,
          stalk,
          0.8,
          0.5,
        )
      if (state < 0.13)
        furled(w, bent, bearing(b, -1.6 + 0.7 * w.rnd()).normalize(), 0.028 + 0.012 * w.rnd(), true)
      else if (state > 0.8)
        furled(w, bent, face.addScaledVector(d, 0.6).normalize(), 0.035 + 0.022 * w.rnd(), false)
      else trumpet(w, bent, face, size, 0.84 + 0.16 * w.rnd(), 1)
    }
  }
  for (const [k, { path }] of shoots.entries()) {
    for (let i = 0; i < 17; i++) {
      if (w.part(2, k, i) >= 1) continue
      const t = 0.06 + (0.92 * i) / 17,
        b = i * 2.39996 + k
      const { p } = along(path, t)
      const size = (0.055 + 0.025 * w.rnd()) * (1.15 - 0.5 * t)
      const way = bearing(b, 0.35 + w.jit(0.55)).normalize()
      const face = V(-way.x * way.y, 1 - way.y * way.y, -way.z * way.y).normalize()
      const middle = p.clone().addScaledVector(way, 0.6 * size)
      if (open.some((o) => o.at.distanceTo(middle) < 0.85 * o.size)) continue
      leaf(
        w,
        p,
        way,
        face,
        size,
        0.52 * size,
        0.46,
        mix(dark, fresh, w.rnd() * 0.7 + 0.3 * t),
        0.25 + 0.75 * smooth(t + 1.4 * Math.hypot(p.x, p.z) - 0.1),
      )
    }
  }
}

// A nasturtium's shield: the stalk joins near the middle, about nine pale veins
// run to a shallowly waved edge, and the blade dips to its heart.
export function shield(
  w: Weave,
  at: T.Vector3,
  ahead: T.Vector3,
  face: T.Vector3,
  size: number,
  c: Rgb,
  access: number,
) {
  if (w.coarse > 1)
    return w.disc(at, V(face.y, -face.x, 0.01).normalize(), face, size, c, access, 0.5, {
      rim: 12,
      cup: 0.02,
      cut: 0.05,
      whole: true,
      kind: Kind.palmate,
    })
  const p = Array.from({ length: 4 }, () => 6.3 * w.rnd())
  const cup = 0.12 + w.jit(0.4),
    bend = w.jit(0.6),
    wave = 0.05 + 0.13 * w.rnd()
  const old = w.rnd() < 0.045
  fan(w, at, ahead, face, size, {
    rings: w.fine ? 4 : w.plain ? 1 : 2,
    rim: w.fine ? 40 : w.plain ? 13 : 20,
    form: (a, t) => {
      const round =
        1 +
        0.2 * Math.cos(a) +
        0.07 * Math.sin(2 * a + p[0]) +
        0.01 * t * Math.cos(9 * a) +
        0.03 * Math.sin(5 * a + p[1])
      return [
        t * round,
        0.13 * smooth(2.5 * t) +
          cup * t * t +
          bend * t * t * Math.cos(2 * a + p[2]) +
          wave * t * t * (Math.sin(3 * a + p[3]) + 0.4 * Math.sin(5 * a + p[1])) -
          0.018 * Math.cos(9 * a) * t,
      ]
    },
    tint: (a, t) => {
      const heart = 1 - smooth(12 * t),
        k = 0.92 + 0.12 * t + 0.06 * Math.sin(3 * a + p[1])
      const green: Rgb = [c[0] * k, c[1] * k, c[2] * k]
      const aged = old
        ? mix(
            green,
            [0.3, 0.28, 0.1],
            0.8 * smooth(2.4 * t - 1.6 + 1.1 * Math.sin(a + p[0]) + 0.5 * Math.sin(5 * a + p[2]) * t),
          )
        : green
      return mix(aged, [0.3, 0.36, 0.17], 0.4 * heart)
    },
    mark: (a, t) => [t * Math.sin(a), t * Math.cos(a)],
    kind: Kind.palmate,
    access: () => access,
    swing: 0.5,
  })
}
// Nasturtium out of flower, rooted at the lip of a pot and hanging towards +z:
// whole round leaves on wiry stalks along a few lax stems.
export function potTrail(w: Weave) {
  w.limp = true
  w.supple = true
  const dark: Rgb = [0.062, 0.088, 0.05],
    fresh: Rgb = [0.185, 0.225, 0.13]
  for (let k = 0; k < 5; k++) {
    w.part(1, k)
    const a = Math.PI / 2 + (k - 2) * 0.33 + w.jit(0.2)
    const long = 0.16 + 0.22 * w.rnd()
    const path = shoot(
      w,
      bearing(a, 0).multiplyScalar(0.01),
      bearing(a + w.jit(0.5), 0.75),
      long,
      9,
      0.42,
      0.24,
    )
    w.stem(path, 0.0023, 0.0013, [0.2, 0.24, 0.1], 0.8, 0.3)
    for (let i = 0; i < 8; i++) {
      if (w.part(2, k, i) >= 1) continue
      const t = 0.04 + (0.96 * (i + w.rnd())) / 8,
        b = a + (i % 2 ? 1 : -1) * (0.4 + 0.9 * w.rnd())
      const { p } = along(path, t)
      const reach = 0.045 + 0.075 * w.rnd()
      const stalkPath = shoot(w, p, bearing(b, 0.9 + w.jit(0.6)), reach, 5, 0.34, -0.05)
      if (w.coarse < 3) w.stem(stalkPath, 0.0018, 0.0014, [0.2, 0.235, 0.1], 0.8, 0.5)
      const face = bearing(b + w.jit(1.5), -0.1 + 1.9 * w.rnd()).normalize()
      const size = (0.013 + 0.024 * w.rnd()) * (1.12 - 0.5 * t * t)
      shield(
        w,
        stalkPath[stalkPath.length - 1],
        V(w.jit(0.6), -1, w.jit(0.6)),
        face,
        size,
        mix(dark, fresh, w.rnd()),
        0.45 + 0.55 * smooth(t + 0.4),
      )
    }
    // A runner ends in its youngest leaf.
    w.part(3, k)
    const end = along(path, 0.99)
    if (w.coarse < 9)
      shield(
        w,
        path[path.length - 1],
        end.d,
        end.d
          .clone()
          .add(V(w.jit(0.5), 0.8, w.jit(0.5)))
          .normalize(),
        0.009 + 0.005 * w.rnd(),
        fresh,
        1,
      )
  }
}
// Nasturtium climbing a frame: the stem runs up +y and the big shields stand off it
// towards +z on long stalks, one over the next like slates. A few small flowers, in the
// colour of the plant, hide among them. About 0.6 m tall. A47177, A47960S.
export function capucine(w: Weave) {
  // A47055S shows them from near: darker than the lawn before them.
  const dark: Rgb = [0.034, 0.058, 0.03],
    fresh: Rgb = [0.088, 0.115, 0.06]
  for (let k = 0; k < 3; k++) {
    w.part(1, k)
    const path = shoot(
      w,
      V((k - 1) * 0.11 + w.jit(0.06), 0, 0.01),
      V(w.jit(0.4), 1, 0.05),
      0.6,
      6,
      0.3,
      0.02,
    )
    for (const p of path) p.z = 0.01 + 0.2 * Math.abs(p.z)
    if (w.coarse < 9) w.stem(path, 0.0032, 0.0018, [0.2, 0.24, 0.1], 0.35, 0.1)
    for (let i = 0; i < 12; i++) {
      if (w.part(2, k, i) >= 1) continue
      const { p } = along(path, (i + 0.8 * w.rnd()) / 12)
      const out = 0.03 + 0.12 * w.rnd()
      const at = p.clone().add(V(w.jit(0.24), 0.02 + w.jit(0.07), out))
      const access = 0.2 + 0.8 * smooth((out - 0.03) / 0.08)
      const stem = [
        p,
        p
          .clone()
          .lerp(at, 0.55)
          .add(V(0, -0.012, 0.012)),
        at,
      ]
      if (w.coarse < 3) w.stem(stem, 0.0017, 0.0013, [0.22, 0.26, 0.11], access * 0.8, 0.4)
      // The blade looks out and up to the light.
      const face = V(w.jit(1), 0.3 + 0.75 * w.rnd(), 1).normalize()
      const size = 0.026 + 0.028 * w.rnd()
      shield(w, at, V(w.jit(0.6), -1, w.jit(0.3)), face, size, mix(dark, fresh, w.rnd() ** 1.4), access)
    }
    for (let i = 0; i < 2; i++) {
      if (w.part(3, k, i) >= 1 || w.rnd() < 0.62) continue
      const { p } = along(path, 0.15 + 0.8 * w.rnd())
      const at = p.clone().add(V(w.jit(0.24), w.jit(0.06), 0.13 + 0.05 * w.rnd()))
      if (w.coarse < 3) w.stem([p, at], 0.0014, 0.0011, [0.24, 0.27, 0.12], 0.7, 0.4)
      const c = 0.75 + 0.25 * w.rnd()
      w.floret(
        at,
        V(w.jit(0.9), 0.2 + w.jit(0.6), 1).normalize(),
        0.015 + 0.006 * w.rnd(),
        [c, c, c],
        0.9,
        0.5,
        { wide: 0.95, curl: 0.7 },
      )
    }
  }
}
