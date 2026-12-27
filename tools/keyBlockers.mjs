import * as T from 'three'
import { bridgeIron } from '../src/places/bridge/bridgeIron.ts'
import { keyCasting } from '../src/places/bridge/keyCasting.ts'

// Both visibility recipes use the same occluders in bridge coordinates.
export function keyBlockers(figures, range, shape = keyCasting()) {
  const scene = new T.Scene()
  bridgeIron(scene)
  scene.updateMatrixWorld(true)

  shape.computeBoundingBox()
  figures.computeBoundingBox()
  const bounds = shape.boundingBox
    .clone()
    .union(figures.boundingBox)
    .expandByScalar(range + 0.01)

  // Bake against the same west iron as the renderer, excluding reflection
  // proxies. Keep triangles crossing the box even if no corner is inside.
  const triangles = []
  function collect(g, matrix) {
    const ps = g.attributes.position,
      ids = g.index.array
    const points = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
    const box = new T.Box3()
    for (let i = 0; i < ids.length; i += 3) {
      box.makeEmpty()
      for (let k = 0; k < 3; k++)
        box.expandByPoint(points[k].fromBufferAttribute(ps, ids[i + k]).applyMatrix4(matrix))
      if (bounds.intersectsBox(box)) for (const p of points) triangles.push(p.x, p.y, p.z)
    }
  }
  collect(shape, new T.Matrix4())
  collect(figures, new T.Matrix4())
  for (const mesh of scene.children) {
    if (mesh.castShadow && mesh.matrixWorld.elements[0] < 0) collect(mesh.geometry, mesh.matrixWorld)
  }

  const clipped = new T.BufferGeometry()
  clipped.setAttribute('position', new T.Float32BufferAttribute(triangles, 3))
  return clipped
}
