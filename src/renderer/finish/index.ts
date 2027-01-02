import * as T from 'three'
import type { Finisher } from '../contact.ts'
import { beams } from './beams.ts'
import { bloom } from './bloom.ts'
import { grade, gradeSteps } from './grade.ts'
import { passes, plainFinish, type FinishLook, type Pass } from './look.ts'
import { motes } from './motes.ts'

// What may be done to the picture of any scene after its light is worked out: exposure and colour, light that
// spreads round what is bright, beams of sun in the air, dust that floats in them, and the look of an old
// plate. Nothing here is made, fetched or drawn before somebody asks for it, and an effect at 0 has no pass.

/** The sun as a shadow map knows it. The map may share its picture with another: `band` is its part from below. */
export type SunMap = {
  map: T.IUniform<T.Texture | null>
  /** From the world to the map, each side from 0 to 1. */
  matrix: T.IUniform<T.Matrix4>
  band: [from: number, height: number]
  /** Towards the sun. */
  direction: T.IUniform<T.Vector3>
  /** Its light on a face turned towards it. */
  light: () => T.Color
}

export function finishing(sun: SunMap) {
  let look: FinishLook = { ...plainFinish }
  /** What is not drawn anew for now, to learn what it costs. The picture keeps the last one of it. */
  const rests = new Set<Pass>()
  const { uniforms: own, set } = grade()
  const finisher: Finisher = (make, shared) => {
    const material = make(gradeSteps, own)
    const parts = {
      bloom: bloom(shared, own),
      softness: bloom(shared, own, true),
      beams: beams(shared, own, sun),
      motes: motes(shared, own, sun),
    }
    return {
      material,
      get adapts() {
        return look.adapts
      },
      before(renderer, camera, seconds) {
        own.finSun.value.copy(sun.light())
        own.finGrain.value = (seconds * 7.13) % 1
        for (const name of passes)
          if (look[name] > 0 && !rests.has(name)) parts[name](renderer, camera, look, seconds)
      },
    }
  }
  return {
    finisher,
    rests,
    set(next: FinishLook) {
      look = next
      set(next)
    },
    /** Whether something in it moves by itself. */
    lives: () => look.motes > 0,
  }
}
