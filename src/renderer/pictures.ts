import * as T from 'three'
import { file } from '../files.ts'

// A drop-in TextureLoader that decodes away from the main thread. An <img>
// is decoded inside the first draw that uses it, which holds up that frame.
// The rows are flipped while decoding, so the texture arrives with flipY off.
export class Pictures extends T.TextureLoader {
  // Pass false for a picture whose first row belongs at v = 0.
  async loadAsync(
    url: string,
    _progress?: (event: ProgressEvent) => void,
    flip = true,
  ): Promise<T.Texture<any>> {
    // Tests load no pictures. A bitmap cannot be made from an SVG file.
    if (typeof createImageBitmap === 'undefined' || /\.svg|^data:image\/svg/.test(url)) {
      const map = await super.loadAsync(url)
      map.flipY = flip
      return map
    }
    const map = new T.Texture(await picture(url, flip))
    map.flipY = false
    map.needsUpdate = true
    // The decoded copy is several times the size of the file.
    map.onUpdate = () => {
      map.onUpdate = null
      ;(map.image as ImageBitmap).close()
    }
    return map
  }
}
export async function picture(url: string, flip = false) {
  const response = await fetch(file(url))
  if (!response.ok) throw Error('Cannot load ' + url)
  return createImageBitmap(await response.blob(), {
    imageOrientation: flip ? 'flipY' : 'from-image',
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
  })
}
