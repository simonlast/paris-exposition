import * as T from 'three'
import { castForm } from '../src/places/cours/index.ts'

// The plaster of the British pavilion, drawn with the outer grounds, in the
// frame of its entrance.
export function britishPlaster(frame = new T.Matrix4()) {
  return castForm('Britain').map(({ finish, geometry, matrix }) => {
    const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ side: T.DoubleSide }))
    mesh.name = 'Britain · ' + finish
    mesh.applyMatrix4(matrix.clone().premultiply(frame))
    mesh.updateMatrixWorld()
    return mesh
  })
}
