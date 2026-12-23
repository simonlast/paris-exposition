import type { Vector3Tuple } from 'three'
import { Finish, type Mass } from '../backdrop/mass.ts'

// The timber footbridge that stood beside the Pont de la Concorde in 1925, on its
// downstream side. The air photographs A-144_0028, A-144_0029 and A-145_0002 of May
// 1925 show it: five spans on groups of piles in line with the stone piers, ten bays
// of struts to a span, a lower edge that hangs in a wave from pier to pier, and a
// pale deck level with the pavement of the bridge. The lean of the struts, the rails
// and the bracing of the piles are too small to read there and are inferred.
//
// Own axes: x along the bridge towards the Place de la Concorde, z upstream, from
// the middle of the Pont de la Concorde. See concorde.ts.
const timber = 0x9b8f7c,
  strut = 0x887d6c,
  dark = 0x6b6254,
  planks = 0xb8b0a0
const axis = -17.2,
  half = 2.65
const piers = [-48, -17, 17, 48]
const ends = [-77.5, ...piers, 77.5]
const water = -9

export const deck = (t: number) => 1.94 - 0.00029 * t * t
// How far the lower edge hangs below the deck: 4.6 m over a pier, 2.1 m between them.
const hang = (t: number) => {
  const i = Math.max(
    1,
    ends.findIndex((e) => e >= t),
  )
  const u = (t - ends[i - 1]) / (ends[i] - ends[i - 1])
  // At the banks the edge comes in level.
  const wave =
    i === 1
      ? Math.max(0, u * 2 - 1)
      : i === ends.length - 1
        ? Math.max(0, 1 - 2 * u)
        : Math.abs(2 * u - 1)
  return 2.1 + 2.5 * (0.5 - 0.5 * Math.cos(Math.PI * wave))
}

export function passerelle(m: Mass) {
  m.at(444.8, 0, 0, -68.296, () => m.at(0, 0, axis, 0, () => build(m)))
}
function build(m: Mass) {
  const beam = (a: Vector3Tuple, b: Vector3Tuple, thick: number, color: number) =>
    m.beam(a, b, thick, color, Finish.stone)
  for (let i = 1; i < ends.length; i++) {
    const [from, to] = [ends[i - 1], ends[i]]
    const n = Math.round((to - from) / 3.15),
      step = (to - from) / n
    for (let k = 0; k < n; k++) {
      const a = from + k * step,
        b = a + step,
        ya = deck(a),
        yb = deck(b)
      // Deck, seen from above and from below.
      m.quad([a, ya, half], [b, yb, half], [b, yb, -half], [a, ya, -half], planks)
      m.quad([a, ya - 0.1, -half], [b, yb - 0.1, -half], [b, yb - 0.1, half], [a, ya - 0.1, half], dark)
      for (const s of [-1, 1]) {
        const z = s * (half - 0.12)
        beam([a, ya - 0.36, z], [b, yb - 0.36, z], 0.36, timber)
        // Lower edge, bent in short lengths.
        for (let j = 0; j < 3; j++) {
          const p = a + (j * step) / 3,
            q = p + step / 3
          beam([p, deck(p) - hang(p), z], [q, deck(q) - hang(q), z], 0.26, timber)
        }
        beam([a, ya - 0.4, z], [a, ya - hang(a), z], 0.17, timber)
        // Struts lean towards the nearer pier.
        const left = k < n / 2
        const [hi, lo] = left ? [b, a] : [a, b]
        beam([hi, deck(hi) - 0.35, z], [lo, deck(lo) - hang(lo), z], 0.13, strut)
        const deep = Math.min(hang(a), hang(b))
        if (deep > 3) beam([a, ya - 0.2 - deep / 2, z], [b, yb - 0.2 - deep / 2, z], 0.12, strut)
        // Railing: posts, a hand rail and two thinner rails.
        const e = s * (half - 0.04)
        beam([a, ya, e], [a, ya + 1.08, e], 0.1, timber)
        beam([a + step / 2, (ya + yb) / 2, e], [a + step / 2, (ya + yb) / 2 + 1.05, e], 0.08, timber)
        beam([a, ya + 1.08, e], [b, yb + 1.08, e], 0.11, planks)
        for (const y of [0.36, 0.72]) beam([a, ya + y, e], [b, yb + y, e], 0.06, timber)
      }
      // Ties from side to side.
      beam([a, ya - 0.3, -half], [a, ya - 0.3, half], 0.2, dark)
      beam([a, ya - hang(a), -half], [a, ya - hang(a), half], 0.15, dark)
      beam([a, ya - 0.4, -half + 0.2], [a, ya - hang(a) + 0.1, half - 0.2], 0.1, dark)
    }
  }
  for (const t of piers) {
    const top = deck(t) - hang(t) - 0.13
    for (const s of [-1, 1]) {
      const z = s * (half - 0.12)
      // Sleeper under the lower edge, on three piles.
      m.box(t, top - 0.34, z, 3.3, 0.34, 0.34, timber)
      for (const x of [-1.2, 0, 1.2]) m.column(t + x, water, z, 0.16, top - 0.34 - water, strut, 8)
      for (const y of [-7.3, -5.1])
        beam([t - 1.5, y, z + s * 0.2], [t + 1.5, y, z + s * 0.2], 0.16, timber)
      beam([t - 1.2, -7.2, z - s * 0.2], [t + 1.2, -4.9, z - s * 0.2], 0.12, strut)
    }
    for (const x of [-1.2, 0, 1.2]) {
      m.column(t + x, water, 0, 0.16, top - 0.2 - water, strut, 8)
      beam([t + x, top - 0.17, -half], [t + x, top - 0.17, half], 0.26, timber)
      beam([t + x + 0.2, -7.4, -half], [t + x + 0.2, -4.6, half], 0.12, strut)
    }
  }
}
