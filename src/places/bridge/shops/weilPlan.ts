// Plan of Weil's two bowed windows, shared by the glass, the baked woodwork
// and the tests. Metres in the shop's own frame.
// The jambs of the bridge stand forward of the shop by this much.
export const weilSetback = 0.13
export const stage = 0.47
export const head = 2.36
const outer = 1.336,
  inner = 0.536,
  back = -0.796,
  depth = 0.757
// t runs from the door (0) to the outer jamb (1) on the side of sign s.
// Returns x, z and the outward normal.
export function bow(s: number, t: number): [number, number, number, number] {
  const a = ((1 - t) * Math.PI) / 2,
    rx = outer - inner
  const nx = -Math.sin(a) / rx,
    nz = Math.cos(a) / depth,
    n = Math.hypot(nx, nz)
  return [s * (outer - rx * Math.sin(a)), back + depth * Math.cos(a), (s * nx) / n, nz / n]
}
