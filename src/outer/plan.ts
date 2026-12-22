import { Matrix4 } from 'three'

// Pavilions beyond the two avenues. Positions are read from the IGN oblique
// D-117.24 of October 1925 with its camera solved on the four bridge pylons
// and two corners of the Grand Palais. See research/atlas/outer.md.
// x, z place each building's own origin, bearing turns its +z clockwise.
export const outer = {
  "L'Esprit Nouveau": { x: -165.2, z: -199.9, bearing: 0 },
}
export type Outer = keyof typeof outer
const frame = ({ x, z, bearing }: { x: number; z: number; bearing: number }) =>
  new Matrix4().makeRotationY((-bearing * Math.PI) / 180).setPosition(x, 0, z)
export const outerFrames = Object.fromEntries(
  (Object.keys(outer) as Outer[]).map((k) => [k, () => frame(outer[k])]),
) as Record<Outer, () => Matrix4>
