import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { weld } from '../geometry/weld.ts'
import { Form } from '../cours/form.ts'
import type { Finishes } from '../streetMaterials.ts'
import { bearing, front } from './plan.ts'
import { body, lionSites } from './body.ts'
import { entrance } from './front.ts'
import { italianMaterials } from './materials.ts'
import type { ItalianFinish, Mason } from './mould.ts'
import { keptReliefs } from './reliefs.ts'
import { panel } from './front.ts'

export type ItalianCasting = { finish: ItalianFinish; geometry: T.BufferGeometry; matrix: T.Matrix4 }
// Finished shapes, one per material. The workshop casts them ahead of time.
export function castItaly(): ItalianCasting[] {
  const f = new Form(83) as unknown as Mason
  entrance(f)
  body(f)
  return [...f.parts.keys()].map((finish) => {
    const { geometry, matrix } = f.geometry(finish)
    return { finish, geometry: weld(geometry), matrix }
  })
}
let cast: ItalianCasting[] | undefined
export const keepItaly = (castings: ItalianCasting[]) => void (cast = castings)
export const italyFrame = () =>
  new T.Matrix4().makeRotationY((-bearing * Math.PI) / 180).setPosition(front.x, 0, front.z)

export function italianPavilion(scene: T.Scene, finishes: Finishes) {
  const materials = italianMaterials(finishes)
  const frame = italyFrame()
  for (const { finish, geometry, matrix } of cast ?? castItaly()) {
    const mesh = new T.Mesh(geometry, materials[finish])
    mesh.name = 'Italy · ' + finish
    mesh.applyMatrix4(matrix.clone().premultiply(frame))
    mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh)
  }
  // Medallions on the piers, the Victories, their gilded parts and a lion head.
  keptReliefs()?.forEach(({ geometry, matrix }, k) => {
    const material = materials[k === 3 ? 'gilt' : 'marble']
    const sites = k === 4 ? lionSites() : [[0, 0, k > 1 ? panel : 0, 0]]
    const placed = sites.map(([x, y, z, turn]) => {
      const g = geometry.clone()
      // Full-size positions, because a turned copy would leave the packed range.
      g.setAttribute(
        'position',
        new T.Float32BufferAttribute(geometry.getAttribute('position').array, 3),
      )
      return g.applyMatrix4(
        new T.Matrix4()
          .makeRotationY((-turn * Math.PI) / 180)
          .setPosition(x, y, z)
          .multiply(new T.Matrix4().makeTranslation(0, 0, k === 4 ? 0.04 : 0))
          .multiply(matrix),
      )
    })
    const mesh = new T.Mesh(placed.length > 1 ? mergeGeometries(placed)! : placed[0], material)
    mesh.name = 'Italy · relief ' + k
    mesh.applyMatrix4(frame)
    mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh)
  })
}
