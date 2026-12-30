import * as T from 'three'
import type { Everywhere } from '../marquetry/store.ts'

/**
 * What of a shape is always there, so that it never shows as something else.
 *
 * A mass of loose parts gets simpler by a few parts that grow for all the others. Its outline and its surface
 * stay about the same, so neither tells that a shrub is eight large shards by then. How far it is off, as a
 * share of its size, does. Many copies stand of such a shape, so to keep that much of it costs little.
 */
export function looksOf(
  { massed, loose }: { massed?: boolean | { stirred?: boolean }; loose?: boolean },
  radius: number,
): Everywhere | undefined {
  // Its own shader picks which parts stand, as with blades of grass. Each is seen by itself, close by.
  if (typeof massed === 'object' && massed.stirred) return { later: 0.01 * radius }
  // Less than a centimetre is not missed. Of the steps it has, about the first half has to be there.
  if (massed) return { later: Math.max(0.012, 0.05 * radius), share: 0.6 }
  // Large leaves on a stem are told one from the other much further off.
  if (loose) return { later: 0.2, share: 0.9 }
}

/**
 * Some shapes have their outline and still show something else at their coarsest. What they lack comes
 * with the outlines of all (tools/places/looks.json.gz), and this keeps it there wherever one goes. Whoever
 * makes a shape says that it is a mass (`massed` in its `userData`), or its finish does that it is laid on
 * loose leaves (`loose`). Call it before the scene is joined.
 */
export function keepLooks(scene: T.Object3D) {
  scene.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh) || Array.isArray(mesh.material)) return
    const geometry: T.BufferGeometry = mesh.geometry
    const { everywhere, massed } = geometry.userData
    const { loose } = mesh.material.userData
    if (everywhere || !(massed || loose)) return
    if (!geometry.boundingSphere) geometry.computeBoundingSphere()
    const looks = looksOf({ massed, loose }, geometry.boundingSphere!.radius)
    // Of a shrub at its coarsest a few leaves are left, and they throw a tenth to a half of its shade.
    if (looks) geometry.userData.everywhere = mesh.castShadow ? { ...looks, shade: true } : looks
  })
}
