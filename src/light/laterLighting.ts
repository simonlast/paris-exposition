import * as T from 'three'
import { type InstallLighting, loadWalkLighting } from './walkLighting'
import { walkProbes } from './walkProbes.ts'

// What each side of a probe is on average, and how many dots it has across. From a distance no more than
// that can be told of a shop sign's metal.
const plain: Record<(typeof walkProbes)[number]['id'], [size: number, sides: string[]]> = {
  delza: [512, ['#605d57', '#575856', '#474848', '#433c33', '#797875', '#0f0d0d']],
  pomone: [256, ['#806e5b', '#8c8981', '#868783', '#4f443a', '#796d5d', '#988f83']],
}
function plainCube([size, sides]: [number, string[]]) {
  const cube = new T.CubeTexture(
    sides.map((colour) => {
      const canvas = new OffscreenCanvas(size, size)
      const on = canvas.getContext('2d')!
      on.fillStyle = colour
      on.fillRect(0, 0, size, size)
      return canvas.transferToImageBitmap()
    }),
  )
  cube.colorSpace = T.SRGBColorSpace
  cube.needsUpdate = true
  return cube
}

/**
 * The light of the shop windows for a visit that begins far from them: plain until `rest`, and then the
 * real one. The stand-in has its size, so that every shader is made for what comes later.
 */
export const lightingAfter =
  (rest: Promise<unknown>, load = loadWalkLighting): InstallLighting =>
  (renderer, probes) => {
    const first = walkProbes.map(({ id, layout }) => ({ id, layout, cube: plainCube(plain[id]) }))
    for (const { cube } of first) renderer.initTexture(cube)
    return () => {
      for (const { id, layout, cube } of first) probes[id].walking(cube, layout)
      rest
        .then(() => load())
        .then((install) => {
          install(renderer, probes)?.()
          for (const { cube } of first) cube.dispose()
        })
        .catch((error) => console.warn('No light in the shop windows', error))
    }
  }
