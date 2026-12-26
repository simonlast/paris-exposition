import { Pictures } from '../renderer/pictures.ts'
import * as T from 'three'
import zonesURL from './zones.png?url'
import layers from './layers.json' with { type: 'json' }

// One picture per map, with the layers stacked top to bottom. WebGL 2 reads
// consecutive slices of the array straight from the decoded image.
function stack(name: string, colour: boolean) {
  const depth = Object.keys(layers).length
  const map = new T.DataArrayTexture(null, 1024, 1024, depth)
  map.format = T.RGBAFormat
  map.type = T.UnsignedByteType
  if (colour) map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = colour ? 4 : 2
  async function bring() {
    const { image } = await new Pictures().loadAsync('./ground/' + name + '.jpg', undefined, false, true)
    if (!image) return
    map.image.data = image as never
    map.needsUpdate = true
    map.onUpdate = () => {
      map.onUpdate = null
      ;(image as Partial<ImageBitmap>).close?.()
    }
  }
  return { map, bring }
}

/**
 * The two large ones take 10 MB, and nothing is built from them. So they stay empty until `bring`,
 * which whoever draws must wait for.
 */
export async function groundTextures() {
  const loader = new Pictures()
  const [colour, relief] = [stack('colour', true), stack('relief', false)]
  const [wearMap, zoneMap] = await Promise.all([
    loader.loadAsync('./ground/wear.jpg'),
    loader.loadAsync(zonesURL, undefined, false),
  ])
  wearMap.wrapS = wearMap.wrapT = T.RepeatWrapping
  wearMap.anisotropy = 2
  zoneMap.generateMipmaps = false
  zoneMap.minFilter = T.LinearFilter
  return {
    groundColour: colour.map,
    groundRelief: relief.map,
    wearMap,
    zoneMap,
    bring: () => Promise.all([colour.bring(), relief.bring()]),
  }
}
export type GroundTextures = Awaited<ReturnType<typeof groundTextures>>
