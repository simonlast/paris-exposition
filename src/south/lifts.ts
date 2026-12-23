// Flat pieces cut from public/south/lifts.webp, which tools/esplanade_lifts.py
// squares up from the plates of Roubaix-Tourcoing and Nancy. Fronts face +z.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import atlas from './liftAtlas.json' with { type: 'json' }

export const surface = 'esplanade lifts'
export type Lift = keyof typeof atlas
type Span = [number, number]

// The piece fills w by h with its foot at y. Spans cut it down, and a reversed
// one turns it over.
export function lift(
  name: Lift,
  x: number,
  y: number,
  w: number,
  h: number,
  z = 0,
  [a, b]: Span = [0, 1],
  [c, d]: Span = [0, 1],
) {
  const [u, v, U, V] = atlas[name]
  const g = new T.PlaneGeometry(w, h).translate(x, y + h / 2, z)
  const { uv } = g.attributes
  for (let i = 0; i < 4; i++) uv.setXY(i, u + U * (uv.getX(i) ? b : a), v + V * (uv.getY(i) ? d : c))
  return g
}
// Metres covered by each run of brick.
const runs = { field: [4, 4], dark: [1, 3], soldier: [4, 0.3] } as const
// Brick from x0 to x1 and y0 to y1. Every second sheet is turned over, so that
// the tones meet at the seams.
export function courses(kind: keyof typeof runs, x0: number, x1: number, y0: number, y1: number, z = 0) {
  const [W, H] = runs[kind],
    parts: T.BufferGeometry[] = []
  // The shader draws these brick by brick from their place in the world
  // (src/renderer/brick.ts), so one sheet does, with no seams between several.
  if (kind !== 'dark')
    return x1 - x0 < 1e-6 || y1 - y0 < 1e-6
      ? parts
      : [lift(kind, (x0 + x1) / 2, y0, x1 - x0, y1 - y0, z, [0.3, 0.7], [0.3, 0.7])]
  for (let i = Math.floor(x0 / W); i * W < x1 - 1e-6; i++)
    for (let j = Math.floor(y0 / H); j * H < y1 - 1e-6; j++) {
      const a = Math.max(x0, i * W),
        b = Math.min(x1, (i + 1) * W)
      const c = Math.max(y0, j * H),
        d = Math.min(y1, (j + 1) * H)
      if (b - a < 1e-6 || d - c < 1e-6) continue
      const across = (x: number) => (i % 2 ? 1 - (x / W - i) : x / W - i)
      parts.push(
        lift(kind, (a + b) / 2, c, b - a, d - c, z, [across(a), across(b)], [c / H - j, d / H - j]),
      )
    }
  return parts
}
export function lifted(parts: T.BufferGeometry[]) {
  const g = mergeGeometries(parts)
  g.name = surface
  return g
}
