import { leaf, sheet } from './calendula.ts'
import { shield } from './potPlants.ts'
import { along, Kind, mix, shoot, smooth, V, type Rgb, type Weave } from './weave.ts'

// One bough of a rhododendron in full flower, a rounded head 0.8 m wide and 0.75 m high.
// Nurserymen's hybrids of 1925 carry long leathery leaves in whorls, which hang a little below
// the domed truss that ends the shoot. Twelve to sixteen open bells make a truss as wide as a
// hand. Petals are grown white and take the colour of the plant. A45406S.
const old: Rgb = [0.04, 0.066, 0.03]
const fresh: Rgb = [0.13, 0.175, 0.07]
const wood: Rgb = [0.13, 0.11, 0.07]

export function rhododendron(w: Weave, share = 0.88) {
  const heads = 25
  for (let k = 0; k < heads; k++) {
    w.part(1, k)
    const t = (k + 0.5) / heads
    const a = k * 2.39996 + w.jit(0.3)
    // The heads lie on a dome: the first in the middle, the last hang at the side.
    const lean = 1.62 * Math.sqrt(t) + w.jit(0.12)
    const reach = 0.39 + 0.05 * w.jit(1)
    const top = V(
      Math.cos(a) * Math.sin(lean) * reach,
      0.3 + 0.38 * Math.cos(lean) + 0.05 * w.jit(1),
      Math.sin(a) * Math.sin(lean) * reach,
    )
    const foot = V(0.07 * Math.cos(a), 0.04, 0.07 * Math.sin(a))
    const middle = foot
      .clone()
      .lerp(top, 0.55)
      .add(V(-0.05 * Math.cos(a), 0.05, -0.05 * Math.sin(a)))
    if (w.coarse < 9) w.stem([foot, middle, top], 0.006, 0.0035, wood, 0.25, 0.1)
    const axis = top
      .clone()
      .sub(middle)
      .normalize()
      .add(V(0, 0.55, 0))
      .normalize()
    const u = V(axis.y, -axis.x, 0.013).normalize(),
      v = V(0, 0, 0).crossVectors(axis, u)
    const flowers = w.rnd() < share
    const deep = 0.3 + 0.7 * smooth(1.5 * top.y - 0.2)
    // Two whorls: this year's under the flowers and last year's a hand lower.
    for (let i = 0; i < 17; i++) {
      if (w.part(2, k, i) >= 1) continue
      const low = i > 9
      const b = i * 2.39996 + k
      const out = u.clone().multiplyScalar(Math.cos(b)).addScaledVector(v, Math.sin(b))
      const at = top.clone().addScaledVector(axis, low ? -0.1 - 0.05 * w.rnd() : -0.012 - 0.02 * w.rnd())
      const way = out
        .clone()
        .addScaledVector(axis, (low ? -0.05 : flowers ? 0.05 : 0.5) + w.jit(0.3))
        .add(V(0, -0.16, 0))
        .normalize()
      const face = axis
        .clone()
        .addScaledVector(way, -axis.dot(way))
        .add(V(w.jit(0.25), 0.3, w.jit(0.25)))
        .normalize()
      const long = (low ? 0.125 : 0.115) * (0.75 + 0.5 * w.rnd())
      leaf(
        w,
        at.addScaledVector(way, 0.012),
        way,
        face,
        long,
        0.34 * long,
        0.56,
        mix(old, fresh, low ? 0.35 * w.rnd() : 0.15 + 0.75 * w.rnd()),
        deep * (low ? 0.4 : 0.8),
      )
    }
    if (!flowers) continue
    const open = 11 + Math.floor(5 * w.rnd())
    for (let i = 0; i < open; i++) {
      if (w.part(3, k, i) >= 1) continue
      const e = i * 2.39996,
        r = Math.sqrt((i + 0.4) / open)
      const tip = 1.42 * r
      const dir = axis
        .clone()
        .multiplyScalar(Math.cos(tip))
        .addScaledVector(u, Math.sin(tip) * Math.cos(e))
        .addScaledVector(v, Math.sin(tip) * Math.sin(e))
        .add(V(w.jit(0.2), w.jit(0.2), w.jit(0.2)))
        .normalize()
      const heart = top
        .clone()
        .addScaledVector(axis, 0.02)
        .addScaledVector(dir, 0.036 + 0.016 * w.rnd())
      const side = V(dir.y, -dir.x, 0.02).normalize()
      const c = 0.78 + 0.22 * w.rnd() - 0.12 * r
      const inside: Rgb = [0.86 * c, 0.8 * c, 0.84 * c]
      if (w.coarse === 1 && !w.plain)
        w.stem(
          [top.clone().addScaledVector(axis, 0.01), heart],
          0.0013,
          0.0022,
          [0.24, 0.26, 0.12],
          0.5,
          0.4,
        )
      w.disc(
        heart,
        side,
        dir,
        0.0325 * (0.86 + 0.24 * w.rnd()),
        inside,
        deep * (1 - 0.4 * r * r),
        0.35,
        {
          rim: 15,
          lobes: 5,
          cup: 0.5,
          cut: 0.3,
          kind: Kind.petal,
          margin: [c, c, c],
        },
      )
    }
  }
}

