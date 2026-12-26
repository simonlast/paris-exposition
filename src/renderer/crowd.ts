import * as T from 'three'
import { eyeCover } from './cover.ts'
import type { Part } from './joined.ts'

type Member = { mesh: T.InstancedMesh; matrix: Float32Array }
type Cluster = { box: T.Box3; key: string }
const clip = new T.Matrix4(),
  frustum = new T.Frustum(),
  one = new T.Box3()

// Things that stand still in great numbers, such as the trees of the city. The
// eye's frame draws them from one buffer, filled only with the clusters it can
// see. Presented as a LOD so that the eye's own selection updates it once a
// frame, before any shadow, mirror or colour pass.
export class Crowd extends T.LOD {
  private clusters: Cluster[] = []
  private members: Member[] = []
  private last = new T.Matrix4().multiplyScalar(0)
  // Sites cluster by cluster, and where each cluster ends.
  private order: number[]
  private ends: number[] = []
  private eyeLayer: number
  private shown?: string
  // Each site belongs to the cluster that its key names.
  constructor(layer: number, keys: string[]) {
    super()
    this.layers.enable(layer)
    this.order = keys
      .map((_, i) => i)
      .sort((a, b) => (keys[a] < keys[b] ? -1 : keys[a] > keys[b] ? 1 : a - b))
    this.order.forEach((site, i) => {
      if (keys[site] !== this.clusters[this.clusters.length - 1]?.key)
        this.clusters.push({ box: new T.Box3(), key: keys[site] })
      this.ends[this.clusters.length - 1] = i + 1
    })
    this.eyeLayer = layer
  }
  // One part of every member, with the place of each site in the original order.
  part(
    geometry: T.BufferGeometry,
    material: T.Material,
    place: (site: number) => T.Matrix4,
    name: string,
  ) {
    const count = this.order.length
    const mesh = new T.InstancedMesh(geometry, material, count)
    if (!geometry.boundingBox) geometry.computeBoundingBox()
    let c = 0
    this.order.forEach((site, i) => {
      if (i >= this.ends[c]) c++
      const m = place(site)
      mesh.setMatrixAt(i, m)
      this.clusters[c].box.union(one.copy(geometry.boundingBox!).applyMatrix4(m))
    })
    mesh.name = name
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled = false
    mesh.receiveShadow = true
    mesh.userData.customFinish = true
    mesh.layers.set(this.eyeLayer)
    this.members.push({ mesh, matrix: (mesh.instanceMatrix.array as Float32Array).slice() })
    this.add(mesh)
  }
  // Joined drawing takes the parts over and picks clusters of its own.
  takeParts(): Part[] {
    const parts = this.members.map(({ mesh, matrix }) => ({
      mesh,
      copied: true,
      shapes: [mesh.geometry],
      matrix,
      count: this.order.length,
    }))
    this.members = []
    // Nothing is left to choose for the eye.
    this.autoUpdate = false
    this.clear()
    return parts
  }
  update(camera: T.Camera) {
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    if (clip.equals(this.last)) return
    this.last.copy(clip)
    frustum.setFromProjectionMatrix(clip, camera.coordinateSystem, camera.reversedDepth)
    const cover =
      this.parent && camera instanceof T.PerspectiveCamera ? eyeCover(this.parent, camera) : undefined
    const seen: number[] = []
    this.clusters.forEach(({ box }, i) => {
      if (frustum.intersectsBox(box) && !cover?.hidden(box)) seen.push(i)
    })
    const key = seen.join()
    if (key === this.shown) return
    this.shown = key
    for (const { mesh, matrix } of this.members) {
      const { instanceMatrix } = mesh
      let n = 0
      for (const i of seen) {
        const from = i ? this.ends[i - 1] : 0,
          to = this.ends[i]
        ;(instanceMatrix.array as Float32Array).set(matrix.subarray(from * 16, to * 16), n * 16)
        n += to - from
      }
      mesh.count = n
      mesh.visible = n > 0
      instanceMatrix.clearUpdateRanges()
      instanceMatrix.addUpdateRange(0, n * 16)
      instanceMatrix.needsUpdate = true
    }
  }
}
