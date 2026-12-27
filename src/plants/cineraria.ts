import * as T from 'three'
import { sheet } from './calendula.ts'
import { fan } from './potPlants.ts'
import { along, Kind, mix, shoot, smooth, V, type Rgb, type Weave } from './weave.ts'

// Florist's cineraria, Pericallis x hybrida, 40 cm high: the pot plant of a
// Paris May. A close dome of small daisies over broad, soft, heart-shaped
// leaves. Plates 137 and 138 of La Construction moderne, 31 May 1925, show the
// habit, the leaves and the pale and dark flowers. The dark eye, the teeth of
// the leaves and their veins follow modern photographs of the species.
const stalk: Rgb = [0.17, 0.21, 0.1]
const dark: Rgb = [0.036, 0.068, 0.024],
  fresh: Rgb = [0.135, 0.2, 0.066]
const eye: Rgb = [0.1, 0.06, 0.09],
  dust: Rgb = [0.4, 0.31, 0.16]
const bearing = (a: number, rise: number) => V(Math.cos(a), rise, Math.sin(a))

function heartLeaf(
  w: Weave,
  foot: T.Vector3,
  a: number,
  reach: number,
  rise: number,
  size: number,
  c: Rgb,
  access: number,
) {
  const out = bearing(a, 0)
  const heart = foot
    .clone()
    .addScaledVector(out, reach)
    .setY(foot.y + rise)
  if (w.coarse < 3) {
    const bend = foot.clone().lerp(heart, 0.5)
    bend.y += 0.18 * reach
    w.stem([foot, bend, heart], 0.0032, 0.002, stalk, 0.5 * access, 0.3)
  }
  // The blade looks out and up, and its tip hangs.
  const face = bearing(a, 1.1 + 1.3 * w.rnd())
    .add(V(w.jit(0.45), 0, w.jit(0.45)))
    .normalize()
  const ahead = out.clone().add(V(w.jit(0.4), 0, w.jit(0.4)))
  if (w.plain || w.coarse > 1) {
    w.disc(
      heart,
      ahead.addScaledVector(face, -face.dot(ahead)).normalize(),
      face,
      0.96 * size,
      c,
      access,
      0.4,
      { cup: -0.12, kind: Kind.palmate, cut: 0.12 },
    )
    return
  }
  const p = 6.3 * w.rnd(),
    q = 6.3 * w.rnd(),
    droop = 0.12 + 0.26 * w.rnd(),
    old = w.rnd() < 0.04
  fan(w, heart, ahead, face, size, {
    rings: w.fine ? 5 : 3,
    rim: w.fine ? 54 : 18,
    form: (b, t) => {
      const back = Math.abs(Math.atan2(Math.sin(b), Math.cos(b))) / Math.PI
      // Widest before the middle, drawn out to a blunt tip, two round lobes behind.
      const line =
        0.93 + 0.17 * Math.cos(b) ** 3 + 0.05 * Math.cos(5 * b) - 0.72 * smooth((back - 0.87) / 0.13)
      const teeth = w.fine ? 0.05 * Math.sin(27 * b) * t ** 5 : 0
      const vein = Math.abs(Math.sin(2.5 * b))
      const wave = 0.075 * t * t * (Math.sin(3 * b + p) + 0.7 * Math.sin(7 * b + q))
      return [t * (line + teeth), 0.1 * t * vein + wave - droop * t * t * (0.6 + 0.4 * Math.cos(b))]
    },
    tint: (b, t) => {
      const k = 0.92 + 0.13 * t + 0.05 * Math.sin(5 * b + p)
      const green: Rgb = [c[0] * k, c[1] * k, c[2] * k]
      return old ? mix(green, [0.29, 0.26, 0.09], smooth(1.8 * t - 0.6 + 0.3 * Math.sin(b + q))) : green
    },
    mark: (b, t) => [t * Math.sin(b), t * Math.cos(b)],
    kind: Kind.palmate,
    access: () => access,
    swing: 0.4,
  })
}

