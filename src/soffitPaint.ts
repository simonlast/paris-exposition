import { Pictures } from './renderer/pictures.ts'
import * as T from 'three'
import pigmentURL from './soffitPaint.webp?url'

// Dull and brown beside its beams in A45530. It has the finish of the beams.
export const soffitRed = 0xa09289

// The panel itself, averaged from its four castings in A45530 by tools/soffit.py.
// Its shape is a mesh, in src/soffitBoard.ts.
export async function createSoffitPaint() {
  const pictures = new Pictures()
  const map = await pictures.loadAsync(pigmentURL)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return new T.MeshStandardMaterial({ map, roughness: 0.79 })
}
