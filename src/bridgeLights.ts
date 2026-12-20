import * as T from 'three'
import { staticBatches } from './renderer/staticBatches.ts'
import { bridgeCandelabra, standard } from './bridgeCandelabrum.ts'
import { lampCentres, lampSeat } from './bridgeIron.ts'
import { closeCity, reflectedCity } from './kit.ts'
import { bridgePoint, railOffset } from './bridgeSurvey.ts'

// Globe centres 4.05 m and plinths 1.165 m above the pavement in Rol 751.
// Scale the complete cast uniformly. All densities share the same seat.
export const ordinaryScale = (4.05 - 1.165) / 3.58
export const lampShadow = 11

export function bridgeLights(scene: T.Scene, capitalMeshes: T.Mesh[] = []) {
  bridgeCandelabra(scene, capitalMeshes)
  const templates = ([0, 1, 2] as const).map((level) => standard(false, level))
  // Bound the union so changing detail cannot make a lamp pop at a crop edge.
  const shape = new T.Box3()
  for (const template of templates) shape.expandByObject(template)
  shape.expandByScalar(0.001)
  const lamps: {
    matrix: T.Matrix4
    centre: T.Vector3
    bounds: T.Box3
    level: number
    visible: boolean
  }[] = []
  for (const axis of [-railOffset, railOffset])
    for (const direction of [-1, 1])
      for (const distance of lampCentres) {
        const b = direction * distance
        const { x, z } = bridgePoint(axis, b)
        const y = lampSeat(b)
        const matrix = new T.Matrix4()
          .makeScale(ordinaryScale, ordinaryScale, ordinaryScale)
          .setPosition(x, y, z)
        lamps.push({
          matrix,
          centre: new T.Vector3(x, y + 2 * ordinaryScale, z),
          bounds: shape.clone().applyMatrix4(matrix),
          level: 0,
          visible: false,
        })
      }

  // One matrix buffer per density. The eye draws the visible prefix,
  // the sun draws every lamp at the same density, including offscreen casts.
  function batch(template: T.Group, layer: number, matrices: T.InstancedBufferAttribute) {
    return template.children.map((child) => {
      const { geometry, material } = child as T.Mesh
      const mesh = new T.InstancedMesh(geometry, material, lamps.length)
      mesh.instanceMatrix = matrices
      mesh.userData.customFinish = true
      mesh.layers.set(layer)
      mesh.frustumCulled = layer === reflectedCity
      mesh.castShadow = layer === lampShadow
      mesh.receiveShadow = layer !== lampShadow
      scene.add(mesh)
      return mesh
    })
  }
  const buffer = () => new T.InstancedBufferAttribute(new Float32Array(16 * lamps.length), 16)
  const rows = templates.map((template) => {
    const matrices = buffer().setUsage(T.DynamicDrawUsage)
    return {
      eye: batch(template, closeCity, matrices),
      sun: batch(template, lampShadow, matrices),
      matrices,
      count: 0,
    }
  })
  // Reflected viewpoints see a different subset. Keep an independent static copy.
  const mirror = buffer()
  lamps.forEach(({ matrix }, i) => matrix.toArray(mirror.array, i * 16))
  const bounds = staticBatches()
  for (const mesh of batch(templates[0], reflectedCity, mirror)) bounds(mesh)

  let dirty = true
  return (eye: T.Vector3, frustum: T.Frustum) => {
    for (const lamp of lamps) {
      const d = eye.distanceTo(lamp.centre)
      const level = d < (lamp.level === 2 ? 13 : 12) ? 2 : d < (lamp.level >= 1 ? 35 : 32) ? 1 : 0
      const visible = frustum.intersectsBox(lamp.bounds)
      if (level !== lamp.level || visible !== lamp.visible) dirty = true
      lamp.level = level
      lamp.visible = visible
    }
    if (!dirty) return
    dirty = false
    for (const row of rows) row.count = 0
    for (const visible of [true, false]) {
      for (const lamp of lamps) {
        if (visible !== lamp.visible) continue
        const row = rows[lamp.level]
        lamp.matrix.toArray(row.matrices.array, row.count++ * 16)
      }
      for (const row of rows)
        for (const mesh of visible ? row.eye : row.sun) {
          mesh.count = row.count
          mesh.visible = row.count > 0
        }
    }
    for (const row of rows) if (row.count) row.matrices.needsUpdate = true
  }
}
