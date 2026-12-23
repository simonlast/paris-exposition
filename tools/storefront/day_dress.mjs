// A sleeveless day dress of 1925 on a figure: straight bodice, low waist, gathered
// skirt. Cut flat and let down over the body (drape.mjs).
//   const dress = dayDress((x, y, z) => figure(V(x, y, z)), { waist: 0.965, hem: 0.42 })
// The body is a distance in metres in the figure's own frame: floor between the feet,
// facing +z. Comes back as points and normals (3 numbers each, in that frame), faces
// (into flat), flat (for each corner of the mesh its point `id`, its panel and its
// place `at` in the pattern, across and down in metres), light (0 to 1 per point:
// how open a fold is), and the waist and neck as rings of point ids.
// Panels: 0 and 1 bodice in front, above and below the arm; 2 and 3 the same behind;
// 4 skirt in front, 5 behind.
import { fall, ground, openness, sampled, skin, solid, stuffs, tangles } from './drape.mjs'

const mix = (a, b, t) => a + (b - a) * t
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))

export function dayDress(
  body,
  {
    waist = 0.965,
    hem = 0.42,
    bust = 0.92, // round the chest and round the low waist, as cut
    hips = 0.94,
    skirt = 1.8, // width of the skirt cloth
    shoulder = [0.068, 0.128],
    neck = [0.085, 0.022], // depth in front and behind
    blouse = 0.03, // spare length that falls over the waist
    stuff = stuffs.crepe,
    stages = 2,
    seed = 1,
    log = false,
  } = {},
) {
  const top = 1.445,
    slope = 0.028,
    arm = 1.225
  const near = sampled(body, [-0.5, 0.25, -0.35], [0.5, 1.6, 0.35], 0.01)
  // Cloth lies a little off the skin, so that nothing shows through at the shoulders.
  const flesh = solid((x, y, z) => near(x, y, z) - 0.004)
  const n = 44
  const upper = (back) => (u, v) => {
    const x0 = (2 * u - 1) * shoulder[1],
      a = Math.abs(x0)
    // The neck is a round scoop between the shoulders.
    const y0 =
      a < shoulder[0]
        ? top - neck[back] * Math.sqrt(1 - (a / shoulder[0]) ** 2)
        : top - (slope * (a - shoulder[0])) / (shoulder[1] - shoulder[0])
    const w = mix(shoulder[1], bust / 4, clamp(v) ** 2.6)
    return [(2 * u - 1) * w, mix(y0, arm, v)]
  }
  const long = arm - waist + blouse
  const lower = (u, v) => [((2 * u - 1) * mix(bust, hips, v)) / 4, arm - v * long]
  // Before it falls it stands clear round the body.
  const out = [0, 0, 0]
  const clear = (p) => {
    for (let i = 0; i < 40; i++) {
      const d = near(...p) - 0.004
      if (d > 0.006) break
      flesh(...p, out)
      for (const q of [0, 2]) p[q] += out[q] * (0.008 - d) * (Math.hypot(out[0], out[2]) > 0.3 ? 1 : 0)
      p[1] += Math.max(0, out[1]) * (0.008 - d)
    }
    return p
  }
  const round = (u, s, rx, rz, y) => {
    const a = Math.PI * (1 - u)
    return [rx * Math.cos(a), y, -0.005 + s * rz * Math.sin(a)]
  }
  // The bodice starts between the arms and is brought forward or back until it is clear,
  // never sideways, or it would start wound round a shoulder.
  const afore = (p, s) => {
    for (let i = 0; i < 80 && near(...p) < 0.009; i++) p[2] += s * 0.003
    return p
  }
  const bodice = (s) => (u, v) => {
    const [x, y] = upper(s < 0 ? 1 : 0)(u, v)
    const t = ease(v * 1.4)
    const p = round(u, s, 0.142, 0.125, y)
    return afore([mix(Math.sign(x) * Math.min(Math.abs(x), 0.142), p[0], t), y + 0.012, mix(-0.018 + s * 0.006, p[2], t)], s) // prettier-ignore
  }
  const below = (s) => (u, v) => afore(round(u, s, mix(0.142, 0.178, v), mix(0.125, 0.138, v), arm + 0.012 - v * (long - blouse)), s) // prettier-ignore
  const flare = (s) => (u, v) => {
    // Each side seam starts in the hollow of a fold, alike in front and behind, or the
    // two would start inside each other.
    const warp = u + 0.035 * Math.sin(2 * Math.PI * u + s + seed) * Math.sin(Math.PI * u)
    const wave = -0.022 * Math.sin(Math.min(1, v * 6) * 1.57) * Math.cos(2 * Math.PI * 7 * warp)
    return clear(round(u, s, mix(0.18, 0.235, v) + wave, mix(0.14, 0.2, v) + wave, waist + 0.012 - v * (waist - hem))) // prettier-ignore
  }
  const panel = (ny, cut, start) => ({ nx: n, ny, cut: (u, v) => { const [x, y] = cut(u, v); return [x, -y] }, start }) // prettier-ignore
  const even = (l) => 2 * Math.max(2, Math.round(l / 0.036))
  const down = 0.97 * (waist - hem)
  const cloth = (u, v) => [((2 * u - 1) * skirt) / 4, waist - v * down]
  const [a, b] = [0.5 - (0.5 * shoulder[0]) / shoulder[1], 0.5 + (0.5 * shoulder[0]) / shoulder[1]]
  const state = fall(
    {
      stuff,
      panels: [
        panel(even(0.2), upper(0), bodice(1)),
        panel(even(long), lower, below(1)),
        panel(even(0.2), upper(1), bodice(-1)),
        panel(even(long), lower, below(-1)),
        panel(even(down), cloth, flare(1)),
        panel(even(down), cloth, flare(-1)),
      ],
      seams: [
        [[0, 'bottom'], [1, 'top']],
        [[2, 'bottom'], [3, 'top']],
        [[1, 'bottom'], [4, 'top']],
        [[3, 'bottom'], [5, 'top']],
        [[0, 'top', 0, a], [2, 'top', 0, a]],
        [[0, 'top', b, 1], [2, 'top', b, 1]],
        ...['left', 'right'].flatMap((s) => [[[1, s], [3, s]], [[4, s], [5, s]]]),
      ],
    }, // prettier-ignore
    {
      solids: [flesh, ground(0)],
      crowd: (k, _u, v) => (k > 3 ? mix(0.75, 1, clamp(v * 4)) : 0.75),
      stages: [
        { seconds: 1.8, sub: 16 },
        { seconds: 0.9, sub: 20 },
        { seconds: 0.5, sub: 26 },
      ].slice(0, stages),
      seed: 1925 + seed,
      log,
    },
  )
  const { P, N, faces, flat } = skin(state, [2, 3, 5])
  const caught = tangles({ P, faces, flat })
  if (log) console.log(`${caught.length} points caught`)
  const line = (k, j) =>
    Array.from({ length: state.grids[k].nx + 1 }, (_, i) => state.grids[k].ids[state.grids[k].at(i, j)])
  return {
    P,
    N,
    faces,
    flat,
    caught,
    light: openness({ P, N, faces, flat }),
    waist: [...line(4, 0), ...line(5, 0).reverse().slice(1)],
    hem: [...line(4, state.grids[4].ny), ...line(5, state.grids[5].ny).reverse().slice(1)],
    grids: state.grids.map((g) => [g.nx, g.ny]),
  }
}
