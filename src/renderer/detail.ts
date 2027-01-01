import * as T from 'three'
import { boxOf } from '../geometry/numbers.ts'

// The main view uses the city (0), both rows (1,2) and glass (3).
// Mirrors see what `inMirrors` marks (kit.ts).

// From the height of the map most fittings are smaller than a pixel. Take the
// finest ones out of the frame as the eye climbs, and return them on the way
// down. Planting stays, since a bed of small leaves still colours the ground.
// Courts, and whatever stands in them, come in once the eye clears the trees. Their shade stays on
// the layer `shade` all the time.
export function aerialDetail(scene: T.Scene, shade: number) {
  const above: { mesh: T.Object3D; mask: number }[] = []
  scene.traverse((mesh) => {
    if (mesh.userData.fromAir) above.push({ mesh, mask: mesh.layers.mask })
  })
  let risen = true
  const items: { mesh: T.Mesh; size: number; mask: number }[] = []
  const box = new T.Vector3()
  scene.traverse((object) => {
    const mesh = object as T.Mesh
    if (!mesh.isMesh) return
    const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
    if (material.alphaTest > 0 || material.alphaToCoverage || material.name.startsWith('Garden')) return
    const { geometry } = mesh
    boxOf(geometry).getSize(box)
    const field = (mesh as T.InstancedMesh).isInstancedMesh ? (mesh as T.InstancedMesh) : undefined
    const e = field ? field.instanceMatrix.array : mesh.matrixWorld.elements
    let size = 0
    for (let k = 0; k < (field ? field.count * 16 : 16); k += 16)
      size = Math.max(
        size,
        box.x * Math.hypot(e[k], e[k + 1], e[k + 2]),
        box.y * Math.hypot(e[k + 4], e[k + 5], e[k + 6]),
        box.z * Math.hypot(e[k + 8], e[k + 9], e[k + 10]),
      )
    size *= field ? mesh.matrixWorld.getMaxScaleOnAxis() : 1
    // An empty matrix belongs to a moving part that has yet to be placed.
    if (size && size < 0.8) items.push({ mesh, size, mask: 0 })
  })
  items.sort((a, b) => a.size - b.size)
  let hidden = 0
  return (height: number) => {
    if (risen !== height > 12) {
      risen = !risen
      for (const { mesh, mask } of above) mesh.layers.mask = risen ? mask : mask & (1 << shade)
    }
    const least = height < 120 ? 0 : height * 0.0012
    while (hidden < items.length && items[hidden].size < least) {
      const item = items[hidden++]
      item.mask = item.mesh.layers.mask
      item.mesh.layers.mask = 0
    }
    while (hidden && items[hidden - 1].size >= least) {
      const item = items[--hidden]
      item.mesh.layers.mask = item.mask
    }
  }
}