// A nasturtium in flower, rooted at the lip of a jar: four stems that come over it and hang
// towards +z, half a metre long and a little further out the lower they are, as the jar swells.
// The leaves are small and close, the flowers open and as wide as a plum. A45406S.
export function flowerTrail(w: Weave) {
  w.limp = true
  w.supple = true
  const dark: Rgb = [0.062, 0.088, 0.045],
    fresh: Rgb = [0.2, 0.25, 0.115],
    stalk: Rgb = [0.21, 0.25, 0.1]
  for (let k = 0; k < 4; k++) {
    w.part(1, k)
    const x = (k - 1.5) * 0.045 + w.jit(0.03),
      long = (k === 1 ? 0.52 : 0.42) * (0.82 + 0.3 * w.rnd()),
      sway = w.jit(0.09),
      phase = 6.3 * w.rnd()
    const n = w.coarse > 9 ? 4 : 9
    const path = Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n
      const down = long * Math.max(0, t - 0.1) * 1.11
      return V(
        x + sway * t + 0.018 * Math.sin(5 * t + phase),
        0.045 * Math.sin(Math.min(1, t / 0.12) * 1.6) - down,
        0.012 + 0.055 * smooth(t / 0.2) + 0.33 * down,
      )
    })
    if (w.coarse < 9) w.stem(path, 0.0024, 0.0013, stalk, 0.6, 0.35)
    const leaves = 40
    for (let i = 0; i < leaves; i++) {
      if (w.part(2, k, i) >= 1) continue
      const t = (i + w.rnd()) / leaves
      const { p } = along(path, t)
      // They stand off to both sides and to the light.
      const out = V(
        (i % 2 ? 1 : -1) * (0.25 + 0.75 * w.rnd()),
        0.25 + w.jit(0.5),
        0.35 + 0.65 * w.rnd(),
      ).normalize()
      const reach = (0.022 + 0.05 * w.rnd()) * (1 - 0.35 * t)
      const at = p.clone().addScaledVector(out, reach)
      if (w.coarse < 3)
        w.stem(
          [
            p,
            p
              .clone()
              .lerp(at, 0.55)
              .add(V(0, 0.004, 0)),
            at,
          ],
          0.0011,
          0.0009,
          stalk,
          0.6,
          0.5,
        )
      const face = V(out.x * 0.5 + w.jit(0.5), 0.35 + 0.8 * w.rnd(), 0.8).normalize()
      const size = (0.0095 + 0.0105 * w.rnd()) * (1.1 - 0.4 * t * t)
      shield(
        w,
        at,
        V(w.jit(0.6), -1, w.jit(0.4)),
        face,
        size,
        mix(dark, fresh, w.rnd()),
        0.35 + 0.65 * smooth(reach / 0.06),
      )
    }
    for (let i = 0; i < 2; i++) {
      // From far away one flower stands for all.
      const last = w.coarse > 9
      if (last ? w.part(3, k, i) < 0 || k !== 1 || i : w.part(3, k, i) >= 1 || w.rnd() < 0.3) continue
      const { p } = along(path, 0.12 + 0.85 * w.rnd())
      const at = p.clone().add(V(w.jit(0.05), 0.012, 0.055 + 0.025 * w.rnd()))
      if (w.coarse < 3) w.stem([p, at], 0.0012, 0.0012, stalk, 0.8, 0.5)
      const c = 0.86 + 0.14 * w.rnd()
      w.floret(
        at,
        V(w.jit(0.8), 0.25 + w.jit(0.5), 1).normalize(),
        (0.021 + 0.005 * w.rnd()) * (last ? 1.7 / w.grown : 1),
        [c, 0.97 * c, 0.9 * c],
        0.95,
        0.5,
        { wide: 1, curl: 0.3 },
      )
    }
  }
}

