import { Matrix4 } from 'three'
import { outer, outerSize } from './plan.ts'

export type Outer = keyof typeof outer
const frame = ({ x, z, bearing }: { x: number; z: number; bearing: number }) =>
  new Matrix4().makeRotationY((-bearing * Math.PI) / 180).setPosition(x, 0, z)
const sized = (k: number) => new Matrix4().makeScale(k, k, k)
export const outerFrames = Object.fromEntries(
  (Object.keys(outer) as Outer[]).map((k) => [k, () => frame(outer[k]).multiply(sized(outerSize[k] ?? 1))]),
) as Record<Outer, () => Matrix4>
