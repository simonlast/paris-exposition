import { Pictures } from './renderer/pictures.ts'
import * as T from 'three'
import pigmentURL from './soffitPaint.webp?url'

export const soffitRed = 0x956b5c

// Surface pigment only. The rails, slab setback and shadows belong to the soffit.
export async function createSoffitPaint() {
  const map = await new Pictures().loadAsync(pigmentURL)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return new T.MeshStandardMaterial({ map, roughness: 0.79 })
}
