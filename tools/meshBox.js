import * as T from 'three'

const box = new T.Box3()
/** Where a mesh stands with all its copies, or nothing if that isn't known. */
export function boxOf(mesh) {
  const { geometry } = mesh
  if (!geometry.boundingBox) {
    if (!geometry.attributes.position?.count) return
    geometry.computeBoundingBox()
  }
  mesh.updateWorldMatrix(true, false)
  if (mesh.isInstancedMesh) {
    box.makeEmpty()
    const one = new T.Box3(),
      place = new T.Matrix4()
    for (let i = 0; i < mesh.count; i++) {
      place.fromArray(mesh.instanceMatrix.array, 16 * i)
      box.union(one.copy(geometry.boundingBox).applyMatrix4(place))
    }
  } else box.copy(geometry.boundingBox)
  if (box.isEmpty()) return
  return box.clone().applyMatrix4(mesh.matrixWorld)
}
/** Its place in words, by which two visits tell that they mean the same mesh. */
export const wordsFor = ({ min, max }) =>
  [...min.toArray(), ...max.toArray()].map((v) => Math.round(20 * v)).join()