// Grass in the joint between two slabs: a strip 30 cm long and a hand's half wide along x, in
// tufts of uneven height, worn thin here and there. A45406S and plate LVI.
export function jointGrass(w: Weave) {
  const tufts = Array.from({ length: 7 }, (_, i) => ({
    x: (i + 0.5) / 7 - 0.5 + w.jit(0.06),
    z: w.jit(0.022),
    tall: 0.55 + 0.75 * w.rnd(),
  }))
  for (let i = 0; i < 96; i++) {
    if (w.part(1, i) >= 1) continue
    const tuft = tufts[i % 7]
    const a = 6.3 * w.rnd(),
      r = 0.026 * Math.sqrt(w.rnd())
    const at = V(0.3 * tuft.x + 1.2 * r * Math.cos(a), -0.008, tuft.z + 0.8 * r * Math.sin(a))
    const out = V(0.75 * Math.cos(a) + w.jit(0.4), 1, 0.6 * Math.sin(a) + w.jit(0.4)).normalize()
    const long = (0.024 + 0.024 * w.rnd()) * tuft.tall + 0.008
    const c =
      w.rnd() < 0.07
        ? mix([0.3, 0.28, 0.13], [0.4, 0.36, 0.2], w.rnd())
        : mix([0.13, 0.175, 0.06], [0.33, 0.39, 0.15], w.rnd())
    sheet(
      w,
      at,
      out,
      V(Math.sin(a), 0.1, -Math.cos(a)).normalize(),
      long,
      (0.0032 + 0.0016 * w.rnd()) * Math.min(9, w.coarse),
      {
        outline: (t) => 0.5 * (1 - 0.88 * t * t),
        turn: (t) => 0.5 * t,
        tint: (_, t) => mix(mix(c, [0.07, 0.09, 0.035], 0.4), c, smooth(1.6 * t)),
        kind: Kind.stem,
        access: (t) => 0.35 + 0.65 * t,
        swing: 0.15,
        rows: w.coarse > 1 || w.plain ? 1 : 3,
        across: 1,
      },
    )
  }
}

// Water iris out of flower: a fan of narrow swords, 0.75 m, upright in the middle and bent over
// outside. Plate LVI shows two clumps in the ring.
export function waterSwords(w: Weave) {
  for (let i = 0; i < 13; i++) {
    if (w.part(1, i) >= 1) continue
    const a = i * 2.39996 + w.jit(0.4),
      s = i / 12
    const long = (0.78 - 0.3 * s) * (0.85 + 0.3 * w.rnd()),
      lean = 0.05 + 0.34 * s + 0.08 * w.rnd()
    const out = V(lean * Math.cos(a), 1, lean * Math.sin(a)).normalize()
    const c = mix([0.07, 0.115, 0.06], [0.19, 0.265, 0.13], 0.25 + 0.6 * w.rnd()),
      tired = w.rnd() < 0.3,
      bend = 0.15 + 1.1 * s * w.rnd()
    sheet(
      w,
      V(0.055 * s * Math.cos(a), -0.03, 0.055 * s * Math.sin(a)),
      out,
      V(Math.cos(a + 0.5 * w.jit(1)), 0, Math.sin(a)).normalize(),
      long,
      (0.017 + 0.006 * w.rnd()) * Math.min(9, w.coarse),
      {
        outline: (t) => 0.5 * Math.min(1, 0.75 + t) * Math.sqrt(Math.max(0.002, 1 - t ** 2.6)),
        turn: (t) => -bend * t * t,
        hollow: (u) => 0.08 * (1 - Math.abs(u)),
        tint: (_, t) => (tired && t > 0.88 ? mix(c, [0.36, 0.27, 0.13], smooth(9 * (t - 0.88))) : c),
        kind: Kind.stem,
        access: (t) => 0.3 + 0.7 * t,
        swing: 0.3,
        rows: w.fine ? 10 : w.coarse > 1 ? 3 : w.plain ? 4 : 6,
        across: w.coarse > 1 ? 1 : 2,
      },
    )
  }
}

