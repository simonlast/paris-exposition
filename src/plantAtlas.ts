import { Pictures } from './renderer/pictures.ts'
import * as T from 'three'

export async function plantTextures() {
  const loader = new Pictures()
  const load = async (name: string, colour: boolean) => {
    const map = await loader.loadAsync(`./plants/${name}.webp`)
    if (colour) map.colorSpace = T.SRGBColorSpace
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.anisotropy = 8
    return map
  }
  const [bark, barkSlopes, turf] = await Promise.all([
    load('bark', true),
    load('bark-slope', false),
    load('turf', true),
  ])
  return { bark, barkSlopes, turf }
}
export type PlantTextures = Awaited<ReturnType<typeof plantTextures>>
