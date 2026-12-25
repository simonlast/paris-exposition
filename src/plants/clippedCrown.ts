import * as T from 'three'
import { globe } from './gardens.ts'
import { branchGeometry } from './treeGeometry.ts'

function stock() {
  const { wood, finish } = branchGeometry('core')
  const p = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
  // Taper the stock over the last part of the collar. Both open sleeves
  // overlap, with their rims inside the opposing surface.
  wood(
    [
      p(0, 0, 0),
      p(0, 0.062, 0),
      p(0.009, 0.249, 0.004),
      p(0.008, 0.54, -0.005),
      p(-0.004, 0.82, -0.002),
      p(0, 0.972, 0),
      p(0, 1, 0),
    ],
    [0.039, 0.026, 0.023, 0.021, 0.019, 0.0175, 0.0078],
    9,
  )
  const g = finish()
  const { position, color } = g.attributes
  for (let i = 0; i < position.count; i++) {
    const c = color.getX(i) * (1 - 0.58 * T.MathUtils.smoothstep(position.getY(i), 0.78, 1))
    color.setXYZ(i, c, c, c)
  }
  return g
}

type Standard = {
  x: number
  z: number
  top: number
  width: number
  height: number
  angle: number
  soil: number
}

// Share one pair of geometries across the gardens, but keep independent
// bounds so seeing one pavilion does not submit plants across the river.
export function standards(scene: T.Scene, bark: T.MeshStandardMaterial) {
  const stem = stock()
  return (name: string, plants: Standard[]) => {
    const stems = new T.InstancedMesh(stem, bark, plants.length)
    stems.name = name + ' · standard stems'
    // The clipped envelopes, for registering the plants with photographs.
    stems.userData.heads = plants.map(({ x, z, top, width, height }) => ({ x, z, top, width, height }))
    plants.forEach(({ x, z, width, height, top, angle, soil }, i) => {
      const seat = top - height
      const matrix = new T.Matrix4().makeRotationY(angle)
      globe(x, z, width, height, seat)
      stems.setMatrixAt(
        i,
        matrix.scale(new T.Vector3(width, seat + height * 0.115 - soil, width)).setPosition(x, soil, z),
      )
    })
    stems.castShadow = stems.receiveShadow = true
    stems.renderOrder = 1
    stems.userData.customFinish = true
    scene.add(stems)
  }
}

export type StandardPlanting = ReturnType<typeof standards>