// The plant of the ring: round grey-green leaves on tall stalks, and small yellow heads in
// clusters that lean far out. Its name is not known. A45406S.
export function roundleaf(w: Weave) {
  const pale: Rgb = [0.128, 0.165, 0.145],
    deep: Rgb = [0.05, 0.074, 0.055],
    stalk: Rgb = [0.25, 0.26, 0.15]
  for (let i = 0; i < 34; i++) {
    if (w.part(1, i) >= 1) continue
    const a = i * 2.39996 + w.jit(0.4)
    // A few stand high. Most lean out over the water and are smaller.
    const tall = i % 3 ? 0.08 + 0.3 * w.rnd() : 0.38 + 0.24 * w.rnd()
    const lean = tall > 0.38 ? 0.3 * w.rnd() : 0.3 + 0.85 * w.rnd()
    const path = shoot(
      w,
      V(0.05 * Math.cos(a), -0.02, 0.05 * Math.sin(a)),
      V(Math.cos(a) * lean, 1, Math.sin(a) * lean),
      tall * (1 + 0.45 * lean),
      6,
      0.09,
      0.05,
    )
    if (w.coarse < 9) w.stem(path, 0.0036, 0.0026, stalk, 0.5, 0.25)
    const top = path[path.length - 1]
    const out = V(Math.cos(a), 0, Math.sin(a))
    const face = V(Math.cos(a) * 0.55 + w.jit(0.45), 0.85, Math.sin(a) * 0.55 + w.jit(0.45)).normalize()
    w.disc(
      top,
      out.clone().addScaledVector(face, -out.dot(face)).normalize(),
      face,
      0.019 + 0.064 * tall + 0.013 * w.rnd(),
      mix(deep, pale, 0.25 + 0.75 * w.rnd()),
      0.35 + 0.65 * smooth(tall * 1.8),
      0.35,
      { rim: 15, lobes: 4, cup: -0.34 + w.jit(0.44), kind: Kind.palmate, cut: 0.08 },
    )
  }
  for (let i = 0; i < 6; i++) {
    w.part(2, i)
    const a = i * 2.39996 + 1 + w.jit(0.6)
    const path = shoot(
      w,
      V(0, 0, 0),
      V(Math.cos(a) * 0.95, 0.75, Math.sin(a) * 0.95),
      0.4 + 0.25 * w.rnd(),
      7,
      0.1,
      0.055,
    )
    w.stem(path, 0.0026, 0.0016, stalk, 0.6, 0.35)
    const top = path[path.length - 1]
    for (let k = 0; k < 7; k++) {
      if (w.part(3, i, k) >= 1) continue
      const at = top.clone().add(V(w.jit(0.011), w.jit(0.009), w.jit(0.011)))
      const dir = V(w.jit(0.8), 1, w.jit(0.8)).normalize()
      const c = 0.75 + 0.25 * w.rnd()
      w.disc(
        at,
        V(dir.y, -dir.x, 0.02).normalize(),
        dir,
        0.011,
        [0.66 * c, 0.55 * c, 0.22 * c],
        0.9,
        0.4,
        { rim: 9, cup: 0.7, kind: Kind.petal, whole: true },
      )
    }
  }
}
