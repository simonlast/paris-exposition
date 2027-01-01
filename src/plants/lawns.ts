import * as T from 'three'
import { plainly } from '../marquetry/plain.ts'
import { cutting } from '../renderer/cutting.ts'
import { bladesOf, plainOff } from './blades.ts'

// The lawns that are laid by hand, plot by plot. Each form of grass is one tile that brings its own levels
// (blades.ts), and stands wherever a lawn has one.

/**
 * `plots` holds a mesh for each plot, with a tile of every blade. Gives what follows an eye on a page
 * without WebGPU.
 */
export function lawns(scene: T.Scene, plots: T.InstancedMesh[]) {
  const forms = new Map<T.BufferAttribute, T.InstancedMesh[]>()
  for (const plot of plots) {
    const form = plot.geometry.index!
    if (!forms.has(form)) forms.set(form, [])
    forms.get(form)!.push(plot)
  }
  const follow = [...forms.values()].map((own) => {
    const [like] = own
    // Nobody draws the tile itself, but its numbers are read.
    ;(scene.userData.later ??= []).push(like.geometry)
    const { shape, plain } = bladesOf(like.geometry)
    const count = own.reduce((sum, plot) => sum + plot.count, 0)
    const all = (of: (plot: T.InstancedMesh) => T.InstancedBufferAttribute) => {
      const { array, itemSize, normalized } = of(like)
      const list = new (array.constructor as Float32ArrayConstructor)(itemSize * count)
      let at = 0
      for (const plot of own) {
        const some = of(plot).array.subarray(0, itemSize * plot.count) as Float32Array
        list.set(some, at)
        at += some.length
      }
      return new T.InstancedBufferAttribute(list, itemSize, normalized)
    }
    shape.setAttribute(
      'dim',
      all(({ geometry }) => geometry.getAttribute('dim') as T.InstancedBufferAttribute),
    )
    const mesh = new T.InstancedMesh(shape, like.material, count)
    mesh.instanceMatrix = all((plot) => plot.instanceMatrix)
    mesh.instanceColor = all((plot) => plot.instanceColor!)
    mesh.receiveShadow = like.receiveShadow
    mesh.userData = like.userData
    mesh.layers.mask = like.layers.mask
    mesh.name = like.name
    mesh.computeBoundingSphere()
    scene.add(mesh)
    return cutting ? undefined : plainly(scene, mesh, plain)
  })
  return (eye: T.Vector3, view: T.Frustum) => {
    for (const one of follow) one?.(eye, view, plainOff)
  }
}
