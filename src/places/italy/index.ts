import { movesAlone, whenLooking } from '../../renderer/joined.ts'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Form } from '../cours/form.ts'
import type { Finishes } from '../../kit/streetMaterials.ts'
import { bearing, front, lions, vestibule as plan } from './plan.ts'
import { body, core, lionSites } from './body.ts'
import { door, entrance, leaf } from './front.ts'
import { vestibule } from './hall.ts'
import { ajar, italianMaterials, painted } from './materials.ts'
import { file } from '../../loading/files.ts'
import type { ItalianFinish, Mason } from './mould.ts'
import { keptReliefs, type Relief, standing } from './reliefs.ts'
import { handed } from '../../loading/workshop/arrivals.ts'
import { takeMade } from '../../loading/workshop/made.ts'
import { panel } from './front.ts'

// The painted frieze and the bowl, fetched when somebody comes near.
const friezeURL = file('./italy/frieze.webp')
// The street front, the hall behind it, and the two leaves of its door.
export type ItalianPart = 'street' | 'core' | 'hall' | 'left' | 'right'
export type ItalianCasting = {
  part: ItalianPart
  finish: ItalianFinish
  geometry: T.BufferGeometry
  matrix: T.Matrix4
}
// Finished shapes, one per material. The workshop casts them ahead of time.
export function castItaly(): ItalianCasting[] {
  const build: Record<ItalianPart, (f: Mason) => void> = {
    street: (f) => {
      entrance(f)
      body(f)
    },
    core,
    hall: vestibule,
    left: (f) => leaf(f, -1),
    right: (f) => leaf(f, 1),
  }
  return (Object.keys(build) as ItalianPart[]).flatMap((part) => {
    const f = new Form(83) as unknown as Mason
    build[part](f)
    return [...f.parts.keys()].map((finish) => {
      const { geometry, matrix } = f.geometry(finish)
      return { part, finish, geometry, matrix }
    })
  })
}
let cast: ItalianCasting[] | undefined
export const keepItaly = (castings: ItalianCasting[]) => void (cast = castings)
export const italyFrame = () =>
  new T.Matrix4().makeRotationY((-bearing * Math.PI) / 180).setPosition(front.x, 0, front.z)

export function italianPavilion(scene: T.Scene, finishes: Finishes) {
  const materials = italianMaterials(finishes)
  const frame = italyFrame()
  const groups = {
    street: scene,
    core: new T.Group(),
    hall: new T.Group(),
    left: new T.Group(),
    right: new T.Group(),
  }
  for (const { part, finish, geometry, matrix } of cast ?? castItaly()) {
    const mesh = new T.Mesh(geometry, materials[finish])
    mesh.name = 'Italy · ' + (part === 'street' ? '' : part + ' ') + finish
    mesh.applyMatrix4(part === 'street' ? matrix.clone().premultiply(frame) : matrix)
    mesh.castShadow = part !== 'hall'
    mesh.receiveShadow = true
    groups[part].add(mesh)
  }
  const { core: filling, hall, left, right } = groups
  hall.applyMatrix4(frame)
  filling.applyMatrix4(frame)
  hall.name = 'Italy · hall'
  scene.add(filling, hall, left, right)
  movesAlone(left)
  movesAlone(right)
  swing(0)
  // Nobody sees the hall while the doors are shut. They open for whoever comes
  // up to them, and the hall is drawn only then.
  function swing(open: number) {
    ajar.value = open
    hall.visible = open > 0
    filling.visible = !hall.visible
    const { half, back } = door
    for (const [s, leaf] of [
      [-1, left],
      [1, right],
    ] as const) {
      const hinge = new T.Matrix4().makeTranslation(s * half, 0, back - 0.05)
      leaf.matrixAutoUpdate = false
      leaf.matrix
        .copy(frame)
        .multiply(hinge)
        .multiply(new T.Matrix4().makeRotationY(-s * open * 1.72))
        .multiply(hinge.invert())
      leaf.updateMatrixWorld(true)
    }
  }
  const eye = new T.Vector3(),
    inverse = frame.clone().invert()
  let last = 0,
    asked = false
  const watch = (camera: T.Camera) => {
    eye.setFromMatrixPosition(camera.matrixWorld)
    // The river's mirror looks from under the ground.
    if (eye.y < 0) return
    eye.applyMatrix4(inverse)
    const away = Math.hypot(
      Math.max(0, Math.abs(eye.x) - 1),
      Math.max(0, eye.z, back - eye.z),
      Math.max(0, eye.y - 12),
    )
    if (away < 45 && !asked) {
      asked = true
      new T.TextureLoader().load(friezeURL, (map) => {
        map.colorSpace = T.SRGBColorSpace
        map.anisotropy = 8
        painted.value = map
        // A still view is drawn once, so ask for another frame.
        window.dispatchEvent(new Event('picture'))
      })
    }
    const now = performance.now(),
      step = Math.min(0.1, (now - last) / 1000)
    last = now
    const want = away < 13 ? 1 : 0
    const inside = eye.z < 0 && away === 0
    if (inside && ajar.value < 1) swing(1)
    else if (ajar.value !== want)
      swing(Math.min(1, Math.max(0, ajar.value + Math.sign(want - ajar.value) * step * 0.9)))
  }
  const back = plan.back - 3
  for (const mesh of scene.children) if (mesh.name === 'Italy · travertine') whenLooking(mesh, watch)
  // Medallions on the piers, the Victories, their gilded parts and a lion head.
  // On A47919S a mask is 0.36 m wide, a little higher, and stands well out from its block.
  const mask = new T.Matrix4().makeScale(0.78, 0.74, 1.15).setPosition(0, -0.02, lions.out)
  const stand = (reliefs: Relief[]) => {
    const shapes = reliefs.map(({ geometry, matrix }, k) => {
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
            .multiply(k === 4 ? mask : new T.Matrix4())
            .multiply(matrix),
        )
      })
      return placed.length > 1 ? mergeGeometries(placed)! : placed[0]
    })
    return { shapes }
  }
  const reliefs = keptReliefs()
  const carvings = reliefs ? handed(stand(reliefs), standing) : takeMade(standing)
  carvings?.shapes.forEach((shape, k) => {
    const mesh = new T.Mesh(shape, materials.marble)
    mesh.name = 'Italy · relief ' + k
    mesh.applyMatrix4(frame)
    mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh)
  })
}
