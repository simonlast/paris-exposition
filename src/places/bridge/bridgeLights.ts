import * as T from 'three'
import { standsStill } from '../../renderer/staticBatches.ts'
import { bridgeCandelabra, standard } from './bridgeCandelabrum.ts'
import { lampSites, ordinaryScale } from '../../world/bridgeLamps.ts'
import { closeCity, inMirrors } from '../../kit/kit.ts'

/** The lamps of the bridge: one metal and one glass for every eye, the sun and the river. */
export function bridgeLights(
  scene: T.Scene,
  capitalMeshes: T.Mesh[] = [],
  lampsOnPiers?: T.BufferGeometry[],
) {
  bridgeCandelabra(scene, capitalMeshes, lampsOnPiers)
  const matrix = new T.Matrix4().makeScale(ordinaryScale, ordinaryScale, ordinaryScale)
  const sites = new T.InstancedBufferAttribute(new Float32Array(16 * lampSites.length), 16)
  lampSites.forEach(({ x, y, z }, i) => matrix.setPosition(x, y, z).toArray(sites.array, 16 * i))
  for (const { geometry, material } of standard(false, 2).children as T.Mesh[]) {
    const mesh = new T.InstancedMesh(geometry, material, lampSites.length)
    mesh.instanceMatrix = sites
    mesh.userData.customFinish = true
    mesh.layers.set(closeCity)
    inMirrors(mesh)
    mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh)
    standsStill(mesh)
  }
}
