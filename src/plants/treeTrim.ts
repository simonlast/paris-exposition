import type { Planting } from './foliage.ts'
import trims from '../baked/treeTrim.json' with { type: 'json' }

// Trees whose crowns would reach into a building, with the share of their width
// and height that clears it, or 0 where the trunk would stand inside. Gardeners
// cut boughs back from a wall, too. Written by tools/clearTrees.mjs, which has
// to run again when a building or a tree moves.
type Trim = [x: number, z: number, width: number, height: number]
export function trimmed(trees: Planting[]): Planting[] {
  const left = trims as Trim[]
  if (!left.length) return trees
  const cells = new Map(left.map((t) => [`${t[0]},${t[1]}`, t]))
  return trees.flatMap((t) => {
    const trim = cells.get(`${+t.x.toFixed(1)},${+t.z.toFixed(1)}`)
    if (!trim) return [t]
    return trim[2] ? [{ ...t, width: t.width * trim[2], height: t.height * trim[3] }] : []
  })
}
