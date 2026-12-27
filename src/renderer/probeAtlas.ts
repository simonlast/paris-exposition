import * as T from 'three'
import { arrive } from '../loading/arrive.ts'

export type ProbeLayout = 'camera' | 'environment'

// One lossless 3 × 2 grid of raw CubeCamera faces. readPixels starts
// at row zero of each face and we keep that row order on upload.
export async function probeAtlas(url: string) {
  const src = await arrive(url)
  if (!src.ok) throw new Error('Missing incident light ' + url)
  const image = await createImageBitmap(await src.blob(), { colorSpaceConversion: 'none' })
  const size = image.width / 3
  if (size * 2 !== image.height || !Number.isInteger(size)) throw Error('Invalid probe atlas')
  const faces = await Promise.all(
    Array.from({ length: 6 }, (_, i) =>
      createImageBitmap(image, (i % 3) * size, Math.floor(i / 3) * size, size, size, {
        colorSpaceConversion: 'none',
        premultiplyAlpha: 'none',
      }),
    ),
  )
  image.close()
  const cube = new T.CubeTexture(faces)
  cube.colorSpace = T.SRGBColorSpace
  cube.needsUpdate = true
  return cube
}
