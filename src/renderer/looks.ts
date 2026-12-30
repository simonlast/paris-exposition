import * as T from 'three'
import type { Everywhere } from '../marquetry/store.ts'

/** What of a shape is always there, so that it never shows as something else. */
export function looksOf(finish: string, name: string, radius: number): Everywhere | undefined {
  // At its coarsest a bamboo is a star of eight large triangles, and it is off by 18 cm only. A few
  // shapes serve all the beds. The fine ones, for plants up to some ten metres away, are off by 4 cm
  // when a geranium is four shards without a flower.
  // A tile of grass keeps 26 of its 3,400 blades, so the lawn at one's feet was bare until the rest came.
  // Its few shapes serve all the lawns. A whole set for all distances has 9,000.
  if (finish === 'Garden' && / · (sward|rough)\b/.test(name)) return { later: 0.005 }
  if (finish === 'Garden')
    return name.endsWith(' · fine')
      ? { later: Math.max(0.012, 0.05 * radius), share: 0.6 }
      : { later: Math.max(0.05, 0.06 * radius), share: 0.9 }
  if (finish === 'cours-leaf') return { later: 0.2, share: 0.9 }
}

/**
 * Some shapes have their outline and still show something else at their coarsest. What they lack comes
 * with the outlines of all (tools/places/looks.json.gz), and this keeps it there wherever one goes.
 * Call it before the scene is joined.
 */
export function keepLooks(scene: T.Object3D) {
  scene.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh) || Array.isArray(mesh.material)) return
    const geometry: T.BufferGeometry = mesh.geometry
    if (geometry.userData.everywhere) return
    const { name } = mesh.material
    if (name !== 'Garden' && name !== 'cours-leaf') return
    if (!geometry.boundingSphere) geometry.computeBoundingSphere()
    const looks = looksOf(name, mesh.name, geometry.boundingSphere!.radius)
    // Of a shrub at its coarsest a few leaves are left, and they throw a tenth to a half of its shade.
    if (looks) geometry.userData.everywhere = mesh.castShadow ? { ...looks, shade: true } : looks
  })
}
