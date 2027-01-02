import { enlargedAside } from './enlarge.ts'
import { Pictures, smallOf } from '../renderer/pictures.ts'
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
  const url = './ground/' + name + '.jpg'
  let half = false
  function show(image: Partial<ImageBitmap>) {
    map.image.data = image as never
    map.needsUpdate = true
    map.onUpdate = () => {
      map.onUpdate = null
      image.close?.()
    }
  }
  async function sharpen() {
    const { image } = await new Pictures().loadAsync(url, undefined, false, true)
    if (image) show(image)
  }
  async function bring() {
    const small = typeof createImageBitmap === 'undefined' ? undefined : await smallOf(url, false, true)
    if (!small) return sharpen()
    // The card holds it at its full size from the start, so that nothing has to be made anew.
    const { image, width, height } = small
    // Should that fail, the full one comes at once.
    const large = await enlargedAside(image, width, height).catch(() => undefined)
    if (!large) return sharpen()
    show(large)
    half = true
  }
  return { map, bring, sharpen: async () => void (half && ((half = false), await sharpen())) }
}

/**
 * The two large ones take 10 MB, and nothing is built from them. So they stay empty until `bring`,
 * which whoever draws must wait for. If there are small versions it brings those, and `sharpen`
 * brings the full ones: the colours, and once `free` lets it the relief, which shows less.
 */
export async function groundTextures() {
  const loader = new Pictures()
  const [colour, relief] = [stack('colour', true), stack('relief', false)]
  const [wearMap, zoneMap] = await Promise.all([
    loader.loadAsync('./ground/wear.jpg'),
    // Distances that say where road, setts and walls begin. Blurred they would say something else.
    loader.loadAsync(zonesURL, undefined, false, true),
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
    async sharpen(free: () => Promise<unknown>) {
      await colour.sharpen()
      await free()
      await relief.sharpen()
    },
  }
}
export type GroundTextures = Awaited<ReturnType<typeof groundTextures>>
