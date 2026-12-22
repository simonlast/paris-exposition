import { Pictures } from './renderer/pictures.ts'
import * as T from 'three'

// Cells of the two sprig atlases, in pixels from the top left. Written by
// tools/plants/pack.py. `size` is the photographed square in metres, with
// the root of the plant at the middle of its lower edge.
type Cell = { x: number; y: number; w: number; size: number; sheet: number }
const cell = (x: number, y: number, w: number, size: number, sheet = 0): Cell => ({ x, y, w, size, sheet })
export const sheets = [
  [2048, 2048],
  [1536, 1024],
]
export const cells = {
  chestnutBough: cell(0, 0, 1024, 2.3),
  elmBough: cell(1024, 0, 1024, 2.2),
  chestnutLeaf: cell(0, 1024, 512, 0.42),
  chestnutTwig0: cell(512, 1024, 512, 1),
  chestnutTwig1: cell(512, 1536, 512, 1),
  elmLeaf: cell(1024, 1024, 512, 0.4),
  elmTwig0: cell(1536, 1024, 512, 0.95),
  elmTwig1: cell(1536, 1536, 512, 0.95),
  box: cell(0, 1536, 512, 0.3),
  shrub: cell(1024, 1536, 512, 0.62),
  geranium: cell(0, 0, 512, 0.42, 1),
  umbels: cell(512, 0, 512, 0.42, 1),
  daisies: cell(0, 512, 512, 0.46, 1),
  grass: cell(512, 512, 512, 0.16, 1),
  ivy: cell(1024, 0, 512, 0.6, 1),
  yew: cell(1024, 512, 512, 0.5, 1),
}
export type Sprig = keyof typeof cells

// Atlas coordinates of a point in the photographed square: u across from
// -1 to 1, v up from 0 at the root to 1.
export function atlasUV(name: Sprig, u: number, v: number): [number, number] {
  const { x, y, w, sheet } = cells[name]
  const pad = Math.max(6, w / 64)
  const inner = w - 2 * pad
  const [W, H] = sheets[sheet]
  return [(x + pad + inner * (0.5 + 0.5 * u)) / W, 1 - (y + pad + inner * (1 - v)) / H]
}

export async function plantTextures() {
  const loader = new Pictures()
  const load = async (name: string, colour: boolean, tile = false) => {
    const map = await loader.loadAsync(`./plants/${name}.webp`)
    if (colour) map.colorSpace = T.SRGBColorSpace
    if (tile) map.wrapS = map.wrapT = T.RepeatWrapping
    map.anisotropy = tile ? 8 : 4
    return map
  }
  const [trees, treeSlopes, garden, gardenSlopes, bark, barkSlopes, turf] = await Promise.all([
    load('trees', true),
    load('trees-slope', false),
    load('garden', true),
    load('garden-slope', false),
    load('bark', true, true),
    load('bark-slope', false, true),
    load('turf', true, true),
  ])
  return { trees, treeSlopes, garden, gardenSlopes, bark, barkSlopes, turf }
}
export type PlantTextures = Awaited<ReturnType<typeof plantTextures>>
