import { Matrix4 } from 'three'
import { gatePlan, type Gate } from './plan.ts'

export type { Gate }
export const gateFrames = Object.fromEntries(
  (Object.keys(gatePlan) as Gate[]).map((k) => {
    const { x, z, bearing } = gatePlan[k]
    return [k, () => new Matrix4().makeRotationY((-bearing * Math.PI) / 180).setPosition(x, 0, z)]
  }),
) as Record<Gate, () => Matrix4>
