import { setSmoothNormals } from '../../../geometry/mold.ts'
import * as T from 'three'

// A45530. Local +z faces the passer-by. Each half-round has a meandering
// V-cut. The intervening arris stays straight over the whole height.
// All dimensions in metres. The plate resolves the period better than depth.
export const sill = 0.448,
  head = 4.122
export const returnSetback = 0.161
// How far the boards of the return stand out. The step beside them is a thin line even
// at a slant in A47154, so no more than 2 cm.
const board = 0.022
const rows = 180
export function cut(t: number) {
  return -0.037 * Math.sin(((sill + (head - sill) * t - 0.504) * 2 * Math.PI) / 0.697)
}

// A45530 resolves the narrow paired edges. Absolute tool depth is uncertain.
// Preserve the line of the two edges where they meet the broad facets.
const flute = (x: number, fine: boolean) =>
  0.026 - (fine ? 0.019 : 0.032) * Math.sqrt(Math.max(0, 1 - (x / 0.07) ** 2))
export function section(t: number, fine = false): [number, number][] {
  const u = cut(t),
    lift = fine ? 0.016 : 0.014,
    bias = (fine ? 0.24 : 0.38) * u,
    a = lift - bias,
    b = lift + bias,
    run = fine ? 0.031 : 0.026,
    lip = fine ? 0.0175 : 0.016,
    inside = fine ? 0.006 : 0.009,
    bevel = 0.001,
    shoulder = fine ? bias * 0.4 : bias
  return [
    [-0.07, 0.026],
    [u - run, flute(u - run, fine)],
    [u - lip, a],
    [u - inside, lift - shoulder - bevel],
    [u, fine ? lift - 0.0048 : Math.min(a, b) - 0.0058],
    [u + inside, lift + shoulder - bevel],
    [u + lip, b],
    [u + run, flute(u + run, fine)],
    [0.07, 0.026],
  ]
}
// The cut changes depth between shops, but its topology and the locations
// of polished edges depend on the roll count and presence of a lead-in. The reflected
// side needs the opposite winding. Treat shared attributes as immutable.
type Layout = { left?: T.BufferAttribute; right?: T.BufferAttribute; honed?: T.BufferAttribute }
const layouts = new Map<string, Layout>()
export function jamb(side: number, rolls = 2, fine = false, lead = 0) {
  const hand = side > 0 ? 'right' : 'left'
  const key = rolls + ':' + (lead > 0)
  const layout = layouts.get(key) ?? {}
  layouts.set(key, layout)
  const cached = layout[hand]
  const polished = layout.honed
  const xyz: number[] = [],
    index: number[] = [],
    honed: number[] = []
  // Separate strips allow a sharp normal at a cut edge, while the roll
  // keeps its continuous tangent. Each row runs from the window outwards.
  function strip(
    n: number,
    steps: number,
    profile: (u: number, t: number) => [number, number],
    edge = 0,
  ) {
    for (let j = 0; j <= steps; j++) {
      const t = j / steps
      for (let k = 0; k <= n; k++) {
        const [x, z] = profile(k / n, t)
        const a = xyz.length / 3,
          b = a + n + 1
        if (!polished) honed.push(edge)
        xyz.push(side * x, sill + (head - sill) * t, z)
        if (!cached && j < steps && k < n) {
          if (side > 0) index.push(a, a + 1, b, b, a + 1, b + 1)
          else index.push(a, b, a + 1, b, b + 1, a + 1)
        }
      }
    }
  }
  const cross = Array.from({ length: rows + 1 }, (_, i) => section(i / rows, fine))
  // A47154, the return beside the arch: the waves are soft lines in the round, never
  // black cuts, so they have half the depth of those in a shop's own jambs.
  if (lead)
    for (const row of cross)
      for (const point of row) {
        const round = flute(point[0], fine)
        point[1] = round + 0.5 * (point[1] - round)
      }
  for (let i = 0; i < rolls; i++) {
    const centre = 1.66 + 0.58 * i
    // Keep a round tangent on each flank and a hard normal on the lips.
    for (let k = 0; k < 8; k++) {
      const arc = k === 0 || k === 7
      strip(
        arc ? 9 : 1,
        rows,
        (u, t) => {
          const points = cross[Math.round(t * rows)]
          const [x, z] = points[k],
            [X, Z] = points[k + 1]
          const w = arc ? 0.5 - 0.5 * Math.cos(Math.PI * u) : u
          const dx = x + (X - x) * w
          return [centre + dx, arc ? flute(dx, fine) : z + (Z - z) * u]
        },
        k === 2 || k === 5 ? 1 : 0,
      )
    }
    // The hard break between adjoining rolls is visible between both
    // pairs of waves. Leave a small bevel across the apex.
    // On the return in A47154 there is no ridge. A thin dark step leads up to a flat
    // board, half the pitch wide, and a slope a fifth as wide leads down again.
    if (lead) {
      strip(1, 60, (u) => [centre + 0.07 + 0.006 * u, 0.026 + board * u])
      strip(1, 60, (u) => [centre + 0.076 + 0.322 * u, 0.026 + board])
      strip(1, 60, (u) => [centre + 0.398 + 0.112 * u, 0.026 + board * (1 - u)])
      continue
    }
    strip(1, 60, (u) => [centre + 0.07 + 0.216 * u, 0.026 + 0.064 * u])
    strip(1, 60, (u) => [centre + 0.286 + 0.008 * u, 0.09], 0.38)
    strip(1, 60, (u) => [centre + 0.294 + 0.216 * u, 0.09 - 0.064 * u])
  }
  // The street corner has a straight lead-in before the first channel.
  // Split the end strip so the arris retains its sharp normal.
  if (lead) {
    strip(1, 30, (u) => [1.59 - lead, 0.026 + board - 0.21 * (1 - u)])
    strip(1, 30, (u) => [1.59 - lead + (lead - 0.112) * u, 0.026 + board])
    strip(1, 30, (u) => [1.59 - 0.112 * (1 - u), 0.026 + board * (1 - u)])
  } else strip(1, 60, (u) => [1.59, 0.026 - 0.21 * (1 - u)])
  strip(1, 60, (u) => [1.59 + rolls * 0.58, 0.026 - 0.21 * u])
  const g = new T.BufferGeometry()
  g.name = 'Boutiques · carved jamb'
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  layout.honed ??= new T.Float32BufferAttribute(honed, 1)
  g.setAttribute('honed', layout.honed)
  g.setIndex(cached ?? index)
  if (!cached) layout[hand] = g.index!
  setSmoothNormals(g)
  return g
}

// Unidentified returns. Reuse the measured section at a lower sampling
// density, including the ridge between the two cuts. One shared mesh per
// hand replaces five round posts and three projecting wavy wires.
export function returnFlutes(hand: number) {
  const positions: number[] = [],
    indices: number[] = []
  const steps = 72
  for (let j = 0; j <= steps; j++) {
    const row = section(j / steps, true)
    // The two end walls sink into the plaster backing at z = -22 mm.
    const cross = [[-0.07, -0.04], ...row, [0.29, 0.09], [0.65, 0.026], [0.65, -0.04]]
    for (let k = 0; k < cross.length - 1; k++) {
      const i = positions.length / 3,
        b = i + 2 * (cross.length - 1)
      for (const [x, z] of [cross[k], cross[k + 1]]) positions.push(hand * (x + 0.07), j / steps, z)
      if (j === steps) continue
      if (hand > 0) indices.push(i, i + 1, b, b, i + 1, b + 1)
      else indices.push(i, b, i + 1, b, b + 1, i + 1)
    }
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  shape.setIndex(indices)
  shape.computeVertexNormals()
  shape.name = 'Boutiques · return flute'
  return shape
}
