// Clear shop panes that carry only a reflection. They are collected while the
// pavilions go up and hung in one draw: Place Clichy and Goldscheider's porches.
import {
  CustomBlending,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from 'three'
import { placement } from '../../../kit/kit.ts'

const hung: Matrix4[] = []
export function hangPane(x: number, y: number, z: number, w: number, h: number, bearing = 0) {
  const turn = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), (-bearing * Math.PI) / 180)
  hung.push(
    placement().multiply(new Matrix4().compose(new Vector3(x, y, z), turn, new Vector3(w, h, 1))),
  )
}
export function shopPanes() {
  const material = new MeshStandardMaterial({
    color: 0x2b3036,
    metalness: 1,
    roughness: 0.05,
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  })
  const mesh = new InstancedMesh(new PlaneGeometry(), material, hung.length)
  hung.splice(0).forEach((m, i) => mesh.setMatrixAt(i, m))
  mesh.name = 'Shop panes · glass'
  mesh.userData.customFinish = true
  mesh.userData.shopGlass = true
  mesh.computeBoundingSphere()
  return mesh
}
