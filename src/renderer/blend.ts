import type * as T from 'three'
import { maps, pictures } from '../marquetry/blend.ts'

/** Whether the light of the ground fits beside a finish's own pictures. The sky and the
 * bounced light read four, and the room, its table and the sun's shadow three. */
export const hasRoom = (m: T.MeshStandardMaterial, text: string) =>
  pictures(text.split(/[;\n]/).map((line) => line.trim())) + maps.filter((slot) => m[slot]).length + 8 <=
  16
