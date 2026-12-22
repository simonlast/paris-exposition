import * as T from 'three'
import { weld } from '../geometry/weld.ts'
import { Form } from '../cours/form.ts'
import type { Finishes } from '../streetMaterials.ts'
import { bearing, front } from './plan.ts'
import { body } from './body.ts'
import { entrance } from './front.ts'
import { italianMaterials } from './materials.ts'
import type { ItalianFinish, Mason } from './mould.ts'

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
}
