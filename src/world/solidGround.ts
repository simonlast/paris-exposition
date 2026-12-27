import baked from '../baked/solids.json' with { type: 'json' }
import { squares } from '../ground/lawnGround.ts'

// What model.ts leaves out off the lawns: where something stands in a visitor's way,
// and where the floor lies higher or lower. tools/lawns.mjs reads it off the finished
// scene.
const { rise } = baked
const look = squares(baked)
export const solidAt = (x: number, z: number) => look(x, z).code % 2 === 1
export function floorHeight(x: number, z: number) {
  const { code, low } = look(x, z)
  return code && code % 2 === 0 ? (low + ((code - 1) >> 1)) * rise : undefined
}
