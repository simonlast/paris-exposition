import baked from './solids.json' with { type: 'json' }
import { squares } from './lawnGround.ts'

// Whether something stands in a visitor's way off the lawns that the outlines in
// model.ts leave out. tools/lawns.mjs reads it off the finished scene.
const look = squares(baked)
export const solidAt = (x: number, z: number) => look(x, z).code > 0