function daisy(w: Weave, at: T.Vector3, face: T.Vector3, size: number, access: number) {
  const light = 0.88 + 0.12 * w.rnd()
  const pale: Rgb = [light, light, light]
  const side = V(face.y, -face.x, 0.013).normalize(),
    other = V(0, 0, 0).crossVectors(face, side)
  if (w.coarse > 1 || w.plain) {
    w.floret(
      at,
      face,
      size / (w.coarse > 1 && w.coarse < 9 ? w.grown ** 0.5 : 1),
      pale,
      access,
      0.6,
      w.plain ? { petals: 9, wide: 0.62, curl: 0.08 } : { curl: 0.1 },
    )
    if (w.coarse < 3)
      w.disc(at.clone().addScaledVector(face, 0.0025), side, face, 0.0044, eye, access, 0.6, {
        rim: 5,
        kind: Kind.stem,
        whole: true,
        cup: -0.2,
      })
    return
  }
  const n = 10 + Math.floor(4 * w.rnd()),
    open = w.rnd() < 0.16 ? 0.7 + 0.4 * w.rnd() : 0,
    phase = 6.3 * w.rnd()
  for (let i = 0; i < n; i++) {
    const a = phase + ((i + w.jit(0.16)) * 2 * Math.PI) / n
    const out = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(other, Math.sin(a))
    const lift = 0.12 + w.jit(0.13) + open,
      k = 0.94 + 0.06 * w.rnd()
    sheet(
      w,
      at
        .clone()
        .addScaledVector(out, 0.0035)
        .addScaledVector(face, 0.0004 * (i % 2)),
      out,
      face,
      size * (0.8 + w.jit(0.06)),
      0.45 * size,
      {
        outline: (t) => 0.5 * Math.sin(Math.PI * (0.14 + 0.68 * t)) ** 0.8,
        turn: (t) => lift - 0.45 * t * t,
        hollow: (u) => 0.12 * u * u,
        teeth: (u) => -0.12 * u * u,
        tint: (_, t) => {
          const c = light * k * (0.93 + 0.07 * t)
          return [c, c, c]
        },
        kind: Kind.petal,
        access: (t) => access * (0.7 + 0.3 * smooth(2 * t)),
        swing: 0.6,
        rows: w.fine ? 4 : 2,
        across: 2,
      },
    )
  }
  // The eye: a low dark button with a ring of open pollen.
  fan(w, at, side, face, 0.0048, {
    rings: w.fine ? 4 : 2,
    rim: w.fine ? 14 : 8,
    form: (a, t) => [t * (1 + 0.06 * Math.sin(7 * a)), 0.55 * (1 - t * t) + 0.12],
    tint: (a, t) =>
      mix(eye, dust, w.fine && t > 0.6 && t < 0.9 && Math.sin(7 * a + phase) > 0.2 ? 0.7 : 0),
    mark: () => [0, 0],
    kind: Kind.stem,
    access: () => access,
    swing: 0.6,
  })
}

// `heads` is the share of flowers that are out.
export function cineraria(w: Weave, heads = 1) {
  for (let k = 0; k < 26; k++) {
    if (w.part(1, k) >= 1) continue
    const t = k / 26,
      a = k * 2.39996 + w.jit(0.4)
    // The oldest leaves lie on the soil, the youngest stand under the flowers.
    const size = (0.07 - 0.026 * t) * (0.82 + 0.36 * w.rnd())
    heartLeaf(
      w,
      V(0, 0.01 + 0.19 * t, 0),
      a,
      (0.15 - 0.055 * t) * (0.8 + 0.4 * w.rnd()),
      0.045 + 0.06 * w.rnd(),
      size,
      mix(dark, fresh, 0.25 + 0.75 * w.rnd()),
      0.35 + 0.5 * t,
    )
  }
  for (let k = 0; k < (heads < 0.5 ? 5 : 9); k++) {
    w.part(2, k)
    const a = k * 2.39996 + w.jit(0.3),
      far = 0.135 * Math.sqrt((k + 0.25) / 9)
    const tall = (heads < 0.5 ? 0.25 : 0.315) - 2.2 * far * far + w.jit(0.018)
    const path = shoot(
      w,
      V(0, 0.05, 0),
      bearing(a, 0.72 / Math.max(0.03, far) / 3),
      tall - 0.05,
      5,
      0.05,
      0,
    )
    w.stem(path, 0.0036, 0.0018, stalk, 0.6, 0.4)
    const top = path[path.length - 1]
    for (let i = 0; i < 9; i++) {
      if (w.part(3, k, i) >= 1) continue
      const b = i * 2.39996 + k,
        r = 0.056 * Math.sqrt((i + 0.1) / 9)
      const at = top.clone().add(bearing(b, 0).multiplyScalar(r))
      at.y += 0.045 - 5 * r * r + w.jit(0.008)
      const from = along(path, 0.72 + 0.22 * w.rnd()).p
      if (w.coarse < 2) w.stem([from, at], 0.0013, 0.001, stalk, 0.6, 0.6)
      const face = V(at.x * 4.2 + w.jit(0.3), 1, at.z * 4.2 + w.jit(0.3)).normalize()
      if (w.rnd() > 0.74 * heads) {
        // A bud, round and green.
        if (w.coarse < 2)
          w.disc(
            at,
            V(face.y, -face.x, 0.013).normalize(),
            face,
            0.0062,
            [0.15, 0.17, 0.085],
            0.8,
            0.6,
            { rim: 5, kind: Kind.stem, whole: true, cup: -0.8 },
          )
        continue
      }
      daisy(w, at, face, 0.0205 + 0.006 * w.rnd(), 0.75 + 0.25 * (1 - i / 9))
    }
  }
}
