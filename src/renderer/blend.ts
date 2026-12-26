import type * as T from 'three'
import { maps, pictures } from '../marquetry/blend.ts'

/** Whether the light of the ground fits beside a finish's own pictures. The sky and the
 * bounced light read two, and the room, its table and the sun's shadow three. */
export const hasRoom = (m: T.MeshStandardMaterial, text: string) => {
  const own = text
    .split(/[;\n]/)
    .map((line) => line.trim())
    // Named in every shader of three.js, and left out by the compiler unless they are set.
    .filter((line) => {
      const named = /sampler2D (\w+)$/.exec(line)?.[1]
      return !named || !seldom.includes(named) || m[named as 'map']
    })
  return pictures(own) + maps.filter((slot) => m[slot]).length + 6 <= 15
}
const seldom = [
  'specularColorMap',
  'specularIntensityMap',
  'diffuseRoughnessMap',
  'sheenColorMap',
  'sheenRoughnessMap',
  'anisotropyMap',
]
