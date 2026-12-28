import * as T from 'three'
import { loadFacade, type Facade } from './facade.ts'
import { onlyOnCard } from './pictures.ts'

/**
 * The scans of all building surfaces, as textures that can be built with at once and are filled as soon
 * as their pictures have come. Those are large, and nothing reads them before something is drawn. Whoever
 * draws waits for `filled` first.
 */
export function facadeLater(load: () => Promise<Facade> = loadFacade) {
  const size = 1024
  // Without a version nothing goes to the card.
  const facade: Facade = {
    scans: new T.DataArrayTexture(null, size, size, 5),
    wear: new T.DataTexture(null, size, size),
    stone: new T.DataTexture(null, size, size),
  }
  const filled = load().then((come) => {
    for (const name of ['scans', 'wear', 'stone'] as const) fill(facade[name], come[name])
    onlyOnCard(facade.scans)
  })
  return { facade, filled }
}
function fill(map: Facade[keyof Facade], from: Facade[keyof Facade]) {
  const { image, wrapS, wrapT, magFilter, minFilter, generateMipmaps, anisotropy, colorSpace } = from
  // Who built with it may have looked at its size.
  const { width, height } = map.image
  if (image.width !== width || image.height !== height)
    throw Error(`A scan of ${image.width} by ${image.height} is not the size it was built with`)
  Object.assign(map, {
    image,
    wrapS,
    wrapT,
    magFilter,
    minFilter,
    generateMipmaps,
    anisotropy,
    colorSpace,
  })
  map.needsUpdate = true
}
