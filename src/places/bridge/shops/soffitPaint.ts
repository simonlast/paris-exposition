import { Pictures } from '../../../renderer/pictures.ts'
import * as T from 'three'
import pigmentURL from './soffitPaint.webp?url'

// Dull and brown beside its beams. Measured in A45530 against the cross pieces, it has three
// quarters of their red and somewhat over half of their green and blue. Same finish as the beams.
export const soffitRed = 0xcfbeb1

// The panel itself, averaged from its four castings in A45530 by tools/soffit.py.
// Its shape is a mesh, in src/places/bridge/shops/soffitBoard.ts.
export async function createSoffitPaint() {
  const pictures = new Pictures()
  const map = await pictures.loadAsync(pigmentURL)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return new T.MeshStandardMaterial({ map, roughness: 0.79 })
}
