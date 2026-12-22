import { Pictures } from './renderer/pictures.ts'
import * as T from 'three'
import pigmentURL from './soffitPaint.webp?url'
import reliefURL from './soffitRelief.webp?url'

export const soffitRed = 0x956b5c

// The panel itself, averaged from its four castings in A45530 by tools/soffit.py.
// The rails, slab setback and the raised ribbon belong to the soffit's meshes.
export async function createSoffitPaint() {
  const pictures = new Pictures()
  const [map, normalMap] = await Promise.all([
    pictures.loadAsync(pigmentURL),
    pictures.loadAsync(reliefURL),
  ])
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = normalMap.anisotropy = 8
  return new T.MeshStandardMaterial({ map, normalMap, roughness: 0.79 })
}
