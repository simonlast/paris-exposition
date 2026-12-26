import { Matrix4 } from 'three'
import { fenceRuns, heart, metro, type FenceRun } from './fencePlan.ts'
import { gatePlan, type Gate } from './plan.ts'

export type { Gate }
export const gateFrames = Object.fromEntries(
  (Object.keys(gatePlan) as Gate[]).map((k) => {
    const { x, z, bearing } = gatePlan[k]
    return [k, () => new Matrix4().makeRotationY((-bearing * Math.PI) / 180).setPosition(x, 0, z)]
  }),
) as Record<Gate, () => Matrix4>
// Fences and street furniture keep the axes of the site.
export type Street = FenceRun | 'Métro Invalides' | 'Lamps Fabert'
export const streetFrames = {
  ...Object.fromEntries(
    fenceRuns.map((k) => [k, () => new Matrix4().makeTranslation(heart(k)[0], 0, heart(k)[1])]),
  ),
  'Métro Invalides': () => new Matrix4().makeTranslation(metro.x, 0, metro.z),
  'Lamps Fabert': () => new Matrix4().makeTranslation(-126, 0, 300),
} as Record<Street, () => Matrix4>
