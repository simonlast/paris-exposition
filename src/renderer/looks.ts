import * as T from 'three'

// By the name of the finish: the error in metres from which on a shape looks like itself, of a radius.
const finishes: Record<string, (radius: number) => number> = {
  // At its coarsest a palm is a star of large leaves. A few shapes serve all the beds.
  Garden: (radius) => Math.max(0.03, 0.08 * radius),
  // Shingles draw together and leave holes. From the air one sees all roofs at once.
  'cours-tile': () => 0.1,
  'cours-leaf': () => 0.2,
}

/**
 * Some shapes have their outline and still show something else at their coarsest. What they lack comes
 * with the outlines of all (tools/places/looks.json.gz), and this keeps it there wherever one goes.
 * Call it before the scene is joined.
 */
export function keepLooks(scene: T.Object3D) {
  scene.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh) || Array.isArray(mesh.material)) return
    const least = finishes[mesh.material.name]
    if (!least) return
    const geometry: T.BufferGeometry = mesh.geometry
    if (!geometry.boundingSphere) geometry.computeBoundingSphere()
    geometry.userData.everywhere ??= { later: least(geometry.boundingSphere!.radius) }
  })
}
