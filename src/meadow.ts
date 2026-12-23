import * as T from 'three'
import { groundPicture } from './backdrop/groundPicture.ts'

// Grass of the gardens beside the two palaces, more than two hectares of it.
// The city's ground picture says where it grows. Blades are laid only in the
// cells round the visitor, and every cell shares one arrangement of tiles.
export const cell = 6
// West, east, north and south edges.
export const gardens = [
  [-300, -126, -225, -160],
  [126, 366, -300, -156],
] as const
const reach = 40
export const inGardens = (x: number, z: number, margin: number) =>
  gardens.some(
    ([x0, x1, z0, z1]) => x > x0 - margin && x < x1 + margin && z > z0 - margin && z < z1 + margin,
  )

// Cells with any grass, keyed by their place in the grid. The shader reads the
// same picture and leaves out the blades that would stand on the paths.
function growing() {
  const cells = new Set<string>()
  const picture = groundPicture.value?.image as CanvasImageSource | undefined
  if (!picture || typeof OffscreenCanvas === 'undefined') return cells
  for (const [x0, x1, z0, z1] of gardens) {
    const w = (x1 - x0) / 2,
      h = (z1 - z0) / 2
    const page = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true })!
    const { width, height } = picture as { width: number; height: number }
    const [sx, sz] = [width / 3900, height / 3000]
    page.drawImage(
      picture,
      (x0 + 1950) * sx,
      (z0 + 1650) * sz,
      (x1 - x0) * sx,
      (z1 - z0) * sz,
      0,
      0,
      w,
      h,
    )
    const { data } = page.getImageData(0, 0, w, h)
    const lawn = (x: number, z: number) => {
      const i = Math.floor((x - x0) / 2),
        j = Math.floor((z - z0) / 2)
      return i >= 0 && j >= 0 && i < w && j < h && data[4 * (j * w + i) + 1] > 100
    }
    for (let i = Math.ceil(x0 / cell); (i + 1) * cell <= x1; i++)
      for (let j = Math.ceil(z0 / cell); (j + 1) * cell <= z1; j++)
        if ([1, 3, 5].some((a) => [1, 3, 5].some((b) => lawn(i * cell + a, j * cell + b))))
          cells.add(i + ' ' + j)
  }
  return cells
}

// `levels` are the meshes of one full cell, finest first, with its corner at
// the origin. Returns the choice for each frame.
export function meadow(scene: T.Scene, levels: T.InstancedMesh[], choose: (distance: number) => number) {
  const cells = growing()
  if (!cells.size) return () => {}
  // Cells join the scene when a visitor comes near, so what they are made of must outlast joining.
  ;(scene.userData.later ??= []).push(...levels.map((level) => level.geometry))
  const pool = levels.map((): T.InstancedMesh[] => [])
  const used = levels.map(() => 0)
  const box = new T.Box3()
  const span = Math.ceil(reach / cell)
  return (eye: T.Vector3) => {
    used.fill(0)
    const [ci, cj] = [Math.floor(eye.x / cell), Math.floor(eye.z / cell)]
    if (eye.y < reach)
      for (let i = ci - span; i <= ci + span; i++)
        for (let j = cj - span; j <= cj + span; j++) {
          if (!cells.has(i + ' ' + j)) continue
          box.min.set(i * cell, 0, j * cell)
          box.max.set((i + 1) * cell, 0.1, (j + 1) * cell)
          const level = choose(box.distanceToPoint(eye))
          if (level >= levels.length) continue
          let mesh = pool[level][used[level]]
          if (!mesh) {
            mesh = levels[level].clone()
            // One arrangement and one set of buffers for all.
            mesh.instanceMatrix = levels[level].instanceMatrix
            mesh.instanceColor = levels[level].instanceColor
            mesh.boundingSphere = levels[level].boundingSphere
            pool[level].push(mesh)
            scene.add(mesh)
          }
          used[level]++
          mesh.position.set(i * cell, 0.03, j * cell)
          mesh.updateMatrixWorld()
        }
    for (const [level, meshes] of pool.entries())
      for (const [k, mesh] of meshes.entries()) mesh.visible = k < used[level]
  }
}
