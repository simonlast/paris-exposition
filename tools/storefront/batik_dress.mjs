// The lattice dress at Batik français (plate CNAM, batik.jpg) as real cloth, in the frame
// of the figure: x to her left, y up, z forward, floor between her feet. A straight
// chemise, let out below the hip in soft pleats, under a long open waistcoat of the
// same cloth whose corded edges hang straight.
import { capsule, egg } from './figure.mjs'
import { V } from './cloth.mjs'
import { fall, sampled, solid, stuffs, tangles } from './drape.mjs'
import { at, clamp, count, cut, ease, finish, mix, table, tau } from './tailor.mjs'

const hem = 0.235
// Scooped at the front, higher behind.
const neck = (a) =>
  1.385 -
  0.075 * Math.max(0, Math.cos(a)) ** 1.6 +
  0.02 * Math.abs(Math.sin(a)) +
  0.03 * Math.max(0, -Math.cos(a))

export function latticeDress({ stages = 2, seed = 1, log } = {}) {
  const low = [-0.5, 0.15, -0.45],
    high = [0.5, 1.52, 0.45]
  const trunk = (x, y, z) => {
    const p = V(x, y, z)
    return Math.min(
      // Her bust and the slope of her shoulders, as `chest` in batik.mjs.
      egg(V(0, 1.31, 0), V(0.168, 0.133, 0.103))(p),
      capsule(V(-0.1, 1.355, -0.012), V(0.1, 1.355, -0.012), 0.041)(p),
      egg(V(0, 1.03, -0.002), V(0.155, 0.2, 0.11))(p),
      egg(V(0, 0.82, -0.005), V(0.172, 0.18, 0.122))(p),
      // Her thighs keep the skirt from closing under the hip.
      capsule(V(-0.085, 0.75, 0), V(-0.075, 0.35, 0), 0.082, 0.055)(p),
      capsule(V(0.085, 0.75, 0.01), V(0.08, 0.35, 0.015), 0.082, 0.055)(p),
    )
  }
  const body = sampled(trunk, low, high, 0.012)
  const times = [
    { seconds: 1.6, sub: 16 },
    { seconds: 0.8, sub: 22 },
  ].slice(0, stages)

  // The neckline lies on her skin all the way round.
  const collar = Array.from({ length: 121 }, (_, i) => {
    const a = (tau * i) / 120 - Math.PI
    let r = 0.2
    while (r > 0.068 && trunk(...at(r, a, neck(a), 0.7)) > 0.004) r -= 0.001
    return r
  })
  const lies = (u) => {
    const i = Math.min(119, Math.floor(u * 120))
    return mix(collar[i], collar[i + 1], u * 120 - i)
  }

  // ---- Dress. The straight body of it runs to the hip and the pleats open below.
  const tube = (u, v) => {
    const a = tau * u - Math.PI
    const r = mix(lies(u), 0.184, Math.min(1, v * 6) ** 0.6) + 0.03 * v
    return at(r, a, mix(neck(a), hem, v), 0.7 + 0.02 * v)
  }
  const hip = 0.52
  const chemise = cut(tube, [28, 56], (v) => 1.02 + 0.5 * ease((v - hip) / (1 - hip)), log)
  const pleats = 9
  const gown = finish(
    fall(
      {
        stuff: stuffs.silk,
        panels: [
          {
            nx: count(chemise.across, 0.026),
            ny: count(chemise.long, 0.034),
            cut: (u, v) => table(chemise.flat, v, u),
            start: (u, v) => {
              const a = tau * u - Math.PI,
                p = table(chemise.net, v, u)
              const deep =
                0.036 *
                ease((v - hip) / (1 - hip)) *
                (1 + Math.cos(pleats * a + 0.5 * Math.sin(2 * a + seed)))
              return [p[0] + deep * Math.sin(a), p[1], p[2] + deep * Math.cos(a)]
            },
          },
        ],
        seams: [
          [
            [0, 'left'],
            [0, 'right'],
          ],
        ],
      },
      {
        solids: [solid(body)],
        hold: (_k, u, v) => (v === 0 ? tube(u, 0) : null),
        stages: times,
        seed: 21 + seed,
        log,
      },
    ),
    16000,
    // It lies a little deeper where the waistcoat covers it.
    (P) => {
      for (let i = 0; i < P.length; i += 3) {
        const a = Math.abs(Math.atan2(P[i], P[i + 2])),
          l = Math.hypot(P[i], P[i + 2])
        const deep = 0.02 * clamp((a - 0.62) / 0.16) * clamp((1.36 - P[i + 1]) * 9)
        P[i] *= 1 - deep / l
        P[i + 2] *= 1 - deep / l
      }
    },
  )

  // ---- Waistcoat, over the dress as it fell: its girth at each height and direction.
  const [turns, levels] = [48, 40]
  const girth = Array.from({ length: levels + 1 }, () => new Float64Array(turns))
  const spot = (x, y, z) => [
    ((Math.atan2(x, z) / tau + 1) % 1) * turns,
    clamp((y - hem) / (1.42 - hem)) * levels,
  ]
  const { P } = gown.fine
  for (let i = 0; i < P.length; i += 3) {
    const [a, h] = spot(P[i], P[i + 1], P[i + 2]).map(Math.round)
    girth[h][a % turns] = Math.max(girth[h][a % turns], Math.hypot(P[i], P[i + 2]))
  }
  const round = (x, y, z) => {
    const [a, h] = spot(x, y, z)
    const [i, j] = [Math.floor(a) % turns, Math.min(levels - 1, Math.floor(h))]
    const row = (k) => mix(girth[k][i], girth[k][(i + 1) % turns], a - Math.floor(a))
    return mix(row(j), row(j + 1), h - j)
  }
  const dressed = sampled(
    (x, y, z) =>
      Math.min(
        trunk(x, y, z) - 0.008,
        Math.max(0.6 * (Math.hypot(x, z) - round(x, y, z) - 0.004), y - 1.36, hem - y),
      ),
    low,
    high,
    0.012,
  )
  const gap = (v) => 0.78 - 0.12 * v
  const open = (u, v) => {
    const a = gap(v) + (tau - 2 * gap(v)) * u
    const r = 0.126 + 0.07 * Math.min(1, v * 6) ** 0.6 + 0.045 * v
    const top = 1.422 - 0.012 * Math.abs(Math.sin(a))
    return at(r, a, mix(top, hem + 0.012, v), 0.64 + 0.13 * v)
  }
  const long = cut(open, [28, 48], (v) => 1.02 + 0.32 * ease((v - 0.35) / 0.65), log)
  const vest = finish(
    fall(
      {
        stuff: stuffs.silk,
        panels: [
          {
            nx: count(long.across, 0.028),
            ny: count(long.long, 0.034),
            cut: (u, v) => table(long.flat, v, u),
            start: (u, v) => {
              const a = gap(v) + (tau - 2 * gap(v)) * u,
                p = table(long.net, v, u)
              const deep =
                0.012 +
                0.03 *
                  ease((v - 0.3) / 0.7) *
                  Math.sin(Math.PI * u) ** 0.3 *
                  (1 + Math.cos(8 * a + 1 + seed))
              return [p[0] + deep * Math.sin(a), p[1], p[2] + deep * Math.cos(a)]
            },
          },
        ],
      },
      {
        solids: [solid(dressed)],
        // Pinned at the shoulders, and the cord keeps both edges straight.
        hold: (_k, u, v) => (v === 0 ? open(u, 0) : null),
        stages: times,
        seed: 41 + seed,
        log,
      },
    ),
    16000,
  )
  if (log) console.log(tangles(gown.fine).length, tangles(vest.fine).length, 'points caught')
  return { gown, vest }
}
